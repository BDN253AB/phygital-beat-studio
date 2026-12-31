/* Maakt een sample passend op de beat, in een eigen draad. Twee taken:
   meet: tempo, eerste tel en lengte in tellen zoeken in het gekozen stuk
   rek:  dat stuk op de gevraagde lengte brengen; de toonhoogte blijft gelijk en elke aanslag blijft heel */
'use strict';
const HOP = 128;
function aanslagen(ch, sr) {            // hoeveel er elk moment bijkomt, laag telt extra mee
  const n = Math.floor(ch[0].length / HOP), laag = new Float32Array(n), heel = new Float32Array(n), k = 1 - Math.exp(-2 * Math.PI * 160 / sr); let lp = 0;
  for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let j = i * HOP, e = j + HOP; j < e; j++) { let v = 0; for (const c of ch) v += c[j]; v /= ch.length; lp += k * (v - lp); a += lp * lp; b += v * v; } laag[i] = Math.sqrt(a / HOP); heel[i] = Math.sqrt(b / HOP); }
  let ml = 1e-6, mh = 1e-6; for (let i = 0; i < n; i++) { ml = Math.max(ml, laag[i]); mh = Math.max(mh, heel[i]); }
  const O = new Float32Array(n), lg = (v, m) => Math.log(1 + 30 * v / m), w = 4;
  for (let i = 0; i < n; i++) { let pl = 0, ph = 0; for (let j = 1; j <= w; j++) { pl += i >= j ? lg(laag[i - j], ml) : 0; ph += i >= j ? lg(heel[i - j], mh) : 0; } O[i] = (ml > mh * .08 ? .8 * Math.max(0, lg(laag[i], ml) - pl / w) : 0) + Math.max(0, lg(heel[i], mh) - ph / w); }
  return { O, heel, mh, fps: sr / HOP };
}
function pieken(O, fps, drempel, afstand) {
  let m = 0; for (const v of O) m = Math.max(m, v); const p = [], d = Math.round(afstand * fps);
  for (let i = 0; i < O.length; i++) { if (O[i] < m * drempel) continue; let top = true; for (let j = Math.max(0, i - d); j <= Math.min(O.length - 1, i + d); j++) if (O[j] > O[i] || (O[j] === O[i] && j < i)) { top = false; break; } if (top) p.push(i); }
  return p;
}
function meet({ ch, sr, len, bpm, maten }) {   // ch begint op het gekozen begin en mag iets doorlopen na het gekozen eind (len, in seconden)
  const { O, heel, mh, fps } = aanslagen(ch, sr), D = ch[0].length / sr, nL = Math.min(O.length, Math.round(len * fps)), G = new Float32Array(O.length);
  for (let i = 0; i < O.length; i++) { let s = 0, w = 0; for (let j = -5; j <= 5; j++) { const q = Math.exp(-j * j / 9); if (O[i + j] !== undefined) s += O[i + j] * q; w += q; } G[i] = s / w; }
  let gem = 0, kw = 0; for (let i = 0; i < nL; i++) gem += G[i]; gem /= nL || 1; for (let i = 0; i < nL; i++) kw += (G[i] - gem) ** 2; const sd = Math.sqrt(kw / (nL || 1)) || 1;
  const op = x => { const i = x | 0, u = x - i; return i + 1 < nL ? G[i] * (1 - u) + G[i + 1] * u : 0; };
  const score = (b, f) => { const P = 60 / b * fps; let a = 0, n = 0, h = 0, m = 0; for (let x = f; x < nL; x += P) { a += op(x); n++; if (x + P / 2 < nL) { h += op(x + P / 2); m++; } } return n < 2 ? -9 : ((a / n - gem) + .45 * (m ? h / m - gem : 0)) / sd; };
  const lus = b => { const N = len * b / 60, q = Math.pow(2, Math.round(Math.log2(Math.max(1, N)))); return 1 + .12 * Math.exp(-(((N - q) / (.02 * q)) ** 2)); };      // wie netjes een lus uitknipt krijgt gelijk
  const p = pieken(O, fps, .3, .05), pl = p.filter(x => x < nL), pg = pl.reduce((s, x) => s + O[x], 0) || 1;
  const raster = (b, f) => { const q = 15 / b * fps; let s = 0; for (const x of pl) { const u = (x - f) / q, d = Math.abs(u - Math.round(u)); s += O[x] * Math.exp(-((d / .13) ** 2)); } return .55 + .45 * s / pg; };      // vallen alle aanslagen op de zestienden? Een gepunt ritme lijkt anders op een trager tempo
  const voorop = (b, f) => { const P = 60 / b * fps, af = x => { const u = (((x - f) % P) + P) % P; return Math.min(u, P - u) / P; }; return (pl.length && af(pl[0]) < .07 ? 1.22 : 1) * (lus(b) > 1.06 && af(0) < .06 ? 1.06 : 1); };      // je knipt meestal zo dat de eerste klap op de tel valt
  let best = { s: -9 }; const zoek = (van, tot, stap, fs) => { for (let b = van; b <= tot; b += stap) { const P = 60 / b * fps, w = lus(b); for (let f = 0; f < P; f += fs) { const s0 = score(b, f), s = s0 <= 0 ? s0 : s0 * w * raster(b, f) * voorop(b, f); if (s > best.s) best = { s, b, f }; } } };
  if (len > 60 / 112 * 1.8) { zoek(78, 160, .5, 2); if (best.b) zoek(best.b - .6, best.b + .6, .04, 1); }
  const eerste = p.length ? p[0] / fps : 0, tellen = len * (best.b || bpm) / 60;
  if (best.s > 1 && tellen >= 1.8 && p.filter(x => x < nL).length >= Math.max(3, tellen * .6)) {      // er zit een beat in
    const P = 60 / best.b; let a = best.f / fps; 
    while (a > P * .97) a -= P; const over = len - a; let N = Math.pow(2, Math.floor(Math.log2(Math.max(1, over / P + .12)))); N = Math.min(32, N); if (maten) N = Math.max(4, Math.floor((over / P + .15) / 4) * 4);      // intro en outro: hele maten, zo lang als het past
    let d = 1e9, c = 0; for (const x of p) { const y = Math.abs(x / fps - a); if (y < d) { d = y; c = x / fps; } } if (d < .04) a = c;      // precies op de aanslag
    return { beat: true, bpm: best.b, a: Math.max(0, a - .004), dur: N * P, tellen: N, score: best.s, D };
  }
  // geen vast ritme (stem, klank): begint op de tel en houdt zijn eigen snelheid, tenzij de lengte bijna past
  let e = nL - 1; while (e > 0 && heel[e] < mh * .05) e--; const a = Math.max(0, eerste - .004), echt = Math.max(.05, e / fps - a), t = echt * bpm / 60; let N = Math.pow(2, Math.round(Math.log2(t)));
  if (N < .25) N = .25; if (Math.abs(t / N - 1) > .1 || t < 1) N = Math.pow(2, Math.ceil(Math.log2(Math.max(1, t) - .02))); N = Math.min(32, Math.max(1, N));
  const past = Math.abs(t / N - 1) <= .1; return { beat: false, bpm: past ? N / echt * 60 : bpm, a, dur: past ? echt : Math.min(N * 60 / bpm, D - a), tellen: N, past, score: best.s, D };
}
function rekStuk(ch, i0, i1, out, o0, o1, sr) {      // van i0..i1 naar o0..o1 zonder toonverandering
  const M = o1 - o0, N = i1 - i0; if (M <= 0 || N <= 0) return; const r = N / M, W = Math.max(256, Math.round(sr * .042) & ~1), H = W >> 1, Z = Math.round(sr * .011), n = ch[0].length;
  const doe = (src, dst, len, inn) => { for (let c = 0; c < ch.length; c++) { const x = ch[c], y = out[c]; for (let k = 0; k < len; k++) { const q = src + k, z = dst + k; if (z >= o1 || q >= n || q < 0) continue; const w = k < H ? (inn ? .5 - .5 * Math.cos(Math.PI * k / H) : 1) : .5 + .5 * Math.cos(Math.PI * (k - H) / H); y[z] += x[q] * w; } } };
  if (Math.abs(r - 1) < .002) { for (let c = 0; c < ch.length; c++) for (let k = 0; k < M && i0 + k < n; k++) out[c][o0 + k] += ch[c][i0 + k]; return; }
  let vorig = i0; doe(i0, o0, W, false);
  for (let o = o0 + H; o < o1; o += H) {
    const doel = i0 + (o - o0) * r, volg = vorig + H; let bs = -1e9, bi = Math.round(doel);      // het stukje kiezen dat het best op het vorige aansluit
    const lo = Math.max(i0, Math.round(doel) - Z), hi = Math.min(n - H - 1, Math.round(doel) + Z);
    for (let q = lo; q <= hi; q += 8) { let s = 0, e = 1e-6; for (let k = 0; k < H; k += 6) { const a = ch[0][q + k], b = ch[0][volg + k] || 0; s += a * b; e += a * a; } s /= Math.sqrt(e); if (s > bs) { bs = s; bi = q; } }
    const m = bi; for (let q = Math.max(lo, m - 7); q <= Math.min(hi, m + 7); q++) { let s = 0, e = 1e-6; for (let k = 0; k < H; k += 3) { const a = ch[0][q + k], b = ch[0][volg + k] || 0; s += a * b; e += a * a; } s /= Math.sqrt(e); if (s > bs) { bs = s; bi = q; } }
    doe(bi, o, W, true); vorig = bi;
  }
}
function rek({ ch, sr, a, dur, uit }) {     // a en dur in seconden binnen ch, uit = gewenste lengte in samples
  const i0 = Math.round(a * sr), N = Math.round(dur * sr), r = uit / N, out = ch.map(() => new Float32Array(uit)), deel = ch.map(c => c.subarray(i0, Math.min(c.length, i0 + N))), voor = Math.round(.003 * sr);
  const { O, fps } = aanslagen(deel, sr), k = [0]; if (Math.abs(r - 1) >= .002) for (const p of pieken(O, fps, .28, .045)) { const x = Math.max(0, Math.round(p / fps * sr) - voor); if (x - k[k.length - 1] > .06 * sr && N - x > .03 * sr) k.push(x); }
  k.push(N); const F = Math.round(.002 * sr);
  for (let j = 0; j < k.length - 1; j++) {
    const o0 = Math.round(k[j] * r), o1 = j === k.length - 2 ? uit : Math.min(uit, Math.round(k[j + 1] * r) + F), tmp = ch.map(() => new Float32Array(o1 - o0)); rekStuk(ch, i0 + k[j], i0 + k[j] + Math.round((o1 - o0) / r), tmp, 0, o1 - o0, sr);
    for (let c = 0; c < ch.length; c++) for (let i = 0, n = o1 - o0; i < n; i++) { let g = 1; if (j && i < F) g = i / F; if (i >= n - F) g *= (n - i) / F; out[c][o0 + i] += tmp[c][i] * g; }
  }
  let s = 0, top = 0, n = 0; for (const c of out) for (let i = 0; i < c.length; i += 3) { const v = Math.abs(c[i]); if (v > top) top = v; } for (const c of out) for (let i = 0; i < c.length; i += 3) if (Math.abs(c[i]) > top * .04) { s += c[i] * c[i]; n++; }
  return { out, rms: Math.sqrt(s / (n || 1)), top };
}
if (typeof document === 'undefined') onmessage = e => { const { id, taak, ...r } = e.data; try { if (taak === 'meet' || taak === 'luister') postMessage({ id, uit: taak === 'meet' ? meet(r) : luister(r) }); else { const u = taak === 'stem' ? stemFijn(r) : taak === 'tel' ? opDeTel(r) : rek(r); postMessage({ id, uit: u }, u.out.map(c => c.buffer)); } } catch (f) { postMessage({ id, fout: String(f) }); } };

