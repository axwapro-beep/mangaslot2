// MangaSlot Web – Fenster (Shop, Symbol-Austausch, Karten, Übersicht, Einstellungen), Fortschritt, Zusammenfassung, Manga-Seiten.
'use strict';
let panelKind = '', backToShop = false;
function openPanel(kind, build, wide) {
  const p = $('panel'), same = panelKind === kind && !$('overlay').classList.contains('hidden'), keep = same ? p.scrollTop : 0;
  if (panelKind === 'shop' && (kind === 'swap' || kind === 'cards')) backToShop = true;   // aus dem Shop geöffnet → danach zurück in den Shop
  else if (kind === 'shop') backToShop = false;
  tipHide(); panelKind = kind; p.className = 'ink-panel panel pk-' + kind + (wide ? ' wide' : ''); p.innerHTML = ''; build(p);
  $('overlay').classList.remove('hidden'); runFits(p); refit(p); p.scrollTop = keep;   // nach Kauf/Umbau bleibt die Scroll-Position erhalten
}
function closePanel() {
  tipHide(); $('overlay').classList.add('hidden'); const wasKind = panelKind; panelKind = '';
  if (backToShop && wasKind !== 'shop' && typeof R === 'function' && st.hasRun && R().phase === 'shop' && screen === 'game') { backToShop = false; return openShop(); }
  backToShop = false;
  if (typeof renderGame === 'function' && screen === 'game') renderGame();
}
$('overlay').addEventListener('click', e => { if (e.target.id === 'overlay' && panelKind !== 'shop' && panelKind !== 'confirm') closePanel(); });
function band(eye, title, closeLabel = 'Schließen', onClose = closePanel) {
  const b = h('div', 'title-band', `<span class="eye">${esc(eye)}</span><h2>${esc(title)}</h2>`);
  if (closeLabel) { const c = h('button', 'btn', esc(closeLabel)); c.onclick = () => { Snd.sfx(0); onClose(); }; b.appendChild(c); }
  return b;
}
// Gesperrte Knöpfe bleiben antippbar und sagen, warum es gerade nicht geht (statt still nichts zu tun)
function button(label, cls, fn, disabled, why) {
  const b = h('button', 'btn ' + (cls || '') + (disabled ? ' off' : ''), esc(label)); b.setAttribute('aria-disabled', disabled ? 'true' : 'false');
  b.onclick = () => { if (disabled) { Snd.sfx(7); toast(why || offReason(label)); return; } Snd.sfx(0); fn(); }; return b;
}
function offReason(label) {
  if (/zu teuer|würfeln/i.test(label)) return 'Dafür reicht dein Geld nicht.';
  if (/Gekauft/.test(label)) return 'Schon gekauft.';
  if (/Sammlung voll/.test(label)) return 'Alle Joker-Plätze und die Reserve sind voll. Verkaufe zuerst einen Joker (Karten).';
  if (/Karten voll/.test(label)) return 'Alle Kartenplätze sind voll. Setze zuerst eine Karte ein.';
  if (st.hasRun && !st.canEquip) return 'Das geht nur im Shop oder vor dem ersten Dreh eines Blinds.';
  return 'Das geht gerade nicht.';
}
function confirmBox(title, text, yes, yesLabel = 'Ja', noLabel = 'Abbrechen', no) {
  openPanel('confirm', p => {
    p.appendChild(band('Bestätigen', title, null));
    p.appendChild(h('p', 'muted', esc(text)));
    const r = h('div', 'rowbtns'); r.appendChild(button(noLabel, '', () => { closePanel(); if (no) no(); })); const y = button(yesLabel, 'primary grow', () => { closePanel(); yes(); }); r.appendChild(y); p.appendChild(r);
  });
}

// ---------------- Shop ----------------
function itemKind(it) { if (it.t === 'joker') return 'Joker · ' + rarName(J(it.id).rar); if (it.t === 'sym') return 'Symbol · ' + rarName(SYM(it.id).rar); if (it.t === 'lvl') return 'Symbol-Level'; if (it.t === 'line') return 'Gewinnlinie'; if (it.t === 'slot') return 'Walzenplatz'; if (it.t === 'upg') return 'Automaten-Upgrade'; if (it.id === 'feld6') return 'Karte · Einmalig'; return 'Karte · ' + rarName(CARD(it.id).rar); }
function itemColor(it) { if (it.t === 'joker') return RAR[J(it.id).rar]; if (it.t === 'sym') return RAR[SYM(it.id).rar]; if (it.t === 'cons') return RAR[CARD(it.id).rar]; return 'var(--cyan)'; }
function itemName(r, it) { if (it.t === 'joker') return J(it.id).name; if (it.t === 'sym') return SYM(it.id).name; if (it.t === 'lvl') return `${SYM(it.id).name} Level ${(r.lvl[it.id] || 0) + 1}`; if (it.t === 'line') return LINE(it.id).name; if (it.t === 'slot') return `Walze ${it.reel + 1}: Platz ${r.reels[it.reel].length + 1}`; if (it.t === 'upg') return `${UPG(it.id).name} (${(r.upg[it.id] || 0) + 1}/${UPG(it.id).max})`; return CARD(it.id).name; }
function itemFx(it) { if (it.t === 'joker') return J(it.id).fx; if (it.t === 'sym') { const s = SYM(it.id); return `${s.chips} Chips. ${s.fx}`; } if (it.t === 'lvl') return `+${SYM(it.id).lc || 0} Chips pro Symbol im Treffer, auf allen Walzen.`; if (it.t === 'line') return 'Wird ab sofort auf dem 3×3-Ergebnis ausgewertet.'; if (it.t === 'slot') return 'Zusätzlicher freier Platz auf dem Walzenstreifen. Mit „Symbol einsetzen“ belegen.'; if (it.t === 'upg') return UPG(it.id).fx; return CARD(it.id).fx; }
function itemArt(it) { if (it.t === 'joker') return jArt(it.id); if (it.t === 'sym' || it.t === 'lvl') return sArt(it.id); if (it.t === 'line') return 'art/Icons/line.png'; if (it.t === 'slot') return 'art/Icons/slot.png'; if (it.t === 'upg') return 'art/Icons/upg.png'; return `art/Icons/${it.id}.png`; }
function comboPartner(d) { if (!d || !d.combo) return ''; const p = J(d.combo); return M().disc && M().disc.joker && M().disc.joker.includes(d.combo) ? p.name : '?'; }
function openShop() {
  openPanel('shop', p => {
    const r = R();
    p.appendChild(band('Zwischen den Runden', `SHOP · $${r.money}`, 'Schließen'));
    if (r.cash && r.cash.name && r.phase === 'shop') { const c = r.cash; p.appendChild(h('div', 'cash', `<span>Runde +$${c.reward}</span><span>Drehs +$${c.left}</span><span>Zinsen +$${c.interest}</span>${tip(`Belohnung für die Runde: +$${c.reward}\nÜbrige Drehs: +$${c.left}\nZinsen auf dein Geld: +$${c.interest}\n\nTippe auf ein Angebot, um seine ganze Beschreibung zu lesen.`, 'Dein Verdienst')}`)); }
    // gleiche Auswahl wie am PC: alle Joker, 2 Symbole, 1 Ausbau, 1 Verbrauchskarte
    const show = []; r.shop.forEach((it, i) => { if (it.t === 'joker') show.push(i); });
    let n = 0; r.shop.forEach((it, i) => { if (it.t === 'sym' && n < 2) { show.push(i); n++; } });
    let best = -1; for (const pr of ['line', 'upg', 'slot', 'lvl']) { if (best >= 0) break; r.shop.forEach((it, i) => { if (best < 0 && it.t === pr && !st.shopBlocked[i]) best = i; }); }
    for (const pr of ['line', 'upg', 'slot', 'lvl']) { if (best >= 0) break; r.shop.forEach((it, i) => { if (best < 0 && it.t === pr) best = i; }); }
    if (best >= 0) show.push(best);
    const ci = r.shop.findIndex(it => it.t === 'cons'); if (ci >= 0) show.push(ci);
    const owned = new Set([...r.jokers, ...r.bench].map(j => j.id)), inShop = new Set(r.shop.filter(it => it.t === 'joker' && !it.sold).map(it => it.id));
    const grid = h('div', 'shop-grid'); grid.dataset.fit = 'shop';
    for (const i of show) {
      const it = r.shop[i], blk = st.shopBlocked[i] || '', can = !it.sold && !blk && r.money >= it.price;
      const d = it.t === 'joker' ? J(it.id) : null, combo = d && !it.sold && d.combo ? (owned.has(d.combo) ? 2 : inShop.has(d.combo) ? 1 : 0) : 0, cj = combo ? J(d.combo) : null;
      const cp = d && !combo ? comboPartner(d) : '';
      const e = h('div', 'item' + (d ? ' jtap' : ' tiptap') + (combo ? ' combo' : '') + (it.sold ? ' sold' : ''));
      const comboTxt = combo ? `${combo === 2 ? 'Mit deinem ' : 'Mit '}${cj.name}: ${d.comboFx}` : '';
      e.dataset.tipt = itemName(r, it); e.dataset.tip = `${itemKind(it)}\n${itemFx(it)}${comboTxt ? '\n\n★ KOMBO: ' + comboTxt : cp ? '\n\nKombo-Partner: ' + cp : ''}`;
      // Übersicht: Kombo-Partner als Zeile unter dem Bild statt Schild über dem Bild
      e.innerHTML = `<img class="ia${d ? ' ia-joker' : ''}" src="${itemArt(it)}">${cp ? `<div class="cpline">Kombo mit ${esc(cp)}</div>` : ''}
        ${combo ? `<span class="caption ${combo === 2 ? 'red' : ''} combo-banner">★ KOMBO</span><div class="red cfx" style="font-size:11px;font-weight:800">${combo === 2 ? 'mit deinem ' + esc(cj.name) : 'mit ' + esc(cj.name) + ' (im Shop)'}</div>` : `<span class="kind" style="color:${itemColor(it)}">${esc(itemKind(it))}</span>`}
        <div class="nm">${esc(itemName(r, it))}</div><div class="fx">${esc(itemFx(it))}</div>`;
      const buyLabel = it.sold ? 'Gekauft' : blk ? blk : r.money < it.price ? `$${it.price} · zu teuer` : `Kaufen · $${it.price}`;
      const doBuy = () => {
        const feld = it.t === 'cons' && it.id.startsWith('feld');
        cmd({ op: 'buy', i }); if (st.res.ok) { Snd.sfx(1); if (it.t === 'sym') { autosave(); renderGame(); return openSwap(it.id); } if (feld) toast(`Feld ausgebaut: ${R().field}×${R().field}`); autosave(); openShop(); renderGame(); }
      };
      e.appendChild(button(buyLabel, can ? 'primary' : '', doBuy, !can));
      if (d) e.onclick = ev => { if (ev.target.closest('button')) return; jokerPop(it.id, { note: comboTxt ? '★ KOMBO: ' + comboTxt : '', buttons: [[buyLabel, can ? 'primary' : '', doBuy, !can]] }); };
      else if (it.t === 'sym' || it.t === 'lvl') { e.classList.remove('tiptap'); e.classList.add('jtap'); e.onclick = ev => { if (ev.target.closest('button')) return; symPop(it.id, { note: it.t === 'lvl' ? itemFx(it) : '', buttons: [[buyLabel, can ? 'primary' : '', doBuy, !can]] }); }; }
      grid.appendChild(e);
    }
    p.appendChild(grid);
    const nb = r.bi === 2 ? r.ante + 1 : r.ante, nbi = (r.bi + 1) % 3, next = nbi === 2 ? 'Bossrunde' : `Runde ${nbi + 1}/3`;
    const tgt = JSON.parse(Core.target(nb, nbi, r.mode)).t;
    const row = h('div', 'rowbtns');
    row.appendChild(button(`Neu würfeln · $${r.reroll}`, '', () => { cmd({ op: 'reroll' }); if (st.res.ok) { autosave(); openShop(); } }, r.money < r.reroll));
    row.appendChild(button('Symbol einsetzen', '', () => openSwap())); row.appendChild(button('Karten', '', () => openCards()));
    row.appendChild(button(`WEITER: ${upper(next || '')} · ZIEL ${num(tgt)}`, 'success grow', () => { cmd({ op: 'nextBlind' }); autosave(true); closePanel(); renderGame(); afterNextBlind(); }));
    p.appendChild(row);
  });
}

