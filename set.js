/* Sets: alles wat je hebt neergezet bewaren en weer openen. Een set is één zip met je opnames als wav en set.json met ritmes, knoppen en knippunten.
   Daarnaast onthoudt de browser vanzelf je laatste opzet. Niets gaat het internet op. */
(() => {
'use strict';
const L = window.LIVE, S = window.SAMPLER, B = window.BEGIN, { K } = L, $ = id => document.getElementById(id), z2 = n => String(n).padStart(2, '0');
const zeg = t => { $('set-staat').textContent = t; if ($('start').hidden) S.zeg(t, 5); };

/* ---------- wav ---------- */
const wavs = new WeakMap();
function wav(buf) {
  let b = wavs.get(buf); if (b) return b; const C = Math.min(2, buf.numberOfChannels), n = buf.length, sr = buf.sampleRate, v = new DataView(new ArrayBuffer(44 + n * C * 2)), t = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  t(0, 'RIFF'); v.setUint32(4, 36 + n * C * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, C, true); v.setUint32(24, sr, true); v.setUint32(28, sr * C * 2, true); v.setUint16(32, C * 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * C * 2, true);
  const ch = [...Array(C)].map((_, c) => buf.getChannelData(c)), uit = new Int16Array(v.buffer, 44); for (let i = 0; i < n; i++) for (let c = 0; c < C; c++) uit[i * C + c] = Math.round(Math.max(-1, Math.min(1, ch[c][i])) * 32767);
  b = new Uint8Array(v.buffer); wavs.set(buf, b); return b;
}
async function unwav(u) {              // eigen wav: exact terug, zonder omrekenen naar een andere samplefrequentie
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength), t = o => String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]);
  if (u.length > 44 && t(0) === 'RIFF' && t(36) === 'data' && v.getUint16(20, true) === 1 && v.getUint16(34, true) === 16) { const C = v.getUint16(22, true), sr = v.getUint32(24, true), n = Math.floor(Math.min(v.getUint32(40, true), u.length - 44) / 2 / C); if (C && C < 3 && n) { const b = K.ac.createBuffer(C, n, sr); for (let c = 0; c < C; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = v.getInt16(44 + (i * C + c) * 2, true) / 32767; } return b; } }
  return K.ac.decodeAudioData(u.slice().buffer);
}

/* ---------- zip ---------- */
const TAB = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = TAB[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(l) {
  const uit = [], mid = []; let pos = 0; const d = new Date(), tijd = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dag = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
  for (const [naam, u] of l) { const nm = new TextEncoder().encode(naam), c = crc(u), kop = (n, sig) => { const v = new DataView(new ArrayBuffer(n)); v.setUint32(0, sig, true); let o = sig === 0x04034b50 ? 4 : 6; if (o === 6) v.setUint16(4, 20, true); for (const x of [20, 0x800, 0, tijd, dag]) { v.setUint16(o, x, true); o += 2; } for (const x of [c, u.length, u.length]) { v.setUint32(o, x, true); o += 4; } v.setUint16(o, nm.length, true); return v; };
    const a = kop(30, 0x04034b50), b = kop(46, 0x02014b50); b.setUint32(42, pos, true); uit.push(a.buffer, nm, u); mid.push(b.buffer, nm); pos += 30 + nm.length + u.length; }
  const n = mid.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, l.length, true); e.setUint16(10, l.length, true); e.setUint32(12, n, true); e.setUint32(16, pos, true); return new Blob([...uit, ...mid, e.buffer], { type: 'application/zip' });
}
async function unzip(blob) {
  const u = new Uint8Array(await blob.arrayBuffer()), v = new DataView(u.buffer), uit = {}; let e = u.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('geen zip');
  let p = v.getUint32(e + 16, true); for (let i = 0, n = v.getUint16(e + 10, true); i < n; i++) {
    const wijze = v.getUint16(p + 10, true), len = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), naam = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), o = v.getUint32(p + 42, true), q = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), d = u.subarray(q, q + len);
    if (!naam.endsWith('/')) uit[naam.split('/').pop()] = wijze ? new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : d; p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  return uit;
}

