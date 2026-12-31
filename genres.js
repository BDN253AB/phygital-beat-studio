/* Negen stijlen in een machine: de vier van de sliert, met groove, bounce en schranz uit de schranz-versie en hardstyle, breakcore en terror uit de terror-versie.
   Alles wordt hier uitgerekend, er zit geen bestaande muziek in. */
'use strict';
(() => {
  const { DIRS, DIR_ORDER, STYLE, SWEET, FILLS, C } = BOUWER.kit;
  DIR_ORDER.splice(0, 9, 'downtempo', 'reggaeton', 'groove', 'bounce', 'schranz', 'drill', 'hardstyle', 'breakcore', 'terror');
  for (const g of ['groove', 'bounce', 'hardstyle', 'breakcore', 'terror']) DIRS[g] = JSON.parse(JSON.stringify(DIRS.schranz));
  const zet = (g, o, pat) => { Object.assign(DIRS[g], o); for (const k in pat) DIRS[g].pat[k] = [pat[k], pat[k], pat[k]]; };

  // groove: rollende trommels die om een droge stamp heen draaien, alles duwt naar voren
  zet('groove', { name: 'Groove', bpms: [135, 140, 145], bpm: 140, root: 33, prog: [0, 0, 0, 0], swing: .1, kick: { f0: 190, f1: 49, sw: .035, dec: .27, drive: .38 }, bass: 'roll', snare: 'clap', hatKind: 'shaker', hatF: 8200, hatG: 1.1, perc: 'c', pad: 'dark', stab: 'stab', lead: 'pluck', scale: [0, 3, 5, 7, 10], chord: [0, 3, 7, 10] }, {
    kick: 'x...x...x...x...', klap: '....x..o....x...', tik: 'x.Oxx.Oxx.Oxx.Ox', bas: '..xx.xx...xx.xxn', perc: 'h.ch..hcc.h.ch.t', akkoord: '...s......s.....' });
  DIRS.groove.mel = ['0..0..3...2.0...', '0..0..3...2.0...', '0..0..3...2.0...']; SWEET.groove = [0, 3, 7, 10]; FILLS.groove = ['tom', 'gap', 'tom', 'roll'];

  // bounce: de bas springt precies tussen de stampen op, met een vrolijk vals deuntje erover
  zet('bounce', { name: 'Bounce', bpms: [145, 150, 155], bpm: 150, root: 31, prog: [0, 0, -4, -2], swing: 0, kick: { f0: 230, f1: 50, sw: .032, dec: .24, drive: .5 }, bass: 'donk', snare: 'clap', hatKind: 'crack', hatF: 9200, hatG: .9, perc: 'w', pad: 'stab', stab: 'keys', lead: 'glide', scale: [0, 2, 3, 5, 7, 8, 10], chord: [0, 3, 7, 12] }, {
    kick: 'x...x...x...x...', klap: '....x.......x..o', tik: '..O...O...O..xO.', bas: '..x...X...x..xX.', perc: 'w..w..w...w.w...', akkoord: '..s...s...s...s.' });
  DIRS.bounce.mel = ['4.4.2.4.5.4.2.0.', '4.4.2.4.5.4.2.0.', '4.4.2.4.5.4.2.0.']; SWEET.bounce = [0, 3, 7, 12]; FILLS.bounce = ['roll', 'hatroll', 'chop', 'gap'];

  // schranz: geen genade. Vervormde stamp, metalen lus, een zaag die niet ophoudt
  zet('schranz', { bpms: [150, 155, 160], bpm: 155, prog: [0, 0, 1, 0], kick: { f0: 240, f1: 45, sw: .035, dec: .33, drive: 1.1 } }, {
    kick: 'x...x...x...x...', klap: '....x.......x...', tik: 'xxXxxxXxxxXxxxXx', bas: '.xxx.xxx.xxx.xxX', perc: 'm.mm.mm.m.mm.mmm', akkoord: '..s..s....s..s..' });
  DIRS.schranz.mel = ['0.0.1.0.0.3.0.1.', '0.0.1.0.0.3.0.1.', '0.0.1.0.0.3.0.1.'];

  // hardstyle: een stamp met een lange zingende staart, en de omgekeerde bas die er telkens tussen aanzwelt
  zet('hardstyle', { name: 'Hardstyle', bpms: [150, 155, 160], bpm: 150, root: 31, prog: [0, 0, -4, -2], swing: 0, kick: { kind: 'staart', f0: 820, f1: 49, hold: .27, drive: 16, mid: 950 }, bass: 'omgekeerd', snare: 'clap', hatKind: 'crack', hatF: 9000, hatG: .75, perc: 'P', pad: 'stab', stab: 'super', lead: 'gil', scale: [0, 2, 3, 5, 7, 8, 10], chord: [0, 3, 7, 12] }, {
    kick: 'x...x...x...x...', klap: '....x.......x...', tik: '..O...O...O...O.', bas: '..x...x...x...x.', perc: 'P.....P...P..P..', akkoord: 's..s..s...s..s..' });
  DIRS.hardstyle.mel = ['0-.0-.2-3-.2-.0.', '0-.0-.2-3-.2-.0.', '0-.0-.2-3-.2-.0.']; SWEET.hardstyle = [0, 3, 7, 12]; FILLS.hardstyle = ['roll', 'gap', 'tom', 'gap'];

  // breakcore: een drumstel door de versnipperaar, een grommende bas en een muziekdoosje dat nergens van weet
  zet('breakcore', { name: 'Breakcore', bpms: [170, 175, 180], bpm: 175, root: 33, prog: [0, 0, 3, -2], swing: 0, kick: { f0: 210, f1: 54, sw: .028, dec: .2, drive: .55 }, bass: 'reese', snare: 'amen', hatKind: 'trash', hatF: 7600, hatG: .8, perc: 'S', pad: 'stab', stab: 'stab', lead: 'bell', scale: [0, 2, 3, 7, 8], chord: [0, 3, 7, 10] }, {
    kick: 'x.x.......xx....', klap: '....x..o.o..x..o', tik: 'x.x.xxx.x.xxx.xO', bas: 'X-----..x--.X---', perc: 'K.HKS.HSKHSKS.RS', akkoord: '...s......s..s..' });
  DIRS.breakcore.mel = ['0.2.4.7.4.2.1...', '0.2.4.7.4.2.1...', '0.2.4.7.4.2.1...']; SWEET.breakcore = [0, 3, 7, 14]; FILLS.breakcore = ['roll', 'hatroll', 'gap', 'roll'];

  // terror: gabber op topsnelheid. De stamp is een muur, de rest is sloopwerk
  zet('terror', { name: 'Terror', bpms: [190, 200, 210], bpm: 200, root: 29, prog: [0, 0, 0, 1], swing: 0, kick: { kind: 'staart', f0: 520, f1: 55, hold: .19, drive: 38, mid: 1900 }, bass: 'muur', snare: 'blik', hatKind: 'metal', hatF: 8800, hatG: .8, perc: 'Z', pad: 'dark', stab: 'stab', lead: 'hoover', scale: [0, 1, 3, 6, 7], chord: [0, 1, 6] }, {
    kick: 'x...x...x...x...', klap: '....x.......x.oo', tik: '..X...X...X...X.', bas: '..xx..xx..xx..xx', perc: 'Z..Z..Z..Z..Z.Z.', akkoord: 's.....s.....s...' });
  DIRS.terror.mel = ['0---3-1-0---6-4-', '0---3-1-0---6-4-', '0---3-1-0---6-4-']; SWEET.terror = [0, 6, 12]; FILLS.terror = ['roll', 'gap', 'roll', 'tom'];

  // hoe de vormen binnen één bel tegen elkaar staan
  DIRS.hardstyle.mix = { kick: .82, bas: .68, klap: 1.9, tik: 1.5, perc: 1.5, akkoord: 1.35 };
  DIRS.breakcore.mix = { kick: 1.7, knal: 1.3, bas: .72, klap: 1.2, perc: 1.15, tik: 1.1, akkoord: 1.4 };
  DIRS.terror.mix = { kick: 1.25, knal: 1.1, bas: 1.25, klap: 1.15, tik: 1.5, akkoord: 1.6 };

  // de kleuren komen uit het werk zelf (vorm.js); hier alleen een begin
  for (const g of ['groove', 'bounce', 'hardstyle', 'breakcore', 'terror']) STYLE[g] = { ...STYLE.schranz, col: { ...STYLE.schranz.col } };
})();
