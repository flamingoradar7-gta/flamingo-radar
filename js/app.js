// Flamingo Radar — protótipo
// Mapa, pinos e pontos: Open GTA 6 Map (fbritoferreira), CC BY 4.0. Ver data/LICENSE-open-gta6-map.txt.
// Contas e progresso: ver js/auth.js (Supabase quando disponível; senão, só neste navegador).

const $ = (id) => document.getElementById(id);

// A hospedagem gratuita do Netlify põe um selo fixo no canto inferior direito; no celular ele cobria botões.
// A classe faz o CSS reservar espaço para ele (ver --host-badge em css/tokens.css).
if (/\.netlify\.app$/.test(location.hostname)) document.documentElement.classList.add("has-host-badge");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => n.toLocaleString(i18n.locale());
const T = (k, ...a) => i18n.t(k, ...a);
const pinUrl = (pin) => `icons/pins/${pin}`;

const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
const DEFAULT_ON = new Set(["Collectibles"]); // na primeira visita só os colecionáveis, para o mapa não chegar poluído

// As categorias ligadas ficam guardadas neste aparelho, para a pessoa voltar como deixou.
function savedCats() {
  try {
    const ids = JSON.parse(localStorage.getItem("fr_cats"));
    if (Array.isArray(ids)) return ids.filter((id) => catById[id]);
  } catch {}
  return null;
}
function saveCats() {
  try { localStorage.setItem("fr_cats", JSON.stringify([...state.cats])); } catch {}
}

let POINTS = [];
let DESC = []; // descrições no idioma atual; cada ponto guarda o índice
const descCache = {};
let pointById = {};
let TRACK_TOTAL = 0;

const state = {
  cats: new Set(savedCats() || CATEGORIES.filter((c) => DEFAULT_ON.has(c.group)).map((c) => c.id)),
  search: "",
  hideFound: false,
  selected: null,
  user: null, // { email, name }
  found: new Set(),
  authMode: "signup",
  pendingMark: null,
};

/* ---------- mapa ---------- */
// O mapa tem 1024 unidades de lado no zoom 0; latitude = -y.
const ll = (x, y) => [-y, x];
const WORLD = [[-1024, 0], [0, 1024]];
const LAND = [[-790, 160], [-205, 650]];

const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -1,
  maxZoom: 6,
  zoomSnap: 0.5,
  zoomDelta: 0.5,
  maxBounds: [[-1224, -200], [200, 1224]],
  maxBoundsViscosity: 0.8,
  zoomControl: false,
});
map.attributionControl.setPrefix(false);
// No celular os botões de zoom ficam embaixo, ao alcance do polegar.
const isMobile = window.matchMedia("(max-width: 820px)");
const zoomControl = L.control.zoom({ position: isMobile.matches ? "bottomright" : "topleft" }).addTo(map);
const savedStyle = () => { try { return localStorage.getItem("fr_map") === "day" ? "day" : "night"; } catch { return "night"; } };
let mapStyle = "night";
const tiles = L.tileLayer("tiles/{style}/{z}/{z},{y},{x}.webp", {
  style: mapStyle,
  tileSize: 256,
  minZoom: -2, // sem isto a camada some abaixo do zoom 0, que é onde o celular abre
  minNativeZoom: 0,
  maxNativeZoom: 2, // sobe depois de conferir quais zooms existem (ver maxLevel)
  noWrap: true,
  bounds: WORLD,
}).addTo(map);
let shownAttribution = "";
function renderAttribution() {
  if (shownAttribution) map.attributionControl.removeAttribution(shownAttribution);
  shownAttribution = T("attribution");
  map.attributionControl.addAttribution(shownAttribution);
}
map.fitBounds(LAND);

// Nem toda cópia do site leva todos os blocos (a publicada pode ter só os zooms 0 a 2, ou só o mapa noturno).
// Por isso o mapa confere o que existe: testa o bloco de Vice City em cada zoom e usa o mais fundo que achar.
const PROBE = { 2: "2,7,7", 3: "3,15,15", 4: "4,30,31", 5: "5,61,62" };
const exists = (url) => new Promise((done) => {
  const im = new Image();
  im.onload = () => done(true);
  im.onerror = () => done(false);
  im.src = url;
});
const levelCache = {};
function maxLevel(style) { // 1 = esse estilo de mapa não está disponível
  return (levelCache[style] ||= Promise.all(Object.keys(PROBE).map((z) => exists(`tiles/${style}/${z}/${PROBE[z]}.webp`)))
    .then((ok) => ok.lastIndexOf(true) + 2));
}

async function setMapStyle(style) {
  const top = await maxLevel(style);
  if (top < 2) return;
  mapStyle = style;
  tiles.options.style = style;
  tiles.options.maxNativeZoom = top;
  map.setMaxZoom(Math.max(6, top + 2)); // os blocos têm 4 vezes a resolução da tela: dá para ampliar 2 zooms além
  $("map").classList.toggle("is-day", style === "day");
  tiles.redraw();
  try { localStorage.setItem("fr_map", style); } catch {}
  renderStyleBtn();
  warmOffline();
}

