// A separate in-memory app prevents reusing (or signing out) a public guestbook
// session. No Calendar OAuth scope. The initial protected read is the access check.
import {initializeApp,deleteApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {initializeAuth, inMemoryPersistence, GoogleAuthProvider, browserPopupRedirectResolver,
  signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getDatabase,ref,onValue,update,goOffline,forceWebSockets} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';

const config = {
  apiKey:'AIzaSyAsAJl4RX9NjA1OWx_53V8QDjA0YzuXX6k', authDomain:'niansia-site.firebaseapp.com',
  databaseURL:'https://niansia-site-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId:'niansia-site',appId:'1:764017812912:web:882b9a7a88f4da9640a275'
};
forceWebSockets();
export function connect(handlers) {
  const app=initializeApp(config,'today-'+crypto.randomUUID());
  const auth=initializeAuth(app,{persistence:inMemoryPersistence,popupRedirectResolver:browserPopupRedirectResolver});
  const provider=new GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  let stopped=false,db,base,timeout,online=false;
  const stops=[];
  function close() {
    if(stopped)return;
    stopped=true;
    clearTimeout(timeout);
    stops.forEach(stop=>stop());
    if(db)goOffline(db);
    signOut(auth).catch(()=>{}).finally(()=>deleteApp(app)).catch(()=>{});
  }
  function fail(message) {
    if(!stopped){close();handlers.fail(message);}
  }
  const denied=()=>fail('這個帳號沒有工作台權限。請使用已授權的 Google 帳號。');
  signInWithPopup(auth,provider).then(({user})=>{
    if(stopped)return;
    if(!user.emailVerified || !user.email || user.isAnonymous) return denied();
    handlers.wait();
    db=getDatabase(app);
    base=ref(db,'plannerV1');
    timeout=setTimeout(()=>fail('連線逾時。請確認網路允許 Firebase WebSocket，再重新登入。'),25000);
    stops.push(onValue(ref(db,'.info/connected'),s=>{
      online=s.val()===true;
      if(!stopped)handlers.status(online);
    }));
    stops.push(onValue(base,s=>{
      if(stopped)return;
      clearTimeout(timeout);
      handlers.data(s.val()||{},user.email);
    },denied));
  }).catch(e=>{
    const errors={'auth/popup-blocked':'請允許這個網站開啟登入視窗。','auth/popup-closed-by-user':'已取消登入。',
      'auth/unauthorized-domain':'這個網域未授權登入。請從 niansia.com 開啟。',
      'auth/network-request-failed':'登入服務連線失敗，請檢查網路。'};
    fail(errors[e.code]||'Google 登入失敗，請重新登入。');
  });
  return {close, async write(changes) {
    if(stopped||!online||!base) throw new Error('離線中，重新連線後才能儲存。');
    // Each item carries its original revision. A detached occurrence and its
    // series exception either both commit, or neither does.
    try { await update(base,changes); }
    catch { throw new Error('未儲存。其他裝置可能已修改行程，請關閉編輯器後重試。'); }
  }};
}
