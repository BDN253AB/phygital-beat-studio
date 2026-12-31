/* De sampler: opnemen (microfoon, line-in, tabblad, scherm), MP3/WAV inladen, inkorten, verdelen en in een pad of stap zetten.
   Er gaat geen geluid naar buiten. Ingeladen bestanden blijven in deze browser staan (plank.js). */
(() => {
'use strict';
const L = window.LIVE, { K, clamp } = L, $ = id => document.getElementById(id), rgb = c => `rgb(${c.map(Math.round)})`;
const cv = $('s-golf'), g = cv.getContext('2d'), tekst = $('s-tekst'), MAX = 60;
let pad = L.padden[0], stroom = null, opname = null, melding = '', meldTot = 0, W = 1, H = 1, bezig = false;
const zeg = (t, s = 5) => { melding = t; meldTot = performance.now() + s * 1000; };

/* ---------- een stuk geluid in een pad ---------- */
function clipVan(buf, naam) {          // pieken vooraf uitrekenen, dan is tekenen licht
  const N = 256, n = Math.ceil(buf.length / N), lo = new Float32Array(n), hi = new Float32Array(n), ch = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i));
  for (let i = 0; i < n; i++) { let a = 0, b = 0; for (const d of ch) for (let j = i * N, e = Math.min(buf.length, j + N); j < e; j++) { const v = d[j]; if (v < a) a = v; if (v > b) b = v; } lo[i] = a; hi[i] = b; }
  let top = .01; for (let i = 0; i < n; i++) top = Math.max(top, hi[i], -lo[i]); return { buf, naam, N, lo, hi, top };
}
const leeg = () => L.sel.type === 'sample' && !L.sel.clip ? L.sel : L.padden.find(s => !s.clip) || (L.sel.type === 'sample' ? L.sel : pad);
/* Waar begint en eindigt het geluid? Kijkt naar de ruisvloer van de opname zelf, en slaat een losse muisklik aan het begin of eind over. */
function rand(clip) {
  const b = clip.buf, sr = b.sampleRate, B = Math.round(sr * .005), ch = [...Array(b.numberOfChannels)].map((_, c) => b.getChannelData(c)), n = Math.floor(b.length / B), E = new Float32Array(n); if (n < 8) return [0, b.duration]; let top = 0;
  for (let i = 0; i < n; i++) { let m = 0; for (const c of ch) { let e = 0; for (let k = i * B; k < (i + 1) * B; k++) e += c[k] * c[k]; m = Math.max(m, e); } E[i] = Math.sqrt(m / B); top = Math.max(top, E[i]); }
  const vloer = Float32Array.from(E).sort()[Math.floor(n * .1)], g = clamp(vloer * 3.2, top * .025, top * .16), groep = [];
  for (let i = 0; i < n; i++) if (E[i] > g) { const l = groep[groep.length - 1]; if (l && i - l[1] < 12) l[1] = i; else groep.push([i, i]); }      // stukken geluid, gaatjes tot 60 ms horen erbij
  if (!groep.length) return [0, b.duration]; const los = x => x[1] - x[0] < 6;
  if (groep.length > 1 && groep[0][0] < 100 && los(groep[0]) && groep[1][0] - groep[0][1] > 50) groep.shift();
  if (groep.length > 1) { const l = groep[groep.length - 1], v = groep[groep.length - 2]; if (n - l[1] < 80 && los(l) && l[0] - v[1] > 50) groep.pop(); }
  let p = Math.max(0, (groep[0][0] - 1) * B); const eind = (groep[0][0] + 1) * B; while (p < eind && !ch.some(c => Math.abs(c[p]) > g)) p++;
  return [Math.max(0, p / sr - .002), Math.min(b.duration, (groep[groep.length - 1][1] + 1) * B / sr + .04)];
}
function bijsnijden(buf) {              // opname: stilte en vertraging gaan er echt af
  const [a, b] = rand(clipVan(buf, '')), sr = buf.sampleRate, i = Math.round(a * sr), n = Math.round(b * sr) - i; if (n < sr * .05) return buf; const uit = K.ac.createBuffer(buf.numberOfChannels, n, sr), F = Math.round(sr * .0015), U = Math.min(n >> 1, Math.round(sr * .02));
  for (let c = 0; c < buf.numberOfChannels; c++) { const x = buf.getChannelData(c).slice(i, i + n); for (let k = 0; k < F; k++) x[k] *= k / F; for (let k = 0; k < U; k++) x[n - 1 - k] *= k / U; uit.copyToChannel(x, c); } return uit;
}
function zetIn(s, clip, a, b) {
  s.mixNr = (s.mixNr || 0) + 1; Object.assign(s, { lus: null, clip, a, b, sl: 1, kies: 0, laatst: null, va: 0, vb: clip.buf.duration }); if (s.auto || !s.pat.some(c => c !== '.')) { s.pat = Array(16).fill('.'); s.pat[0] = '0'; s.auto = true; } else s.pat = s.pat.map(c => c === '.' ? '.' : '0');
  if (clip.buf.duration > 12) { s.va = Math.max(0, a - .5); s.vb = Math.min(clip.buf.duration, a + 8); }
  pad = s; L.kies(s); L.setOn(s, true); L.slaan(s);
}
/* het sample is af: bijgesneden en op tempo gebracht. Staan er nog geen drums, dan vallen hihat, kick, klap en bas vanzelf in */
async function klaar(s) {
  const kort = s.b - s.a < .6, clip = s.clip; if (!kort) await mix(s, false); if (s.clip !== clip) return;
  const val = L.invallen(s, s.lus ? s.lus.M.hoor : null); if (val) zeg((melding ? melding + '. ' : '') + 'Hihat, drums en bas vallen vanzelf in.', 7);
}

