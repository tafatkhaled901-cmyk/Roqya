// Service worker généré par build.py : rend l'application installable et
// utilisable hors connexion (textes + audio des invocations).
const CACHE = "roqya-0135af92807a";
const FILES = ["./", "data.json", "manifest.webmanifest", "static/app.js", "static/audio/afini-fi-badani.mp3", "static/audio/ajwa.mp3", "static/audio/allahumma-rabb-an-nas.mp3", "static/audio/ayn-haqq.mp3", "static/audio/barakallah.mp3", "static/audio/bismika-amoutou.mp3", "static/audio/bismillah-alladhi.mp3", "static/audio/chaque-maladie-remede.mp3", "static/audio/colere.mp3", "static/audio/dua-coucher-bara.mp3", "static/audio/dua-karb.mp3", "static/audio/dua-makroub.mp3", "static/audio/ghusl-ayn.mp3", "static/audio/hamm-hazan.mp3", "static/audio/kalimat-tammat.mp3", "static/audio/main-sur-la-douleur.mp3", "static/audio/mauvais-reve.mp3", "static/audio/protection-enfants.mp3", "static/audio/roqya-anas.mp3", "static/audio/roqya-jibril.mp3", "static/audio/roqya-sans-shirk.mp3", "static/audio/sourate-baqara-maison.mp3", "static/audio/tahlil-100.mp3", "static/audio/terre-et-salive.mp3", "static/audio/visite-malade-7.mp3", "static/audio/waswas-priere.mp3", "static/audio/waswas-qui-a-cree.mp3", "static/icons/apple-touch-icon.png", "static/icons/icon-192.png", "static/icons/icon-512.png", "static/icons/icon-maskable-512.png", "static/install.js", "static/style.css"];

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("roqya-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (ev) => {
  const req = ev.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // récitations, polices : réseau
  if (req.mode === "navigate") {
    // la page d'abord depuis le réseau (contenu à jour), sinon depuis le cache
    ev.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("./", copy)); return res; })
        .catch(() => caches.match("./"))
    );
    return;
  }
  ev.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
