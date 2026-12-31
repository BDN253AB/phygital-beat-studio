/* De startpagina en het spelen ermee: intro, vocal en outro. Alles is optioneel; leeg = de machine zoals hij was.
   Intro en outro worden op hele maten geknipt als er een beat in zit, anders op de eerste en laatste klank. De vocal krijgt autotune in de toonsoort van de beat. */
(() => {
'use strict';
const L = window.LIVE, S = window.SAMPLER, { K, clamp, deck } = L, $ = id => document.getElementById(id), blad = $('start');
const KEUS = { lekker: { tel: .85, tune: .85, toon: 0, ruw: .12, echo: .35, galm: .35 }, hard: { tel: 1, tune: 1, toon: 0, ruw: .5, echo: .5, galm: .2 }, kaal: { tel: 0, tune: 0, toon: 0, ruw: 0, echo: 0, galm: .08 } };
const V = {}; for (const el of document.querySelectorAll('.vak')) V[el.dataset.d] = { d: el.dataset.d, el, cv: el.querySelector('canvas'), staat: el.querySelector('.staat'), clip: null, a: 0, b: 0, nr: 0, bezig: false, klank: 0 };
V.vocal.fx = { ...KEUS.lekker }; V.vocal.eind = { wijze: 'herhaal', n: 1 }; const kort = v => String(Math.round(v * 10) / 10).replace('.', ',');

/* ---------- verwerken ---------- */
async function zet(d, clip, a, b) {
  const v = V[d], nr = ++v.nr; Object.assign(v, { clip, a, b, a0: a, b0: b, bezig: true }); toon(v); v.staat.textContent = 'Wordt geknipt';
  try { d === 'vocal' ? await vocal(v, nr) : await stuk(v, nr); } catch (e) { if (nr === v.nr) { v.staat.textContent = 'Dit stuk lukt niet. Probeer een ander fragment.'; weg(d, true); } } finally { if (nr === v.nr) { v.bezig = false; toon(v); } }
}
async function stuk(v, nr) {
  const { clip, d } = v, sr = clip.buf.sampleRate, a = v.a, b = Math.min(v.b, a + 60), tip = S.tipMeting(clip), M = tip ? { ...tip, a: tip.a - a } : await S.vraag('meet', { ch: S.knip(clip.buf, a, b + .7), sr, len: b - a, bpm: L.T.bpm, maten: true }); if (nr !== v.nr) return; S.heleLus(clip, M, a + M.a, false);
  if (M.beat && M.bpm > 162) { M.bpm /= 2; M.tellen /= 2; } else if (M.beat && M.bpm < 78) { M.bpm *= 2; M.tellen *= 2; }
  const q = { clip, pitch: 0, on: d === 'intro', lus: null };
  if (M.beat && M.tellen >= 2) {
    v.a = a + M.a; v.b = Math.min(clip.buf.duration, v.a + M.dur); q.lus = { M, stappen: Math.round(M.tellen * 4), dur: M.dur, buf: null, vol: 1, van: v.a };
    const volgt = d === 'intro' && L.volgSample(q); await S.rek(q); if (nr !== v.nr) return;
    const m = M.tellen / 4; v.staat.textContent = `${kort(m)} ${m === 1 ? 'maat' : 'maten'}, ${kort(M.bpm)} bpm${volgt ? ', de beat volgt' : Math.abs(M.bpm - L.T.bpm) > .5 ? `, loopt mee op ${kort(L.T.bpm)}` : ''}`;
  } else {                              // geen beat: van de eerste tot de laatste klank, zacht aan de randen
    const ch = S.knip(clip.buf, a, b), n = ch[0].length, B = Math.round(sr * .01); let top = 0; for (const c of ch) for (let i = 0; i < n; i += 2) top = Math.max(top, Math.abs(c[i]));
    const hard = i => ch.some(c => { for (let j = i; j < Math.min(n, i + B); j += 2) if (Math.abs(c[j]) > top * .03) return true; }); let i0 = 0, i1 = n - B; while (i0 < i1 && !hard(i0)) i0 += B; while (i1 > i0 && !hard(i1)) i1 -= B;
    const van = Math.max(0, i0 - Math.round(sr * .008)), tot = Math.min(n, i1 + B * 6), buf = K.ac.createBuffer(ch.length, tot - van, sr), F = Math.round(sr * .006), U = Math.min((tot - van) >> 1, Math.round(sr * .06)); let som = 0, k = 0;
    ch.forEach((c, z) => { const x = c.slice(van, tot); for (let i = 0; i < x.length; i++) { if (Math.abs(x[i]) > top * .05) { som += x[i] * x[i]; k++; } if (i < F) x[i] *= i / F; if (i >= x.length - U) x[i] *= (x.length - 1 - i) / U; } buf.copyToChannel(x, z); });
    q.heel = buf; q.vol = Math.min(clamp(.035 / Math.sqrt(som / (k || 1)), .03, 3), 1.1 / (top || 1)); v.a = a + van / sr; v.b = a + tot / sr; v.staat.textContent = `${kort(buf.duration)} seconden, op de eerste klank geknipt`;
  }
  deck[d] = q;
}
async function vocal(v, nr) {
  const sr = v.clip.buf.sampleRate, t = L.toon(), fx = v.fx; v.sleutel = sleutel(v);
  let ch = S.knip(v.clip.buf, v.a, Math.min(v.b, v.a + 30)); const B = Math.round(sr * .02), n = Math.floor(ch[0].length / B), E = new Float32Array(n); let top = 0;
  for (let i = 0; i < n; i++) { let e = 0; for (let j = i * B; j < (i + 1) * B; j++) e += ch[0][j] ** 2; E[i] = Math.sqrt(e / B); top = Math.max(top, E[i]); }
  if (top < .002) { v.staat.textContent = 'Hier hoor ik geen stem in'; weg('vocal', true); return; }
  let i0 = 0, i1 = n - 1; while (E[i0] < top * .1) i0++; while (E[i1] < top * .05) i1--; const van = Math.max(0, i0 * B - Math.round(.012 * sr)), tot = Math.min(ch[0].length, (i1 + 4) * B); ch = ch.map(c => c.slice(van, tot));
  let r = await S.vraag('stem', { ch, sr, tune: fx.tune, toon: fx.toon, root: t.root, scale: t.scale }); if (nr !== v.nr) return;
  const klank = []; for (let i = i0; i <= i1; i++) if (E[i] > top * .25 && (i === i0 || E[i] > (E[i - 2] || 0) * 1.35) && (!klank.length || (i - i0) * .02 - klank[klank.length - 1] > .11)) klank.push((i - i0) * .02);
  if (klank.length) klank[0] = Math.max(0, klank[0]); let kl = klank; if (fx.tel > .02 && klank.length > 1) { const q = await S.vraag('tel', { ch: r.out, sr, klank, bpm: L.T.bpm, sterk: fx.tel }); if (nr !== v.nr) return; r = { ...r, out: q.out }; kl = q.klank; }
  const buf = K.ac.createBuffer(1, r.out[0].length, sr); buf.copyToChannel(r.out[0], 0);
  v.q = { buf, heel: buf, lus: null, klank: kl, vol: .62, fx: { ...fx } }; v.q.eind = staart(v.q, v.eind); L.zetVocal(v.q); deck.vocal = v.q; v.staat.textContent = `${kort(buf.duration)} seconden${fx.tune > .01 ? r.toon > .12 ? ', autotune in de toonsoort van de beat' : ', geen toon gevonden om te stemmen' : ''}`;
}
/* wat er blijft hangen als de vocal uit is: de laatste n lettergrepen om te herhalen, en een uitgerekte laatste klank om vast te houden */
function staart(q, e) {
  const x = q.buf.getChannelData(0), sr = q.buf.sampleRate, D = q.buf.duration, l = q.klank.filter(o => D - o > .3); let o = l.length ? l[Math.max(0, l.length - e.n)] : Math.max(0, D - .8); if (D - o > 8) o = D - 8;
  { const a = Math.max(0, Math.round((o - .03) * sr)), b = Math.min(x.length, Math.round((o + .09) * sr)); let top = 0; for (let i = a; i < b; i++) top = Math.max(top, Math.abs(x[i])); let i = a; while (i < b && Math.abs(x[i]) < top * .2) i++; o = Math.max(0, i / sr - .002); }
  let z = x.length - 1; while (z > o * sr && Math.abs(x[z]) < .02) z--; const i0 = Math.round(o * sr), n = Math.max(Math.round(.1 * sr), Math.min(x.length, z + Math.round(.03 * sr)) - i0), buf = K.ac.createBuffer(1, n, sr), d = x.slice(i0, i0 + n), F = Math.round(.002 * sr), U = Math.min(n >> 2, Math.round(.03 * sr)); for (let i = 0; i < F; i++) d[i] *= i / F; for (let i = 0; i < U; i++) d[d.length - 1 - i] *= i / U; buf.copyToChannel(d, 0);
  const B = Math.round(.02 * sr), E = []; for (let i = Math.max(0, x.length - 1.4 * sr | 0); i + B < x.length; i += B) { let s = 0; for (let k = 0; k < B; k++) s += x[i + k] ** 2; E.push([i, Math.sqrt(s / B)]); }
  const M = 9; let bi = 0, bs = -1; for (let i = 0; i + M <= E.length; i++) { let m = 1e9, s = 0; for (let k = 0; k < M; k++) { m = Math.min(m, E[i + k][1]); s += E[i + k][1]; } const w = m * 2 + s / M; if (w > bs) { bs = w; bi = i; } }      // het vastste stukje klinker
  const s0 = E.length ? E[bi][0] : 0, sl = Math.min(x.length - s0, M * B), G = Math.min(sl >> 1, Math.round(.1 * sr)), len = Math.round(3 * sr), y = new Float32Array(len), hop = G >> 2; let a = 0, c = 0; for (let p = 0; p + hop <= len; p += hop) { const v = s0 + Math.floor(Math.random() * Math.max(1, sl - G)); for (let i = 0; i < G; i++) y[(p + i) % len] += x[v + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / G)); }
  for (let i = 0; i < sl; i++) a += x[s0 + i] ** 2; for (const v of y) c += v * v; const g = Math.min(4, Math.sqrt(a / sl) / (Math.sqrt(c / len) || 1)); for (let i = 0; i < len; i++) y[i] *= g; const vast = K.ac.createBuffer(1, len, sr); vast.copyToChannel(y, 0);
  return { wijze: e.wijze, buf, vast, van: o };
}
const sleutel = v => { const t = L.toon(); return [v.fx.tune, v.fx.toon, t.root, t.scale, v.fx.tel, v.fx.tel > .02 ? L.T.bpm : 0].join(); };
setInterval(() => { const v = V.vocal; if (v.clip && v.q && !v.bezig && !L.mix && !(L.stuk && L.stuk.soort === 'vocal' && !L.stuk.staartAan) && v.sleutel !== sleutel(v)) { v.bezig = true; vocal(v, ++v.nr).catch(() => {}).finally(() => { v.bezig = false; toon(v); }); } }, 160);      // schuif bewogen of andere bel: opnieuw stemmen
function weg(d, stil) { const v = V[d]; v.nr++; v.clip = v.q = null; v.bezig = false; if (d === 'vocal') L.zetVocal(null); deck[d] = null; if (L.begint === d) L.begint = 'auto'; if (!stil) v.staat.textContent = 'Leeg'; toon(v); }

/* ---------- de vakken ---------- */
function begintToon() { const e = L.eerste() || 'beat'; for (const b of document.querySelectorAll('[data-begint]')) { b.disabled = b.dataset.begint !== 'beat' && !V[b.dataset.begint].clip; b.setAttribute('aria-pressed', b.dataset.begint === e); } }
function eindToon() { for (const b of document.querySelectorAll('[data-eind]')) b.setAttribute('aria-pressed', b.dataset.eind === V.vocal.eind.wijze); $('eind-n').value = V.vocal.eind.n; $('eind-t').textContent = V.vocal.eind.n; }
function eindZet() { const v = V.vocal; eindToon(); if (v.q) v.q.eind = staart(v.q, v.eind); }
document.querySelectorAll('[data-begint]').forEach(b => { b.onclick = () => { L.begint = b.dataset.begint; if (L.run && !L.run.neemt && L.state === 'speelt') { L.stilzetten(); zelfGepauzeerd = false; } begintToon(); }; });      // een andere start gekozen: play begint dan ook echt opnieuw, daarmee
document.querySelectorAll('[data-eind]').forEach(b => { b.onclick = () => { V.vocal.eind.wijze = b.dataset.eind; eindZet(); }; });
function toon(v) {
  const vol = !!v.clip; v.el.classList.toggle('vol', vol); v.el.querySelector('.hoor').disabled = !vol || v.bezig; v.el.querySelector('.weg').disabled = !vol;
  const k = document.querySelector(`#deck [data-d=${v.d}]`); k.classList.toggle('vol', vol); begintToon(); k.title = vol ? `Tik: ${v.d} speelt. Of sleep hem.` : `${v.d}: nog leeg, tik om te vullen`;
}
function teken(v) {
  const c = v.cv, r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
  const op = S.opname; if (op && op.vak === v.d) { const sr = K.ac.sampleRate, z = sr * 6, van = Math.max(0, op.len - z); let i = 0; g.fillStyle = '#ff0050'; for (const x of op.l) { if (i + x.length > van) for (let j = 0; j < x.length; j += 512) { let m = 0; for (let k = j; k < Math.min(x.length, j + 512); k += 4) m = Math.max(m, Math.abs(x[k])); const h = Math.max(1, Math.min(1, m * 1.4) * H * .46); g.fillRect((i + j - van) / z * W, H / 2 - h, Math.max(1, 512 / z * W - .5), h * 2); } i += x.length; } return; }
  const q = v.clip; if (!q) return; const D = q.buf.duration, X = t => t / D * W; g.fillStyle = 'rgba(255,238,0,.16)'; g.fillRect(X(v.a), 0, X(v.b) - X(v.a), H);
  for (let x = 0; x < W; x += 2) { const i = Math.floor(x / W * q.lo.length), e = Math.max(i + 1, Math.floor((x + 2) / W * q.lo.length)); let m = 0; for (let k = i; k < e; k++) m = Math.max(m, q.hi[k] || 0, -(q.lo[k] || 0)); const h = Math.max(1, m / q.top * H * .44), t = x / W * D; g.fillStyle = t >= v.a && t <= v.b ? { intro: '#ff2f8e', vocal: '#ff4a2a', outro: '#8f6bff' }[v.d] : '#5d4a72'; g.fillRect(x, H / 2 - h, 1.6, h * 2); }
  g.fillStyle = '#ffee00'; const n = L.deel.narcis; for (const t of [v.a, v.b]) { g.fillRect(clamp(X(t) - d, 0, W - 2 * d), 0, 2 * d, H); if (n && n.klein) g.drawImage(n.klein, clamp(X(t) - 11 * d, 0, W - 22 * d), H / 2 - 11 * d, 22 * d, 22 * d); }
}
let doelVak = null; const actx = () => L.wake();
for (const v of Object.values(V)) {
  const kn = k => v.el.querySelector('.' + k);
  kn('neem').onclick = async () => { if (!S.opname && S.appBron()) { doelVak = v.d; $('b-bestand').click(); return; } if (S.opname) { const mijn = S.opname.vak === v.d; await S.stop(); if (mijn) return; } L.luister(null); v.staat.textContent = ''; await S.start(c => { zet(v.d, c, 0, c.buf.duration); }); if (S.opname) { S.opname.vak = v.d; } };
  kn('laad').onclick = () => { doelVak = v.d; $('b-bestand').click(); };
  kn('hoor').onclick = () => { if (v.hoort > performance.now()) { L.luister(null); v.hoort = 0; } else { for (const o of Object.values(V)) o.hoort = 0; v.hoort = performance.now() + 1000 * L.luister(v.d === 'vocal' ? v.q : deck[v.d]); } };
  kn('weg').onclick = () => { L.luister(null); v.hoort = 0; weg(v.d); };
  let rand = null; const tijd = e => { const r = v.cv.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1) * v.clip.buf.duration; };
  v.cv.addEventListener('pointerdown', e => { if (!v.clip) return; const t = tijd(e); rand = Math.abs(t - v.a) < Math.abs(t - v.b) ? 'a' : 'b'; v.cv.setPointerCapture(e.pointerId); trek(t); });
  const trek = t => { if (rand === 'a') v.a = Math.min(t, v.b - .1); else v.b = Math.max(t, v.a + .1); }; v.cv.addEventListener('pointermove', e => { if (rand) trek(tijd(e)); });
  const los = () => { if (rand) { rand = null; zet(v.d, v.clip, v.a, v.b); } }; v.cv.addEventListener('pointerup', los); v.cv.addEventListener('pointercancel', los);
  toon(v);
}
async function bestand(d, f) { const v = V[d]; if (!f || !S.isGeluid(f)) { v.staat.textContent = 'Dit is geen geluid of video'; return; } v.staat.textContent = 'Wordt ingelezen'; actx(); try { const c = await S.lees(f), [a, b] = S.rand(c); await zet(d, c, a, b); } catch (e) { v.staat.textContent = e.eigen || 'Dit bestand kan niet worden gelezen'; } }
$('b-bestand').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) dispatchEvent(new CustomEvent('ingeladen', { detail: [f] })); bestand(doelVak, f); };
blad.addEventListener('dragover', e => { e.preventDefault(); const k = e.target.closest('.vak'); for (const v of Object.values(V)) v.el.classList.toggle('op', v.el === k); });
blad.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); document.body.classList.remove('bestand'); const k = e.target.closest('.vak'); for (const v of Object.values(V)) v.el.classList.remove('op'); const l = [...e.dataTransfer.files]; if (k) bestand(k.dataset.d, l[0]); else ['intro', 'vocal', 'outro'].filter(d => !V[d].clip).forEach((d, i) => l[i] && bestand(d, l[i])); });
const fxEl = V.vocal.el.querySelectorAll('[data-f]'), fxToon = () => { for (const i of fxEl) { const f = i.dataset.f, x = V.vocal.fx[f]; i.value = x; i.nextElementSibling.textContent = x === undefined ? '' : f === 'toon' ? (x > 0 ? '+' : '') + x : Math.round(x * 100); } for (const b of V.vocal.el.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', Object.entries(KEUS[b.dataset.k]).every(([k, x]) => V.vocal.fx[k] === x)); };
$('eind-n').oninput = e => { V.vocal.eind.n = +e.target.value; eindZet(); }; eindToon();
for (const i of fxEl) i.oninput = () => { V.vocal.fx[i.dataset.f] = +i.value; fxToon(); };
V.vocal.el.querySelector('.keus').onclick = e => { const k = KEUS[e.target.dataset.k]; if (k) { Object.assign(V.vocal.fx, k); fxToon(); } }; fxToon();

/* ---------- openen en sluiten ---------- */
let zelfGepauzeerd = false; const bron = $('b-bron');
function open(d) { if (L.state === 'klaar' || L.state === 'sluit') return; if (L.run && !L.run.pauze) { L.pauze(); zelfGepauzeerd = true; } toonBron(); blad.hidden = false; if (d) V[d].el.scrollIntoView({ block: 'nearest' }); }
async function dicht() { if (S.opname) await S.stop(); L.luister(null); blad.hidden = true; if (zelfGepauzeerd) { zelfGepauzeerd = false; L.verder(); } document.activeElement && document.activeElement.blur(); }
function toonBron() { bron.replaceChildren(...[...$('s-bron').options].map(o => { const b = document.createElement('button'); b.textContent = o.text; b.dataset.w = o.value; b.setAttribute('aria-pressed', o.value === $('s-bron').value); if (o.value === 'tab') b.title = S.viaApp ? 'Maak een schermopname met geluid in de app en kies die hier' : 'Nog eens tikken: een ander tabblad kiezen bij de volgende opname'; return b; })); }
bron.onclick = e => { const w = e.target.dataset.w; if (w) S.kies(w); }; addEventListener('bron', toonBron);
$('naarbeat').onclick = dicht; blad.addEventListener('keydown', e => { if (e.key === 'Escape') dicht(); e.stopPropagation(); }); open();

/* ---------- in het spel: tikken of slepen ---------- */
let pak = null; const boven = e => e.clientY > $('sampler').getBoundingClientRect().top;
function doel(d, e) { if (boven(e)) return null; const h = L.raak(e.clientX, e.clientY); if (d === 'vocal' && h.k === 'pad' && h.p === 'mond') return h; if (d === 'vocal' && h.k === 'shape' && h.s.deel === 'vocal') return { k: 'pad', p: 'mond' }; return h.k === 'cell' ? h : h.k === 'shape' ? h.s.type === 'sample' ? h : { k: 'cell', g: h.s.g } : null; }
for (const k of $('deck').querySelectorAll('[data-d]')) {
  const d = k.dataset.d; k.addEventListener('pointerdown', e => { if (e.button) return; pak = { d, k, x: e.clientX, y: e.clientY, el: null }; k.setPointerCapture(e.pointerId); if (d === 'vocal' && V.vocal.q && L.run && !(L.stuk && L.stuk.soort === 'vocal')) { pak.t = setTimeout(() => { if (pak && !pak.el) { pak.houdt = true; L.mondTik(true); } }, 200); } });
  k.addEventListener('pointermove', e => { if (!pak || pak.d !== d || !V[d].clip) return; if (!pak.el && Math.hypot(e.clientX - pak.x, e.clientY - pak.y) > 10) { clearTimeout(pak.t); if (pak.houdt) { pak.houdt = false; L.mondUit(); } pak.el = document.createElement('img'); pak.el.src = k.querySelector('img').src; pak.el.className = 'sleepdeel'; document.body.append(pak.el); } if (pak.el) { pak.el.style.left = e.clientX + 'px'; pak.el.style.top = e.clientY + 'px'; L.sleep(e.clientX, e.clientY, doel(d, e)); } });
  const op = e => {
    if (!pak || pak.d !== d) return; const p = pak; pak = null; clearTimeout(p.t); L.sleep(null); if (p.houdt) { L.mondTik(false); return; } if (p.el) p.el.remove(); if (e.type === 'pointercancel') return;
    if (!p.el) { tik(d); return; } const h = doel(d, e), v = V[d]; if (!h) return;
    if (h.k === 'pad') return;
    if (d !== 'vocal' && h.k === 'cell' && L.run && !L.run.pauze) { if (L.laag(d)) S.zeg(L.wil === d ? `${d === 'intro' ? 'De intro' : 'De outro'} komt er op de volgende maat tussendoor.` : 'Toch niet.', 4); else S.zeg('Er loopt al een intro, vocal of outro. Schuif die eerst weg.', 4); return; }
    const s = h.k === 'shape' ? h.s : L.padden.find(q => !q.clip); if (!s) { S.zeg('Alle pads zijn bezet. Sleep hem op een pad om die te vervangen.'); return; } const c = d === 'vocal' ? S.clipVan(v.q.buf, 'vocal') : v.clip; S.zetIn(s, c, d === 'vocal' ? 0 : v.a, d === 'vocal' ? c.buf.duration : v.b); S.mix(s, true);
  };
  k.addEventListener('pointerup', op); k.addEventListener('pointercancel', op); k.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tik(d); } });
}
function tik(d) {
  if (!V[d].clip) { open(d); return; } if (V[d].bezig) return; const loopt = L.stuk;
  if (d === 'vocal') { if (!L.run) L.begin('vocal'); else if (L.run.pauze) L.verder(); else L.mengVloei('vocal'); }
  else if (d === 'intro') { if (!L.run) L.begin('intro'); else if (L.run.pauze) L.verder(); else L.mengVloei('intro'); }
  else if (L.run) L.finish(); else S.zeg('De outro komt erin als de beat loopt, bij de finish.', 4);
}