// Botão de dia e noite, junto dos botões de zoom. Só aparece se o mapa diurno existir.
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/>';
const MOON = '<path d="M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z"/>';
const styleControl = L.control({ position: isMobile.matches ? "bottomright" : "topleft" });
styleControl.onAdd = () => {
  const box = L.DomUtil.create("div", "leaflet-bar style-toggle");
  const a = L.DomUtil.create("a", "", box);
  a.href = "#";
  a.id = "styleBtn";
  a.setAttribute("role", "button");
  L.DomEvent.disableClickPropagation(box);
  L.DomEvent.on(a, "click", (e) => { L.DomEvent.preventDefault(e); setMapStyle(mapStyle === "day" ? "night" : "day"); });
  renderStyleBtn(a); // o botão é recriado quando muda de canto (celular ou computador)
  return box;
};
function renderStyleBtn(a = $("styleBtn")) {
  if (!a) return;
  const toDay = mapStyle !== "day";
  a.title = T(toDay ? "mapDay" : "mapNight");
  a.setAttribute("aria-label", a.title);
  a.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${toDay ? SUN : MOON}</svg>`;
}
maxLevel("day").then((top) => {
  if (top >= 2) { styleControl.addTo(map); renderStyleBtn(); }
  setMapStyle(top >= 2 ? savedStyle() : "night");
});

PLACES.forEach((p) => {
  L.marker(ll(p.x, p.y), {
    interactive: false,
    keyboard: false,
    zIndexOffset: -1000,
    icon: L.divIcon({ className: "region-label", html: `<span>${esc(p.name)}</span>`, iconSize: [0, 0] }),
  }).addTo(map);
});

const cluster = L.markerClusterGroup({
  chunkedLoading: true,
  maxClusterRadius: 46,
  disableClusteringAtZoom: 4,
  showCoverageOnHover: false,
  spiderfyOnMaxZoom: false,
  iconCreateFunction: (c) => {
    const n = c.getChildCount();
    const size = n < 20 ? 34 : n < 200 ? 42 : 52;
    const label = n < 1000 ? n : (Math.round(n / 100) / 10).toLocaleString(i18n.locale()) + T("thousand");
    return L.divIcon({ className: "cluster", html: `<span>${label}</span>`, iconSize: [size, size] });
  },
}).addTo(map);

const ring = L.marker([0, 0], {
  interactive: false,
  keyboard: false,
  zIndexOffset: 2000,
  icon: L.divIcon({ className: "ring", iconSize: [54, 54], iconAnchor: [27, 46] }),
});

const iconCache = {};
function pinIcon(p) {
  const found = state.found.has(p.id);
  const key = p.pin + (found ? "|f" : "");
  return (iconCache[key] ||= L.icon({
    iconUrl: pinUrl(p.pin),
    iconSize: [35, 40],
    iconAnchor: [17.5, 39],
    className: found ? "pin is-found" : "pin",
  }));
}

const markers = {};
function markerFor(p) {
  if (!markers[p.id]) {
    markers[p.id] = L.marker(ll(p.x, p.y), { icon: pinIcon(p), title: i18n.name(p.name), alt: i18n.name(p.name) }).on("click", () => selectPoint(p.id));
  }
  return markers[p.id];
}

// A busca tem filtros próprios (categoria ou grupo, região e "só o que falta"), além do texto.
// Com qualquer um deles ligado, ela vale no lugar das categorias do painel e olha todas as categorias.
const sf = { cat: "", dist: "", todo: false }; // cat: id da categoria ou "g:Grupo"; dist: índice do distrito
const searchActive = () => !!(state.search.trim() || sf.cat || sf.dist !== "" || sf.todo);
function matchesSearch(p, q) {
  if (q && !p.hay.includes(q)) return false;
  if (sf.cat && (sf.cat.startsWith("g:") ? catById[p.cat].group !== sf.cat.slice(2) : p.cat !== sf.cat)) return false;
  if (sf.dist !== "" && p.dist !== +sf.dist) return false;
  if (sf.todo && state.found.has(p.id)) return false;
  return true;
}

function visiblePoints() {
  const q = state.search.trim().toLowerCase();
  const searching = searchActive();
  return POINTS.filter((p) => {
    if (state.hideFound && state.found.has(p.id)) return false;
    return searching ? matchesSearch(p, q) : state.cats.has(p.cat);
  });
}

function renderMarkers() {
  const pts = visiblePoints();
  cluster.clearLayers();
  cluster.addLayers(pts.map(markerFor));
  const q = state.search.trim();
  const searching = searchActive();
  $("countChip").textContent = !POINTS.length
    ? T("loading")
    : pts.length === 0
    ? q ? T("nothingFor", q) : searching ? T("nothingFilters") : T("turnOnCat")
    : T(searching ? "countSearch" : "countMap", pts.length, fmt(pts.length));
  renderDistricts(pts);
  renderResults(pts);
  syncHoodsSoon(); // os pinos mudaram: os nomes de bairros se reacomodam
}

/* ---------- visão geral por distrito ---------- */
// Com o mapa afastado, os agrupamentos de pinos dão lugar aos distritos: cada um mostra quantos achados tem
// (com os filtros atuais) e um toque leva até ele. Achados fora dos contornos contam para o distrito mais próximo.
const OVERVIEW_BELOW = 1;
let DISTRICTS = [];
let overview = false;
const districtLayer = L.layerGroup();

function inRings(x, y, rings) {
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i];
      const [xj, yj] = r[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

function setupDistricts(list) {
  DISTRICTS = list.map((d) => {
    const xs = d.rings.flat().map((p) => p[0]);
    const ys = d.rings.flat().map((p) => p[1]);
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const centre = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    const bounds = L.latLngBounds(ll(box[0], box[1]), ll(box[2], box[3]));
    const go = () => map.flyTo(bounds.getCenter(), Math.max(OVERVIEW_BELOW, map.getBoundsZoom(bounds)), { duration: 0.6 });
    L.polygon(d.rings.map((r) => [r.map(([x, y]) => ll(x, y))]), { className: "district" }).on("click", go).addTo(districtLayer);
    const badge = L.marker(ll(...centre), { keyboard: true, title: d.name }).on("click", go).addTo(districtLayer);
    return { ...d, box, centre, badge };
  });
  for (const p of POINTS) {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < DISTRICTS.length; i++) {
      const d = DISTRICTS[i];
      const [x0, y0, x1, y1] = d.box;
      if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && inRings(p.x, p.y, d.rings)) { best = i; break; }
      const dist = (p.x - d.centre[0]) ** 2 + (p.y - d.centre[1]) ** 2;
      if (dist < bestDist) { bestDist = dist; best = i; }
    }
    p.dist = best;
  }
}

let districtCounts = [];
function renderDistricts(pts) {
  if (!DISTRICTS.length) return;
  if (pts) {
    districtCounts = DISTRICTS.map(() => 0);
    for (const p of pts) districtCounts[p.dist]++;
  }
  // O nome fica embaixo do número; se bater no nome de um vizinho (tela pequena), sobe para cima dele.
  const placed = [];
  DISTRICTS.forEach((d, i) => {
    const pt = map.latLngToLayerPoint(ll(...d.centre));
    const half = d.name.length * 3.8 + 4;
    const boxAt = (up) => ({ x0: pt.x - half, x1: pt.x + half, y0: pt.y + (up ? -24 : 2), y1: pt.y + (up ? -2 : 24) });
    const hits = (b) => placed.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
    const up = hits(boxAt(false)) && !hits(boxAt(true));
    placed.push(boxAt(up));
    const n = districtCounts[i] || 0;
    d.badge.setIcon(L.divIcon({
      className: "district-badge" + (n ? "" : " is-empty") + (up ? " is-up" : ""),
      html: `<span><b>${fmt(n)}</b><i>${esc(d.name)}</i></span>`,
      iconSize: [0, 0],
    }));
  });
}

function syncOverview() {
  const on = DISTRICTS.length > 0 && map.getZoom() < OVERVIEW_BELOW;
  if (on) renderDistricts(); // a distância entre os nomes muda com o zoom
  if (on === overview) return;
  overview = on;
  $("map").classList.toggle("is-overview", on);
  if (on) { map.removeLayer(cluster); districtLayer.addTo(map); }
  else { map.removeLayer(districtLayer); map.addLayer(cluster); }
}
map.on("zoomend", syncOverview);

/* ---------- nomes de bairros ---------- */
// Aparecem conforme o zoom (h.z vem de data/neighbourhoods.json). Quando dois nomes batem,
// fica o bairro mais citado na fonte; o outro surge no próximo nível de zoom.
const hoodLayer = L.layerGroup().addTo(map);
let HOODS = [];
function setupHoods(list) {
  HOODS = list.map((h) => ({
    ...h,
    marker: L.marker(ll(h.x, h.y), {
      interactive: false,
      keyboard: false,
      zIndexOffset: 4000, // por cima dos pinos: o nome não pode sumir embaixo deles (o toque atravessa)
      icon: L.divIcon({ className: "hood-label", html: `<span>${esc(h.name)}</span>`, iconSize: [0, 0] }),
    }),
  }));
  syncHoods();
}
function syncHoods() {
  const z = map.getZoom();
  const hits = (b, list) => list.filter((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0).length;
  const boxOf = (p, perChar, halfH, dy = 0) => {
    const pt = map.latLngToLayerPoint(ll(p.x, p.y));
    const half = p.name.length * perChar + 6;
    return { x0: pt.x - half, x1: pt.x + half, y0: pt.y + dy - halfH, y1: pt.y + dy + halfH };
  };
  // pinos e agrupamentos na tela: o nome procura uma posição que não fique embaixo deles
  const pins = [];
  if (z >= 2) for (const el of map.getPanes().markerPane.children) {
    if (el.classList.contains("hood-label") || el.classList.contains("region-label")) continue;
    const pos = L.DomUtil.getPosition(el);
    if (!pos) continue;
    const x0 = pos.x + el.offsetLeft;
    const y0 = pos.y + el.offsetTop;
    pins.push({ x0, y0, x1: x0 + el.offsetWidth, y1: y0 + el.offsetHeight });
  }
  const placed = PLACES.map((p) => boxOf(p, 5.5, 14)); // os nomes dos distritos têm prioridade
  for (const h of HOODS) {
    let best = null;
    if (z >= h.z) for (const dy of HOOD_SHIFTS) {
      const b = boxOf(h, 4.4, 9, dy);
      if (hits(b, placed)) continue;
      const cover = hits(b, pins);
      if (!best || cover < best.cover) best = { b, dy, cover };
      if (!cover) break;
    }
    if (!best) { hoodLayer.removeLayer(h.marker); continue; }
    placed.push(best.b);
    hoodLayer.addLayer(h.marker);
    const span = h.marker.getElement() && h.marker.getElement().firstChild;
    if (span) span.style.transform = `translate(-50%, calc(-50% + ${best.dy}px))`;
  }
}
const HOOD_SHIFTS = [0, -20, 20, -38, 38]; // deslocamentos testados, em px, do mais perto ao mais longe
// Os pinos só chegam ao lugar depois da animação do zoom; o ajuste fino espera por isso.
let hoodTimer = 0;
function syncHoodsSoon() {
  clearTimeout(hoodTimer);
  hoodTimer = setTimeout(syncHoods, 320);
}
map.on("zoomend", syncHoods);
map.on("moveend", syncHoodsSoon);

/* ---------- barra lateral ---------- */
function foundIn(cat) {
  let n = 0;
  for (const p of cat.points) if (state.found.has(p.id)) n++;
  return n;
}

function renderCats() {
  const open = new Set([...document.querySelectorAll("#cats details[open]")].map((d) => d.dataset.group));
  const first = !document.querySelector("#cats details");
  $("cats").innerHTML = GROUPS.map((g) => {
    const cats = CATEGORIES.filter((c) => c.group === g.id);
    if (!cats.length) return "";
    const on = cats.filter((c) => state.cats.has(c.id)).length;
    const isOpen = first ? g.id === "Collectibles" : open.has(g.id);
    return `<details data-group="${g.id}" ${isOpen ? "open" : ""}>
      <summary>
        <span class="g-name">${i18n.group(g)}</span>
        <span class="g-count">${on}/${cats.length}</span>
        <button class="link" data-toggle-group="${g.id}">${on === cats.length ? T("off") : T("on")}</button>
      </summary>
      <ul>${cats.map((c) => {
        const isOn = state.cats.has(c.id);
        const count = c.track ? `${foundIn(c)}/${fmt(c.count)}` : fmt(c.count);
        return `<li><button class="cat ${isOn ? "is-on" : ""}" data-cat="${c.id}" aria-pressed="${isOn}">
          <img src="${pinUrl(c.pin)}" alt="" width="26" height="30" loading="lazy">
          <span class="cat-name">${i18n.cat(c)}</span>
          <span class="cat-count">${count}</span>
        </button></li>`;
      }).join("")}</ul>
    </details>`;
  }).join("");
  renderQuick();
  saveCats();
}

// Filtros rápidos sobre o mapa (celular): um botão por grupo, sem abrir o painel.
function renderQuick() {
  $("quick").innerHTML = GROUPS.map((g) => {
    const cats = CATEGORIES.filter((c) => c.group === g.id);
    if (!cats.length) return "";
    const on = cats.filter((c) => state.cats.has(c.id)).length;
    const pressed = on === 0 ? "false" : on === cats.length ? "true" : "mixed";
    return `<button class="chip" data-quick="${g.id}" aria-pressed="${pressed}">${i18n.group(g)}</button>`;
  }).join("");
}

function toggleGroup(id) {
  const cats = CATEGORIES.filter((c) => c.group === id);
  const allOn = cats.every((c) => state.cats.has(c.id));
  cats.forEach((c) => (allOn ? state.cats.delete(c.id) : state.cats.add(c.id)));
  refresh();
}

$("quick").addEventListener("click", (e) => {
  const b = e.target.closest("[data-quick]");
  if (b) toggleGroup(b.dataset.quick);
});

$("cats").addEventListener("click", (e) => {
  const tg = e.target.closest("[data-toggle-group]");
  if (tg) {
    e.preventDefault();
    return toggleGroup(tg.dataset.toggleGroup);
  }
  const b = e.target.closest("[data-cat]");
  if (!b) return;
  const id = b.dataset.cat;
  state.cats.has(id) ? state.cats.delete(id) : state.cats.add(id);
  refresh();
});
$("allBtn").onclick = () => { state.cats = new Set(CATEGORIES.map((c) => c.id)); refresh(); };
$("noneBtn").onclick = () => { state.cats.clear(); refresh(); };

function renderPlaces() {
  $("placeSel").innerHTML =
    `<option value="">${T("wholeIsland")}</option>` + PLACES.map((p, i) => `<option value="${i}">${esc(p.name)}</option>`).join("");
}
renderPlaces();
$("placeSel").onchange = (e) => {
  const p = PLACES[e.target.value];
  if (p) map.flyTo(ll(p.x, p.y), 3, { duration: 0.7 });
  else map.flyToBounds(LAND, { duration: 0.7 });
  closeDrawer();
};
$("hideFound").onchange = (e) => { state.hideFound = e.target.checked; refresh(); };
let searchTimer;
$("search").oninput = (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { state.search = e.target.value; resultsOpen = true; renderMarkers(); }, 180);
};

/* ---------- lista de resultados da busca ---------- */
// Primeiro os que têm o termo no nome, depois os mais próximos do centro do mapa.
const RESULTS_MAX = 40;
let resultsOpen = false;
function renderResults(pts) {
  const q = state.search.trim().toLowerCase();
  const box = $("results");
  if (!resultsOpen) { box.hidden = true; return; }
  const searching = searchActive();

  // filtros: o que procurar, onde, e só o que ainda falta
  const opt = (v, label, cur) => `<option value="${esc(v)}"${String(cur) === String(v) ? " selected" : ""}>${esc(label)}</option>`;
  const catOptions = GROUPS.map((g) => {
    const cats = CATEGORIES.filter((c) => c.group === g.id);
    if (!cats.length) return "";
    return `<optgroup label="${esc(i18n.group(g))}">${opt("g:" + g.id, T("sWholeGroup", i18n.group(g)), sf.cat)}${cats.map((c) => opt(c.id, i18n.cat(c), sf.cat)).join("")}</optgroup>`;
  }).join("");
  const filters = `<div class="results-filters">
    <select id="sCat" aria-label="${esc(T("sCatAria"))}">${opt("", T("sAllCats"), sf.cat)}${catOptions}</select>
    ${DISTRICTS.length ? `<select id="sDist" aria-label="${esc(T("sDistAria"))}">${opt("", T("wholeIsland"), sf.dist)}${DISTRICTS.map((d, i) => opt(i, d.name, sf.dist)).join("")}</select>` : ""}
    <button class="chip" id="sTodo" aria-pressed="${sf.todo}">${esc(T("sTodo"))}</button>
    ${searching ? `<button class="link" id="sClear">${esc(T("sClear"))}</button>` : ""}
  </div>`;

  // sugestões: o texto digitado bate com o nome de uma categoria ou região? Um toque vira filtro.
  let suggest = "";
  if (q.length >= 2) {
    const starts = (name) => (" " + name.toLowerCase()).includes(" " + q); // começo de palavra: "vice" não casa com "serviços"
    const cats = CATEGORIES.filter((c) => c.id !== sf.cat && (starts(c.name) || starts(c.en))).slice(0, 3);
    const places = DISTRICTS.map((d, i) => ({ d, i })).filter(({ d, i }) => String(i) !== String(sf.dist) && d.name.toLowerCase().includes(q)).slice(0, 2);
    suggest = cats.map((c) => `<button class="result suggest" data-set-cat="${esc(c.id)}">
        <img src="${pinUrl(c.pin)}" alt="" width="26" height="30">
        <span><b>${esc(i18n.cat(c))}</b><small>${esc(T("kindCat", fmt(c.count)))}</small></span>
      </button>`).join("") + places.map(({ d, i }) => `<button class="result suggest" data-set-dist="${i}">
        <span><b>${esc(d.name)}</b><small>${esc(T("kindPlace"))}</small></span>
      </button>`).join("");
  }

  if (!searching || !pts.length) {
    box.innerHTML = filters + suggest + (searching ? `<p class="results-more">${esc(q ? T("nothingFor", state.search.trim()) : T("nothingFilters"))}</p>` : "");
    box.hidden = false;
    return;
  }
  const c = map.getCenter();
  const rank = (p) => {
    const a = p.name.toLowerCase();
    const b = i18n.name(p.name).toLowerCase();
    return a.startsWith(q) || b.startsWith(q) ? 0 : a.includes(q) || b.includes(q) ? 1 : 2;
  };
  const top = pts
    .map((p) => ({ p, r: rank(p), d: (p.x - c.lng) ** 2 + (p.y + c.lat) ** 2 }))
    .sort((a, b) => a.r - b.r || a.d - b.d)
    .slice(0, RESULTS_MAX);
  box.innerHTML = filters + suggest + top.map(({ p }) => {
    const where = p.area || (DISTRICTS[p.dist] || {}).name; // sem área na fonte: usa o distrito mais próximo
    const sub = [i18n.cat(catById[p.cat]), where].filter(Boolean).join(" · ");
    return `<button class="result${state.found.has(p.id) ? " is-found" : ""}" data-point="${esc(p.id)}">
      <img src="${pinUrl(p.pin)}" alt="" width="26" height="30">
      <span><b>${esc(i18n.name(p.name))}</b><small>${esc(sub)}</small></span>
    </button>`;
  }).join("") + (pts.length > RESULTS_MAX ? `<p class="results-more">${esc(T("resultsMore", RESULTS_MAX, fmt(pts.length)))}</p>` : "");
  box.hidden = false;
  box.scrollTop = 0;
}
function closeResults() { resultsOpen = false; $("results").hidden = true; }
$("search").onfocus = () => { resultsOpen = true; renderResults(visiblePoints()); };
function clearSearch() {
  $("search").value = "";
  state.search = "";
  sf.cat = "";
  sf.dist = "";
  sf.todo = false;
  renderMarkers();
}
$("results").addEventListener("change", (e) => {
  if (e.target.id === "sCat") sf.cat = e.target.value;
  else if (e.target.id === "sDist") sf.dist = e.target.value;
  else return;
  renderMarkers();
});
$("results").addEventListener("click", (e) => {
  const set = e.target.closest("[data-set-cat], [data-set-dist]");
  if (set || e.target.closest("#sTodo, #sClear")) {
    if (e.target.closest("#sClear")) return clearSearch();
    if (e.target.closest("#sTodo")) sf.todo = !sf.todo;
    else {
      // a sugestão vira filtro e o texto digitado sai, porque já cumpriu o papel
      if (set.dataset.setCat) sf.cat = set.dataset.setCat;
      else sf.dist = set.dataset.setDist;
      $("search").value = "";
      state.search = "";
      $("search").focus();
    }
    return renderMarkers();
  }
  const b = e.target.closest("[data-point]");
  const p = b && pointById[b.dataset.point];
  if (!p) return;
  closeResults();
  $("search").blur();
  goTo(p);
});
document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".search")) closeResults(); });
$("submitBtn").onclick = () => toast(T("submitSoon"));

/* ---------- detalhe ---------- */
function selectPoint(id, { hunting = false, reveal = true } = {}) {
  state.selected = id;
  if (!hunting) huntSeen.clear();
  $("detail").classList.remove("is-expanded");
  renderDetail();
  if (reveal) revealSelected();
  syncHash();
}

// Leva o mapa até um achado e abre o detalhe (busca, link compartilhado, próximo mais perto).
// No celular o centro desce meio painel, para o pino ficar na parte livre do mapa.
function goTo(p, { hunting = false, animate = true } = {}) {
  if (!state.cats.has(p.cat) && !searchActive()) { state.cats.add(p.cat); refresh(); }
  selectPoint(p.id, { hunting, reveal: false });
  const z = Math.max(map.getZoom(), 4);
  const off = isMobile.matches ? $("detail").offsetHeight / 2 : 0;
  const centre = map.unproject(map.project(ll(p.x, p.y), z).add([0, off]), z);
  if (animate) map.flyTo(centre, z, { duration: 0.6 });
  else map.setView(centre, z, { animate: false });
}

// Próximo mais perto: o achado da mesma categoria mais próximo que ainda não foi encontrado nem visitado nesta sequência.
const huntSeen = new Set();
function nextNearest(retry = true) {
  const cur = pointById[state.selected];
  if (!cur) return;
  huntSeen.add(cur.id);
  let best = null;
  let bestDist = Infinity;
  for (const p of catById[cur.cat].points) {
    if (huntSeen.has(p.id) || state.found.has(p.id)) continue;
    const d = (p.x - cur.x) ** 2 + (p.y - cur.y) ** 2;
    if (d < bestDist) { bestDist = d; best = p; }
  }
  if (best) return goTo(best, { hunting: true });
  const hadTrail = huntSeen.size > 1;
  huntSeen.clear();
  if (hadTrail && retry) return nextNearest(false); // já passou por todos: recomeça a volta
  toast(T("nextNone"));
}

/* ---------- link de cada achado ---------- */
// O endereço usa só letras, números e hifens (#a-<id>): é o formato que passa por qualquer hospedagem e moldura.
const hashFor = (id) => "#a-" + encodeURIComponent(id);
const linkFor = (id) => location.href.split("#")[0] + hashFor(id);
function syncHash() {
  const want = state.selected ? hashFor(state.selected) : "";
  if (location.hash === want) return;
  try { history.replaceState(null, "", want || location.pathname + location.search); } catch {}
}
function openFromHash(animate = true) {
  const m = location.hash.match(/^#a[-=](.+)$/); // "=" era o formato antigo; continua valendo
  if (!m) return;
  let id = m[1];
  try { id = decodeURIComponent(id); } catch {}
  const p = pointById[id];
  if (!p) return toast(T("linkGone"), 4000);
  if (id !== state.selected) goTo(p, { animate });
}
window.addEventListener("hashchange", () => openFromHash());

// No celular o painel de detalhe cobre a parte de baixo do mapa: desloca o mapa para o pino continuar à vista.
function revealSelected() {
  const p = pointById[state.selected];
  if (!p || !isMobile.matches) return;
  const y = map.latLngToContainerPoint(ll(p.x, p.y)).y;
  const limit = map.getSize().y - $("detail").offsetHeight - 24;
  const dy = y > limit ? y - limit : y < 90 ? y - 90 : 0;
  if (dy) map.panBy([0, dy], { duration: 0.3 });
}

function renderDetail() {
  const p = pointById[state.selected];
  $("detail").hidden = !p;
  if (!p) { ring.remove(); return; }
  ring.setLatLng(ll(p.x, p.y)).addTo(map);
  const c = catById[p.cat];
  const isFound = state.found.has(p.id);
  const name = i18n.name(p.name);
  const type = i18n.type(p.type);
  const desc = p.d >= 0 ? DESC[p.d] || "" : "";
  $("dCat").innerHTML = `<img src="${pinUrl(p.pin)}" alt="" width="28" height="32">${esc(i18n.cat(c))}`;
  $("dTitle").textContent = name;
  const chips = [type.toLowerCase() !== name.toLowerCase() ? type : "", p.area].filter(Boolean);
  $("dMeta").innerHTML = chips.map((t) => `<span>${esc(t)}</span>`).join("");
  $("dDesc").textContent = desc;
  $("dDesc").hidden = !desc;
  // foto: só é pedida quando o painel abre; se não carregar (sem rede, arquivo ausente), o painel fica sem ela
  const img = $("dImg");
  if (img.dataset.src !== p.photo) {
    img.dataset.src = p.photo;
    $("dPhoto").hidden = true;
    if (p.photo) img.src = p.photo; else img.removeAttribute("src");
  }
  img.alt = p.photo ? `${T("photoAlt")}: ${name}` : "";
  $("dToggle").hidden = !c.track;
  $("dToggle").textContent = isFound ? T("unmark") : T("mark");
  $("dToggle").classList.toggle("btn-ghost", isFound);
  $("dToggle").classList.toggle("btn-primary", !isFound);
}

$("dImg").onload = () => { $("dPhoto").hidden = !$("dImg").dataset.src; };
$("dImg").onerror = () => { $("dPhoto").hidden = true; };
$("dPhoto").onclick = () => { if (isMobile.matches) $("detail").classList.add("is-expanded"); };
$("detailClose").onclick = () => { state.selected = null; renderDetail(); syncHash(); };
$("dToggle").onclick = () => toggleFound(state.selected);
$("dNext").onclick = () => nextNearest();
$("dShare").onclick = async () => {
  const p = pointById[state.selected];
  if (!p) return;
  const url = linkFor(p.id);
  if (navigator.share && isMobile.matches) {
    try { await navigator.share({ title: i18n.name(p.name) + " · Flamingo Radar", url }); return; }
    catch (err) { if (err && err.name === "AbortError") return; } // cancelou: nada a fazer. Se o aparelho recusou, copia o link
  }
  try { await navigator.clipboard.writeText(url); toast(T("linkCopied")); } catch { toast(T("linkFail")); }
};

async function toggleFound(id) {
  const p = pointById[id];
  if (!p) return;
  if (!state.user) {
    state.pendingMark = id;
    openAuth("signup", T("signupToSave"));
    return;
  }
  await backendReady;
  const was = state.found.has(id);
  was ? state.found.delete(id) : state.found.add(id);
  paintFound(p);
  try {
    await backend.setFound(state.user, id, !was, [...state.found]);
    toast(was ? T("unmarked") : T("marked"), 5000, { label: T("undo"), run: () => toggleFound(id) });
  } catch {
    was ? state.found.add(id) : state.found.delete(id); // não salvou: volta ao que era
    paintFound(p);
    toast(T("errNet"));
  }
}

function paintFound(p) {
  if (markers[p.id]) markers[p.id].setIcon(pinIcon(p));
  if (state.hideFound) renderMarkers();
  renderCats();
  renderDetail();
  renderProgress();
}

/* ---------- progresso ---------- */
function trackedFound() {
  let n = 0;
  for (const id of state.found) if (pointById[id] && catById[pointById[id].cat].track) n++;
  return n;
}

function renderProgress() {
  const got = trackedFound();
  const pct = TRACK_TOTAL ? (got / TRACK_TOTAL) * 100 : 0;
  $("progressFill").style.width = pct + "%";
  $("progressText").textContent = (got && pct < 1 ? pct.toFixed(2).replace(".", ",") : Math.round(pct)) + "%";
  $("progressPill").hidden = !state.user;
  $("authBtn").textContent = state.user ? state.user.name : T("login");
  $("authBtn").classList.toggle("btn-primary", !state.user);
  $("authBtn").classList.toggle("btn-ghost", !!state.user);
}

/* ---------- contas ---------- */
function openAuth(mode, sub) {
  // modos: "signup" (criar conta), "login" (entrar), "recover" (pedir link de nova senha), "newpass" (definir nova senha)
  state.authMode = mode;
  const signup = mode === "signup";
  const text = {
    signup: ["signup", "signupSub", "signup", "haveAccount"],
    login: ["login", "loginSub", "login", "newAccount"],
    recover: ["recoverTitle", "recoverSub", "recoverSend", "backToLogin"],
    newpass: ["newPassTitle", "newPassSub", "newPassSave", "backToLogin"],
  }[mode];
  $("authTitle").textContent = T(text[0]);
  $("authSub").textContent = sub || T(text[1]);
  $("nameField").hidden = !signup;
  $("emailField").hidden = mode === "newpass";
  $("passField").hidden = mode === "recover";
  $("passLabel").textContent = mode === "newpass" ? T("newPassword") : T("password");
  $("authSubmit").textContent = T(text[2]);
  $("authSwitch").textContent = T(text[3]);
  $("authForgot").hidden = !(mode === "login" && backend.mode === "cloud");
  $("aPass").autocomplete = mode === "login" ? "current-password" : "new-password";
  $("authError").hidden = true;
  $("authNote").textContent = backend.mode === "cloud" ? T("cloudNote") : T("localNote");
  $("authNote").hidden = mode === "recover" || mode === "newpass";
  showModal("authModal");
  (signup ? $("aName") : mode === "newpass" ? $("aPass") : $("aEmail")).focus();
}

$("authSwitch").onclick = () => openAuth(state.authMode === "login" ? "signup" : "login");
$("authForgot").onclick = () => openAuth("recover");
$("authBtn").onclick = () => (state.user ? openAccount() : openAuth("login"));

$("authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const signup = state.authMode === "signup";
  const name = $("aName").value.trim();
  const email = $("aEmail").value.trim().toLowerCase();
  const pass = $("aPass").value;
  const fail = (msg) => { $("authError").textContent = msg; $("authError").hidden = false; };

  const mode = state.authMode;
  await backendReady; // nunca cria conta antes de saber se é nuvem ou local
  if (signup && name.length < 2) return fail(T("errName"));
  if (mode !== "newpass" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(T("errEmail"));
  if (mode !== "recover" && pass.length < 6) return fail(T("errPass"));

  if (mode === "recover") {
    $("authSubmit").disabled = true;
    try { await backend.resetPassword(email); } catch { $("authSubmit").disabled = false; return fail(T("errNet")); }
    $("authSubmit").disabled = false;
    $("authForm").reset();
    hideModals();
    return toast(T("recoverSent"), 7000);
  }
  if (mode === "newpass") {
    $("authSubmit").disabled = true;
    let u;
    try { u = await backend.updatePassword(pass); } catch (err) {
      $("authSubmit").disabled = false;
      return fail(T(err.message === "same" ? "errSamePass" : "errNet"));
    }
    $("authSubmit").disabled = false;
    await enter(u);
    $("authForm").reset();
    hideModals();
    return toast(T("newPassSaved"));
  }

  $("authSubmit").disabled = true;
  let user;
  try {
    user = signup ? await backend.signUp(name, email, pass) : await backend.signIn(email, pass);
  } catch (err) {
    $("authSubmit").disabled = false;
    if (err.message === "confirm") {
      $("authForm").reset();
      hideModals();
      return toast(T("confirmEmail"), 6000);
    }
    return fail(T({ exists: "errExists", login: "errLogin" }[err.message] || "errNet"));
  }
  $("authSubmit").disabled = false;
  await enter(user);
  $("authForm").reset();
  hideModals();
  toast(signup ? T("created", user.name) : T("welcomeBack", user.name));
  if (state.pendingMark) {
    const id = state.pendingMark;
    state.pendingMark = null;
    if (!state.found.has(id)) toggleFound(id);
  }
});

function setUser(user, found) {
  const changed = new Set([...state.found, ...found]);
  state.user = user;
  state.found = new Set(found);
  for (const id of changed) if (markers[id] && pointById[id]) markers[id].setIcon(pinIcon(pointById[id]));
  refresh();
}

async function enter(user) {
  let found = [];
  try { found = await backend.progress(user); } catch { toast(T("errNet")); }
  setUser(user, found);
}

function openAccount() {
  $("accTitle").textContent = state.user.name;
  $("accSub").textContent = T("foundOf", fmt(trackedFound()), fmt(TRACK_TOTAL));
  $("accList").innerHTML = GROUPS.map((g) => {
    const cats = CATEGORIES.filter((c) => c.group === g.id && c.track);
    if (!cats.length) return "";
    const total = cats.reduce((n, c) => n + c.count, 0);
    const got = cats.reduce((n, c) => n + foundIn(c), 0);
    return `<li>
      <span class="acc-name">${i18n.group(g)}</span>
      <span class="acc-num">${fmt(got)}/${fmt(total)}</span>
      <div class="acc-bar"><span style="width:${(got / total) * 100}%"></span></div>
    </li>`;
  }).join("");
  showModal("accountModal");
}

$("logoutBtn").onclick = async () => {
  try { await backend.signOut(); } catch {}
  hideModals();
  setUser(null, []);
  toast(T("loggedOut"));
};

/* ---------- modais, menu e avisos ---------- */
function showModal(id) { hideModals(); $(id).hidden = false; $("scrim").hidden = false; }
function closeDrawer() {
  $("sidebar").classList.remove("is-open");
  if ($("authModal").hidden && $("accountModal").hidden) $("scrim").hidden = true;
}
function hideModals() {
  $("authModal").hidden = true;
  $("accountModal").hidden = true;
  $("scrim").hidden = true;
  $("sidebar").classList.remove("is-open");
}
$("authClose").onclick = $("accClose").onclick = $("scrim").onclick = () => { state.pendingMark = null; hideModals(); };
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { state.pendingMark = null; hideModals(); closeResults(); } });
$("menuBtn").onclick = () => { $("sidebar").classList.add("is-open"); $("scrim").hidden = false; };
$("sideClose").onclick = closeDrawer;

/* ---------- celular: busca, aviso e painéis arrastáveis ---------- */
function setSearching(on) {
  $("topbar").classList.toggle("is-searching", on);
  if (on) return $("search").focus();
  if (searchActive() || $("search").value) clearSearch();
}
$("searchBtn").onclick = () => setSearching(true);
$("searchClose").onclick = () => setSearching(false);

// O aviso de protótipo volta a cada visita; fechar vale só para esta.
const stripClosed = () => { try { return sessionStorage.getItem("fr_strip") === "1"; } catch { return false; } };
if (stripClosed()) { $("strip").hidden = true; map.invalidateSize(); }
$("stripClose").onclick = () => {
  $("strip").hidden = true;
  try { sessionStorage.setItem("fr_strip", "1"); } catch {}
  map.invalidateSize();
};

// O seletor de idioma mora no topo; no celular vai para o painel de filtros.
const langEl = document.querySelector(".lang");
function placeForViewport() {
  if (isMobile.matches) $("langSlot").append(langEl);
  else $("progressPill").before(langEl);
  zoomControl.setPosition(isMobile.matches ? "bottomright" : "topleft");
  styleControl.setPosition(isMobile.matches ? "bottomright" : "topleft");
  if (!isMobile.matches) $("topbar").classList.remove("is-searching");
}
placeForViewport();
isMobile.addEventListener("change", placeForViewport);

// Arrastar pelo topo do painel: para baixo fecha; no detalhe, para cima (ou um toque) expande.
function sheetDrag(sheet, grip, { onDown, onUp, onTap }) {
  let startY = null;
  let dy = 0;
  grip.addEventListener("pointerdown", (e) => {
    if (!isMobile.matches || e.target.closest("button, a, input, select")) return;
    startY = e.clientY;
    dy = 0;
    grip.setPointerCapture(e.pointerId);
    sheet.style.transition = "none";
  });
  grip.addEventListener("pointermove", (e) => {
    if (startY === null) return;
    dy = e.clientY - startY;
    sheet.style.transform = `translateY(${Math.max(dy, onUp ? -16 : 0)}px)`;
  });
  const end = () => {
    if (startY === null) return;
    startY = null;
    sheet.style.transition = "";
    sheet.style.transform = "";
    if (dy > 60) onDown();
    else if (dy < -30 && onUp) onUp();
    else if (Math.abs(dy) < 6 && onTap) onTap();
  };
  grip.addEventListener("pointerup", end);
  grip.addEventListener("pointercancel", end);
}
sheetDrag($("sidebar"), $("sideGrip"), { onDown: closeDrawer });
sheetDrag($("detail"), $("detailGrip"), {
  onDown: () => {
    if ($("detail").classList.contains("is-expanded")) $("detail").classList.remove("is-expanded");
    else $("detailClose").click();
  },
  onUp: () => $("detail").classList.add("is-expanded"),
  onTap: () => $("detail").classList.toggle("is-expanded"),
});
$("dDesc").onclick = () => { if (isMobile.matches) $("detail").classList.add("is-expanded"); };

let toastTimer;
function toast(msg, ms = 2600, action) {
  $("toast").textContent = msg;
  if (action) {
    const b = document.createElement("button");
    b.className = "toast-action";
    b.textContent = action.label;
    b.onclick = () => { $("toast").hidden = true; action.run(); };
    $("toast").append(b);
  }
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), ms);
}

/* ---------- app instalável e uso sem internet ---------- */
// O serviço (sw.js) guarda páginas, dados e os blocos do mapa já vistos. Aqui a página registra o serviço,
// pede para guardar a visão geral do estilo de mapa em uso e mostra o botão de instalar quando o aparelho permite.
const swOk = "serviceWorker" in navigator && (location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname));
function warmOffline() {
  if (!swOk) return;
  try {
    navigator.serviceWorker.ready.then((reg) => reg.active && reg.active.postMessage({ type: "warm", style: mapStyle, pins: PINS })).catch(() => {});
  } catch {}
}
if (swOk) {
  try { // algumas molduras (página embutida) recusam o serviço: o site segue normal, só sem o modo sem internet
    navigator.serviceWorker.register("sw.js").then(warmOffline).catch(() => {});
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (!e.data || e.data.type !== "warmed") return;
      try {
        if (localStorage.getItem("fr_offline") === "1") return; // avisa só na primeira vez
        localStorage.setItem("fr_offline", "1");
      } catch {}
      toast(T("offlineReady"), 4000);
    });
  } catch {}
}

let installPrompt = null;
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isInstalled = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); // guarda o convite do navegador para usar no nosso botão
  installPrompt = e;
  $("installBtn").hidden = false;
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  $("installBtn").hidden = true;
  toast(T("installed"), 4000);
});
if (isIos && !isInstalled) $("installBtn").hidden = false; // o iPhone não tem convite: o botão explica o caminho
$("installBtn").onclick = async () => {
  if (!installPrompt) return toast(T("installIos"), 7000);
  installPrompt.prompt();
  try { await installPrompt.userChoice; } catch {}
  installPrompt = null;
  $("installBtn").hidden = true;
};

/* ---------- início ---------- */
function refresh() {
  renderCats();
  renderMarkers();
  renderDetail();
  renderProgress();
}

async function restoreSession() {
  await initBackend();
  backend.onRecovery(() => openAuth("newpass")); // chegou pelo link de "esqueci minha senha"
  let user = null;
  try { user = await backend.session(); } catch {}
  if (user) await enter(user);
  else refresh();
}

function loadDesc(lang) {
  return (descCache[lang] ||= fetch(`data/desc.${lang}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }));
}