// ---------------- Symbol-Austausch (ersetzt den Editor): 1. Walze → 2. Symbol auf der Walze → 3. neues Symbol ----------------
// Walzenzahl = Feldbreite (3×3 → 3 … 6×6 → 6, aus dem Spielkern: st.swapReels). Nur der gewählte Platz ändert sich.
const SW = { step: 0, reel: -1, slot: -1, inv: '', dir: 1 };
function invEntries() { const inv = (st.hasRun && R().inv) || {}; return Array.isArray(inv) ? inv : Object.entries(inv); }
function instName(x) { try { return JSON.parse(Core.inst(x)).name; } catch (e) { const s = SYM(symId(x)); return s ? s.name : x; } }
function openSwap(pre) {
  if (!st.hasRun) return;
  if (!st.canSwap) { toast('Symbole tauschen geht im Shop oder vor dem ersten Dreh einer Runde.'); return; }
  if (!invEntries().length) { toast('Kein Symbol im Inventar. Kaufe eines im Shop.'); return; }
  Object.assign(SW, { step: 0, reel: -1, slot: -1, inv: pre || '', dir: 1 });
  renderSwap(true);
  if (typeof Guide !== 'undefined') Guide.first('swap');   // erste Benutzung: Kiko erklärt den Ablauf
}
function swapGo(step) { SW.dir = step >= SW.step ? 1 : -1; SW.step = step; renderSwap(true); }
function swapCancel() { Object.assign(SW, { step: 0, reel: -1, slot: -1 }); closePanel(); if (st.hasRun && invEntries().length) toast('Nichts getauscht. Das Symbol wartet im Inventar (Symbol einsetzen).'); }
function swapInfo(x, label) {
  const id = symId(x), sd = id ? SYM(id) : null;
  if (!sd) return `<div class="sw-info"><div class="eyebrow">${esc(label)}</div><div class="muted">${x ? 'Wähle ein Symbol.' : 'Noch nichts gewählt.'}</div></div>`;
  return `<div class="sw-info"><div class="eyebrow">${esc(label)}</div><div class="sw-info-row"><img src="${sArt(id)}" style="border-color:${RAR[sd.rar]}"><div><b>${esc(instName(x))}</b><div class="sw-rar" style="color:${RAR[sd.rar]}">${esc(rarName(sd.rar))} · ${sd.chips} Chips</div></div></div><div class="muted sw-fx">${esc(sd.fx)}</div></div>`;
}
function renderSwap(anim) {
  const r = R(), N = st.swapReels || Math.max(3, r.field || 3);
  if (SW.reel >= N) SW.reel = -1;
  if (SW.reel >= 0 && SW.slot >= r.reels[SW.reel].length) SW.slot = -1;
  if (SW.inv && !invEntries().some(([k, n]) => k === SW.inv && n > 0)) SW.inv = '';
  if (SW.step >= 1 && SW.reel < 0) SW.step = 0;
  if (SW.step >= 2 && SW.slot < 0) SW.step = 1;
  openPanel('swap', p => {
    p.appendChild(band('Walzen umbauen', 'SYMBOL AUSTAUSCHEN', 'Abbrechen', swapCancel));
    p.appendChild(h('div', 'sw-steps', ['Walze wählen', 'Symbol wählen', 'Neues Symbol'].map((n, k) => `<span class="sw-step${k === SW.step ? ' cur' : k < SW.step ? ' done' : ''}">${k < SW.step ? '✔ ' : ''}${k + 1} ${n}</span>`).join('')));
    const body = h('div', 'sw-body' + (anim ? (SW.dir > 0 ? ' in-r' : ' in-l') : '')); p.appendChild(body);
    const foot = h('div', 'rowbtns sw-foot');
    if (SW.step === 0) {
      body.appendChild(h('span', 'caption sw-cap', `FELD ${r.field}×${r.field} · ${N} WALZEN · WELCHE WILLST DU UMBAUEN?`));
      const row = h('div', 'sw-reels'); row.style.setProperty('--n', N);
      for (let c = 0; c < N; c++) {
        const rust = st.rusted && st.rusted[c % 3], sel = SW.reel === c, strip = r.reels[c] || [];
        const col = h('div', 'ink-panel sw-reel' + (sel ? ' sel' : '') + (rust ? ' rust' : '') + (c % 2 ? ' tilt-r' : ' tilt-l'),
          `<div class="sw-no">${c + 1}</div><span class="caption ${sel ? 'red' : ''}">${rust ? 'ROST' : 'WALZE ' + (c + 1)}</span><div class="sw-strip">${strip.map(x => x ? `<img src="${sArt(symId(x))}" alt="">` : '<i></i>').join('')}</div><div class="sw-len">${strip.length} Plätze</div>`);
        col.onclick = () => { if (rust) { Snd.sfx(7); toast('Diese Walze ist verrostet und gerade gesperrt.'); return; } Snd.sfx(0); SW.reel = c; SW.slot = -1; renderSwap(false); };
        row.appendChild(col);
      }
      body.appendChild(row);
      foot.appendChild(button('Abbrechen', 'ghost', swapCancel));
      foot.appendChild(button(SW.reel >= 0 ? `WEITER: WALZE ${SW.reel + 1} →` : 'WALZE ANTIPPEN', 'primary grow', () => swapGo(1), SW.reel < 0, 'Tippe zuerst eine Walze an.'));
    } else if (SW.step === 1) {
      const strip = r.reels[SW.reel];
      body.appendChild(h('span', 'caption sw-cap', `WALZE ${SW.reel + 1} · WELCHES SYMBOL SOLL WEICHEN?`));
      const g = h('div', 'sw-syms');
      strip.forEach((x, i) => { const id = symId(x), sd = id ? SYM(id) : null; const e = h('div', 'sw-sym' + (SW.slot === i ? ' sel' : ''), `${id ? `<img src="${sArt(id)}" style="border-color:${RAR[sd ? sd.rar : 0]}">` : '<span class="sw-free">frei</span>'}<span>Platz ${i + 1}</span>`); e.title = x ? instName(x) : 'Freier Platz'; e.onclick = () => { Snd.sfx(0); SW.slot = i; renderSwap(false); }; g.appendChild(e); });
      body.appendChild(g);
      if (SW.slot >= 0) body.appendChild(h('div', 'ink-panel sw-box', strip[SW.slot] ? swapInfo(strip[SW.slot], `Platz ${SW.slot + 1} auf Walze ${SW.reel + 1}`) : `<div class="sw-info"><div class="eyebrow">Platz ${SW.slot + 1} auf Walze ${SW.reel + 1}</div><div class="muted">Freier Platz – hier kommt einfach das neue Symbol hin.</div></div>`));
      foot.appendChild(button('← Zurück', '', () => swapGo(0))); foot.appendChild(button('Abbrechen', 'ghost', swapCancel));
      foot.appendChild(button(SW.slot >= 0 ? 'WEITER: NEUES SYMBOL →' : 'SYMBOL ANTIPPEN', 'primary grow', () => swapGo(2), SW.slot < 0, 'Tippe zuerst das Symbol an, das weichen soll.'));
    } else {
      const old = r.reels[SW.reel][SW.slot];
      body.appendChild(h('span', 'caption sw-cap', 'WELCHES SYMBOL KOMMT AN DIESE STELLE?'));
      const g = h('div', 'sw-syms sw-inv');
      for (const [key, cnt] of invEntries()) { if (cnt <= 0) continue; const id = symId(key), sd = SYM(id); const e = h('div', 'sw-sym' + (SW.inv === key ? ' sel' : ''), `<img src="${sArt(id)}" style="border-color:${RAR[sd ? sd.rar : 0]}"><span>×${cnt}</span>`); e.title = instName(key); e.onclick = () => { Snd.sfx(0); SW.inv = key; renderSwap(false); }; g.appendChild(e); }
      body.appendChild(g);
      const oldBox = old ? swapInfo(old, `Raus: Walze ${SW.reel + 1} · Platz ${SW.slot + 1}`) : `<div class="sw-info"><div class="eyebrow">Raus: Walze ${SW.reel + 1} · Platz ${SW.slot + 1}</div><div class="muted">Freier Platz</div></div>`;
      body.appendChild(h('div', 'sw-prev', `<div class="ink-panel sw-box">${oldBox}</div><div class="sw-arrow">→</div><div class="ink-panel sw-box${SW.inv ? ' new' : ''}">${swapInfo(SW.inv, 'Rein: neues Symbol')}</div>`));
      body.appendChild(h('div', 'muted sw-note', old ? 'Das alte Symbol kommt in dein Inventar. Alle anderen Plätze bleiben, wie sie sind.' : 'Der Platz ist frei, es wird nichts verdrängt.'));
      foot.appendChild(button('← Zurück', '', () => swapGo(1))); foot.appendChild(button('Abbrechen', 'ghost', swapCancel));
      let busy = false;
      foot.appendChild(button('TAUSCH BESTÄTIGEN', 'success grow', () => {
        if (busy || panelKind !== 'swap') return; busy = true;   // kein doppeltes Auslösen
        const c = SW.reel, i = SW.slot, key = SW.inv;
        cmd({ op: 'swapSym', c, i, inv: key });
        if (st.res && st.res.ok) { Snd.sfx(5); toast(`Walze ${c + 1}, Platz ${i + 1}: ${st.res.old ? instName(st.res.old) : 'frei'} → ${instName(key)}`); autosave(true); Object.assign(SW, { step: 0, reel: -1, slot: -1, inv: '' }); closePanel(); renderGame(); }
        else { busy = false; toast('Tausch gerade nicht möglich.'); }
      }, !SW.inv, 'Wähle zuerst ein neues Symbol aus dem Inventar.'));
    }
    p.appendChild(foot);
  }, true);
}