/* elke lettergreep naar de dichtstbijzijnde stap van de beat trekken. sterk 0..1; wat te ver zou moeten rekken blijft zoals het is */
function opDeTel({ ch, sr, klank, bpm, sterk }) {
  const N = ch[0].length, st = 15 / bpm, van = [0], naar = [0], F = Math.round(.004 * sr), voor = Math.round(.006 * sr), nieuw = [];
  for (const a of klank) { const b = a + (Math.round(a / st) * st - a) * sterk, i = Math.max(0, Math.round(a * sr) - voor), o = Math.max(0, Math.round(b * sr) - voor), pi = van[van.length - 1], po = naar[naar.length - 1], r = (o - po) / Math.max(1, i - pi); if (i < .03 * sr) { nieuw.push(a); continue; } if (i - pi > .07 * sr && r > .6 && r < 1.65 && N - i > .04 * sr) { van.push(i); naar.push(o); nieuw.push(b); } else nieuw.push(po / sr + (a - pi / sr)); }
  const uit = naar[naar.length - 1] + N - van[van.length - 1]; van.push(N); naar.push(uit); const out = ch.map(() => new Float32Array(uit));
  for (let j = 0; j < van.length - 1; j++) {
    const n = Math.min(uit, naar[j + 1] + F) - naar[j], tmp = ch.map(() => new Float32Array(n)); rekStuk(ch, van[j], Math.min(N, van[j + 1] + F), tmp, 0, n, sr);
    for (let c = 0; c < ch.length; c++) for (let i = 0; i < n; i++) { let g = 1; if (j && i < F) g = i / F; if (j < van.length - 2 && i >= n - F) g *= (n - i) / F; out[c][naar[j] + i] += tmp[c][i] * g; }
  }
  return { out, klank: nieuw };
}

