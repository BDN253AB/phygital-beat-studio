/* =====================================================================
   PHYGITAL BEAT STUDIO v1 — gebouwd op PhygitalBeatSliert Live (beats-patronen/live), als losse kopie.
   Anders dan daar: de vormen zijn uitsnedes van eigen werk (werk.js), en er is een vijfde bel
   met zes pads voor eigen samples. De sampler zelf (opnemen, inladen, knippen) staat in sampler.js.
   ===================================================================== */
(() => {
'use strict';
if (matchMedia('(pointer: coarse)').matches) window.BUFFER = .04;      // telefoon: iets meer geluid vooruit klaarzetten, dan kraakt het niet als het druk wordt
const K = BOUWER.kit, { INST, DIRS, DIR_ORDER: GENRES, TYPES, SWEET, STYLE, C, W3, K3, vis, rgba, mixc, clamp, lerp } = K;
const TAU = Math.PI * 2, $ = id => document.getElementById(id);

const EIGEN = 'eigen', DIR_ORDER = [...GENRES, EIGEN];      // de bel met eigen samples hangt midden in de sliert

/* ================= 0. eigen werk: beeld en kleur ================= */
const werk = {}, sleutel = s => s.g + '-' + (s.pad || s.type);
const licht = c => { const m = Math.max(...c); return m < 125 ? c.map(x => Math.round(x * 125 / Math.max(m, 1))) : c; }, bont = f => f.reduce((a, b) => Math.max(...b) - Math.min(...b) > (Math.max(...a) - Math.min(...a)) * 1.6 ? b : a);      // heel donkere kleuren iets op, anders vallen ze weg
for (const k in WERK) { const q = VORM.werk[k]; q.k = licht(q.k); for (const v of q.v) v.k = licht(v.k); werk[k] = { naam: WERK[k].naam, v: q, fel: [bont([q.k, ...q.v.map(v => v.k)]), q.k, ...q.v.map(v => v.k)] }; }
/* de huid: het materiaal van het werk zelf (glans, nerf, licht), teruggebracht tot de kleuren van de vorm. Gemaakt door gereedschap/abstraheer.py */
const HUID = {}; for (const k of [...Object.keys(VORM.werk), ...Object.keys(VORM.deel)]) { const q = VORM.werk[k] || VORM.deel[k], im = HUID[k] = new Image(); im.onload = () => deel[k] && kleinBeeld(k); im.bron = `huid/${k}.webp`; if (VORM.deel[k] || k.startsWith('downtempo') || k.endsWith('-kick')) im.src = im.bron; q.h = [[k, q.x, 1]]; }
const GROND = {}; for (const k in VORM.grond) { GROND[k] = new Image(); if (k === 'downtempo') GROND[k].src = `deel/grond-${k}.webp`; }
const ontleden = new Map();
function ontleed(css) { if (Array.isArray(css)) return [css, 1]; let q = ontleden.get(css); if (q) return q; if (ontleden.size > 900) ontleden.clear(); if (css[0] === '#') { const h = css.length < 5 ? [...css.slice(1)].map(x => x + x).join('') : css.slice(1); q = [[0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)), 1]; } else { const m = css.match(/[\d.]+/g).map(Number); q = [m.slice(0, 3), m[3] ?? 1]; } ontleden.set(css, q); return q; }
/* Een vorm is een omtrek (o), soms een gat (g), een kleur (k) en hooguit drie vlakken (v). Alles gemeten in eigen werk; hier wordt het alleen vervormd. */
function lus(P) { const n = P.length; let a = P[n - 1], b = P[0]; g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (let i = 0; i < n; i++) { a = b; b = P[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); }
const punt0 = P => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; }, schuifP = (A, B, m) => A.map((p, i) => [p[0] + (B[i][0] - p[0]) * m, p[1] + (B[i][1] - p[1]) * m]), slink = P => { const c = punt0(P); return P.map(() => c); };
function tussen(a, b, m) {             // de ene vorm groeit over in de andere: punt voor punt, vlak voor vlak
  if (m <= .001) return a; if (m >= .999) return b; const n = Math.max(a.v.length, b.v.length), v = []; for (let i = 0; i < n; i++) { const p = a.v[i], q = b.v[i]; v.push({ k: mixc((p || q).k, (q || p).k, m), p: schuifP(p ? p.p : slink(q.p), q ? q.p : slink(p.p), m) }); }
  return { o: schuifP(a.o, b.o, m), g: a.g || b.g ? schuifP(a.g || slink(b.g), b.g || slink(a.g), m) : null, k: mixc(a.k, b.k, m), v, h: [...a.h.map(h => [h[0], h[1], h[2] * (1 - m)]), ...b.h.map(h => [h[0], h[1], h[2] * m])] };
}
/* tekent een vorm rond 0,0. o: rand = karakter 0..1 (rond naar stekelig), leeft = eigen beweging, vlak = verschoven tweede kleur, lijn = alleen de omtrek, vul = dekking van de vulling, k = andere kleur, gek = 0..1 */
function teken(q, r, o = {}) {
  const e = o.rand ?? .35, n = q.o.length, st = Math.max(0, e - .4) * .42 + (o.gek || 0) * .4, zacht1 = Math.max(0, .35 - e) * 1.5, t = NOW * (1 + (o.gek || 0) * 5), z = o.leeft ?? 0, buig = (x, y, i) => { const a = Math.atan2(y, x), d = Math.hypot(x, y); let f = 1 + (.022 + (o.gek || 0) * .09) * Math.sin(3 * a + z * 3 + t * .9) + .016 * Math.sin(5 * a - z * 2 - t * .7); if (i >= 0 && st > .004) f += st * (Math.pow(Math.abs(Math.cos(i / 8 * Math.PI)), 3) * 1.5 - .45); let R = d * f; if (zacht1) R += (Math.min(1.05, .75 + d * .2) - R) * zacht1; return [Math.cos(a) * R * r, Math.sin(a) * R * r]; };
  const grof = r < 34 ? 3 : r < 70 ? 2 : 1, minder = (P, n) => n < 2 ? P : P.filter((_, i) => i % n === 0), O = []; for (let i = 0; i < n; i += st > .004 ? Math.min(2, grof) : grof) O.push(buig(q.o[i][0], q.o[i][1], i)); const Gt = q.g && q.g.map(p => buig(p[0], p[1], -1)), k = o.k || q.k, a0 = g.globalAlpha, omtrek = () => { g.beginPath(); lus(O); if (Gt) lus(Gt); }, vul = o.vul ?? 1;
  if (o.vlak) { g.save(); g.translate(-o.vlak, o.vlak * .45); omtrek(); g.fillStyle = rgba(o.k2 || (q.v[0] ? q.v[0].k : C.hot)); g.fill('evenodd'); g.restore(); }
  omtrek(); if (o.onder) { g.fillStyle = o.onder; g.fill('evenodd'); }
  if (vul > .01) { g.globalAlpha = a0 * vul; g.fillStyle = rgba(k); g.fill('evenodd'); if (!o.effen) for (const v of q.v) { g.beginPath(); lus(minder(v.p, grof > 1 ? 2 : 1).map(p => buig(p[0], p[1], -1))); g.fillStyle = rgba(o.k ? mixc(o.k, W3, .3) : v.k); g.fill(); }
    if (!o.effen && !o.k && r > 11 && q.h) { g.save(); omtrek(); g.clip('evenodd'); for (const [n, x, a] of q.h) { const im = HUID[n]; if (!im.src) im.src = im.bron; if (a > .02 && im.complete && im.naturalWidth) { g.globalAlpha = a0 * vul * a * (o.huid ?? .94); g.drawImage(im, x[0] * r, x[1] * r, x[2] * r, x[3] * r); } } g.restore(); }
    g.globalAlpha = a0; }
  if (o.lijn) { omtrek(); g.lineJoin = 'round'; g.lineWidth = o.lijn; g.strokeStyle = o.lijnk || rgba(k); g.stroke(); }
}
/* ================= 0b. knoppen en andere onderdelen: dezelfde platte vormen ================= */
const deel = {};
for (const k in VORM.deel) { const q = VORM.deel[k], c = document.createElement('canvas'), x = c.getContext('2d'); let a = 9, b = 9, A = -9, B = -9; for (const p of q.o) { a = Math.min(a, p[0]); A = Math.max(A, p[0]); b = Math.min(b, p[1]); B = Math.max(B, p[1]); } const f = 150 / Math.max(A - a, B - b); c.width = Math.ceil((A - a) * f) + 8; c.height = Math.ceil((B - b) * f) + 8; deel[k] = { v: q, w: c.width, h: c.height, klein: c, x, f, a, b }; }
function kleinBeeld(k) { const w = deel[k], g0 = g; g = w.x; g.clearRect(0, 0, w.w, w.h); g.save(); g.translate(4 - w.a * w.f, 4 - w.b * w.f); teken(w.v, w.f); g.restore(); g = g0; }
function getint(naam, c, max) { const q = document.createElement('canvas'); q.width = q.height = max; const x = q.getContext('2d'); x.fillStyle = rgba(c); x.beginPath(); x.ellipse(max / 2, max / 2, max * .48, max * .44, .4, 0, TAU); x.fill(); return q; }      // een platte kraal, voor de sampler
// een onderdeel neerzetten; r is ongeveer de halve maat. vlak = vlakke kleur eronder, verschoven
function zet(naam, x, y, r, o = {}) { const w = deel[naam]; if (!w || r <= 0) return; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.sx || o.sy) g.scale(o.sx || 1, o.sy || 1); g.globalAlpha *= o.a ?? 1; teken(w.v, r, { leeft: r * .1, ...o, rot: 0 }); g.restore(); }
// een lint: een vlakke lijn. 'stof:naam' = de kleur van die stijl
function lint(P, lw, css) {
  if (P.length < 2) return; if (typeof css === 'string' && css.startsWith('stof:')) css = rgba(STYLE[css.slice(5)].glow); else if (Array.isArray(css)) css = rgba(css);
  g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length - 1; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); const z = P[P.length - 1]; g.lineTo(z[0], z[1]); g.lineCap = g.lineJoin = 'round'; g.lineWidth = lw * .62; g.strokeStyle = css; g.stroke();
}
function bol(x, y, r, css) { if (r <= 0) return; g.fillStyle = Array.isArray(css) ? rgba(css) : css; g.beginPath(); g.ellipse(x, y, r, r * .92, .5, 0, TAU); g.fill(); }
DIRS[EIGEN] = { ...DIRS.downtempo, pat: {} };
STYLE[EIGEN] = { ...STYLE.drill, rims: [C.orange, C.pink, C.lemon, C.cyan], glow: C.orange, bolt: C.orange, neb: [C.orange, C.pink, C.cyan], col: { ...STYLE.drill.col, sample: C.orange } };
{ const i = { downtempo: 0, reggaeton: 0, groove: 0, bounce: 0, schranz: 3, drill: 1, hardstyle: 0, breakcore: 0, terror: 0, eigen: 0 }; for (const k in i) STYLE[k] = { ...STYLE[k], glow: VORM.palet[k][i[k]], neb: VORM.palet[k], rims: VORM.palet[k], col: { ...STYLE[k].col } }; }
const kleurVan = s => s.deel ? DEELKLEUR[s.deel] : s.type === 'sample' ? werk[sleutel(s)].fel[0] : STYLE[s.g].col[s.type];

/* ================= 1. toestand ================= */
const ROLES = ['kick', 'knal', 'bas', 'tik', 'klap', 'perc', 'akkoord', 'melodie'];
const SOLO = { bas: 1 }, KICKS = { kick: 1, knal: 1 };               // één bas tegelijk; van de kicks mogen er drie samen
const DRUMS = { kick: 1, knal: 1, bas: 1, tik: 1, klap: 1, perc: 1 };
const PADS = ['pad1', 'pad2', 'pad3', 'pad4', 'pad5', 'pad6'];
const START = { kick: .62, knal: .5, bas: .62, tik: .5, klap: .55, perc: .5, akkoord: .5, melodie: .5 };
const INTRO = { downtempo: ['perc', 'akkoord'], reggaeton: ['tik', 'akkoord'], groove: ['tik', 'perc'], bounce: ['bas', 'tik'], schranz: ['tik', 'perc'], drill: ['akkoord', 'tik'], hardstyle: ['kick', 'bas'], breakcore: ['perc', 'tik'], terror: ['kick', 'perc'] };   // zo klein begint een jam; de rest zet je zelf aan
const BPMS = [90, 95, 100, 105, 120, 125, 130, 140, 142, 145, 150, 155, 160, 165, 170, 175, 180, 190, 200, 210];
const bpmPlek = () => { const b = T.bpm; if (b <= BPMS[0]) return 0; for (let i = 1; i < BPMS.length; i++) if (b <= BPMS[i]) return i - (BPMS[i] - b) / (BPMS[i] - BPMS[i - 1]); return BPMS.length - 1; };      // een sample kan ook 97,3 opgeven
// wie bepaalt het tempo: 'sample' = de beat schikt zich naar het eerste ingemixte sample, 'beat' = andersom
const deck = { intro: null, vocal: null, outro: null };      // van de startpagina
let leidt = 'sample'; const kanLeiden = s => !!(s.on && s.lus && (s.lus.M.beat || s.lus.M.past)), allen = () => deck.intro ? [deck.intro, ...shapes] : shapes, leider = () => leidt === 'sample' ? allen().find(kanLeiden) : null;
function volgSample(s) { if (leidt !== 'sample' || !kanLeiden(s) || allen().some(o => o !== s && kanLeiden(o))) return false; T.bpm = s.lus.M.bpm; if (K.ac) delays(); return true; }
function wieLeidt(w) { leidt = w; if (w === 'sample') { const s = leider(); if (s) T.bpm = s.lus.M.bpm; } else if (allen().some(kanLeiden)) T.bpm = DIRS[key].bpm; if (K.ac) delays(); }
// de tweede kick: per genre een heel ander soort klap, met een ritme dat tussen de eerste door valt
const KNAL = {
  downtempo: { pat: '......x......x..', k: k => ({ f0: 190, f1: 92, sw: .05, dec: .2, drive: .05, skin: 1 }) },          // droge handtrom
  reggaeton: { pat: '...x..x....x..x.', k: k => ({ f0: 420, f1: 78, sw: .035, dec: .15, drive: .35 }) },                 // korte, harde bonk
  schranz: { pat: '..x...x...x...x.', k: k => ({ f0: 260, f1: 62, sw: .07, dec: .17, drive: 1 }) },                      // rauwe stamp op de tegentel
  groove: { pat: '......x...x...x.', k: k => ({ f0: 210, f1: 88, sw: .045, dec: .2, drive: .15, skin: 1 }) },             // strak vel, tussen de stampen door
  bounce: { pat: '...x..x....x..x.', k: k => ({ f0: 460, f1: 82, sw: .03, dec: .14, drive: .45 }) },                  // korte, harde bonk
  hardstyle: { pat: '......x...x..x..', k: k => ({ kind: 'staart', f0: 1500, f1: 65, hold: .13, drive: 9, mid: 1500 }) },    // korte toktok tussen de grote stampen
  breakcore: { pat: '...x..x..x....xx', k: k => ({ f0: 420, f1: 44, sw: .06, dec: .3, drive: .9 }) },                  // lage bom die struikelt
  terror: { pat: '..x...x...x.x.x.', k: k => ({ kind: 'staart', f0: 900, f1: 82, hold: .09, drive: 60, mid: 2800 }) },      // drilboor op de tegentel
  drill: { pat: '......x.......x.', k: k => ({ f0: 150, f1: 50, sw: .16, dec: .5, drive: .25 }) },                       // lange glijdende dreun
};
TYPES.sample = { ...TYPES.kick, gain: 1 };
TYPES.knal = { ...TYPES.kick, gain: .8 };
for (const g of GENRES) { const p = KNAL[g].pat; DIRS[g].pat.knal = [p, p, p]; STYLE[g].col.knal = { downtempo: C.lemon, reggaeton: C.hot, schranz: C.mint, drill: C.lemon }[g] || C.hot; KNAL[g].D = { ...DIRS[g], kick: KNAL[g].k(DIRS[g].kick) }; }
const T = { v: 1, dir: 'downtempo', bpm: 100, raw: .5, sections: [] };   // de vorm die de bouwer verwacht
K.setT(T);
const shapes = [], genres = {};
for (const g of GENRES) for (const type of ROLES) if (werk[g + '-' + type]) STYLE[g].col[type] = werk[g + '-' + type].fel[0];      // de kleur van een klank komt uit het werk
genres[EIGEN] = { vol: .7, cell: { id: 'live-' + EIGEN } };
for (const g of GENRES) {
  genres[g] = { vol: .7, cell: { id: 'live-' + g } };
  for (const type of ROLES) shapes.push({ id: 'live-' + g + '-' + type, g, type, size: START[type], edge: .35, pitch: 0, seed: null, vr: 0, on: false,
    pat: DIRS[g].pat[type] ? DIRS[g].pat[type][1].split('') : DIRS[g].mel[1].split(''), filt: .5, room: 0 });
}
// een pad: clip = het geluid, a en b = begin en eind in seconden, sl = in hoeveel stukken, kies = welk stuk een nieuwe stap krijgt
for (const pad of PADS) shapes.push({ id: 'live-eigen-' + pad, g: EIGEN, type: 'sample', pad, size: .55, edge: .35, pitch: 0, seed: null, vr: 0, on: false, pat: Array(16).fill('.'), filt: .5, room: 0, clip: null, a: 0, b: 0, sl: 1, kies: 0, auto: true });
// deuntjes: cijfer = trede van de toonladder, streepje = aanhouden, punt = stil
const TUNES = {
  downtempo: ['0---2---3-------', '....4-3.2-....0-', '2-..3-2-0-......', '0..2..4---3-2-..', '5-..4-..2---....', '....0---..2-3---'],
  reggaeton: ['0-.2-.4-..3-2-..', '....4-5-4-..2---', '2..2..3-..1..0--', '7---6-4-....4-5-', '0-......2-1-0---', '4-.4-.5-4-2-....'],
  schranz: ['0...0..1....0...', '..0...0...3...0.', '4---....3---....', '0.0.....1.1.....', '......0.1.3.4...', '0---....1---....'],
  groove: ['0..0..3...2.0...', '0.0...0.3.....4.', '4..4..3..2..0...', '0..3..0..4..3.2.', '7.....4...3.0...', '..0...0..3...0.0'],
  bounce: ['4.4.2.4.5.4.2.0.', '0.2.4.2.0.2.4.6.', '7...4.4.5...2.2.', '4..4..5..4..2.2.', '0-..4-..2-..6-..', '7.6.5.4.5.4.2.4.'],
  hardstyle: ['0-.0-.2-3-.2-.0.', '4-.4-.5-4-.2-.0.', '0.0.0.2.3.3.2.4.', '7--.6--.4--.2-3-', '0-0-4-4-3-3-2-2-', '4.3.2.0.4.3.2.5.'],
  breakcore: ['0.2.4.7.4.2.1...', '7.6.4.2.7.6.4.1.', '4...2...0..2.4.6', '0.4.2.4.0.4.2.4.', '5..4..2..1..2.4.', '0...7...6...4.2.'],
  terror: ['0---3-1-0---6-4-', '0-0-0-1-0-0-3-1-', '4-----3-0-------', '0.0.0.0.1.1.3.3.', '0-------1---3---', '6-4-3-1-0---0---'],
  drill: ['4-....2-....0---', '....0-1-2---....', '7-..6-..4---....', '0-....4-3-......', '2---1---0---....', '..4-..4-5---2-..'],
};
/* intro, vocal en outro als vormen op de lijn. Ze staan niet tussen de shapes: het geluid blijft van het mengpaneel (M.lagen en run.stuk), dit zijn de knoppen eraan.
   Tik = loopt of loopt niet, vasthouden = stotteren, en de ring en de vier schuiven werken erop zoals bij elke andere vorm. */
const DEELBEELD = { intro: 'handen', vocal: 'lippen', outro: 'ufo' }, DEELKLEUR = { intro: [255, 47, 142], vocal: [255, 74, 42], outro: [143, 107, 255] };
const delen = Object.keys(DEELBEELD).map(k => ({ id: 'live-deel-' + k, g: EIGEN, type: 'deel', deel: k, size: .6, edge: .35, pitch: 0, filt: .5, room: 0, seed: null, vr: 0, pat: Array(16).fill('x'), get on() { return !!M.lagen[k] || mengStand(k) > .01; }, set on(v) {} })), deelVan = Object.fromEntries(delen.map(s => [s.deel, s])), elk = [...shapes, ...delen];
TYPES.deel = { ...TYPES.kick, gain: 1 };
const note = c => c !== '.' && c !== '-', topOf = s => Math.min(9, DIRS[s.g].scale.length * 2 - 1);
function freshTunes() { for (const s of shapes) if (s.type === 'melodie') { s.tune = Math.random() * 6 | 0; s.pat = [...TUNES[s.g][s.tune]]; s.eigen = false; s.mijn = null; } }   // elke keer een ander begin
freshTunes();
let sel = shapes.find(s => s.g === 'downtempo' && s.type === 'perc'), key = 'downtempo', pending = null, run = null, state = 'stil';   // stil · speelt · sluit · klaar
const pads = { bouw: 0, hak: 0, gat: 0, mond: 0 };                  // ingedrukt?
let strip = [];                                                     // het spoor van de jam: per maat één kraal
const byId = (g, type) => shapes.find(s => s.g === g && s.type === type) || shapes.find(s => s.g === g);
const hitChar = s => s.type === 'sample' ? s.kies.toString(36) : s.type === 'perc' ? DIRS[s.g].perc : s.type === 'akkoord' ? 's' : s.type === 'melodie' ? '0' : 'x';

/* ================= 2. geluid per vorm ================= */
let master = null;
const chan = { m: new Map(), has(s) { return this.m.has(s); }, get(s) { return this.m.get(s) || (master ? kanaal(s) : undefined); } };      // een kanaal komt er pas als de vorm meedoet
function kanaal(s) {                 // elke vorm: eigen volume, filter en ruimte, dus draaien hoor je meteen
  const ac = K.ac, mk = dest => { const i = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(), e = ac.createGain(), r = ac.createGain(); f.Q.value = 1.1; g.gain.value = 0; e.gain.value = r.gain.value = 0;
    p.pan.value = { tik: .25, perc: -.35, melodie: .12 }[s.type] || 0; i.connect(f); f.connect(g); g.connect(p); p.connect(dest); g.connect(e); e.connect(master.dly); g.connect(r); r.connect(master.rev); return { i, f, g, e, r }; };
  const a = mk(master.drum), b = mk(master.music), rv = ac.createGain(), dl = ac.createGain(); rv.gain.value = dl.gain.value = 0; rv.connect(master.rev); dl.connect(master.dly);
  const B = { drum: a.i, music: b.i, rev: rv, dly: dl }, c = { a, b, rv, dl, B }; B.at = () => B; chan.m.set(s, c); apply(s, 0); return c;
}
function now() { return K.ac ? K.ac.currentTime : 0; }
function wake() {
  K.audio(); const ac = K.ac; if (ac.state !== 'running') ac.resume();
  if (master) return;
  const real = K.buses(), gate = k => { const g = ac.createGain(); g.connect(real[k]); return g; };
  master = { drum: gate('drum'), music: gate('music'), rev: gate('rev'), dly: gate('dly') }; master.at = () => master;
  for (const s of shapes) if (s.g === EIGEN || s.g === mo.naar) kanaal(s);
  delays(); initRec();
}
/* ---- het mengpaneel ----
   Vijf standen van 0 tot 1: beat, sample, vocal, intro en outro. Intro, vocal en outro kunnen er elk als laag overheen lopen, gelijk op de maat, zolang hun stand boven nul is.
   Begon de track met een intro of vocal, dan regelen dezelfde schuiven die. M.doel = waar een stand vanzelf naartoe loopt, in twee maten. */