// ---------------- Karten / Joker ----------------
function openJoker(bench, i) { openCards(null, { bench, i }); }
// Große Joker-Karte als Fenster über allem (Shop, Joker-Plätze). o: { val, note, buttons: [[text, klasse, fn, gesperrt]] }
function jokerPop(id, o = {}) {
  const d = J(id); if (!d) return; jokerPopClose(); tipHide();
  const dk = d.deck ? DECK(d.deck) : null, lv = lvlOf(id), col = RAR[d.rar], cp = comboPartner(d);
  const w = h('div', 'jpop'); w.id = 'jpop';
  w.innerHTML = `<div class="jpop-card" role="dialog" style="--rc:${col};--wc:${dk ? dk.colors.main : 'var(--red)'}">
    <button type="button" class="jpop-x" aria-label="Schließen">✕</button>
    <div class="jpop-art"><img src="${jArt(id)}" alt=""></div>
    <div class="jpop-body">
      <div class="jpop-tags"><span class="caption" style="background:${col}">${esc(upper(rarName(d.rar)))}</span>${dk ? `<span class="caption" style="background:var(--wc)">WELT ${d.deck} · ${esc(upper(dk.short || dk.name))}</span>` : ''}</div>
      <div class="jpop-nm">${esc(d.name)}</div>
      ${d.who ? `<div class="jpop-who">${esc(d.who)}</div>` : ''}
      <div class="jpop-fx">${esc(d.fx)}</div>
      ${lv ? `<div class="jpop-lv">Stufe ${lv} · Wirkung +${Math.round(lv * (D.crates.levelBonus || 0.15) * 100)} %</div>` : ''}
      ${o.val ? `<div class="jpop-val">Gerade: ${esc(o.val)}</div>` : ''}
      ${d.combo ? `<div class="jpop-combo"><b>Kombo-Partner: ${esc(cp)}</b>${cp !== '?' && d.comboFx ? ' · ' + esc(d.comboFx) : ''}</div>` : ''}
      ${o.note ? `<div class="jpop-note">${esc(o.note)}</div>` : ''}
    </div>
    <div class="rowbtns jpop-btns"></div></div>`;
  const rb = w.querySelector('.jpop-btns');
  for (const b of (o.buttons || [])) rb.appendChild(button(b[0], b[1], () => { jokerPopClose(); b[2](); }, b[3]));
  rb.appendChild(button('Schließen', 'grow', jokerPopClose));
  w.onclick = e => { if (e.target === w || e.target.closest('.jpop-x')) jokerPopClose(); };
  document.body.appendChild(w); if (typeof Snd !== 'undefined') Snd.sfx(0);
}
function jokerPopClose() { const o = $('jpop'); if (o) o.remove(); }
// Großes Symbol-Fenster (Shop, Walzen antippen) – gleiche Optik wie die Joker-Karte. x: Symbol oder Instanz "id~Qualität~Chips~Mult"
function symPop(x, o = {}) {
  const id = symId(x), s = SYM(id); if (!s) return; jokerPopClose(); tipHide();
  const r = st.hasRun ? R() : null, dk = s.deck ? DECK(s.deck) : null, col = RAR[s.rar] || RAR[0];
  const parts = String(x).split('~'), q = +parts[1] || 0, bc = +parts[2] || 0, bm = +parts[3] || 0;
  const lv = r && r.lvl ? (r.lvl[id] || 0) : 0, onReels = r ? r.reels.reduce((a, rl) => a + rl.filter(v => symId(v) === id).length, 0) : 0;
  const w = h('div', 'jpop'); w.id = 'jpop';
  w.innerHTML = `<div class="jpop-card spop" role="dialog" style="--rc:${col};--wc:${dk ? dk.colors.main : 'var(--red)'};--tile:${symCol(id)}">
    <button type="button" class="jpop-x" aria-label="Schließen">✕</button>
    <div class="jpop-art spop-art"><img src="${sArt(id)}" alt=""></div>
    <div class="jpop-body">
      <div class="jpop-tags"><span class="caption" style="background:${col}">SYMBOL · ${esc(upper(rarName(s.rar)))}</span>${dk ? `<span class="caption" style="background:var(--wc)">WELT ${s.deck} · ${esc(upper(dk.short || dk.name))}</span>` : ''}</div>
      <div class="jpop-nm">${esc(instName(x))}</div>
      ${s.fx ? `<div class="jpop-who">${esc(s.fx)}</div>` : ''}
      <div class="jpop-fx">${s.chips + bc} Chips pro Treffer${bm ? ` · +${bm} Mult` : ''}${lv ? `<br>Level ${lv}: +${lv * (s.lc || 0)} Chips pro Symbol im Treffer` : ''}</div>
      ${q ? `<div class="jpop-lv">Verbessert (Stufe ${q})${bc ? ' · +' + bc + ' Chips' : ''}${bm ? ' · +' + bm + ' Mult' : ''}</div>` : ''}
      ${r ? `<div class="jpop-val">Auf deinen Walzen: ${onReels}×</div>` : ''}
      ${o.note ? `<div class="jpop-note">${esc(o.note)}</div>` : ''}
    </div>
    <div class="rowbtns jpop-btns"></div></div>`;
  const rb = w.querySelector('.jpop-btns');
  for (const b of (o.buttons || [])) rb.appendChild(button(b[0], b[1], () => { jokerPopClose(); b[2](); }, b[3]));
  rb.appendChild(button('Schließen', 'grow', jokerPopClose));
  w.onclick = e => { if (e.target === w || e.target.closest('.jpop-x')) jokerPopClose(); };
  document.body.appendChild(w); if (typeof Snd !== 'undefined') Snd.sfx(0);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('jpop')) { e.stopPropagation(); jokerPopClose(); } }, true);
let cardTarget = null;
function openCards(consIdx, sel) {
  openPanel('cards', p => {
    const r = R();
    p.appendChild(band('Deine Sammlung im Run', 'KARTEN'));
    if (sel) {
      const list = sel.bench ? r.bench : r.jokers, j = list[sel.i]; if (!j) return openCards();
      const d = J(j.id), show = (sel.bench ? st.benchShow : st.jokerShow)[sel.i] || '';
      const box = h('div', 'entry'); box.innerHTML = `<img src="${jArt(j.id)}" style="width:110px;height:110px"><div><div class="t" style="font-size:22px;color:${RAR[d.rar]}">${esc(d.name)}</div><div class="eyebrow">${esc(rarName(d.rar))}${d.deck ? ' · Welt ' + d.deck : ''}${lvlOf(j.id) ? ' · Stufe ' + lvlOf(j.id) : ''}${show ? ' · ' + esc(show) : ''}</div><p>${esc(d.fx)}</p>${d.who ? `<p class="muted"><i>${esc(d.who)}</i></p>` : ''}${d.combo ? `<p class="red"><b>Kombo mit ${esc(comboPartner(d))}:</b> ${esc(comboPartner(d) === '?' ? '???' : d.comboFx)}</p>` : ''}<p class="muted">${sel.bench ? 'Liegt in der Reserve und wirkt erst, wenn du ihn ausrüstest.' : `Platz ${sel.i + 1} von ${st.jokerSlots}. Joker wirken von oben nach unten.`}</p></div>`;
      p.appendChild(box);
      const rb = h('div', 'rowbtns'), can = st.canEquip;
      if (sel.bench) rb.appendChild(button('Ausrüsten', 'success', () => { cmd({ op: 'equip', i: sel.i }); autosave(); openCards(); renderGame(); }, !can || r.jokers.length >= st.jokerSlots));
      else {
        rb.appendChild(button('Nach oben', '', () => { cmd({ op: 'moveJoker', from: sel.i, to: sel.i - 1 }); autosave(); openCards(null, { bench: false, i: sel.i - 1 }); renderGame(); }, sel.i === 0 || !can));
        rb.appendChild(button('Nach unten', '', () => { cmd({ op: 'moveJoker', from: sel.i, to: sel.i + 1 }); autosave(); openCards(null, { bench: false, i: sel.i + 1 }); renderGame(); }, sel.i >= r.jokers.length - 1 || !can));
        rb.appendChild(button('In die Reserve', '', () => { cmd({ op: 'toBench', i: sel.i }); autosave(); openCards(); renderGame(); }, !can || r.bench.length >= D.constants.benchSlots));
      }
      rb.appendChild(button(`Verkaufen · +$${Math.max(1, Math.floor(d.price / 2))}`, 'danger', () => confirmBox('Joker verkaufen?', `${d.name} wird verkauft.`, () => { cmd({ op: 'sellJoker', bench: sel.bench, i: sel.i }); Snd.sfx(1); autosave(); renderGame(); openCards(); }), !can));
      rb.appendChild(button('Zurück', 'grow', () => openCards()));
      p.appendChild(rb);
      if (!can) p.appendChild(h('p', 'muted', 'Ausrüsten und Tauschen ist im Shop oder vor dem ersten Dreh eines Blinds möglich.'));
      return;
    }
    // Übersicht
    p.appendChild(h('div', 'eyebrow mint', `Ausgerüstete Joker · ${r.jokers.length}/${st.jokerSlots} ${tip('Ausgerüstete Joker wirken dauerhaft auf jeden Dreh, von oben nach unten. Antippen zum Verschieben, Ablegen in die Reserve oder Verkaufen.', 'Joker')}`));
    const g = h('div', 'grid3 cards-grid'); g.style.margin = '8px 0 14px';
    r.jokers.forEach((j, i) => { const d = J(j.id), e = h('div', 'entry', `<img src="${jArt(j.id)}"><div><div class="t" style="color:${RAR[d.rar]}">${i + 1}. ${esc(d.name)}</div><div class="s">${esc(d.fx)}</div></div>`); e.style.cursor = 'pointer'; e.onclick = () => openCards(null, { bench: false, i }); g.appendChild(e); });
    if (!r.jokers.length) g.appendChild(h('div', 'faint', 'Noch keine Joker. Im Shop gibt es welche.'));
    p.appendChild(g);
    p.appendChild(h('div', 'eyebrow', `Reserve · ${r.bench.length}/${D.constants.benchSlots} ${tip('Joker in der Reserve haben keine Wirkung, bis du sie ausrüstest. Ausrüsten geht im Shop oder vor dem ersten Dreh eines Blinds.', 'Reserve')}`));
    const gb = h('div', 'grid3 cards-grid'); gb.style.margin = '8px 0 14px';
    r.bench.forEach((j, i) => { const d = J(j.id), e = h('div', 'entry', `<img src="${jArt(j.id)}"><div><div class="t">${esc(d.name)}</div><div class="s">${esc(d.fx)}</div></div>`); e.style.cursor = 'pointer'; e.onclick = () => openCards(null, { bench: true, i }); gb.appendChild(e); });
    if (!r.bench.length) gb.appendChild(h('div', 'faint', 'Die Reserve ist leer.'));
    p.appendChild(gb);
    p.appendChild(h('div', 'eyebrow cyan', `Verbrauchskarten · ${r.cons.length}/${D.constants.cardSlots} ${tip('Verbrauchskarten wirken einmal und sind danach weg. Tippe eine Karte an, um ihre Wirkung zu lesen.', 'Verbrauchskarten')}`));
    const gc = h('div', 'grid3 cards-grid cons-grid'); gc.style.marginTop = '8px';
    r.cons.forEach((id, i) => {
      const c = CARD(id), e = h('div', 'entry tiptap', `<img src="art/Icons/${id}.png" onerror="this.src='art/Icons/upg.png'"><div><div class="t" style="color:${RAR[c.rar]}">${esc(c.name)}</div><div class="s">${esc(c.fx)}</div></div>`);
      e.dataset.tipt = c.name; e.dataset.tip = c.fx;
      const sym = c.kind === 'symbol';
      e.appendChild(button(sym ? 'Ziel wählen' : 'Einsetzen', 'primary', () => { if (sym) openTarget(i); else { cmd({ op: 'useCard', i }); toast(st.res.msg || (st.res.ok ? 'Karte eingesetzt' : r.phase === 'shop' ? 'Diese Karte wirkt im Blind. Setze sie nach „WEITER“ vor dem Drehen ein.' : 'Geht gerade nicht')); autosave(); renderGame(); openCards(); } }));
      gc.appendChild(e);
    });
    if (!r.cons.length) gc.appendChild(h('div', 'faint', 'Keine Verbrauchskarten. Im Shop gibt es welche.'));
    p.appendChild(gc);
    if (consIdx != null && r.cons[consIdx] && CARD(r.cons[consIdx]).kind === 'symbol') openTarget(consIdx);
  });
}
function openTarget(ci) {
  openPanel('target', p => {
    const r = R(), c = CARD(r.cons[ci]);
    p.appendChild(band('Ziel für die Karte wählen', c.name, 'Zurück', () => openCards()));
    p.appendChild(h('p', 'muted', esc(c.fx)));
    const apply = (fromReel, rc, slot, inv) => { cmd({ op: 'applyCard', i: ci, fromReel, c: rc, slot, inv }); if (st.res.ok) { toast(`${JSON.parse(Core.inst(st.res.before || '')).name || ''} → ${JSON.parse(Core.inst(st.res.after || '')).name || ''}`); Snd.sfx(14); autosave(); renderGame(); openCards(); } else toast('Hier nicht möglich'); };
    for (let rc = 0; rc < (st.swapReels || 3); rc++) {   // alle Walzen des Feldes (3×3 → 3 … 6×6 → 6)
      p.appendChild(h('div', 'eyebrow mint', `Walze ${rc + 1}${st.rusted[rc % 3] ? ' · Rost' : ''}`));
      const row = h('div', 'inv'); row.style.margin = '6px 0 12px';
      (r.reels[rc] || []).forEach((x, i) => { if (!x) return; const id = symId(x); const e = h('div', 'icell', `<img src="${sArt(id)}">Platz ${i + 1}`); e.title = JSON.parse(Core.inst(x)).name; e.onclick = () => { if (!st.rusted[rc % 3]) apply(true, rc, i, ''); }; row.appendChild(e); });
      p.appendChild(row);
    }
    const invList = Array.isArray(r.inv) ? r.inv : Object.entries(r.inv || {}).filter(([, c]) => c > 0);   // Inventar kommt als Objekt {Symbol: Anzahl}
    if (invList.length) {
      p.appendChild(h('div', 'eyebrow', 'Inventar'));
      const row = h('div', 'inv'); invList.forEach(([key, cnt]) => { const e = h('div', 'icell', `<img src="${sArt(symId(key))}">×${cnt}`); e.onclick = () => apply(false, -1, -1, key); row.appendChild(e); }); p.appendChild(row);
    }
  });
}