/* ---------- de vocal: autotune met behoud van de eigen stemkleur (PSOLA), en gelijkmatig hard ---------- */
function toonhoogte(x, sr) {             // grondtoon per 10 ms, 0 = geen toon
  const D = 4, s2 = sr / D, n = Math.floor(x.length / D), y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = (x[i * D] + x[i * D + 1] + x[i * D + 2] + x[i * D + 3]) / 4;
  const lo = Math.floor(s2 / 600), hi = Math.ceil(s2 / 70), W = hi * 2, hop = s2 / 100, m = Math.max(1, Math.floor(n / hop)), F = new Float32Array(m); let top = 0; const E = new Float32Array(m);
  for (let k = 0; k < m; k++) { const a = Math.round(k * hop); let e = 0; for (let i = a; i < Math.min(n, a + hop); i++) e += y[i] * y[i]; E[k] = Math.sqrt(e / hop); top = Math.max(top, E[k]); }
  const R = new Float32Array(hi + 2);
  for (let k = 0; k < m; k++) {
    if (E[k] < top * .06) continue; const a = Math.max(0, Math.min(n - W - hi - 2, Math.round(k * hop - W / 2))); if (a + W + hi + 1 >= n) continue; let best = 0;
    for (let l = lo; l <= hi + 1; l++) { let s = 0, p = 1e-9; for (let i = a, e = a + W; i < e; i += 2) { const u = y[i], v = y[i + l]; s += u * v; p += u * u + v * v; } R[l] = 2 * s / p; if (l <= hi && R[l] > best) best = R[l]; }
    if (best < .55) continue; for (let l = lo + 1; l <= hi; l++) if (R[l] > best * .88 && R[l] >= R[l - 1] && R[l] >= R[l + 1]) { const q = R[l - 1] - 2 * R[l] + R[l + 1], u = q ? .5 * (R[l - 1] - R[l + 1]) / q : 0; F[k] = s2 / (l + u); break; }
  }
  const G = F.slice(); for (let k = 2; k < m - 2; k++) { const w = [F[k - 2], F[k - 1], F[k], F[k + 1], F[k + 2]].sort((a, b) => a - b); G[k] = w[2]; } return G;
}
function stemFijn({ ch, sr, tune, toon, root, scale }) {
  const n = ch[0].length, x = new Float32Array(n), k = Math.exp(-2 * Math.PI * 85 / sr); let a1 = 0, b1 = 0, a2 = 0, b2 = 0;
  for (let i = 0; i < n; i++) { let v = 0; for (const c of ch) v += c[i]; v /= ch.length; b1 = k * (b1 + v - a1); a1 = v; b2 = k * (b2 + b1 - a2); a2 = b1; x[i] = b2; }      // gerommel onderin weg
  const F = toonhoogte(x, sr), hop = sr / 100, C = new Float32Array(F.length).fill(1), wis = new Set(scale.map(s => ((s + root) % 12 + 12) % 12)); let noot = null, glij = 0;
  for (let i = 0; i < F.length; i++) {
    if (!F[i]) { noot = null; continue; } const m = 69 + 12 * Math.log2(F[i] / 440); let b = null; for (let q = Math.floor(m) - 3; q <= m + 4; q++) if (wis.has((q % 12 + 12) % 12) && (b === null || Math.abs(q - m) < Math.abs(b - m))) b = q;
    if (noot === null) glij = b - m; if (noot === null || Math.abs(m - noot) > Math.abs(m - b) + .35) noot = b;      // niet heen en weer springen tussen twee noten
    glij += (noot - m - glij) * (.08 + .92 * tune * tune); C[i] = Math.pow(2, (glij * Math.min(1, tune * 1.15) + toon) / 12);
  }
  let y = x; if (tune > .01 || toon) {
    const M = []; let p = 0; while (p < n) { const f = F[Math.min(F.length - 1, Math.floor(p / hop))]; if (f) { const T = sr / f; let q = Math.round(p), top = -1e9; const van = Math.max(M.length ? M[M.length - 1].p + T * .6 : 0, p - T * .3), tot = Math.min(n - 1, p + T * .3); for (let i = Math.ceil(van); i <= tot; i++) if (x[i] > top) { top = x[i]; q = i; } M.push({ p: q, T, v: 1, c: C[Math.min(C.length - 1, Math.floor(q / hop))] }); p = Math.max(q, p - T * .3) + T; } else { M.push({ p: Math.round(p), T: sr * .006, v: 0, c: 1 }); p += sr * .006; } }
    y = new Float32Array(n); let q = 0, j = 0; while (q < n) { while (j < M.length - 1 && Math.abs(M[j + 1].p - q) <= Math.abs(M[j].p - q)) j++; const g = M[j], L = Math.round(g.T), o = Math.round(q), st = g.v ? g.T / g.c : g.T, w = Math.min(1, Math.sqrt(st / g.T)); for (let i = -L; i <= L; i++) { const z = o + i, s = g.p + i; if (z >= 0 && z < n && s >= 0 && s < n) y[z] += x[s] * w * (.5 + .5 * Math.cos(Math.PI * i / L)); } q += Math.max(8, st); }
  }
  let env = 0, top = 1e-6; for (const v of y) top = Math.max(top, Math.abs(v)); const at = Math.exp(-1 / (.004 * sr)), re = Math.exp(-1 / (.14 * sr)), dr = .22; let piek = 1e-6;
  for (let i = 0; i < n; i++) { const v = y[i] / top, a = Math.abs(v); env = a > env ? at * env + (1 - at) * a : re * env + (1 - re) * a; const g = env > dr ? Math.pow(env / dr, -.62) : 1; y[i] = v * g; piek = Math.max(piek, Math.abs(y[i])); }      // zacht en hard dichter bij elkaar
  for (let i = 0; i < n; i++) y[i] *= .9 / piek; const Z = Math.min(n >> 1, Math.round(.006 * sr)); for (let i = 0; i < Z; i++) { y[i] *= i / Z; y[n - 1 - i] *= i / Z; }
  return { out: [y === x ? x.slice() : y], toon: F.reduce((s, f) => s + (f ? 1 : 0), 0) / F.length };
}

