// The motion shared by the running mini-games: time, finger, keys, pause, clean-up.
// It knows nothing about any game.
const MINI_TAP_MS = 180, MINI_TAP_PX = 10, MINI_FLICK_PX = 34, MINI_MAX_STEP = 0.05;

// game.axis    "x" or "y": the way the finger steers
// game.step(dt)   one frame, dt in seconds, never above 50 ms
// game.drag(px)   the finger moved by px along the axis, from anywhere on the stage
// game.hold(dir)  an arrow key is held: -1, 0 or 1
// game.jump()     optional: a tap, a second finger, a flick up, space or up arrow
// Returns the function that stops everything and removes every listener.
function createMiniLoop(stage, game) {
  const off = [], keys = new Set();
  const on = (target, type, fn) => { target.addEventListener(type, fn); off.push(() => target.removeEventListener(type, fn)); };
  const [minus, plus] = game.axis === "x" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
  const isJump = key => !!game.jump && (key === " " || (key === "ArrowUp" && game.axis === "x"));
  const hold = () => game.hold((keys.has(plus) ? 1 : 0) - (keys.has(minus) ? 1 : 0));
  let frame = 0, last = null, stopped = false, finger = null;

  const tick = now => {
    frame = requestAnimationFrame(tick);
    const dt = last === null ? 0 : Math.min(MINI_MAX_STEP, Math.max(0, (now - last) / 1000));
    last = now;
    if (dt) game.step(dt);
  };
  const letGo = () => { finger = null; keys.clear(); hold(); };
  const pause  = () => { cancelAnimationFrame(frame); frame = 0; last = null; letGo(); };
  const resume = () => { if (!stopped && !frame && !document.hidden) frame = requestAnimationFrame(tick); };

  on(document, "visibilitychange", () => (document.hidden ? pause() : resume()));
  on(window, "blur", letGo);

  on(stage, "pointerdown", e => {
    if (e.button > 0) return;
    if (finger) { if (e.pointerId !== finger.id) game.jump?.(); return; }
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, far: 0, jumped: false,
               low: { x: e.clientX, y: e.clientY, t: e.timeStamp } };
    try { stage.setPointerCapture(e.pointerId); } catch {}
  });
  on(stage, "pointermove", e => {
    if (!finger || e.pointerId !== finger.id) return;
    const f = finger, px = game.axis === "x" ? e.clientX - f.x : e.clientY - f.y;
    f.x = e.clientX; f.y = e.clientY;
    f.far = Math.max(f.far, Math.hypot(f.x - f.x0, f.y - f.y0));
    if (px) game.drag(px);
    if (!game.jump) return;
    // A flick up: far enough, mostly upwards, within 150 ms of its lowest point.
    const up = f.low.y - f.y;
    if (up > MINI_FLICK_PX && up > Math.abs(f.x - f.low.x) && e.timeStamp - f.low.t <= 150) { game.jump(); f.jumped = true; }
    else if (up > 0 && e.timeStamp - f.low.t <= 150) return;
    f.low = { x: f.x, y: f.y, t: e.timeStamp };
  });
  on(stage, "pointerup", e => {
    if (!finger || e.pointerId !== finger.id) return;
    const tap = e.timeStamp - finger.t0 <= MINI_TAP_MS && finger.far < MINI_TAP_PX && !finger.jumped;
    finger = null;
    if (tap) game.jump?.();
  });
  on(stage, "pointercancel", e => { if (finger?.id === e.pointerId) finger = null; });
  on(stage, "contextmenu", e => e.preventDefault());

  on(window, "keydown", e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === " " && e.target.closest?.("button, a, input")) return;   // space presses the button it is on
    if (isJump(e.key)) { e.preventDefault(); if (!e.repeat) game.jump(); }
    else if (e.key === minus || e.key === plus) { e.preventDefault(); keys.add(e.key); hold(); }
  });
  on(window, "keyup", e => { if (keys.delete(e.key)) hold(); });

  resume();
  return () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    off.forEach(fn => fn());
  };
}