const M = { beat: 1, sample: 1, doel: {}, lagen: {}, lt: 0 }, mijnStuk = d => { const S = run && run.stuk; return S && S.soort === d ? S : null; }, eigenAan = () => shapes.filter(s => s.g === EIGEN && s.on && s.clip);
function mengStand(k) {
  const S = run && run.stuk, onder = S && !S.los; if (k === 'beat') return run && run.wilIntro === true ? 0 : (onder ? S.beat : 1) * M.beat;
  if (k === 'sample') { const l = eigenAan(); return !l.length || run && run.wilIntro === true ? 0 : (onder && !l.some(s => S.in && S.in.has(rol(s))) ? S.beat : 1) * M.sample; }
  const e = mijnStuk(k); return e ? 1 - e.fade : M.lagen[k] ? M.lagen[k].stand : 0;
}
function sampleErin() {                // niets aan? dan het laatst gebruikte sample, anders het eerste
  let l = eigenAan(); if (!l.length) { const v = shapes.filter(s => s.g === EIGEN && s.clip), q = v.filter(s => s.wasAan); for (const s of q.length ? q : v.slice(0, 1)) setOn(s, true); l = eigenAan(); } if (alleen()) for (const s of l) erin(s); return l.length;
}
function mengZet(k, x, vast, zelfLoop) {
  x = clamp(x, 0, 1); if (!zelfLoop) delete M.doel[k]; const S = run && run.stuk, e = mijnStuk(k);
  if (k === 'beat') { if (S && !S.los) { if (S.soort !== 'outro') stukBeat(x, vast); return; } M.beat = x; applyAll(0, .025); return; }
  if (k === 'sample') { if (x > .01 && (mengStand(k) < .01 || !eigenAan().length)) { M.sample = x; if (!sampleErin()) return; } M.sample = x; for (const s of shapes) if (s.g === EIGEN) apply(s, 0, .025); return; }
  if (e) { stukHand(1 - x, e.vorm, vast); return; }
  if (!run || run.pauze || !deck[k] || run.wilIntro === true || run.wilOutro || S && S.soort === 'outro' && !S.los) return;
  const l = M.lagen[k]; if (x <= .01 && !vast) { laagWeg(k); return; } const q = l || (M.lagen[k] = { S: null, stand: 0 }); q.stand = x; if (q.S) { q.S.fade = 1 - x; stukZet(q.S); }
}
function mengVloei(k) {                // in of uit, vanzelf in twee maten
  if (state === 'klaar' || state === 'sluit') return false; const naar = k in M.doel ? 1 - M.doel[k] : mijnStuk(k) && run.stuk.auto ? 1 : mengStand(k) > .5 ? 0 : 1;
  if (!run) { if (k === 'outro' || !(k in M) && !deck[k]) return false; if (k === 'sample') { M.sample = 1; if (!sampleErin()) return false; } if (k === 'beat') M.beat = 1; begin(k in M ? null : k); return true; }
  if (run.pauze) { verder(); if (!naar || mengStand(k) > .5) return true; } const e = mijnStuk(k); if (!(k in M) && !e && (!deck[k] || run.wilOutro || run.stuk && run.stuk.soort === 'outro' && !run.stuk.los)) return false;
  if (e && !e.los && k !== 'outro' && !naar) { delete M.doel[k]; if (!e.auto) stukVanzelf(); return true; } if (e) e.auto = 0;
  if (naar && !e && !(k in M) && !M.lagen[k]) M.lagen[k] = { S: null, stand: .02 }; M.doel[k] = naar; return true;
}
function mengTik(t) {
  const dt = clamp(t - (M.lt || t), 0, .3), d = dt * T.bpm / 480; M.lt = t;
  for (const k in M.doel) { const l = M.lagen[k]; if (l && !l.S && !mijnStuk(k)) continue; const nu = mengStand(k), z = M.doel[k], y = nu < z ? Math.min(z, nu + d) : Math.max(z, nu - d), x = !z && y < .012 ? 0 : y; mengZet(k, x, false, true); if (x === z) delete M.doel[k]; }
}
function laagWeg(k, t = now(), tau = .03) { const l = M.lagen[k]; if (!l) return; if (l.S) stukStop(l.S, t, tau); delete M.lagen[k]; delete M.doel[k]; }
const lagenWeg = (t, tau) => { for (const k in M.lagen) laagWeg(k, t, tau); M.doel = {}; };
function lagenStap(abs, t, sd) {       // elke laag begint op de één en blijft gelijk lopen; een gesproken laag begint op hele maten opnieuw
  for (const k in M.lagen) {
    const l = M.lagen[k], q = deck[k], vast = gekS && gekS.s === deelVan[k]; if (!q) { laagWeg(k, t); continue; } const L = q.lus, start = () => { l.S = { soort: k, q, los: true, abs: abs - abs % 16, fade: 1 - l.stand, vorm: 0, beat: 1, auto: 0, in: null }; stukBron(l.S, t, L ? abs % 16 / L.stappen * L.buf.duration : vast && gekS.vanaf || 0); poortStap(l.S, abs, t); };
    if (L && !L.buf) continue; if (!l.S) { if (abs % 16 === 0 || vast) start(); if (vast) houStap(l.S, abs, t, sd); continue; } const S = l.S, n = abs - S.abs; if (!L) toonWissel(S, t); poortStap(S, abs, t); if (houStap(S, abs, t, sd)) continue;
    if (L) { const pos = ((n % L.stappen) + L.stappen) % L.stappen, r = L.buf.duration / (L.stappen * sd); if (!S.n || S.q !== q || S.buf !== L.buf || Math.abs(r - S.rate) > 1e-6) { stukStop(S, t, .003); S.q = q; stukBron(S, t, pos / L.stappen * L.buf.duration); } }
    else if (n > 0 && abs % 16 === 0 && t >= S.eind - sd) { stukStop(S, t, .006); start(); }
    if (abs % 4 === 0 && l.stand > .05 && note(deelVan[k].pat[abs % 16])) beat(deelVan[k], t, .7);
    if (k === 'vocal' && abs % 4 === 0 && l.stand > .1 && t < (S.eind || Infinity)) mouthT.push(t);
  }
}
/* intro en outro. run.stuk = wat er loopt; fade 0..1 (1 = weg), vorm 0..1 (vervormd). De beat onder de intro heeft een eigen schuif: beat 0..1 */
const beatVol = () => { if (!run) return 1; if (run.wilIntro === true) return 0; const S = run.stuk; return !S || S.los ? 1 : S.soort !== 'outro' ? Math.sin(S.beat * Math.PI / 2) : S.beat; };
/* Zolang intro of vocal nog alleen loopt, gooi je er losse klanken in door ze aan te tikken; de schuif brengt de rest. S.in = wat er al in zit */
const rol = s => s.g === EIGEN ? s.id : s.type, alleen = () => { const S = run && run.stuk; return !!(S && S.in && !S.los && S.beat < .985); }, volVan = s => { if (s.deel) return 1; const S = run && run.stuk; return (S && S.in && S.in.has(rol(s)) ? 1 : beatVol()) * (s.g === EIGEN ? M.sample : M.beat); }, hoorbaar = () => beatVol() * M.beat > .01 || !!(run && run.stuk && run.stuk.in && run.stuk.in.size);
function erin(s, aan = true) { if (!alleen()) return; aan ? run.stuk.in.add(rol(s)) : run.stuk.in.delete(rol(s)); for (const o of shapes) if (rol(o) === rol(s)) apply(o); }
let vormCurve = null;
function stukBron(S, t, off) {
  const ac = K.ac, q = S.q, L = q.lus, n = ac.createBufferSource(), droog = ac.createGain(), nat = ac.createGain(), w = ac.createWaveShaper(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain(), rv = ac.createGain(), dl = ac.createGain(), inn = ac.createGain(), tf = ac.createBiquadFilter(), poort = ac.createGain(), bg = ac.createGain();
  w.curve = vormCurve = vormCurve || (() => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.round(Math.tanh(x * 9) * 7) / 7 * .6; } return c; })(); hp.type = 'highpass'; lp.type = 'lowpass';
  S.toon = L ? 0 : q.hoog ? q.hToon : 0; S.buf = L ? L.buf : q.hoog || q.heel; S.vol = L ? L.vol : q.vol; n.buffer = S.buf; n.loop = !!L || S.soort === 'outro' && !S.los; S.rate = L ? S.buf.duration / (L.stappen * 15 / T.bpm) : Math.pow(2, S.toon / 12); n.playbackRate.value = S.rate;
  n.connect(bg); bg.connect(inn); inn.connect(droog); inn.connect(w); w.connect(nat); droog.connect(hp); nat.connect(hp); hp.connect(lp); lp.connect(tf); tf.connect(poort); poort.connect(g); tf.Q.value = 1.1; g.connect(master.drum); g.connect(rv); rv.connect(master.rev); g.connect(dl); dl.connect(master.dly); g.gain.value = 0; hp.frequency.value = 20; lp.frequency.value = 20000; nat.gain.value = rv.gain.value = dl.gain.value = 0;
  off = Math.min(off, S.buf.duration - .001); S.van = t - off / S.rate; S.staarten = []; S.hou = null; Object.assign(S, { n, inn, g, droog, nat, hp, lp, rv, dl, tf, poort, bg }); n.start(t, off); stukZet(S, t, S.soort === 'outro' && !S.liep ? .12 : .003); S.liep = true; if (!n.loop) S.eind = t + (S.buf.duration - off) / S.rate;
}
function stukZet(S, t = now(), tau = .025) {
  if (!S.n) return; const v = S.vorm, fx = S.q.fx || { ruw: 0, echo: 0, galm: 0 }, D = deelVan[S.soort], ruw = Math.max(0, D.edge - .45) * 1.4, zet = (p, x) => { p.cancelScheduledValues(t); p.setTargetAtTime(x, t, tau); };
  zet(S.g.gain, S.fade > .985 ? 0 : S.vol * Math.min(1.8, Math.pow(D.size / .6, 1.35)) * Math.cos(S.fade * Math.PI / 2)); zet(S.droog.gain, Math.max(0, 1 - v * .85 - fx.ruw * .4 - ruw * .8)); zet(S.nat.gain, v * .8 + fx.ruw * .4 * (1 - v) + ruw * .7);
  S.tf.type = D.filt <= .5 ? 'lowpass' : 'highpass'; zet(S.tf.frequency, D.filt <= .5 ? 160 * Math.pow(125, D.filt * 2) : 20 * Math.pow(200, (D.filt - .5) * 2)); zet(S.rv.gain, v * .8 + S.fade * .25 + fx.galm * .8 + D.room * .9); zet(S.dl.gain, v * .6 + fx.echo * .7 + D.room * .5 + (S.soort === 'vocal' ? S.fade * .5 : 0));
  if (S.soort === 'outro') { zet(S.lp.frequency, 20000 * Math.pow(.05, v)); zet(S.n.playbackRate, S.rate * (1 - .6 * v)); } else zet(S.hp.frequency, (S.los ? 150 : 20) * Math.pow(S.los ? 7 : 45, v));      // de outro zakt weg als een band die stopt, de intro wordt dun
}
function stukStop(S, t, tau = .02) { if (!S || !S.n) return; S.g.gain.cancelScheduledValues(t); S.g.gain.setTargetAtTime(0, t, tau); for (const n of [S.n, ...S.staarten]) n.stop(t + tau * 8); S.n = null; }
/* vasthouden: het stukje van dat moment blijft stotteren op de maat. Omhoog = sneller, opzij = hoger of lager. Los: een lus springt terug in de maat, een gesproken stuk gaat verder waar hij was */
function klankBij(buf, off) {         // vasthouden in een stilte: pak de laatste klank ervoor
  const x = buf.getChannelData(0), sr = buf.sampleRate, luid = o => { let m = 0; for (let i = Math.max(0, o * sr | 0), e = Math.min(x.length, i + sr * .09 | 0); i < e; i += 3) m = Math.max(m, Math.abs(x[i])); return m; }; let top = 0; for (let i = 0; i < x.length; i += 17) top = Math.max(top, Math.abs(x[i]));
  if (luid(off) > top * .15) return off; for (let o = off; o > 0 && o > off - 3; o -= .02) if (luid(o) > top * .3) return Math.max(0, o - .06);
  for (let o = off; o < buf.duration - .1 && o < off + 1.5; o += .02) if (luid(o) > top * .3) return Math.max(0, o - .02); return off;
}
/* de vocal vasthouden: recht = herhalen, naar links = terugspoelen, naar rechts = scratchen, alles op de tel. h = { off, van, p, v }; geeft de bronnen terug */
const omgekeerd = new WeakMap(), SCRATCH = '><><>><.';
function achterstevoren(buf) { let o = omgekeerd.get(buf); if (!o) { o = K.ac.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate); for (let c = 0; c < buf.numberOfChannels; c++) o.copyToChannel(new Float32Array(buf.getChannelData(c)).reverse(), c); omgekeerd.set(buf, o); } return o; }
function vocaalStap(h, buf, rate, uit, t, n, sd) {
  const D = buf.duration, uitBron = [], ver = clamp((Math.abs(h.p) - 2) / 10, 0, 1), om = h.v > .85 ? .5 : h.v > .62 ? 1 : h.v > .3 ? 2 : 4;
  const speel = (terug, at, duur, plek, r2, boog, uitloop) => {
    const ac = K.ac, b = ac.createBufferSource(), a = ac.createGain(), f = .003, einde = at + duur; b.buffer = terug ? achterstevoren(buf) : buf; if (boog) b.playbackRate.setValueCurveAtTime(boog, at, duur - .001); else b.playbackRate.value = r2;
    a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(1, at + f); a.gain.setValueAtTime(1, einde - (uitloop ? 0 : f)); a.gain.linearRampToValueAtTime(0, einde + (uitloop ? f : 0)); b.connect(a); a.connect(uit); b.start(at, clamp(terug ? D - plek : plek, 0, D - .001)); b.stop(einde + .01); uitBron.push(b);
  };
  if (h.p <= -2 && h.off > .02) { const r2 = rate * (1.2 + ver * 2.3); speel(true, t, sd, h.off, r2, null, true); h.off = Math.max(0, h.off - sd * r2); h.van = null; return uitBron; }      // als een band die terugloopt
  if (h.van == null) h.van = klankBij(buf, h.off);
  if (h.p >= 2) {                     // heen en weer over dezelfde klank; de snelheid zwelt aan en af, zoals een hand op een plaat
    const m = h.v > .62 ? .5 : h.v > .3 ? 1 : 2; if (n % Math.max(1, m)) return uitBron; const duur = m * sd, top = 1.5 + ver * 1.8, boog = new Float32Array(33); let som = 0; for (let i = 0; i < 33; i++) som += boog[i] = rate * (.25 + top * Math.sin(i / 32 * Math.PI)); const weg = som / 33 * duur, van = clamp(h.van, 0, Math.max(0, D - weg));
    for (let i = 0; i < (m < 1 ? 2 : 1); i++) { const z = SCRATCH[(m < 1 ? n * 2 + i : n / m) % 8]; if (z !== '.') speel(z === '<', t + i * duur, duur, z === '<' ? van + weg : van, 0, boog); } return uitBron;
  }
  if (n % Math.max(1, om)) return uitBron; for (let i = 0; i < (om < 1 ? 2 : 1); i++) speel(false, t + i * sd * om, om * sd * .74, h.van, rate); return uitBron;
}
function houStap(S, abs, t, sd) {
  const D = deelVan[S.soort], rond = run.afrond === S.soort, vast = rond || gekS && gekS.s === D, lus = S.q.lus, praat = S.soort === 'vocal' && !lus; if (!S.n || !vast && !S.h) return false;
  if (!S.h) { const pos = lus ? ((abs - S.abs) % lus.stappen + lus.stappen) % lus.stappen / lus.stappen * S.buf.duration : S.n.loop ? (t - S.van) * S.rate % S.buf.duration : Math.min((t - S.van) * S.rate, S.buf.duration - .12); S.h = { abs, off: Math.max(0, pos), van: klankBij(S.buf, Math.max(0, pos)), p: 0, v: .5 }; S.h.off0 = S.h.off; S.bg.gain.setTargetAtTime(0, t, .003); S.n.stop(t + .04); if (S.eind) S.eind = Infinity; }
  const h = S.h, n = abs - h.abs; if (vast && gekS) { h.v = gekS.v; h.p = praat ? gekS.p : Math.round(gekS.p); }
  if (!lus && !vast) {               // los: hij gaat op de tel verder. Teruggespoeld = een heel aantal tellen terug, dus nog steeds gelijk met de beat
    if (praat && h.p <= -2) h.p = 0; const tel = 4 * sd * S.rate, terug = h.off0 - h.off, o = terug < .001 ? h.off0 : h.off0 - Math.ceil(terug / tel - .001) * tel, begin0 = o < 0;
    if (begin0 ? abs % 4 === 0 : n % 4 === 0) { const inS = S.in; S.h = null; stukStop(S, t, .003); stukBron(S, t, Math.max(0, o)); S.in = inS; return false; }
  } else if (!vast) { S.h = null; const o = lus ? ((abs - S.abs) % lus.stappen + lus.stappen) % lus.stappen / lus.stappen * lus.buf.duration : h.off, inS = S.in; stukStop(S, t, .003); stukBron(S, t, o); S.in = inS; return false; }
  if (!praat || rond) {               // intro en outro: eerst twee tellen terugspoelen, dan stotteren en komt de keuze om af te ronden. Bij het afronden spoelt hij door tot het slot
    if (!rond && !h.vrij && vast && (n >= 8 || Math.abs(h.p) >= 1 || Math.abs(h.v - .5) > .12)) { h.vrij = true; afrondKeuze(D); }
    if (rond || !h.vrij && vast) { if (lus && h.off <= sd * S.rate * 3.6) h.off += S.buf.duration; const z = { off: h.off, van: h.van, p: rond ? -11 : -6, v: .5 }; S.staarten = [...S.staarten.slice(-6), ...vocaalStap(z, S.buf, S.rate, S.inn, t, n, sd)]; h.off = z.off; h.van = null; beat(D, t, 1); return true; }
    if (h.van == null) h.van = klankBij(S.buf, lus ? h.off % S.buf.duration : h.off);
  }
  if (praat) { const l = vocaalStap(h, S.buf, S.rate, S.inn, t, n, sd); if (l.length) { S.staarten = [...S.staarten.slice(-6), ...l]; beat(D, t, 1); mouthT.push(t); } return true; }
  const om = h.v > .85 ? .5 : h.v > .62 ? 1 : h.v > .3 ? 2 : 4; if (n % Math.max(1, om)) return true;
  for (let i = 0; i < (om < 1 ? 2 : 1); i++) { const ac = K.ac, at = t + i * sd * om, duur = om * sd, b = ac.createBufferSource(), a = ac.createGain(); b.buffer = S.buf; b.loop = true; b.playbackRate.value = S.rate * Math.pow(2, h.p / 12); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(1, at + .003); a.gain.setValueAtTime(1, at + duur * .74 - .004); a.gain.linearRampToValueAtTime(0, at + duur * .74); b.connect(a); a.connect(S.inn); b.start(at, h.van); b.stop(at + duur); S.staarten = [...S.staarten.filter(x => x !== b).slice(-5), b]; }
  beat(D, t, 1); return true;
}
const poortStap = (S, abs, t) => { if (S.n) S.poort.gain.setTargetAtTime(note(deelVan[S.soort].pat[abs % 16]) ? 1 : 0, t, .004); };
function toonWissel(S, t) {           // gesproken stuk in een andere toon: op dezelfde plek verder in de nieuwe versie
  if (!S.n || S.h || S.q.lus || S.n.loop || S.toon === (S.q.hoog ? S.q.hToon : 0)) return; const x = (t - S.van) * S.rate / S.buf.duration, b = S.q.hoog || S.q.heel; if (x >= .98) return; stukStop(S, t, .004); stukBron(S, t, x * b.duration);
}
function deelAan(s) {                 // vanaf de volgende maat, en dan blijft hij lopen
  const k = s.deel, S = run && run.stuk; if (!run || !deck[k] || M.lagen[k] || mijnStuk(k) || run.wilIntro === true || run.wilOutro || S && S.soort === 'outro' && !S.los) return false; delete M.doel[k]; M.lagen[k] = { S: null, stand: 1 }; return true;
}
function deelTik(s) {
  const k = s.deel; if (!deck[k] || state === 'klaar' || state === 'sluit') return; if (!run) { begin(k === 'outro' ? null : k); if (k === 'outro') deelAan(s); return; } if (run.pauze) { const aan = s.on; verder(); if (aan) return; }
  const e = mijnStuk(k); if (e && e.los) stukWeg(now(), .04); else if (e) mengVloei(k); else if (M.lagen[k]) laagWeg(k, now(), .04); else if (!deelAan(s) && window.SAMPLER) SAMPLER.zeg('Dat kan zodra de beat weer loopt.', 4);
}
function stukKlaar(t, tau) {          // intro of vocal is weg: wat je erin gooide blijft, de rest valt in of wacht tot jij hem aantikt
  const S = run.stuk, los = S.in && S.in.size && S.beat < .5; if (los) run.op = null; else if (run.op) run.op.nu = true; if (los) for (const o of shapes) if (o.on && !S.in.has(rol(o))) o.on = false; stukWeg(t, tau); applyAll(t, .02); return los;
}
function stukWeg(t, tau) { if (run && run.stuk) { stukStop(run.stuk, t, tau); run.stuk = null; } if (run) run.wilIntro = run.wilOutro = run.wilLaag = false; }
function stukStart(soort, t, abs, los) { const q = deck[soort]; laagWeg(soort, t, .1); if (!los && soort !== 'outro') M.beat = 1; else if (!los) for (const k in M.lagen) M.doel[k] = 0; stukWeg(t, .15); if (!q) return; const S = run.stuk = { soort, q, los, abs, fade: 0, vorm: 0, beat: soort !== 'outro' && !los ? 0 : 1, auto: 0, def: false, hand: false, in: soort !== 'outro' && !los ? new Set() : null }; if (los && q.lus) S.tot = Math.ceil(Math.max(64, q.lus.stappen) / q.lus.stappen) * q.lus.stappen; stukBron(S, t, 0); applyAll(t); }
function stukStap(abs, t, sd) {
  if (run.wilIntro === true) stukStart(run.eerst || 'intro', t, abs, false); else if (run.wilLaag && abs % 16 === 0 && !run.wilOutro) { const d = run.wilLaag; stukStart(d, t, abs, true); flash(t, .3); }
  if (run.wilOutro && abs % 16 === 0) { stukStart('outro', t, abs, false); dreunOn = false; run.dreun = null; pads.bouw = pads.hak = pads.gat = 0; endBuild(t, false); pending = null; flash(t, .6); }
  const S = run.stuk; if (!S) return; const L = S.q.lus; toonWissel(S, t); poortStap(S, abs, t); const houdt = houStap(S, abs, t, sd); if (!houdt && abs % 4 === 0 && S.fade < .95 && note(deelVan[S.soort].pat[abs % 16])) beat(deelVan[S.soort], t, .7);
  if (S.los && S.tot && abs - S.abs >= S.tot) { stukWeg(t, .04); return; }      // tussendoor: hij speelt zichzelf uit, op hele maten
  if (S.soort === 'outro' && !S.los) { const b = clamp(1 - (abs - S.abs) / 14, 0, 1); if (b !== S.beat) { S.beat = b; applyAll(t, sd); } return; }
  if (houdt) return;
  if (S.soort === 'vocal') { staartStap(S, abs, t, sd); return; }
  if (L) { const pos = (((abs - S.abs) % L.stappen) + L.stappen) % L.stappen, r = L.buf.duration / (L.stappen * sd); if (!S.n || S.buf !== L.buf || Math.abs(r - S.rate) > 1e-6) { stukStop(S, t, .003); stukBron(S, t, pos / L.stappen * L.buf.duration); } }
  else if (!S.uit && S.zelf && t >= S.eind - .15) { S.uit = true; S.fade = 1; }      // je regelt de beat zelf: hij blijft waar jij hem zette
  else if (!S.uit && abs % 16 === 0 && t >= S.eind - .15) { const los = S.los; if (!stukKlaar(t) && !los) { INST.impact(master, t, .5); flash(t, .8); } }      // een gesproken intro is uit: de beat valt in op de één
}
/* de vocal is uit: het laatste stukje blijft terugkomen op de tel, of de laatste klank wordt vastgehouden, tot jij hem wegfadet */
function staartStap(S, abs, t, sd) {
  const E = S.q.eind, ac = K.ac; if (!E || !S.n) return; const slag = (buf, at, duur, lus) => { const n = ac.createBufferSource(), a = ac.createGain(); n.buffer = buf; n.loop = lus; n.connect(a); a.connect(S.inn); S.staarten = [...S.staarten.slice(-3), n]; n.start(at); if (duur) { a.gain.setValueAtTime(1, Math.max(at + .001, at + duur - .02)); a.gain.linearRampToValueAtTime(0, at + duur); n.stop(at + duur + .01); } return a; };
  if (E.wijze === 'stop') { if (abs % 16 === 0 && t >= S.eind - .15 && !stukKlaar(t)) { INST.impact(master, t, .5); flash(t, .8); } return; }
  if (E.wijze === 'hou') { if (!S.hou && t + sd > S.eind - .14) { const at = Math.max(t, S.eind - .14); S.hou = slag(E.vast, at, 0, true); S.hou.gain.setValueAtTime(0, at); S.hou.gain.linearRampToValueAtTime(1, at + .16); S.staartAan = true; } if (S.hou && abs % 4 === 0) mouthT.push(t); return; }
  if (S.K0 === undefined && abs % 4 === 0 && t >= S.eind - .04) S.K0 = abs;
  if (S.K0 !== undefined) { const n = Math.ceil(E.buf.duration / (sd * 4) - .15), P = n <= 1 ? 4 : n <= 2 ? 8 : 16; if ((abs - S.K0) % P === 0) { slag(E.buf, t, Math.min(P * sd, E.buf.duration), false); mouthT.push(t); S.staartAan = true; S.P = P; } }
}
function stukTik() {                 // vanzelf faden, en het definitieve eind
  mengTik(now());
  const S = run && run.stuk; if (!S) return; const t = now(), dt = clamp(t - (S.lt || t), 0, .3); S.lt = t;
  if ((S.auto || S.def) && !S.hand) { const d = dt * (S.auto || T.bpm / 480); S.fade = clamp(S.fade + d, 0, 1); stukZet(S, t, .03); if (S.soort !== 'outro' && !S.los && !S.in?.size) { S.beat = clamp(S.beat + d, 0, 1); applyAll(t, .03); } }
  if (S.fade < .99) return;
  if (S.los) { if (!S.hand) stukWeg(t, .03); }
  else if (S.soort !== 'outro') { if (S.hand || (S.beat < .985 && !(S.in && S.in.size))) return; stukKlaar(t, .03); }
  else if (S.def && !run.neemt) { stukWeg(t, .03); applyAll(t, .02); }
  else if (S.def) { state = 'sluit'; run.over = true; run.endT = t; stukWeg(t, .03); lagenWeg(t, .05); hush(t + .4); recStop(t + 1.4); }
}
function stukHand(fade, vorm, vast) { const S = run && run.stuk; if (!S) return; S.hand = vast; if (fade !== null) { S.auto = 0; S.fade = clamp(fade, 0, 1); S.vorm = clamp(vorm, 0, 1); stukZet(S); } }
function stukBeat(x, vast) { const S = run && run.stuk; if (!S || S.soort === 'outro' || S.los) return; S.hand = vast; if (x !== null) { S.auto = 0; S.zelf = true; S.beat = clamp(x, 0, 1); applyAll(0, .025); } }
const stukVanzelf = () => { const S = run && run.stuk; if (S) S.auto = S.auto ? 0 : T.bpm / 480; };      // in twee maten weg
const loud = s => (s.on ? s.mix ?? 1 : 0) && !(pads.gat && DRUMS[s.type]) && !(s.type === 'bas' && run && run.dreun) ? Math.pow(s.size / .6, 1.35) * Math.pow(genres[s.g].vol / .7, 1.4) * volVan(s) * (s.mix ?? 1) : 0;
function apply(s, t, tau = .012) {   // knoppen → geluid
  if (s.deel) { const e = mijnStuk(s.deel), l = M.lagen[s.deel]; if (e) stukZet(e); if (l && l.S) stukZet(l.S); return; }
  if (!chan.has(s) && !s.on && !s.straks) return; const c = chan.get(s); if (!c) return; t = Math.max(t || 0, now()); const v = loud(s);
  for (const x of [c.a, c.b]) {
    x.g.gain.setTargetAtTime(v, t, tau); x.e.gain.setTargetAtTime(s.room * .7, t, .03); x.r.gain.setTargetAtTime(s.room * .9, t, .03);
    const u = s.filt + (1 - (s.mix ?? 1)) * Math.max(0, .86 - s.filt); x.f.type = u <= .5 ? 'lowpass' : 'highpass';   // links dicht, midden open, rechts dun
    x.f.frequency.setTargetAtTime(u <= .5 ? 160 * Math.pow(125, u * 2) : 20 * Math.pow(200, (u - .5) * 2), t, .02);
  }
  c.rv.gain.setTargetAtTime(v, t, tau); c.dl.gain.setTargetAtTime(v, t, tau);
}
const applyAll = (t, tau) => shapes.forEach(s => apply(s, t, tau));
function delays() { const a = K.audio, t = now(); if (!a.dl) return; const sd = 15 / T.bpm; a.dl.delayTime.setTargetAtTime(sd * 3, t, .05); a.dl2.delayTime.setTargetAtTime(sd, t, .05); }
function setOn(s, on, t) {
  if (s.deel) { if (on !== s.on) deelTik(s); return; }
  const m = run && run.mix; if (m && s.g === m.naar) { const a = byId(m.van, s.type); if (!m.om && HARD[s.type]) { s.straks = on; setOn(a, on, t); return; } if (!on && a.on) { a.on = false; apply(a, t); } }
  if (on && s.type in mee) mee[s.type] = true; const was = s.on; s.on = on; if (on && !was && s.lus) volgSample(s);
  if (on && SOLO[s.type]) for (const o of shapes) if (o !== s && o.type === s.type && o.on) { o.on = false; apply(o, t); }
  if (on && KICKS[s.type]) { s.since = ++order; const k = shapes.filter(o => o.on && KICKS[o.type]).sort((a, b) => (a.since || 0) - (b.since || 0)); while (k.length > 3) { const o = k.shift(); o.on = false; apply(o, t); } }   // de vierde duwt de oudste eruit
  apply(s, t); findKey();
}
let order = 0;
/* hoort het sample duidelijk in een toonsoort, dan verhuizen bas, akkoord, melodie en stem daarheen en blijven ze daar liggen */
const toonBron = () => shapes.find(s => s.on && s.lus && s.lus.M.hoor && s.lus.M.hoor.pc !== null), grondtoon = D => { const s = toonBron(); if (!s) return D.root; let v = ((s.lus.M.hoor.pc + s.pitch - D.root) % 12 + 12) % 12; if (v > 6) v -= 12; if (D.root + v < 28) v += 12; return D.root + v; }, wortel = (D, bar) => toonBron() ? grondtoon(D) : D.root + D.prog[bar % D.prog.length];
function findKey() {                 // de bas bepaalt de toonsoort en het hele gezicht
  if (run && run.mix) return; const k = mo.naar; if (k !== key) { key = k; T.dir = k; }
}
/* ---- van stijl wisselen: een echte mix, zoals een dj hem doet ----
   Dezelfde rollen gaan mee, met jouw volume, karakter, filter en ruimte. Eerst komen de tikken van de nieuwe stijl door een dun filter op, precies halverwege wisselen
   kick en bas op de één (nooit twee tegelijk), daarna nemen akkoord en melodie het over. Het tempo schuift ongemerkt mee, behalve als een sample het tempo leidt. */
