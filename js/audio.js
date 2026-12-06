// Sound: open-licence music (cut from Moonshadow Castle II's soundtrack, see CREDITS.md), crossfaded between places,
// and sound effects synthesized with WebAudio (after Sword Qi). Nothing plays until the first tap or key.
let ac = null, master = null, sfxBus = null, noise = null;
let muted = false, musicVol = 0.55;
try { muted = localStorage.getItem('jh-muted') === '1'; } catch (e) { /* storage blocked */ }
export const isMuted = () => muted;
let cur = null, curName = '';
const OGG = { battle: 1, cave: 1 };
const fading = [];

export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : 1;
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4;
      master.connect(comp); comp.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
  }
  if (ac && ac.state === 'suspended') ac.resume();
  if (cur && cur.paused && !muted) cur.play().catch(() => {});
}
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('jh-muted', m ? '1' : '0'); } catch (e) { /* storage blocked */ }
  if (master) master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, 0.03);
  if (cur) { cur.muted = m; if (!m && cur.paused) cur.play().catch(() => {}); }
}

// ---- music: one track per place; a change fades the old one out over a second
export function music(name, loop = true) {
  if (name === curName) return;
  curName = name;
  if (cur) { const old = cur; fading.push(old); }
  cur = null;
  if (!name) return;
  const a = new Audio('assets/music/' + name + (OGG[name] ? '.ogg' : '.mp3'));
  a.loop = loop; a.volume = 0; a.muted = muted; a.preload = 'auto';
  a._target = musicVol;
  cur = a;
  if (ac) a.play().catch(() => {});
}
export const musicName = () => curName;
export function duck(k) { if (cur) cur._target = musicVol * k; }
export function tickMusic(dt) {
  if (cur) {
    if (cur.paused && ac && ac.state === 'running' && !muted && !cur.ended) cur.play().catch(() => {});
    const t = cur._target; cur.volume = Math.max(0, Math.min(1, cur.volume + Math.sign(t - cur.volume) * Math.min(Math.abs(t - cur.volume), dt * 0.8)));
  }
  for (let i = fading.length - 1; i >= 0; i--) {
    const a = fading[i]; a.volume = Math.max(0, a.volume - dt * 0.9);
    if (a.volume <= 0.001) { a.pause(); a.src = ''; fading.splice(i, 1); }
  }
}

// ---- building blocks
const now = () => ac.currentTime;
function env(g, t0, peak, a, d) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); }
function noiseSrc(t0, dur) { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.start(t0, Math.random()); s.stop(t0 + dur + 0.05); return s; }
function filt(type, f, q = 1) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
function chain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
function tone(type, f0, f1, t0, dur, peak, a = 0.005) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
  env(g, t0, peak, a, dur); chain(o, g, sfxBus); o.start(t0); o.stop(t0 + a + dur + 0.05);
}
function hiss(t, dur, type, f, q, peak, f1) {
  const s = noiseSrc(t, dur), b = filt(type, f, q), g = ac.createGain();
  if (f1) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8); }
  env(g, t, peak, Math.min(0.02, dur * 0.3), dur); chain(s, b, g, sfxBus);
}
const ok = () => ac && !muted;

