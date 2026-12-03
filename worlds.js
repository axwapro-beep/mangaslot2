// MangaSlot Web – 20 Welten: Bilder mit Ausweichdarstellung, Weltauswahl, Kisten (3 Ränge), Sammlung mit Fragmenten/Stufen,
// Story je Welt, Freischalt-Animationen. Daten: D.decks, D.crates, STORY.chapters; Zustand: st.prog.decks/crates, st.meta.frag/ilvl.
'use strict';

// ---------------- Welten-Helfer ----------------
const DECK = n => (D.decks || [])[Math.max(0, (n | 0) - 1)] || (D.decks || [])[0] || { n: 1, name: 'Welt 1', short: 'Welt 1', colors: { main: '#E53935', accent: '#FFC21A', dark: '#141414' }, start: [] };
const deckState = n => (((st.prog || {}).decks) || []).find(d => d.n === n) || { n, open: n === 1, beaten: false, levels: 0 };
const deckOpen = n => !!deckState(n).open;
const deckCount = () => (D.decks || []).length || 1;
const highestOpen = () => { let b = 1; for (const d of D.decks || []) if (deckOpen(d.n)) b = d.n; return b; };
const pad2 = n => String(n).padStart(2, '0');
const isMainBoss = id => ((BOSS(id) || {}).deck || 0) > 0;
const runDeck = () => (st.hasRun && R() && R().deck) || 1;
function bossOfDeck(n) { const d = DECK(n); return BOSS(d.boss) || { name: d.boss, title: '' }; }
// Figur eines Bosses (nur Hauptbosse haben ein Kapitel; Wächter deck 0 ohne)
function villainOf(bossId) { const b = BOSS(bossId); if (!b || !(b.deck > 0)) return ''; const ch = STORY.chapters[b.deck - 1]; return ch ? ch.villain || b.id : b.id; }
function tauntOf(bossId, k) { const b = BOSS(bossId); if (!b || !(b.deck > 0)) return ''; const t = ((STORY.chapters[b.deck - 1] || {}).taunts) || []; return t.length ? t[Math.abs(k | 0) % t.length] : ''; }
function hexA(hex, a) { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return `rgba(0,0,0,${a})`; const v = parseInt(m[1], 16); return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`; }
const deckVars = d => `--wm:${d.colors.main};--wa:${d.colors.accent};--wd:${d.colors.dark}`;
const rankName = r => ((D.crates && D.crates.ranks && D.crates.ranks[r]) || {}).name || ['Gewöhnlich', 'Episch', 'Legendär'][r] || '';

// ---------------- Bilder: Pfade + Ausweichdarstellung (Weltfarbe + Initialen), solange Bilder fehlen ----------------
const ART_MISSING = new Set(), PH = {};
function initials(name) { const w = String(name || '?').replace(/[^\p{L}\p{N}\s-]/gu, '').split(/[\s-]+/).filter(Boolean); if (!w.length) return '?'; return upper(w.length > 1 ? w[0][0] + w[w.length - 1][0] : w[0].slice(0, 2)); }
function worldOfArt(id) { const x = IDX.symbols[id] || IDX.jokers[id] || IDX.bosses[id]; let n = x && x.deck; if (!n) { const m = /^wb?(\d\d)/.exec(id || ''); n = m ? +m[1] : 1; } return DECK(n); }
function nameOfArt(kind, id) { const x = kind === 'sym' ? SYM(id) : kind === 'joker' ? J(id) : (STORY.characters[id] || BOSS(id) || J(id)); return (x && x.name) || id; }
function phSrc(kind, id) {
  const key = kind + ':' + id; if (PH[key]) return PH[key];
  const d = worldOfArt(id), c = d.colors, ini = esc(initials(nameOfArt(kind, id))), F = `font-family="Bangers,Impact,'Arial Black',sans-serif"`;
  let svg;
  if (kind === 'sym') svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><pattern id="d" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.3" fill="${c.dark}" opacity=".28"/></pattern></defs>
    <rect x="5" y="5" width="90" height="90" rx="16" fill="${c.main}" stroke="#141414" stroke-width="5"/><rect x="5" y="5" width="90" height="90" rx="16" fill="url(#d)"/>
    <circle cx="50" cy="50" r="31" fill="${c.accent}" stroke="#141414" stroke-width="4"/><text x="50" y="63" text-anchor="middle" ${F} font-size="36" fill="#fff" stroke="#141414" stroke-width="3" paint-order="stroke">${ini}</text></svg>`;
  else svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.main}"/><stop offset="1" stop-color="${c.dark}"/></linearGradient></defs>
    <rect x="3" y="3" width="114" height="154" rx="8" fill="url(#g)" stroke="#141414" stroke-width="5"/>
    <g fill="${c.accent}" opacity=".35"><polygon points="60,70 0,10 0,28"/><polygon points="60,70 120,6 120,26"/><polygon points="60,70 0,64 0,80"/><polygon points="60,70 120,56 120,74"/></g>
    <circle cx="60" cy="62" r="24" fill="${c.dark}" stroke="${c.accent}" stroke-width="4"/><path d="M18 132 Q60 78 102 132 Z" fill="${c.dark}" stroke="${c.accent}" stroke-width="4"/>
    <rect x="3" y="118" width="114" height="39" fill="#141414"/><text x="60" y="149" text-anchor="middle" ${F} font-size="30" fill="${c.accent}">${ini}</text></svg>`;
  return PH[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function artPath(kind, id) { return kind === 'sym' ? `art/Symbols/${id}.png` : kind === 'joker' ? `art/Jokers/${id}.png` : charPath(id); }
// Story-Figur: wNNjII → Joker-Bild, wbNN/kiko → Story-Bild
function charPath(art) { return /^w\d\dj\d\d$/.test(art || '') ? `art/Jokers/${art}.png` : `art/Story/${art}.png`; }
function artSrc(kind, id) { const p = artPath(kind, id); return ART_MISSING.has(p) ? phSrc(kind === 'char' && /^w\d\dj/.test(id) ? 'joker' : kind, id) : p; }
const jArt = id => artSrc('joker', id), sArt = id => artSrc('sym', id), cArt = art => artSrc('char', art);
// fehlende Bilder (404) einmal merken und sofort durch die Ausweichdarstellung ersetzen
document.addEventListener('error', e => {
  const t = e.target; if (!t || t.tagName !== 'IMG' || t.dataset.phd) return;
  const m = /art\/(Jokers|Symbols|Story|Icons)\/([^/?#]+)\.png/.exec(t.getAttribute('src') || ''); if (!m) return;
  t.dataset.phd = '1'; ART_MISSING.add(`art/${m[1]}/${m[2]}.png`);
  if (m[1] === 'Icons') { if (m[2] !== 'upg') t.src = 'art/Icons/upg.png'; return; }
  t.src = phSrc(m[1] === 'Symbols' ? 'sym' : m[1] === 'Jokers' ? 'joker' : 'char', m[2]); t.classList.add('ph');
}, true);

// ---------------- Besitz, Fragmente, Stufen (gleich wie im Spielkern) ----------------
function ownsItem(type, id) {
  const unl = (M() && M().unlocked) || [], hash = unl.includes('#' + id);
  if (type === 'joker') { const j = J(id); if (!j) return false; return j.deck > 1 ? deckOpen(j.deck) && hash : j.rar === D.crates.jokerRar ? hash : isOwned(j, unl); }
  const s = SYM(id); if (!s) return false;
  if (s.deck > 1) { const dk = DECK(s.deck); return deckOpen(s.deck) && ((dk.start || []).includes(id) || hash); }
  return isOwned(s, unl);
}
const fragOf = id => Math.max(0, ((M() && M().frag) || {})[id] || 0);
const lvlOf = id => Math.max(0, ((M() && M().ilvl) || {})[id] || 0);
function upCostOf(type, id) {
  const C = D.crates || {}, d = type === 'joker' ? J(id) : SYM(id); if (!d || !C.upCost) return -1;
  const lv = lvlOf(id); if (lv >= C.maxLevel || !ownsItem(type, id)) return -1;
  return Math.round(C.upCost[Math.min(C.upCost.length - 1, lv)] * C.upRar[Math.min(3, Math.max(0, d.rar))]);
}
const pips = lv => { const mx = (D.crates || {}).maxLevel || 5; let s = ''; for (let i = 0; i < mx; i++) s += `<i class="${i < lv ? 'on' : ''}"></i>`; return `<span class="pips" title="Stufe ${lv}/${mx}">${s}</span>`; };

// ---------------- Weltauswahl vor jedem neuen Run ----------------
let lastDeck = +(localStorage.getItem('ms_lastDeck') || 0) || 0, worldSel = 0;
const MODE_NAME = { story: 'Story-Modus', endless: 'Endlosmodus', normal: 'Freies Spiel' };
function needWorldPick() { return (D.decks || []).length > 1 && !!(st.prog && (st.prog.tutDone || (st.prog.decksOpen || 1) > 1)); }
function chooseWorld(mode, go) {
  if (!worldSel || !deckOpen(worldSel)) worldSel = lastDeck && deckOpen(lastDeck) ? lastDeck : highestOpen();
  openPanel('worlds', p => {
    const P = st.prog || {}, beaten = (P.decks || []).filter(d => d.beaten).length;
    p.appendChild(band(MODE_NAME[mode] || 'Neuer Run', 'WELT WÄHLEN', 'Zurück', () => { closePanel(); menu(); }));
    p.appendChild(h('div', 'wsum', `<span><b>${P.decksOpen || 1}</b> / ${deckCount()} Welten offen</span><span><b>${beaten}</b> befreit</span>${tip('Jede Welt hat eigene Symbole, Joker und einen Hauptboss am Ende von Abschnitt 8. Besiegst du ihn, öffnet sich die nächste Welt. Im Shop erscheinen nur Inhalte der gewählten Welt – plus alles, was du aus anderen Welten per Kiste besitzt.', 'Welten')}`));
    const grid = h('div', 'wgrid'); grid.dataset.fit = 'worlds';
    for (const d of D.decks) {
      const s = deckState(d.n), b = bossOfDeck(d.n), prev = d.n > 1 ? DECK(d.n - 1) : null;
      const lv = Math.min(24, s.levels || 0), sel = d.n === worldSel;
      const e = h('div', 'wcard' + (s.open ? '' : ' lock') + (s.beaten ? ' beaten' : '') + (sel ? ' sel' : ''));
      e.setAttribute('style', deckVars(d));
      e.innerHTML = s.open
        ? `<div class="wc-no">${pad2(d.n)}</div><div class="wc-main"><div class="wc-name">${esc(d.short || d.name)}</div><div class="wc-genre">${esc(d.genre)}</div>
           <div class="wc-boss"><img src="${cArt(d.boss)}" alt=""><span>${esc(b.name)}</span></div>
           <div class="wc-prog"><i style="width:${Math.round(lv / 24 * 100)}%"></i></div><div class="wc-lv">${lv}/24 LEVEL</div></div>${s.beaten ? '<span class="wc-stamp">BEFREIT</span>' : ''}`
        : `<div class="wc-no">${pad2(d.n)}</div><div class="wc-main"><div class="wc-name">${esc(d.short || d.name)}</div><div class="wc-lockic">🔒</div>
           <div class="wc-hint">Besiege ${esc(prev ? bossOfDeck(prev.n).name : '')} in ${esc(prev ? prev.short || prev.name : '')}</div></div>`;
      e.onclick = () => {
        if (!s.open) { Snd.sfx(7); toast(`Gesperrt: Besiege ${prev ? bossOfDeck(prev.n).name + ' in ' + (prev.short || prev.name) : 'den Boss der Vorwelt'}.`); return; }
        Snd.sfx(0); if (worldSel === d.n) return startWorld(mode, d.n, go); worldSel = d.n; chooseWorld(mode, go);
      };
      grid.appendChild(e);
    }
    p.appendChild(grid);
    const d = DECK(worldSel), s = deckState(worldSel), b = bossOfDeck(worldSel);
    const foot = h('div', 'wsel'); foot.setAttribute('style', deckVars(d));
    foot.innerHTML = `<img class="ws-boss" src="${cArt(d.boss)}" alt=""><div class="ws-txt"><div class="ws-k">WELT ${pad2(d.n)} · ${esc(upper(d.genre || ''))}</div><div class="ws-n">${esc(d.name)}</div><div class="ws-t">${esc(d.tagline || '')}</div><div class="ws-b">Hauptboss: <b>${esc(b.name)}</b>${b.title ? ' – ' + esc(b.title) : ''}${s.beaten ? ' · <span class="ws-ok">besiegt</span>' : ''}</div></div>`;
    const rb = h('div', 'rowbtns ws-btns');
    rb.appendChild(button(`LOS! WELT ${d.n}`, 'primary grow', () => startWorld(mode, worldSel, go)));
    foot.appendChild(rb); p.appendChild(foot);
  }, true);
}
function startWorld(mode, n, go) { lastDeck = n; worldSel = n; try { localStorage.setItem('ms_lastDeck', String(n)); } catch (e) {} closePanel(); go(n); }

// ---------------- Kisten: 3 Ränge, Kaufen mit Manga Coins, Öffnen (1 Joker + 3 Symbole) ----------------
function crateNum(r) { return Math.max(0, Math.round((((st.prog || {}).crates) || [])[r] || 0)); }
function crateTotal() { return [0, 1, 2].reduce((a, r) => a + crateNum(r), 0); }
function crateBox(rank, big) { return `<div class="crate r${rank}${big ? ' big' : ''}"><div class="lid"></div><div class="body"><span>${'★'.repeat(rank + 1)}</span></div></div>`; }
const RCOL = ['#B8732E', '#8E2EBF', '#D98A00'];
function openCrates() {
  openPanel('crates', p => {
    const C = D.crates, coins = Math.max(0, Math.round((st.prog || {}).coins || 0)), F = (st.prog || {}).features || {}, P = st.prog || {};
    p.appendChild(band('Joker & Symbole freischalten', 'KISTEN'));
    p.appendChild(h('div', 'cr-head', `<span class="shards"><span class="coin">C</span><b>${num(coins)}</b> Manga Coins</span>
      <span class="cr-rule">1 Joker + 3 Symbole je Kiste</span><span class="cr-rule">Nur Inhalte freigeschalteter Welten (${P.decksOpen || 1}/${deckCount()})</span><span class="cr-rule">Doppelte → Fragmente</span>
      ${tip(`Jede Kiste enthält 1 Joker und 3 verschiedene Symbole – nur aus Welten, die du schon geöffnet hast. Neue Gegenstände gehören dir dauerhaft und tauchen im Shop deiner Welt auf.\n\nDoppelte werden zu Fragmenten. Mit Fragmenten wertest du Joker und Symbole in der Sammlung auf (bis Stufe ${C.maxLevel}, je Stufe +${Math.round(C.levelBonus * 100)} % Wirkung).\n\nGratis-Kiste: je ${C.bossPair} besiegte Hauptbosse.`, 'So funktionieren Kisten')}`));
    const g = h('div', 'crate-grid c3');
    for (let r = 0; r < 3; r++) {
      const rk = C.ranks[r], n = crateNum(r), feat = r === 0 ? 'symCrates' : 'jokerCrates', open = !!F[feat];
      const card = h('div', `ink-panel crate-card r${r}`, `${crateBox(r)}<div class="ct">${esc(upper(rk.name))}</div><div class="cn">${n ? n + ' vorhanden' : 'keine vorhanden'}</div>`);
      const rb = h('div', 'rowbtns');
      rb.appendChild(button(n ? `ÖFFNEN${n > 1 ? ' (' + n + ')' : ''}` : 'Keine Kiste', 'primary grow', () => crateOpen(r), !n, 'Keine Kiste dieses Rangs. Kaufe eine mit Manga Coins oder besiege Hauptbosse.'));
      rb.appendChild(button(open ? `Kaufen · ${num(rk.cost)} C` : '🔒 Kaufen', '', () => { cmd({ op: 'buyCrate', rank: r }); if (st.res.ok) { Snd.sfx(1); autosave(true); openCrates(); } else toast('Kauf nicht möglich.'); },
        !open || coins < rk.cost, !open ? `Kisten dieses Rangs kannst du ab ${levelName((P.unlockAt || {})[feat] || 0)} kaufen.` : `Du brauchst ${num(rk.cost)} Manga Coins (du hast ${num(coins)}).`));
      card.appendChild(rb); g.appendChild(card);
    }
    p.appendChild(g);
    // transparente Wahrscheinlichkeiten je Rang, Joker und Symbole getrennt
    const rn = D.rarities.map(x => x.n);
    let tb = `<table class="odds"><thead><tr><th>Rang</th><th></th>${rn.map((n, i) => `<th style="background:${RAR[i]};color:#fff"><span class="ofull">${esc(n)}</span><span class="oshort">${esc(n.slice(0, 5))}.</span></th>`).join('')}</tr></thead><tbody>`;
    C.ranks.forEach((rk, r) => {
      for (const [lbl, key] of [['Joker', 'joker'], ['Symbole', 'sym']]) tb += `<tr class="${key === 'joker' ? 'first' : ''}">${key === 'joker' ? `<td rowspan="2" class="orank" style="--rc:${RCOL[r]}">${esc(rk.name)}</td>` : ''}<td class="otype">${lbl}</td>${rk[key].map(v => `<td class="${v ? '' : 'zero'}">${v} %</td>`).join('')}</tr>`;
    });
    tb += `<tr class="frag first"><td colspan="2" class="orank">Fragmente je Doppeltem<br><small>Joker / Symbol</small></td>${rn.map((_, i) => `<td>${C.fragJoker[i]} / ${C.fragSym[i]}</td>`).join('')}</tr></tbody></table>`;
    p.appendChild(h('div', 'eyebrow cr-oddsh', `Wahrscheinlichkeiten je Seltenheit ${tip('Für den Joker und für jedes der 3 Symbole wird die Seltenheit nach dieser Tabelle gewürfelt. Kommt eine Seltenheit in deinen offenen Welten nicht vor, wird sie übersprungen. Innerhalb einer Seltenheit bevorzugt die Kiste Gegenstände, die du noch nicht hast.', 'Wahrscheinlichkeiten')}`));
    p.appendChild(h('div', 'odds-wrap', tb));
    p.appendChild(h('div', 'muted crate-tipline', `Gratis-Kiste je ${C.bossPair} besiegte Hauptbosse · bisher besiegt: ${P.mainBoss || 0} · Aufwerten unter Fortschritt → Sammlung`));
  });
}
function crateOpen(rank) {
  if (!crateNum(rank)) { toast('Keine Kiste dieses Rangs vorhanden.'); return; }
  cmd({ op: 'openCrate', rank, seed: (Date.now() ^ (Math.random() * 1e9)) | 0 }); const r = st.res;
  if (!r || !r.ok) { toast('Die Kiste konnte nicht geöffnet werden.'); return; }
  autosave(true);
  const items = r.items || [], fresh = items.filter(x => !x.dup).length, frags = items.reduce((a, x) => a + (x.dup ? x.frag : 0), 0);
  const quick = !!(M().settings && M().settings.reduce);
  openPanel('crates', p => {
    p.appendChild(band('Kiste öffnen', `${upper(rankName(r.rank))}E KISTE`, null));
    const cards = items.map((x, k) => {
      const d = x.type === 'joker' ? J(x.id) : SYM(x.id), w = DECK((d && d.deck) || 1);
      return `<div class="ocard${x.rar >= 3 ? ' legend' : ''}" style="--rc:${RAR[x.rar]};animation-delay:${.12 + k * (quick ? .05 : .28)}s">
        <div class="oc-type">${x.type === 'joker' ? 'JOKER' : 'SYMBOL'}</div><div class="oc-art"><img src="${x.type === 'joker' ? jArt(x.id) : sArt(x.id)}" alt=""></div>
        <div class="oc-name">${esc(d ? d.name : x.id)}</div><div class="oc-rar">${esc(rarName(x.rar))} · Welt ${w.n}</div>
        <div class="oc-badge ${x.dup ? 'frag' : 'new'}">${x.dup ? `+${x.frag} FRAGMENTE` : 'NEU!'}</div></div>`;
    }).join('');
    const stage = h('div', `crate-stage r${r.rank}${quick ? ' open' : ''}`, `<div class="burst"></div>${crateBox(r.rank, true)}<div class="reveal"><div class="ocards">${cards}</div>
      <div class="osum">${fresh ? `<b>${fresh} neu</b>` : 'Nichts Neues'}${frags ? ` · <b>+${frags}</b> Fragmente` : ''}</div></div>`);
    p.appendChild(stage);
    Snd.sfx(6);
    if (!quick) setTimeout(() => { stage.classList.add('open'); Snd.sfx(items.some(x => x.rar >= 3) ? 15 : 11, 1); }, 1000);
    items.forEach((x, k) => setTimeout(() => Snd.sfx(x.dup ? 1 : x.rar >= 2 ? 15 : 5), (quick ? 50 : 1150) + k * (quick ? 50 : 280)));
    const rb = h('div', 'rowbtns oc-btns');
    if (crateNum(r.rank)) rb.appendChild(button(`Nächste öffnen (${crateNum(r.rank)})`, 'primary', () => crateOpen(r.rank)));
    rb.appendChild(button('Zur Sammlung', '', () => { closePanel(); colCat = items[0] && items[0].type === 'joker' ? 'joker' : 'sym'; colDeck = (J(items[0].id) || {}).deck || colDeck; progress('col'); }));
    rb.appendChild(button('Zurück zu den Kisten', 'grow', () => openCrates()));
    p.appendChild(rb);
  });
}

// ---------------- Sammlung: Welt-Filter, Joker/Symbole mit Besitz, Fragmenten, Stufe, Aufwerten ----------------
let colDeck = 0;
function colWorldBar(c, rerender) {
  if (!colDeck || !deckOpen(colDeck)) colDeck = highestOpen();
  const bar = h('div', 'wfilter');
  for (const d of D.decks) {
    const open = deckOpen(d.n), b = h('button', 'wchip' + (d.n === colDeck ? ' on' : '') + (open ? '' : ' lock'), open ? pad2(d.n) : '🔒');
    b.type = 'button'; b.setAttribute('style', deckVars(d)); b.title = open ? `Welt ${d.n}: ${d.name}` : `Welt ${d.n}: gesperrt`; b.setAttribute('aria-label', b.title);
    b.onclick = () => { if (!open) { Snd.sfx(7); toast(`Welt ${d.n} ist noch gesperrt.`); return; } Snd.sfx(0); colDeck = d.n; rerender(); };
    bar.appendChild(b);
  }
  c.appendChild(bar);
  const d = DECK(colDeck); c.appendChild(h('div', 'wfilter-name', `<i style="background:${d.colors.main}"></i>WELT ${pad2(d.n)} · ${esc(upper(d.name))}`));
  requestAnimationFrame(() => { const on = bar.querySelector('.on'); if (on) bar.scrollLeft = on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2; });
}
function colItem(type, it) {
  const own = ownsItem(type, it.id), dsc = own || !!(M().disc && M().disc[type] && M().disc[type].includes(it.id)), fr = fragOf(it.id), lv = lvlOf(it.id), cost = upCostOf(type, it.id), mx = D.crates.maxLevel;
  const nm = dsc ? it.name : '???', fxTxt = type === 'sym' ? `${it.chips} Chips. ${it.fx}` : it.fx;
  const tipTxt = `${rarName(it.rar)} · ${type === 'joker' ? 'Joker' : 'Symbol'}${own ? ` · Stufe ${lv}/${mx}` : ' · nicht im Besitz'}\n${dsc ? fxTxt : 'Noch nicht entdeckt.'}${type === 'joker' && it.who && dsc ? '\n\n' + it.who : ''}${fr ? `\n\nFragmente: ${fr}` : ''}`;
  const e = h('div', `citem tiptap${own ? ' own' : ' not'}${lv >= mx ? ' max' : ''}`);
  e.dataset.tipt = nm; e.dataset.tip = tipTxt; e.style.setProperty('--rc', RAR[it.rar]);
  const pct = cost > 0 ? Math.min(100, Math.round(fr / cost * 100)) : lv >= mx ? 100 : 0;
  e.innerHTML = `<div class="ci-art"><img src="${type === 'joker' ? jArt(it.id) : sArt(it.id)}" alt="" loading="lazy">${own ? '' : '<span class="ci-lock">🔒</span>'}</div>
    <div class="ci-main"><div class="ci-n">${esc(nm)}</div><div class="ci-r"><span style="color:${RAR[it.rar]}">${esc(rarName(it.rar))}</span>${own ? pips(lv) : '<span class="ci-no">nicht im Besitz</span>'}</div>
    <div class="ci-fx">${dsc ? esc(fxTxt) : (it.deck > 1 ? 'Nur aus Kisten.' : 'Im Shop oder aus Kisten.')}</div>
    ${own ? `<div class="ci-frag"><div class="bar"><i style="width:${pct}%"></i></div><span>${lv >= mx ? 'MAX' : `${fr}/${cost > 0 ? cost : '–'} Fragm.`}</span></div>` : ''}</div>`;
  // entdeckt: antippen öffnet das große Fenster (wie im Shop) statt der Sprechblase
  if (dsc) { e.classList.remove('tiptap'); e.classList.add('jtap'); e.onclick = ev => { if (ev.target.closest('button')) return; const note = own ? `Sammlung: Stufe ${lv}/${mx}${fr ? ' · ' + fr + ' Fragmente' : ''}` : 'Noch nicht im Besitz.'; if (type === 'joker') jokerPop(it.id, { note }); else symPop(it.id, { note }); }; }
  if (own && lv < mx) {
    const can = cost > 0 && fr >= cost;
    e.querySelector('.ci-main').appendChild(button(`AUFWERTEN · ${cost} ✦`, can ? 'success up' : 'up', () => {
      cmd({ op: 'upgrade', type, id: it.id });
      if (st.res && st.res.ok) { Snd.sfx(15); autosave(true); progress('col'); } else toast('Aufwerten gerade nicht möglich.');
    }, !can, cost < 0 ? 'Aufwerten nicht möglich.' : `Dafür brauchst du ${cost} Fragmente (du hast ${fr}). Fragmente gibt es für Doppelte aus Kisten.`));
  }
  return e;
}

// ---------------- Story-Übersicht (Fortschritt → Story & Endlos) ----------------
function storyWorldList(c, disc) {
  const g = h('div', 'grid3 pstory pworlds');
  const extra = h('div', 'entry pw-pro', `<img src="${cArt('kiko')}"><div><div class="t">Prolog & Epilog</div><div class="s">Kiko und der Weltenautomat</div></div>`);
  const eb = h('div', 'rowbtns'); for (const [lbl, id] of [['Prolog', 'prolog'], ['Epilog', 'epilog']]) eb.appendChild(button(disc('scene', id) ? lbl : '?', '', () => playScenes([id], () => progress('story'), false), !disc('scene', id), 'Noch nicht gesehen.'));
  extra.querySelector('div').appendChild(eb); g.appendChild(extra);
  for (const d of D.decks) {
    const s = deckState(d.n), b = bossOfDeck(d.n), ch = STORY.chapters[d.n - 1] || {};
    const e = h('div', 'entry pw' + (s.open ? '' : ' locked'), `<img src="${s.open ? cArt(d.boss) : 'art/Icons/lock.png'}" style="border-color:${d.colors.main}"><div><div class="t" style="color:${s.beaten ? 'var(--mint)' : 'inherit'}">Welt ${d.n} · ${s.open ? esc(d.short || d.name) : '???'}</div><div class="s">${s.beaten ? 'Befreit · ' + esc(b.name) + ' besiegt' : s.open ? `${Math.min(24, s.levels || 0)}/24 Level · ${esc(ch.title || '')}` : 'Noch gesperrt'}</div></div>`);
    e.style.setProperty('--wm', d.colors.main);
    const btns = h('div', 'rowbtns');
    for (const [lbl, k] of [['Start', 'intro'], ['Boss', 'boss'], ['Sieg', 'outro'], ['K.O.', 'defeat']]) { const sid = `w${d.n}_${k}`; btns.appendChild(button(disc('scene', sid) ? lbl : '?', '', () => playScenes([sid], () => progress('story'), false), !disc('scene', sid), 'Diese Szene hast du noch nicht gesehen.')); }
    e.querySelector('div').appendChild(btns); g.appendChild(e);
  }
  g.dataset.fit = 'pstory'; c.appendChild(g);
}

// ---------------- Freischalt-Animation: neue Welt (Manga-Burst in Weltfarben) ----------------
function worldBurstHtml(n) {
  const d = DECK(n), b = bossOfDeck(n);
  return { cls: 'world', style: deckVars(d), html: `<div class="pb-burst"></div><div class="wb-lines"></div><div class="pb-in"><div class="wb-no">${pad2(n)}</div><div class="pb-k">NEUE WELT FREIGESCHALTET</div><div class="pb-t">${esc(upper(d.name))}</div><div class="pb-s">${esc(d.tagline || '')}</div><div class="wb-boss">Hauptboss: ${esc(b.name)}</div></div><div class="wb-sfx">ドドン!!</div>` };
}