/* ---------- wat zit er in het sample? per stap van de maat hoeveel aanslag laag, midden en hoog, en in welke toonsoort het staat ---------- */
function luister({ ch, sr, dur, stappen, beat }) {
  const n = Math.min(ch[0].length, Math.round(dur * sr)), x = new Float32Array(n); for (const c of ch) for (let i = 0; i < n; i++) x[i] += c[i] / ch.length;
  const st = n / stappen, B = { laag: new Float32Array(16), midden: new Float32Array(16), hoog: new Float32Array(16) }, kl = 1 - Math.exp(-2 * Math.PI * 160 / sr), kh = 1 - Math.exp(-2 * Math.PI * 5000 / sr), Q = Math.max(16, Math.round(sr * .012)), m = Math.ceil(n / Q), E = [0, 1, 2].map(() => new Float32Array(m)); let l1 = 0, l2 = 0, h1 = 0;
  for (let i = 0; i < n; i++) { const v = x[i]; l1 += kl * (v - l1); l2 += kl * (l1 - l2); h1 += kh * (v - h1); const q = i / Q | 0, h = v - h1, mid = h1 - l2; E[0][q] += l2 * l2; E[1][q] += mid * mid; E[2][q] += h * h; }
  Object.values(B).forEach((b, k) => { const e = E[k].map(v => Math.sqrt(v / Q)); let som = 0, top = 0; for (const v of e) top = Math.max(top, v); for (let s = 0; s < stappen; s++) { const p = s * st / Q | 0; let voor = 0, na = 0; for (let j = 1; j <= 3; j++) voor += (e[(p - j + m) % m] || 0) / 3; for (let j = 0; j < 4; j++) na = Math.max(na, e[(p + j) % m] || 0); const d = Math.max(0, na - voor * 1.25); b[s % 16] += d; } top = 0; for (const v of b) top = Math.max(top, v); som = Math.max(...E.map(z => Math.sqrt(z.reduce((a, v) => a + v, 0) / n))); const eigen = Math.sqrt(E[k].reduce((a, v) => a + v, 0) / n), telt = eigen > som * .06; for (let s = 0; s < 16; s++) b[s] = telt && top ? b[s] / top : 0; });
  // toonsoort: hoeveel van elke toon, vergeleken met het vaste profiel van mineur en majeur
  const D = Math.max(1, Math.round(sr / 11025)), s2 = sr / D, z = new Float32Array(Math.floor(n / D)); for (let i = 0; i < z.length; i++) { let v = 0; for (let j = 0; j < D; j++) v += x[i * D + j]; z[i] = v / D; }
  const W = Math.min(4096, z.length), C = new Float64Array(12), hops = z.length <= W ? 1 : Math.min(28, Math.ceil((z.length - W) / 2048) + 1);
  if (W > 1024) for (let q = 0; q < hops; q++) { const a = hops < 2 ? 0 : Math.round(q * (z.length - W) / (hops - 1)), P = []; for (let k = 40; k < 85; k++) { const c = 2 * Math.cos(2 * Math.PI * 440 * Math.pow(2, (k - 69) / 12) / s2); let u = 0, v = 0; for (let i = 0; i < W; i++) { const y = z[a + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / W)) + c * u - v; v = u; u = y; } P.push(Math.sqrt(Math.max(0, u * u + v * v - c * u * v))); }
    P.forEach((v, i) => { if (v > (P[i - 1] || 0) && v > (P[i + 1] || 0)) C[(i + 40) % 12] += v; }); }      // alleen echte toppen, geen ruis
  const MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17], MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], corr = (p, r) => { const a = [...C], ma = a.reduce((s, v) => s + v, 0) / 12, mp = p.reduce((s, v) => s + v, 0) / 12; let t = 0, u = 1e-12, w = 1e-12; for (let i = 0; i < 12; i++) { const g = a[(i + r) % 12] - ma, h = p[i] - mp; t += g * h; u += g * g; w += h * h; } return t / Math.sqrt(u * w); };
  let best = { s: 0, pc: null }; for (let r = 0; r < 12; r++) { const a = corr(MIN, r), b = corr(MAJ, r); if (a > best.s) best = { s: a, pc: r, mineur: true }; if (b > best.s) best = { s: b, pc: (r + 9) % 12, mineur: false }; }      // majeur: de bas neemt de mineur die erbij hoort, dezelfde tonen
  return { beat: !!beat, laag: [...B.laag], midden: [...B.midden], hoog: [...B.hoog], pc: best.s > .66 ? best.pc : null, zeker: best.s, mineur: best.mineur };
}