/* ---------- inmixen: het sample gelijk laten lopen met de beat ---------- */
let rekker = null, teller = 0; const wacht = new Map();
function vraag(taak, d) { if (!rekker) { rekker = new Worker('rek.js'); rekker.onmessage = e => { const w = wacht.get(e.data.id); wacht.delete(e.data.id); if (w) e.data.fout ? w[1](new Error(e.data.fout)) : w[0](e.data.uit); }; } const id = ++teller; return new Promise((ok, nee) => { wacht.set(id, [ok, nee]); rekker.postMessage({ id, taak, ...d }); }); }
const knip = (buf, a, b) => { const sr = buf.sampleRate, i = Math.max(0, Math.round(a * sr)), j = Math.min(buf.length, Math.round(b * sr)); return [...Array(Math.min(2, buf.numberOfChannels))].map((_, c) => buf.getChannelData(c).slice(i, j)); };
async function mix(s, hoorbaar) {
  const clip = s.clip, b = Math.min(s.b, s.a + 32 * 60 / 80), dit = s.mixNr = (s.mixNr || 0) + 1; if (!clip) return; let a = s.a;
  try {
    const tip = tipMeting(clip); if (tip) a = 0; const M = tip || await vraag('meet', { ch: knip(clip.buf, a, b + .7), sr: clip.buf.sampleRate, len: b - a, bpm: L.T.bpm }); if (s.mixNr !== dit || s.clip !== clip) return; heleLus(clip, M, a + M.a, true);
    if (M.bpm > 162 && M.tellen > 1) { M.bpm /= 2; M.tellen /= 2; } else if (M.bpm < 78) { M.bpm *= 2; M.tellen *= 2; }      // dezelfde beat, in een speelbaar tempo geteld
    const oud = L.T.bpm;
    s.a = a + M.a; s.b = Math.min(clip.buf.duration, s.a + M.dur); if (s.b > s.vb) s.vb = Math.min(clip.buf.duration, s.b + .1); s.va = Math.min(s.va, s.a); s.sl = 1; s.kies = 0;
    if (!s.lus) s.pat = Array(16).fill('0'); s.auto = false; s.lus = { M, stappen: Math.max(4, Math.round(M.tellen * 4)), dur: M.dur, buf: null, vol: 1, van: s.a };
    M.hoor = await vraag('luister', { ch: knip(clip.buf, s.lus.van, s.lus.van + M.dur), sr: clip.buf.sampleRate, dur: M.dur, stappen: s.lus.stappen, beat: M.beat }); if (s.mixNr !== dit || !s.lus) return; const volgt = L.volgSample(s); await rek(s); if (s.mixNr !== dit) return; if (s.laatst && s.laatst.g && !s.loopt) s.laatst.g.gain.setTargetAtTime(0, K.ac.currentTime, .01); const m = M.tellen / 4, maat = m >= 1 ? m + (m === 1 ? ' maat' : ' maten') : M.tellen + (M.tellen === 1 ? ' tel' : ' tellen');
    const f = v => String(Math.round(v * 10) / 10).replace('.', ',');
    zeg(volgt ? `Ingemixt: de beat gaat van ${f(oud)} naar ${f(M.bpm)} bpm, ${maat}` : M.beat ? `Ingemixt: sample van ${f(M.bpm)} naar ${f(L.T.bpm)} bpm, ${maat}` : `Ingemixt: geen vast tempo gehoord, begint op de tel, ${maat}`, 5); if (hoorbaar && L.stil) L.hoor(s);
  } catch (e) { zeg('Inmixen lukt niet met dit stuk.', 6); s.lus = null; }
}
function stem(naar, clip, a, b) {       // ingesproken tekst op een mond: stilte ervoor weg, even hard als de rest
  const ch = knip(clip.buf, a, Math.min(b, a + 20)), sr = clip.buf.sampleRate, B = Math.round(sr * .02), n = Math.floor(ch[0].length / B), E = new Float32Array(n); let top = 0, piek = 0;
  for (let i = 0; i < n; i++) { let e = 0; for (let j = i * B; j < (i + 1) * B; j++) { const v = ch[0][j]; e += v * v; piek = Math.max(piek, Math.abs(v)); } E[i] = Math.sqrt(e / B); top = Math.max(top, E[i]); }
  if (top < .002) { zeg('Hier hoor ik geen stem in.'); return; }
  let i0 = 0, i1 = n - 1; while (E[i0] < top * .12) i0++; while (E[i1] < top * .05) i1--; const van = Math.max(0, i0 * B - Math.round(.012 * sr)), tot = Math.min(ch[0].length, (i1 + 3) * B), F = Math.round(.006 * sr), buf = K.ac.createBuffer(ch.length, tot - van, sr);
  ch.forEach((c, k) => { const d = c.slice(van, tot); for (let i = 0; i < F && i < d.length; i++) { d[i] *= i / F; d[d.length - 1 - i] *= i / F; } buf.copyToChannel(d, k); });
  let som = 0, m = 0; for (const e of E) if (e > top * .15) { som += e * e; m++; } const klank = []; for (let i = i0; i <= i1; i++) if (E[i] > top * .25 && (i === i0 || E[i] > (E[i - 2] || 0) * 1.35) && (!klank.length || (i - i0) * .02 - klank[klank.length - 1] > .11)) klank.push((i - i0) * .02);
  L.stemOp(naar, { buf, klank, vol: Math.min(clamp(.24 / Math.sqrt(som / (m || 1)), .2, 6), 1.2 / piek) }); zeg(naar === 'mond' ? 'Jouw stem zit op de mond. Druk erop, hij begint op de tel.' : 'Deze mond zegt nu jouw tekst, elke keer op de eerste tel.', 5);
}
async function rek(s) {                 // buffer op maat voor dit tempo en deze toonhoogte
  const l = s.lus, bpm = L.T.bpm, toon = s.pitch, f = Math.pow(2, toon / 12), sr = s.clip.buf.sampleRate, uit = Math.round(l.stappen * 15 / bpm * sr * f); if (l.bezig) return; l.bezig = true;
  try { const vast = !l.M.beat && !l.M.past, wens = vast ? Math.round(l.dur * sr * f) : uit, r = await vraag('rek', { ch: knip(s.clip.buf, l.van, l.van + l.dur + .2), sr, a: 0, dur: l.dur, uit: Math.min(wens, uit) }); if (s.lus !== l) return;
    const buf = K.ac.createBuffer(r.out.length, uit, sr); r.out.forEach((c, i) => buf.copyToChannel(c, i)); l.buf = buf; l.bpm = bpm; l.toon = toon; l.vol = Math.min(clamp(.2 / (r.rms || .2), .2, 4), 1.1 / (r.top || 1)); } finally { l.bezig = false; }
}
setInterval(() => { for (const s of [...L.padden, L.deck.intro, L.deck.outro]) if (s && s.lus && s.lus.buf && !s.lus.bezig && (s.lus.bpm !== L.T.bpm || s.lus.toon !== s.pitch)) rek(s).catch(() => {}); }, 120);

