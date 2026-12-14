// Gerado por 02-ferramentas/01-dados/import_open_map.py. Não edite à mão.
// Fonte dos dados: Open GTA 6 Map (fbritoferreira), CC BY 4.0, com nomes de categoria traduzidos.
const GROUPS = [{"id": "Collectibles", "name": "Colecionáveis"}, {"id": "Activities", "name": "Atividades"}, {"id": "Crime", "name": "Crime"}, {"id": "Places", "name": "Lugares e serviços"}, {"id": "Other", "name": "Outros"}];
const CATEGORIES = [
 {
  "id": "flamingo",
  "name": "Flamingos de cocaína",
  "en": "Cocaine flamingos",
  "color": "#ff6fae",
  "group": "Collectibles",
  "track": true,
  "pin": "flamingo.svg",
  "count": 124
 },
 {
  "id": "card",
  "name": "Cartas colecionáveis",
  "en": "Collectible cards",
  "color": "#ffd166",
  "group": "Collectibles",
  "track": true,
  "pin": "collectible-card.webp",
  "count": 599
 },
 {
  "id": "scoop",
  "name": "Contêineres SCOOP",
  "en": "SCOOP containers",
  "color": "#fb8500",
  "group": "Collectibles",
  "track": true,
  "pin": "scoop-container.webp",
  "count": 370
 },
 {
  "id": "waink",
  "name": "Fotos para o WAiNK",
  "en": "WAiNK scans",
  "color": "#7ae582",
  "group": "Collectibles",
  "track": true,
  "pin": "waink-curiosity.webp",
  "count": 127
 },
 {
  "id": "magazine",
  "name": "Revistas, livros e quadrinhos",
  "en": "Magazines, books and comics",
  "color": "#c77dff",
  "group": "Collectibles",
  "track": true,
  "pin": "magazine.webp",
  "count": 186
 },
 {
  "id": "meditation",
  "name": "Pontos de meditação",
  "en": "Meditation spots",
  "color": "#4cc9f0",
  "group": "Activities",
  "track": true,
  "pin": "meditation.svg",
  "count": 11
 },
 {
  "id": "underwater",
  "name": "Descobertas submersas",
  "en": "Underwater discoveries",
  "color": "#2a9df4",
  "group": "Collectibles",
  "track": true,
  "pin": "underwater.svg",
  "count": 33
 },
 {
  "id": "playlist",
  "name": "Playlists exclusivas",
  "en": "Unique playlists",
  "color": "#e76f51",
  "group": "Collectibles",
  "track": true,
  "pin": "playlist.webp",
  "count": 7
 },
 {
  "id": "hoop",
  "name": "Cestas de basquete",
  "en": "Basketball hoops",
  "color": "#fb8500",
  "group": "Activities",
  "track": true,
  "pin": "basketball.webp",
  "count": 100
 },
 {
  "id": "stunt",
  "name": "Saltos e acrobacias",
  "en": "Stunts and stunt jumps",
  "color": "#ef476f",
  "group": "Activities",
  "track": true,
  "pin": "stunt-jump.webp",
  "count": 130
 },
 {
  "id": "race",
  "name": "Corridas",
  "en": "Races",
  "color": "#06d6a0",
  "group": "Activities",
  "track": true,
  "pin": "race.webp",
  "count": 56
 },
 {
  "id": "drone",
  "name": "Contrarrelógio de drone",
  "en": "Drone time trials",
  "color": "#90e0ef",
  "group": "Activities",
  "track": true,
  "pin": "drone-race.webp",
  "count": 42
 },
 {
  "id": "range",
  "name": "Estandes de tiro",
  "en": "Shooting ranges",
  "color": "#adb5bd",
  "group": "Activities",
  "track": true,
  "pin": "shooting-range.webp",
  "count": 15
 },
 {
  "id": "arcade",
  "name": "Fliperama, sinuca e minigolfe",
  "en": "Video games, pool and mini golf",
  "color": "#b8c0ff",
  "group": "Activities",
  "track": true,
  "pin": "arcade.webp",
  "count": 51
 },
 {
  "id": "gang",
  "name": "Operações de gangues",
  "en": "Gang operations",
  "color": "#d62828",
  "group": "Crime",
  "track": true,
  "pin": "gang-operation.webp",
  "count": 44
 },
 {
  "id": "bank",
  "name": "Bancos e cofres-fortes",
  "en": "Banks and vaults",
  "color": "#e9c46a",
  "group": "Crime",
  "track": true,
  "pin": "bank.webp",
  "count": 22
 },
 {
  "id": "smash",
  "name": "Arrastões em vitrines",
  "en": "Smash 'n' Grabs",
  "color": "#f77f00",
  "group": "Crime",
  "track": true,
  "pin": "smash-n-grab.webp",
  "count": 35
 },
 {
  "id": "store",
  "name": "Lojas para assaltar",
  "en": "Stores to stick up",
  "color": "#8ecae6",
  "group": "Crime",
  "track": true,
  "pin": "convenience-store.webp",
  "count": 87
 },
 {
  "id": "fence",
  "name": "Receptadores e Pay n Spray",
  "en": "Fences and Pay n Spray",
  "color": "#9a8c98",
  "group": "Crime",
  "track": true,
  "pin": "pay-n-spray.webp",
  "count": 33
 },
 {
  "id": "kittylab",
  "name": "Laboratórios Kitty Litter",
  "en": "Kitty Litter labs",
  "color": "#c86bfa",
  "group": "Crime",
  "track": true,
  "pin": "kitty-litter-lab.webp",
  "count": 20
 },
 {
  "id": "loot",
  "name": "Caixas amarelas de itens",
  "en": "Yellow loot boxes",
  "color": "#ffe066",
  "group": "Collectibles",
  "track": true,
  "pin": "yellow-loot-box.webp",
  "count": 910
 },
 {
  "id": "doubloon",
  "name": "Dobrões",
  "en": "Doubloons",
  "color": "#d4a373",
  "group": "Collectibles",
  "track": true,
  "pin": "doubloon.svg",
  "count": 80
 },
 {
  "id": "watch",
  "name": "Relógios de luxo",
  "en": "Luxury watches",
  "color": "#e0e1dd",
  "group": "Collectibles",
  "track": true,
  "pin": "luxury-watch.webp",
  "count": 42
 },
 {
  "id": "clothing",
  "name": "Roupas para coletar",
  "en": "Clothing pickups",
  "color": "#f28482",
  "group": "Collectibles",
  "track": true,
  "pin": "clothing.svg",
  "count": 68
 },
 {
  "id": "easteregg",
  "name": "Segredos e easter eggs",
  "en": "Secrets and easter eggs",
  "color": "#b5e48c",
  "group": "Other",
  "track": true,
  "pin": "easter-egg.webp",
  "count": 238
 },
 {
  "id": "other",
  "name": "Outros",
  "en": "Other",
  "color": "#ffffff",
  "group": "Other",
  "track": true,
  "pin": "other.svg",
  "count": 62
 },
 {
  "id": "package",
  "name": "Pacotes escondidos",
  "en": "Hidden packages",
  "color": "#ffb703",
  "group": "Collectibles",
  "track": true,
  "pin": "hidden-package.webp",
  "count": 295
 },
 {
  "id": "meteorite",
  "name": "Meteoritos",
  "en": "Meteorites",
  "color": "#b5179e",
  "group": "Collectibles",
  "track": true,
  "pin": "meteorite.webp",
  "count": 327
 },
 {
  "id": "treasure",
  "name": "Tesouros",
  "en": "Treasures",
  "color": "#e0a100",
  "group": "Collectibles",
  "track": true,
  "pin": "treasure.webp",
  "count": 60
 },
 {
  "id": "bottle",
  "name": "Mensagens na garrafa",
  "en": "Messages in a bottle",
  "color": "#48cae4",
  "group": "Collectibles",
  "track": true,
  "pin": "message-bottle.webp",
  "count": 6
 },
 {
  "id": "bookswap",
  "name": "Troca de livros",
  "en": "Book swaps",
  "color": "#9d4edd",
  "group": "Collectibles",
  "track": true,
  "pin": "book-swap.webp",
  "count": 8
 },
 {
  "id": "mural",
  "name": "Murais 1010",
  "en": "1010 murals",
  "color": "#ff5d8f",
  "group": "Collectibles",
  "track": true,
  "pin": "mural.webp",
  "count": 5
 },
 {
  "id": "streetart",
  "name": "Arte de rua Ahol",
  "en": "Ahol Street Art",
  "color": "#06d6a0",
  "group": "Collectibles",
  "track": true,
  "pin": "ahol-street-art.webp",
  "count": 112
 },
 {
  "id": "vehicle",
  "name": "Veículos raros",
  "en": "Standout vehicles",
  "color": "#f72585",
  "group": "Collectibles",
  "track": true,
  "pin": "standout-vehicle.webp",
  "count": 754
 },
 {
  "id": "bridge",
  "name": "Voos sob pontes",
  "en": "Under the bridge",
  "color": "#4361ee",
  "group": "Activities",
  "track": true,
  "pin": "under-the-bridge.webp",
  "count": 202
 },
 {
  "id": "knife",
  "name": "Voos de faca",
  "en": "Knife flights",
  "color": "#4895ef",
  "group": "Activities",
  "track": true,
  "pin": "knife-flight.webp",
  "count": 40
 },
 {
  "id": "basejump",
  "name": "BASE jump e paraquedismo",
  "en": "BASE jumps and parachuting",
  "color": "#3a86ff",
  "group": "Activities",
  "track": true,
  "pin": "base-jump.webp",
  "count": 60
 },
 {
  "id": "fishing",
  "name": "Pontos de pesca",
  "en": "Fishing spots",
  "color": "#00b4d8",
  "group": "Activities",
  "track": true,
  "pin": "fishing.webp",
  "count": 38
 },
 {
  "id": "hunting",
  "name": "Caça",
  "en": "Hunting",
  "color": "#6a994e",
  "group": "Activities",
  "track": true,
  "pin": "hunting.webp",
  "count": 60
 },
 {
  "id": "event",
  "name": "Eventos aleatórios",
  "en": "Random events",
  "color": "#ff006e",
  "group": "Activities",
  "track": true,
  "pin": "random-event.webp",
  "count": 883
 },
 {
  "id": "safe",
  "name": "Cofres",
  "en": "Safes",
  "color": "#c9a227",
  "group": "Crime",
  "track": true,
  "pin": "safe.webp",
  "count": 326
 },
 {
  "id": "towatm",
  "name": "Caixas eletrônicos rebocáveis",
  "en": "Towable ATMs",
  "color": "#2ec4b6",
  "group": "Crime",
  "track": true,
  "pin": "towable-atm.webp",
  "count": 121
 },
 {
  "id": "payday",
  "name": "Agiotas",
  "en": "Payday loans",
  "color": "#bc6c25",
  "group": "Crime",
  "track": true,
  "pin": "payday-loan.webp",
  "count": 7
 },
 {
  "id": "weapon",
  "name": "Armas para coletar",
  "en": "Weapon pickups",
  "color": "#8d99ae",
  "group": "Crime",
  "track": true,
  "pin": "weapon-spawn.webp",
  "count": 346
 },
 {
  "id": "safehouse",
  "name": "Esconderijos",
  "en": "Safehouses",
  "color": "#ffd60a",
  "group": "Places",
  "track": false,
  "pin": "safehouse.webp",
  "count": 27
 },
 {
  "id": "shop",
  "name": "Lojas e serviços",
  "en": "Shops and services",
  "color": "#80ed99",
  "group": "Places",
  "track": false,
  "pin": "atm.webp",
  "count": 558
 },
 {
  "id": "food",
  "name": "Comida, bares e baladas",
  "en": "Food, bars and clubs",
  "color": "#ff9f1c",
  "group": "Places",
  "track": false,
  "pin": "street-food.webp",
  "count": 464
 },
 {
  "id": "transport",
  "name": "Transporte",
  "en": "Transport",
  "color": "#00bbf9",
  "group": "Places",
  "track": false,
  "pin": "bus-stop.webp",
  "count": 461
 },
 {
  "id": "civic",
  "name": "Polícia, hospitais e governo",
  "en": "Police, hospitals and government",
  "color": "#577590",
  "group": "Places",
  "track": false,
  "pin": "police-station.webp",
  "count": 47
 },
 {
  "id": "leisure",
  "name": "Lazer e esporte",
  "en": "Leisure and sport",
  "color": "#9b5de5",
  "group": "Places",
  "track": false,
  "pin": "gym.webp",
  "count": 14
 },
 {
  "id": "building",
  "name": "Prédios e pontos de referência",
  "en": "Buildings and landmarks",
  "color": "#ced4da",
  "group": "Places",
  "track": false,
  "pin": "landmark.webp",
  "count": 79
 }
];
const PINS = ["ahol-street-art.webp", "ammu-nation.webp", "arcade.webp", "atm.webp", "bank.webp", "bar.webp", "base-jump.webp", "basketball.webp", "book-swap.webp", "bus-stop.webp", "car-meet.webp", "car-wash.webp", "cinema.webp", "clothing.svg", "clothing.webp", "collectible-card.webp", "convenience-store.webp", "doubloon.svg", "drone-race.webp", "easter-egg.webp", "electronics.webp", "ev-charger.webp", "fence.webp", "fire-station.webp", "fishing.webp", "flamingo.svg", "footwear.webp", "gang-operation.webp", "garage.webp", "gas-station.webp", "golf.webp", "gym.webp", "haircut.webp", "helipad.webp", "hidden-package.webp", "hospital.webp", "hunting.webp", "kitty-litter-lab.webp", "knife-flight.webp", "landmark.webp", "liquor-store.webp", "luxury-watch.webp", "magazine.webp", "marina.webp", "meditation.svg", "message-bottle.webp", "meteorite.webp", "mini-golf.webp", "mural.webp", "nightclub.webp", "other.svg", "pay-n-spray.webp", "payday-loan.webp", "playlist.webp", "police-station.webp", "pool.webp", "public-transport.webp", "race.webp", "random-event.webp", "safe.webp", "safehouse.webp", "scoop-container.webp", "shooting-range.webp", "smash-n-grab.webp", "standout-vehicle.webp", "street-food.webp", "stunt-jump.webp", "tattoo.webp", "towable-atm.webp", "treasure.webp", "under-the-bridge.webp", "underwater.svg", "vehicle-rental.webp", "vehicle-request.webp", "vehicle-spawn.webp", "waink-curiosity.webp", "waink-landmark.webp", "waink-noflusher.webp", "waink-sculpture.webp", "weapon-spawn.webp", "wyman-car.webp", "yellow-loot-box.webp"];
const PLACES = [{"name": "Vice City", "x": 503.9, "y": 489.7}, {"name": "Vice Beach", "x": 558.6, "y": 485.3}, {"name": "Gloriana Key", "x": 533.3, "y": 557}, {"name": "Hamlet", "x": 421.4, "y": 610.6}, {"name": "Capri", "x": 289.3, "y": 506.8}, {"name": "Key Lento", "x": 437, "y": 700.4}, {"name": "Watson Bay", "x": 358.9, "y": 619.5}, {"name": "Port Gellhorn", "x": 305.8, "y": 379.8}, {"name": "Ambrosia", "x": 415.8, "y": 380.8}, {"name": "Waning Sands", "x": 503.1, "y": 387.4}];
const MAX_NATIVE_ZOOM = 5;
const PHOTO_EXT = ["webp", "jpg"];
