// =============================================================
//  SERVICE WORKER : garde l'application dans le téléphone pour
//  qu'elle s'ouvre et fonctionne SANS INTERNET.
//  (le navigateur l'installe au premier passage sur le site)
// =============================================================

const VERSION = "cockpit-v23";   // changer ce nom force la mise à jour du cache

// les fichiers de l'appli, enregistrés dès l'installation
const FICHIERS = [
  "./",
  "index.html",
  "style.css",
  "mascotte.js",
  "app.js",
  "assistant.js",
  "connaissances.js",
  "voix.js",
  "casino.js",
  "info-intox.js",
  "manifest.json",
  "icone.svg",
  "mascotte.svg",
  "mascotte-soif.svg",
  "mascotte-pouls.svg",
  "mascotte-cartes.svg?v=2",   // ?v=2 : force le nouveau dessin (brelan d’as et deux rois)
  "mascotte-gagne.svg",
  "mascotte-sortie.svg",
  "mascotte-vigilance.svg",
  "serpent-long.svg",
];

// Installation : on met tous les fichiers en cache
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FICHIERS)));
  self.skipWaiting();
});

// Activation : on supprime les anciennes versions du cache
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(noms => Promise.all(noms.filter(n => n !== VERSION).map(n => caches.delete(n))))
  );
  self.clients.claim();
});

// Chaque demande de fichier passe par ici
self.addEventListener("fetch", function (e) {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;

  // La météo : toujours essayer le réseau (l'appli garde elle-même la dernière météo)
  if (url.hostname.includes("open-meteo.com")) return;

  // Les fichiers de l'appli, la carte (Leaflet) et les morceaux de carte déjà vus :
  // on répond avec la copie en cache si elle existe (rapide, et marche hors ligne),
  // sinon on va sur le réseau et on garde une copie pour la prochaine fois.
  e.respondWith(
    caches.match(e.request).then(function (enCache) {
      if (enCache) return enCache;
      return fetch(e.request).then(function (reponse) {
        if (reponse && (reponse.ok || reponse.type === "opaque")) {
          const copie = reponse.clone();
          caches.open(VERSION).then(cache => cache.put(e.request, copie));
        }
        return reponse;
      });
    })
  );
});