// ---------------- Übersicht ----------------
function openInfo() {
  openPanel('info', p => {
    const r = R(); p.appendChild(band('Dein Automat', 'ÜBERSICHT'));
    const cnt = {}; for (const reel of r.reels) for (const x of reel) if (x) { const id = symId(x); cnt[id] = (cnt[id] || 0) + 1; }
    const ups = Object.entries(r.upg || {}).filter(([, v]) => v > 0).map(([k, v]) => `${esc((UPG(k) || {}).name)} ${v}/${(UPG(k) || {}).max}`).join(' · ');
    p.appendChild(h('p', 'info-sum', `<b>Linien:</b> ${r.lines.map(l => esc(LINE(l).name)).join(', ')}<br><b>Upgrades:</b> ${ups || 'keine'}<br><b>Feld:</b> ${r.field}×${r.field}`));
    const g = h('div', 'grid3 info-grid'); g.dataset.fit = 'info';
    for (const s of D.symbols) if (cnt[s.id]) { const e = h('div', 'entry tiptap', `<img src="${sArt(s.id)}"><div><div class="t" style="color:${RAR[s.rar]}">${esc(s.name)} ×${cnt[s.id]}</div><div class="s">${s.chips + (r.lvl[s.id] || 0) * (s.lc || 0)} Chips${r.lvl[s.id] ? ' · Level ' + r.lvl[s.id] : ''}<span class="sfx"> · ${esc(s.fx)}</span></div></div>`); e.dataset.tipt = s.name; e.dataset.tip = s.fx; g.appendChild(e); }
    p.appendChild(h('div', 'eyebrow', `Symbole auf den Walzen ${tip('Tippe ein Symbol an, um seine Wirkung zu lesen.')}`)); p.appendChild(g);
    // Übersicht: Rechnung in drei kurzen Zeilen (wie am PC)
    p.appendChild(h('div', 'eyebrow', 'So wird gerechnet'));
    p.appendChild(h('div', 'calc-short', '<b>Chips × Mult = Punkte</b><ul><li>Treffer: 3 gleiche auf einer Linie = Mult 3, 2 gleiche nebeneinander = Mult 1.</li><li>Chips kommen von den Symbolen, Mult von Treffer, Upgrades und Jokern.</li><li>Beispiel: 3 Symbole mit je 10 Chips = 30 Chips × Mult 3 = 90 Punkte.</li></ul>'));
  });
}

// ---------------- Einstellungen ----------------
function openSettings() {
  openPanel('settings', p => {
    const s = M().settings; p.appendChild(band('Ton, Tempo, Account', 'EINSTELLUNGEN'));
    const row = (l, sub, ctrl) => { const r = h('div', 'setrow', `<div class="l"><b>${l}</b> ${tip(sub, l)}</div>`); r.appendChild(ctrl); p.appendChild(r); };
    const slider = (key) => { const i = h('input'); i.type = 'range'; i.min = 0; i.max = 1; i.step = .05; i.value = s[key]; i.oninput = () => { cmd({ op: 'settings', set: { [key]: +i.value } }); Snd.volume(); }; i.onchange = () => { autosave(); Snd.sfx(0); }; return i; };
    const cycle = (key, vals, names) => { const k = Math.max(0, vals.indexOf(s[key])); return button(names[k], '', () => { cmd({ op: 'settings', set: { [key]: vals[(k + 1) % vals.length] } }); autosave(); openSettings(); }); };
    row('Musik an/aus', 'Schaltet die Hintergrundmusik ganz ab oder wieder ein.', button(s.music > .001 ? 'AN' : 'AUS', s.music > .001 ? 'success' : '', () => { toggleMusic(); openSettings(); }));
    row('Musik-Lautstärke', 'Die Musikschleife im Hintergrund leiser oder lauter.', slider('music'));
    row('Soundeffekte', 'Walzen, Gewinne, Knöpfe.', slider('sfx'));
    row('Walzentempo', 'Wie lange ein Dreh dauert.', cycle('speed', ['langsam', 'normal', 'schnell', 'turbo'], ['Langsam', 'Normal', 'Schnell', 'Turbo']));
    row('Punkte-Auswertung', 'Treffer, Joker und Multiplikatoren nacheinander zeigen. Tippen überspringt.', cycle('tally', ['normal', 'schnell', 'aus'], ['Normal', 'Schnell', 'Aus']));
    row('Reduzierte Bewegung', 'Walzen stoppen fast sofort.', button(s.reduce ? 'AN' : 'AUS', s.reduce ? 'success' : '', () => { cmd({ op: 'settings', set: { reduce: !s.reduce } }); autosave(); openSettings(); }));
    row('Account', Api.guest ? 'Gast: Spielstand nur auf diesem Gerät.' : `Angemeldet als ${Api.user}. Spielstand wird online gespeichert.`, button(Api.guest ? 'Anmelden' : 'Abmelden', Api.guest ? 'primary' : 'danger', () => { closePanel(); if (Api.guest) { Api.logout(); loginScreen(); } else logout(); }));
    if (st.hasRun && screen === 'game') row('Run beenden', 'Der aktuelle Run endet, die Zusammenfassung erscheint.', button('Run beenden', 'danger', () => confirmBox('Run beenden?', 'Der aktuelle Run endet.', () => { cmd({ op: 'endRun' }); autosave(true); summaryScreen(); })));
  });
}

// ---------------- Zusammenfassung ----------------
function summaryScreen() {
  closePanel(); show('summary'); const s = st.summary; const box = $('summary');
  if (!s) return menu();
  const mode = MODE(s.mode) || {}, title = s.won ? 'GEWONNEN!' : mode.kind === 'endless' ? `ENDLOS: ABSCHNITT ${s.ante}` : 'RUN VORBEI';
  box.innerHTML = '';
  box.appendChild(band(s.won ? 'Automat gemeistert' : 'Zusammenfassung', title, null));
  box.appendChild(h('p', 'muted', s.byChoice ? 'Run beendet.' : `${num(s.score)} von ${num(s.target)} Punkten – ${esc(s.blindName)}, Abschnitt ${s.ante}.`));
  box.appendChild(h('div', 'tiles', `<div class="tile"><div class="eyebrow">Abschnitt</div><div class="v red">${s.ante}</div></div><div class="tile"><div class="eyebrow">Punkte</div><div class="v">${num(s.total)}</div></div><div class="tile"><div class="eyebrow">Bester Dreh</div><div class="v mint">${num(s.bestSpin)}</div></div><div class="tile"><div class="eyebrow">Geld</div><div class="v red">$${num(s.money)}</div></div>`));
  if (s.jokers.length) box.appendChild(h('div', '', `<div class="eyebrow">Deine Joker</div>${s.jokers.map(id => `<img src="${jArt(id)}" title="${esc((J(id) || {}).name)}" style="width:52px;margin:4px">`).join('')}`));
  if (s.syms.length) box.appendChild(h('div', '', `<div class="eyebrow">Deine Symbole</div>${s.syms.map(id => `<img src="${sArt(id)}" style="width:40px;margin:3px">`).join('')}`));
  if (s.unl.length) box.appendChild(h('p', 'mint', '<b>Neu: ' + s.unl.map(u => esc((IDX.achievements[u] || {}).name || u)).join(', ') + '</b>'));
  const rb = h('div', 'rowbtns');
  rb.appendChild(button('Hauptmenü', '', () => { cmd({ op: 'clearSummary' }); menu(); }));
  rb.appendChild(button('NOCHMAL', 'primary grow', () => { cmd({ op: 'clearSummary' }); startMode(s.mode, true); }));
  box.appendChild(rb);
  Snd.track(s.won ? 'victory' : 'menu');
}