/* ---------- een set maken ---------- */
const kort = new WeakMap();
function stuk(clip, a, b) {            // van een heel nummer gaat alleen het gebruikte deel mee
  if (clip.buf.duration < 90) return [clip.buf, 0]; const sr = clip.buf.sampleRate, i = Math.max(0, Math.floor((a - 2) * sr)), n = Math.min(clip.buf.length, Math.ceil((b + 4) * sr)) - i, sl = i + '-' + n, w = kort.get(clip.buf); if (w && w.sl === sl) return [w.buf, i / sr];
  const uit = K.ac.createBuffer(clip.buf.numberOfChannels, n, sr); for (let c = 0; c < uit.numberOfChannels; c++) uit.copyToChannel(clip.buf.getChannelData(c).subarray(i, i + n), c); kort.set(clip.buf, { sl, buf: uit }); return [uit, i / sr];
}
function maak() {
  const o = L.run && L.run.neemt && L.opzet ? L.opzet : L.neerzet(), J = { soort: 'phygital-set', versie: 1, stand: o, vakken: {}, pads: {}, stemmen: {} }, F = [];
  for (const [d, v] of Object.entries(B.V)) if (v.clip) { const [b, van] = stuk(v.clip, v.a0, v.b0); F.push([d + '.wav', b]); J.vakken[d] = { naam: v.clip.naam, a: v.a0 - van, b: v.b0 - van }; if (d === 'vocal') Object.assign(J.vakken[d], { fx: { ...v.fx }, eind: { ...v.eind } }); }
  L.padden.forEach((s, i) => { if (!s.clip) return; const [b, van] = stuk(s.clip, Math.min(s.a, s.va), Math.max(s.b, s.vb)), f = `sample-${i + 1}.wav`; F.push([f, b]); J.pads[s.id] = { f, naam: s.clip.naam, a: s.a - van, b: s.b - van, va: s.va - van, vb: s.vb - van, lus: s.lus ? { M: s.lus.M, stappen: s.lus.stappen, dur: s.lus.dur, van: s.lus.van - van } : null }; });
  L.shapes.forEach(s => { if (!s.stem) return; if (s.stem === B.V.vocal.q) { J.stemmen[s.id] = 'vocal'; return; } const f = `stem-${s.g}.wav`; F.push([f, s.stem.buf]); J.stemmen[s.id] = { f, klank: s.stem.klank, vol: s.stem.vol }; });
  return { J, F };
}
/* ---------- een set terugzetten ---------- */
let bezig = false;
async function terug(J, haal) {
  if (J.soort !== 'phygital-set') throw new Error('geen set'); bezig = true;
  try {
    L.wake(); if (L.run) L.run.neemt ? L.naarOpzet() : L.restart(); const geluid = async f => { const u = await haal(f); if (!u) throw new Error('mist ' + f); return unwav(u); };
    const klaar = []; for (const d of ['intro', 'vocal', 'outro']) if (J.vakken[d]) klaar.push([d, await geluid(d + '.wav')]); const pd = []; for (const [id, p] of Object.entries(J.pads)) pd.push([id, p, await geluid(p.f)]); const st = []; for (const [id, q] of Object.entries(J.stemmen || {})) st.push([id, q === 'vocal' ? q : { buf: await geluid(q.f), klank: q.klank, vol: q.vol }]);      // eerst alles lezen: een kapot bestand laat staan wat er stond
    for (const s of L.shapes) { L.setOn(s, false); s.stem = null; if (s.pad) Object.assign(s, { clip: null, lus: null, laatst: null, a: 0, b: 0, sl: 1, kies: 0, auto: true, mixNr: (s.mixNr || 0) + 1, pat: Array(16).fill('.') }); } for (const d in B.V) B.wis(d);
    L.zetNeer(J.stand);
    for (const [d, buf] of klaar) { const q = J.vakken[d]; if (d === 'vocal') { Object.assign(B.V.vocal.fx, q.fx); Object.assign(B.V.vocal.eind, q.eind); B.fxToon(); B.eindToon(); } await B.zet(d, S.clipVan(buf, q.naam), q.a, Math.min(q.b, buf.duration)); L.T.bpm = J.stand.bpm; }
    for (const [id, p, buf] of pd) { const s = L.shapes.find(x => x.id === id); Object.assign(s, { clip: S.clipVan(buf, p.naam), a: p.a, b: Math.min(p.b, buf.duration), va: Math.max(0, p.va), vb: Math.min(p.vb, buf.duration), lus: p.lus ? { ...p.lus, buf: null, vol: 1 } : null }); }
    for (const [id, q] of st) L.shapes.find(x => x.id === id).stem = q === 'vocal' ? B.V.vocal.q : q;
    L.zetNeer(J.stand); for (const [id] of pd) { const s = L.shapes.find(x => x.id === id); if (s.lus) await S.rek(s); } B.begintToon(); S.leidKnop(); vorige = null; onthoud = true;
  } finally { bezig = false; }
}

