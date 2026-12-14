// Flamingo Radar — uso sem internet (service worker)
// Páginas, código e dados: busca na rede primeiro e guarda uma cópia; sem rede, usa a cópia.
//   Assim quem está conectado sempre vê a versão mais nova.
// Blocos do mapa e fotos dos achados: usa a cópia guardada primeiro (não mudam) e guarda cada um que foi visto.
//   A visão geral (zooms 0 a 2) é guardada de uma vez, a pedido da página (mensagem "warm").
// Leaflet, fontes e Supabase (de outros sites): usa a cópia e atualiza por trás.
// Ao mudar a lista SHELL_FILES ou a lógica, suba VERSION para descartar as cópias antigas.
const VERSION = "v3";
const SHELL = "fr-shell-" + VERSION;
const TILES = "fr-tiles-" + VERSION;
const CDN = "fr-cdn-" + VERSION;
const TILE_LIMIT = 6000; // blocos guardados; passando disso, saem os mais antigos

const SHELL_FILES = [
  "./", "manifest.webmanifest",
  "css/tokens.css", "css/style.css",
  "js/config.js", "js/auth.js", "js/data.js", "js/i18n.js", "js/app.js",
  "data/locations.json", "data/districts.json", "data/neighbourhoods.json", "data/desc.pt.json", "data/desc.en.json",
  "assets/marca/simbolo.svg", "assets/marca/favicon.svg",
];
const CDN_FILES = [
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.css",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.js",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
];
const CDN_HOSTS = new Set(["unpkg.com", "cdnjs.cloudflare.com", "cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"]);

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const shell = await caches.open(SHELL);
    // um por um: se um arquivo faltar, os outros ainda ficam guardados
    await Promise.all(SHELL_FILES.map((f) => shell.add(f).catch(() => {})));
    const cdn = await caches.open(CDN);
    await Promise.all(CDN_FILES.map((u) => fetch(u, { mode: "no-cors" }).then((r) => cdn.put(u, r)).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keep = new Set([SHELL, TILES, CDN]);
    for (const k of await caches.keys()) if (k.startsWith("fr-") && !keep.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req, { ignoreSearch: true })) || (req.mode === "navigate" && (await cache.match("./"))) || Response.error();
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(TILES);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok) {
      cache.put(req, res.clone());
      if (Math.random() < 0.02) trimTiles(cache);
    }
    return res; // blocos só de mar não existem (404): não são guardados
  } catch {
    return Response.error();
  }
}

async function trimTiles(cache) {
  const keys = await cache.keys();
  for (const k of keys.slice(0, Math.max(0, keys.length - TILE_LIMIT))) await cache.delete(k);
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CDN);
  const hit = await cache.match(req);
  const fresh = fetch(req).then((res) => { if (res.ok || res.type === "opaque") cache.put(req, res.clone()); return res; });
  if (hit) { fresh.catch(() => {}); return hit; }
  return fresh.catch(() => Response.error());
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.includes("/vendor/")) return;
    if (url.pathname.includes("/tiles/") && url.pathname.endsWith(".webp")) return e.respondWith(cacheFirst(req));
    if (url.pathname.includes("/fotos/")) return e.respondWith(cacheFirst(req));
    return e.respondWith(networkFirst(req));
  }
  if (CDN_HOSTS.has(url.hostname)) e.respondWith(staleWhileRevalidate(req));
});

// Guarda os blocos da visão geral (zooms 0 a 2) do estilo pedido e avisa a página quando termina.
self.addEventListener("message", (e) => {
  if (!e.data || e.data.type !== "warm") return;
  const style = e.data.style === "day" ? "day" : "night";
  e.waitUntil((async () => {
    try {
      const list = (await (await fetch("tiles/index.json")).json())[style] || [];
      const cache = await caches.open(TILES);
      for (let i = 0; i < list.length; i += 8) {
        await Promise.all(list.slice(i, i + 8).map(async (t) => {
          const url = `tiles/${style}/${t}`;
          if (!(await cache.match(url))) { const res = await fetch(url); if (res.ok) await cache.put(url, res); }
        }));
      }
      // os pinos também: sem eles, um achado ainda não visto apareceria sem ícone
      const shell = await caches.open(SHELL);
      const pins = (Array.isArray(e.data.pins) ? e.data.pins : []).filter((p) => /^[\w-]+\.(webp|svg)$/.test(p));
      await Promise.all(pins.map(async (p) => {
        const url = `icons/pins/${p}`;
        if (!(await shell.match(url))) await shell.add(url).catch(() => {});
      }));
      e.source.postMessage({ type: "warmed", style });
    } catch {} // sem rede: tenta de novo na próxima visita
  })());
});