// ---------------- Fortschritt ----------------
let progTab = 'story', colCat = 'joker';
function progress(tab) {
  progTab = tab || progTab; show('progress'); const m = M(), unl = m.unlocked || [];
  const tabs = $('prog-tabs'); tabs.innerHTML = '';
  for (const [id, n] of [['story', 'Story & Endlos'], ['col', 'Sammlung'], ['stats', 'Statistiken'], ['unl', 'Freischaltungen']]) { const b = button(n, 'tab' + (progTab === id ? ' on' : ''), () => progress(id)); tabs.appendChild(b); }
  const c = $('prog-content'); c.innerHTML = '';
  const disc = (t, id) => !!(m.disc && m.disc[t] && m.disc[t].includes(id));
  if (progTab === 'story') {
    storyWorldList(c, disc);   // 20 Welten mit ihren Szenen (worlds.js)
    c.appendChild(h('div', 'tiles ptiles', `<div class="tile"><div class="eyebrow">Höchster Abschnitt</div><div class="v red">${num((m.stats || {}).endless_bestAnte)}</div></div><div class="tile"><div class="eyebrow">Meiste Punkte</div><div class="v">${num((m.stats || {}).endless_bestScore)}</div></div><div class="tile"><div class="eyebrow">Größter Dreh</div><div class="v mint">${num((m.stats || {}).endless_bestSpin)}</div></div><div class="tile"><div class="eyebrow">Endlos-Runs</div><div class="v">${num((m.stats || {}).endless_runs)}</div></div>`));
  } else if (progTab === 'col') {
    setTimeout(() => Tut.event('collection'), 0);
    const cats = h('div', 'tabs'); for (const [id, n] of [['joker', 'Joker'], ['sym', 'Symbole'], ['kombo', 'Kombos'], ['cons', 'Karten'], ['upg', 'Upgrades'], ['boss', 'Bosse']]) cats.appendChild(button(n, 'tab' + (colCat === id ? ' on' : ''), () => { colCat = id; progress('col'); }));
    c.appendChild(cats);
    // Joker und Symbole: je Welt, mit Besitz, Fragmenten, Stufe und Aufwerten (worlds.js)
    if (colCat === 'joker' || colCat === 'sym') {
      colWorldBar(c, () => progress('col'));
      const list = (colCat === 'joker' ? D.jokers : D.symbols).filter(x => (x.deck || 1) === colDeck).sort((a, b) => (ownsItem(colCat, b.id) - ownsItem(colCat, a.id)) || (b.rar - a.rar));
      const own = list.filter(x => ownsItem(colCat, x.id)).length, fr = list.reduce((a, x) => a + (ownsItem(colCat, x.id) ? fragOf(x.id) : 0), 0);
      c.appendChild(h('div', 'col-sum', `<span class="pill red">${own} von ${list.length} im Besitz</span>${fr ? `<span class="pill">${num(fr)} Fragmente</span>` : ''}${tip(`Doppelte aus Kisten werden zu Fragmenten. Damit wertest du einen Joker oder ein Symbol auf (bis Stufe ${D.crates.maxLevel}); jede Stufe verstärkt die Wirkung um ${Math.round(D.crates.levelBonus * 100)} %. Aufwerten passiert nur, wenn du den Knopf drückst.`, 'Fragmente & Stufen')}`));
      const g = h('div', 'cgrid2'); g.dataset.fit = 'col-' + colCat + colDeck;
      for (const it of list) g.appendChild(colItem(colCat, it));
      c.appendChild(g); runFits($('scr-progress')); refit($('scr-progress')); return;
    }
    if (colCat === 'kombo') colWorldBar(c, () => progress('col'));
    const items = []; let known = 0;
    const entry = (art, ok, t, s, col) => `<div class="entry tiptap${ok ? '' : ' locked'}" data-tipt="${esc(t)}" data-tip="${esc(s)}">${art ? `<img src="${art}">` : '<img src="art/Icons/lock.png">'}<div><div class="t" style="color:${col || 'inherit'}">${esc(t)}</div><div class="s">${esc(s)}</div></div></div>`;
    const lockText = l => { const a = IDX.achievements[l]; return a ? `Freischaltung „${a.name}“: ${a.desc}` : 'Gesperrt'; };
    // Joker als Kartenraster: entdeckt = Karte, unentdeckt = Silhouette, gesperrt = Schloss (antippen zeigt Details)
    if (colCat === 'kombo') for (const j of D.jokers) { if (!j.combo || j.combo < j.id || (j.deck || 1) !== colDeck) continue; const pj = J(j.combo); if (!pj) continue; const a = disc('joker', j.id), b = disc('joker', pj.id); if (a && b) known++; const half = (d, ok) => ok ? `<div><img src="${jArt(d.id)}"><div style="font-size:11px;font-weight:800;color:${RAR[d.rar]}">${esc(d.name)}</div></div>` : '<div><div class="q">?</div><div class="faint" style="font-size:11px">???</div></div>'; items.push(`<div class="combo-card${a && b ? ' done' : ''}"><div class="pair">${half(j, a)}<b style="font-family:Bangers;font-size:26px;color:${a && b ? 'var(--red)' : 'var(--faint)'}">+</b>${half(pj, b)}</div><div style="font-size:11px;margin-top:6px" class="${a && b ? 'red' : 'muted'}">${a && b ? esc(j.comboFx) : a || b ? 'Ein Partner fehlt noch. Er taucht im Shop häufiger auf, wenn du den anderen hast.' : 'Unentdeckte Kombo'}</div></div>`); }
    if (colCat === 'cons') for (const cd of D.cards) { const d = disc('cons', cd.id); if (d) known++; items.push(d ? entry(`art/Icons/${cd.id}.png`, true, cd.name, cd.fx, RAR[cd.rar]) : entry(null, false, 'Unentdeckte Karte', 'Erscheint im Shop.')); }
    if (colCat === 'upg') for (const u of D.upgrades) { const o = isOpen(u.lock, unl), d = disc('upg', u.id); if (d) known++; items.push(!o ? entry(null, false, 'Gesperrtes Upgrade', lockText(u.lock)) : entry('art/Icons/upg.png', d, d ? `${u.name} · max. ${u.max}` : 'Unentdecktes Upgrade', d ? u.fx : 'Erscheint im Shop.')); }
    if (colCat === 'boss') for (const b of D.bosses) { const d = disc('boss', b.id) || (b.deck > 0 && deckState(b.deck).beaten), main = b.deck > 0; if (d) known++; items.push(entry(main ? (d || deckOpen(b.deck) ? cArt(b.art || b.id) : null) : 'art/Icons/jester.png', d, d ? (main ? `Welt ${b.deck} · ${b.name}` : b.name) : main ? `Hauptboss Welt ${b.deck}` : 'Unbekannter Wächter', d ? b.desc.replace('{line}', 'eine Linie').replace('{reel}', 'X').replace('{sym}', 'dein häufigstes Symbol') : main ? `Wartet in Abschnitt 8 von ${DECK(b.deck).short || DECK(b.deck).name}.` : 'Begegne ihm in einem Boss Blind.', d ? 'var(--coral)' : '')); }
    c.appendChild(h('div', '', `<span class="pill red">${known} von ${items.length} entdeckt</span>`));
    const g = h('div', colCat === 'joker' ? 'jgrid' : colCat === 'kombo' ? 'grid3 kgrid' : 'grid3 cgrid'); g.style.marginTop = '10px'; g.dataset.fit = 'col-' + colCat; g.innerHTML = items.join(''); c.appendChild(g);
  } else if (progTab === 'stats') {
    const s = m.stats || {}; const rows = [['Runs', s.runs], ['Siege', s.wins], ['Niederlagen', s.losses], ['Bester Abschnitt', s.bestAnte], ['Größter Dreh', s.bestSpin], ['Drehs gesamt', s.spins], ['Bosse besiegt', s.bossWins], ['Spielzeit (Min.)', Math.round((s.time || 0) / 60)]];
    c.appendChild(h('div', 'tiles stiles', rows.map(([l, v]) => `<div class="tile"><div class="eyebrow">${l}</div><div class="v">${num(v || 0)}</div></div>`).join('')));
  } else {
    const g = h('div', 'grid3 cgrid'); g.dataset.fit = 'unl';
    for (const a of D.achievements) { const ok = unl.includes(a.id); g.appendChild(h('div', 'entry tiptap' + (ok ? '' : ' locked'), `<img src="art/Icons/${ok ? 'upg' : 'lock'}.png"><div><div class="t" style="color:${ok ? 'var(--mint)' : 'inherit'}">${esc(a.name)}</div><div class="s">${esc(a.desc)}</div></div>`)); g.lastChild.dataset.tipt = a.name; g.lastChild.dataset.tip = a.desc; }
    c.appendChild(g);
  }
  runFits($('scr-progress')); refit($('scr-progress'));
}

// ---------------- Manga-Seiten ----------------
const LAYOUT = { '1': ['1fr', '1fr', ['1/2/2/3']], '2h': ['1fr 1fr', '1fr', ['1/1/2/2', '1/2/2/3']], '2v': ['1fr', '1fr 1fr', ['1/1/2/2', '2/1/3/2']], '3': ['1fr 1fr', '1.1fr 1fr', ['1/1/2/3', '2/1/3/2', '2/2/3/3']], '4': ['1fr 1fr', '1fr 1fr', ['1/1/2/2', '1/2/2/3', '2/1/3/2', '2/2/3/3']] };
let scene = null;
// Szenen: prolog/epilog global, w<N>_intro|boss|outro|defeat = Kapitel der Welt N (chapters[N-1])
function sceneDef(id) { if (STORY.scenes[id]) return STORY.scenes[id]; const m = /^(?:w|ch)(\d+)_(\w+)$/.exec(id); if (!m) return null; const ch = STORY.chapters.find(c => c.n === +m[1]) || STORY.chapters[+m[1] - 1]; const s = ch && ch.scenes && ch.scenes[m[2]]; return s && s.length ? s : null; }
function playScenes(ids, then, onlyUnseen = true) {
  const m = M(), seen = id => m.disc && m.disc.scene && m.disc.scene.includes(id);
  const play = ids.filter(id => sceneDef(id) && (!onlyUnseen || !seen(id)));
  if (!play.length) { then && then(); return; }
  for (const id of play) cmd({ op: 'discover', type: 'scene', id }); autosave();
  const f0 = play[0]; Snd.track(f0.endsWith('_boss') ? 'boss' : f0.endsWith('_outro') ? 'victory' : 'story'); Snd.sfx(9);
  const wm = /^w(\d+)_/.exec(play.find(id => /^w\d+_/.test(id)) || ''); $('scr-story').setAttribute('style', wm ? deckVars(DECK(+wm[1])) : '');   // Weltfarben als Akzent
  scene = { pages: play.flatMap(id => sceneDef(id)), i: 0, then };
  closePanel(); show('story'); ProgFx.defer(); renderPage();
}
function renderPage() {
  const pg = scene.pages[scene.i], L = LAYOUT[pg.layout] || LAYOUT['3'], box = $('page');
  box.style.gridTemplateColumns = L[0]; box.style.gridTemplateRows = L[1]; box.innerHTML = '';
  (pg.panels || []).forEach((pn, k) => {
    const e = h('div', 'mpanel bg-' + (pn.bg || 'tone')); e.style.gridArea = L[2][k] || 'auto'; e.style.animationDelay = (k * .18) + 's';
    const ch = pn.art && STORY.characters[pn.art];
    e.innerHTML = `${ch ? `<img class="ch ${pn.pos || 'center'}" src="${cArt(ch.art)}">` : ''}${pn.caption ? `<div class="cap">${esc(pn.caption)}</div>` : ''}${(pn.bubbles || []).map(b => `<div class="bub"><b>${esc(upper((STORY.characters[b.who] || {}).name || ''))}</b>${esc(b.text)}</div>`).join('')}${pn.sfx ? `<div class="sfx">${esc(pn.sfx)}</div>` : ''}`;
    box.appendChild(e);
  });
  $('pg-num').innerHTML = `<span class="pgw">SEITE </span>${scene.i + 1} / ${scene.pages.length}`; $('pg-prev').disabled = scene.i === 0;
}
$('pg-next').onclick = () => { if (!scene) return; Snd.sfx(8); if (scene.i < scene.pages.length - 1) { scene.i++; renderPage(); } else endScene(); };
$('pg-prev').onclick = () => { if (scene && scene.i > 0) { scene.i--; Snd.sfx(8); renderPage(); } };
$('pg-skip').onclick = () => endScene();
$('page').onclick = () => $('pg-next').click();
function endScene() { const t = scene && scene.then; scene = null; if (t) t(); else menu(); }