/* ---------- bron en opname ---------- */
async function koppel() {
  const w = $('s-bron').value; if (stroom && stroom.wat === w && stroom.s.getAudioTracks().some(t => t.readyState === 'live')) return stroom; los();
  const md = navigator.mediaDevices, puur = { echoCancellation: false, noiseSuppression: false, autoGainControl: false }; let s;
  if (!md) throw Object.assign(new Error(), { eigen: 'Opnemen kan alleen via localhost of https.' });
  if (w === 'tab') {
    s = await md.getDisplayMedia({ video: true, audio: { ...puur, suppressLocalAudioPlayback: false }, systemAudio: 'include' });
    if (!s.getAudioTracks().length) { s.getTracks().forEach(t => t.stop()); throw Object.assign(new Error(), { eigen: 'Er kwam geen geluid mee. Kies opnieuw en zet in het venster "Tabbladaudio delen" aan.' }); }
  } else {
    s = await md.getUserMedia({ audio: { ...puur, ...(w === 'mic' ? {} : { deviceId: { exact: w } }) } });
    apparaten();
  }
  stroom = { wat: w, s, bron: K.ac.createMediaStreamSource(s) }; const dit = stroom;
  s.getAudioTracks()[0].addEventListener('ended', () => { if (stroom === dit) { if (opname) stop(); los(); zeg('De bron is gestopt met delen.'); } });
  $('s-los').hidden = false; return stroom;
}
function los() { if (!stroom) return; stroom.s.getTracks().forEach(t => t.stop()); try { stroom.bron.disconnect(); } catch (e) {} stroom = null; $('s-los').hidden = true; }
async function apparaten() {            // namen van ingangen zijn pas zichtbaar na toestemming
  const sel = $('s-bron'), nu = sel.value, l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.label && !['default', 'communications'].includes(d.deviceId));
  sel.querySelectorAll('[data-in]').forEach(o => o.remove()); const tab = sel.querySelector('[value=tab]');
  for (const d of l) { const o = new Option(d.label, d.deviceId); o.dataset.in = 1; sel.insertBefore(o, tab); } sel.value = nu; if (sel.selectedIndex < 0) sel.value = 'mic'; toonBron();
}
async function start(naar = null) {      // naar = functie die de opname krijgt; zonder: in een pad
  if (bezig) return; bezig = true; const vraag = L.wake();
  try {
    await vraag; const b = await koppel(), ac = K.ac, n = new AudioWorkletNode(ac, 'opname', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' }), stil = ac.createGain(); stil.gain.value = 0;
    opname = { naar, n, stil, b, l: [], r: [], len: 0, piek: 0, t: performance.now() }; const op = opname;
    n.port.onmessage = e => { const [, l, r] = e.data; op.l.push(l); op.r.push(r); op.len += l.length; let m = 0; for (const v of l) if (Math.abs(v) > m) m = Math.abs(v); for (const v of r) if (Math.abs(v) > m) m = Math.abs(v); op.piek = Math.max(op.piek, m); if (op.len > MAX * ac.sampleRate && opname === op) stop(); };
    b.bron.connect(n); n.connect(stil); stil.connect(ac.destination); melding = ''; $('s-neem').classList.add('aan'); $('s-neem').setAttribute('aria-label', 'Stop opname');
  } catch (e) {
    zeg(e.eigen || (e.name === 'NotAllowedError' ? 'Geen toegang. Sta de bron toe in de browser, of kies een andere.' : e.name === 'NotFoundError' ? 'Geen microfoon of line-in gevonden.' : e.name === 'NotSupportedError' || e instanceof TypeError ? 'Deze browser ondersteunt deze bron niet. Probeer Chrome.' : 'Deze bron lukt niet: ' + (e.message || e.name)), 9);
  } finally { bezig = false; }
}
async function stop() {
  const op = opname; if (!op || op.klaar) return; op.klaar = true; await new Promise(r => setTimeout(r, 110));      // het laatste blokje komt net iets later binnen
  op.b.bron.disconnect(op.n); op.n.disconnect(); op.stil.disconnect(); op.n.port.onmessage = null; opname = null; $('s-neem').classList.remove('aan'); $('s-neem').setAttribute('aria-label', 'Opnemen');
  if (!op.len || op.piek < .0015) { zeg('Er kwam geen geluid binnen. Controleer de bron.', 7); return; }
  const buf = K.ac.createBuffer(2, op.len, K.ac.sampleRate); [op.l, op.r].forEach((q, c) => { const d = buf.getChannelData(c); let i = 0; for (const x of q) { d.set(x, i); i += x.length; } });
  const c = clipVan(bijsnijden(buf), 'opname'); if (op.naar) op.naar(c); else { const s = leeg(); zetIn(s, c, 0, c.buf.duration); await klaar(s); }
}
/* Op een telefoon kan een webpagina geen andere app afluisteren. Daar kies je een schermopname: het geluid wordt uit de video gehaald. */
const SOORT = /\.(mp3|wav|m4a|aac|ogg|opus|flac|mp4|m4v|mov|webm|3gp)$/i, isGeluid = f => /^(audio|video)\//.test(f.type) || SOORT.test(f.name), viaApp = !(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) || /Android|iPhone|iPad/i.test(navigator.userAgent), appBron = () => viaApp && $('s-bron').value === 'tab';
const uitNaam = n => { const m = /_(\d+(?:[.,-]\d+)?)bpm_(\d+)maa?te?n?/i.exec(n); return m ? { bpm: +m[1].replace(/[,-]/, '.'), maten: +m[2] } : null; };
/* staan tempo en maten in de bestandsnaam, dan hoeft er niets geraden te worden. Een mp3 heeft een paar honderdsten stilte vooraan, die gaan eraf. Geldt één keer: wat je daarna zelf knipt wordt weer gemeten */
function tipMeting(clip) {
  const t = clip.tip; clip.tip = null; if (!t || !(t.bpm > 40 && t.bpm < 260) || !(t.maten > 0 && t.maten <= 16)) return null; const dur = t.maten * 240 / t.bpm, D = clip.buf.duration, over = D - dur; if (over < -.06 || over > .25) return null;
  let a = 0; if (over > .004) { const e = rand(clip)[0]; a = e < .08 ? Math.min(e, over) : Math.min(.026, over); } return { beat: true, bpm: t.bpm, a, dur: Math.min(dur, D - a), tellen: t.maten * 4, score: 9, D };
}
/* eindigt een ingeladen lus in stilte, dan telt de lengte van het hele bestand: die stilte hoort bij de maat */
function heleLus(clip, M, van, macht) {
  const heel = clip.heel; clip.heel = false; if (!heel || !M.beat || M.score === 9 || clip.buf.duration > 24) return; const t = (clip.buf.duration - van) * M.bpm / 60, N = macht ? Math.pow(2, Math.round(Math.log2(t))) : Math.round(t / 4) * 4;
  if (N > M.tellen && N <= 32 && Math.abs(t / N - 1) < .03) { M.dur = N * 60 / M.bpm; M.tellen = N; }
}
async function lees(f) {
  let q; try { q = await K.ac.decodeAudioData(await f.arrayBuffer()); } catch (e) { throw Object.assign(new Error(), { eigen: /^video/.test(f.type) || /\.(mp4|m4v|mov|webm|3gp)$/i.test(f.name) ? 'Uit deze video kan ik geen geluid halen. Staat geluid opnemen aan bij je schermopname?' : f.name + ' kan niet worden gelezen.' }); }
  const c = clipVan(q, f.name); c.tip = uitNaam(f.name); c.heel = true; let top = 0; for (let i = 0; i < c.hi.length; i++) top = Math.max(top, c.hi[i], -c.lo[i]); if (top < .0015) throw Object.assign(new Error(), { eigen: 'Deze opname is stil. Sommige apps blokkeren hun geluid.' }); return c;
}
async function laad(files) {
  const l = [...files].filter(isGeluid); if (!l.length) { if (![...files].some(f => /\.zip$/i.test(f.name))) zeg('Dit is geen geluid of video.'); return; }
  L.wake(); for (const f of l) { zeg(f.name + ' wordt ingelezen', 60);
    try { const c = await lees(f), [a, b] = rand(c); const s = leeg(); melding = ''; zetIn(s, c, a, b - a > 12 && !c.tip ? a + 8.5 : b); await klaar(s); }      // een heel nummer: begin met een paar maten
    catch (e) { zeg(e.eigen || f.name + ' kan niet worden gelezen.', 8); } }
}

/* ---------- de golfvorm ---------- */
const X = t => (t - pad.va) / (pad.vb - pad.va) * W, Tv = x => pad.va + x / W * (pad.vb - pad.va), BALK = 12;
function teken() {
  requestAnimationFrame(teken); if (L.sel.type === 'sample') pad = L.sel;
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; const w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); const kl = L.werk[L.sleutel(pad)].fel, mid = (H - BALK) / 2;
  if (opname) {                        // tijdens het opnemen: wat er binnenkomt
    const sr = K.ac.sampleRate, zien = sr * 6, vanaf = Math.max(0, opname.len - zien); g.fillStyle = '#ff0050'; let i = 0;
    for (const x of opname.l) { if (i + x.length > vanaf) for (let j = 0; j < x.length; j += 512) { let m = 0; for (let k = j; k < Math.min(x.length, j + 512); k += 4) m = Math.max(m, Math.abs(x[k])); const q = Math.max(1, Math.min(1, m * 1.4) * (mid - 5)); g.fillRect((i + j - vanaf) / zien * W, mid - q, Math.max(1, 512 / zien * W - .5), q * 2); } i += x.length; }
    const s = opname.len / sr; tekst.textContent = s > 1.5 && opname.piek < .0015 ? 'Ik hoor nog niets van deze bron' : ''; knoppen(); return;
  }
  const c = pad.clip;
  tekst.textContent = performance.now() < meldTot && melding ? melding : c ? '' : 'Neem iets op, of sleep een MP3 of WAV hierheen';
  if (c) {
    const sr = c.buf.sampleRate, st = 2, f = (mid - 5) / c.top, xa = X(pad.a), xb = X(pad.b), kleurStuk = i => rgb(pad.sl > 1 ? L.stukKleur(pad, i) : kl[0]), breed = (xb - xa) / pad.sl;
    for (let i = 0; i < pad.sl; i++) if (i === pad.kies || pad.sl === 1) { g.globalAlpha = .2; g.fillStyle = kleurStuk(i); g.fillRect(xa + breed * i, 0, breed, H - BALK); g.globalAlpha = 1; }
    for (let x = 0; x < W; x += st) {
      const t0 = Tv(x), t1 = Tv(x + st); if (t1 <= 0 || t0 >= c.buf.duration) continue; let lo = 0, hi = 0;
      if ((t1 - t0) * sr > c.N) for (let k = Math.max(0, t0 * sr / c.N | 0), e = Math.min(c.lo.length, Math.ceil(t1 * sr / c.N)); k < e; k++) { lo = Math.min(lo, c.lo[k]); hi = Math.max(hi, c.hi[k]); }
      else { const q = c.buf.getChannelData(0); for (let k = Math.max(0, t0 * sr | 0), e = Math.min(q.length, Math.ceil(t1 * sr) + 1); k < e; k++) { lo = Math.min(lo, q[k]); hi = Math.max(hi, q[k]); } }
      const in1 = x >= xa && x < xb; g.fillStyle = in1 ? kleurStuk(clamp(Math.floor((x - xa) / breed), 0, pad.sl - 1)) : '#5d4a72'; g.fillRect(x, mid - hi * f, st - .5, Math.max(1.5, (hi - lo) * f));
    }
    g.fillStyle = '#fff'; for (let i = 1; i < pad.sl; i++) g.fillRect(xa + breed * i - .5, 3, 1.5, H - BALK - 6);
    for (const x of [xa, xb]) { g.fillStyle = '#ffee00'; g.fillRect(x - 1.5, 0, 3, H - BALK); const n = L.deel.narcis; if (n && n.klein) g.drawImage(n.klein, x - 12, mid - 12, 24, 24); }
    const q = pad.laatst, t = K.ac ? K.ac.currentTime : 0; if (q && t >= q.t && t < q.eind) { const u = (t - q.t) / (q.eind - q.t); g.fillStyle = '#fff'; g.fillRect(xa + breed * (q.i + u), 0, 2, H - BALK); }
    const D = c.buf.duration; g.fillStyle = '#2b1740'; g.fillRect(0, H - BALK + 3, W, BALK - 3); g.fillStyle = '#6d4a8f'; g.fillRect(pad.va / D * W, H - BALK + 3, (pad.vb - pad.va) / D * W, BALK - 3); g.fillStyle = '#ffee00'; g.fillRect(pad.a / D * W, H - BALK + 5, Math.max(3, (pad.b - pad.a) / D * W), BALK - 7);
  }
  knoppen();
}
function knoppen() { leidKnop(); const c = !!pad.clip; $('s-hoor').disabled = $('s-maat').disabled = !c; for (const b of $('s-delen').children) { b.disabled = !c; b.classList.toggle('aan', c && +b.dataset.n === pad.sl); b.setAttribute('aria-pressed', c && +b.dataset.n === pad.sl); } }

