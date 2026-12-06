// Keyboard, gamepad and touch, merged into one set of buttons:
// left right up down, atk (J), jump (K), dodge (L), qi (I), guard (O / F), talk (E / up), menu (Esc / M), med (U), ok, back.
// `held` is the state now; `hit` the buttons pressed since the last frame (cleared by endFrame()).
export const held = {}, hit = {};
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  KeyJ: 'atk', KeyZ: 'atk', KeyK: 'jump', Space: 'jump', KeyX: 'jump', KeyL: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyC: 'dodge',
  KeyI: 'qi', KeyV: 'qi', KeyO: 'guard', KeyF: 'guard', KeyE: 'talk', Enter: 'ok', NumpadEnter: 'ok', Escape: 'menu', KeyM: 'map', Tab: 'menu', KeyU: 'med', Backspace: 'back', KeyQ: 'prevM', KeyR: 'nextM', PageUp: 'prevM', PageDown: 'nextM',
};
export let lastDevice = 'key';
const press = (b) => { if (!held[b]) hit[b] = true; held[b] = true; };
const release = (b) => { held[b] = false; };
addEventListener('keydown', (e) => {
  const b = KEYS[e.code]; if (!b) return;
  lastDevice = 'key';
  if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Backspace') e.preventDefault();
  if (!e.repeat) press(b);
  if (b === 'jump' || b === 'atk') hit._okAlt = true;
});
addEventListener('keyup', (e) => { const b = KEYS[e.code]; if (b) release(b); });
addEventListener('blur', () => { for (const k in held) held[k] = false; });

// ---- simulated input (tests): __jh.press('atk'), __jh.hold('right', true)
const sim = {};
export function simHold(b, on) { sim[b] = on; if (on) press(b); else release(b); }
export function simPress(b) { hit[b] = true; }

// ---- gamepad (standard mapping)
const PAD = { 0: 'jump', 1: 'dodge', 2: 'atk', 3: 'qi', 4: 'med', 5: 'talk', 6: 'guard', 7: 'guard', 9: 'menu', 8: 'map', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const padPrev = {};
export function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const now = {};
  for (const p of pads) {
    if (!p) continue;
    for (const i in PAD) if (p.buttons[i] && p.buttons[i].pressed) now[PAD[i]] = true;
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    if (ax < -0.45) now.left = true; if (ax > 0.45) now.right = true; if (ay < -0.6) now.up = true; if (ay > 0.6) now.down = true;
  }
  for (const b of new Set([...Object.keys(now), ...Object.keys(padPrev)])) {
    if (now[b] && !padPrev[b]) { press(b); lastDevice = 'pad'; if (b === 'jump') hit.ok = true; if (b === 'dodge') hit.back = true; }
    if (!now[b] && padPrev[b] && !touchHeld[b] && !sim[b]) release(b);
    padPrev[b] = !!now[b];
  }
}

// ---- touch: a stick on the left, buttons on the right (positions set by the UI each frame, in screen pixels)
export const touch = { on: false, stick: null, buttons: [], taps: [] };
const touchHeld = {};
const pointers = new Map();
export function setTouchLayout(stick, buttons) { touch.stickArea = stick; touch.buttons = buttons; }
function stickDirs(p) {
  const s = touch.stickArea; if (!s) return {};
  const dx = p.x - p.ox, dy = p.y - p.oy, r = s.r * 0.35, d = {};
  if (dx < -r) d.left = true; if (dx > r) d.right = true; if (dy < -r * 1.4) d.up = true; if (dy > r * 1.2) d.down = true;
  return d;
}
function applyTouch() {
  const want = {};
  for (const p of pointers.values()) {
    if (p.kind === 'stick') Object.assign(want, stickDirs(p));
    else if (p.kind === 'btn') want[p.b] = true;
  }
  for (const b of new Set([...Object.keys(want), ...Object.keys(touchHeld)])) {
    if (want[b] && !touchHeld[b]) press(b);
    if (!want[b] && touchHeld[b] && !padPrev[b] && !sim[b]) release(b);
    touchHeld[b] = !!want[b];
  }
  touch.stick = [...pointers.values()].find((p) => p.kind === 'stick') || null;
}
export function bindPointer(el) {
  el.addEventListener('pointerdown', (e) => {
    const dpr = window.devicePixelRatio || 1, x = e.clientX * dpr, y = e.clientY * dpr;
    if (e.pointerType === 'touch') { touch.on = true; lastDevice = 'touch'; }
    touch.taps.push({ x, y, touch: e.pointerType === 'touch' });
    if (e.pointerType !== 'touch' && !touch.on) return;
    if (!touch.active) return;
    const btn = touch.buttons.find((b) => Math.hypot(x - b.x, y - b.y) < b.r * 1.15);
    if (btn) { pointers.set(e.pointerId, { kind: 'btn', b: btn.b }); if (btn.b === 'talk' || btn.b === 'menu' || btn.b === 'map' || btn.b === 'med') hit[btn.b] = true; }
    else if (touch.stickArea && x < touch.stickArea.maxX && y > touch.stickArea.minY) pointers.set(e.pointerId, { kind: 'stick', ox: x, oy: y, x, y });
    applyTouch();
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  el.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId); if (!p) return;
    const dpr = window.devicePixelRatio || 1; p.x = e.clientX * dpr; p.y = e.clientY * dpr;
    if (p.kind === 'stick' && touch.stickArea) { // the base follows a finger that strays far
      const R = touch.stickArea.r, dx = p.x - p.ox, dy = p.y - p.oy, d = Math.hypot(dx, dy);
      if (d > R) { p.ox = p.x - dx / d * R; p.oy = p.y - dy / d * R; }
    }
    applyTouch();
  });
  const up = (e) => { pointers.delete(e.pointerId); applyTouch(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
export function endFrame() { for (const k in hit) delete hit[k]; touch.taps.length = 0; }
export function clearAll() { for (const k in hit) delete hit[k]; }