let lastMusic = .35;
function toggleMusic() { const s = M().settings; if (s.music > .001) { lastMusic = s.music; cmd({ op: 'settings', set: { music: 0 } }); } else cmd({ op: 'settings', set: { music: lastMusic > .001 ? lastMusic : .35 } }); Snd.volume(); autosave(); toast(M().settings.music > .001 ? 'Musik an' : 'Musik aus'); }
['mute-game', 'mute-menu'].forEach(id => { const b = $(id); if (b) b.onclick = () => { toggleMusic(); b.classList.toggle('mute-off', M().settings.music <= .001); }; });

// ---------------- Kisten: siehe worlds.js (3 Ränge, 1 Joker + 3 Symbole, Fragmente) ----------------

// ---------------- Fortschritt: Manga Coins, Level, Freischaltungen, Herausforderungen ----------------
// Freischaltungen hängen am Story-Fortschritt in Welt 1 (24 Level = 8 Abschnitte × 3)
const FEAT_NAME = { coins: 'Manga Coins', symCrates: 'Gewöhnliche Kisten kaufen', collection: 'Sammlung & Fortschritt', challenges: 'Herausforderungen', jokerCrates: 'Epische & legendäre Kisten', endless: 'Endlos-Modus' };
function levelName(l) { if (l <= 0) return 'dem Tutorial'; const c = Math.floor((l - 1) / 3) + 1, b = (l - 1) % 3 + 1; return `Welt 1 · Abschnitt ${c} · Level ${b}`; }
function curLevel() { const L = (st.prog || {}).levels || 0; return Math.min(24, L + 1); }
function isJokerOwned(j, unl) { return j.rar === ((D.crates || {}).jokerRar ?? 3) ? unl.includes('#' + j.id) : isOwned(j, unl); }
function nextUnlock() { const P = st.prog || {}, ua = P.unlockAt || {}; let best = null; for (const f in ua) if (!(P.features || {})[f] && FEAT_NAME[f] && (!best || ua[f] < ua[best])) best = f; return best ? { f: best, name: FEAT_NAME[best], at: ua[best] } : null; }
function renderMenuProgress() {
  const P = st.prog || {}, cur = highestOpen(), d = DECK(cur), ds = deckState(cur), lv = Math.min(24, ds.levels || 0);
  const beaten = (P.decks || []).filter(x => x.beaten).length, pct = Math.round(lv / 24 * 100), nx = nextUnlock(), open = (P.challenges || []).filter(c => !c.done).length;
  const pair = (D.crates || {}).bossPair || 2, toCrate = pair - ((P.mainBoss || 0) % pair);
  const foot = $('menu-foot'); foot.className = 'mprog ink-panel'; foot.setAttribute('style', deckVars(d));
  foot.innerHTML = `<div class="mp-head"><span>${P.tutDone ? `WELT ${cur} · ${esc(upper(d.short || d.name))}` : 'TUTORIAL'}</span><b>${ds.beaten ? 'BEFREIT' : lv + '/24'}</b></div>
    <div class="bar mp-wbar"><i style="width:${ds.beaten ? 100 : pct}%"></i></div>
    <div class="mp-next">${(P.features || {}).coins ? `<span class="coin">C</span><b>${num(P.coins || 0)}</b> Coins · ` : ''}${nx ? `Als Nächstes: <b>${esc(nx.name)}</b>` : `<b>${beaten}</b>/${deckCount()} Welten befreit`}</div>`;   // Übersicht: eine Zeile statt Zahlenraster (Details unter Fortschritt)
  void open; void toCrate;
  foot.onclick = () => openProgressInfo();
}
let progInfoTab = 'unl';
function openProgressInfo(tab) {
  progInfoTab = tab || progInfoTab;
  openPanel('proginfo', p => {
    const P = st.prog || {}, ua = P.unlockAt || {}, F = P.features || {};
    p.appendChild(band('Dein Weg', 'FORTSCHRITT'));
    const tabs = h('div', 'tabs pi-tabs');
    for (const [id, n] of [['unl', 'Freischaltungen'], ['chg', F.challenges ? `Herausforderungen · ${(P.challenges || []).filter(c => !c.done).length} offen` : 'Herausforderungen 🔒'], ['help', 'Spielhilfe']]) tabs.appendChild(button(n, 'tab' + (progInfoTab === id ? ' on' : ''), () => openProgressInfo(id)));
    tabs.insertAdjacentHTML('beforeend', tip(`Jedes Story-Level gibt beim ersten Abschluss Manga Coins. Am Ende jeder Welt wartet ihr Hauptboss – besiegst du ihn, öffnet sich die nächste Welt. Je ${(D.crates || {}).bossPair || 2} besiegte Hauptbosse gibt es eine Gratis-Kiste. Mit Coins kaufst du Kisten mit Jokern und Symbolen aus deinen offenen Welten. Herausforderungen geben zusätzliche Coins.`, 'Dein Weg'));
    p.appendChild(tabs);
    if (progInfoTab === 'unl') {
      const rows = Object.keys(FEAT_NAME).sort((a, b) => ua[a] - ua[b]).map(f => `<div class="fu-row ${F[f] ? 'ok' : ''}"><span>${F[f] ? '✔' : '🔒'}</span><b>${esc(FEAT_NAME[f])}</b><i>${F[f] ? 'freigeschaltet' : 'nach ' + levelName(ua[f])}</i></div>`).join('');
      p.appendChild(h('div', 'fu-list', rows));
    } else if (progInfoTab === 'help') p.appendChild(Guide.list());
    else if (F.challenges) p.appendChild(challengeList());
    else p.appendChild(h('p', 'muted', `Herausforderungen werden nach ${levelName(ua.challenges)} freigeschaltet.`));
  });
}
function challengeList() {
  const P = st.prog || {}, box = h('div', 'chg-list'); box.dataset.fit = 'chg';
  const doneOf = c => !!((P.challenges || []).find(x => x.id === c.id) || {}).done;
  for (const c of [...(D.challenges || [])].sort((a, b) => doneOf(a) - doneOf(b))) { const s = (P.challenges || []).find(x => x.id === c.id) || {}; const pr = Math.min(1, (s.prog || 0) / (c.goal || 1));
    box.appendChild(h('div', 'chg' + (s.done ? ' done' : ''), `<div class="chg-t"><b>${esc(c.name)}</b><span class="coin">C</span>${c.coins}</div><div class="chg-d">${esc(c.desc)}</div><div class="bar"><i style="width:${Math.round(pr * 100)}%"></i></div><div class="chg-s">${s.done ? 'ERLEDIGT' : c.goal > 1 ? `${num(Math.min(s.prog || 0, c.goal))} / ${num(c.goal)}` : 'offen'}</div>`)); }
  return box;
}
// ---- Ereignisse aus dem Spielkern → Banner/Animationen ----
const ProgFx = (() => {
  const q = []; let busy = false, cur = null, wait = 0;
  function show(kind, title, sub, cls, x) { q.push({ kind, title, sub, cls, x }); if (!busy) next(); }
  function next() {
    if (typeof screen !== 'undefined' && screen === 'story' && q.length) { busy = true; clearTimeout(wait); wait = setTimeout(next, 600); return; }   // erst nach der Manga-Szene zeigen
    const it = q.shift(); if (!it) { busy = false; return; } busy = true;
    const el = h('div', 'pbanner ' + (it.cls || ''), it.x && it.x.html ? it.x.html : `<div class="pb-burst"></div><div class="pb-in">${it.x && it.x.pre ? it.x.pre : ''}<div class="pb-k">${esc(it.kind)}</div><div class="pb-t">${esc(it.title)}</div>${it.sub ? `<div class="pb-s">${esc(it.sub)}</div>` : ''}</div>`);
    if (it.x && it.x.style) el.setAttribute('style', it.x.style);
    document.body.appendChild(el); Snd.sfx(it.cls === 'world' ? 15 : it.cls === 'big' || it.cls === 'gcrate' ? 11 : 1);
    const dur = it.cls === 'world' ? 4200 : it.cls === 'big' || it.cls === 'gcrate' ? 2600 : 1600;   // Übersicht: kleine Banner kürzer
    let gone = false; const fin = () => { if (gone) return; gone = true; cur = null; el.remove(); next(); };
    cur = { it, el, stop: () => { gone = true; cur = null; el.remove(); } };
    el.onclick = fin;
    setTimeout(() => { el.classList.add('out'); setTimeout(fin, 300); }, dur);
  }
  // Manga-Szene beginnt: laufendes Banner zurück in die Warteschlange (erscheint nach der Szene)
  function defer() { if (!cur) return; const it = cur.it; cur.stop(); q.unshift(it); busy = true; clearTimeout(wait); wait = setTimeout(next, 600); }
  return { defer, handle(events) {
    let coins = 0;
    for (const e of events) {
      const [k, a, b] = e.split(':');
      if (k === 'coins') coins += +a;
      else if (k === 'level') show('LEVEL GESCHAFFT', levelName(+a), (+a < 24 ? 'Weiter mit ' + levelName(+a + 1) : 'Story abgeschlossen!'));
      else if (k === 'chapter') show('ABSCHNITT GESCHAFFT', `Welt 1 · Abschnitt ${a}`, 'Bonus-Coins für deinen Fortschritt!', 'big');
      else if (k === 'unlock') { if (a === 'story') show('TUTORIAL GESCHAFFT', 'DIE WELTENREISE BEGINNT', 'Vor jedem neuen Run wählst du deine Welt', 'big'); else if (FEAT_NAME[a]) show('NEU FREIGESCHALTET', FEAT_NAME[a], 'Zu finden im Hauptmenü', 'big'); }
      else if (k === 'deck') show('', '', '', 'world', worldBurstHtml(+a));
      else if (k === 'crate') show('GRATIS-KISTE!', `${upper(rankName(+a))}E KISTE`, `Für ${(D.crates || {}).bossPair || 2} besiegte Hauptbosse · öffnen unter KISTEN`, 'gcrate', { pre: crateBox(+a) });
      else if (k === 'upgrade') { const d = J(a) || SYM(a); show(`STUFE ${b} ERREICHT`, d ? d.name : a, `Wirkung +${Math.round(+b * ((D.crates || {}).levelBonus || 0) * 100)} %`); }
      else if (k === 'chg') { const c = (D.challenges || []).find(x => x.id === a); show('HERAUSFORDERUNG GESCHAFFT', c ? c.name : a, c ? `+${c.coins} Manga Coins` : ''); }
    }
    if (coins > 0 && ((st.prog || {}).features || {}).coins !== false) coinPop(coins);
  } };
})();
function coinPop(n) { const el = h('div', 'coinpop', `<span class="coin">C</span>+${num(n)}`); document.body.appendChild(el); setTimeout(() => el.remove(), 1800); }