const HARD = { kick: 1, knal: 1, bas: 1 }, MIXLEN = 64, FASE = { tik: [0, .3], perc: [.06, .4], klap: [.2, .46], kick: [.47, .53], knal: [.47, .56], bas: [.47, .55], akkoord: [.4, .78], melodie: [.55, .95] };
const glij = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, faseVan = (type, u) => glij((u - FASE[type][0]) / (FASE[type][1] - FASE[type][0]));
let mo = { van: 'downtempo', naar: 'downtempo', u: 1 };               // wat je ervan ziet: 0 = oude stijl, 1 = nieuwe
const beeldG = () => mo.naar, moVan = s => mo.u >= 1 || s.g === EIGEN ? 1 : faseVan(s.type, mo.u), aanV = s => !!(s.on || s.straks), klinkt = s => run && run.mix && !run.mix.om && s.g === run.mix.naar && HARD[s.type] ? byId(run.mix.van, s.type) : s;
function overzetten(van, naar) {       // knoppen en rollen gaan mee naar de nieuwe stijl
  const n = shapes.filter(s => s.g === van && s.on).length; genres[naar].vol = genres[van].vol;
  for (const type of ROLES) { const a = byId(van, type), b = byId(naar, type); for (const k of ['size', 'edge', 'filt', 'room', 'pitch']) b[k] = a[k]; b.wil = a.on || (n < 2 && !plan && !(run && run.op) && INTRO[naar].includes(type)); }
  if (sel.g !== EIGEN) sel = byId(naar, sel.type); for (const k in mee) mee[k] = !!byId(naar, k).wil;
}
function takeover(g, t) {              // buiten het spelen om: direct, alleen het beeld glijdt na
  if (g === EIGEN || g === beeldG()) return; const van = key; overzetten(van, g); mixWeg(); for (const s of shapes) { if (s.g === EIGEN) continue; s.on = s.g === g && !!s.wil; apply(s, t); } mo = { van, naar: g, u: 0 };
  if (!leider()) T.bpm = DIRS[g].bpm; if (K.ac) delays(); key = g; T.dir = g;
}
function mixStart(g, t, abs) {
  const van = key; if (g === van) return; overzetten(van, g); run.mix = { van, naar: g, abs, om: false, bpm0: T.bpm, bpm1: leider() ? T.bpm : DIRS[g].bpm, laatst: T.bpm }; mo = { van, naar: g, u: 0 };
  for (const type of ROLES) { const b = byId(g, type); if (HARD[type]) b.straks = !!b.wil; else { b.on = !!b.wil; b.mix = 0; apply(b, t); } }
}
function mixStap(abs, t, sd) {
  const m = run.mix; if (!m) return; const u = clamp((abs - m.abs) / MIXLEN, 0, 1); if (abs - m.abs === MIXLEN / 2 - 16 && hoorbaar()) veeg(t, sd * 16);
  if (Math.abs(T.bpm - m.laatst) > 1e-6) m.vrij = true;      // jij of een sample heeft het tempo gepakt
  if (!m.vrij && m.bpm0 !== m.bpm1 && ((abs - m.abs) % (allen().some(s => s.lus) ? 16 : 4) === 0 || u === 1)) { T.bpm = m.laatst = lerp(m.bpm0, m.bpm1, glij(u)); if (abs % 16 === 0) delays(); }
  if (u >= .5 && !m.om) {              // de wissel, precies op de één
    m.om = true; for (const type in HARD) { const a = byId(m.van, type), b = byId(m.naar, type); a.on = false; b.on = !!b.straks; b.straks = false; b.mix = 1; apply(a, t); apply(b, t); } key = m.naar; T.dir = key; if (hoorbaar()) { INST.impact(master, t, .4); flash(t, .35); }
  }
  for (const type of ROLES) if (!HARD[type]) { const v = faseVan(type, u), a = byId(m.van, type), b = byId(m.naar, type); a.mix = Math.cos(v * Math.PI / 2); b.mix = Math.sin(v * Math.PI / 2); if (a.on) apply(a, t, sd * .6); if (b.on) apply(b, t, sd * .6); }
  if (u >= 1) { for (const s of shapes) if (s.g === m.van) { s.on = false; apply(s, t, .05); } run.mix = null; for (const s of shapes) { s.mix = 1; } }
}
function veeg(t, duur) {              // een maat aanloop naar de wissel: ruis die omhoog trekt en op de één wegvalt
  const ac = K.ac, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = b; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(7000, t + duur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.13, t + duur * .747); g.gain.linearRampToValueAtTime(0, t + duur); n.connect(f); f.connect(g); g.connect(master.music); g.connect(master.rev); n.start(t); n.stop(t + duur + .02);
}
function mixWeg() { if (run) run.mix = null; for (const s of shapes) { s.mix = 1; s.straks = false; } }
function setRaw(r) { T.raw = clamp(r, 0, 1); if (K.ac) K.applyRaw(); }

/* ================= 3. sequencer ================= */
const LOOK = .16;
function beat(s, t, v) { const q = vis.layer(s).pq; if (q.length < 24) q.push([t, v]); }
// één slag van één vorm; toonsoort en akkoordgang komen van het leidende genre, de klank van de vorm zelf
function fire(s, ch, st, bar, t, sd) {
  const A = DIRS[s.g], KD = DIRS[key], B = chan.get(s).B, v = TYPES[s.type].gain * .8 * ((A.mix && A.mix[s.type]) || 1), c = clamp(s.edge + (T.raw - .5) * .7, 0, 1), p = s.pitch;
  const root = wortel(KD, bar);
  switch (s.type) {
    case 'sample': if (s.lus && run) break; speel(s, ch, t, c, B); break;
    case 'kick': case 'knal': INST.kick(B, t, v * (ch === 'o' ? .55 : 1) / Math.sqrt(Math.max(1, shapes.filter(x => x.on && KICKS[x.type]).length * .75)), c, p, s.type === 'knal' ? KNAL[s.g].D : A); break;   // samen niet te hard
    case 'klap': INST[A.snare](B, t, v * (ch === 'o' ? .35 : 1), c); break;
    case 'tik': { const vel = v * (ch === 'o' ? .45 : ch === 'X' ? 1.2 : .85) * (.85 + Math.random() * .25), D = p ? { ...A, hatF: A.hatF * Math.pow(2, p / 12) } : A;
      if (A.rolls && bar % 2 && (st === 6 || st === 14)) INST.hatRoll(B, t, sd, vel, c, D, 3); else INST.hat(B, t, vel, c, ch === 'O', D); break; }
    case 'perc': INST.perc(B, t, v, c, p, ch); break;
    case 'bas': { const n = root + (ch === 'u' ? 12 : ch === 'n' ? 1 : ch === 'b' ? -1 : 0) + (bar % 2 && st >= 12 && A.bass !== 'rumble' ? 12 : 0) + p, slide = A.bass === '808' || A.bass === 'round';
      s.hz = INST.bass(B, t, n, v * (ch === 'X' ? 1.05 : .9), c, A, sd, ch === 'X', slide ? s.hz : 0); break; }
    case 'akkoord': { const notes = (T.raw < .7 ? SWEET[s.g] : A.chord).map(x => root + 24 + x + p);
      if (ch === 'p') INST.chord(B, t, notes, sd * 16, v * .55, c, A.pad === 'stab' ? 'pad' : A.pad);
      else { const k = A.stab || 'stab'; INST.chord(B, t, notes.map(x => x + 12), sd * (k === 'stab' ? 1.6 : 3), v * (k === 'stab' ? .5 : .7), c, k); } break; }
    case 'melodie': { const sc = KD.scale, d = (+ch || 0) + (!s.eigen && bar % 4 === 3 && st >= 8 ? 1 : 0), n = root + 48 + sc[d % sc.length] + 12 * Math.floor(d / sc.length) + p;
      let len = 1; while (len < 8 && s.pat[(st + len) % 16] === '-') len++; if (len === 1 && s.pat[(st + 1) % 16] === '.') len = 1.7; s.hz = INST.lead(B, t, n, len * sd * .85, v, c, A, s.hz); break; }
  }
  beat(s, t, ch === 'o' ? .35 : s.type === 'tik' ? .6 : 1);
}
const ruwCurve = c => { const n = 1024, a = new Float32Array(n), d = 1 + Math.max(0, c - .4) * 14; for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; a[i] = Math.tanh(x * d) / Math.tanh(d) / (1 + Math.max(0, c - .4) * .8); } return a; };
function speel(s, ch, t, c, B) {      // één stuk van een sample; een volgende slag van dezelfde pad kapt de vorige af
  if (!s.clip) return; const ac = K.ac, i = Math.min(parseInt(ch, 36) || 0, s.sl - 1), len = (s.b - s.a) / s.sl, rate = Math.pow(2, s.pitch / 12), eind = t + len / rate;
  const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = s.clip.buf; n.playbackRate.value = rate;
  if (s.laatst && s.laatst.eind > t) { s.laatst.g.gain.cancelScheduledValues(t); s.laatst.g.gain.setTargetAtTime(0, t, .003); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .002); g.gain.setValueAtTime(1, Math.max(t + .003, eind - .006)); g.gain.linearRampToValueAtTime(0, Math.max(t + .004, eind));
  if (c > .45) { const w = ac.createWaveShaper(); w.curve = ruwCurve(c); n.connect(w); w.connect(g); } else n.connect(g);
  g.connect(B.drum); n.start(t, s.a + len * i, len); s.laatst = { g, eind, n, t, i };
}
/* een ingemixt sample (s.lus): loopt door op de teller van de beat. De buffer duurt precies lus.stappen stappen; is het tempo net verdraaid,
   dan speelt de oude buffer even sneller of langzamer tot de nieuwe klaar is. Elke stap wordt het dichtdraaien vooruitgeschoven: stopt de teller, dan stopt de lus. */
function lusStap(x, ps, abs, t, sd, dicht) {
  const L = x.lus, m = x.loopt; if (!L || !L.buf) return; const wil = !dicht && note(x.pat[ps]);
  if (!wil) { if (m) { m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, .004); m.n.stop(t + .05); x.loopt = null; } return; }
  if (L.run !== run) { L.run = run; L.vanaf = Math.floor(abs / 16) * 16; L.in = abs; }
  const pos = (((abs - abs % 16 + ps - L.vanaf) % L.stappen) + L.stappen) % L.stappen, dur = L.buf.duration, rate = dur / (L.stappen * sd), c = clamp(x.edge + (T.raw - .5) * .7, 0, 1), ruw = c > .45 ? Math.round(c * 12) / 12 : 0;
  let q = m; if (!q || q.volgt !== pos || q.buf !== L.buf || Math.abs(q.rate - rate) > 1e-6 || q.ruw !== ruw) {
    if (q) { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, .003); q.n.stop(t + .04); }
    const ac = K.ac, n = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = L.buf; n.loop = true; n.playbackRate.value = rate; hp.type = 'highpass'; hp.Q.value = .6; hp.frequency.value = q ? q.hpF : 700;
    if (ruw) { const w = ac.createWaveShaper(); w.curve = ruwCurve(ruw); n.connect(w); w.connect(hp); } else n.connect(hp); hp.connect(g); g.connect(chan.get(x).B.music); g.gain.setValueAtTime(0, t); n.start(t, pos / L.stappen * dur);
    q = x.loopt = { n, g, hp, buf: L.buf, rate, ruw, hpF: 700, vol: 0 }; g.gain.setTargetAtTime(.0001, t, .002);
  }
  const u = clamp((abs - L.in) / 16, 0, 1), vol = L.vol * (.35 + .65 * u), bas = shapes.some(o => o.on && (KICKS[o.type] || o.type === 'bas') && !(o === x)) || (run && run.dreun), F = Math.round(bas ? 150 + 550 * Math.pow(1 - u, 2) : 25 + 675 * Math.pow(1 - u, 2));      // eerst dun, in één maat vol; het laag blijft van de kick en de bas
  if (Math.abs(F - q.hpF) > 1) { q.hp.frequency.setTargetAtTime(F, t, sd * .5); q.hpF = F; }
  q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(vol, t, q.vol ? .01 : .0015); q.vol = vol; q.g.gain.setTargetAtTime(0, t + sd * 1.15, .006); q.n.stop(t + sd * 1.15 + .3); q.volgt = (pos + 1) % L.stappen;
  x.laatst = { g: q.g, n: q.n, i: 0, t: t - pos * sd, eind: t + (L.stappen - pos) * sd }; if (abs % 4 === 0) beat(x, t, .7);
}
/* iets geks: een vorm vasthouden. De klank gaat ratelen op de maat; omhoog = sneller, opzij = hoger of lager */
let gekS = null, gekT = 0;
function gekSlag(x, n, t, sd) {
  const v = gekS.v, om = v > .75 ? 1 : v > .4 ? 1 : 2; if (n % om) return; const p0 = x.pitch, e0 = x.edge; x.pitch = clamp(p0 + Math.round(gekS.p) + (DRUMS[x.type] ? [0, 0, 5, 0, 7, 0, 12, -5] : [0, 12, 7, 0, 15, 12, 3, 7])[n % 8], -24, 24); x.edge = clamp(e0 + .15 + v * .3, 0, 1);
  const ch = x.type === 'sample' ? (n % x.sl).toString(36) : x.type === 'melodie' ? String([0, 2, 4, 3, 5, 2, 6, 1][n % 8] % (topOf(x) + 1)) : hitChar(x); fire(x, ch, n % 16, 0, t, sd); if (v > .75) fire(x, ch, n % 16, 0, t + sd / 2, sd); x.pitch = p0; x.edge = e0;
}
function gekStap(abs, t, sd) { if (!gekS) return; if (gekS.s.deel) return; const x = klinkt(gekS.s); if (gekS.abs < 0) gekS.abs = abs; if (x.lus || volVan(x) < .01) return; gekSlag(x, abs - gekS.abs, t + (abs % 2 ? sd * DIRS[key].swing * .45 : 0), sd); }
function gekAan(s, vanaf = 0) {
  if (s.deel) {
    const q = deck[s.deel]; if (!q) return; wake(); if (!run) openUp(); gekS = { s, v: .5, p: 0, abs: -1, room: s.room, t: NOW, vanaf }; clearInterval(gekT); if (run) { if (!run.pauze && !s.on) deelAan(s); return; }
    if (s.deel === 'vocal') {          // de machine staat stil: scratchen kan ook los, in het tempo van de beat
      const uit = K.ac.createGain(), h = { off: vanaf, van: null, p: 0, v: .5 }, sd = 15 / T.bpm; let n = 0, at = now() + .03; uit.gain.value = q.vol; uit.connect(master.drum); gekT = 0;
      const klok2 = setInterval(() => { if (!gekS || gekS.s !== s || run) { clearInterval(klok2); uit.gain.setTargetAtTime(0, now(), .008); setTimeout(() => uit.disconnect(), 200); return; } if (at < now()) at = now() + .02; while (at < now() + .08) { h.p = gekS.p; h.v = gekS.v; const b = q.hoog || q.heel; if (vocaalStap(h, b, q.hoog ? Math.pow(2, q.hToon / 12) : 1, uit, at, n++, sd).length) { mouthT.push(at); beat(s, at, 1); } at += sd; } }, 25); return;
    }
    let n = 0; const sd = 15 / T.bpm; gekT = setInterval(() => {      // de machine staat stil: het begin stottert even voor
      if (!gekS || run) { clearInterval(gekT); return; } const om = gekS.v > .62 ? 1 : gekS.v > .3 ? 2 : 4; if (n++ % om) return; const b = K.ac.createBufferSource(), a = K.ac.createGain(), t = now() + .02, L = q.lus; b.buffer = L ? L.buf : q.heel; b.playbackRate.value = Math.pow(2, Math.round(gekS.p) / 12); a.gain.setValueAtTime(L ? L.vol : q.vol, t); a.gain.setTargetAtTime(0, t + om * sd * .85, .004); b.connect(a); a.connect(master.drum); b.start(t); b.stop(t + om * sd); vis.layer(s).pulse = 1; }, sd * 1000); return;
  }
  if (s.type === 'sample' && !s.clip) return; ready(s); gekS = { s, v: .5, p: 0, abs: -1, room: s.room, t: NOW };
  clearInterval(gekT); if (stil()) { let n = 0; const sd = 15 / T.bpm; gekT = setInterval(() => { if (!gekS || !stil()) { clearInterval(gekT); return; } if (run && run.pauze) return; gekSlag(s, n++, now() + .02, sd); }, sd * 1000); }
}
function gekUit() { if (!gekS) return; gekS = null; clearInterval(gekT); }
function step(abs, t, sd) {
  const s = abs % 16, bar = (abs / 16) | 0; if (run.auto) autoStap(abs, t); stukStap(abs, t, sd); lagenStap(abs, t, sd); opStap(abs, t, sd);
  if (s === 0) {
    if (pending && !run.mix) { const g = pending; pending = null; if (!hoorbaar()) takeover(g, t); else mixStart(g, t, abs); }
    const live = shapes.filter(x => x.on); if (!run.neemt && run.bars.length > 47) run.bars.shift(); run.bars.push([t, key, clamp(live.reduce((a, x) => a + x.size * genres[x.g].vol, 0) / 3.2, .12, 1), 0]);
  }
  if (s === 0) invalStap(abs, t); mixStap(abs, t, sd); gekStap(abs, t, sd); const D = DIRS[key], tt = t + (s % 2 ? sd * D.swing * .45 : 0);
  // opbouwen zolang de kegel vast is; loslaten = de klap op de eerstvolgende tel
  const bu = run.build;
  if (pads.bouw && !bu) startBuild(abs, t);
  else if (bu && !pads.bouw && s % 4 === 0) { endBuild(t, true); if (run.bars.length) run.bars[run.bars.length - 1][3] = 1; }
  const b = run.build, u = b ? clamp((abs - b.abs) / 64, 0, 1) : 0;
  if (b) {
    K.audio.ten.frequency.setTargetAtTime(10 * Math.pow(60, u) + u * 200, t, .05);
    const every = abs - b.abs < 16 ? 4 : abs - b.abs < 32 ? 2 : 1; if (s % every === 0) INST[D.snare](master, tt, .16 + u * .3, .5);
  }
  if (pads.hak && !run.hak) run.hak = { abs }; if (!pads.hak) run.hak = null;
  let ps = s; if (run.hak) { const n = abs - run.hak.abs, len = n < 8 ? 4 : n < 16 ? 2 : 1; ps = (run.hak.abs + n % len) % 16; }   // hakken: steeds kleinere stukjes op herhaling
  mouth(abs, t); const dempt = !hoorbaar(), onder = run.stuk && !run.stuk.los; if (dempt && onder && run.stuk.soort === 'outro') return;
  if (run.gatOut && !pads.gat) { run.gatOut = 0; INST.impact(master, t, .7); flash(t, .6); }
  if (pads.gat) run.gatOut = 1;
  const hold = dreunStep(abs, t, sd, bar, b);
  const fill = bar % 4 === 3 && s >= 12 && M.beat > .5 && !onder && !b && !run.hak ? K.FILLS[key][(K.rngFrom('f' + bar)() * 4) | 0] : '';   // elke vierde maat een afsluiter
  if (fill === 'tom' && shapes.some(x => x.type === 'kick' && x.on) && !pads.gat) INST.tom(master, tt, .6, [230, 190, 155, 120][s - 12] * ({ downtempo: .55, groove: .8 }[key] || 1));
  for (const x of shapes) {
    const gekX = gekS && x === klinkt(gekS.s) && !b;
    if (x.lus) { lusStap(x, gekX && gekS.abs >= 0 ? (gekS.abs + (abs - gekS.abs) % (gekS.v > .5 ? 1 : 2)) % 16 : ps, abs, t, sd, !x.on || volVan(x) < .01 || hold || (fill === 'gap' && s >= 14)); continue; }
    if (!x.on || volVan(x) < .01 || hold) continue;
    if (gekX) continue;
    if (x.skip === abs) { x.skip = -1; continue; }                                  // net met de hand gespeeld
    if (b && KICKS[x.type] && abs - b.abs >= 16) continue;                        // opbouw: na een maat valt de kick weg
    if (pads.gat && DRUMS[x.type]) continue;
    if (fill === 'gap' && s >= 14 && DRUMS[x.type]) continue;
    let ps2 = ps, ch = x.pat[ps]; if (fill === 'hatroll' && x.type === 'tik' && ch === '.') ch = 'x';
    if (fill === 'roll' && x.type === 'klap') ch = 'x';
    if (x.type === 'melodie' && !x.eigen && bar % 4 === 2 && ps < 8) continue;      // het deuntje haalt adem; wat je zelf tekent blijft precies zo
    if (x.g === 'breakcore' && bar % 4 === 2 && !run.hak && (x.type === 'perc' || x.type === 'klap' || x.type === 'tik')) ps2 = ([4, 12, 0, 8][(bar >> 2) + (s >> 2) & 3] + (s >> 3 & 1 ? s % 2 + 2 : s % 4)) % 16, ch = x.pat[ps2];      // breakcore: elke vierde maat wordt het drumstel anders aan elkaar geplakt
    if (note(ch)) { fire(x, ch, ps2, bar, tt, sd); if (x.g === 'breakcore' && x.type === 'klap' && ch !== 'o' && Math.random() < .28) INST.ratel(chan.get(x).B, tt + sd, TYPES.klap.gain * .55, clamp(x.edge, 0, 1), 1, sd * 2, 4 + (Math.random() * 5 | 0)); }
  }
}
/* de mond: speelt altijd jouw vocal, nooit een gemaakte stem */
const mouthT = [];
const drop = (v, t) => { if (!v) return; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .02); setTimeout(() => v.g.disconnect(), (t - now() + .5) * 1000); };
function hush(t) { drop(knopV, t); knopV = null; }
/* de eerste klank van de vocal valt op de tel */
let knopStem = null, knopV = null;
function zegEigen(q, B, t) {
  const ac = K.ac, n = ac.createBufferSource(), g = ac.createGain(), rate = q.hoog ? Math.pow(2, q.hToon / 12) : 1, fx = q.fx || { ruw: 0, echo: .12, galm: .18 }; n.buffer = q.hoog || q.buf; n.playbackRate.value = rate; g.gain.value = q.vol;
  if (fx.ruw > .02) { const w = ac.createWaveShaper(), h = ac.createGain(), c = new Float32Array(1024), d = 1 + fx.ruw * 16; for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 511.5 - 1) * d) / Math.tanh(d); w.curve = c; h.gain.value = 1 / (1 + fx.ruw * 1.3); n.connect(w); w.connect(h); h.connect(g); } else n.connect(g);
  g.connect(B.music); for (const [k, v] of [['rev', fx.galm * .9], ['dly', fx.echo * .85]]) { const x = ac.createGain(); x.gain.value = v; g.connect(x); x.connect(B[k]); } n.start(t);
  for (const o of q.klank) { mouthT.push(t + o); beat(deelVan.vocal, t + o, .95); } while (mouthT.length > 60) mouthT.shift(); return { g, van: t, rate, eind: t + q.buf.duration };
}
function knopStap(abs, t) {
  if (pads.mond === 1 && abs % 4 === 0) { pads.mond = 2; drop(knopV, t); knopV = zegEigen(knopStem, master, t); }
  else if (pads.mond === 2 && abs % 16 === 0 && knopV && t > knopV.eind - .02) knopV = zegEigen(knopStem, master, t);      // vasthouden = blijven herhalen
}
const mouth = (abs, t) => { if (knopStem) knopStap(abs, t); };
function sayNow() { if (!knopStem) return; wake(); openUp(); hush(now()); knopV = zegEigen(knopStem, master, now() + .03); }      // de machine staat stil: één keer ter plekke
/* de dreun: een losse knop die blijft staan. Hij haalt de gewone bas weg en zet er een diepe sub onder met een dreunend loopje van het genre.
   bas: [tel, halve tonen, lengte] · loop: [tel, halve tonen] */
