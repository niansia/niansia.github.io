/* Motion in CSS pixels and seconds. The renderer owns the pose, never the clock. */
(() => {
  'use strict';
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  const gravity = 2350;
  const tick = 1 / 120;

  // Use a short history instead of the last pointer delta. A stationary hold
  // decays to zero even on browsers that stop sending pointermove events.
  function tracker(x, y, t) {
    const samples = [{x, y, t}];
    return (x, y, t) => {
      const end = samples.at(-1);
      if (t > end.t) samples.push({x, y, t});
      while (samples.length > 2 && t - samples[1].t > 85) samples.shift();
      const p = samples[0];
      const scale = 1000 / Math.max(16, t - p.t);
      return {x: clamp((x - p.x) * scale, -1500, 1500), y: clamp((y - p.y) * scale, -1500, 1500)};
    };
  }

  // Speed limit decreases with the braking distance. Do not cross the
  // destination even if the last step starts within a fraction of a pixel.
  function steer(x, v, target, speed, dt) {
    const dx = target - x, acceleration = speed * 6;
    const wanted = Math.sign(dx) * Math.min(speed, Math.sqrt(2 * acceleration * Math.abs(dx)));
    const next = v + clamp(wanted - v, -acceleration * dt, acceleration * dt);
    const delta = next * dt;
    if (Math.abs(dx) < .25 || (delta * dx > 0 && Math.abs(delta) >= Math.abs(dx))) {
      return {x: target, v: 0, done: true};
    }
    return {x: x + delta, v: next, done: false};
  }

  // The command rail is solid and extends between the two side walls.
  // Minimized windows use the bottom of the safe area instead.
  function integrate(body, world, dt, ball = false) {
    const g = ball ? 1900 : gravity;
    const {left, right, top, bottom} = world;
    let {x, y, vx, vy} = body;
    x += vx * dt;
    if (x <= left || x >= right) {
      x = clamp(x, left, right);
      if ((x === left && vx < 0) || (x === right && vx > 0)) vx *= ball ? -.68 : -.22;
    }
    y += vy * dt + .5 * g * dt * dt;
    vy += g * dt;
    if (y < top) { y = top; vy = Math.max(vy, 0); }
    const landed = y >= bottom && vy >= 0;
    if (landed) {
      y = bottom;
      if (ball && vy > 75) { vy *= -.49; vx *= .92; }
      else { vy = 0; vx *= Math.exp(-(ball ? 2 : 9) * dt); }
    }
    return {x, y, vx, vy, landed};
  }

  // Sweep the relative motion of two moving points. This still catches a
  // fast throw that passed the foot between two successive simulation ticks.
  function touches(a,b,r) {
    const dx = b.x-a.x, dy = b.y-a.y;
    const t = clamp(-(a.x*dx+a.y*dy) / (dx*dx+dy*dy || 1),0,1);
    return Math.hypot(a.x+dx*t,a.y+dy*t) <= r;
  }
  // Critically damped target tracking for the feather. The velocity survives
  // a sudden change in direction and the tip cannot overshoot a wall.
  function follow(s,goal,rate,dt,lo,hi) {
    const x = s.x-goal, a = s.v+rate*x, decay = Math.exp(-rate*dt);
    s.x = clamp(goal+(x+a*dt)*decay,lo,hi);
    s.v = (s.x===lo || s.x===hi) ? 0 : (s.v-rate*a*dt)*decay;
  }
  function smooth(t) { t = clamp(t,0,1); return t*t*(3-2*t); }
  // Start with the foot behind the ball, extend, follow through and plant.
  function strike(t) {
    return -5*smooth(t/.12) + 34*smooth((t-.12)/.16) - 29*smooth((t-.29)/.23);
  }
  window.YukiMotion = Object.freeze({gravity, tick, tracker, steer, integrate, touches, follow, smooth, strike});
})();