// ---------------- Tutorial-Weg (22 Schritte über die ganze Story, jeder Schritt im eigenen Bereich) ----------------
// on: Bereich (game, shop, crates, col, story, chg, menu) · gate: Freischaltung, ab der der Schritt kommt · way: Weg dorthin
const Tut = (() => {
  const S = [
    { t: 'Die Slotmaschine', x: 'Das ist dein Automat. Er hat drei Walzen voller Symbole. Bei jedem Dreh bleiben die Walzen stehen. Liegen passende Symbole auf einer Gewinnlinie, bekommst du Punkte.', on: 'game', hl: '#reels', next: true },
    { t: 'Erster Dreh', x: 'Tippe auf DREHEN und lass die Walzen laufen. Jede Runde hat nur wenige Drehs, also zählt jeder.', on: 'game', hl: '#spin-btn', done: o => o.op === 'spin' },
    { t: 'Chips × Mult', x: 'Jedes Symbol bringt Chips. Bei einem Treffer gilt: Chips × Mult = Punkte. Unter den Walzen siehst du nach jedem Dreh genau, wie gerechnet wurde.', on: 'game', hl: '#status', next: true },
    { t: 'Gewinnlinien', x: 'Drei gleiche Symbole auf einer aktiven Linie zählen dreifach, zwei nebeneinander einfach. Am Anfang hast du nur eine Linie. Weitere Linien kaufst du später im Shop.', on: 'game', hl: '#reels', next: true },
    { t: 'Das Rundenziel', x: 'Oben stehen das Punktziel und deine übrigen Drehs. Erreiche das Ziel, bevor die Drehs ausgehen. Jeder Abschnitt hat 3 Runden, die dritte ist ein Boss.', on: 'game', hl: '#hud-stats', next: true },
    { t: 'Erste Runde schaffen', x: 'Dreh weiter, bis du das Punktziel erreichst. Danach geht es automatisch in den Shop.', on: 'game', hl: '#spin-btn', done: () => st.hasRun && R().phase === 'shop' },
    { t: 'Der Shop', x: 'Willkommen im Shop! Hier gibst du das Geld aus, das du in der Runde verdient hast. Tippe auf ein Angebot, um genau zu lesen, was es kann. Geld, das du sparst, bringt Zinsen.', on: 'shop', next: true },
    { t: 'Dein erster Joker', x: 'Joker wirken bei jedem Dreh: mehr Chips, mehr Mult oder besondere Effekte. Kaufe jetzt einen Joker. Er erscheint in deiner Joker-Leiste.', on: 'shop', hl: '.item:has(.kind)', done: () => st.hasRun && R().jokers.length > 0 },
    { t: 'Symbole einsetzen', x: 'Kaufe ein Symbol. Danach wählst du eine Walze und das Symbol, das es ersetzen soll. So machst du deine Walzen Schritt für Schritt stärker.', on: 'shop', done: (o, s0) => (st.hasRun && invCount() > s0) || (o.op === 'swapSym' && st.res && st.res.ok) },
    { t: 'Zur nächsten Runde', x: 'Fertig eingekauft? Tippe unten auf WEITER. Die nächste Runde hat ein höheres Punktziel.', on: 'shop', done: () => st.hasRun && R().phase !== 'shop' },
    { t: 'Deine Joker-Leiste', x: 'Hier siehst du deine Joker. Sie wirken bei jedem Dreh nacheinander. Tippe einen Joker an, um seine Wirkung zu lesen. Gute Kombinationen geben Extra-Bonus.', on: 'game', next: true },
    { t: 'Der Kisten-Bereich', x: 'Das ist der Kisten-Bereich. Hier kaufst du mit Manga Coins Kisten. Coins bekommst du für jedes geschaffte Story-Level. Als Geschenk liegt hier schon eine Kiste für dich bereit!', on: 'crates', gate: 'symCrates', next: true, way: 'Neu freigeschaltet: KISTEN. Tippe oben auf MENÜ und dann auf KISTEN. Dein Run bleibt gespeichert.' },
    { t: 'Kiste öffnen', x: 'Öffne jetzt deine Geschenk-Kiste. Tippe dazu auf ÖFFNEN bei der Kiste.', on: 'crates', gate: 'symCrates', done: o => o.op === 'openCrate' && st.res && st.res.ok, way: 'Gehe im Hauptmenü zu KISTEN und öffne deine Geschenk-Kiste.' },
    { t: 'Was in Kisten steckt', x: 'Jede Kiste bringt 1 Joker und 3 Symbole. Neues gehört dir für immer und taucht ab jetzt im Shop auf. Doppelte werden zu Fragmenten. Damit wertest du später in der Sammlung auf.', on: 'crates', gate: 'symCrates', next: true, way: 'Gehe im Hauptmenü zurück zu KISTEN.' },
    { t: 'Die Bossrunde', x: 'Jede dritte Runde ist ein Boss. Er hat eine gemeine Regel, zum Beispiel halbierter Mult oder eine gesperrte Linie. Die Regel steht oben. Plane deine Drehs darum herum.', on: 'boss', next: true },
    { t: 'Die Sammlung', x: 'Das ist deine Sammlung. Hier siehst du alle Joker und Symbole, die du besitzt. Graue Felder hast du noch nicht. Tippe ein Bild an, um alles darüber zu lesen.', on: 'col', gate: 'collection', next: true, way: 'Neu freigeschaltet: SAMMLUNG. Öffne im Hauptmenü FORTSCHRITT, dort den Reiter Sammlung.' },
    { t: 'Aufwerten', x: 'Mit Fragmenten aus doppelten Kisten-Inhalten wertest du Joker und Symbole auf, bis Stufe 5. Jede Stufe macht sie stärker. Aufgewertet wird nur, wenn du selbst den Knopf drückst.', on: 'col', gate: 'collection', next: true, way: 'Öffne im Hauptmenü FORTSCHRITT, dort den Reiter Sammlung.' },
    { t: 'Dein Story-Weg', x: 'Hier siehst du deinen Weg durch die Welten. Jede Welt hat 8 Abschnitte. Besiegte Bosse und gelesene Manga-Seiten kannst du hier jederzeit nachlesen.', on: 'story', gate: 'collection', next: true, way: 'Tippe oben auf den Reiter Story & Endlos.' },
    { t: 'Herausforderungen', x: 'Neu: Herausforderungen. Das sind besondere Ziele, zum Beispiel viele Punkte mit einem Dreh. Jede geschaffte Herausforderung bringt Extra-Coins.', on: 'chg', gate: 'challenges', next: true, way: 'Neu freigeschaltet: HERAUSFORDERUNGEN. Tippe im Hauptmenü unten auf den STORY-Kasten und dann auf Herausforderungen.' },
    { t: 'Neue Kisten-Ränge', x: 'Ab jetzt gibt es epische und legendäre Kisten. Sie kosten mehr Coins, bringen aber seltenere Joker und Symbole. Die Chancen stehen bei jeder Kiste.', on: 'crates', gate: 'jokerCrates', next: true, way: 'Neu freigeschaltet: bessere Kisten. Öffne im Hauptmenü KISTEN.' },
    { t: 'Legendäre Symbole', x: 'Ab jetzt können legendäre Symbole erscheinen. Sie haben einen goldenen Rahmen und sehr starke Fähigkeiten. Du findest sie in Kisten und im Shop.', on: 'col', gate: 'legendSyms', next: true, way: 'Neu: legendäre Symbole. Öffne im Hauptmenü FORTSCHRITT, dort die Sammlung.' },
    { t: 'Endlosmodus', x: 'Geschafft: Der Endlosmodus ist offen! Dort spielst du ohne Ende immer weiter und jagst deinen Rekord. Damit kennst du jetzt alle Bereiche. Viel Spaß!', on: 'menu', gate: 'endless', next: true, way: 'Neu freigeschaltet: ENDLOSMODUS. Schau ins Hauptmenü.' },
  ];
  // Spielhilfe-Lektionen, die ein Schritt schon erklärt (Kiko wiederholt sie nicht)
  const LESSON = { 6: 'money', 14: 'boss', 17: 'chapter', 18: 'challenges', 19: 'jokerCrates', 20: 'legendSyms', 21: 'endless' };
  let base = 0, hl = null, lastStep = -1;
  const invCount = () => { const inv = (st.hasRun && R().inv) || {}; return Array.isArray(inv) ? inv.reduce((a, x) => a + (x[1] || 0), 0) : Object.values(inv).reduce((a, b) => a + b, 0); };
  const active = () => st.prog && !st.prog.tutDone && Core;
  // gespeichert als 100 + Schritt; alte Spielstände (0–15 vom früheren 15er-Tutorial) passend übernehmen
  const step = () => { const r = (st.prog && st.prog.tutStep) || 0; return r >= 100 ? Math.min(S.length, r - 100) : r <= 5 ? Math.max(0, r) : r <= 8 ? 6 : r <= 12 ? 11 : 15; };
  const flags = () => (st.meta && st.meta.flags) || [];
  function go(n) {
    for (let i = 0; i < Math.min(n, S.length); i++) if (LESSON[i] && !flags().includes('guide:' + LESSON[i])) cmd({ op: 'guide', id: LESSON[i] });
    if (n >= S.length) { cmd({ op: 'tutorial', step: 100 + S.length, done: true }); autosave(true); ProgFx && ProgFx.handle(['unlock:story']); toast('Tutorial geschafft! Du kennst jetzt alle Bereiche.'); render(); if (screen === 'menu') menu(); return; }
    cmd({ op: 'tutorial', step: 100 + n }); autosave(); base = invCount(); render(); if (screen === 'menu') menu();
  }
  function where() {
    const ov = !$('overlay').classList.contains('hidden');
    if (ov) return panelKind === 'shop' ? 'shop' : panelKind === 'crates' ? 'crates' : panelKind === 'proginfo' ? (progInfoTab === 'chg' ? 'chg' : 'proginfo') : 'panel';
    if (screen === 'progress') return progTab === 'col' ? 'col' : progTab === 'story' ? 'story' : 'progress';
    return screen;   // game, menu, story, login, …
  }
  // ist der Schritt jetzt dran? (Freischaltung da, Grundlagen nur im ersten Abschnitt, Boss nur im Bosskampf)
  function gateOk(s) {
    const Fe = (st.prog || {}).features || {};
    if (s.gate && !Fe[s.gate]) return false;
    if (s.on === 'game' || s.on === 'boss') { if (!st.hasRun) return false; return s.on === 'boss' ? !!st.bossOn : !st.bossOn && R().ante === 1; }
    if (s.on === 'shop') return st.hasRun && R().ante === 1;
    return true;
  }
  function here(s, w) { if (s.on === 'boss') return w === 'game' && !!st.bossOn && $('boss-band').classList.contains('hidden'); return s.on === w; }
  function render() {
    let box = $('tut'); if (!active()) { if (box) box.remove(); clearHl(); return; }
    let n = step();
    if (n >= S.length) { go(S.length); return; }
    // wer die Grundlagen im ersten Abschnitt verpasst hat, macht beim Kisten-Bereich weiter
    if (n <= 10 && st.hasRun && R().ante > 1) { go(11); return; }
    const s = S[n], Fe = (st.prog || {}).features || {};
    // Geschenk-Kiste erst, wenn der Kisten-Bereich wirklich offen ist
    if (n >= 11 && n <= 13 && Fe.symCrates && !flags().includes('tutCrate')) { cmd({ op: 'tutCrate' }); autosave(); if (screen === 'menu') menu(); }
    if (n !== lastStep) { lastStep = n; base = invCount(); }
    const w = where(), ok = gateOk(s), at = ok && here(s, w);
    // nicht im Bereich: nur zwischen den Runden (Shop, Menü, Fortschritt, Kisten) den Weg zeigen, nie beim Drehen
    const pointer = ok && !at && s.way && ['shop', 'menu', 'crates', 'proginfo', 'chg', 'col', 'story', 'progress'].includes(w);
    const show = at || pointer;
    if (!box) { box = h('div', 'tutbox'); box.id = 'tut'; document.body.appendChild(box); }
    box.classList.toggle('hidden', !show); box.classList.toggle('way', !!pointer);
    const key = n + '|' + show + '|' + at + '|' + w; if (box.dataset.k === key) return; box.dataset.k = key;
    const act = at ? (s.next ? '<button class="btn primary tut-next">WEITER</button>' : '<div class="tut-wait">Führe die Aktion aus, dann geht es weiter.</div>') : '<div class="tut-wait">Dort wird alles genau erklärt.</div>';
    box.innerHTML = `<div class="tut-top"><span class="tut-n">TUTORIAL ${n + 1}/${S.length}${at ? '' : ' · WEG'}</span><a class="tut-skip">Überspringen</a></div><div class="tut-t">${esc(s.t)}</div><div class="tut-x">${esc(at ? s.x : s.way)}</div><div class="tut-dots">${S.map((_, i) => `<i class="${i < n ? 'ok' : i === n ? 'cur' : ''}"></i>`).join('')}</div>${act}`;
    const nb = box.querySelector('.tut-next'); if (nb) nb.onclick = () => { Snd.sfx(0); go(n + 1); };
    box.querySelector('.tut-skip').onclick = () => confirmBox('Tutorial überspringen?', 'Du kannst trotzdem alles normal spielen. Die Story-Freischaltungen kommen wie gewohnt mit deinem Fortschritt.', () => { cmd({ op: 'tutorial', done: true }); autosave(true); render(); if (screen === 'menu') menu(); });
    clearHl(); box.classList.remove('top'); if (at && s.hl) { const el = document.querySelector(s.hl); if (el) { el.classList.add('tut-hl'); hl = el; placeBox(box, el); } }
  }
  // Handy: Kasten weicht nach oben aus, wenn er das markierte Element verdecken würde
  function placeBox(box, el) { const a = box.getBoundingClientRect(), b = el.getBoundingClientRect(); if (a.top < b.bottom - 6 && a.bottom > b.top + 6 && b.top > a.height + 20) box.classList.add('top'); }
  function clearHl() { if (hl) hl.classList.remove('tut-hl'); hl = null; }
  function onCmd(o) {
    if (!active() || !o || o.op === 'tutorial' || o.op === 'tutCrate' || o.op === 'guide') return;
    const n = step(), s = S[n]; if (s && s.done && gateOk(s) && s.done(o, base)) go(n + 1); else setTimeout(render, 0);
  }
  // sichtbar = Kasten zeigt gerade etwas (dann wartet Kikos Spielhilfe)
  const visible = () => { const b = $('tut'); return !!(active() && b && !b.classList.contains('hidden')); };
  // Menü: welcher Bereich ist gerade dran? (zum Hervorheben der Knöpfe)
  const area = () => { if (!active()) return ''; const n = step(), s = S[n]; return s && gateOk(s) ? s.on : ''; };
  setInterval(() => { if (active()) render(); else if ($('tut')) render(); }, 600);
  const basics = () => !!(active() && step() < 11);   // in den Grundlagen keine zusätzlichen Tipps
  return { onCmd, render, visible, area, basics, event(name) { onCmd({ op: '#' + name }); } };
})();