const DREUN = {
  downtempo: { bas: [[0, 0, 5], [6, 0, 2], [8, 0, 4], [12, 3, 2], [14, -2, 2]], loop: [[[0, 0], [3, 0], [6, 3], [8, 0], [11, 7], [14, 5]], [[0, 0], [3, 0], [6, 3], [8, 7], [10, 5], [12, 3], [14, 0]]], len: 2.4, oct: 12, v: .66 },
  reggaeton: { bas: [[0, 0, 3], [3, 0, 3], [6, 0, 2], [8, 0, 3], [11, 0, 3], [14, 7, 2]], loop: [[[0, 0], [3, 0], [6, 3], [8, 0], [11, 0], [14, -2]], [[0, 0], [3, 0], [6, 3], [8, 7], [11, 5], [14, 3]]], len: 1.5, oct: 24, v: .56 },
  schranz: { bas: [[1, 0, 1], [2, 0, 1], [3, 0, 1], [5, 0, 1], [6, 0, 1], [7, 0, 1], [9, 0, 1], [10, 0, 1], [11, 0, 1], [13, 0, 1], [14, 3, 1], [15, 3, 1]], loop: [[[0, 0], [2, 0], [3, 0], [5, 0], [6, 3], [8, 0], [10, 0], [11, 0], [13, 0], [14, -2]], [[0, 0], [2, 0], [3, 0], [5, 0], [6, 3], [8, 7], [10, 7], [11, 5], [13, 3], [14, 3]]], len: .8, oct: 24, v: .44 },
  groove: { bas: [[2, 0, 1], [3, 0, 1], [5, 0, 1], [6, 0, 1.5], [10, 0, 1], [11, 0, 1], [13, 3, 1], [14, 0, 1.6]], loop: [[[0, 0], [3, 0], [6, 3], [7, 0], [10, 0], [12, 5], [14, 3]], [[0, 0], [3, 0], [6, 3], [7, 0], [10, 7], [12, 5], [14, 3]]], len: 1.3, oct: 24, v: .56 },
  bounce: { bas: [[2, 0, 1.7], [6, 0, 1.7], [10, 0, 1.7], [13, 7, .9], [14, 0, 1.7]], loop: [[[0, 0], [2, 7], [3, 7], [6, 12], [8, 0], [10, 7], [12, 3], [14, 7]], [[0, 0], [2, 7], [3, 7], [6, 12], [8, 15], [10, 12], [12, 7], [14, 3]]], len: 1.2, oct: 24, v: .5 },
  hardstyle: { bas: [[1, 0, 1], [2, 0, 1], [3, 0, 1], [5, 0, 1], [6, 0, 1], [7, 0, 1], [9, 0, 1], [10, 0, 1], [11, 0, 1], [13, 0, 1], [14, 0, 1], [15, 7, 1]], loop: [[[0, 12], [3, 12], [6, 15], [8, 19], [11, 15], [14, 12]], [[0, 12], [3, 12], [6, 15], [8, 20], [11, 19], [14, 15]]], len: 2.2, oct: 24, v: .42 },
  breakcore: { bas: [[0, 0, 3], [3, 0, 1], [6, 3, 2], [10, 0, 4], [14, -2, 2]], loop: [[[0, 0], [1, 0], [3, 0], [6, 12], [7, 10], [10, 0], [11, 0], [13, 3]], [[0, 0], [1, 0], [3, 12], [5, 0], [8, 15], [9, 12], [10, 10], [13, -2]]], len: 1.1, oct: 12, v: .5 },
  terror: { bas: [[0, 0, 1.6], [2, 0, 1], [3, 0, 1], [4, 0, 1.6], [6, 0, 1], [7, 0, 1], [8, 0, 1.6], [10, 0, 1], [11, 0, 1], [12, 1, 1.6], [14, 1, 1], [15, 1, 1]], loop: [[[0, 12], [4, 12], [8, 13], [12, 18]], [[0, 12], [4, 12], [8, 18], [12, 13], [14, 15]]], len: 3.4, oct: 12, v: .42 },
  drill: { bas: [[0, 0, 6], [6, 0, 2], [10, 7, 3], [13, 0, 3]], loop: [[[0, 12], [2, 7], [4, 8], [6, 7], [8, 12], [10, 7], [12, 8], [14, 3]], [[0, 12], [2, 7], [4, 8], [6, 7], [8, 3], [10, 2], [12, 3], [14, 0]]], len: 2, oct: 24, v: .56 },
};
let dreunOn = false; const dreunHit = []; let squash = null;
const hzOf = n => 440 * Math.pow(2, (n - 69) / 12), deep = n => { while (n > 38) n -= 12; while (n < 27) n += 12; return n; };
function sub(t, n, len, slide) {     // voel je in je buik; het randje erboven maakt hem ook op een telefoon hoorbaar
  const ac = K.ac, hz = hzOf(n), from = run && run.dreun && run.dreun.hz && slide ? run.dreun.hz : hz * 1.9, o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), x = ac.createGain(), sh = ac.createWaveShaper(), g = ac.createGain(), end = t + len;
  if (!squash) { squash = new Float32Array(1025); for (let i = 0; i < 1025; i++) squash[i] = Math.tanh((i / 512 - 1) * 2.2) / Math.tanh(2.2); }
  o.type = 'sine'; o2.type = 'sawtooth'; for (const q of [o, o2]) { q.frequency.setValueAtTime(from, t); q.frequency.exponentialRampToValueAtTime(hz, t + (slide ? .09 : .035)); }
  f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(90, t); f.frequency.linearRampToValueAtTime(420 + T.raw * 900, t + Math.min(.06, len * .3)); f.frequency.exponentialRampToValueAtTime(110, end);
  x.gain.value = .5; sh.curve = squash; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42, t + .006); g.gain.setValueAtTime(.42, Math.max(t + .01, end - .05)); g.gain.linearRampToValueAtTime(0, end);
  o.connect(sh); o2.connect(f); f.connect(x); x.connect(sh); sh.connect(g); g.connect(master.music); for (const q of [o, o2]) { q.start(t); q.stop(end + .02); } if (run && run.dreun) run.dreun.hz = hz;
}
function dreunTone(t, n, len, kind, v) {   // het loopje: toeter, hoover, donkere klok of grommende buis
  const ac = K.ac, hz = hzOf(n), f = ac.createBiquadFilter(), g = ac.createGain(), end = t + len, osc = [], add = (type, mul, cents, a) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; o.detune.value = cents; o.frequency.value = hz * mul; q.gain.value = a; o.connect(q); q.connect(f); osc.push([o, mul]); return o; };
  f.type = 'lowpass'; let wet = .25, echo = .12;
  if (kind === 'reggaeton' || kind === 'bounce') { add('sawtooth', 1, -9, .4); add('sawtooth', 1, 8, .4); add('square', .5, 0, .35); add('sawtooth', 1.5, 3, .16); f.Q.value = 3; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(2600 + T.raw * 2500, t + .035); f.frequency.exponentialRampToValueAtTime(700, end); for (const [o, m] of osc) { o.frequency.setValueAtTime(hz * m * .84, t); o.frequency.exponentialRampToValueAtTime(hz * m, t + .04); } echo = .2; }
  else if (kind === 'schranz') { add('sawtooth', 1, -22, .34); add('sawtooth', 1, 19, .34); add('sawtooth', 2, 7, .22); add('square', .5, 0, .4); f.Q.value = 7; const u = run && run.dreun ? (run.dreun.n % 8) / 8 : 0; f.frequency.setValueAtTime(1000 + u * 3200 + T.raw * 1500, t); f.frequency.exponentialRampToValueAtTime(420, end); for (const [o, m] of osc) { o.frequency.setValueAtTime(hz * m * 1.5, t); o.frequency.exponentialRampToValueAtTime(hz * m, t + .05); } wet = .12; }
  else if (kind === 'hardstyle') { add('sawtooth', 1, -12, .34); add('sawtooth', 1, 12, .34); add('sawtooth', 1.5, 4, .2); add('square', .5, 0, .25); f.Q.value = 5; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(4200 + T.raw * 2500, t + len * .5); f.frequency.exponentialRampToValueAtTime(1300, end); for (const [o, m] of osc) { o.frequency.setValueAtTime(hz * m * .7, t); o.frequency.exponentialRampToValueAtTime(hz * m, t + .04); } echo = .25; wet = .35; }
  else if (kind === 'breakcore') { add('sawtooth', 1, -28, .4); add('sawtooth', 1, 25, .4); add('square', .5, 0, .4); f.Q.value = 9; const u = run && run.dreun ? (run.dreun.n * 5 + Math.round(hz)) % 4 : 0; f.frequency.setValueAtTime([2600, 500, 1600, 900][u] + T.raw * 1200, t); f.frequency.exponentialRampToValueAtTime([400, 2400, 700, 3000][u], end); wet = .08; }
  else if (kind === 'terror') { add('sawtooth', 1, -30, .34); add('sawtooth', 1, 27, .34); add('sawtooth', 2, 9, .2); add('square', .5, 0, .4); f.Q.value = 2; f.frequency.setValueAtTime(3200 + T.raw * 2500, t); f.frequency.exponentialRampToValueAtTime(900, end); for (const [o, m] of osc) { o.frequency.setValueAtTime(hz * m * 2, t); o.frequency.exponentialRampToValueAtTime(hz * m, t + .09); } wet = .3; }
  else if (kind === 'drill') { add('sawtooth', .5, -6, .34); add('sawtooth', .5, 7, .34); add('sine', 1, 0, .6); add('sine', 2.76, 0, .22); f.Q.value = 1; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(500, end); wet = .45; echo = .22; }
  else { add('sawtooth', 1, -5, .5); add('sawtooth', 1, 6, .5); add('square', 1, 0, .25); f.Q.value = 9; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(1300 + T.raw * 900, t + len * .4); f.frequency.exponentialRampToValueAtTime(240, end); wet = .35; }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setValueAtTime(v, t + len * .5); g.gain.exponentialRampToValueAtTime(.001, end);
  f.connect(g); g.connect(master.music); for (const [k, a] of [['rev', wet], ['dly', echo]]) { const x = ac.createGain(); x.gain.value = a; g.connect(x); x.connect(master[k]); } for (const [o] of osc) { o.start(t); o.stop(end + .02); }
}
function dreunPlay(k, s, n, t, sd, bar, solo) {
  const D = DIRS[k], Q = DREUN[k], root = wortel(D, bar), stut = n % 4 === 3 && s >= 8;                         // elke vierde maat ratelt het loopje omhoog
  for (const [i, o, l] of Q.bas) if (i === s) { sub(t, deep(root + o), l * sd * .96, k === 'drill' || o !== 0); dreunHit.push(t); }
  if (stut) dreunTone(t, root + Q.oct + [0, 0, 0, 0, 3, 3, 7, 7][s - 8] + (k === 'drill' ? 12 : 0), sd * .9, k, Q.v); else for (const [i, o] of Q.loop[n % 2]) if (i === s) dreunTone(t, root + Q.oct + o, Q.len * sd, k, Q.v);
  if (!solo && !pads.gat && !shapes.some(x => x.on && KICKS[x.type]) && note(D.pat.kick[1][s])) { INST.kick(master, t, .7, .5, 0, D); dreunHit.push(t); }   // zonder kick geen feest
  while (dreunHit.length > 40) dreunHit.shift();
}
function dreunStep(abs, t, sd, bar, b) {   // geeft true in de halve tel stilte vlak voor de klap
  const s = abs % 16, d = run.dreun;
  if (s === 0 && dreunOn && !d) { run.dreun = { n: 0, hz: 0 }; applyAll(t); INST.drop(master, t, .9); flash(t, 1); if (run.bars.length) run.bars[run.bars.length - 1][3] = 1; }
  else if (s === 0 && d) { if (!dreunOn) { run.dreun = null; applyAll(t); return false; } d.n++; }
  if (!run.dreun) return dreunOn && s >= 14;
  if (b && abs - b.abs >= 16) return false;                                                                                        // tijdens een opbouw zakt hij weg, na de klap is hij er weer
  dreunPlay(key, s, run.dreun.n, t + (s % 2 ? sd * DIRS[key].swing * .45 : 0), sd, bar); return false;
}
function dreunTap() {                // aan blijft aan; buiten de jam hoor je één maat
  if (run) { dreunOn = !dreunOn; return; }
  wake(); openUp(); hush(now()); const sd = 15 / T.bpm, t = now() + .06; for (let s = 0; s < 16; s++) dreunPlay(key, s, 0, t + s * sd, sd, 0, true);
}
function startBuild(abs, t) {        // ruis en toon die blijven klimmen zolang je vasthoudt
  const ac = K.ac, g = ac.createGain(), n = ac.createBufferSource(), f = ac.createBiquadFilter(), o = ac.createOscillator(), og = ac.createGain(), bar4 = 240 / T.bpm * 4;
  const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = buf; n.loop = true; f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(8500, t + bar4);
  o.type = 'sawtooth'; const r = 440 * Math.pow(2, (grondtoon(DIRS[key]) + 12 - 69) / 12); o.frequency.setValueAtTime(r, t); o.frequency.exponentialRampToValueAtTime(r * 8, t + bar4); og.gain.value = .22;
  g.gain.setValueAtTime(.02, t); g.gain.linearRampToValueAtTime(.34, t + bar4); n.connect(f); f.connect(g); o.connect(og); og.connect(f); g.connect(master.music); g.connect(master.rev); n.start(t); o.start(t);
  run.build = { abs, t, g, stop: [n, o] };
}
function endBuild(t, drop) {
  const b = run.build; if (!b) return; run.build = null;
  b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, .008); b.stop.forEach(x => x.stop(t + .1));
  const f = K.audio.ten.frequency; f.cancelScheduledValues(t); f.setValueAtTime(10, t);
  if (drop) { INST.drop(master, t, clamp((t - b.t) / 8, .3, 1)); flash(t, 1); }
}
const flashes = []; const flash = (t, v) => flashes.push([t, v]);
/* pauze: de teller, het geluid en de opname staan stil. Bij verder gaan schuift de hele tijdlijn op, dus de mp3 loopt gewoon door zonder gat */
const klok = () => run && run.pauze ? run.pauze.t : now(), stil = () => !run || !!run.pauze;
function pauze() {
  if (!run || run.over || state !== 'speelt' || run.pauze || now() < run.t0) return; const t = now(), g0 = t + .02, gemist = run.times.filter(x => x[0] > g0);
  gekUit(); for (const k in pads) pads[k] = 0; endBuild(t, false); run.hak = null; run.gatOut = 0; hush(t); preview(null);
  for (const k of ['drum', 'music', 'rev', 'dly']) { const x = master[k].gain; x.cancelScheduledValues(t); x.setTargetAtTime(0, t, .005); }
  for (const k in M.lagen) { const l = M.lagen[k]; if (l.S) stukStop(l.S, t, .004); l.S = null; }      // na de pauze komen ze er op de één weer in
  const tk = gemist.length ? gemist[0][0] : run.nextT, laatst = run.nextT; if (run.dreun && gemist.some(x => x[1] % 16 === 0)) { if (--run.dreun.n < 0) run.dreun = null; }
  if (gemist.length) run.step = gemist[0][1]; run.times = run.times.filter(x => x[0] <= g0); while (run.bars.length && run.bars[run.bars.length - 1][0] > g0) run.bars.pop();
  for (const s of shapes) { s.loopt = null; vis.layer(s).pq.length = 0; } dreunHit.length = 0;
  { const S = run.stuk; if (S) { if (S.n && !S.q.lus) S.off = S.h ? S.h.off : Math.max(0, S.eind ? S.buf.duration - (S.eind - g0) * S.rate : (g0 - (S.van || g0)) * S.rate % S.buf.duration); S.h = null; stukStop(S, t, .004); S.lt = 0; if (gemist.length && S.abs >= gemist[0][1]) { run[S.los ? 'wilLaag' : S.soort !== 'outro' ? 'wilIntro' : 'wilOutro'] = S.los ? S.soort : true; run.stuk = null; } } }
  run.pauze = { t, g0, tk, laatst }; if (rec && !rec.closed) (rec.gaten = rec.gaten || []).push([Math.round(g0 * K.ac.sampleRate), Infinity]);
}
function verder() {
  if (!run || !run.pauze) return; wake(); if (hoor.n && hoor.n.g) hoor.n.g.gain.setTargetAtTime(0, now(), .003); const p = run.pauze, t0 = Math.max(now(), p.laatst) + .06, d = t0 - p.g0, sr = K.ac.sampleRate; run.pauze = null;
  run.t0 += d; run.nextT = p.tk + d; for (const b of run.bars) b[0] += d; for (const x of run.times) x[0] += d;
  if (rec && rec.gaten) { const q = rec.gaten[rec.gaten.length - 1]; if (q && q[1] === Infinity) q[1] = q[0] + Math.round(d * sr); }
  for (const k of ['drum', 'music', 'rev', 'dly']) { const g = master[k].gain; g.cancelScheduledValues(now()); g.setValueAtTime(0, t0 - .001); g.linearRampToValueAtTime(1, t0 + .002); } { const S = run.stuk; if (S && !S.uit && (!S.q.lus || S.soort === 'outro' && !S.los)) stukBron(S, t0, S.off || 0); } applyAll(0);
}
function tick() {
  if (!run || run.over || run.pauze) return; stukTik(); if (!run || run.over) return;
  if (now() - run.nextT > .4) run.nextT = now() + .05;                                 // lag het tabblad stil: niet alles tegelijk inhalen
  while (run.nextT < now() + LOOK) {
    if (run.wilTrack && run.step % 16 === 0) { startTrack(run.nextT); return; }
    if (state === 'sluit' && run.step % 16 === 0 && run.step > (run.sluitNa || 0)) { close(run.nextT); return; }
    const sd = 15 / T.bpm; step(run.step, run.nextT, sd); run.times.push([run.nextT, run.step]); if (run.times.length > 64) run.times.shift();
    run.step++; run.nextT += 15 / T.bpm;
  }
}
function openUp() {                 // na een slot of herstart staan de kranen dicht
  const ac = K.ac;
  for (const k of ['drum', 'music', 'rev', 'dly']) { const g = master[k].gain; g.cancelScheduledValues(0); g.setValueAtTime(1, ac.currentTime); }
  const f = K.audio.sweep.frequency; f.cancelScheduledValues(0); f.setValueAtTime(20000, ac.currentTime); K.audio.ten.frequency.cancelScheduledValues(0); K.audio.ten.frequency.setValueAtTime(10, ac.currentTime); applyAll(0);
}
/* ---- eerst een opzet, dan pas de track ----
   Het ei laat je opzet lopen: niets wordt opgenomen, alles kun je rustig neerzetten. Staat het, dan tik je op opnemen: op de volgende maat valt het stil,
   je hoort vier tellen, en de track begint bij het begin (intro, vocal of beat). Na afloop sta je weer bij je opzet. */
let opzet = null, geweest = false, begintMet = 'auto'; const opzetKlaar = () => geweest && shapes.some(aanV);
const eerste = () => begintMet !== 'auto' && begintMet !== 'beat' && deck[begintMet] ? begintMet : begintMet === 'beat' ? null : deck.intro ? 'intro' : null;
const VELD = ['on', 'size', 'edge', 'filt', 'room', 'pitch', 'pat', 'tune', 'eigen', 'mijn', 'sl', 'kies', 'auto'];
function neerzet() {                  // hoe alles nu staat
  const m = run && run.mix, o = {}; for (const s of elk) { const q = o[s.id] = {}; for (const k of VELD) if (s[k] !== undefined) q[k] = Array.isArray(s[k]) ? [...s[k]] : s[k]; if (m && s.g !== EIGEN) q.on = s.g === m.naar && !!(s.on || s.straks); if (run && run.op && s.g === mo.naar && run.op.rest.includes(s.type)) q.on = true; }
  return { v: 1, vormen: o, vol: Object.fromEntries(DIR_ORDER.map(k => [k, genres[k].vol])), raw: T.raw, bpm: m ? m.bpm1 : T.bpm, stijl: mo.naar, leidt, begint: begintMet, sel: sel.id };
}
function zetNeer(o) {
  plan = null; if (run) run.op = null;
  mixWeg(); pending = null; const van = mo.naar; for (const s of elk) { const q = o.vormen[s.id] || (s.deel ? { size: .6, edge: .35, pitch: 0, filt: .5, room: 0, pat: Array(16).fill('x') } : null); if (!q) continue; for (const k of VELD) if (q[k] !== undefined) s[k] = Array.isArray(q[k]) ? [...q[k]] : q[k]; if (s.type === 'sample' && !s.clip) s.on = false; vis.layer(s).pq.length = 0; }
  for (const k in o.vol) if (genres[k]) genres[k].vol = o.vol[k]; leidt = o.leidt || leidt; begintMet = o.begint || 'auto'; mo = { van, naar: o.stijl, u: van === o.stijl ? 1 : 0 }; key = o.stijl; T.dir = key; T.bpm = o.bpm; sel = elk.find(s => s.id === o.sel && (!s.deel || deck[s.deel])) || byId(key, 'kick'); setRaw(o.raw); geweest = true; meeNu(); if (K.ac) { applyAll(0); delays(); }
}
function lusUit(t) { for (const s of shapes) if (s.loopt) { s.loopt.g.gain.cancelScheduledValues(t); s.loopt.g.gain.setTargetAtTime(0, t, .004); s.loopt.n.stop(t + .05); s.loopt = null; } }
/* Een nieuw sample zonder drums eronder: eerst hoor je het alleen, dan de hihat, dan kick en klap, dan de bas. Elke keer op de één.
   Hihat en bas schikken zich naar wat er al in het sample zit. Wat je zelf aantikt of zelf hebt getekend blijft van jou. */
const INVAL = [['tik'], ['kick', 'klap'], ['bas']], gewoon = s => s.pat.join('') === DIRS[s.g].pat[s.type][1] || s.pas === s.pat.join('');
function pasAan(H) {
  for (const g of GENRES) {
    const tik = byId(g, 'tik'), bas = byId(g, 'bas'), leg = (s, p) => { if (!gewoon(s)) return; s.pat = p; s.pas = p.join(''); };
    const h = [...DIRS[g].pat.tik[1]]; leg(tik, H.hoog.filter(v => v > .3).length >= 7 ? h.map((c, i) => i % 4 === 2 ? (c === '.' ? 'x' : c) : '.') : h);      // het sample tikt zelf al: alleen nog de tegentel
    const past = p => { let s = 0, n = 0; [...p].forEach((c, i) => { if (note(c)) { s += H.midden[i]; n++; } }); return n ? s / n : 0; }, b = [...DIRS[g].pat.bas.reduce((a, p) => past(p) > past(a) + .04 ? p : a, DIRS[g].pat.bas[1])];
    if (H.beat) H.midden.map((v, i) => [v, i]).filter(([v, i]) => v > .55 && i % 4 && b[i] === '.' && b[(i + 15) % 16] !== '-' && b[(i + 1) % 16] !== '-').sort((a, c) => c[0] - a[0]).slice(0, 2).forEach(([, i]) => { b[i] = 'x'; }); leg(bas, b);      // de bas pakt twee accenten van het sample mee
  }
}
function invallen(s, H) {
  if (H) pasAan(H); if (!geweest && plan) { setOn(byId(beeldG(), plan.eerst), false); plan = null; } if (['kick', 'knal', 'bas', 'tik', 'klap'].some(k => aanV(byId(beeldG(), k)))) { return false; }
  if (state === 'klaar' || state === 'sluit') return false;
  setOn(s, true); if (!run) begin(); else if (run.pauze) verder(); if (alleen()) erin(s); run.inval = { n: 0, weg: new Set(), vanaf: -1 }; return true;
}
function invalStap(abs, t) {
  const I = run.inval; if (!I) return; if (I.vanaf < 0) { I.vanaf = abs; return; } const l = INVAL[I.n++]; for (const k of l) if (!I.weg.has(k)) { const o = byId(beeldG(), k); setOn(o, true, t); erin(o); } if (I.n === 2) flash(t, .5); if (I.n >= INVAL.length) run.inval = null;
}
const zelf = s => { if (run && run.auto) run.auto.los.add(s.type); if (run && run.inval) run.inval.weg.add(s.type); const O = run ? run.op : plan; if (O && s.g !== EIGEN && aanV(s)) O.rest = O.rest.filter(k => k !== s.type); };
/* ---- elke keer een ander begin, en van daaruit opbouwen ----
   De reload kiest een andere stijl, andere patronen en een andere volgorde. Je begint met één klank; om de vier maten komt er een laag bij, bij snelle stijlen om de acht.
   Tik je iets zelf aan, dan is het er meteen. Wat je zelf uitzet komt niet vanzelf terug. Ook een track bouwt zo op, met wat er in je opzet staat. */
const ORDES = [['tik', 'perc', 'kick', 'bas', 'klap', 'akkoord'], ['akkoord', 'perc', 'tik', 'kick', 'bas', 'klap'], ['perc', 'tik', 'bas', 'kick', 'klap', 'akkoord'], ['bas', 'tik', 'perc', 'kick', 'klap', 'akkoord'], ['kick', 'tik', 'bas', 'perc', 'klap', 'akkoord']], TRACKORDE = ['tik', 'perc', 'akkoord', 'kick', 'bas', 'klap', 'knal', 'melodie'];
let plan = null, versSnap = '', bpm0 = 100;
function anderBegin() {                // nooit twee keer dezelfde stijl achter elkaar, en niet met downtempo
  let l = ''; try { l = localStorage.getItem('phygital-begin') || ''; } catch (e) {} const k = GENRES.filter(g => g !== 'downtempo' && g !== l && (!geweest || g !== key)), g = k[Math.random() * k.length | 0]; try { localStorage.setItem('phygital-begin', g); } catch (e) {} return g;
}
function vers(g) {
  for (const s of shapes) { if (s.g === EIGEN) continue; s.on = false; const P = DIRS[s.g].pat[s.type]; if (P && s.type !== 'melodie') { s.pat = [...P[Math.random() * P.length | 0]]; s.pas = s.pat.join(''); } }
  const [eerst, ...rest] = ORDES[Math.random() * ORDES.length | 0]; plan = { eerst, rest }; sel = byId(g, eerst); sel.on = true; bpm0 = DIRS[g].bpm;
}
function opStap(abs, t, sd) {
  const O = run.op; if (!O) return;
  O.gl = O.gl.filter(x => { if (run.mix || !x.s.on) { if (!run.mix) x.s.mix = 1; return false; } const u = clamp((abs - x.abs) / 32, 0, 1); x.s.mix = .35 + .65 * u; apply(x.s, t, sd); return u < 1; });
  if (abs % 16 || run.mix || run.build) return; const S = run.stuk; if (run.wilIntro === true || S && !S.los && (S.soort === 'outro' || S.beat < .3)) return;
  if (O.vanaf < 0 && !O.nu) { O.vanaf = abs; return; } O.rest = O.rest.filter(k => !aanV(byId(beeldG(), k))); if (!O.rest.length) { if (!O.gl.length) run.op = null; return; }
  const N = T.bpm < 150 || run.auto ? 4 : 8, zwaar = k => k === 'kick' || k === 'bas'; if (!O.nu && abs - O.vanaf < N * 16) { if (abs - O.vanaf === (N - 1) * 16 && zwaar(O.rest[0])) veeg(t, sd * 16); return; }
  O.nu = false; O.vanaf = abs; const k = O.rest.shift(), o = byId(beeldG(), k), hard = HARD[k] || k === 'klap'; o.mix = hard ? 1 : .35; setOn(o, true, t); if (!hard) O.gl.push({ s: o, abs }); if (zwaar(k)) { flash(t, .5); if (k === 'kick') INST.impact(master, t, .35); }
}
function begin(met = null) {          // de opzet laten lopen; met = 'intro' of 'vocal': die eerst
  if (run) return; gekUit(); dreunOn = false; wake(); const t = K.ac.currentTime + .12; stukWeg(now()); lagenWeg(now()); openUp(); preview(null); hush(now()); lusUit(now());
  run = { step: 0, nextT: t, t0: t, bars: [], times: [], build: null, hak: null, neemt: false }; if (met && deck[met]) { run.eerst = met; run.wilIntro = true; if (met !== eerste()) begintMet = met; }
  if (plan) { run.op = { rest: plan.rest, vanaf: -1, gl: [] }; plan = null; }
  strip = run.bars; state = 'speelt'; geweest = true; $('klaar').hidden = true; $('band').pause(); do1('begin'); applyAll(0); if (!run.wilIntro) INST.impact(master, t, .4); flash(t, 1);
}
function opnemen() {                  // tik: op de volgende maat. Nog een tik voor die tijd: toch niet
  if (state === 'klaar' || state === 'sluit' || !opzetKlaar() || run && run.neemt) return; do1('neem'); autoWil = false; wake();
  if (run && !run.pauze) run.wilTrack = !run.wilTrack; else { openUp(); startTrack(now() + .1); }
}
function startTrack(t1) {
  opzet = neerzet(); const ac = K.ac, sd4 = 60 / opzet.bpm, t0 = t1 + 4 * sd4; if (run) { gekUit(); endBuild(t1, false); if (run.mix || run.op) zetNeer(opzet); stukWeg(t1, .004); lagenWeg(t1, .004); }
  for (const k in pads) pads[k] = 0; pending = null; dreunOn = false; dreunHit.length = 0; hush(t1); lusUit(t1); preview(null); T.bpm = opzet.bpm; delays();
  for (const k of ['drum', 'music', 'rev', 'dly']) { const x = master[k].gain; x.cancelScheduledValues(t1); x.setTargetAtTime(0, t1, .004); x.setValueAtTime(0, t0 - .012); x.linearRampToValueAtTime(1, t0 - .004); }
  for (let i = 0; i < 4; i++) { const o = ac.createOscillator(), a = ac.createGain(), t = t1 + i * sd4; o.frequency.value = i ? 880 : 1320; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.16, t + .002); a.gain.exponentialRampToValueAtTime(.001, t + .07); o.connect(a); a.connect(ac.destination); o.start(t); o.stop(t + .08); }      // aftellen: hoor je wel, komt niet in de mp3
  run = { step: 0, nextT: t0, t0, bars: [], times: [], build: null, hak: null, neemt: true }; const auto = autoWil; autoWil = false; if (auto) run.auto = nieuwAuto(); const e = eerste(); if (e) { run.eerst = e; run.wilIntro = true; }
  { let l = TRACKORDE.filter(k => byId(beeldG(), k).type === k && byId(beeldG(), k).on); if (auto) l = autoVul(l); if (!eigenAan().length) { const k = l.shift(); if (auto) setOn(byId(beeldG(), k), true); } for (const k of l) byId(beeldG(), k).on = false; if (l.length) run.op = { rest: l, vanaf: -1, gl: [] }; }      // de track bouwt op: eerst je sample of één klank, dan de rest van je opzet
  strip = run.bars; state = 'speelt'; $('klaar').hidden = true; $('band').pause(); applyAll(t1 + .03); recStart(t0); if (!e) INST.impact(master, t0, .5); flash(t0, 1);
}
/* ================= auto =================
   Eén tik: hij neemt een track op en bouwt die zelf op, met wat jij hebt klaargezet. Intro, vocal of beat eerst, laag voor laag erbij, een opmaat, vol, een rustig stuk, nog een keer vol, afpellen en de outro.
   Jij kunt overal aan blijven zitten: wat je zelf aantikt laat hij verder met rust, en zolang je iets vasthoudt wacht hij met de volgende stap. */