/* ---------- slepen: randen, stukken, balk ---------- */
let sl = null, stuk = null; const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, MIN = .02;
cv.addEventListener('pointerdown', e => {
  if (!pad.clip || opname) return; const [x, y] = pos(e), xa = X(pad.a), xb = X(pad.b); cv.setPointerCapture(e.pointerId);
  if (y > H - BALK) sl = { k: 'balk', x, a: pad.a, b: pad.b, va: pad.va, vb: pad.vb };
  else if (Math.min(Math.abs(x - xa), Math.abs(x - xb)) < 13) sl = { k: Math.abs(x - xa) < Math.abs(x - xb) ? 'a' : 'b' };
  else if (x > xa && x < xb) { const i = clamp(Math.floor((x - xa) / (xb - xa) * pad.sl), 0, pad.sl - 1); pad.kies = i; sl = { k: 'stuk', i, x, y }; }
  else sl = { k: x < xa ? 'a' : 'b' };
  if (sl.k === 'a' || sl.k === 'b') trek(x);
});
function trek(x) { const t = clamp(Tv(clamp(x, 0, W)), 0, pad.clip.buf.duration); if (sl.k === 'a') pad.a = Math.min(t, pad.b - MIN); else pad.b = Math.max(t, pad.a + MIN); }
cv.addEventListener('pointermove', e => {
  const [x, y] = pos(e); if (!sl) { cv.style.cursor = !pad.clip ? 'default' : y > H - BALK ? 'grab' : Math.min(Math.abs(x - X(pad.a)), Math.abs(x - X(pad.b))) < 13 ? 'ew-resize' : 'pointer'; return; }
  if (sl.k === 'a' || sl.k === 'b') trek(x);
  else if (sl.k === 'balk') { const D = pad.clip.buf.duration, dt = clamp((x - sl.x) / W * D, -sl.a, D - sl.b); pad.a = sl.a + dt; pad.b = sl.b + dt; const br = sl.vb - sl.va; pad.va = clamp(sl.va + dt, 0, D - br); pad.vb = pad.va + br; }
  else if (stuk || Math.hypot(x - sl.x, y - sl.y) > 9) {
    if (!stuk) { stuk = document.createElement('div'); stuk.className = 'sleepstuk'; const im = L.getint('bol', pad.sl > 1 ? L.stukKleur(pad, sl.i) : L.werk[L.sleutel(pad)].fel[0], 72); if (im) stuk.style.backgroundImage = `url(${im.toDataURL()})`; document.body.append(stuk); }
    stuk.style.left = e.clientX + 'px'; stuk.style.top = e.clientY + 'px'; L.sleep(e.clientX, e.clientY, doel(e));
  }
});
function doel(e) { if (y0(e)) return null; const h = L.raak(e.clientX, e.clientY); return h.k === 'pad' && h.p === 'mond' ? h : h.k === 'shape' ? h.s.type === 'sample' || h.s.type === 'stem' ? h : { k: 'cell', g: h.s.g } : h.k === 'stap' || h.k === 'cell' ? h : null; }
const y0 = e => e.clientY > $('sampler').getBoundingClientRect().top;
function einde(e) {
  const s = sl; sl = null; L.sleep(null); if (!s) return; const was = stuk; if (stuk) { stuk.remove(); stuk = null; }
  if (e.type !== 'pointercancel' && s.k !== 'stuk' && pad.lus) { mix(pad); return; } if (e.type === 'pointercancel' || s.k !== 'stuk') return; if (!was) { L.hoor(pad, s.i); return; }
  const h = doel(e); if (!h) return; const len = (pad.b - pad.a) / pad.sl, a = pad.a + len * s.i;
  if (h.k === 'pad' || h.k === 'shape' && h.s.type === 'stem') { if (h.k === 'pad') { BEGIN.vocaal(pad.clip, a, a + len); zeg('Jouw stem zit op de mond, met autotune. Bijregelen kan op de startpagina.', 6); } else stem(h.s, pad.clip, a, a + len); if (!pad.lus && pad.sl === 1) L.setOn(pad, false); return; }
  if (h.k === 'stap' && !pad.lus) { pad.pat[h.i] = s.i.toString(36); pad.auto = false; L.kies(pad); L.setOn(pad, true); if (L.stil) L.hoor(pad, s.i); return; }      // één stap
  if (h.k === 'stap') { pad.pat[h.i] = '0'; return; }
  // op een bel: inmixen. Een heel sample blijft in zijn eigen pad, een los stuk krijgt een lege
  const naar = h.k === 'shape' ? h.s : pad.sl === 1 ? pad : L.padden.find(q => !q.clip); if (!naar) { zeg('Alle pads zijn bezet. Sleep het stuk op een pad om die te vervangen.'); return; }
  if (naar !== pad || pad.sl > 1) zetIn(naar, pad.clip, a, a + len); else { L.kies(pad); L.setOn(pad, true); L.slaan(pad); } mix(naar, true);
}
cv.addEventListener('pointerup', einde); cv.addEventListener('pointercancel', einde);
cv.addEventListener('wheel', e => { e.preventDefault(); if (!pad.clip) return; const D = pad.clip.buf.duration, t = Tv(pos(e)[0]), n = clamp((pad.vb - pad.va) * Math.pow(1.0016, clamp(e.deltaY, -300, 300)), Math.min(D, .06), D), u = pos(e)[0] / W; pad.va = clamp(t - n * u, 0, D - n); pad.vb = pad.va + n; }, { passive: false });

