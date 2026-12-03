// MangaSlot – Admin-Seite: zeigt alle registrierten Accounts. Die Prüfung, ob jemand Admin ist, passiert auf dem Server
// (Supabase-Funktionen admin_is / admin_overview / admin_claim, Tabelle public.admins ohne API-Zugriff).
(() => {
  const $ = id => document.getElementById(id);
  const show = which => { for (const id of ['a-login', 'a-claim', 'a-list']) $(id).hidden = id !== which; $('a-bar').hidden = which === 'a-login'; };
  const msg = t => { $('a-msg').textContent = t || ''; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dt = v => v ? new Date(v).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '<span class="dim">–</span>';
  const num = v => v == null ? '<span class="dim">–</span>' : Number(v).toLocaleString('de-DE');
  const dur = s => { if (s == null) return '<span class="dim">–</span>'; s = Number(s); const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; };

  async function enter() {
    msg('Lade …'); $('a-who').textContent = 'Angemeldet als ' + Api.user;
    let ok = false;
    try { ok = await Api.rpc('admin_is'); } catch (e) { msg(e.message); if (e.status === 401) { show('a-login'); } return; }
    if (!ok) { show('a-claim'); msg(''); return; }
    try {
      const rows = await Api.rpc('admin_overview');
      const s2 = rows.filter(r => r.save_updated).length, s1 = rows.filter(r => r.old_save).length;
      const day = Date.now() - 864e5, active = rows.filter(r => r.last_login && new Date(r.last_login).getTime() > day).length;
      $('a-sum').textContent = `${rows.length} registrierte Accounts · ${s2} mit Spielstand in Saison 2 · ${active} in den letzten 24 h angemeldet · ${s1} mit archiviertem Saison-1-Stand`;
      $('a-rows').innerHTML = rows.map(r => `<tr><td>${esc(r.username)}${r.is_admin ? '<span class="tag">ADMIN</span>' : ''}</td><td>${dt(r.registered)}</td><td>${dt(r.last_login)}</td><td>${dt(r.save_updated)}</td>` +
        `<td class="n">${r.story_levels == null ? num(null) : esc(r.story_levels) + ' / 24'}</td><td class="n">${num(r.coins)}</td><td class="n">${num(r.runs)}</td><td class="n">${dur(r.play_seconds)}</td><td>${r.old_save ? 'ja' : '<span class="dim">nein</span>'}</td></tr>`).join('');
      show('a-list'); msg('');
    } catch (e) { msg(e.status === 403 ? 'Kein Zugriff.' : e.message); }
  }

  $('a-login').addEventListener('submit', async ev => {
    ev.preventDefault(); msg('Anmelden …');
    try { await Api.login($('a-user').value, $('a-pass').value); $('a-pass').value = ''; await enter(); } catch (e) { msg(e.message); }
  });
  $('a-claim').addEventListener('submit', async ev => {
    ev.preventDefault(); msg('Prüfe Code …');
    try { const ok = await Api.rpc('admin_claim', { code: $('a-code').value.trim() }); $('a-code').value = ''; if (!ok) { msg('Code ungültig oder schon benutzt.'); return; } await enter(); }
    catch (e) { msg(e.message); }
  });
  $('a-reload').addEventListener('click', enter);
  $('a-logout').addEventListener('click', async () => { await Api.logout(); show('a-login'); msg('Abgemeldet.'); });

  (async () => { if (Api.loggedIn && await Api.check()) return enter(); show('a-login'); })();
})();
