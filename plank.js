/* Mijn samples: wat je inlaadt van je telefoon of computer blijft hier in de browser staan, ook als je de studio sluit. Er gaat niets naar buiten. */
(() => {
'use strict';
const S = window.SAMPLER, B = window.BEGIN, L = window.LIVE, $ = id => document.getElementById(id), kies = $('m-bestand'), staat = $('m-staat'), rek = $('m-lijst');
let db = null, open = null, hoort = 0;
const kluis = () => db = db || new Promise((ok, nee) => { const r = indexedDB.open('phygital-samples', 1); r.onupgradeneeded = () => r.result.createObjectStore('samples', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => nee(r.error); });
const doe = async (wijze, f) => { const d = await kluis(); return new Promise((ok, nee) => { const t = d.transaction('samples', wijze), r = f(t.objectStore('samples')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => nee(t.error); }); };
const zeg = t => { staat.textContent = t; }, alsBestand = x => new File([x.data], x.naam, { type: x.type }), net = n => n.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_\d+(?:[.,-]\d+)?bpm(?:_\d+maa?te?n?)?/i, '').replace(/[_-]+/g, ' ').trim() || n;
async function bewaar(files) {         // geeft terug hoeveel er nieuw op de plank staan
  let n = 0, vol = false; for (const f of files) { if (!S.isGeluid(f) || f.size > 40e6) continue; try { const data = await f.arrayBuffer(); await doe('readwrite', o => o.put({ id: f.name + '|' + f.size, naam: f.name, type: f.type, t: Date.now(), data })); n++; } catch (e) { vol = true; } }
  if (n && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); if (n || vol) lijst(); return vol ? -1 : n;
}
async function laad(files) {
  const zip = files.find(f => /\.zip$/i.test(f.name)); if (zip) { window.SET.uitBestand(zip); files = files.filter(f => f !== zip); if (!files.length) return; }
  const goed = files.filter(S.isGeluid), groot = goed.filter(f => f.size > 40e6).length; if (!goed.length) { zeg('Dit is geen geluid.'); return; } zeg('Wordt ingeladen'); const n = await bewaar(goed);
  zeg(n < 0 ? 'Er past niet meer bij. Haal eerst iets weg.' : (n === 1 ? '1 sample ingeladen. Tik hem aan.' : n ? `${n} samples ingeladen. Tik er een aan.` : '') + (groot ? ' Te groot om te bewaren: boven de 40 MB.' : ''));
}
const stil = () => { if (hoort) { clearTimeout(hoort); hoort = 0; L.luister(null); } };
async function lijst() {
  let l = []; try { l = (await doe('readonly', o => o.getAll())).sort((a, b) => b.t - a.t || a.naam.localeCompare(b.naam)); } catch (e) {}
  const knop = (t, f, k) => { const b = document.createElement('button'); b.textContent = t; if (k) b.className = k; b.onclick = () => f(b); return b; };
  rek.replaceChildren(...l.flatMap(x => {
    const b = knop(net(x.naam), () => { stil(); open = open === x.id ? null : x.id; lijst(); }, 'naam'); b.title = x.naam; b.setAttribute('aria-expanded', open === x.id); if (open !== x.id) return [b];
    const r = document.createElement('div'); r.className = 'keuze'; r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Wat doe je met ' + net(x.naam));
    r.append(knop('Luister', async k => { if (hoort) { stil(); k.textContent = 'Luister'; return; } L.wake(); try { const c = await S.lees(alsBestand(x)); const d = L.luister({ heel: c.buf, vol: Math.min(1, .7 / c.top) }); k.textContent = 'Stil'; hoort = setTimeout(() => { hoort = 0; k.textContent = 'Luister'; }, d * 1000); } catch (e) { zeg(e.eigen || 'Dit bestand kan niet worden gelezen.'); } }),
      knop('In de beat', async () => { stil(); L.wake(); await B.dicht(); S.laad([alsBestand(x)]); }, 'hoofd'),
      ...['intro', 'vocal', 'outro'].map(d => knop(d[0].toUpperCase() + d.slice(1), () => { stil(); zeg(`${net(x.naam)} staat bij ${d}.`); B.bestand(d, alsBestand(x)); })),
      knop('Weg', async k => { if (!k.dataset.zeker) { k.dataset.zeker = 1; k.textContent = 'Zeker weg?'; return; } stil(); await doe('readwrite', o => o.delete(x.id)); open = null; zeg(''); lijst(); }));
    return [b, r];
  }));
}
if (S.viaApp) { $('m-laad').textContent = 'Samples van je telefoon'; for (const id of ['s-bestand', 'b-bestand', 'm-bestand']) $(id).removeAttribute('accept'); }      // zonder filter laat een telefoon al je mappen zien, ook Drive
$('m-laad').onclick = () => kies.click(); kies.onchange = e => { const l = [...e.target.files]; e.target.value = ''; if (l.length) laad(l); };
addEventListener('ingeladen', e => bewaar(e.detail));      // wat je ergens anders inlaadt komt ook op de plank
/* op Android kan de studio zichzelf als app aanbieden */
let vraag = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); vraag = e; $('m-app').hidden = false; }); $('m-app').onclick = async () => { if (!vraag) return; vraag.prompt(); await vraag.userChoice; vraag = null; $('m-app').hidden = true; };
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]app\b/.test(location.search))) navigator.serviceWorker.register('sw.js');
lijst(); window.PLANK = { laad, lijst, bewaar, doe };
})();