/* ---------- knoppen ---------- */
$('s-neem').onclick = () => { if (opname) stop(); else if (appBron()) { zeg('Kies een schermopname met geluid uit de app.', 8); $('s-bestand').click(); } else start(); };
$('s-los').onclick = () => { if (opname) stop().then(los); else los(); };
/* De keuze staat in #s-bron; de knoppen hier en op de startpagina zetten hem om. Hij blijft bewaard na verversen. */
let invoer = 'mic';
function kies(w) { const s = $('s-bron'); if (![...s.options].some(o => o.value === w)) w = 'mic'; if (opname) return; if (w !== s.value || w === 'tab') los(); s.value = w; if (w !== 'tab') invoer = w; try { localStorage.setItem('phygital-bron', w === 'tab' ? 'tab' : 'mic'); } catch (e) {} toonBron(); }
function toonBron() { const s = $('s-bron'), o = s.selectedOptions[0]; $('s-wissel').textContent = !o || s.value === 'mic' ? 'Microfoon' : s.value === 'tab' ? viaApp ? 'App' : 'Tabblad' : o.text; dispatchEvent(new Event('bron')); }
$('s-wissel').onclick = e => { kies($('s-bron').value === 'tab' ? invoer : 'tab'); e.currentTarget.blur(); };
$('s-laad').onclick = () => $('s-bestand').click();
$('s-bestand').onchange = e => { const l = [...e.target.files]; dispatchEvent(new CustomEvent('ingeladen', { detail: l })); laad(l); e.target.value = ''; };
$('s-hoor').onclick = () => { const b = pad.sl; L.hoor({ ...pad, sl: 1 }); };
$('s-delen').onclick = e => { const n = +e.target.dataset.n; if (!n || !pad.clip) return; const oud = pad.sl; if (pad.lus) { pad.lus = null; pad.auto = true; } pad.sl = n; pad.kies = 0;
  if (pad.auto) pad.pat = Array.from({ length: 16 }, (_, i) => i % (16 / n) ? '.' : (i * n / 16).toString(36)); else pad.pat = pad.pat.map(c => c === '.' ? c : Math.min(n - 1, Math.floor(parseInt(c, 36) * n / oud)).toString(36)); };