let autoWil = false;
const nieuwAuto = () => ({ v0: -1, op0: -1, uit0: -1, los: new Set(), pads: new Set(), terug: [], wacht: 0 });
function autoTik() {
  if (state === 'klaar' || state === 'sluit') return; if (run && run.auto) { autoUit(); SAMPLER.zeg('Auto is uit. De opname loopt door, jij neemt het over.', 5); return; }
  wake(); if (run && run.neemt) { run.auto = nieuwAuto(); return; } if (run && run.wilTrack && autoWil) { run.wilTrack = autoWil = false; return; }
  autoWil = true; if (run && !run.pauze) run.wilTrack = true; else { openUp(); startTrack(now() + .1); }
}
function autoUit() { const A = run && run.auto; if (!A) return; for (const p of A.pads) pads[p] = 0; run.auto = null; }
function autoVul(l) {                  // te weinig aan voor een track? Dan vult hij aan, in een steeds andere volgorde
  const o = ORDES[Math.random() * ORDES.length | 0]; return [...o, ...l.filter(k => !o.includes(k))];
}
function autoStap(abs, t) {
  const A = run.auto; if (!A || state !== 'speelt' || run.pauze) return; const s = abs % 16, bar = abs / 16 | 0, S = run.stuk;
  const pad = (k, aan) => { if ([...ptr.values()].some(d => d.k === 'pad' && d.p === k)) return; if (aan) { pads[k] = 1; A.pads.add(k); } else if (A.pads.delete(k)) pads[k] = 0; };
  if (S && !S.los && S.soort === 'outro') {      // de outro loopt een paar maten en gaat dan weg: dat is het eind
    for (const p of [...A.pads]) pad(p, false); if (A.uit0 < 0) A.uit0 = bar; const L = S.q.lus, m = L ? 8 : clamp(Math.ceil((S.q.heel.duration + .5) * T.bpm / 240), 4, 16); if (s === 0 && bar - A.uit0 >= m && !gekS) S.def = true; return;
  }
  if (run.wilIntro === true || run.wilOutro) return;
  if (S && !S.los) {                    // eerst de intro of de vocal alleen, dan de beat erdoorheen
    if (s || S.auto || S.hand || gekS) return; const m = (abs - S.abs) / 16, uit = S.soort === 'vocal' ? t >= S.eind : !!S.q.lus && m >= 8; if (S.soort === 'vocal' && uit && A.voc === undefined) A.voc = m; if (m >= (S.zelf ? 24 : 20) || !S.zelf && uit && (S.soort !== 'vocal' || m - A.voc >= 2)) stukVanzelf(); return;
  }
  if (A.v0 < 0) { if (A.op0 < 0) A.op0 = bar; if (run.op && run.op.vanaf >= 0) A.blok = run.op.vanaf / 16 % 4; if (s || run.mix || run.op && bar - A.op0 < 40 || bar % 4 !== (A.blok ?? bar % 4)) return; A.v0 = bar; }
  if (s === 0 && bar > A.v0 && (gekS || run.mix || [...ptr.values()].some(d => d.k === 'pad' || d.k === 'schuif')) && A.wacht < 16) { A.wacht++; A.v0++; return; }      // jij bent bezig: hij wacht
  const n = bar - A.v0, laag = (k, aan) => { if (!deck[k] || A.los.has(k) || mijnStuk(k)) return; if (aan) { if (!M.lagen[k]) deelAan(deelVan[k]); else if (M.doel[k] === 0) M.doel[k] = 1; } else if (M.lagen[k]) M.doel[k] = 0; };
  const uit = (...l) => { for (const k of l) { const o = byId(beeldG(), k); if (o.on && !A.los.has(k)) { setOn(o, false, t); A.terug.push(k); } } }, terug = () => { for (const k of A.terug) if (!A.los.has(k)) setOn(byId(beeldG(), k), true, t); A.terug = []; };
  if (s === 0) switch (n) {
    case 2: pad('bouw', true); break;
    case 4: pad('bouw', false); laag('vocal', true); break;
    case 8: pad('gat', false); break;
    case 12: pad('hak', false); laag('vocal', false); uit('kick', 'knal', 'bas'); laag('intro', true); break;
    case 16: pad('bouw', true); break;
    case 20: pad('gat', false); pad('bouw', false); terug(); laag('intro', false); laag('vocal', true); break;
    case 24: pad('gat', false); break;
    case 28: pad('hak', false); laag('vocal', false); laag('intro', false); uit('akkoord', 'melodie'); break;
    case 30: uit('klap', 'perc'); break;
    case 32: if (deck.outro) finish(); else uit('bas', 'knal'); break;
    case 34: finish(); break;
  }
  else if (s === 12 && (n === 7 || n === 23)) pad('gat', true); else if (s === 14 && n === 19) pad('gat', true); else if (s === 8 && (n === 11 || n === 27)) pad('hak', true);
}
function naarOpzet() {                // de track is klaar of afgebroken: alles staat weer zoals voor het opnemen
  if (run) { const t = now(); endBuild(t, false); for (const k of ['drum', 'music', 'rev', 'dly']) { const x = master[k].gain; x.cancelScheduledValues(t); x.setTargetAtTime(0, t, .04); } if (rec && !rec.closed) { rec.quiet = true; recStop(t + .3); } }
  if (K.ac) { hush(now()); stukWeg(now()); lagenWeg(now()); lusUit(now()); } gekUit(); mixWeg(); run = null; pending = null; dreunOn = false; strip = []; state = 'stil'; for (const k in pads) pads[k] = 0; ptr.clear(); if (opzet) zetNeer(opzet);
}
function stilzetten(o = neerzet()) { const oud = opzet, rest = run && run.op && run.op.rest; opzet = o; naarOpzet(); opzet = oud; if (rest && rest.length) plan = { eerst: null, rest: [...rest] }; }      // stoppen zonder je opzet kwijt te raken
const vlag = () => run && run.neemt ? finish() : opnemen();
let fresh = null; const snap = () => JSON.stringify(shapes, (k, v) => ['x', 'y', 'n', 'hl', 'spot', 'hz', 'skip', 'since', 'tune', 'mijn', 'eigen', 'v', 'gate', 'out', 'clip', 'laatst', 'lus', 'loopt', 'stem', 'mixNr', 'mix', 'straks', 'wil', 'px', 'py', 'on2'].includes(k) ? undefined : v), dirty = () => state !== 'stil' || snap() !== versSnap || T.raw !== .5 || T.bpm !== bpm0;
function restart() {                 // terug naar een schone machine; wat je al had gejamd blijft bewaard als laatste opname
  if (run) {
    const t = now(); endBuild(t, false); for (const k of ['drum', 'music', 'rev', 'dly']) { const x = master[k].gain; x.cancelScheduledValues(t); x.setTargetAtTime(0, t, .04); }
    if (rec && !rec.closed) { rec.quiet = true; recStop(t + .5); }
  }
  const g = anderBegin(); for (const s of shapes) if (s.g === EIGEN) s.wasAan = s.on && !!s.clip; M.beat = M.sample = 1; if (K.ac) { hush(now()); stukWeg(now()); lagenWeg(now()); } gekUit(); mixWeg(); run = null; pending = null; dreunOn = false; strip = []; state = 'stil'; mo = { van: key, naar: g, u: key === g ? 1 : 0 }; for (const k in pads) pads[k] = 0; ptr.clear();
  JSON.parse(fresh || snap()).forEach((o, i) => { if (shapes[i].g === EIGEN) shapes[i].on = false; else Object.assign(shapes[i], o); vis.layer(shapes[i]).pq.length = 0; }); freshTunes(); preview(null); for (const k of DIR_ORDER) genres[k].vol = .7; vers(g); versSnap = snap();
  mee.melodie = vocOp = false;
  geweest = false; opzet = null; if (K.ac) lusUit(now()); T.bpm = bpm0; if (leider()) T.bpm = leider().lus.M.bpm; setRaw(.5); findKey(); if (K.ac) { applyAll(); delays(); flash(now(), .7); }
}
function reload() { const door = !!run; restart(); if (door) begin(eerste()); }      // speelde het, dan speelt het door met iets nieuws
function finish() {
  if (state !== 'speelt') return; verder(); if (now() < run.t0) return; if (run.stuk && run.stuk.soort === 'outro' && !run.stuk.los) { run.stuk.def = true; return; } if (deck.outro) { run.wilOutro = true; return; }
  if (!run.neemt) return; state = 'sluit'; for (const k in pads) pads[k] = 0;
}
function close(t) {                  // het slot: laatste klap, akkoord dat uitklinkt, geluid gaat dicht
  stukWeg(t, .05); lagenWeg(t, .05); endBuild(t, false); run.over = true; run.endT = t; hush(t); const ac = K.ac;
  for (const s of shapes) { if (!chan.has(s)) continue; const c = chan.get(s); for (const g of [c.a.g, c.b.g, c.rv, c.dl]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .05); } }
  INST.ending(master, t); flash(t, 1); if (run.neemt) { recStop(t + 4.2); return; }
  const r = run; setTimeout(() => { if (run === r) stilzetten(r.bewaard); }, (t - now() + 4.2) * 1000);      // geen opname: na de laatste klank is alles stil en staat je opzet er nog
}
/* na het terugspoelen van intro of outro: de keuze om er een eind aan te maken */
let keuzeT = 0;
function afrondKeuze(s) {
  if (state !== 'speelt' || !run) return; const b = $('afrond'), r = shapeR(s), y = s.y - r - 58; let tot = now() + 6; $('afrondMp3').hidden = !run.neemt; b.dataset.deel = s.deel; b.style.left = clamp(s.x, 84, W - 84) + 'px'; b.style.top = (y > 118 ? y : s.y + r + 58) + 'px'; b.hidden = false;
  clearInterval(keuzeT); keuzeT = setInterval(() => { if (gekS && gekS.s === s) tot = now() + 6; if (state !== 'speelt' || !run || run.pauze || now() > tot) { b.hidden = true; clearInterval(keuzeT); } }, 150);
}
function afronden(k) {                // het stuk spoelt terug tot de volgende maat, dan de laatste klap. Werd er opgenomen, dan komt daarna de mp3
  $('afrond').hidden = true; if (state !== 'speelt' || !run || run.over || run.pauze) return; gekUit(); run.bewaard = neerzet(); run.afrond = k; run.sluitNa = run.step + 3; run.wilTrack = false; run.wilOutro = false; pending = null; for (const p in pads) pads[p] = 0; endBuild(now(), false); state = 'sluit';
}
$('afrond').onclick = () => afronden($('afrond').dataset.deel);