// texto de busca: nome nos dois idiomas, tipo, área, categoria e a descrição no idioma atual
function buildHay() {
  for (const p of POINTS) {
    const c = catById[p.cat];
    p.hay = [p.name, i18n.name(p.name), p.type, i18n.type(p.type), p.area, c.name, c.en, p.d >= 0 ? DESC[p.d] : ""].join(" ").toLowerCase();
  }
}

function renderLang() {
  i18n.apply();
  $("langPt").setAttribute("aria-pressed", i18n.lang === "pt");
  $("langEn").setAttribute("aria-pressed", i18n.lang === "en");
  renderAttribution();
  renderPlaces();
  renderStyleBtn();
}

async function setLang(lang) {
  if (lang === i18n.lang) return;
  i18n.set(lang);
  renderLang();
  try { DESC = await loadDesc(lang); } catch { DESC = []; }
  buildHay();
  cluster.clearLayers();
  for (const id in markers) delete markers[id]; // os títulos dos pinos mudam com o idioma
  refresh();
}
$("langPt").onclick = () => setLang("pt");
$("langEn").onclick = () => setLang("en");

CATEGORIES.forEach((c) => (c.points = []));
renderLang();
refresh();

Promise.all([
  fetch("data/locations.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
  loadDesc(i18n.lang),
])
  .then(([rows, desc]) => {
    DESC = desc;
    // [id, categoria, x, y, nome, tipo, índice da descrição, índice do pino, área, foto (0 = sem; senão extensão em PHOTO_EXT + 1)]
    POINTS = rows.filter((r) => catById[r[1]]).map((r) => ({
      id: r[0], cat: r[1], x: r[2], y: r[3], name: r[4], type: r[5], d: r[6], pin: PINS[r[7]], area: r[8], photo: r[9] ? `fotos/${r[0]}.${PHOTO_EXT[r[9] - 1]}` : "", hay: "",
    }));
    buildHay();
    for (const p of POINTS) { pointById[p.id] = p; catById[p.cat].points.push(p); }
    TRACK_TOTAL = POINTS.filter((p) => catById[p.cat].track).length;
    restoreSession();
    openFromHash(false); // link direto para um achado
    // Os distritos são um extra: se o arquivo faltar, o mapa segue com os agrupamentos de sempre.
    fetch("data/districts.json").then((r) => (r.ok ? r.json() : [])).catch(() => []).then((list) => {
      setupDistricts(list);
      renderDistricts(visiblePoints());
      syncOverview();
    });
    // Nomes de bairros: outro extra; sem o arquivo, ficam só os nomes dos distritos.
    fetch("data/neighbourhoods.json").then((r) => (r.ok ? r.json() : [])).catch(() => []).then(setupHoods);
  })
  .catch(() => {
    $("countChip").textContent = T("loadError");
  });