/* ---------- in de browser onthouden ---------- */
let db = null; const kluis = () => db = db || new Promise((ok, nee) => { const r = indexedDB.open('phygital-sets', 1); r.onupgradeneeded = () => r.result.createObjectStore('sets', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => nee(r.error); });
const doe = async (wijze, f) => { const d = await kluis(); return new Promise((ok, nee) => { const t = d.transaction('sets', wijze), r = f(t.objectStore('sets')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => nee(t.error); }); };
const blobs = new WeakMap(), blob = b => { let x = blobs.get(b); if (!x) blobs.set(b, x = new Blob([wav(b)], { type: 'audio/wav' })); return x; };
const sessie = 'auto-' + Date.now(); let vorige = null, onthoud = false, nr = 0; const nrs = new WeakMap(), nrVan = b => { if (!nrs.has(b)) nrs.set(b, ++nr); return nrs.get(b); };
async function vanzelf() {             // elke paar tellen, alleen als er echt iets veranderd is
  if (bezig || S.opname || !K.ac || Object.values(B.V).some(v => v.bezig)) return; const gevuld = Object.values(B.V).some(v => v.clip) || L.padden.some(s => s.clip); if (!onthoud && !gevuld && !L.run) return; onthoud = true;
  const { J, F } = maak(), s = JSON.stringify(J) + F.map(([n, b]) => n + nrVan(b)).join(); if (s === vorige) return; if (vorige === null && !gevuld && !L.run) { vorige = s; return; }
  try { await doe('readwrite', o => o.put({ id: sessie, auto: true, naam: '', t: Date.now(), J, F: F.map(([n, b]) => [n, blob(b)]) })); vorige = s; const l = (await doe('readonly', o => o.getAll())).filter(x => x.auto).sort((a, b) => b.t - a.t).slice(4); for (const x of l) await doe('readwrite', o => o.delete(x.id)); } catch (e) { vorige = s; }
}
setInterval(vanzelf, 3000); addEventListener('visibilitychange', () => { if (document.hidden) vanzelf(); });
const datum = t => { const d = new Date(t); return `${d.getDate()}-${d.getMonth() + 1} ${z2(d.getHours())}:${z2(d.getMinutes())}`; };
async function lijst() {
  let l = []; try { l = (await doe('readonly', o => o.getAll())).filter(x => x.id !== sessie).sort((a, b) => b.t - a.t); } catch (e) {} const autos = l.filter(x => x.auto).slice(0, 2), eigen = l.filter(x => !x.auto).slice(0, 12);
  $('set-lijst').replaceChildren(...[...autos, ...eigen].map((x, i) => { const w = document.createElement('span'), b = document.createElement('button'), k = document.createElement('button'); b.className = 'naam'; b.textContent = x.auto ? `Verder van ${datum(x.t)}` : `${x.naam || 'Set'} ${datum(x.t)}`; b.onclick = () => openen(() => terug(x.J, async f => { const q = x.F.find(y => y[0] === f); return q && new Uint8Array(await q[1].arrayBuffer()); }), x.naam);
    k.className = 'weg'; k.textContent = '×'; k.setAttribute('aria-label', 'Haal ' + b.textContent + ' uit de lijst'); k.onclick = async () => { if (k.dataset.zeker) { await doe('readwrite', o => o.delete(x.id)); lijst(); } else { k.dataset.zeker = 1; k.textContent = 'Zeker weg?'; setTimeout(() => { delete k.dataset.zeker; k.textContent = '×'; }, 3000); } }; w.append(b, k); return w; }));
}
async function openen(f, naam) { if (bezig) return; zeg('Set wordt geopend'); try { await f(); $('set-naam').value = naam || ''; zeg('Set staat klaar'); } catch (e) { console.warn(e); zeg('Dit is geen set van deze studio, of het bestand is stuk.'); } }
const uitBestand = f => openen(async () => { const z = await unzip(f); if (!z['set.json']) throw new Error('geen set'); await terug(JSON.parse(new TextDecoder().decode(z['set.json'])), async n => z[n]); }, f.name.replace(/^phygital-set-?|(-?\d{4}-\d\d-\d\d_\d{4})?( ?\(\d+\))?\.zip$/g, ''));
async function bewaar() {
  if (bezig) return; L.wake(); const naam = $('set-naam').value.trim(), { J, F } = maak(), d = new Date(), t = `${d.getFullYear()}-${z2(d.getMonth() + 1)}-${z2(d.getDate())}_${z2(d.getHours())}${z2(d.getMinutes())}`, net = naam.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-');
  const b = zip([['set.json', new TextEncoder().encode(JSON.stringify(J, null, 1))], ...F.map(([n, x]) => [n, wav(x)])]), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `phygital-set-${net ? net + '-' : ''}${t}.zip`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); let ook = '';
  try { await doe('readwrite', o => o.put({ id: 'set-' + Date.now(), naam, t: Date.now(), J, F: F.map(([n, x]) => [n, blob(x)]) })); if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); ook = ' Hij staat ook hier in de lijst.'; } catch (e) {} zeg(`Bewaard als ${a.download}.${ook}`); lijst();
}
$('set-bewaar').onclick = bewaar; $('set-open').onclick = () => $('set-bestand').click(); $('set-bestand').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) uitBestand(f); };
$('s-set').onclick = () => { $('set-staat').textContent = ''; B.open(); $('start').scrollTop = 0; lijst(); };
addEventListener('drop', e => { const f = e.dataTransfer && [...e.dataTransfer.files].find(x => /\.zip$/i.test(x.name)); if (!f) return; e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.remove('bestand'); document.querySelectorAll('.vak.op').forEach(x => x.classList.remove('op')); uitBestand(f); }, true);
lijst(); window.SET = { maak, terug, bewaar, uitBestand, zip, unzip, vanzelf, lijst, wav };
})();