// ---------------- Spielhilfe im Story-Verlauf: Kiko erklärt jeden Bereich, sobald er relevant wird (Story.json "guide") ----------------
const Guide = (() => {
  let cur = null, replay = false, cool = 0;
  // Texte, die noch das alte Kisten-/Kapitel-System beschreiben, hier an die 20 Welten anpassen (Quelle: Story.json "guide")
  const FIX = {
    boss: { text: 'Jedes dritte Level ist ein Boss mit einer eigenen gemeinen Regel, zum Beispiel halbierter Mult, eine gesperrte Linie oder ein gefesselter Joker. Die Regel steht oben am Automaten. In Abschnitt 8 wartet der Hauptboss der Welt: Besiegst du ihn, öffnet sich die nächste Welt.' },
    chapter: { title: 'Abschnitt geschafft', text: 'Jede Welt hat 8 Abschnitte mit je 3 Leveln. Für jedes erstmals geschaffte Level gibt es Manga Coins. Am Ende von Abschnitt 8 wartet der Hauptboss. Je 2 besiegte Hauptbosse gibt es eine Gratis-Kiste – öffnen im Hauptmenü unter KISTEN.' },
    jokerCrates: { title: 'Epische & legendäre Kisten', text: 'Ab jetzt kannst du auch epische und legendäre Kisten kaufen. Jede Kiste enthält 1 Joker und 3 Symbole aus deinen offenen Welten, höhere Ränge bringen seltenere Inhalte. Die genauen Chancen stehen bei den Kisten.' },
    legendSyms: { title: 'Fragmente & Stufen', text: 'Doppelte aus Kisten werden zu Fragmenten. In der Sammlung wertest du damit Joker und Symbole auf, bis Stufe 5 – jede Stufe verstärkt die Wirkung. Aufgewertet wird nur, wenn du selbst den Knopf drückst.' },
  };
  let GL = null;
  const L = () => { const g = (typeof STORY !== 'undefined' && STORY && STORY.guide) || []; if (!GL || GL.src !== g) { GL = g.map(l => FIX[l.id] && !/Welt/.test(l.text || '') ? Object.assign({}, l, FIX[l.id]) : l); GL.src = g; } return GL; };
  const flags = () => (st.meta && st.meta.flags) || [];
  const seen = id => flags().includes('guide:' + id);
  const off = () => flags().includes('guideOff');
  const base = s => String(s || '').split('~')[0];
  function place() {   // aktueller Ort: game (Automat ohne Fenster), shop, menu oder ''
    const ov = !$('overlay').classList.contains('hidden');
    if (screen === 'game' && st.hasRun) { if (!ov) return $('boss-band').classList.contains('hidden') ? 'game' : ''; if (panelKind === 'shop') return 'shop'; return ''; }
    if (screen === 'menu' && !ov) return 'menu';
    return '';
  }
  const fits = (where, p) => p && (where === 'any' || where === p);
  function trigger(p) {
    const P = st.prog || {}, F = P.features || {}, r = st.hasRun ? R() : null, stats = (st.meta && st.meta.stats) || {};
    const shopHas = t => !!(r && r.phase === 'shop' && (r.shop || []).some(it => it.t === t && !it.sold));
    const reelsHave = ids => !!(r && (r.reels || []).some(rl => rl.some(x => x && ids.includes(base(x)))));
    const T = {
      story: () => st.kind === 'story' || (P.levels || 0) >= 1,
      money: () => r && r.phase === 'shop',
      lines: () => shopHas('line') || (r && (r.lines || []).length > 1),
      reelparts: () => shopHas('slot') || shopHas('lvl'),
      upgrades: () => shopHas('upg'),
      cards: () => r && (r.cons || []).length > 0,
      swap: () => false,   // zeigt das Austausch-Fenster selbst
      combo: () => r && (r.jokers || []).length + (r.bench || []).length >= 2,
      bench: () => r && ((r.bench || []).length > 0 || (r.jokers || []).length >= (st.jokerSlots || 6)),
      hold: () => r && r.holds > 0 && r.phase === 'blind',
      boss: () => r && st.bossOn && !r.spinIdx,
      wild: () => reelsHave(['wild', 'jmyst', 'jgold', 'jdemon', 'jlegend']),
      abilities: () => reelsHave(['star', 'diamond', 'horseshoe', 'hiro', 'mira', 'crown', 'seven']),
      freespins: () => r && (r.freeSpins > 0 || r.freeWon > 0),
      field: () => r && (r.field || 3) > 3,
      chapter: () => (P.levels || 0) >= 3,
      challenges: () => !!F.challenges, jokerCrates: () => !!F.jokerCrates, legendSyms: () => !!F.legendSyms, endless: () => !!F.endless,
      defeat: () => (stats.losses || 0) >= 1,
    };
    const tutLater = ['money', 'boss', 'chapter', 'challenges', 'jokerCrates', 'legendSyms', 'endless'];   // kommt noch im Tutorial-Weg
    for (const l of L()) if (!seen(l.id) && fits(l.where, p) && T[l.id] && !(!P.tutDone && tutLater.includes(l.id)) && T[l.id]()) return l;
    return null;
  }
  const busy = () => (typeof spinning !== 'undefined' && spinning) || (typeof tally !== 'undefined' && tally.running) || document.querySelector('.pbanner');
  function tick() {
    if (cur) { if (!replay) { const ok = !busy() && fits(cur.where, place()); const el = $('guide'); if (el) el.classList.toggle('hidden', !ok); } return; }
    if (cool > Date.now() || !Core || !st.prog || Tut.visible() || Tut.basics() || off() || screen === 'story' || busy()) return;
    const l = trigger(place()); if (l) show(l, false);
  }
  function show(l, isReplay) {
    cur = l; replay = !!isReplay; const all = L(), n = all.indexOf(l) + 1, who = (STORY.characters || {})[l.who || 'kiko'] || { art: 'kiko' };
    let el = $('guide'); if (el) el.remove(); if (typeof tipHide === 'function') tipHide();   // offene Info-Blase verdeckte sonst den Verstanden-Knopf
    el = h('div', 'guide-ov', `<div class="guide-card"><img class="guide-face" src="${cArt(who.art)}" alt=""><div class="guide-bub ink-panel">
      <div class="guide-top"><span class="caption red">KIKOS TIPP</span><span class="guide-n">Spielhilfe ${n}/${all.length}</span></div>
      <div class="guide-t">${esc(l.title)}</div><div class="guide-x">${esc(l.text)}</div>
      <div class="guide-btns"><button class="btn primary guide-ok">Verstanden!</button>${replay ? '' : '<a class="guide-off">Tipps ausschalten</a>'}</div></div></div>`);
    el.id = 'guide'; document.body.appendChild(el); Snd.sfx(1);
    el.querySelector('.guide-ok').onclick = () => { Snd.sfx(0); close(false); };
    const o = el.querySelector('.guide-off'); if (o) o.onclick = () => close(true);
  }
  function close(turnOff) {
    if (!cur) return;
    if (!replay) { cmd({ op: 'guide', id: cur.id, off: !!turnOff }); autosave(); }
    if (turnOff) toast('Tipps aus. Unter Fortschritt → Spielhilfe kannst du sie wieder einschalten.');
    cur = null; replay = false; cool = Date.now() + 8000; const el = $('guide'); if (el) el.remove();
    if (panelKind === 'proginfo' && progInfoTab === 'help') openProgressInfo('help');
  }
  // Liste für Fortschritt → Spielhilfe
  function list() {
    const box = h('div', 'guide-list'); box.dataset.fit = 'guide';
    box.appendChild(h('div', 'guide-row head', `<span>Kiko erklärt jeden Bereich genau dann, wenn er wichtig wird.</span>`));
    const tg = button(off() ? 'Tipps einschalten' : 'Tipps ausschalten', 'ghost', () => { cmd({ op: 'guide', on: off(), off: !off() }); autosave(); openProgressInfo('help'); });
    box.firstChild.appendChild(tg);
    for (const l of L()) {
      if (seen(l.id)) { const b = h('button', 'guide-row ok', `<span>✔</span><b>${esc(l.title)}</b><i>nachlesen</i>`); b.onclick = () => show(l, true); box.appendChild(b); }
      else box.appendChild(h('div', 'guide-row', `<span>🔒</span><b>${esc(l.title)}</b><i>${esc(l.hint || '')}</i>`));
    }
    return box;
  }
  setInterval(tick, 500);
  // Lektion, die ein Fenster selbst auslöst (z. B. beim ersten Symbol-Austausch): einmalig, gilt sofort als gesehen
  function first(id) { const l = L().find(x => x.id === id); if (!l || seen(id) || off()) return; cmd({ op: 'guide', id }); autosave(); show(l, true); }
  return { isOpen: () => !!cur && !!$('guide') && !$('guide').classList.contains('hidden'), close, show, list, seen, first };
})();
