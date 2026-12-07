// The PixelLab character sheets (assets/sprites/pl/<id>.png, packed by tools/plsheets.py; numbers in pldata.js): one
// row per anim, facing east. Everyone with a sheet is drawn from it in the field and in battle; the game's moves still
// speak the old hero-sheet language (idle, run 0-11, jump 0-4, attack 0-5 with the blow on 3, crouch 1 = defend,
// crouch 2 = cast, hurt 1 = hit, hurt 2 = down), translated here into a sheet's anim and frame.
import { PL, PL_SPECIALS, PL_ALIAS } from './pldata.js';
export { PL };

export const plFile = (id) => 'sprites/pl/' + id.replace(':', '_') + '.png';
export const plImgKey = (id) => 'pl_' + id;
// the beasts' old sheet keys
const BEAST_PL = { wolf: 'wolf', wolfGrey: 'wolf', hound: 'dog' };
export const beastPl = (key) => (PL[BEAST_PL[key]] ? BEAST_PL[key] : null);

// which sheet a character wears: party 'hero:<id>', foes 'grunt:<type>', bosses 'boss:<boss>' (the villain he is, spec.v)
// or 'boss:<villain>_u' once unmasked (spec.id is then the villain's), townsfolk their NPC key or 'cand:<n>'
export function plIdOf(spec, key) {
  const k = String(key || (spec && spec.id) || '');
  let id = k;
  if (k.startsWith('hero:') || k.startsWith('grunt:')) id = k.slice(k.indexOf(':') + 1);
  else if (k.startsWith('boss:')) id = k.endsWith('_u') ? spec.id : spec.v || spec.id;
  id = PL_ALIAS[id] || id;
  return PL[id] ? id : null;
}
// the sheet's anim for a skill (a skill id, or 'ult:' + an ultimate's name without its 〔〕), or null
export function plSpecial(id, skill) {
  const S = id && PL_SPECIALS[id], a = S && S[skill];
  return a && PL[id].anims[a] ? a : null;
}
// seconds from the start of an anim to its blow (attack / special), and to its end
export function plHitTime(id, anim) { const a = PL[id] && PL[id].anims[anim]; return a ? ((a.hit ?? a.n - 1) + 0.6) / a.fps : 0.12; }
export function plLength(id, anim) { const a = PL[id] && PL[id].anims[anim]; return a ? a.n / a.fps : 0.3; }

const has = (P, n) => !!P.anims[n];
function timed(P, name, at, t) {   // at: seconds since the anim began (null: run on the clock t)
  const A = P.anims[name];
  const k = Math.floor((at != null ? at : t) * A.fps);
  return { a: name, f: A.loop || at == null ? ((k % A.n) + A.n) % A.n : Math.max(0, Math.min(A.n - 1, k)) };
}
// (old anim, old frame) -> { a, f } on the sheet. o.t: a clock (idle loops); o.at: time since this anim began;
// o.walk: a townsman's walk phase 0..1
export function plFrame(P, anim, frame, o = {}) {
  const t = o.t || 0, at = o.at;
  const first = (...n) => n.find((x) => has(P, x));
  const cyc = (name, k) => { const A = P.anims[name]; return { a: name, f: ((Math.floor(k * A.n) % A.n) + A.n) % A.n }; };
  if (anim === 'idle' && o.walk != null && first('walk', 'run')) return cyc(first('walk', 'run'), o.walk);
  if (anim === 'idle' || !first(anim, 'attack')) return timed(P, 'idle', null, t);
  if (anim === 'run') { const n = first('run', 'walk'); return o.beast ? timed(P, n, null, t) : cyc(n, (frame % 12) / 12); }
  if (anim === 'jump') {
    if (!has(P, 'jump')) return cyc(first('run', 'walk'), 0.25);
    const n = P.anims.jump.n, k = Math.max(0, Math.min(4, frame | 0));   // rising fast .. falling fast, over the middle of the clip
    return { a: 'jump', f: Math.min(n - 1, Math.round(n * 0.2 + k * (n * 0.6) / 4)) };
  }
  if (anim === 'attack' && at == null) {
    const A = P.anims.attack, h = A.hit ?? Math.floor(A.n / 2), k = Math.max(0, Math.min(5, frame | 0));
    return { a: 'attack', f: k <= 3 ? Math.round(k * h / 3) : Math.min(A.n - 1, h + Math.round((k - 3) * (A.n - 1 - h) / 2)) };
  }
  if (anim === 'crouch') return timed(P, frame === 2 ? first('cast', 'defend', 'idle') : first('defend', 'idle'), at ?? 9, t);
  if (anim === 'hurt') return frame === 2 ? timed(P, first('ko', 'hurt'), at ?? 9, t) : timed(P, first('hurt', 'idle'), at ?? 0.1, t);
  return timed(P, first(anim, 'attack'), at ?? 9, t);   // ko, defend, cast, special_<n>
}
// one frame with the feet on (X, Y - 1), facing east
export function drawPL(g, img, P, a, f, X, Y) {
  const A = P.anims[a]; if (!img || !A) return;
  g.drawImage(img, f * P.w, A.row * P.h, P.w, P.h, X - P.ax, Y - P.ay, P.w, P.h);
}