/* ---------- het vlak waarin je wegfadet en vervormt ---------- */
const vlak = $('o-vlak'), og = vlak.getContext('2d'); let hand = null;
vlak.addEventListener('pointerdown', e => { const s = L.stuk; if (!s) return; vlak.setPointerCapture(e.pointerId); hand = { x: e.clientX, y: e.clientY, f: s.fade, v: s.vorm, t: performance.now(), ver: false }; });
vlak.addEventListener('pointermove', e => { if (!hand || !L.stuk) return; const r = vlak.getBoundingClientRect(), dy = e.clientY - hand.y; if (!hand.ver && Math.abs(dy) < 6) return; hand.ver = true; L.stukHand(L.stuk.fade, hand.v - dy / Math.max(70, r.height), true); });
const laatLos = e => { if (!hand) return; const h = hand; hand = null; if (h.ver) L.stukHand(null, null, false); else if (e.type === 'pointerup') L.stukVanzelf(); }; vlak.addEventListener('pointerup', laatLos); vlak.addEventListener('pointercancel', laatLos);
$('o-klaar').onclick = e => { L.finish(); e.target.blur(); };
/* het mengpaneel: beat, sample, vocal, intro en outro, elk met een schuif en een knop die hem in twee maten in of uit laat faden */
const schuiven = $('schuiven'), SCH = {}, BEELD = { intro: 'handen', vocal: 'lippen', outro: 'ufo' }; let mengOpen = false, vorigStuk = null;
for (const el of schuiven.querySelectorAll('.kan')) {
  const k = el.dataset.s, f = el.querySelector('.schuif'), c = SCH[k] = { el, f, kn: el.querySelector('img'), knop: el.querySelector('button'), x: -1 }; let g = null;
  const kan = () => { if (L.run || k === 'beat' || k === 'sample') return true; S.zeg('Start eerst de beat met het ei, of tik op in.', 4); return false; };
  f.addEventListener('pointerdown', e => { if (e.button || !kan()) return; e.preventDefault(); f.setPointerCapture(e.pointerId); g = { y: e.clientY, x: L.mengStand(k), v: false }; });
  f.addEventListener('pointermove', e => { if (!g) return; if (!g.v && Math.abs(e.clientY - g.y) < 4) return; g.v = true; g.nu = clamp(g.x - (e.clientY - g.y) / Math.max(30, f.clientHeight - 42), 0, 1); L.mengZet(k, g.nu, true); });
  const los = () => { if (!g) return; const q = g; g = null; if (q.v) L.mengZet(k, q.nu, false); }; f.addEventListener('pointerup', los); f.addEventListener('pointercancel', los);
  f.addEventListener('keydown', e => { const d = { ArrowUp: .05, ArrowRight: .05, ArrowDown: -.05, ArrowLeft: -.05 }[e.key]; if (d && kan()) { e.preventDefault(); e.stopPropagation(); L.mengZet(k, clamp(L.mengStand(k) + d, 0, 1), false); } });
  c.knop.onclick = () => { if (!L.mengVloei(k)) S.zeg(k === 'outro' ? 'De outro komt erin als de beat loopt.' : 'Dat kan nu even niet.', 4); c.knop.blur(); };
}
$('s-meng').onclick = e => { mengOpen = !mengOpen; e.currentTarget.blur(); }; $('o-meng').onclick = () => { mengOpen = true; }; $('meng-dicht').onclick = () => { mengOpen = false; };
function schuifStand(s) {
  const G = L.G, tall = G.tall, o = $('overgang'), vol = k => k === 'beat' || (k === 'sample' ? L.padden.some(p => p.clip) : !!V[k].clip), n = Object.keys(SCH).filter(vol).length;
  if (s !== vorigStuk) { if (s && !s.los) mengOpen = true; else if (!s && vorigStuk && !vorigStuk.los) mengOpen = false; vorigStuk = s; }      // op een smal scherm gaan de schuiven open zodra een intro, vocal of outro alleen loopt
  if (o.classList.contains('hoog') !== tall) { o.classList.toggle('hoog', tall); schuiven.classList.toggle('hoog', tall); }
  $('s-meng').hidden = !tall || n < 2; const toon = n > 1 && blad.hidden && L.state !== 'klaar' && (!tall || mengOpen); if (schuiven.hidden === toon) schuiven.hidden = !toon; if (!toon) return;
  if (tall) { if (schuiven.style.left) schuiven.removeAttribute('style'); } else {
    const p = Math.max(...G.pads.map(q => q.x + q.r)), r0 = G.ring.x - G.ring.r * 1.32, w = clamp((r0 - p - 16) / n - 5, 30, 50), y0 = Math.min(...G.slid.map(q => q.y0)), y1 = Math.max(...G.slid.map(q => q.y1)), st = [Math.round((p + r0) / 2) + 'px', Math.round(y0 - 26) + 'px', Math.round(y1 - y0 + 56) + 'px', w + 'px'];
    if (schuiven.style.left !== st[0] || schuiven.style.top !== st[1] || schuiven.style.height !== st[2] || schuiven.style.getPropertyValue('--w') !== st[3]) { [schuiven.style.left, schuiven.style.top, schuiven.style.height] = st; schuiven.style.setProperty('--w', st[3]); }
  }
  for (const [k, c] of Object.entries(SCH)) {
    const z = !vol(k); if (c.el.hidden !== z) c.el.hidden = z; if (z) continue; const x = L.mengStand(k), h = c.f.clientHeight, w = c.f.clientWidth; if (Math.abs(x - c.x) > .002 || h !== c.h || w !== c.w) { c.x = x; c.h = h; c.w = w; c.kn.style.transform = `translateY(${(1 - x) * Math.max(0, h - c.kn.clientHeight)}px)`; c.f.setAttribute('aria-valuenow', Math.round(x * 100)); }
    const d = L.M.doel[k], bezig = k in L.M.doel || !!(s && s.soort === k && s.auto), op = bezig ? d === 1 : x > .5, t = op ? 'uit' : 'in'; if (c.knop.textContent !== t) c.knop.textContent = t; c.el.classList.toggle('bezig', bezig); c.el.classList.toggle('aan', x > .02);
  }
}
function beeld() {
  requestAnimationFrame(beeld); schuifStand(L.stuk); if (!blad.hidden) { for (const v of Object.values(V)) { teken(v); const op = S.opname && S.opname.vak === v.d, b = v.el.querySelector('.neem'), w = op ? 'Stop' : 'Opnemen'; if (b.textContent !== w) b.textContent = w; b.classList.toggle('aan', !!op); const h = v.el.querySelector('.hoor'), z = v.hoort > performance.now() ? 'Stil' : 'Luister'; if (h.textContent !== z) h.textContent = z; if (!v.clip && !op && !v.bezig && !v.staat.textContent) v.staat.textContent = S.melding || 'Leeg'; } return; }
  const s = L.stuk, w = L.wil, aan = !!(s || w === 'outro'), o = $('overgang'); if (o.hidden === aan) o.hidden = !aan; for (const k of $('deck').querySelectorAll('[data-d]')) k.classList.toggle('speelt', !!(s && s.soort === k.dataset.d) || w === k.dataset.d || !!L.M.lagen[k.dataset.d]); if (!aan) return;
  const T = $('o-tekst'), z = s && s.los ? s.auto ? 'Gaat weg' : 'Tussendoor: speelt zichzelf uit. Omhoog is vervormen' : !s || w === 'outro' && s.soort !== 'outro' ? 'De outro komt op de volgende maat' : s.soort === 'vocal' ? s.auto ? 'Vocal gaat weg' : s.in && s.in.size && s.fade < .97 ? 'Schuif de vocal weg als de beat staat' : s.staartAan ? 'Hij blijft hangen. Tik vormen aan of schuif de beat omhoog' : 'Tik vormen aan om ze erin te gooien' : s.soort === 'intro' ? s.auto ? 'Intro gaat weg, de beat komt op' : s.fade > .97 ? 'Schuif de beat omhoog' : 'Omhoog: vervormen. Tik: gaat vanzelf over' : s.def ? 'Laatste stuk' : s.fade > .97 ? 'Outro is weg. Definitief sluit de track af' : 'Omhoog: vervormen'; if (T.textContent !== z) T.textContent = z; $('o-klaar').hidden = !(s && s.soort === 'outro' && !s.def && !s.los);
  const r = vlak.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d); if (vlak.width !== W || vlak.height !== H) { vlak.width = W; vlak.height = H; } og.clearRect(0, 0, W, H); if (!s) return;
  const v = V[s.soort], c = v.clip, kl = { intro: '#ff2f8e', vocal: '#ff4a2a', outro: '#8f6bff' }[s.soort], D = c ? v.b - v.a : 1, kx = W / 2, ky = H - 46 * d - s.vorm * (H - 66 * d), nu = performance.now() / 1000;
  if (c) for (let x = 0; x < W; x += 3 * d) { const t = v.a + x / W * D, i = Math.floor(t / c.buf.duration * c.lo.length), e = Math.max(i + 1, Math.floor((t + D * 3 * d / W) / c.buf.duration * c.lo.length)); let m = 0; for (let k = i; k < e; k++) m = Math.max(m, c.hi[k] || 0, -(c.lo[k] || 0)); const u = 1 - s.fade * .9, h = Math.max(1, m / c.top * H * .42 * u); og.globalAlpha = .85 - s.fade * .5; og.fillStyle = kl; og.fillRect(x, H / 2 - h + Math.sin(x * .05 + nu * 9) * s.vorm * H * .22, 2 * d, h * 2); } og.globalAlpha = 1;
  const im = L.deel[BEELD[s.soort]]; if (im && im.klein) { const h = 46 * d, w2 = h * im.w / im.h; og.save(); og.translate(kx, clamp(ky, h / 2, H - h / 2)); og.rotate(Math.sin(nu * (2 + s.vorm * 14)) * (.08 + s.vorm * .5)); og.scale(1 + s.vorm * .5, 1 - s.vorm * .3); og.drawImage(im.klein, -w2 / 2, -h / 2, w2, h); og.restore(); }
}
window.BEGIN = { V, fxToon, eindToon, begintToon, eindZet, zet, open, dicht, bestand, vocaal: (c, a, b) => zet('vocal', c, a, b), wis: d => weg(d) }; beeld();
})();