/* ================= 4. opname en mp3 ================= */
let worker = null, workerOK = false, rec = null, take = null, inline = null;
try { worker = new Worker('mp3-werker.js'); worker.onmessage = e => { if (e.data.pong) workerOK = true; if (e.data.blob) done(e.data.blob); }; worker.onerror = () => { workerOK = false; }; worker.postMessage({ ping: 1 }); } catch (e) { worker = null; }
let recReady = null;
function initRec() {
  const ac = K.ac, mute = ac.createGain(); mute.gain.value = 0; mute.connect(ac.destination);
  const script = () => { const sp = ac.createScriptProcessor(4096, 2, 2); let f = -1;     // oudere browsers
    sp.onaudioprocess = e => { if (f < 0) f = Math.round(ac.currentTime * ac.sampleRate); const L = e.inputBuffer.getChannelData(0).slice(), R = e.inputBuffer.getChannelData(1).slice(); onAudio(f, L, R); f += L.length; };
    K.out.connect(sp); sp.connect(mute); };
  if (!ac.audioWorklet) { script(); return; }
  recReady = ac.audioWorklet.addModule('opname.js').then(() => { const n = new AudioWorkletNode(ac, 'opname', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' }); n.port.onmessage = e => onAudio(...e.data); K.out.connect(n); n.connect(mute); }).catch(script);
}
function recStart(t) {
  const sr = K.ac.sampleRate; let half = sr > 48000 ? Math.ceil(sr / 48000) : 1;              // mp3 kent hooguit 48 kHz
  if (rec && !rec.closed) endRec();
  rec = { from: Math.round((t - .03) * sr), to: Infinity, half, strip, rate: Math.round(sr / half), frames: 0, worker: workerOK, buf: [] };
  if (rec.worker) worker.postMessage({ start: rec.rate });
}
function recStop(t) { rec.name = `${key}-${Math.round(T.bpm)}bpm`; rec.to = Math.round(t * K.ac.sampleRate); }
function onAudio(f, L, R) {
  if (!rec || rec.closed) return; const heel = f + L.length;
  for (const [p, q] of rec.gaten || []) if (p < f + L.length && q > f) {      // de pauze eruit knippen
    if (p > f) onAudio(f, L.slice(0, p - f), R.slice(0, p - f)); if (q < heel && rec && !rec.closed) onAudio(q, L.slice(q - f), R.slice(q - f)); if (rec && !rec.closed && heel >= rec.to) endRec(); return;
  }
  const n = L.length, a = clamp(rec.from - f, 0, n), b = clamp(rec.to - f, 0, n);
  if (b > a) {
    L = L.slice(a, b); R = R.slice(a, b);
    if (rec.half > 1) { const h = rec.half, d = x => { const o = new Float32Array(Math.floor(x.length / h)); for (let i = 0; i < o.length; i++) { let s = 0; for (let j = 0; j < h; j++) s += x[i * h + j]; o[i] = s / h; } return o; }; L = d(L); R = d(R); }
    const fi = rec.to - Math.round(.5 * K.ac.sampleRate) - f;                                    // laatste halve seconde zacht weg
    if (fi < n) for (let i = 0; i < L.length; i++) { const g = clamp((rec.to - f - a - i * rec.half) / (.5 * K.ac.sampleRate), 0, 1); L[i] *= g; R[i] *= g; }
    rec.frames += L.length;
    if (rec.worker) worker.postMessage({ L, R }, [L.buffer, R.buffer]); else rec.buf.push([L, R]);
  }
  if (f + n >= rec.to) endRec();
}
const recs = []; function endRec() { rec.closed = true; recs.push(rec); if (rec.worker) worker.postMessage({ klaar: 1 }); else encodeHere(rec); }
async function encodeHere(r) {       // zonder eigen draad: hier, in hapjes
  if (!window.lamejs) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lamejs.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const e = new window.lamejs.Mp3Encoder(2, r.rate, 192), out = [], i16 = f => Int16Array.from(f, v => clamp(v, -1, 1) * 32767); let t = performance.now();
  for (const [L, R] of r.buf) { const b = e.encodeBuffer(i16(L), i16(R)); if (b.length) out.push(new Uint8Array(b)); if (performance.now() - t > 14) { await new Promise(q => setTimeout(q)); t = performance.now(); } }
  const b = e.flush(); if (b.length) out.push(new Uint8Array(b)); done(new Blob(out, { type: 'audio/mpeg' }));
}
function done(blob) {
  const rec = recs.shift(); if (rec.quiet && rec.frames < rec.rate * 8) return;        // valse start: niet bewaren
  if (take) URL.revokeObjectURL(take.url);
  const d = new Date(), z = n => String(n).padStart(2, '0');
  take = { blob, url: URL.createObjectURL(blob), secs: rec.frames / rec.rate, strip: rec.strip, name: `phygital-beat-studio-${rec.name}-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.mp3` };
  $('band').src = take.url; if (rec.quiet) return; state = 'klaar'; run = null; $('klaar').hidden = false;
}
const band = $('band'), icon = () => $('luisterP').setAttribute('d', band.paused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z');
band.onplay = band.onpause = band.onended = icon;
$('luister').onclick = () => band.paused ? band.play() : band.pause();
$('opnieuw').onclick = () => { band.pause(); $('klaar').hidden = true; opzet ? naarOpzet() : restart(); };   // de laatste opname blijft terug te halen via het schijfje
$('bewaar').onclick = async () => {
  if (!take) return;
  try {
    const f = new File([take.blob], take.name, { type: 'audio/mpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = take.url; a.download = take.name; document.body.appendChild(a); a.click(); a.remove();
};

/* ================= 5. indeling ================= */
const cv = $('cv'), scene = document.createElement('canvas'), map = document.createElement('canvas'), mg = map.getContext('2d');
const lens = window.LENS ? LENS(cv, scene, map) : null, vel = (lens ? scene : cv).getContext('2d'); let g = vel;      // zonder WebGL: gewoon direct tekenen
let W = 1, H = 1, dpr = 1; const tikscherm = matchMedia('(pointer: coarse)').matches,
  // standen: scherpte, zoveel tekenbeurten per lensbeeld, hoogste aantal beelden per seconde, en hoeveel monsters de lens neemt
  STAND = [{ s: 2, om: 1, fps: 75, n: 18, g: 10 }, { s: 1.35, om: 2, fps: 60, n: 8, g: 4 }, { s: 1.1, om: 1, fps: 30, n: 6, g: 3 }, { s: .8, om: 1, fps: 30, n: 4, g: 1 }], maatje = { f: [], beurt: 0, toen: 0, bu: 0 }; let stand = tikscherm ? 1 : 0;
const S = { t: 0, r: 0, b: 0, l: 0 }, G = {}, view = { z: 1, x: 0, y: 0 };
/* De sliert: zeven vaste rollen, plus wat jij erbij haalt. Een sample is gewoon een van de vormen. De melodie is extra:
   klein aan de zijkant, tot je ze aantikt; bij een volgende stijl gaan ze weer opzij als ze uit staan. */
const ORDE = ['kick', 'klap', 'tik', 'perc', 'knal', 'bas', 'akkoord'], mee = { melodie: false }, extra = s => s.deel === 'vocal' ? !vocOp : s.type in mee && !mee[s.type];
let vocOp = false;                    // het mondje bij de bolletjes is de vocal; tik je het aan, dan komt het op de lijn
function meeNu() { vocOp = false; for (const k in mee) mee[k] = aanV(byId(beeldG(), k)); }
function rij() { const l = ORDE.map(k => byId(beeldG(), k)); for (const k in mee) if (mee[k]) l.push(byId(beeldG(), k)); shapes.filter(s => s.pad && s.clip).forEach((s, i) => l.splice(Math.min(l.length, 3 + i * 2), 0, s)); if (deck.intro) l.unshift(deelVan.intro); if (vocOp) l.splice(l.length >> 1, 0, deelVan.vocal); if (deck.outro) l.push(deelVan.outro); return l; }
function plekken() {                 // waar iedereen naartoe wil, in -1..1 van zijn bel
  if (!deck.vocal) vocOp = false; else if (deelVan.vocal.on) vocOp = true;
  const l = rij(), n = l.length, P = new Map(), kol = n > 9 ? 4 : 3, rs = Math.ceil(n / kol), br = n > 9 ? .5 : .68, ho = n > 9 ? .82 : .72, zak = n > 9 ? .14 : 0; G.n = n; G.rs = rs; G.kol = kol;
  l.forEach((s, i) => { let a, b; if (G.tall) { const y = i / kol | 0, m = Math.min(kol, n - y * kol), x = (i % kol) - (m - 1) / 2; a = x * br * (y % 2 ? -1 : 1); b = zak - ho + y * 2 * ho / Math.max(1, rs - 1) + (x ? .03 : -.04); } else { a = -.9 + i * 1.8 / (n - 1); b = (i % 2 ? -1 : 1) * (.33 + .05 * Math.sin(i * 2.4)); } P.set(s.pad || s.deel ? s : s.type, [a, b]); });
  return P;
}
for (const s of elk) { const q = K.rngFrom('plek' + s.id); s.n = q() * 9; s.hl = 0; }
const zij = s => s.deel ? [s.deel === 'vocal' ? .72 : 0, 0] : s.pad ? [-.42 + PADS.indexOf(s.pad) * .168, 0] : [s.type === 'melodie' ? -.72 : .72, 0];
const zicht = s => s.deel ? s.deel === 'vocal' || !!deck[s.deel] : s.g === beeldG() || s.g === EIGEN, mini = () => false;
function resize() {
  W = innerWidth; H = innerHeight; const c = getComputedStyle($('safe')); S.t = parseFloat(c.paddingTop) || 0; S.r = parseFloat(c.paddingRight) || 0; S.b = Math.max(parseFloat(c.paddingBottom) || 0, $('sampler').offsetHeight + 4); S.l = parseFloat(c.paddingLeft) || 0;
  dpr = Math.min(Math.max(1, devicePixelRatio || 1), STAND[stand].s, Math.sqrt(1.9e6 / (W * H))); if (lens) lens.stand(STAND[stand].n, STAND[stand].g); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); scene.width = cv.width; scene.height = cv.height;
  map.width = 192; map.height = Math.max(32, Math.round(192 * H / W));
  const tall = W < H * .95, top = S.t + 10, bot = H - S.b - 10, old = G.cells || {}; G.tall = tall; G.cells = {};
  const dr = clamp(Math.min(W, H) * .055, 21, 30), cell = (k, x, y, rx, ry) => { G.cells[k] = { hx: x, hy: y, x, y, rx, ry, k: old[k] ? old[k].k : .9 }; };
  G.tempo = { x: S.l + dr + 22, y: top + dr + 4, r: dr }; G.raw = { x: W - S.r - dr - 24, y: top + dr + 8, r: dr };
  G.strip = { x0: G.tempo.x + dr + 18, x1: G.raw.x - dr - 18, y: top + dr + 4 };
  const y0 = top + dr * 2 + 16, usable = bot - y0;
  if (tall) {
    const rowH = usable * .235, my = y0 + 14, vh = rowH * 2 - 66;      // één stijl in beeld; daarboven vier stipjes om te wisselen, eronder je eigen samples
    G.stijl = GENRES.map((k, i) => ({ g: k, x: W * .5 + (i - (GENRES.length - 1) / 2) * Math.min(56, W * .104), y: my + [1, -2, 2, -1][i % 4], r: Math.min(13, W * .031) })); GENRES.forEach(k => cell(k, W * .5, my + 26 + vh * .43, W * .46, vh * .43)); cell(EIGEN, W * .5, my + 30 + vh * .97, W * .42, 22);
    const pR = Math.min(W * .225, usable * .13), cy = y0 + rowH * 2 + pR + 22; G.ring = { x: pR + 26, y: cy, r: pR };
    const sx = G.ring.x + pR + 46, sw = (W - 24 - sx) / 3; G.slid = [0, 1, 2, 3].map(i => ({ x: sx + sw * i, y0: cy - pR * .9 + [6, -5, 3, -2][i], y1: cy + pR * .72 + [0, 7, -4, 5][i] }));
    const yb = bot - Math.min(40, W * .1), sy = (cy + pR + yb - 44) / 2 + 6; G.again = { x: W * .14, y: sy + 3, r: 19 }; G.auto = { x: W * .82, y: sy - 1, r: 21 }; G.dreun = { x: W * .5, y: sy - 3, r: Math.min(25, W * .062) }; 
    const pr = Math.min(28, W * .066), xs = [.09, .245, .755, .91]; G.pads = ['bouw', 'hak', 'gat', 'mond'].map((k, i) => ({ k, x: W * xs[i], y: yb - 4 + [4, -5, -3, 5][i], r: pr })); G.begin = { x: W * .405, y: yb - 1, r: Math.min(34, W * .079) }; G.stop = { x: W * .597, y: yb - 8, r: Math.min(35, W * .083) };
  } else {
    const rowH = usable * .53, vh = rowH - 34; G.stijl = GENRES.map((k, i) => ({ g: k, x: W * .5 + (i - (GENRES.length - 1) / 2) * Math.min(62, W * .056), y: y0 + 10 + [1, -3, 2, -1][i % 4], r: 14 })); GENRES.forEach(k => cell(k, W * .5, y0 + 30 + vh * .4, Math.min(W * .47, 760), vh * .4)); cell(EIGEN, W * .5, y0 + 30 + vh * .97, Math.min(W * .3, 380), 24);
    const py = y0 + rowH + usable * .235, pR = Math.min(usable * .168, W * .12); G.ring = { x: W * (W < 1200 ? .452 : .43), y: py, r: pR };
    const sx = G.ring.x + pR + 56, gap = Math.min(56, W * .045); G.slid = [0, 1, 2, 3].map(i => ({ x: sx + gap * i, y0: py - pR * .9 + [10, -6, 4, -9][i], y1: py + pR * .85 + [-4, 8, -7, 5][i] }));
    const pr = Math.min(34, usable * .07), px = W < 1200 ? pr * 2.4 + 8 : W * .12; G.pads = ['bouw', 'hak', 'gat', 'mond'].map((k, i) => ({ k, x: px + (i % 2 ? 1 : -1) * pr * 1.4 + [0, 6, 9, -3][i], y: py + (i > 1 ? 1 : -1) * pr * 1.32 + [4, -6, 2, 9][i], r: pr }));
    G.dreun = { x: W * .838, y: py + usable * .145, r: Math.min(29, usable * .05) }; G.begin = { x: W * .785, y: py - usable * .045 + 6, r: Math.min(46, usable * .1, W * .045) }; G.stop = { x: W * .89, y: py - usable * .045 - 6, r: Math.min(52, usable * .112, W * .05) }; G.again = { x: G.stop.x + G.stop.r * 1.35, y: G.stop.y + G.stop.r * 1.12, r: Math.max(20, G.stop.r * .46) }; G.auto = { x: G.begin.x - G.begin.r * 1.15, y: G.begin.y + G.begin.r * 1.75, r: Math.max(22, G.stop.r * .5) };
  }
  place(0, 1);
}
function place(pt, e) {
  for (const k in G.cells) { const c = G.cells[k]; c.k = 1; c.x = c.hx; c.y = c.hy; }
  const doel = plekken(), zuig = ex.gat, bw = ex.bouw * buildU(now());
  for (const s of elk) {
    const d = doel.get(s.pad || s.deel ? s : s.type), c = G.cells[d ? beeldG() : EIGEN], lv = vis.layer(s), [da, db] = d || zij(s), wx = c.x + da * c.rx, wy = c.y + db * c.ry; if (e >= 1 || s.px === undefined) { s.px = wx; s.py = wy; } else { s.px += (wx - s.px) * e; s.py += (wy - s.py) * e; } const a = (s.px - c.x) / c.rx, b = (s.py - c.y) / c.ry; let x = c.x + a * c.rx + Math.sin(pt * .4 + s.n) * 2.5, y = c.y + b * c.ry - s.pitch / 12 * c.ry * .12 + Math.cos(pt * .33 + s.n * 2) * 3;
    if (zuig > .01 && s.g !== EIGEN && DRUMS[s.type]) { const dx = x - c.x, dy = y - c.y, h = zuig * (5 + .8 * Math.sin(pt * 2 + s.n)), f = 1 - zuig * .82; x = c.x + (dx * Math.cos(h) - dy * Math.sin(h)) * f; y = c.y + (dx * Math.sin(h) + dy * Math.cos(h)) * f; }      // het gat zuigt de drums naar binnen
    if (bw > .01 && s.g !== EIGEN) { y -= bw * c.ry * .5 * (.5 + .5 * Math.sin(s.n * 5)); x += Math.sin(pt * 37 + s.n * 9) * bw * 7; }
    if (gekS && gekS.s !== s && ex.vorm > .01 && s.g !== EIGEN) { const dx = x - gekS.s.x, dy = y - gekS.s.y, d = Math.hypot(dx, dy) || 1, f = ex.vorm * 60 * Math.exp(-d / 260); x += dx / d * f; y += dy / d * f; }
    s.x = x; s.y = y; lv.x = x; lv.y = y; lv.spawn = 1;
  }
}
const shapeR = s => { if (s.pad && !s.clip) return 4; if (extra(s)) return G.tall ? 12 : 14; const c = G.cells[beeldG()], m = G.tall ? Math.min(c.rx * .72 / G.kol, c.ry * (G.kol > 3 ? 1 : .74) / G.rs) : Math.min(c.rx * .9 / G.n, c.ry * .39); return m * (.48 + s.size * .85); };
const PA = p => -Math.PI / 2 + p / 12 * 2.45;                       // toon → hoek
const unview = (x, y) => [(x - view.x) / view.z + view.x, (y - view.y) / view.z + view.y];   // schermpunt → punt in het ingezoomde beeld

/* ================= 6. beeld ================= */
const zacht = matchMedia('(prefers-reduced-motion: reduce)').matches, oog = { x: 0, w: 0 }, fx = { k: 0, tot: 0, duur: 1, x: 0, y: 0, laatst: 0, tel: -1 }, vliegers = [];
let sleep = null;                    // een stuk sample dat vanuit de sampler wordt gesleept
let fl = 0, last = 0, dim = 0, shake = 0, NOW = 0, hover = null, chopV = 0, gatV = 0;
const links = new Map(), foc = { v: 0, set: new Set() };
function withDir(k, fn) { const o = T.dir; T.dir = k; try { fn(); } finally { T.dir = o; } }
// vrije vormen: elke ronding krijgt een eigen, langzaam bewegende afwijking
const wob = (a, s) => 1 + .07 * Math.sin(2 * a + s * 1.7 + NOW * .5) + .05 * Math.sin(3 * a - s * 2.3 - NOW * .37) + .025 * Math.sin(5 * a + s * 3.1 + NOW * .6);
function blob(x, y, r, s, sx = 1, sy = 1) {
  const N = r < 9 ? 10 : r < 40 ? 18 : 34, P = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, q = r * wob(a, s); P.push([x + Math.cos(a) * q * sx, y + Math.sin(a) * q * sy]); }
  g.beginPath(); for (let i = 0; i <= N; i++) { const a = P[i % N], b = P[(i + 1) % N], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; i ? g.quadraticCurveTo(a[0], a[1], mx, my) : g.moveTo(mx, my); } g.closePath();
}
const ex = { bouw: 0, hak: 0, gat: 0, mond: 0, dreun: 0, vorm: 0, rauw: 0 }, spatten = []; let gekte = 0; const na = document.createElement('canvas');      // hoe hard elk gek effect nu staat, en het nabeeld
function fillBlob(x, y, r, s, col) { if (r > 0) bol(x, y, r, col); }
function bead(x, y, r, c, s) { if (r <= 0) return; g.save(); g.translate(x, y); g.rotate(s || 0); bol(0, 0, r * 1.08, c); g.restore(); }
function warc(x, y, r, a0, a1, lw, col, s) { const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) * (r > 50 ? 6 : 4))), P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, q = r * wob(a, s); P.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } lint(P, Math.max(2, lw * 1.25), col); }
const onArc = (b, r, a, s) => [b.x + Math.cos(a) * r * wob(a, s), b.y + Math.sin(a) * r * wob(a, s)];
function glow(x, y, r, c, a) { if (a < .02) return; g.save(); g.globalAlpha *= Math.min(.4, a * .42); blob(x, y, r * .82, x * .01); g.fillStyle = rgba(c); g.fill(); g.restore(); }      // geen gloed maar een vlak eromheen
// een draad tussen knop en wat die beïnvloedt; er stroomt licht van de knop naar het doel
function cord(a, b, n, amp) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; return u => { const e = Math.sin(u * Math.PI), o = e * (Math.sin(n) * d * .13 + amp * Math.sin(u * d / 34 + n * 3 + NOW * 1.3)); return [a.x + dx * u + nx * o, a.y + dy * u + ny * o]; }; }
function tether(a, b, c, v, n, live) {
  const f = cord(a, b, n, 5), P = []; for (let i = 0; i <= 22; i++) P.push(f(i / 22)); lint(P, 2.5 + 3 * v, rgba(c, Math.min(1, .25 + .6 * v)));
  if (live) for (let i = 0; i < 5; i++) { const u = (NOW * .9 + i / 5) % 1, [x, y] = f(u); bol(x, y, (4 + 4 * Math.sin(u * Math.PI)) * v, rgba(mixc(c, W3, .6), v)); }
}
// waar werkt deze knop op in?
function influence(h) {
  if (!h) return null; const lit = shapes.filter(s => aanV(s) && zicht(s)), R = G.ring;
  if (['toon', 'stap', 'speel', 'teken', 'wissel'].includes(h.k)) return { id: h.k, a: R, to: [sel], set: [sel] };
  if (h.k === 'schuif') { const b = G.slid[h.i]; return { id: 's' + h.i, a: { x: b.x, y: headY(h.i) }, to: [sel], set: [sel] }; }
  if (h.k === 'shape') return { id: 'vorm', a: h.s, to: [], set: [h.s], soft: 1 };
  if (h.k === 'tempo' || h.k === 'raw') return { id: h.k, a: G[h.k], to: [], set: lit };
  if (h.k === 'pad') return { id: h.p, a: G.pads.find(p => p.k === h.p), to: [], set: h.p === 'gat' ? lit.filter(s => !DRUMS[s.type]) : lit };
  if (h.k === 'dreun') return { id: 'dreun', a: G.dreun, to: [], set: lit };
  return null;
}
function head() {                    // waar in de maat zijn we (0..16)
  if (!run) return null; const t = klok(); let h = null; for (const x of run.times) if (x[0] <= t) h = x; return h ? (h[1] % 16) + clamp((t - h[0]) / (15 / T.bpm), 0, 1) : 0;
}
const buildU = t => run && run.build ? clamp((t - run.build.t) / (960 / T.bpm), 0, 1) : 0;
const kleurNu = (f) => mixc(f(STYLE[mo.van]), f(STYLE[mo.naar]), glij(mo.u)), DIEP = [14, 5, 30];
function grond(pt) {                   // de achtergrond: een paar grote, rustige vlakken uit eigen werk; bij iets geks gaan ze open
  const A = VORM.grond[mo.van], B = VORM.grond[mo.naar], m = glij(mo.u), basis = mixc(mixc(A.k, B.k, m), DIEP, .74 - gekte * .3); g.fillStyle = rgba(basis); g.fillRect(-60, -60, W + 120, H + 120); const n = Math.max(A.v.length, B.v.length);
  for (const [k, a] of [[mo.van, 1 - m], [mo.naar, m]]) { const im = GROND[k]; if (!im.src) im.src = `deel/grond-${k}.webp`; if (a < .02 || !im.complete || !im.naturalWidth) continue; const f = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (1.14 + gekte * .2), w = im.naturalWidth * f, h = im.naturalHeight * f; g.globalAlpha = a * (.34 + gekte * .3); g.drawImage(im, (W - w) / 2 + Math.sin(pt * .05) * W * .03 - oog.x * 8, (H - h) / 2 + Math.cos(pt * .043) * H * .03, w, h); } g.globalAlpha = 1;
  for (let i = 0; i < n; i++) { const a = A.v[i], b = B.v[i], P = m >= .999 ? b && b.p : schuifP(a ? a.p : slink(b.p), b ? b.p : slink(a.p), m); if (!P) continue; const k = mixc((a || b).k, (b || a).k, m), dx = Math.sin(pt * .07 + i * 2) * .025 + oog.x * .008 * (i % 3 - 1), dy = Math.cos(pt * .06 + i) * .025, z = 1.12 + gekte * .25 * Math.sin(pt * 3 + i);
    g.beginPath(); lus(P.map(([x, y]) => [((x - .5) * z + .5 + dx) * W, ((y - .5) * z + .5 + dy) * H])); g.fillStyle = rgba(mixc(k, basis, .78 - gekte * .5), .62); g.fill(); }
}
/* ---- de gekke effecten: alleen zolang je iets vasthoudt (of heel even na een tik). De rest van de tijd is het stil ---- */
function gekMeten(pt, t, ez) {
  const zet1 = (k, w, op = .2, af = .1) => { ex[k] += (w - ex[k]) * ez(w > ex[k] ? op : af); if (ex[k] < .004) ex[k] = 0; };
  zet1('bouw', pads.bouw ? 1 : 0); zet1('hak', pads.hak ? 1 : 0, .4, .25); zet1('gat', pads.gat ? 1 : 0, .12, .16); zet1('mond', pads.mond ? 1 : 0, .3, .12); zet1('dreun', run && run.dreun ? 1 : 0, .1, .1); zet1('vorm', gekS ? 1 : 0, .22, .14); zet1('rauw', Math.max(0, T.raw - .75) * 4 * (run && !run.pauze ? 1 : 0), .1, .1);
  gekte = Math.max(ex.bouw * (.35 + .65 * buildU(t)), ex.hak * .7, ex.gat * .8, ex.mond * .75, ex.dreun * .45, ex.vorm, ex.rauw * .4) * (zacht ? .35 : 1); if (gekte < .004) gekte = 0;
}
function nabeeld() {                   // het vorige beeld komt terug: als tunnel, als draaikolk of als waaier
  const f = Math.max(ex.bouw * (.3 + .6 * buildU(now())), ex.gat, ex.vorm * .92, ex.mond * .5, ex.rauw * .55) * (zacht ? .3 : 1); if (f < .03 || !na.width) return; const c = G.cells[beeldG()], p = ex.vorm > .3 && gekS ? gekS.s : c, z = ex.gat > .3 ? .93 : 1.045 + ex.bouw * .03, d = ex.gat > .3 ? .13 : ex.vorm > .3 ? .035 * (gekS && gekS.v > .5 ? 1 : -1) : .006;
  g.save(); g.globalAlpha = .86 * f; g.translate(p.x, p.y); g.rotate(d); g.scale(z, z); g.translate(-p.x, -p.y); g.drawImage(na, 0, 0, W, H); g.restore();
}
function bewaar() { if (Math.max(ex.bouw, ex.gat, ex.vorm, ex.hak, ex.mond, ex.rauw) < .02) return; const w = Math.round(W * .75), h = Math.round(H * .75); if (na.width !== w || na.height !== h) { na.width = w; na.height = h; } const x = na.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(vel.canvas, 0, 0, w, h); x.globalCompositeOperation = 'source-over'; }
function waaier(pt) {                  // hakken: het veld wordt in spiegels gelegd, steeds meer naarmate je langer vasthoudt
  if (ex.hak < .05 || !na.width) return; const c = G.cells[beeldG()], n = run && run.hak ? Math.min(3, 1 + ((run.step - run.hak.abs) / 8 | 0)) : 1, k = n * 2, x0 = c.x - c.rx, b = c.rx * 2 / k, y0 = c.y - c.ry * 1.25, h = c.ry * 2.5, f = na.width / W, tik1 = Math.floor(pt * T.bpm / 30); g.save(); g.globalAlpha = ex.hak * (zacht ? .5 : .96);
  for (let i = 0; i < k; i++) { const bron = x0 + b * ((tik1 * 3 + 1) % k), op = (i + tik1) % 2 ? -1 : 1; g.save(); g.beginPath(); g.rect(x0 + b * i, y0, b + .7, h); g.clip(); g.translate(x0 + b * (i + .5), c.y); g.scale(op, i % 3 === 1 ? -1 : 1); g.drawImage(na, bron * f, y0 * f, b * f, h * f, -b / 2, -h / 2, b, h); g.restore(); } g.restore();
}
function achterDrop(pt, t) {           // wat er achter de vormen opengaat
  const c = G.cells[beeldG()], P = VORM.palet[beeldG()], m = Math.hypot(c.rx, c.ry);
  if (ex.dreun > .02) for (let i = 4; i >= 0; i--) { const u = (i + (pt * T.bpm / 240) % 1) / 5; g.globalAlpha = ex.dreun * .5 * (1 - u); blob(c.x, c.y, m * (.15 + u * 1.05) * (1 + thump * .12), i); g.lineWidth = (10 + thump * 34) * (1 - u) + 2; g.strokeStyle = rgba(P[i % P.length]); g.stroke(); } g.globalAlpha = 1;
  if (ex.bouw > .02) { const u = buildU(t), n = 18; g.save(); g.translate(c.x, c.y); g.rotate(pt * (.2 + u * 1.6)); for (let i = 0; i < n; i++) { const a = i / n * TAU, w = TAU / n * (.18 + .3 * u); g.globalAlpha = ex.bouw * (.16 + .6 * u); g.fillStyle = rgba(P[i % P.length]); g.beginPath(); g.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); g.lineTo(Math.cos(a - w) * m * 1.5, Math.sin(a - w) * m * 1.5); g.lineTo(Math.cos(a + w) * m * 1.5, Math.sin(a + w) * m * 1.5); g.closePath(); g.fill(); } g.restore(); }
  if (ex.gat > .02) { const r = c.ry * (.95 + .08 * Math.sin(pt * 3)) * ex.gat; for (let i = 5; i >= 0; i--) { blob(c.x, c.y, r * (.3 + i * .22), pt * .6 + i); g.fillStyle = i ? rgba(P[(i + Math.floor(pt * 2)) % P.length], .85) : '#05010c'; g.fill(); } }
  if (ex.mond > .02) { const praat = mouthT.some(q => now() >= q && now() < q + .12) ? 1 : 0, b = G.pads[3]; b.g = Math.max(praat, (b.g || 0) * .85); g.save(); g.globalAlpha = Math.min(1, ex.mond * 1.2); zet('lippen', c.x, c.y, c.ry * 1.15 * ex.mond, { sx: Math.min(1.7, c.rx / c.ry * .75), sy: .8 + b.g * .75 + .06 * Math.sin(pt * 9), rot: Math.sin(pt * 2.2) * .05, vlak: 14 + b.g * 16, k2: P[1] }); g.restore(); }
  if (ex.vorm > .02 && gekS) { const s = gekS.s, n = 10 + Math.round(gekS.v * 10); g.save(); g.translate(s.x, s.y); g.rotate(-pt * (.5 + gekS.v * 2)); for (let i = 0; i < n; i += 2) { const a = i / n * TAU, w = TAU / n / 2; g.globalAlpha = ex.vorm * .8; g.fillStyle = rgba(i % 4 ? kleurVan(s) : P[(i / 2) % P.length]); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * W * 1.3, Math.sin(a - w) * W * 1.3); g.lineTo(Math.cos(a + w) * W * 1.3, Math.sin(a + w) * W * 1.3); g.closePath(); g.fill(); } g.restore(); }
}
function spat(x, y) { const P = VORM.palet[beeldG()], q = shapes.filter(s => s.g === beeldG()); for (let i = 0; i < 11; i++) { const a = Math.random() * TAU, v = 160 + Math.random() * 420, w = q[Math.random() * q.length | 0], z = werk[sleutel(w)].v; spatten.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: NOW, d: .7 + Math.random() * .6, r: 9 + Math.random() * 22, q: z, k: P[i % P.length], w: (Math.random() - .5) * 9 }); } if (spatten.length > 60) spatten.splice(0, spatten.length - 60); }
function drawSpat(pt) { for (let i = spatten.length - 1; i >= 0; i--) { const q = spatten[i], e = pt - q.t; if (e > q.d) { spatten.splice(i, 1); continue; } g.save(); g.translate(q.x + q.vx * e, q.y + q.vy * e + 420 * e * e); g.rotate(q.w * e); teken(q.q, q.r * (1 - e / q.d), { k: q.k, effen: 1, gek: .4 }); g.restore(); } }
function frame() {
  requestAnimationFrame(frame); tick();
  const pt = performance.now() / 1000, q0 = STAND[stand], gat = pt - maatje.toen; if (gat < 1 / q0.fps - .004) return; maatje.toen = pt;      // een 120Hz-scherm hoeft niet alles dubbel te doen
  if (gat < .25) { maatje.f.push(gat); if (maatje.f.length >= 60) { const m = maatje.f.sort((x, y) => x - y)[36]; maatje.f = []; if (stand < (tikscherm ? 3 : 2) && m > 1.35 / Math.min(60, q0.fps)) { stand++; resize(); } } }   // hapert het, dan een stand lichter
  if (lens && q0.om > 1 && ++maatje.beurt % q0.om) { lensBeeld(pt, maatje.bu, true); return; }      // tussenbeeld: alleen schudden, golven en korrel; het tekenwerk blijft staan
  const raw = pt - (last || pt), dt = Math.min(.05, raw); last = pt; NOW = pt;
  const t = now(), k60 = dt * 60, ez = v => 1 - Math.pow(1 - v, k60);
  for (const s of elk) { const lv = vis.layer(s);
    while (lv.pq.length && lv.pq[0][0] <= t) { const v = lv.pq.shift()[1]; if (s.on) { lv.pulse = Math.max(lv.pulse, v); lv.hitAt = pt; lv.hits = (lv.hits || 0) + 1; if (KICKS[s.type]) { shake = Math.max(shake, .35 + s.size * .65); vis.sec(genres[s.g].cell).bump = 1; } } }
    lv.pulse *= Math.pow(s.type === 'akkoord' || s.type === 'bas' ? .93 : .82, k60); lv.tt += dt * (s.on && state === 'speelt' ? .25 + lv.pulse * 2.6 : .12); lv.stx *= Math.pow(.8, k60); lv.sty *= Math.pow(.8, k60); }
  shake *= Math.pow(.84, k60); fl = 0; for (let i = flashes.length - 1; i >= 0; i--) { const e = t - flashes[i][0]; if (e > 1.2) flashes.splice(i, 1); else if (e >= 0) fl = Math.max(fl, flashes[i][1] * Math.pow(1 - e / 1.2, 2)); }
  dim += ((state === 'klaar' ? 1 : 0) - dim) * ez(.12); chopV += ((run && run.hak ? 1 : 0) - chopV) * ez(.35); gatV += ((pads.gat && run ? 1 : 0) - gatV) * ez(.16);
  if (run && run.mix) { const b = head(), m = run.mix, a = run.times.filter(x => x[0] <= klok()).pop(); if (a) mo.u = clamp((a[1] + (b === null ? 0 : b % 1) - m.abs) / MIXLEN, 0, 1); } else if (mo.u < 1) mo.u = Math.min(1, mo.u + dt / (mo.u > .9 ? .3 : 1.3)); if (mo.u >= 1 && mo.van !== mo.naar) mo.van = mo.naar;
  gekMeten(pt, t, ez); dreunBeat(t, k60, ez); place(pt, ez(.08)); coachStep(pt, dt);
  // wat wordt er nu aangeraakt, en waar werkt dat op?
  const held = [...ptr.values()].filter(d => d.k !== 'carry'), act = held.length ? held.map(d => [influence(d), 1]) : hover && !ptr.size && state !== 'klaar' ? [[influence(hover), .6]] : [];
  if (coach && coach.show && coach.p && coach.p.link && coach.u > .3 && coach.u < .8 && !held.length) act.push([influence(coach.p.link), .8]);   // ook het voordoen laat de draad oplichten
  for (const k in pads) if (pads[k] && !held.some(d => d.p === k)) act.push([influence({ k: 'pad', p: k }), 1]);
  let want = 0; const seen = new Set(), marked = new Set(), next = new Set();
  for (const [f, v] of act) if (f) {
    if (!f.soft || held.length) { want = Math.max(want, f.soft ? .5 : v); f.set.forEach(s => next.add(s)); if (f.set.length === 1) marked.add(f.set[0]); }
    f.to.forEach((b, i) => { const id = f.id + ':' + (b.id || b.g || i), q = links.get(id); seen.add(id); links.set(id, { v: q ? q.v : 0, a: f.a, b, want: v, n: i * 1.9 + f.id.length }); });
  }
  if (want) foc.set = next; foc.v += (want - foc.v) * ez(.14);
  for (const [id, q] of links) { q.v += ((seen.has(id) ? q.want : 0) - q.v) * ez(.16); if (q.v < .02 && !seen.has(id)) links.delete(id); }
  for (const s of elk) s.hl += ((marked.has(s) ? 1 : 0) - s.hl) * ez(.18);
  // camera: duikt naar het leidende genre, veert op de kick, kruipt dichterbij tijdens een opbouw
  const hd = head(), L = STYLE[key], bu = buildU(t), lead = G.cells[key], cz = 1 + shake * (.006 + gekte * .03) + bu * .09 + fl * .03 + gekte * .012;
  view.z += (cz - view.z) * ez(.4); view.x += (lead.x - view.x) * ez(.05); view.y += (lead.y - view.y) * ez(.05);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; oog.x += (oog.w - oog.x) * ez(.06); grond(pt); nabeeld(); director(pt, t);
  g.setTransform(dpr * view.z, 0, 0, dpr * view.z, view.x * (1 - view.z) * dpr, view.y * (1 - view.z) * dpr);
  achterDrop(pt, t); drawCords(hd, pt); drawVeld(hd, pt, t); bewaar(); waaier(pt); drawStijl(pt); const sc = kleurVan(sel); tether(G.ring, sel, sc, .16, 2, false);
  for (const [id, q] of links) if (q.v > .02) tether(q.a, q.b, /^(s\d|toon|stap|speel|teken|wissel)/.test(id) ? sc : id.startsWith('raw') ? C.hot : id.startsWith('tempo') ? C.lemon : mixc(L.glow, W3, .3), q.v, q.n, true);
  vliegen(pt); drawSpat(pt); drawCrowd(pt); drawStrip(t, pt); drawSliders(sc); drawRing(hd, pt); drawDials(pt); drawDreun(pt); drawPads(pt, t);
  if (dim > .01) { g.fillStyle = `rgba(5,1,12,${dim * .8})`; g.fillRect(-50, -50, W + 100, H + 100); if (state === 'klaar') drawStrip(t, pt, true); }
  drawStop(pt, t);
  for (const d of ptr.values()) if (d.k === 'carry') { const to = d.to && (d.to.k === 'shape' ? d.to.s : d.to.k === 'ring' ? G.ring : d.to.k === 'stijl' && d.s ? G.stijl.find(q => q.g === d.to.g) : null); if (to && to !== d.s) tether(d, to, d.s ? kleurVan(d.s) : C.mint, 1, 1, true); drawShape(d.s, d.x, d.y, 30); }
  if (fl > .01) { g.fillStyle = rgba(L.glow, fl * (.1 + gekte * .3)); g.fillRect(-50, -50, W + 100, H + 100); }
  for (const s of shapes) if (s.lus && s.on) { const c = byId(beeldG(), 'kick'); tether(s, { x: c.x, y: c.y }, kleurVan(s), .4 + .3 * thump, 1 + PADS.indexOf(s.pad), !!run && !run.pauze); }
  if (sleep) { const q = sleep.to, d = !q ? null : q.k === 'pad' ? G.pads[3] : q.k === 'shape' ? q.s : q.k === 'cell' ? byId(beeldG(), 'kick') : q.k === 'stap' ? (() => { const [x, y] = onArc(G.ring, G.ring.r, q.i / 16 * TAU - Math.PI / 2, 3); return { x, y }; })() : null; if (d) { tether(sleep, d, C.mint, 1, 1, true); if (q.k !== 'cell') warc(d.x, d.y, q.k === 'stap' ? 16 : q.k === 'shape' ? shapeR(q.s) * 1.6 + 5 : q.k === 'pad' ? d.r * 1.3 : 0, 0, TAU, 3, '#fff', 2); } }
  drawCoach(pt);
  maatje.bu = bu; if (lens) { paintMap(bu); lensBeeld(pt, bu, false); }
}
function lensBeeld(pt, bu, zelfde) {
  const L = STYLE[key], sh = (shake * (.25 + gekte * 5) + thump * 3 + bu * bu * 4) * (zacht ? .2 : 1) * clamp(W / 900, .6, 1), q = fx.k && pt < fx.tot; lens({ shk: [Math.sin(pt * 71) * sh, Math.cos(pt * 59 + 1) * sh], rol: Math.sin(pt * 47) * sh * .0011, gloed: .05 + gekte * .35, fk: q ? fx.k : 0, fa: 0, fp: [fx.x, fx.y], k1: L.glow.map(v => v / 255), k2: L.neb[1].map(v => v / 255),  res: [W, H], mid: [view.x, view.y], t: pt % 600, grain: .012 + Math.max(0, T.raw - .55) * .3 + bu * .25, disp: .5 + Math.max(0, T.raw - .55) * 4 + gekte * 5, chop: chopV, chroma: gekte * shake * 3 + bu * 1.5 + fl * gekte * 4 + chopV * 2.2, zoom: bu * .06 + fl * gekte * .12, far: clamp(Math.min(W, H) / 36, 11, 24) }, zelfde);
}
/* ---- onverwacht: op de tel, maar je weet niet wanneer en niet wat. Alleen in het donker eromheen, zodat je blijft zien wat je doet; nooit sneller dan ongeveer twee keer per seconde ---- */
function flits(v = 1) { if (NOW - fx.laatst < .6) return; fx.laatst = NOW; fx.k = (fx.k + (Math.random() * 3 | 0)) % 4 + 1; fx.duur = (.35 + Math.random() * .5) * (v > .8 ? 1.3 : 1); fx.tot = NOW + fx.duur; fx.x = (Math.random() - .5) * .7; fx.y = (Math.random() - .5) * .6; }
function vlieg() { const l = shapes.filter(s => s.on && zicht(s)); if (vliegers.length > 1 || !l.length) return; vliegers.push({ s: l[Math.random() * l.length | 0], t: NOW, a: Math.random() * TAU, d: .9 + Math.random() * .5 }); }
function director(pt, t) {
  if (!run || run.over || !run.times.length) { fx.tel = -1; return; } if (fl > .6) flits(fl); let st = -1; for (const x of run.times) if (x[0] <= t) st = x[1]; const tel = st >> 2; if (st < 0 || tel === fx.tel) return; fx.tel = tel;
  const gek = (.04 + T.raw * .08 + (run.dreun ? .12 : 0) + buildU(t) * .2) * (zacht ? .3 : 1), d = Math.random(); if (gekte > .4 && d < gek + .3) vlieg();
}
function vliegen(pt) {               // een klinkende vorm die vlak langs de camera scheert
  for (let i = vliegers.length - 1; i >= 0; i--) { const q = vliegers[i], u = (pt - q.t) / q.d; if (u >= 1) { vliegers.splice(i, 1); continue; } const e = u * u, m = Math.min(W, H); g.save(); g.translate(W / 2 + Math.cos(q.a) * W * (.08 + e * .7), H * .42 + Math.sin(q.a) * H * (.06 + e * .6)); g.rotate(u * 3); g.globalAlpha = Math.sin(u * Math.PI) * .55; drawShape({ ...q.s, room: 0, pitch: 0 }, 0, 0, m * (.02 + e * .3)); g.restore(); }
}
// de scherptekaart: wat telt is scherp, de rest raakt uit beeld
const sblur = s => clamp((aanV(s) ? Math.max(0, .5 - s.filt) * 1.7 : 0) + foc.v * (foc.set.has(s) || gekte > .1 ? 0 : .12), 0, 1);
const snoise = s => s.on ? Math.max(0, s.filt - .5) * .9 + Math.max(0, s.edge - .55) * .5 : 0;
function spot(x, y, r, b, n, w) { const k = map.width / W, X = ((x - view.x) * view.z + view.x) * k, Y = ((y - view.y) * view.z + view.y) * k, q = mg.createRadialGradient(X, Y, 0, X, Y, r * k), c = `${clamp(b, 0, 1) * 255 | 0},${clamp(n, 0, 1) * 255 | 0},${clamp(w, 0, 1) * 255 | 0}`; q.addColorStop(0, `rgba(${c},1)`); q.addColorStop(.68, `rgba(${c},1)`); q.addColorStop(1, `rgba(${c},0)`); mg.fillStyle = q; mg.beginPath(); mg.arc(X, Y, r * k, 0, TAU); mg.fill(); }
function paintMap(bu) {
  mg.fillStyle = `rgb(${bu * 90 | 0},0,${bu * 60 | 0})`; mg.fillRect(0, 0, map.width, map.height);
  for (const s of [...elk].sort((a, b) => a.hl - b.hl || a.on - b.on)) if (zicht(s)) { const b = sblur(s), n = snoise(s); if (b > .01 || n > .01) spot(s.x, s.y, shapeR(s) * 1.9, b, n, s.edge * vis.layer(s).pulse * .3); }
  const R = G.ring; spot(R.x, R.y, R.r * 1.5, 0, 0, 0); spot(R.x, R.y, R.r * .62, sel.filt < .5 ? (.5 - sel.filt) * 1.7 : 0, snoise(sel), sel.edge * .25);
  G.slid.forEach(b => spot(b.x, (b.y0 + b.y1) / 2, (b.y1 - b.y0) * .72, 0, 0, 0)); spot(G.slid[2].x, headY(2), 24, Math.max(0, .5 - sel.filt) * 1.5, Math.max(0, sel.filt - .5), 0);
  for (const b of [...G.pads, G.dreun, G.begin, G.stop, G.tempo, G.raw, G.again]) spot(b.x, b.y, b.r * 1.9, 0, 0, 0);
  spot(G.raw.x, G.raw.y, G.raw.r * 1.5, 0, T.raw * .7, T.raw * .4);
  if (coach && coach.show && coach.p) spot(coach.p.x, coach.p.y, 84, 0, 0, 0);
  if (dim > .3) { mg.fillStyle = `rgb(${dim * 120 | 0},0,0)`; mg.fillRect(0, 0, map.width, map.height); mg.fillStyle = '#000'; mg.fillRect(0, map.height * .27, map.width, map.height * .26); }
}
// een vorm laat aan zichzelf zien hoe hij klinkt: groot = hard, stekelig = scherp, wazig = dicht, dun = filter open, spoken = galm
const vormVan = s => { if (s.deel) return VORM.deel[DEELBEELD[s.deel]]; const q = g2 => werk[g2 + '-' + (s.pad || s.type)].v; return s.g === mo.naar && mo.u < 1 ? tussen(q(mo.van), q(mo.naar), moVan(s)) : q(s.g); };
// groot = hard, stekelig = scherp, wazig = dicht, alleen lijn = dun, omtrekken eromheen = galm. Uit = een stille omtrek
function drawShape(s, x, y, r, vast) {
  const lv = vis.layer(s), tw = s.g === mo.naar && mo.u < 1 ? vis.layer(byId(mo.van, s.type)) : null, P = Math.max(lv.pulse, tw ? tw.pulse : 0), aan = aanV(s) && (!run || volVan(s) > .01), q = vormVan(s), ty = s.type, gk = gekS && gekS.s === s && !vast ? ex.vorm : 0, dun = clamp((s.filt - .5) * 1.7, 0, .92), hap = ex.mond * (s.g === EIGEN ? 0 : 1);
  g.save(); g.translate(x + lv.stx * .45, y + lv.sty * .45); const d = Math.hypot(lv.stx, lv.sty); if (d > .5) { const u = Math.atan2(lv.sty, lv.stx), k = 1 + Math.min(1.9, d / (r * 1.8)); g.rotate(u); g.scale(k, 1 / Math.sqrt(k)); g.rotate(-u); }
  g.rotate(s.pitch / 12 * .3 + Math.sin(NOW * .4 + s.n) * .035 + (ty === 'tik' || ty === 'klap' ? ((lv.hits || 0) % 2 ? 1 : -1) * P * .16 : ty === 'perc' ? P * .3 : 0) + gk * Math.sin(NOW * 13) * .25); if (ty === 'melodie') g.translate(0, -P * r * .3);
  const e = P * (DRUMS[ty] || ty === 'sample' || ty === 'deel' ? .26 : .13) + ex.dreun * thump * .35; ty === 'kick' || ty === 'knal' ? g.scale(1 + e * 1.3, 1 + e * .5) : ty === 'bas' ? g.scale(1 - e * .4, 1 + e * 1.5) : s.deel === 'vocal' ? g.scale(1 - P * .06, 1 + P * .45) : g.scale(1 + e, 1 + e);
  if (hap > .02) g.scale(1, 1 + hap * .35 * Math.sin(NOW * 15 + s.n * 4)); if (gk) g.scale(1 + gk * (.9 + .25 * Math.sin(NOW * 11)), 1 + gk * (.9 + .25 * Math.cos(NOW * 9))); if (ex.bouw > .01 && s.g !== EIGEN && !vast) { const u = ex.bouw * buildU(now()); g.scale(1 - u * .3, 1 + u * .9); }
  const basis = { leeft: s.n, rand: s.edge, gek: gk + ex.rauw * .25 };
  if (!aan && !vast) { if (s.pad && !s.clip) bol(0, 0, r, 'rgba(255,255,255,.3)'); else teken(q, r, { ...basis, vul: s.pad ? .3 : .3, effen: !!s.pad || !!s.deel, lijn: coachOn('aan') ? 3 : 1.8, lijnk: rgba(mixc(q.k, W3, .25), .8) }); g.restore(); return; }
  if (s.room > .04) for (let j = 3; j; j--) { g.save(); g.scale(1 + j * .3 * s.room, 1 + j * .3 * s.room); g.globalAlpha = .7 * s.room / j + .1; teken(q, r, { ...basis, vul: 0, lijn: 2.2 }); g.restore(); }
  if (gk) for (let i = 0; i < 6; i++) { g.save(); g.rotate(i / 6 * TAU + NOW * 2); g.translate(r * 1.9 * gk, 0); g.globalAlpha = .9; teken(q, r * .45, { k: VORM.palet[beeldG()][i], effen: 1, gek: .5 }); g.restore(); }
  teken(q, r, { ...basis, vul: 1 - dun, lijn: dun > .05 ? 2.6 : 0, vlak: Math.max(0, s.edge - .3) * r * .4 + P * r * .16 + gk * r * .3 }); g.restore();
}
// de sliert: één lijn door alles wat klinkt. Het kraaltje loopt met de maat mee
function draad(P, u) { const n = P.length - 1, f = clamp(u, 0, 1) * n, i = Math.min(n - 1, f | 0), t = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); }
function drawCords(hd, pt) {
  const L = rij(), P = L.map(s => [s.x, s.y]), c = kleurNu(q => q.glow), a = P[0], z = P[P.length - 1]; if (G.tall) { P.unshift([-20, a[1] - 14]); P.push([W + 20, z[1] + 10]); } else { P.unshift([-20, a[1] - 30]); P.push([W + 20, z[1] - 26]); }
  const n = 90, Q = []; for (let i = 0; i <= n; i++) { const p = draad(P, i / n); p[1] += Math.sin(i * .55 - pt * 2) * (1.2 + thump * 5 + shake * 2.5); Q.push(p); } lint(Q, 6, rgba(c, .75));
  if (hd !== null) { const m = P.length - 1, p = draad(P, (.5 + hd / 16 * (m - 1)) / m); bol(p[0], p[1], 7 + shake * 5, '#ffffff'); }
}
function drawVeld(hd, pt, t) {
  for (const s of elk) { if (!zicht(s) || [...ptr.values()].some(d => d.k === 'carry' && d.s === s)) continue; if (s.pad && !s.clip && !sleep && s !== sel) { bol(s.x, s.y, 3, 'rgba(255,255,255,.28)'); continue; }
    const r = shapeR(s) * (1 + s.hl * .12); if (s.pad && !s.clip) { bol(s.x, s.y, sleep ? 9 : 6, 'rgba(255,255,255,.4)'); continue; } drawShape(s, s.x, s.y, r);
    if (s === sel && !(gekS && gekS.s === s)) { g.save(); g.translate(s.x, s.y); g.rotate(s.pitch / 12 * .3); g.scale(1.2, 1.2); teken(vormVan(s), r + 4, { vul: 0, lijn: 2, lijnk: '#fff', leeft: s.n, rand: .35 }); g.restore(); }
    if (dropsOn(s)) warc(s.x, s.y, r * 1.6 + 5, 0, TAU, 3, '#fff', s.n + 1); }
}
// vier kleine vormen bovenin: tik er een aan en de machine mixt er zelf naartoe
function drawStijl(pt) {
  for (const b of G.stijl) { const nu = b.g === beeldG(), wacht = pending === b.g, op = [...ptr.values()].some(d => d.k === 'carry' && d.to && d.to.k === 'stijl' && d.to.g === b.g), r = b.r * (nu ? 1.25 : op ? 1.4 : .86) * (wacht ? 1 + .12 * Math.sin(pt * 12) : 1), q = werk[b.g + '-kick'].v;
    if (nu || wacht) { const m = run && run.mix; warc(b.x, b.y, b.r * 1.95, -Math.PI / 2, -Math.PI / 2 + TAU * (nu ? (m ? mo.u : 1) : .25), 4, rgba(STYLE[b.g].glow), 2); }
    g.save(); g.globalAlpha = nu || wacht || op ? 1 : .8; g.translate(b.x, b.y); teken(q, r, { leeft: b.x, k: nu ? null : undefined }); g.restore(); }
}
function drops() { const o = new Set(); for (const d of ptr.values()) if (d.k === 'carry' && d.to && d.to.k === 'cell') o.add(d.to.g); return o; }
function dropsOn(s) { for (const d of ptr.values()) if (d.k === 'carry' && d.to && d.to.k === 'shape' && d.to.s === s && d.s !== s) return true; return false; }
// het spoor van de jam: elke maat een kraal in de kleur van het genre; het sterretje staat op één minuut
function drawStrip(t, pt, big) {
  const x0 = big ? W * .12 : G.strip.x0, x1 = big ? W * .88 : G.strip.x1, hh = big ? Math.min(70, H * .1) : 14, list = strip.filter(b => b[0] <= t || state === 'klaar'), Y = x => (big ? H * .4 : G.strip.y) + Math.sin(x / (big ? 70 : 46) + NOW * .7) * (big ? 12 : 5) + Math.sin(x / 19 - NOW) * 1.5;
  const t0 = list.length ? list[0][0] : 0, span = Math.max(60, list.length ? list[list.length - 1][0] - t0 + 240 / T.bpm : 0), px = s => lerp(x0, x1, s / span);
  { const P = []; for (let x = x0; x <= x1; x += 14) P.push([x, Y(x)]); lint(P, big ? 7 : 3.5, 'rgba(255,255,255,.45)'); }
  list.forEach((b, i) => {
    const a = px(b[0] - t0), z = px((list[i + 1] ? list[i + 1][0] : Math.min(b[0] + 240 / T.bpm, state === 'speelt' ? t : 1e9)) - t0), c = STYLE[b[1]].glow, r = Math.max(1, (z - a) / 2 + .6), m = (a + z) / 2;
    { const hy = Math.max(2, b[2] * hh) * (.82 + .3 * Math.abs(Math.sin(i * 2.1))); g.fillStyle = rgba(c); g.beginPath(); g.ellipse(m, Y(m), r, hy, 0, 0, TAU); g.fill(); } if (b[3]) fillBlob(m, Y(m), big ? 7 : 3.5, i, '#fff');
  });
  const m = Math.min(px(60), x1); zet('narcis', m, Y(m) - hh - (big ? 14 : 6), big ? 17 : 10, { rot: Math.sin(NOW) * .3 });      // één minuut
  if (big && take && band.duration) { const x = Math.min(px(band.currentTime), x1); const P = []; for (let i = 0; i <= 10; i++) { const y = Y(x) - hh - 8 + (hh * 2 + 16) * i / 10; P.push([x + Math.sin(i * .8 + NOW * 4) * 3, y]); } lint(P, 6, '#ffffff'); }
}
function swap(pt) { const R = G.ring;  // twee pijltjes rond het midden: tik voor iets anders
  for (const o of [0, Math.PI]) { const r = R.r * .27, e = o + pt * .25 + 2.3, [hx, hy] = onArc(R, r, e, 8), d = e + Math.PI / 2; warc(R.x, R.y, r, o + pt * .25, e, 2.5, 'rgba(255,255,255,.75)', 8); g.beginPath(); for (const [u, l] of [[0, .075], [2.1, .06], [-2.1, .06]]) g.lineTo(hx + Math.cos(d + u) * R.r * l, hy + Math.sin(d + u) * R.r * l); g.closePath(); g.fillStyle = '#fff'; g.fill(); }
}
function drawTune(hd, pt, s, col, lv) {   // de melodie als levende lijn: rondom = tijd, naar buiten = hoger
  const R = G.ring, A = i => i / 16 * TAU - Math.PI / 2, P = (i, v, o = 0) => onArc(R, R.r * (F0 + stepF(s) * v), A(i + o), 3), top = topOf(s), tone = v => v / top < .5 ? mixc(C.hot, C.orange, v / top * 2) : mixc(C.orange, C.lemon, v / top * 2 - 1); if (hd === null && pvI >= 0) hd = pvI;
  for (let j = 0; j <= 3; j++) warc(R.x, R.y, R.r * (F0 + .2 * j), 0, TAU, j ? 1 : 1.5, `rgba(255,255,255,${j ? .1 : .18})`, 3);
  for (let i = 0; i < 16; i++) fillBlob(...onArc(R, R.r * 1.14, A(i), 3), R.r * (i % 4 ? .018 : .034), i, 'rgba(255,255,255,.55)');
  if (hd !== null) { g.beginPath(); for (let j = 0; j <= 8; j++) g.lineTo(...onArc(R, R.r * (.4 + j * .09), A(hd) + Math.sin(j + pt * 5) * .03, 3)); g.lineCap = 'round'; g.lineWidth = R.r * .09; g.strokeStyle = 'rgba(220,240,255,.2)'; g.stroke(); }
  g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < 16; i++) { const a = levelAt(s, i), b = levelAt(s, (i + 1) % 16); if (a === null) continue; const p = P(i, a), q = b === null ? P(i, a, .55) : P(i + 1, b), m1 = P(i, a, .45), m2 = b === null ? m1 : P(i, b, .55); const BZ = []; for (let u = 0; u <= 1.001; u += .2) { const v = 1 - u; BZ.push([0, 1].map(z => v * v * v * p[z] + 3 * v * v * u * m1[z] + 3 * v * u * u * m2[z] + u * u * u * q[z])); } lint(BZ, R.r * .085, rgba(tone(a))); }
  for (let i = 0; i < 16; i++) { const v = levelAt(s, i), cur = hd !== null && Math.floor(hd) === i; if (v === null) { fillBlob(...P(i, 0), R.r * .022, i, 'rgba(255,255,255,.35)'); continue; } const p = P(i, v); if (cur) glow(...p, R.r * .34, col, .8); if (note(s.pat[i])) bead(...p, R.r * .088 * (cur ? 1.4 : 1), cur ? mixc(tone(v), W3, .5) : tone(v), i * 1.7); }
  // midden: tik voor een ander deuntje
  if (lv.pulse > .05) glow(R.x, R.y, R.r * .4, col, lv.pulse * .5); drawShape({ ...s, pitch: 0, room: 0 }, R.x, R.y, R.r * .13, 1);
  swap(pt);
}
const stukKleur = (s, i) => { const f = VORM.palet.eigen; return f[i % f.length]; };
function drawRing(hd, pt) {          // het hart van de bediening: ritme buitenom, toon binnenin, de vorm in het midden
  const R = G.ring, s = sel, col = kleurVan(s), lv = vis.layer(s), beat = 1 + lv.pulse * .03;
  { const q = R.r * 1.24 * beat; blob(R.x, R.y, q, 3); g.fillStyle = rgba(DIEP, .82); g.fill(); }
  warc(R.x, R.y, R.r * 1.2 * beat, 0, TAU, 5, rgba(col), 3);
  if (s.type === 'melodie') { drawTune(hd, pt, s, col, lv); return; }
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU - Math.PI / 2, on = s.pat[i] !== '.', cur = hd !== null && Math.floor(hd) === i, r = R.r * (on ? .105 : i % 4 ? .045 : .07) * (cur ? 1.4 : 1), [x, y] = onArc(R, R.r * beat, a, 3);
    if (cur) glow(x, y, R.r * .3, on ? col : W3, .7);
    const kc = s.type === 'sample' && on && s.sl > 1 ? stukKleur(s, parseInt(s.pat[i], 36)) : col;
    on ? bead(x, y, r * (s.pat[i] === 'o' ? .7 : 1), cur ? mixc(kc, W3, .6) : kc, i * 1.7) : fillBlob(x, y, r, i, i % 4 ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.75)');
  }
  const q = R.r * .7; warc(R.x, R.y, q, PA(-12), PA(12), 4, 'rgba(255,255,255,.18)', 5); if (s.pitch) warc(R.x, R.y, q, Math.min(PA(0), PA(s.pitch)), Math.max(PA(0), PA(s.pitch)), 6, rgba(col), 5);
  fillBlob(...onArc(R, q, PA(0), 5), 3.5, 1, '#fff'); bead(...onArc(R, q, PA(s.pitch), 5), Math.max(10, R.r * .11), W3, 8);
  if (lv.pulse > .05) glow(R.x, R.y, R.r * .6, col, lv.pulse * .5); drawShape({ ...s, pitch: 0, room: 0 }, R.x, R.y, R.r * .17 + R.r * .19 * s.size, 1);
}
const SL = ['size', 'edge', 'filt', 'room'], headY = i => lerp(G.slid[i].y1, G.slid[i].y0, sel[SL[i]]), stalk = (i, y) => G.slid[i].x + Math.sin(y / 29 + i * 1.9 + NOW * .6) * 5;
const KNOP = ['bol', 'stekel', 'net', 'frame'];      // volume = bol, karakter = stekelbloem, filter = net, ruimte = frame
function faceOf(i, v, x, y, r, c, a) {
  if (i === 0) { g.globalAlpha = a; bead(x, y, r * (.45 + v * 1.1), c, 2); g.globalAlpha = 1; return; }
  if (i === 3) for (let j = 2; j; j--) zet('frame', x, y, r * (1.1 + j * .5 * v), { a: a * v * .45 / j });
  zet(KNOP[i], x, y, r * (i === 1 ? .8 + v * .7 : 1.15), { a: i === 2 ? a * (1 - Math.abs(v - .5) * .7) : a, rot: i === 1 ? v * 3 + NOW * .1 : 0, vlak: i === 1 ? v * 4 : 0 });
}
function drawSliders(col) {
  const R = G.ring;
  G.slid.forEach((b, i) => {        // steeltjes die uit de ring groeien
    const v = sel[SL[i]], y = headY(i), [rx, ry] = onArc(R, R.r * 1.15, .62 - i * .12, 3), pad = (from, to) => { const P = []; for (let j = 0; j <= 10; j++) { const yy = lerp(from, to, j / 10); P.push([stalk(i, yy), yy]); } return P; };
    const x1 = stalk(i, b.y1), B0 = [rx, ry], B1 = [rx + 20, ry + 34 + i * 7], B2 = [b.x - 8, b.y1 + 34 + i * 4], B3 = [x1, b.y1], P = []; for (let u = 0; u <= 1.001; u += .1) { const v = 1 - u; P.push([0, 1].map(z => v * v * v * B0[z] + 3 * v * v * u * B1[z] + 3 * v * u * u * B2[z] + u * u * u * B3[z])); } lint(P, 3, rgba(col, .35));
    lint(pad(b.y1, b.y0), 6, 'rgba(255,255,255,.22)'); lint(pad(i === 2 ? (b.y0 + b.y1) / 2 : b.y1, y), 10, rgba(col));
    faceOf(i, 1, stalk(i, b.y0), b.y0 - 17, 7, col, .7); faceOf(i, 0, stalk(i, b.y1), b.y1 + 16, 7, col, .7);
    faceOf(i, v, stalk(i, y), y, 15, mixc(col, W3, .45), 1);
  });
}
function dial(b, v, col, n) { for (let i = 0; i < n; i++) { const u = i / (n - 1), aan = u <= v + .001, a = Math.PI * (.75 + 1.5 * u), laatst = aan && (i + 1) / (n - 1) > v + .001; bol(...onArc(b, b.r * 1.12, a, 1), laatst ? 6 : aan ? 4 : 2.6, laatst ? '#ffffff' : aan ? rgba(col) : 'rgba(255,255,255,.55)'); } }
function drawDials(pt) {
  const a = G.tempo, b = G.raw, i = bpmPlek(), ph = run ? ((klok() - run.t0) * T.bpm / 60) : pt * T.bpm / 60, q = Math.sin(ph * Math.PI) * .6;
  zet('klok', a.x, a.y, a.r * .8, { rot: q * .25 }); { const l = a.r * 1.05, P = []; for (let j = 0; j <= 6; j++) { const u = j / 6; P.push([a.x + Math.sin(q * (1 + u * .25)) * l * u, a.y + a.r * .3 - Math.cos(q) * l * u]); } lint(P, 5, rgba(C.hot)); bol(...P[6], 5, '#ffffff'); }      // slinger = tempo
  zet('stekel', b.x, b.y, b.r * (.5 + T.raw * .34), { rot: T.raw * 4 + pt * .06, vlak: T.raw * 7 }); dial(a, i / (BPMS.length - 1), C.lemon, BPMS.length); dial(b, T.raw, C.hot, 11);      // rauw = de stekelbloem gaat open
}
const PADBEELD = { bouw: 'vulkaan', hak: 'boek', gat: 'frame', mond: 'lippen' };      // opbouwen barst uit, hakken bladert in plakken, gat is het gat, mond is de mond
function drawPads(pt, t) {
  G.pads.forEach(b => {
    const on = pads[b.k] > 0, r = b.r * (on ? 1.12 : 1), x = b.x, y = b.y, L = STYLE[key], n = PADBEELD[b.k], w = deel[n]; if (!w) return; if (on) glow(x, y, r * 2.2, L.glow, .6);
    if (b.k === 'mond') { const p = mouthT.some(m => now() >= m && now() < m + .09) ? 1 : 0; b.p = Math.max(p, (b.p || 0) * .86); zet(n, x, y, r * .92, { sy: 1 + b.p * .6, sx: 1 - b.p * .06, vlak: on ? 6 : knopStem ? 2.5 : 0, a: knopStem ? 1 : .35 }); }      // zonder vocal is de mond bleek
    else if (b.k === 'bouw') { const u = buildU(t); zet(n, x + (on ? Math.sin(pt * 40) * u * 3 : 0), y, r * (.95 + u * .4), { sy: 1 + u * .3, vlak: on ? 5 + u * 9 : 2.5 }); }
    else if (b.k === 'hak' && on) { const tik = pt * T.bpm / 15 | 0; for (let i = 3; i >= 0; i--) zet(n, x + (i - 1.5) * r * .5, y + Math.sin(i * 4 + tik * 2.3) * r * .4, r * .85, { vlak: 4 }); }
    else zet(n, x, y, r * (G.tall && b.k === 'hak' ? .8 : .95), { rot: b.k === 'gat' ? Math.sin(pt * .5) * .08 : 0, vlak: on ? 6 : 2.5 });
    if (b.k === 'gat') for (let j = 0; j < 4; j++) { const u = (pt * (on ? 1.4 : .25) + j / 4) % 1, a = j * 1.6 + u * 4, q = r * (1 - u) * 1.1; bol(x + Math.cos(a) * q, y + Math.sin(a) * q, r * .15 * (1 - u * .8), rgba(STYLE[key].col[['kick', 'klap', 'tik', 'perc'][j]])); }
  });
}
function zetWerk(k, x, y, r, rot, vlak) { g.save(); g.translate(x, y); g.rotate(rot); teken(werk[k].v, r, { vlak, leeft: 2 }); g.restore(); }
function drawStop(pt, t) {           // links het begin, rechts het eind; de ring om het eind is na een minuut rond
  if (state === 'klaar') return; t = klok(); const neemt = !!(run && run.neemt), telt = neemt && t < run.t0; const b = G.stop, n = G.begin, pz = !!(run && run.pauze), idle = state === 'stil';
  const e = run ? Math.max(0, (run.over ? run.endT : t) - run.t0) : 0, f = neemt ? clamp(e / 60, 0, 1) : 0, full = f >= 1, pul = run && !pz ? Math.pow(1 - (((t - run.t0) * T.bpm / 60) % 1 + 1) % 1, 3) : .5 + .5 * Math.sin(pt * 2.4);
                                        // van begin naar eind
  { const uit = idle || pz, r = n.r * (1 + (uit ? pul * .07 : 0)); glow(n.x, n.y, n.r * (1.7 + pul * .4), C.mint, uit ? .4 + pul * .35 : .12); g.globalAlpha = 1; zetWerk('schranz-akkoord', n.x, n.y, r * (G.tall ? .8 : 1.02), Math.PI / 2 + Math.sin(pt * .7) * .04, idle ? 5 : 2); const q = r * .4; g.save(); g.beginPath(); if (!uit) for (const o of [-1, 1]) { const x = n.x + o * q * .48, h = q * (o < 0 ? 1 : .94), w = q * .3; g.moveTo(x - w, n.y - h); g.quadraticCurveTo(x, n.y - h * 1.1, x + w, n.y - h * .96); g.quadraticCurveTo(x + w * 1.15, n.y, x + w * .9, n.y + h); g.quadraticCurveTo(x, n.y + h * 1.08, x - w * 1.05, n.y + h * .95); g.closePath(); } else { g.moveTo(n.x - q * .75, n.y - q); g.quadraticCurveTo(n.x + q * .5, n.y - q * .6, n.x + q * 1.15, n.y); g.quadraticCurveTo(n.x + q * .4, n.y + q * .6, n.x - q * .75, n.y + q); g.closePath(); } g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = rgba(DIEP); g.stroke(); g.fillStyle = '#fff'; g.fill(); g.restore(); g.globalAlpha = 1; }      // het groene ei met een pijl van de witte geribde hals
  const r = b.r * (1 + (run ? pul * .05 : 0)), q = b.r * .36; const kan = opzetKlaar(), wacht = !!(run && run.wilTrack); if (neemt || wacht) glow(b.x, b.y, b.r * (1.7 + pul * .4), full ? C.lemon : C.hot, .45);
  g.globalAlpha = neemt || kan ? 1 : .3; zet('schijf', b.x, b.y, r * (G.tall ? .82 : .95), { rot: Math.sin(pt * .3) * .06, vlak: idle ? 2 : 5 }); g.globalAlpha = 1;
  if (f > 0) warc(b.x, b.y, r, -Math.PI / 2, -Math.PI / 2 + f * TAU, 7, full ? '#ffee00' : rgba(C.hot), 6);
  if (neemt && e > 60) bead(...onArc(b, r, -Math.PI / 2 + (e % 60) / 60 * TAU, 6), 8, W3, 3);   // tweede ronde: een kraal
  if (state === 'sluit') fillBlob(b.x, b.y, q * 1.2 * (run.over ? clamp(1 - (t - run.endT) / 4, 0, 1) : .7 + .3 * Math.sin(pt * 16)), 4, '#ffee00');
  else if (!neemt) {                  // opnemen: pas als er een opzet staat
    const k = 1 + (wacht ? .22 * Math.abs(Math.sin(pt * 9)) : kan ? pul * .06 : 0); g.globalAlpha = kan ? 1 : .3; bol(b.x, b.y, r * .47 * k, '#fff'); bol(b.x, b.y, r * .36 * k, '#ff0038'); g.font = '600 12px ui-rounded, "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = rgba(DIEP); g.fillStyle = '#fff'; for (const m of ['strokeText', 'fillText']) g[m]('track opnemen', b.x, G.tall ? b.y + b.r + 9 : b.y - b.r * 1.02 - 8); g.globalAlpha = 1;
  } else if (telt) { const n = Math.min(4, Math.ceil((run.t0 - t) * T.bpm / 60)), c = G.cells[beeldG()], u = ((run.t0 - t) * T.bpm / 60) % 1; g.save(); g.translate(c.x, c.y); g.scale(.8 + u * .4, .8 + u * .4); for (let i = 0; i < n; i++) bol((i - (n - 1) / 2) * 62, 0, 23, '#fff'); g.restore(); bol(b.x, b.y, r * .4, '#ff0038');
  } else {                             // wapperende finishvlag
    const h = q * .52, bx = q * .5; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const f = k => Math.sin(k * 1.1 - pt * 4) * q * .16, x = b.x + (i - 2.5) * bx, y = b.y + (j - 2) * h; g.beginPath(); g.moveTo(x, y + f(i)); g.lineTo(x + bx + .5, y + f(i + 1)); g.lineTo(x + bx + .5, y + h + f(i + 1)); g.lineTo(x, y + h + f(i)); g.closePath(); g.fillStyle = (i + j) % 2 ? '#fff' : '#0e051e'; g.fill(); }
  }
  if (state === 'stil' && take) { const p = backPos(); bead(p.x, p.y, p.r * 1.1, C.hot, 4); fillBlob(p.x, p.y, p.r * .3, 2, '#fff'); }
  const a = G.again, spin = pt * (run ? .25 : .08); g.globalAlpha = dirty() ? 1 : .55; zet('wiel', a.x, a.y, a.r * .85, { rot: -spin * 4, vlak: 2 }); warc(a.x, a.y, a.r * 1.25, spin + .4, spin + 5, 5, '#ffffff', 8); { const [hx, hy] = onArc(a, a.r * 1.25, spin + 5.1, 8), d = spin + 5.1 + Math.PI / 2; g.beginPath(); for (const [o, l] of [[0, .6], [2, .5], [-2, .5]]) g.lineTo(hx + Math.cos(d + o) * a.r * l, hy + Math.sin(d + o) * a.r * l); g.closePath(); g.fillStyle = '#fff'; g.fill(); } g.globalAlpha = 1; g.font = '600 12px ui-rounded, "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = rgba(DIEP); g.fillStyle = '#fff'; for (const m of ['strokeText', 'fillText']) g[m](run && run.neemt ? 'stop' : 'reload', a.x, a.y + a.r * 1.25 + 14);
  { const u = G.auto, aan = !!(run && run.auto), wil = autoWil && !!(run && run.wilTrack), p = aan ? thump : 0; if (aan || wil) glow(u.x, u.y, u.r * (2 + p * .5), C.lemon, wil ? .3 + .25 * Math.sin(pt * 12) : .5); zet('robot', u.x, u.y - p * 4, u.r * (aan ? 1.12 : 1), { rot: Math.sin(pt * (aan ? 3 : .6)) * (aan ? .16 : .05), vlak: aan ? 6 : 2.5 }); for (const m of ['strokeText', 'fillText']) { g.fillStyle = aan ? rgba(C.lemon) : '#fff'; g[m]('auto', u.x, u.y + u.r * 1.1 + 14); } }      // de robot maakt zelf een track
  // het fietswiel draait terug naar het begin
}
const backPos = () => G.tall ? { x: W / 2, y: G.stop.y - G.stop.r * 1.3, r: 11 } : ({ x: G.stop.x + G.stop.r * 1.05, y: G.stop.y - G.stop.r * 1.05, r: 12 });   // de laatste opname

