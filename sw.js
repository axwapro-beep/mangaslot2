// MangaSlot – Service Worker (erzeugt von pwa/make_sw.ps1, nicht von Hand ändern).
// Legt beim ersten Öffnen alle Spieldateien im Gerät ab → danach startet das Spiel auch ohne Internet.
// Accounts/Spielstände (Supabase) laufen immer direkt übers Netz und werden hier nie zwischengespeichert.
const VERSION = 'a1ed0a5bef0b';
const CACHE = 'mangaslot2-' + VERSION;   // Saison 2: eigener Präfix (die alte Version auf derselben Domain löscht nur 'mangaslot-…')
const CORE = ['./','api.js','app.js','config.js','core/core.js','core/core.wasm','data/SlotData.json','data/Story.json','fonts/Bangers-Regular.ttf','fonts/MPLUSRounded1c-Bold.ttf','fonts/MPLUSRounded1c-ExtraBold.ttf','fonts/MPLUSRounded1c-Medium.ttf','index.html','manifest.webmanifest','mobile.css','panels.js','pwa.js','pwa/apple-touch-icon.png','pwa/favicon-64.png','pwa/icon-1024.png','pwa/icon-192.png','pwa/icon-512.png','pwa/icon-maskable-512.png','style.css'];
const REST = ['art/Fx/circle_03.png','art/Fx/flare_01.png','art/Fx/light_01.png','art/Fx/light_03.png','art/Fx/magic_03.png','art/Fx/spark_05.png','art/Fx/star_04.png','art/Fx/star_06.png','art/Fx/twirl_01.png','art/Icons/aufwert.png','art/Icons/bonus.png','art/Icons/diamant.png','art/Icons/dup.png','art/Icons/feld4.png','art/Icons/feld5.png','art/Icons/feld6.png','art/Icons/gold.png','art/Icons/jester.png','art/Icons/keks.png','art/Icons/line.png','art/Icons/lock.png','art/Icons/lvl.png','art/Icons/multi.png','art/Icons/slot.png','art/Icons/turbo.png','art/Icons/upg.png','art/Icons/wert.png','art/Jokers/a1.png','art/Jokers/a2.png','art/Jokers/a3.png','art/Jokers/a4.png','art/Jokers/k1.png','art/Jokers/k2.png','art/Jokers/k3.png','art/Jokers/k4.png','art/Jokers/l1.png','art/Jokers/l2.png','art/Jokers/l3.png','art/Jokers/l4.png','art/Jokers/n1.png','art/Jokers/n2.png','art/Jokers/n3.png','art/Jokers/n4.png','art/Jokers/p1.png','art/Jokers/p2.png','art/Jokers/p3.png','art/Jokers/p4.png','art/Lever/lever_sheet.png','art/Story/bolt.png','art/Story/croupier.png','art/Story/kiko.png','art/Story/krake.png','art/Story/kusari.png','art/Story/mute.png','art/Story/rei.png','art/Story/ren.png','art/Story/riegel.png','art/Story/rost.png','art/Story/tetsu.png','art/Symbols/a_cloud.png','art/Symbols/a_orbs.png','art/Symbols/bell.png','art/Symbols/cherry.png','art/Symbols/clover.png','art/Symbols/coin.png','art/Symbols/crown.png','art/Symbols/diamond.png','art/Symbols/freespins.png','art/Symbols/grape.png','art/Symbols/hiro.png','art/Symbols/horseshoe.png','art/Symbols/ice.png','art/Symbols/jdemon.png','art/Symbols/jgold.png','art/Symbols/jlegend.png','art/Symbols/jmyst.png','art/Symbols/k_tag.png','art/Symbols/k_wisteria.png','art/Symbols/l_hand.png','art/Symbols/lemon.png','art/Symbols/melon.png','art/Symbols/mira.png','art/Symbols/n_band.png','art/Symbols/n_scroll.png','art/Symbols/p_wave.png','art/Symbols/p_wheel.png','art/Symbols/seven.png','art/Symbols/star.png','art/Symbols/wild.png','art/Symbols/yuki.png','audio/music/boss.mp3','audio/music/menu.mp3','audio/music/run.mp3','audio/music/story.mp3','audio/music/victory.mp3','audio/sfx/big.wav','audio/sfx/bosswin.wav','audio/sfx/click_1.wav','audio/sfx/click_2.wav','audio/sfx/coin_1.wav','audio/sfx/coin_2.wav','audio/sfx/coin_3.wav','audio/sfx/joker_1.wav','audio/sfx/joker_2.wav','audio/sfx/joker_3.wav','audio/sfx/p_big.wav','audio/sfx/p_bosshit.wav','audio/sfx/p_bosswin.wav','audio/sfx/p_click.wav','audio/sfx/p_coin.wav','audio/sfx/p_fire.wav','audio/sfx/p_joker.wav','audio/sfx/p_lever.wav','audio/sfx/p_lose.wav','audio/sfx/p_magic.wav','audio/sfx/p_miss.wav','audio/sfx/p_page.wav','audio/sfx/p_rare.wav','audio/sfx/p_stop.wav','audio/sfx/p_tick.wav','audio/sfx/p_unlock.wav','audio/sfx/p_whoosh.wav','audio/sfx/p_win.wav','audio/sfx/page_1.wav','audio/sfx/page_2.wav','audio/sfx/page_3.wav','audio/sfx/rare.wav','audio/sfx/unlock.wav','audio/sfx/win_1.wav','audio/sfx/win_2.wav'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Kern zuerst und vollständig (ohne ihn kein Offline-Start), dann Bilder/Musik in kleinen Gruppen
    await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    for (let i = 0; i < REST.length; i += 12)
      await Promise.allSettled(REST.slice(i, i + 12).map(u => c.add(new Request(u, { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('mangaslot2-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

const keyOf = url => url.origin + url.pathname;   // ?v=… spielt keine Rolle: der Cache gehört genau zu einer Version

// iPhone (Safari) lädt Musik in Stücken (Range-Anfragen) und spielt nur mit 206-Antworten ab
async function ranged(req, res) {
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m) return res;
  const blob = await res.blob(), size = blob.size;
  let a = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  let b = m[1] !== '' && m[2] !== '' ? Math.min(size - 1, Number(m[2])) : size - 1;
  if (a >= size || a > b) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(blob.slice(a, b + 1), { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${size}`,
    'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    let hit = await c.match(keyOf(url));
    if (!hit && req.mode === 'navigate') hit = await c.match(new URL('./', self.location).href);
    if (hit) return req.headers.has('range') ? ranged(req, hit) : hit;
    try {
      const plain = req.headers.has('range') ? new Request(url.href, { cache: 'no-cache' }) : req;
      const res = await fetch(plain);
      if (res.ok && res.status === 200 && res.type === 'basic') { try { await c.put(keyOf(url), res.clone()); } catch (err) {} }
      return req.headers.has('range') ? ranged(req, res) : res;
    } catch (err) {
      if (req.mode === 'navigate') { const idx = await c.match(new URL('./', self.location).href); if (idx) return idx; }
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