const leidKnop = () => { const b = $('s-leid'), w = L.leidt === 'sample' ? 'Sample leidt' : 'Beat leidt'; if (b.textContent !== w) b.textContent = w; $('s-stem').hidden = !L.stemmen; };
$('s-leid').onclick = () => { L.wieLeidt(L.leidt === 'sample' ? 'beat' : 'sample'); leidKnop(); zeg(L.leidt === 'sample' ? 'De beat past zich aan het tempo van het sample aan.' : 'Het sample past zich aan het tempo van de beat aan.', 4); };
$('s-stem').onclick = () => { L.stemmenWeg(); BEGIN.wis('vocal'); };
$('s-maat').onclick = () => { if (!pad.clip) return; const D = pad.clip.buf.duration; pad.b = Math.min(D, pad.a + 240 / L.T.bpm * Math.pow(2, pad.pitch / 12)); if (pad.b > pad.vb) pad.vb = Math.min(D, pad.b + .1); if (pad.lus) mix(pad); };
$('sampler').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail) b.blur(); });      // met de muis: spatie blijft start en stop van de machine
$('sampler').addEventListener('keydown', e => e.stopPropagation());
let diep = 0; const heeft = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', e => { if (heeft(e)) { diep++; document.body.classList.add('bestand'); } });
addEventListener('dragleave', e => { if (heeft(e) && --diep <= 0) { diep = 0; document.body.classList.remove('bestand'); } });
addEventListener('dragover', e => { if (heeft(e)) e.preventDefault(); });
addEventListener('drop', e => { if (!heeft(e)) return; e.preventDefault(); diep = 0; document.body.classList.remove('bestand'); const h = L.raak(e.clientX, e.clientY); if (h.k === 'shape' && h.s.type === 'sample') L.kies(h.s); laad(e.dataTransfer.files); });
if (viaApp) { $('s-bron').querySelector('[value=tab]').text = 'App (schermopname)'; $('s-wissel').title = 'Tik om te wisselen tussen microfoon en app'; }
try { kies(localStorage.getItem('phygital-bron') || 'mic'); } catch (e) { kies('mic'); }
if (navigator.mediaDevices) apparaten().catch(() => {});
window.SAMPLER = { lees, tipMeting, heleLus, isGeluid, viaApp, appBron, kies, zeg, vraag, knip, rek, leeg, mix, klaar, stem, zetIn, leidKnop, clipVan, rand, get melding() { return melding; }, laad, start, stop, los, get pad() { return pad; }, get opname() { return opname; }, get stroom() { return stroom; } };      // om te testen
teken();
})();