/* ---- de dreun in beeld: zware lagen die op de bas naar buiten klappen, en een publiek dat losgaat ---- */
let thump = 0, crowd = 0;
function dreunBeat(t, k60, ez) { while (dreunHit.length && dreunHit[0] <= t) { const h = dreunHit.shift(); if (t - h < .2) { thump = 1; if (run && run.dreun) { shake = Math.max(shake, .75); for (const k of DIR_ORDER) vis.sec(genres[k].cell).bump = Math.max(vis.sec(genres[k].cell).bump || 0, .8); } } } thump *= Math.pow(.86, k60); crowd += ((run && run.dreun && !run.over ? 1 : 0) - crowd) * ez(.07); }
function drawCrowd(pt) {             // het publiek: handen die uit de vloer komen en op de tel springen
  if (crowd < .02) return; const n = Math.round(clamp(W / 80, 7, 18)), ph = run ? (klok() - run.t0) * T.bpm / 60 : 0, vloer = H - S.b + 14, P = VORM.palet[beeldG()];
  for (let i = 0; i < n; i++) { const q = Math.sin(i * 12.9898) * 43758.5, u = q - Math.floor(q), jump = Math.pow(Math.abs(Math.sin((ph + (i % 3 ? 0 : .5)) * Math.PI)), .6), m = 22 + u * 20;
    g.save(); g.translate(W * (i + .5 + (u - .5) * .7) / n, vloer + m * 1.4 - (m * (1.7 + jump * .9) + thump * 16) * crowd); g.rotate(Math.sin(ph * Math.PI / 2 + i * .8) * .22 + .3); g.scale(i % 2 ? -1 : 1, 1); teken(VORM.deel.hand, m, { k: P[i % P.length], effen: 1, leeft: i }); g.restore(); }
}
function drawDreun(pt) {
  const b = G.dreun, L = STYLE[key], live = !!(run && run.dreun), wait = dreunOn !== live, on = live || dreunOn, p = thump, r = b.r * (1 + p * .16), c1 = mixc(L.glow, C.hot, .35);
  if (on) glow(b.x, b.y, b.r * (2 + p * 1.6), L.glow, .35 + p * .4 + (wait ? .25 * Math.sin(pt * 16) : 0));
  if (live) for (const k of [0, .33, .66]) { const u = (pt * T.bpm / 120 + k) % 1; warc(b.x, b.y, b.r * (1.1 + u * 2.6), 0, TAU, 7 * (1 - u), rgba(k ? L.glow : C.hot, .55 * (1 - u)), 4 + k * 9); }   // de lucht die hij verplaatst
  for (let j = on ? 3 : 1; j; j--) zet('bloem', b.x, b.y, r * (1.02 + j * (.05 + p * .13)), { a: .55 / j, rot: j * .3 + pt * .1 }); zet('bloem', b.x, b.y, r * 1.02, { sx: 1 + p * .1, sy: 1 - p * .08, vlak: on ? 5 + p * 8 : 3 });      // de bloeiende pompoen klapt open op de bas
}
/* ---- voordoen: alleen de eerste keer wijst een gloeidruppel wat je kunt doen. Doe je het na, of duurt het te lang, dan komt het volgende ---- */
let coach = (() => { try { return localStorage.getItem('pbs-gezien') ? null : { i: 0, t: 0, n: 0 }; } catch (e) { return { i: 0, t: 0, n: 0 }; } })();
const did = {}, do1 = k => { did[k] = (did[k] || 0) + 1; };
const COACH = ['begin', 'aan', 'stap', 'schuif', 'genre', 'neem'];      // alleen het hoognodige; de rest ontdek je
function coachDone() { coach = null; try { localStorage.setItem('pbs-gezien', '1'); } catch (e) {} }
const asleep = () => ['kick', 'bas', 'tik', 'klap', 'knal'].map(k => byId(beeldG(), k)).filter(s => !aanV(s));
const coachOn = k => coach && COACH[coach.i] === k && coach.show;
function coachPlan(k) {              // waar gaat de druppel heen, en wat doet hij daar?
  if (k === 'begin') return { x: G.begin.x, y: G.begin.y, r: G.begin.r };
  if (k === 'aan') { const s = asleep()[0]; return s && { x: s.x, y: s.y, r: shapeR(s) * 1.3, s }; }
  if (k === 'vorm') { const s = sel.on ? sel : shapes.find(q => q.on); return s && { x: s.x, y: s.y, r: shapeR(s) * 1.2, s, drag: 34 }; }
  if (k === 'stap') { const R = G.ring; let i = 0; if (sel.type !== 'melodie') while (i < 15 && sel.pat[(i + 2) % 16] !== '.') i++; const a = ((i + 2) % 16) / 16 * TAU - Math.PI / 2; return { x: R.x + Math.cos(a) * R.r, y: R.y + Math.sin(a) * R.r, r: 15 }; }
  if (k === 'schuif') { const b = G.slid[2]; return { x: b.x, y: (b.y0 + b.y1) / 2, r: 15, drag: (b.y1 - b.y0) * .34, link: { k: 'schuif', i: 2 } }; }
  if (k === 'genre') { const c = G.stijl[(GENRES.indexOf(beeldG()) + 1) % GENRES.length]; return { x: c.x, y: c.y, r: c.r * 1.6 }; }
  if (k === 'neem') return { x: G.stop.x, y: G.stop.y, r: G.stop.r };
  if (k === 'dreun') return { x: G.dreun.x, y: G.dreun.y, r: G.dreun.r, link: { k: 'dreun' } };
  const b = G.pads.find(p => p.k === 'mond'); return { x: b.x, y: b.y, r: b.r, link: { k: 'pad', p: 'mond' } };
}
function coachStep(pt, dt) {
  if (!coach) return; const k = COACH[coach.i]; if (state === 'klaar' || state === 'sluit') { if (did.begin) coachDone(); return; }
  const need = 1, long = k === 'begin' ? 1e9 : 2.6;
  if ((did[k] || 0) >= need || coach.t > long || (k === 'aan' && !asleep().length)) { coach.i++; coach.t = -1.6; coach.n = 0; coach.show = false; if (coach.i >= COACH.length) coachDone(); return; }
  if (k !== 'begin' && state !== 'speelt') { coach.show = false; return; }
  if (ptr.size) { coach.t = Math.min(coach.t, 0); coach.n = 0; coach.show = false; return; }                 // je bent zelf bezig: de druppel gaat opzij
  coach.t += dt; if (coach.t > 0) coach.n += dt; const wait = k === 'begin' ? 2 : .2; coach.show = coach.t > 0 && coach.n > wait && coach.n < wait + 2.2; coach.u = clamp((coach.n - wait) / 2.2, 0, 1);      // één keer voordoen is genoeg
   coach.p = coach.show ? coachPlan(k) : null; if (!coach.p) coach.show = false;
}
// geen vinger maar een gloeidruppel: hij kringelt naar binnen, spat in de vorm, of hangt aan het vel en trekt het op en neer
function coachAt(p, u) {
  const e = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  if (p.drag) { const v = clamp((u - .24) / .6, 0, 1), q = 1 - e(u / .22), w = e((u - .86) / .14), o = Math.sin(v * TAU) * p.drag; return [p.x + Math.sin(v * TAU * 2) * 5 + Math.cos(u * 22) * q * 44 + w * 30, p.y - o + Math.sin(u * 22) * q * 44 + w * 26]; }
  const q = 1 - e(u / .4); return [p.x + Math.cos(u * 17 + 1) * q * 74, p.y + Math.sin(u * 17 + 1) * q * 60];
}
function drawCoach(pt) {              // een hand wijst aan wat je kunt doen
  if (!coach || !coach.show || !coach.p) return; const u = coach.u, [x, y] = coachAt(coach.p, u), a = clamp(u / .12, 0, 1) * clamp((1 - u) / .12, 0, 1), tik = coach.p.drag ? 0 : clamp(1 - Math.abs(u - .45) / .1, 0, 1); glow(x, y, 46, STYLE[key].glow, .5 * a); if (tik) warc(coach.p.x, coach.p.y, coach.p.r * (1 + (1 - tik) * .5), 0, TAU, 4, rgba(W3, tik), 3); zet('hand', x + 16, y + 24, 24 * (1 - tik * .15), { a, rot: .15 });
}

