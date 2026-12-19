// Run only against a disposable loopback Firebase Database emulator.
// Node 22+, Java 21. From an empty temporary directory (no cloud project):
//   npm install --ignore-scripts firebase@12 @firebase/rules-unit-testing@5 firebase-tools@14
//   echo '{"emulators":{"singleProjectMode":false,"database":{"host":"127.0.0.1","port":9000},"ui":{"enabled":false}}}' > firebase.json
//   export NODE_PATH="$PWD/node_modules"
//   npx firebase emulators:exec --only database --project demo-planner-rules "node --test /path/to/tools/firebase/planner-rules.test.cjs"
// PowerShell: set $env:NODE_PATH = "$PWD\node_modules" instead of export.
// Existing emulator: set FIREBASE_DATABASE_EMULATOR_HOST to 127.0.0.1:PORT, then node --test this file.
// Each test run uses a new random demo namespace without touching preexisting data.
// No deploy, sign-in, private fixtures or production project IDs required.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
test('plannerV1 authorization, validation and optimistic concurrency', {
  skip: host ? false : 'Start the local Firebase RTDB emulator first',
  timeout: 60000,
}, async t => {
  const match = /^127\.0\.0\.1:(\d{1,5})$/.exec(host);
  assert.ok(match && Number(match[1]) > 0 && Number(match[1]) <= 65535, 'Only a loopback emulator is allowed');
  const {initializeTestEnvironment, assertFails, assertSucceeds} = require('@firebase/rules-unit-testing');
  const email = 'owner@example.invalid';
  const template = fs.readFileSync(path.join(__dirname, 'database.rules.json'), 'utf8');
  assert.ok(template.includes('__TODAY_OWNER__'), 'The source must be a template, not a production rules file');
  const rules = template.replaceAll('__TODAY_OWNER__', email);
  const env = await initializeTestEnvironment({
    projectId: 'demo-rules-' + require('node:crypto').randomUUID().slice(0, 12),
    database: {host: '127.0.0.1', port: Number(match[1]), rules},
  });
  t.after(() => env.cleanup());
  const planner = ctx => ctx.database().ref('plannerV1');
  const user = (uid, provider = 'google.com', address = email, verified = true) => planner(
    env.authenticatedContext(uid, {
      email: address, email_verified: verified,
      firebase: {sign_in_provider: provider, identities: {email: [address]}},
    }));
  const owner = user('owner');
  const idA = 'fixture_A-01234', idB = 'fixture_B-56789';
  const item = (revision, payload = 'test-payload') => ({revision, payload});
  const target = owner.child(idA);
  const read = async ref => (await assertSucceeds(ref.once('value'))).val();

  await t.test('verified Google owner can create a record and read the collection', async () => {
    await assertSucceeds(target.set(item(1)));
    assert.deepEqual(await read(owner), {[idA]: item(1)});
  });

  const denied = [
    ['signed out', planner(env.unauthenticatedContext())],
    ['anonymous', planner(env.authenticatedContext('visitor', {firebase:{sign_in_provider:'anonymous',identities:{}}}))],
    ['another verified Google account', user('stranger', 'google.com', 'other@example.invalid')],
    ['unverified address', user('unverified', 'google.com', email, false)],
    ['verified address but wrong provider', user('password', 'password')],
  ];
  for (const [label, ref] of denied) {
    await t.test(label + ' cannot list, read, write, delete or use a root patch', async () => {
      await assertFails(ref.once('value'));
      await assertFails(ref.child(idA).once('value'));
      await assertFails(ref.child(idA + '/payload').once('value'));
      await assertFails(ref.child(idB).set(item(1)));
      await assertFails(ref.child(idA).set(item(2)));
      await assertFails(ref.child(idA).remove());
      await assertFails(ref.root.update({['plannerV1/' + idB]:item(1)}));
      assert.deepEqual(await read(owner), {[idA]: item(1)});
    });
  }

  await t.test('schema, key syntax and payload length are enforced', async () => {
    for (const key of ['short', 'a'.repeat(81), 'invalid!id-1234567']) {
      await assertFails(owner.child(key).set(item(1)));
    }
    for (const invalid of [
      {revision:1}, {payload:'missing-revision'}, item('1'), item(0), item(2), item(1.5),
      item(1, true), item(1, {value:'nested'}), {...item(1), extra:'unexpected'}, item(1, 'x'.repeat(32001)),
    ]) await assertFails(owner.child(idB).set(invalid));
    await assertSucceeds(owner.child(idB).set(item(1,'x'.repeat(32000))));
    assert.equal((await read(owner.child(idB))).payload.length, 32000);
  });

  await t.test('a stale revision, revision jump or partial payload edit is rejected', async () => {
    await assertFails(target.set(item(1, 'stale')));
    await assertFails(target.set(item(3, 'jump')));
    await assertFails(target.child('payload').set('no-version'));
    await assertFails(target.update({payload:'no-version'}));
    await assertFails(target.child('payload').remove());
    await assertFails(target.child('revision').remove());
    await assertFails(target.remove());
    assert.deepEqual(await read(target), item(1));
    await assertSucceeds(target.update(item(2, 'updated')));
    await assertFails(target.set(item(2, 'second-device')));
    assert.deepEqual(await read(target), item(2, 'updated'));
  });

  await t.test('multi-path writes are atomic, including a stale item or forbidden sibling', async () => {
    const a = 'plannerV1/' + idA, b = 'plannerV1/' + idB;
    await assertFails(owner.root.update({[a]:item(3), [b]:item(1)}));
    await assertFails(owner.root.update({[a]:item(3), outsidePlanner:item(1)}));
    assert.deepEqual(await read(target), item(2, 'updated'));
    assert.equal((await read(owner.child(idB))).revision, 1);
    await assertSucceeds(owner.root.update({[a]:item(3), [b]:item(2)}));
    assert.deepEqual(await read(owner), {[idA]:item(3), [idB]:item(2)});
  });

  await t.test('deletion requires a new revision and tombstone, old clients cannot resurrect it', async () => {
    await assertFails(owner.update({[idA]:null}));
    await assertFails(target.set(item(3,'')));
    await assertSucceeds(target.set(item(4,'')));
    await assertFails(target.set(item(1,'stale recreate')));
    await assertFails(target.set(item(4,'stale edit')));
    assert.deepEqual(await read(target), item(4,''));
  });

  await t.test('two owner devices writing the same revision cannot silently overwrite each other', async () => {
    const other = user('owner').child(idB);
    const writes = await Promise.allSettled([
      owner.child(idB).set(item(3,'device-A')),
      other.set(item(3,'device-B')),
    ]);
    assert.equal(writes.filter(w => w.status === 'fulfilled').length, 1);
    const failed = writes.find(w => w.status === 'rejected');
    assert.match(failed.reason.message, /permission.denied/i);
    const saved = await read(user('owner').child(idB));
    assert.deepEqual(saved, item(3,writes[0].status === 'fulfilled' ? 'device-A' : 'device-B'));
  });
});