// ---- the sounds
export const sfx = {
  swing(k = 1) { if (!ok()) return; const t = now(); hiss(t, 0.16, 'bandpass', 500 * k, 1.4, 0.35, 3200 * k); },
  hit(heavy) { if (!ok()) return; const t = now(); hiss(t, 0.12, 'highpass', 1600, 1, heavy ? 0.6 : 0.4); tone('sine', heavy ? 140 : 190, 50, t, heavy ? 0.25 : 0.14, heavy ? 0.7 : 0.45, 0.002); tone('square', 900, 200, t, 0.05, 0.05, 0.001); },
  clang() { if (!ok()) return; const t = now(); [2100, 3150, 4400].forEach((f, i) => tone('sine', f, f * 0.99, t, 0.35 - i * 0.07, 0.07, 0.002)); hiss(t, 0.06, 'highpass', 5000, 1, 0.12); },
  hurt() { if (!ok()) return; const t = now(); tone('sawtooth', 220, 90, t, 0.18, 0.12, 0.003); hiss(t, 0.15, 'lowpass', 900, 1, 0.3); },
  jump() { if (!ok()) return; const t = now(); hiss(t, 0.12, 'bandpass', 300, 1.2, 0.12, 1400); },
  land() { if (!ok()) return; const t = now(); hiss(t, 0.06, 'lowpass', 500, 1, 0.12); },
  dash() { if (!ok()) return; const t = now(); hiss(t, 0.22, 'bandpass', 2400, 2, 0.25, 600); },
  qi() { if (!ok()) return; const t = now(); hiss(t, 0.45, 'bandpass', 700, 3, 0.45, 5000); tone('sawtooth', 220, 880, t, 0.22, 0.04, 0.02); },
  coin() { if (!ok()) return; const t = now(); tone('square', 1568, 1560, t, 0.06, 0.05, 0.002); tone('square', 2093, 2090, t + 0.06, 0.12, 0.05, 0.002); },
  heal() { if (!ok()) return; const t = now(); [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f, t + i * 0.07, 0.3, 0.07, 0.01)); },
  level() { if (!ok()) return; const t = now(); [392, 523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, t + i * 0.09, 0.4, 0.09, 0.01)); },
  menu() { if (!ok()) return; const t = now(); tone('square', 1200, 1100, t, 0.03, 0.035, 0.001); },
  select() { if (!ok()) return; const t = now(); tone('square', 900, 880, t, 0.04, 0.05, 0.001); tone('sine', 1760, 1750, t + 0.04, 0.18, 0.05, 0.002); },
  deny() { if (!ok()) return; const t = now(); tone('square', 200, 160, t, 0.12, 0.06, 0.002); },
  talk() { if (!ok()) return; const t = now(); tone('sine', 660 + Math.random() * 120, 600, t, 0.03, 0.03, 0.002); },
  drum(p = 0.8) { if (!ok()) return; const t = now(); tone('sine', 110, 46, t, 0.9, p, 0.004); tone('triangle', 180, 60, t, 0.25, p * 0.3, 0.002); hiss(t, 0.12, 'lowpass', 1200, 1, p * 0.3); },
  gong() { if (!ok()) return; const t = now(); [196, 233, 294, 415].forEach((f, i) => tone('sine', f, f * 0.98, t, 2.6 - i * 0.4, 0.16, 0.01)); hiss(t, 0.5, 'bandpass', 900, 0.7, 0.12); },
  slash() { if (!ok()) return; const t = now(); hiss(t, 0.25, 'highpass', 1800, 1, 0.8); tone('square', 1800, 300, t, 0.09, 0.07, 0.002); tone('sine', 120, 32, t, 0.9, 0.8, 0.003); hiss(t, 0.9, 'lowpass', 500, 1, 0.45); [1760, 2350].forEach((f) => tone('sine', f, f * 0.98, t + 0.01, 1.6, 0.05, 0.003)); },
  thud() { if (!ok()) return; const t = now(); tone('sine', 90, 30, t, 0.5, 0.8, 0.004); hiss(t, 0.5, 'lowpass', 380, 1, 0.5); },
  arrow() { if (!ok()) return; const t = now(); hiss(t, 0.18, 'bandpass', 3000, 4, 0.18, 1200); },
  bark() { if (!ok()) return; const t = now(); tone('sawtooth', 380, 180, t, 0.09, 0.12, 0.003); tone('sawtooth', 420, 200, t + 0.12, 0.08, 0.1, 0.003); },
  poof() { if (!ok()) return; const t = now(); hiss(t, 0.35, 'lowpass', 1200, 1, 0.3, 300); },
  fire() { if (!ok()) return; const t = now(); hiss(t, 0.6, 'lowpass', 900, 0.8, 0.35, 2000); },
  door() { if (!ok()) return; const t = now(); tone('triangle', 180, 120, t, 0.15, 0.1, 0.01); hiss(t, 0.12, 'bandpass', 600, 2, 0.08); },
};