/* ================= 7. bediening ================= */
const ptr = new Map(), near = (b, x, y, r) => Math.hypot(x - b.x, y - b.y) < r;
function hit(x, y) {
  if (state === 'stil' && take && near(backPos(), x, y, 20)) return { k: 'terug' };
  if (near(G.again, x, y, G.again.r * 1.35)) return { k: 'opnieuw' }; if (near(G.auto, x, y, Math.max(26, G.auto.r * 1.3))) return { k: 'auto' };
  if (near(G.begin, x, y, G.begin.r * 1.15)) return { k: 'begin' };
  if (near(G.stop, x, y, G.stop.r * 1.15)) return { k: 'stop' };
  if (near(G.dreun, x, y, Math.max(30, G.dreun.r * 1.25))) return { k: 'dreun' };
  for (const b of G.pads) if (near(b, x, y, b.r * 1.25)) return { k: 'pad', p: b.k };
  if (near(G.tempo, x, y, G.tempo.r * 1.4)) return { k: 'tempo', b: G.tempo }; if (near(G.raw, x, y, G.raw.r * 1.4)) return { k: 'raw', b: G.raw };
  for (const b of G.stijl) if (near(b, x, y, G.tall ? Math.max(24, W * .054) : 28) && G.stijl.every(q => Math.abs(q.x - x) >= Math.abs(b.x - x))) return { k: 'stijl', g: b.g };
  const R = G.ring, d = Math.hypot(x - R.x, y - R.y);
  if (sel.type === 'melodie' && d < R.r * 1.27) return d < R.r * .36 ? { k: 'wissel' } : { k: 'teken', s: sel };
  if (d < R.r * .48) return { k: 'speel' }; if (d < R.r * .84) return { k: 'toon', b: R }; if (d < R.r * 1.22) return { k: 'stap', i: Math.round(((Math.atan2(y - R.y, x - R.x) + Math.PI / 2) / TAU * 16 + 16)) % 16 };
  for (let i = 0; i < 4; i++) { const b = G.slid[i]; if (Math.abs(x - b.x) < 21 && y > b.y0 - 20 && y < b.y1 + 42) return { k: 'schuif', i }; }
  let best = null, bd = 1e9; for (const s of elk) { if (!zicht(s)) continue; const q = Math.hypot(x - s.x, y - s.y); if (s.pad && !s.clip && !sleep) continue; if (q < (s.pad && !s.clip ? 20 : extra(s) ? 22 : Math.max(24, shapeR(s) * 1.35)) && q < bd) { bd = q; best = s; } } if (best) return { k: 'shape', s: best };
  { const c = G.cells[beeldG()], e = G.cells[EIGEN]; if (Math.abs(x - c.x) < c.rx * 1.06 && y > c.y - c.ry * 1.1 && y < e.y + 30) return { k: 'cell', g: beeldG() }; }
  return { k: 'leeg' };
}
function rhythm(to, steps) { const old = to.pat, h = hitChar(to), sc = [0, 2, 4, 2, 1, 3]; let n = 0; to.pat = Array.from({ length: 16 }, (_, i) => !steps(i) ? '.' : note(old[i]) && old[i] !== 'p' ? old[i] : to.type === 'melodie' ? String(sc[n++ % 6]) : h); if (to.type === 'melodie') { to.eigen = true; to.mijn = [...to.pat]; to.tune = 6; } vis.layer(to).pulse = 1; }
function toggleStep(s, i, on) { if (s.deel) { s.pat[i] = on ? 'x' : '.'; return; } if (s.type === 'sample') { s.pat[i] = on ? hitChar(s) : '.'; s.auto = false; return; } s.pat[i] = on ? (DIRS[s.g].pat[s.type] ? (DIRS[s.g].pat[s.type][1][i] !== '.' ? DIRS[s.g].pat[s.type][1][i] : hitChar(s)) : (DIRS[s.g].mel[1][i] !== '.' ? DIRS[s.g].mel[1][i] : String([0, 2, 4, 1][i % 4]))) : '.'; }
function playNow() {                 // met de hand meespelen: klinkt meteen en komt in het ritme
  if (sel.deel) { deelTik(sel); return; }
  wake(); if (!run) openUp(); const s = klinkt(sel), t = now() + .005; if (s.type === 'sample' && !s.clip) return; if (!s.on) setOn(s, true);
  if (run && !run.over && run.times.length) {
    const sd = 15 / T.bpm, l = run.times[run.times.length - 1], abs = Math.max(0, Math.round(l[1] + (t - l[0]) / sd)); toggleStep(s, abs % 16, true); if (abs > l[1]) s.skip = abs;
    fire(s, s.pat[abs % 16] === 'p' ? 's' : s.pat[abs % 16], abs % 16, (abs / 16) | 0, t, sd);
  } else fire(s, hitChar(s), 0, 0, t, 15 / T.bpm);
}
// ---------- de melodie: teken hem in de ring; naar buiten is hoger, het midden is stil ----------
const F0 = .47, stepF = s => .6 / topOf(s);
const levelAt = (s, i) => { for (let j = 0; j < 16; j++) { const c = s.pat[(i - j + 16) % 16]; if (c === '.') return null; if (c !== '-') return +c; } return null; };
function tidy(s) { for (let i = 0; i < 32; i++) if (s.pat[i % 16] === '-' && s.pat[(i + 15) % 16] === '.') s.pat[i % 16] = '.'; }
function setNote(s, i, v, dir) {
  let c = v === null ? '.' : String(v);
  if (v !== null && dir > 0 && levelAt(s, (i + 15) % 16) === v) { let n = 1; while (n < 4 && s.pat[(i - n + 16) % 16] === '-') n++; if (n < 4) c = '-'; }     // zelfde hoogte doortrekken = langere toon
  s.pat[i] = c; if (v !== null && dir < 0 && s.pat[(i + 1) % 16] === String(v)) s.pat[(i + 1) % 16] = '-';
  tidy(s); s.eigen = true; s.mijn = [...s.pat]; s.tune = 6;
  if (!run && note(c)) fire(s, c, i, 0, now() + .01, 15 / T.bpm);
}
function pen(d, x, y) {
  const R = G.ring, s = d.s, a = Math.atan2(y - R.y, x - R.x), i = Math.round((a + Math.PI / 2) / TAU * 16 + 16) % 16, f = Math.hypot(x - R.x, y - R.y) / (R.r * wob(a, 3)); let v = f < .38 ? null : clamp(Math.round((f - F0) / stepF(s)), 0, topOf(s));
  if (d.li === undefined) { d.same = v !== null && note(s.pat[i]) && Math.abs(+s.pat[i] - v) < 2; if (d.same) v = +s.pat[i]; setNote(s, i, v, 0); }
  else if (i !== d.li) { const n = (i - d.li + 24) % 16 - 8, dir = Math.sign(n); for (let k = 1; k <= Math.abs(n); k++) { const u = k / Math.abs(n), w = v === null || d.lv === null ? v : Math.round(lerp(d.lv, v, u)); setNote(s, (d.li + dir * k + 16) % 16, w, dir); } }
  else if (v !== d.lv) setNote(s, i, v, 0);
  d.li = i; d.lv = v;
}
let pvTimer = 0, pvI = -1;
function preview(s) {                // buiten de jam: laat het deuntje één keer horen
  clearTimeout(pvTimer); pvI = -1; if (!s || run) return; let i = 0;
  const go = () => { if (run || i > 15) { pvI = -1; return; } pvI = i; if (note(s.pat[i])) fire(s, s.pat[i], i, 0, now() + .01, 15 / T.bpm); i++; pvTimer = setTimeout(go, 15000 / T.bpm); }; go();
}
function nextTune(s) {
  const l = [...TUNES[s.g], ...(s.mijn ? [s.mijn] : [])]; s.tune = ((s.tune || 0) + 1) % l.length; s.pat = [...l[s.tune]]; s.eigen = s.tune === 6; vis.layer(s).pulse = 1; ready(s); preview(s); }
function ready(s) { wake(); if (!run) openUp(); if (!aanV(s)) setOn(s, true); }
const angle = (b, x, y) => Math.atan2(y - b.y, x - b.x);
const setP = (s, key2, v) => { s[key2] = clamp(v, key2 === 'size' ? .05 : 0, 1); apply(s); };
const letGo = p => { if (p === 'mond' && pads.mond === 1 && run) { const w = setInterval(() => { if (pads.mond !== 1) { pads.mond = 0; clearInterval(w); } }, 30); } else pads[p] = 0; if (p === 'gat' && K.ac) applyAll(); };   // een tikje op de mond wacht op de tel
const press = p => {
  if (p === 'mond' && !knopStem) { if (!run) BEGIN.open('vocal'); else SAMPLER.zeg('De mond is nog leeg. Tik onderin op vocal en neem iets op of laad iets in.', 5); return; }
  pads[p] = 1; if (p === 'mond') do1('mond'); if (p === 'mond' && !run) sayNow(); if (p === 'gat' && K.ac) applyAll(); };
let empties = [];
cv.addEventListener('pointerdown', e => {
  if (state === 'klaar' || state === 'sluit') return; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  const [x, y] = unview(e.clientX, e.clientY), h = hit(x, y), d = { ...h, x, y, sx: x, sy: y, moved: false }; ptr.set(e.pointerId, d);
  if (h.k === 'pad') {
    press(h.p); if (h.p === 'mond' && knopStem) d.wacht = setTimeout(() => {      // de mond vasthouden = dezelfde vocal herhalen, terugspoelen of scratchen
      if (ptr.get(e.pointerId) !== d || !knopStem || run && run.pauze) return; const s = deelVan.vocal, k = knopV, van = k && now() > k.van ? Math.min((now() - k.van) * k.rate, knopStem.heel.duration * (k.rate || 1) - .12) : 0; d.gek = d.mond = true; d.gx = d.x; d.gy = d.y; d.los = !s.on; pads.mond = 0; hush(now()); gekAan(s, Math.max(0, van)); }, 330);
  }
  else if (h.k === 'dreun') { do1('dreun'); dreunTap(); }
  else if (h.k === 'speel') playNow();
  else if (h.k === 'wissel') nextTune(sel);
  else if (h.k === 'teken') { preview(null); ready(d.s); pen(d, x, y); }
  else if (h.k === 'stap') { d.on = sel.pat[h.i] === '.'; toggleStep(sel, h.i, d.on); d.li = h.i; }
  else if (h.k === 'toon') { d.a = angle(h.b, x, y); d.v = sel.pitch; }
  else if (h.k === 'tempo') { d.a = angle(h.b, x, y); d.v = bpmPlek(); } else if (h.k === 'raw') { d.a = angle(h.b, x, y); d.v = T.raw; }
  else if (h.k === 'schuif') slide(d, y);
  else if (h.k === 'shape' && h.s.deel === 'vocal' && !deck.vocal) d.k = 'leegmond';
  else if (h.k === 'shape') { d.size = h.s.size; d.edge = h.s.edge; d.was = sel === h.s; sel = h.s; d.wacht = setTimeout(() => { if (ptr.get(e.pointerId) === d && d.k === 'shape' && !d.moved) { d.gek = true; d.gx = d.x; d.gy = d.y; gekAan(d.s); } }, 330); }
  else if (h.k === 'cell') d.vol = genres[h.g].vol;
  else if (h.k === 'leeg') { const n = performance.now(); empties = [...empties.filter(q => n - q < 1600), n]; if (empties.length >= 5) { empties = []; $('hulp').hidden = false; } }
});
function slide(d, y) { const b = G.slid[d.i]; let v = clamp((b.y1 - y) / (b.y1 - b.y0), 0, 1); if (d.i === 2 && Math.abs(v - .5) < .05) v = .5; setP(sel, SL[d.i], v); }
cv.addEventListener('pointermove', e => {
  const d = ptr.get(e.pointerId), [x, y] = unview(e.clientX, e.clientY);
  if (!d) { const h = state === 'klaar' ? { k: 'leeg' } : hit(x, y); hover = e.pointerType === 'touch' ? null : h; oog.w = clamp(e.clientX / W * 2 - 1, -1, 1); cv.style.cursor = h.k === 'leeg' ? 'default' : h.k === 'teken' ? 'crosshair' : ['toon', 'tempo', 'raw', 'shape'].includes(h.k) ? 'grab' : 'pointer'; return; }
  const dx = x - d.sx, dy = y - d.sy, dist = Math.hypot(dx, dy); if (dist > 6) d.moved = true;
  if (d.gek) { if (gekS) { gekS.v = clamp(.5 - (y - d.gy) / 180, 0, 1); gekS.p = clamp((x - d.gx) / clamp((x > d.gx ? W - d.gx : d.gx) / 5, 5, 14), -12, 12); } d.x = x; d.y = y; return; }
  if (d.k === 'teken') pen(d, x, y);
  else if (d.k === 'stap') { const h = hit(x, y); if (h.k === 'stap' && h.i !== d.li) { d.li = h.i; toggleStep(sel, h.i, d.on); } }
  else if (d.k === 'toon' || d.k === 'tempo' || d.k === 'raw') {
    let a = angle(d.b, x, y), da = a - d.a; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; d.a = a;
    if (d.k === 'toon') { d.v = clamp(d.v + da / 2.45 * 12, -12, 12); sel.pitch = Math.round(d.v); }
    else if (d.k === 'tempo') { d.v = clamp(d.v + da / (Math.PI * 1.5) * (BPMS.length - 1), 0, BPMS.length - 1); const n = BPMS[Math.round(d.v)]; if (n !== T.bpm) { T.bpm = n; if (K.ac) delays(); } }
    else { d.v = clamp(d.v + da / (Math.PI * 1.5), 0, 1); setRaw(d.v); }
  } else if (d.k === 'schuif') slide(d, y);
  else if (d.k === 'shape' && d.moved) {
    if (dist > Math.max(64, shapeR(d.s) * 2.6)) { d.k = 'carry'; d.home = d.s.g; setP(d.s, 'size', d.size); setP(d.s, 'edge', d.edge); }       // losgescheurd
    else { setP(d.s, 'size', d.size - dy / 95); setP(d.s, 'edge', d.edge + dx / 110); const lv = vis.layer(d.s); lv.stx = dx; lv.sty = dy; }
  }
  else if (d.k === 'cell' && dist > 12 && !d.as) d.as = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y';
  else if (d.k === 'cell' && d.as === 'y') { genres[d.g].vol = clamp(d.vol - dy / 160, 0, 1); shapes.forEach(s => s.g === d.g && apply(s)); }
  d.x = x; d.y = y;
  if (d.k === 'carry') { const h = hit(x, y); d.to = h.k === 'cell' || h.k === 'stijl' ? h : h.k === 'shape' ? h : ['speel', 'toon', 'stap', 'teken', 'wissel'].includes(h.k) ? { k: 'ring' } : null; }
});
function naarStijl(g2) { if (run && !run.over && !run.pauze) pending = pending === g2 || (g2 === beeldG()) ? null : g2; else if (run && run.pauze) pending = g2 === beeldG() ? null : g2; else takeover(g2); }
function up(e) {
  const d = ptr.get(e.pointerId); if (!d) return; ptr.delete(e.pointerId); const gone = e.type === 'pointercancel';
  clearTimeout(d.wacht); if (d.gek) { gekUit(); const b = gone ? null : document.elementFromPoint(e.clientX, e.clientY); if (b && b.closest && b.closest('#afrond')) { afronden(d.s.deel); return; } if (d.mond && d.los) laagWeg('vocal', now(), .03); return; } if (d.k === 'pad') { letGo(d.p); return; }
  if (gone) return; if (d.k === 'leegmond') { if (!d.moved) press('mond'); return; }
  if (d.k === 'shape' && d.s && d.s.deel && !d.moved) { if (run && run.auto) run.auto.los.add(d.s.deel); if (!d.s.on || d.was) deelTik(d.s); return; }      // net als een sample: de eerste tik kiest hem, de volgende zet hem uit
  if (d.k === 'shape' && d.s) zelf(d.s);
  if (d.k === 'shape' && !d.moved && run && !run.pauze && aanV(d.s) && !alleen()) { const k = d.s.g === EIGEN ? 'sample' : 'beat'; if (M[k] < .02) { M.doel[k] = 1; return; } }
  if (d.k === 'stap' || d.k === 'teken') do1('stap'); else if (d.k === 'schuif') do1('schuif'); else if (d.k === 'shape' && d.moved) do1('vorm'); else if (d.k === 'stijl') do1('genre');
  if (d.k === 'teken') { if (!d.moved && d.same) setNote(d.s, d.li, null, 0); }      // tik op een noot = weg
  else if (d.k === 'begin' && !d.moved) run ? run.pauze ? verder() : pauze() : begin(eerste());
  else if (d.k === 'stop' && !d.moved) vlag();
  else if (d.k === 'auto' && !d.moved) autoTik();
  else if (d.k === 'opnieuw' && !d.moved) run && run.neemt ? naarOpzet() : reload();
  else if (d.k === 'terug') { state = 'klaar'; strip = take.strip || strip; $('klaar').hidden = false; }
  else if (d.k === 'shape' && !d.moved && alleen() && !run.pauze && (d.s.type !== 'sample' || d.s.clip)) { const s = d.s, zit = run.stuk.in.has(rol(s)) && aanV(s); if (!zit && !aanV(s)) setOn(s, true); erin(s, !zit); do1('aan'); }
  else if (d.k === 'shape' && !d.moved) { if (d.s.type === 'sample') { if (!d.s.clip) return; if (stil()) hoor(d.s); if (!d.s.on) setOn(d.s, true); else if (d.was) setOn(d.s, false); } else if (!aanV(d.s)) { setOn(d.s, true); do1('aan'); } else if (d.was) { setOn(d.s, false); } }
  else if (d.k === 'stijl' && !d.moved) naarStijl(d.g);
  else if (d.k === 'cell' && !d.moved) spat(d.x, d.y);
  else if (d.k === 'cell' && d.as === 'x' && Math.abs(d.x - d.sx) > 70) { do1('genre'); naarStijl(GENRES[(GENRES.indexOf(beeldG()) + (d.x < d.sx ? 1 : GENRES.length - 1)) % GENRES.length]); }      // vegen = volgende stijl
  else if (d.k === 'carry') {
    const src = i => note(d.s.pat[i]), to = d.to;
    if (to && to.k === 'ring') {}
    else if (to && to.k === 'shape' && to.s !== d.s) { rhythm(to.s, src); if (!to.s.on && !to.s.deel) setOn(to.s, true); sel = to.s; }
    else if (to && to.k === 'stijl') { if (d.s && to.g !== d.s.g && d.s.g !== EIGEN) { const o = byId(to.g, d.s.type); rhythm(o, src); } }   // dezelfde rol in het andere genre krijgt het ritme
    else if (to && to.k === 'cell') {}
    else if (!to && d.s) setOn(d.s, false);
  }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', () => { hover = null; });
let wheelAcc = 0;
cv.addEventListener('wheel', e => {
  e.preventDefault(); if (state === 'klaar' || state === 'sluit') return; const h = hit(...unview(e.clientX, e.clientY)), u = -clamp(e.deltaY, -120, 120) / 120; wheelAcc += u; const n = Math.trunc(wheelAcc * 1.01); if (n) wheelAcc = 0;
  if (h.k === 'shape') { do1('vorm'); sel = h.s; setP(h.s, 'size', h.s.size + u * .06); } else if (h.k === 'cell') { genres[h.g].vol = clamp(genres[h.g].vol + u * .06, 0, 1); shapes.forEach(s => s.g === h.g && apply(s)); }
  else if (h.k === 'schuif') setP(sel, SL[h.i], sel[SL[h.i]] + u * .06); else if (h.k === 'raw') setRaw(T.raw + u * .05);
  else if (n && (h.k === 'toon' || h.k === 'speel' || h.k === 'wissel')) sel.pitch = clamp(sel.pitch + n, -12, 12);
  else if (n && (h.k === 'stap' || h.k === 'teken')) sel.pat = sel.pat.map((_, i) => sel.pat[(i - n + 16) % 16]);
  else if (n && h.k === 'tempo') { T.bpm = BPMS[clamp(n > 0 ? Math.floor(bpmPlek()) + n : Math.ceil(bpmPlek()) + n, 0, BPMS.length - 1)]; if (K.ac) delays(); }
}, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
const PADKEY = { q: 'bouw', w: 'hak', e: 'gat', r: 'mond' };
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === 'escape') { $('hulp').hidden = true; return; }
  if (state === 'klaar' || state === 'sluit' || !$('start').hidden) return;
  if (k === ' ') { e.preventDefault(); state === 'stil' ? begin(eerste()) : run.neemt ? finish() : run.pauze ? verder() : pauze(); }
  else if (k === 'o') vlag();
  else if (k === 'p') run && run.pauze ? verder() : pauze();
  else if (k === 't') { do1('dreun'); dreunTap(); }
  else if (PADKEY[k]) press(PADKEY[k]);
  else if ('123456789'.includes(k)) { const x = GENRES[+k - 1]; naarStijl(x); }
});
addEventListener('keyup', e => { const p = PADKEY[e.key.toLowerCase()]; if (p) letGo(p); });
addEventListener('blur', () => { for (const k in pads) pads[k] = 0; if (K.ac) applyAll(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && K.ac && K.ac.state === 'suspended' && run) K.ac.resume(); });
$('hulp').onclick = () => { $('hulp').hidden = true; };
addEventListener('resize', resize);
for (const k in deel) kleinBeeld(k);
fresh = snap(); { const g = anderBegin(); vers(g); mo = { van: g, naar: g, u: 1 }; key = g; T.dir = g; T.bpm = bpm0; versSnap = snap(); } resize(); setInterval(tick, 25); requestAnimationFrame(frame);
function hoor(s, i = 0) { if (!s.clip) return; wake(); if (!run) openUp(); const q = { ...s, laatst: hoor.n }; if (s.lus && s.lus.buf) Object.assign(q, { clip: { buf: s.lus.buf }, a: 0, b: s.lus.buf.duration, sl: 1 }); speel(q, i.toString(36), now() + .01, clamp(s.edge, 0, 1), { drum: run && run.pauze ? K.out : master.drum }); hoor.n = q.laatst; vis.layer(s).pulse = 1; }      // even luisteren, los van het ritme
let L1 = null;
window.LIVE = { K, autoTik, get autoWil() { return autoWil; }, stilzetten, delen, deelVan, deelTik, gekAan, gekUit, EIGEN, C, clamp, hoor, setOn(s, on, t) { setOn(s, on, t); if (on) erin(s); }, stukKleur, kleurVan, werk, sleutel, resize, wake() { wake(); return recReady; }, padden: shapes.filter(s => s.pad), kies(s) { sel = s; }, getint, deel, raak: (x, y) => hit(...unview(x, y)), sleep(x, y, to) { if (x === null) { sleep = null; return; } const p = unview(x, y); sleep = { x: p[0], y: p[1], to }; }, slaan(s) { vis.layer(s).pulse = 1; }, get stand() { return stand; }, set stand(v) { stand = v; resize(); }, fx, flits, vlieg, get mix() { return run && run.mix; }, get mo() { return mo; }, ex, naarStijl, invallen, mee, rij, get gek() { return gekS; }, get gekte() { return gekte; }, spat, get state() { return state; }, get take() { return take; }, get run() { return run; }, get stil() { return stil(); }, pauze, verder, deck, mengStand, mengZet, mengVloei, M, reload, get plan() { return plan; }, stukHand, stukBeat, stukVanzelf, finish, get stuk() { return run && run.stuk; }, get wil() { return run && (run.wilOutro ? 'outro' : run.wilLaag ? run.wilLaag : run.wilIntro ? run.eerst || 'intro' : null); }, laag(d = 'intro') { if (!run || run.wilOutro || run.wilIntro || run.stuk && !run.stuk.los) return false; run.wilLaag = run.wilLaag === d ? false : d; return true; },
  mondUit() { pads.mond = 0; hush(now()); }, mondTik(aan) { if (aan) press('mond'); else letGo('mond'); }, toon: () => ({ root: grondtoon(DIRS[key]), scale: [...DIRS[key].scale] }), zetVocal(q) { knopStem = q; }, get vocal() { return knopStem; },
  luister(q) { wake(); if (!run) openUp(); if (L1) { L1.g.gain.setTargetAtTime(0, now(), .01); L1 = null; } if (!q) return 0; const r = K.buses(), B = { music: K.out, rev: r.rev, dly: r.dly }, t = now() + .03; if (q.fx) { L1 = zegEigen(q, B, t); return q.buf.duration; } const n = K.ac.createBufferSource(), g = K.ac.createGain(), b = q.lus ? q.lus.buf : q.heel; n.buffer = b; g.gain.value = q.lus ? q.lus.vol : q.vol; n.connect(g); g.connect(K.out); n.start(t); L1 = { g }; return b.duration; }, volgSample, wieLeidt, get leidt() { return leidt; }, get stemmen() { return !!knopStem; }, stemmenWeg() { if (K.ac) hush(now()); knopStem = null; }, get key() { return key; }, get sel() { return sel; }, get rec() { return rec; }, T, shapes, G, pads, genres, level: BOUWER.level, begin, finish, opnemen, vlag, restart, naarOpzet, neerzet, zetNeer, eerste, get opzet() { return opzet; }, get opzetKlaar() { return opzetKlaar(); }, get begint() { return begintMet; }, set begint(v) { begintMet = v; }, dirty, view, foc, links, get coach() { return coach; }, mouthT, now, dreunTap, get dreunOn() { return dreunOn; } };   // om te testen
})();
