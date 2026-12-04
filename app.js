// =============================================================
//  COCKPIT EXPLORATEUR - Nuit de l'Info
//  Tout le code est ici. Chaque partie correspond à un onglet.
// =============================================================


// -------------------------------------------------------------
// 0. NAVIGATION ENTRE LES ONGLETS
// -------------------------------------------------------------
function afficherOnglet(nom) {
  // on cache tous les onglets...
  const onglets = document.querySelectorAll(".onglet");
  for (const o of onglets) {
    o.classList.add("cache");
  }
  // ...puis on affiche celui demandé
  document.getElementById(nom).classList.remove("cache");

  // on allume le bouton de l'onglet choisi dans la barre du bas
  for (const b of document.querySelectorAll("nav button")) {
    // "Rumeur ou réalité ?" est rangé dans les Outils : on allume le bouton Outils
    b.classList.toggle("actif", b.dataset.onglet === (nom === "info-intox" ? "outils" : nom));
  }
  window.scrollTo(0, 0);
  if (nom === "outils") majOutils();
  if (nom === "jeux") {
    // pas de jeux si la batterie est faible ou si un danger est en cours (la sécurité d'abord)
    if (jeuxEnPause()) return;
    dessinerMahjong();
    ouvrirAccueilJeux(); // la mascotte accueille l'explorateur (partie 17)
  }
  if (nom === "assistant") { majConseilsDuMoment(); majMesures(); } // fonctions de assistant.js
  mascotteArriveeOnglet(nom); // la mascotte réagit à l'arrivée sur l'onglet (mascotte.js)

  // le rond QG : allumé quand on est sur le QG, et les alertes deviennent "vues"
  document.getElementById("bouton-qg").classList.toggle("actif", nom === "qg");
  if (nom === "qg") {
    alertesNonLues = 0;
    majBadgeQG();
  }

  // petite astuce : la carte Leaflet doit être "réveillée" quand on revient dessus
  if (nom === "cockpit" && carte !== null) carte.invalidateSize();
}


// -------------------------------------------------------------
// OUTILS
// -------------------------------------------------------------

// Donne un nombre au hasard entre min et max
function auHasard(min, max) {
  return Math.round(min + Math.random() * (max - min));
}

// Heure actuelle au format "08:42"
function heureMaintenant() {
  return new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

// Change la couleur d'un bloc selon la valeur
// (on remonte au bloc ".carte" qui contient le <span>)
function colorer(idSpan, etat) {
  const bloc = document.getElementById(idSpan).parentElement;
  bloc.classList.remove("ok", "attention", "danger");
  bloc.classList.add(etat); // etat = "ok", "attention" ou "danger"
  // si c'est une case météo, on met à jour "Le temps est-il bon ?"
  // si c'est une petite case (météo ou santé), on met à jour le verdict de son cadre
  if (bloc.classList.contains("meteo-mini")) majVerdict(bloc.closest(".meteo-cadre"));
}

// Distance en km entre deux points GPS (formule de haversine)
function distanceKm(a, b) {
  const R = 6371; // rayon de la Terre en km
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2
          + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// ---------- SON ----------
// Les navigateurs bloquent le son tant qu'on n'a pas touché la page une fois.
// Donc on "prépare" le son au premier clic.
let audio = null;
document.addEventListener("click", function () {
  if (audio === null) audio = new (window.AudioContext || window.webkitAudioContext)();
}, { once: true });

// Joue 3 bips aigus
function bip() {
  if (audio === null) return; // pas encore de clic sur la page
  for (let i = 0; i < 3; i++) {
    const oscillateur = audio.createOscillator();
    const volume = audio.createGain();
    oscillateur.frequency.value = 880; // note aiguë
    volume.gain.value = 0.3;
    oscillateur.connect(volume);
    volume.connect(audio.destination);
    const debut = audio.currentTime + i * 0.4;
    oscillateur.start(debut);
    oscillateur.stop(debut + 0.2);
  }
}

// -------------------------------------------------------------
// LE SERPENT DANS LES NOTIFICATIONS (placé ici, avant alerte(), car des
//    notifications peuvent apparaître dès le démarrage)
//    Chaque notification montre la mascotte, avec un accessoire
//    qui dépend de la situation (parapluie pour l'orage, lunettes
//    pour la chaleur, foulard pour le sable...).
// -------------------------------------------------------------

// Le dessin du serpent (le même que mascotte.svg, en plus petit)
const SERPENT_BASE = `<path d="M148 345 C 205 345, 212 290, 190 240 C 170 195, 142 165, 150 118 C 154 96, 168 84, 186 82" fill="none" stroke="#1f6b22" stroke-width="44" stroke-linecap="round"/> <path d="M156.0,327.0 151.5,327.0 147.0,327.0 142.5,327.0 138.0,327.0 133.5,327.0 129.0,327.0 124.5,327.0 121.2,327.0 118.9,327.2 116.3,327.0 113.6,326.6 111.1,325.8 108.6,324.8 106.3,323.5 104.1,322.0 102.1,320.3 100.2,318.4 98.6,316.3 97.2,314.1 96.0,311.8 95.1,309.4 94.4,306.9 94.0,304.4 93.8,301.8 93.9,299.3 94.2,296.7 94.8,294.3 95.6,291.9 96.6,289.6 97.8,287.5 99.3,285.5 100.9,283.6 102.7,282.0 104.6,280.5 106.7,279.2 108.8,278.2 111.1,277.4 113.4,276.8 115.7,276.4 118.0,276.3 120.3,276.4 122.6,276.8 124.8,277.3 126.9,278.1 128.9,279.0 130.8,280.1 132.6,281.5 134.2,282.9 135.6,284.5 136.9,286.2 137.9,288.1 138.8,290.0 139.5,291.9 140.0,293.9 140.2,295.9 140.3,297.9 140.2,299.9 139.9,301.8 139.4,303.7 138.7,305.5 137.8,307.2 136.8,308.8 135.7,310.2 134.5,311.5 133.1,312.7 131.6,313.7 130.1,314.6 128.5,315.2 126.9,315.8 125.3,316.1 123.6,316.3 122.0,316.3 120.4,316.1 118.9,315.8 117.4,315.4 116.0,314.8 114.7,314.1 113.5,313.2 112.4,312.3 111.4,311.3 110.6,310.2 109.9,309.0 109.3,307.8 108.8,306.6 108.5,305.4 108.3,304.1 108.3,302.9 108.3,301.7 108.5,300.6 108.8,299.5 109.2,298.5 109.7,297.5 110.3,296.7 111.0,295.9 111.7,295.2 112.4,294.6 113.2,294.1 114.1,293.7 L113.6,292.3 L113.0,290.9 111.9,291.3 110.8,291.8 109.7,292.5 108.6,293.3 107.6,294.3 106.6,295.4 105.8,296.6 105.1,297.9 104.5,299.4 104.0,300.9 103.7,302.6 103.6,304.3 103.6,306.0 103.9,307.8 104.3,309.6 104.9,311.3 105.7,313.1 106.7,314.8 107.9,316.4 109.3,317.9 110.9,319.3 112.7,320.6 114.6,321.7 116.6,322.6 118.8,323.3 121.1,323.8 123.5,324.1 125.9,324.2 128.4,323.9 130.9,323.5 133.4,322.8 135.9,321.8 138.2,320.5 140.5,319.0 142.7,317.2 144.7,315.2 146.6,313.0 148.2,310.6 149.6,307.9 150.8,305.1 151.7,302.1 152.3,299.0 152.6,295.8 152.5,292.6 152.2,289.3 151.5,286.0 150.5,282.7 149.1,279.5 147.4,276.4 145.4,273.5 143.1,270.7 140.4,268.1 137.5,265.8 134.3,263.7 130.9,261.9 127.3,260.5 123.4,259.4 119.5,258.6 115.4,258.3 111.3,258.3 107.1,258.8 102.9,259.7 98.8,261.0 94.8,262.7 90.9,264.9 87.2,267.4 83.7,270.4 80.5,273.7 77.6,277.3 75.0,281.3 72.8,285.6 71.0,290.1 69.6,294.8 68.7,299.7 68.2,304.7 68.3,309.9 68.8,315.0 69.9,320.1 71.5,325.2 73.6,330.2 76.2,334.9 79.3,339.5 82.8,343.8 86.8,347.8 91.3,351.4 96.1,354.6 101.2,357.4 106.7,359.7 112.4,361.6 118.8,363.0 124.5,363.0 129.0,363.0 133.5,363.0 138.0,363.0 142.5,363.0 147.0,363.0 151.5,363.0 156.0,363.0 Z" fill="url(#vert-notif)"/> <path d="M156.0,327.0 151.5,327.0 147.0,327.0 142.5,327.0 138.0,327.0 133.5,327.0 129.0,327.0 124.5,327.0 121.2,327.0 118.9,327.2 116.3,327.0 113.6,326.6 111.1,325.8 108.6,324.8 106.3,323.5 104.1,322.0 102.1,320.3 100.2,318.4 98.6,316.3 97.2,314.1 96.0,311.8 95.1,309.4 94.4,306.9 94.0,304.4 93.8,301.8 93.9,299.3 94.2,296.7 94.8,294.3 95.6,291.9 96.6,289.6 97.8,287.5 99.3,285.5 100.9,283.6 102.7,282.0 104.6,280.5 106.7,279.2 108.8,278.2 111.1,277.4 113.4,276.8 115.7,276.4 118.0,276.3 120.3,276.4 122.6,276.8 124.8,277.3 126.9,278.1 128.9,279.0 130.8,280.1 132.6,281.5 134.2,282.9 135.6,284.5 136.9,286.2 137.9,288.1 138.8,290.0 139.5,291.9 140.0,293.9 140.2,295.9 140.3,297.9 140.2,299.9 139.9,301.8 139.4,303.7 138.7,305.5 137.8,307.2 136.8,308.8 135.7,310.2 134.5,311.5 133.1,312.7 131.6,313.7 130.1,314.6 128.5,315.2 126.9,315.8 125.3,316.1 123.6,316.3 122.0,316.3 120.4,316.1 118.9,315.8 117.4,315.4 116.0,314.8 114.7,314.1 113.5,313.2 112.4,312.3 111.4,311.3 110.6,310.2 109.9,309.0 109.3,307.8 108.8,306.6 108.5,305.4 108.3,304.1 108.3,302.9 108.3,301.7 108.5,300.6 108.8,299.5 109.2,298.5 109.7,297.5 110.3,296.7 111.0,295.9 111.7,295.2 112.4,294.6 113.2,294.1 114.1,293.7 L113.6,292.3" fill="none" stroke="#1f6b22" stroke-width="4" stroke-linejoin="round"/> <path d="M156.0,363.0 151.5,363.0 147.0,363.0 142.5,363.0 138.0,363.0 133.5,363.0 129.0,363.0 124.5,363.0 118.8,363.0 112.4,361.6 106.7,359.7 101.2,357.4 96.1,354.6 91.3,351.4 86.8,347.8 82.8,343.8 79.3,339.5 76.2,334.9 73.6,330.2 71.5,325.2 69.9,320.1 68.8,315.0 68.3,309.9 68.2,304.7 68.7,299.7 69.6,294.8 71.0,290.1 72.8,285.6 75.0,281.3 77.6,277.3 80.5,273.7 83.7,270.4 87.2,267.4 90.9,264.9 94.8,262.7 98.8,261.0 102.9,259.7 107.1,258.8 111.3,258.3 115.4,258.3 119.5,258.6 123.4,259.4 127.3,260.5 130.9,261.9 134.3,263.7 137.5,265.8 140.4,268.1 143.1,270.7 145.4,273.5 147.4,276.4 149.1,279.5 150.5,282.7 151.5,286.0 152.2,289.3 152.5,292.6 152.6,295.8 152.3,299.0 151.7,302.1 150.8,305.1 149.6,307.9 148.2,310.6 146.6,313.0 144.7,315.2 142.7,317.2 140.5,319.0 138.2,320.5 135.9,321.8 133.4,322.8 130.9,323.5 128.4,323.9 125.9,324.2 123.5,324.1 121.1,323.8 118.8,323.3 116.6,322.6 114.6,321.7 112.7,320.6 110.9,319.3 109.3,317.9 107.9,316.4 106.7,314.8 105.7,313.1 104.9,311.3 104.3,309.6 103.9,307.8 103.6,306.0 103.6,304.3 103.7,302.6 104.0,300.9 104.5,299.4 105.1,297.9 105.8,296.6 106.6,295.4 107.6,294.3 108.6,293.3 109.7,292.5 110.8,291.8 111.9,291.3 113.0,290.9 L113.6,292.3" fill="none" stroke="#1f6b22" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/> <path d="M148 345 C 205 345, 212 290, 190 240 C 170 195, 142 165, 150 118 C 154 96, 168 84, 186 82" fill="none" stroke="url(#vert-notif)" stroke-width="36" stroke-linecap="round"/> <path d="M160 335 C 190 330, 194 290, 176 245 C 160 205, 140 175, 146 135" fill="none" stroke="#c9f2a8" stroke-width="10" stroke-linecap="round" opacity="0.8"/> <ellipse cx="206" cy="84" rx="44" ry="28" fill="url(#vert-notif)" stroke="#1f6b22" stroke-width="4"/> <circle cx="206" cy="74" r="9" fill="white" stroke="#1f6b22" stroke-width="2"/> <circle cx="209" cy="74" r="4.5" fill="#111"/> <circle cx="240" cy="78" r="2" fill="#1f6b22"/> <path d="M222 94 Q 236 100, 247 89" fill="none" stroke="#1f6b22" stroke-width="3" stroke-linecap="round"/> <path d="M248 88 L 272 84 L 286 74 M 272 84 L 288 90" fill="none" stroke="#e0245e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/> <path d="M132 118 Q 152 130, 174 116" fill="none" stroke="#c4161c" stroke-width="7" stroke-linecap="round"/> <polygon points="146,120 162,118 159,133 149,134" fill="#e3262c" stroke="#8e0f13" stroke-width="2" stroke-linejoin="round"/> <polygon points="149,134 159,133 167,176 154,190 143,176" fill="#e3262c" stroke="#8e0f13" stroke-width="2" stroke-linejoin="round"/> <path d="M148 150 L 162 146 M 146 164 L 165 159" stroke="#ff8a8e" stroke-width="2.5" stroke-linecap="round"/>`;

// Les accessoires, dessinés à côté de la tête (coordonnées du dessin du serpent)
const ACCESSOIRES = {
  // orage : un parapluie bleu au-dessus de la tête, et des gouttes
  parapluie: `
    <path d="M150 40 Q 205 -12, 262 40 Q 248 30, 234 40 Q 220 30, 206 40 Q 192 30, 178 40 Q 164 30, 150 40 Z" fill="#2b86d4" stroke="#1d5f99" stroke-width="3"/>
    <path d="M206 40 L 206 60" stroke="#333" stroke-width="4" stroke-linecap="round"/>
    <path d="M140 60 l -4 10 M 272 58 l -4 10 M 128 90 l -4 10" stroke="#4aa8f0" stroke-width="4" stroke-linecap="round"/>`,
  // chaleur : des lunettes de soleil et un soleil
  lunettes: `
    <rect x="190" y="64" width="26" height="18" rx="7" fill="#111"/>
    <rect x="222" y="66" width="18" height="15" rx="6" fill="#111"/>
    <path d="M216 72 L 222 72" stroke="#111" stroke-width="3"/>
    <circle cx="138" cy="34" r="14" fill="#f4c430"/>
    <path d="M138 12 L 138 4 M 138 56 L 138 64 M 116 34 L 108 34 M 160 34 L 168 34 M 122 18 L 116 12 M 154 50 L 160 56 M 154 18 L 160 12 M 122 50 L 116 56" stroke="#f4c430" stroke-width="4" stroke-linecap="round"/>`,
  // tempête de sable / vent : un foulard sur le museau et du sable qui vole
  foulard: `
    <path d="M196 86 Q 222 110, 252 88 L 252 98 Q 222 122, 192 98 Z" fill="#c8a165" stroke="#8a6a3a" stroke-width="2.5"/>
    <path d="M196 96 L 180 118 L 192 112 L 188 128" fill="none" stroke="#8a6a3a" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="276" cy="60" r="3" fill="#c8a165"/><circle cx="288" cy="76" r="2.5" fill="#c8a165"/>
    <circle cx="270" cy="104" r="3" fill="#c8a165"/><circle cx="292" cy="98" r="2" fill="#c8a165"/>
    <path d="M262 44 Q 282 40, 296 50 M 266 120 Q 284 124, 298 114" fill="none" stroke="#c8a165" stroke-width="3" stroke-linecap="round"/>`,
  // pouls : un cœur sur le torse
  coeur: `
    <g transform="translate(140 46) scale(2)">
      <path d="M0 7 C -11 -1, -12 -11, -5.5 -13 C -2.5 -14, -0.5 -12, 0 -9.5 C 0.5 -12, 2.5 -14, 5.5 -13 C 12 -11, 11 -1, 0 7 Z" fill="#e3262c" stroke="#8e0f13" stroke-width="1.4"/>
    </g>
    <path d="M110 22 L 102 16 M 106 42 L 96 42 M 110 62 L 102 68 M 170 22 L 178 16 M 174 42 L 184 42" stroke="#e3262c" stroke-width="3.5" stroke-linecap="round"/>`,
  // danger général / immobile / serpent détecté : un grand point d'exclamation
  exclamation: `
    <circle cx="140" cy="40" r="22" fill="#f4c430" stroke="#a87a00" stroke-width="3"/>
    <path d="M140 26 L 140 44" stroke="#111" stroke-width="6" stroke-linecap="round"/>
    <circle cx="140" cy="54" r="3.5" fill="#111"/>`,
  // vigilance faible : il s'endort (Zzz)
  sommeil: `
    <path d="M196 70 Q 206 76, 216 70" fill="none" stroke="#1f6b22" stroke-width="3" stroke-linecap="round"/>
    <circle cx="206" cy="74" r="10" fill="#7ed957"/>
    <path d="M197 74 Q 206 80, 215 74" fill="none" stroke="#1f6b22" stroke-width="3" stroke-linecap="round"/>
    <text x="236" y="46" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#4dd0e1">Z</text>
    <text x="256" y="30" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#4dd0e1">z</text>
    <text x="270" y="16" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#4dd0e1">z</text>`,
  // batterie faible : une pile presque vide
  batterie: `
    <rect x="118" y="26" width="44" height="24" rx="4" fill="white" stroke="#333" stroke-width="3"/>
    <rect x="162" y="33" width="5" height="10" rx="1.5" fill="#333"/>
    <rect x="122" y="30" width="9" height="16" fill="#e3262c"/>`,
  // réseau coupé : une antenne barrée
  reseau: `
    <path d="M118 56 Q 140 30, 162 56 M 126 60 Q 140 44, 154 60" fill="none" stroke="#555" stroke-width="4" stroke-linecap="round"/>
    <circle cx="140" cy="64" r="4" fill="#555"/>
    <path d="M118 30 L 164 72" stroke="#e3262c" stroke-width="5" stroke-linecap="round"/>`,
  // tâche en retard : une feuille avec des cases
  liste: `
    <rect x="116" y="20" width="40" height="50" rx="4" fill="white" stroke="#333" stroke-width="3"/>
    <path d="M124 32 L 148 32 M 124 44 L 148 44 M 124 56 L 140 56" stroke="#999" stroke-width="3" stroke-linecap="round"/>
    <circle cx="154" cy="66" r="11" fill="#e3262c"/>
    <path d="M154 60 L 154 67 L 159 70" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round"/>`,
  // SOS : un gyrophare rouge sur la tête
  gyrophare: `
    <path d="M190 58 L 194 36 Q 206 28, 218 36 L 222 58 Z" fill="#e3262c" stroke="#8e0f13" stroke-width="3"/>
    <rect x="184" y="56" width="44" height="7" rx="3" fill="#555"/>
    <path d="M176 30 L 166 22 M 236 30 L 246 22 M 206 22 L 206 10" stroke="#e3262c" stroke-width="4" stroke-linecap="round"/>`,
};

// Quel accessoire pour quel message ?
function accessoirePour(message) {
  // minuscules, sans accents (comme nettoyer() de assistant.js, qui n'est pas encore chargé au démarrage)
  const t = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/\bsos\b/.test(t)) return "gyrophare";
  if (/orage/.test(t)) return "parapluie";
  if (/sable|vent violent/.test(t)) return "foulard";
  if (/pouls/.test(t)) return "coeur";            // avant "chaleur" : "pouls... coup de chaleur" = cœur
  if (/chaleur|45/.test(t)) return "lunettes";
  if (/vigilance/.test(t)) return "sommeil";
  if (/batterie/.test(t)) return "batterie";
  if (/reseau|station|bluetooth/.test(t)) return "reseau";
  if (/tache/.test(t)) return "liste";
  return "exclamation"; // immobile, pas de réponse, serpent détecté...
}

// Le dessin complet (serpent + accessoire), recadré sur la tête et le haut du corps
function dessinSerpent(accessoire) {
  // chaque dessin a son propre nom de dégradé : sinon tous les serpents de la page
  // utiliseraient celui de la notification, qui est cachée, et ils seraient tout foncés
  const id = "vert-" + Math.random().toString(36).slice(2, 9);
  return '<svg viewBox="100 -6 205 200" aria-hidden="true" focusable="false">'
    + '<defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="70" y1="0" x2="240" y2="0">'
    + '<stop offset="0" stop-color="#7ed957"/><stop offset="1" stop-color="#3fa33a"/></linearGradient></defs>'
    + SERPENT_BASE.replaceAll("url(#vert-notif)", "url(#" + id + ")") + (ACCESSOIRES[accessoire] || "") + "</svg>";
}

// Les notifications les plus graves ont une bulle rouge (les autres : orange)
function estUrgent(message) {
  const t = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return /sos|imminent|serpent|inconscient|immobile|pouls|chaleur extreme/.test(t);
}

// Affiche une alerte en haut + son + vibration + envoi au QG
let derniereAlerte = "";
function alerte(message) {
  if (message === derniereAlerte) return; // évite de répéter la même alerte
  derniereAlerte = message;

  // la mascotte ne montre que ce que l'explorateur a choisi (mascotte.js) ;
  // les urgences s'affichent toujours, et tout part quand même au QG
  if (!estUrgent(message) && !mascottePeut(IMPORTANT)) {
    envoyerAuQG("ALERTE : " + message);
    return;
  }

  const notif = document.getElementById("bandeau-alerte");
  document.getElementById("notif-texte").textContent = message;
  document.getElementById("notif-action").classList.add("cache");
  notif.dataset.source = "alerte";
  // le serpent, avec l'accessoire qui correspond à la situation
  document.getElementById("notif-serpent").innerHTML = dessinSerpent(accessoirePour(message));
  notif.classList.toggle("urgent", estUrgent(message));
  notif.style.transform = "";      // on la remet bien en place (si on l'avait fait glisser)
  notif.style.opacity = "";
  notif.classList.remove("cache");

  bip();                                                  // alerte sonore
  if (navigator.vibrate) navigator.vibrate([400, 200, 400]); // vibre (Android)
  envoyerAuQG("ALERTE : " + message);

  // la notification disparaît toute seule après 8 secondes
  clearTimeout(minuteurNotif);
  minuteurNotif = setTimeout(fermerNotif, 8000);
}

// ---------- Fermer la notification (croix, glissement ou après 8 s) ----------
let minuteurNotif = null;

function fermerNotif() {
  clearTimeout(minuteurNotif);
  document.getElementById("bandeau-alerte").classList.add("cache");
  derniereAlerte = "";
}

// Faire glisser la notification vers la gauche ou la droite pour la fermer
// (pointerdown / pointermove / pointerup marchent au doigt ET à la souris)
let departGlisse = null;
const notifElement = document.getElementById("bandeau-alerte");

notifElement.addEventListener("pointerdown", function (e) {
  if (e.target.closest("button")) return; // un clic sur un bouton (croix, action) n'est pas un glissement
  departGlisse = e.clientX;
  notifElement.style.transition = "none";
  notifElement.setPointerCapture(e.pointerId);
});

notifElement.addEventListener("pointermove", function (e) {
  if (departGlisse === null) return;
  const dx = e.clientX - departGlisse;
  notifElement.style.transform = "translateX(" + dx + "px)";
  notifElement.style.opacity = 1 - Math.min(Math.abs(dx) / 250, 0.8); // devient transparente en glissant
});

notifElement.addEventListener("pointerup", function (e) {
  if (departGlisse === null) return;
  const dx = e.clientX - departGlisse;
  departGlisse = null;
  notifElement.style.transition = "transform 0.25s, opacity 0.25s";
  if (Math.abs(dx) > 100) {
    // assez loin : elle part sur le côté puis se ferme
    notifElement.style.transform = "translateX(" + (dx > 0 ? 500 : -500) + "px)";
    notifElement.style.opacity = 0;
    setTimeout(fermerNotif, 250);
  } else {
    // pas assez loin : elle revient à sa place
    notifElement.style.transform = "";
    notifElement.style.opacity = "";
  }
});

// Ajoute une ligne dans le journal du QG
let nbMessagesQG = 0;
let nbAlertesQG = 0;
let alertesNonLues = 0; // pour le badge du petit rond QG

// Liaison avec le QG (partie 11) : déclarée ici car les alertes l'utilisent dès le démarrage
let adresseServeurQG = localStorage.getItem("adresseServeurQG") || "";
let telephoneQG = localStorage.getItem("telephoneQG") || "";
let fileServeur = [];   // alertes à envoyer au serveur quand le réseau revient
const sos = { actif: false, debut: "", envois: 0, statutServeur: "", statutStation: "", minuteur: null };

// ---------- File d'attente : sans réseau, les messages attendent ----------
// (comme une boîte d'envoi d'emails ; en vrai ils partiraient par satellite)
let fileQG = [];

// Case "Liaison" du QG : combien de messages attendent
function majAttenteQG() {
  if (fileQG.length > 0) {
    document.getElementById("q-liaison-texte").textContent = fileQG.length + " en attente";
  }
}

// Le réseau est revenu : on envoie tout ce qui attendait, LES ALERTES D'ABORD
function envoyerFileQG() {
  if (fileQG.length === 0) return;
  const alertes = fileQG.filter(m => m.estUneAlerte);
  const autres = fileQG.filter(m => !m.estUneAlerte);
  const ordre = alertes.concat(autres);
  for (const m of ordre) {
    m.statut.textContent = "envoyé à " + heureMaintenant();
    m.li.classList.remove("en-attente");
  }
  const nombre = ordre.length;
  fileQG = [];
  envoyerAuQG("Réseau revenu : " + nombre + " message(s) en attente envoyé(s), les alertes en premier");
}

// Met à jour le badge rouge sur le rond QG (caché s'il n'y a rien de nouveau)
function majBadgeQG() {
  const badge = document.getElementById("badge-qg");
  badge.textContent = alertesNonLues;
  badge.classList.toggle("cache", alertesNonLues === 0);
  document.getElementById("bouton-qg").setAttribute("aria-label",
    alertesNonLues === 0 ? "Ouvrir le QG" : "Ouvrir le QG, " + alertesNonLues + " nouvelle(s) alerte(s)");
}

function envoyerAuQG(texte) {
  const estUneAlerte = texte.startsWith("ALERTE");
  nbMessagesQG++;
  if (estUneAlerte && !texte.includes("SOS")) {
    // une alerte part aussi vers le serveur du QG (s'il est réglé) ; le SOS a son propre envoi
    transmettreAlerteServeur(texte.replace("ALERTE : ", ""));
  }
  if (estUneAlerte) {
    nbAlertesQG++;
    // si on n'est pas déjà sur l'onglet QG, c'est une alerte "pas encore vue"
    if (document.getElementById("qg").classList.contains("cache")) alertesNonLues++;
    majBadgeQG();
    document.getElementById("q-derniere").textContent = heureMaintenant();
  }

  // une ligne du journal : heure + message (rouge si c'est une alerte)
  const li = document.createElement("li");
  li.className = "jour " + (estUneAlerte ? "danger" : "ok");
  const heure = document.createElement("span");
  heure.className = "j-nom";
  heure.textContent = heureMaintenant();
  const message = document.createElement("span");
  message.className = "j-label j-message";
  message.textContent = estUneAlerte ? texte.replace("ALERTE : ", "") : texte;

  // statut : "envoyé" si on a du réseau, sinon le message attend dans la file
  const statut = document.createElement("span");
  statut.className = "j-statut";
  if (navigator.onLine) {
    statut.textContent = "envoyé";
  } else {
    statut.textContent = "en attente";
    li.classList.add("en-attente");
    fileQG.push({ li: li, statut: statut, estUneAlerte: estUneAlerte });
    majAttenteQG();
  }
  li.append(heure, message, statut);
  document.getElementById("journal-qg").prepend(li); // le plus récent en haut

  // les petites cases du QG
  document.getElementById("q-messages").textContent = nbMessagesQG;
  colorer("q-messages", "ok");
  document.getElementById("q-alertes").textContent = nbAlertesQG;
  colorer("q-alertes", nbAlertesQG > 0 ? "attention" : "ok");
  if (estUneAlerte) colorer("q-derniere", "attention");
}


// -------------------------------------------------------------
// 1. COCKPIT
//    - météo, GPS, batterie, activité : VRAIES données
//    - pouls, robots, serpent : SIMULÉS (on n'a pas les capteurs)
// -------------------------------------------------------------

// ---------- 1a. CARTE + POSITION GPS + ITINÉRAIRE (réel) ----------

// Coordonnées du camp dans le désert du Namib (position de démo)
const NAMIB = { lat: -24.7, lon: 15.3 };

// Les hélisurfaces (zones où un hélicoptère peut se poser)
const HELISURFACES = [
  { nom: "Hélisurface Nord", lat: -24.6, lon: 15.5 },
  { nom: "Hélisurface Sud", lat: -24.95, lon: 15.25 },
];

// L'itinéraire prévu du raid (liste de points)
const ITINERAIRE = [
  [-24.7, 15.3],   // départ : camp
  [-24.75, 15.45],
  [-24.85, 15.5],
  [-24.9, 15.35],
  [-24.7, 15.3],   // retour au camp
];

let maPosition = null;          // sera remplie par le GPS
let meteoSurMaPosition = false; // false = météo du Namib, true = météo de ma position

// Si internet ne marche pas, Leaflet (L) n'est pas chargé : on saute la carte
// pour que le reste de l'appli continue de fonctionner.
let carte = null;
if (typeof L !== "undefined") {
  carte = L.map("carte-gps").setView([NAMIB.lat, NAMIB.lon], 9);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(carte);
  L.marker([NAMIB.lat, NAMIB.lon]).addTo(carte).bindPopup("Camp de base (Namib)");
  for (const h of HELISURFACES) {
    L.marker([h.lat, h.lon]).addTo(carte).bindPopup("Hélisurface : " + h.nom);
  }
  // ligne rouge en pointillés pour l'itinéraire
  L.polyline(ITINERAIRE, { color: "red", dashArray: "8 8" }).addTo(carte);
} else {
  document.getElementById("carte-gps").textContent = "Carte indisponible (pas d'internet)";
}
let marqueurMoi = null; // le point "Moi" sur la carte

// ---------- Bloc "Où suis-je ?" ----------
let dernierGPS = null;   // les dernières infos du GPS (précision, altitude, vitesse...)
let heureGPS = "";       // heure de la dernière position reçue
let erreurGPS = "recherche du GPS...";

// Cherche l'hélisurface la plus proche d'un point
function heliLaPlusProche(point) {
  let plusProche = null;
  let distMin = Infinity;
  for (const h of HELISURFACES) {
    const d = distanceKm(point, h);
    if (d < distMin) { distMin = d; plusProche = h; }
  }
  return { heli: plusProche, distance: distMin };
}

// Écrit un nombre de km : 0,4 km → "0.4" ; 23,6 km → "24"
function km(d) {
  return d < 10 ? d.toFixed(1) : Math.round(d);
}

// Met à jour les 4 cases et le conseil
function majPosition() {
  if (maPosition === null) {
    // pas encore de GPS : on met tout en orange
    document.getElementById("position").textContent = erreurGPS;
    for (const id of ["gps-precision", "dist-camp", "helisurface", "vitesse"]) {
      document.getElementById(id).textContent = "--";
      colorer(id, "attention");
    }
    document.getElementById("gps-texte").textContent = "pas de GPS";
    document.getElementById("conseil-position").textContent = "Pas de position : sors à découvert ou vérifie les autorisations.";
    return;
  }

  document.getElementById("position").textContent =
    maPosition.lat.toFixed(4) + ", " + maPosition.lon.toFixed(4);

  // 1. Précision du GPS (en mètres : plus c'est petit, mieux c'est)
  const precision = Math.round(dernierGPS.accuracy);
  document.getElementById("gps-precision").textContent = precision;
  document.getElementById("gps-texte").textContent = "m près";
  if (precision > 100) colorer("gps-precision", "danger");
  else if (precision > 30) colorer("gps-precision", "attention");
  else colorer("gps-precision", "ok");

  // 2. Distance au camp
  const dCamp = distanceKm(maPosition, NAMIB);
  document.getElementById("dist-camp").textContent = km(dCamp);
  if (dCamp > 30) colorer("dist-camp", "danger");
  else if (dCamp > 10) colorer("dist-camp", "attention");
  else colorer("dist-camp", "ok");

  // 3. Hélisurface la plus proche
  const h = heliLaPlusProche(maPosition);
  document.getElementById("helisurface").textContent = km(h.distance);
  document.getElementById("heli-texte").textContent = "km " + h.heli.nom.replace("Hélisurface ", "");
  if (h.distance > 50) colorer("helisurface", "danger");
  else if (h.distance > 20) colorer("helisurface", "attention");
  else colorer("helisurface", "ok");

  // 4. Vitesse (le GPS la donne en m/s ; × 3,6 pour avoir des km/h)
  if (dernierGPS.speed === null || dernierGPS.speed === undefined) {
    document.getElementById("vitesse").textContent = "0";
  } else {
    document.getElementById("vitesse").textContent = Math.round(dernierGPS.speed * 3.6);
  }
  colorer("vitesse", "ok");

  // Conseil
  let conseil = "Tu es près du camp, tout va bien.";
  if (dCamp > 10) conseil = "Tu es à " + km(dCamp) + " km du camp : surveille ton eau pour le retour.";
  if (dCamp > 30) conseil = "Loin du camp (" + km(dCamp) + " km) : en cas de problème, " + h.heli.nom + " à " + km(h.distance) + " km.";
  if (precision > 100) conseil = "GPS imprécis (" + precision + " m) : position à prendre avec prudence.";
  document.getElementById("conseil-position").textContent = conseil;
}

if (navigator.geolocation) {
  // watchPosition = la fonction est rappelée à chaque fois qu'on bouge
  navigator.geolocation.watchPosition(
    function (pos) {
      maPosition = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      dernierGPS = pos.coords;
      heureGPS = heureMaintenant();
      majPosition();
      majOutils(); // la flèche vers le camp suit la nouvelle position

      // on place (ou déplace) le point "Moi" sur la carte
      if (carte === null) return; // pas de carte
      if (marqueurMoi === null) {
        marqueurMoi = L.marker([maPosition.lat, maPosition.lon]).addTo(carte).bindPopup("Moi");
      } else {
        marqueurMoi.setLatLng([maPosition.lat, maPosition.lon]);
      }
    },
    function (erreur) {
      erreurGPS = "GPS indisponible (" + erreur.message + ")";
      majPosition();
    },
    { enableHighAccuracy: true }
  );
} else {
  erreurGPS = "Ce navigateur n'a pas de GPS";
}
majPosition();


// ---------- Fenêtre "Carte et itinéraire" ----------
let positionChoisie = "carte";
let boutonPosition = null;

function ouvrirFenetrePosition(type) {
  boutonPosition = document.activeElement;
  document.getElementById("fenetre-position").classList.remove("cache");
  document.body.style.overflow = "hidden";
  choisirPosition(type);
  document.getElementById("position-fermer").focus();
}

function fermerFenetrePosition() {
  document.getElementById("fenetre-position").classList.add("cache");
  document.body.style.overflow = "";
  if (boutonPosition) boutonPosition.focus();
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("fenetre-position").classList.contains("cache")) {
    fermerFenetrePosition();
  }
});

function choisirPosition(type) {
  positionChoisie = type;
  for (const b of document.querySelectorAll("#fenetre-position .fenetre-onglets button")) {
    const actif = b.dataset.type === type;
    b.classList.toggle("actif", actif);
    b.setAttribute("aria-pressed", actif);
  }
  afficherFenetrePosition();
}

// Une ligne "nom ........ valeur" (même style que la fenêtre matériel)
function lignePosition(nom, valeur, etat) {
  return '<li class="jour ' + etat + '"><span class="j-label">' + nom + '</span><span class="j-valeur">' + valeur + "</span></li>";
}

function afficherFenetrePosition() {
  document.getElementById("position-actuel").textContent = document.getElementById("conseil-position").textContent;
  const zoneCarte = document.getElementById("zone-carte");
  const ul = document.getElementById("position-liste");
  let html = "";

  if (positionChoisie === "carte") {
    document.getElementById("position-donnee").textContent = "Carte";
    zoneCarte.classList.remove("cache");
    if (carte !== null) {
      // la carte était cachée : il faut lui dire de recalculer sa taille
      setTimeout(function () {
        carte.invalidateSize();
        if (maPosition !== null) carte.setView([maPosition.lat, maPosition.lon]);
      }, 50);
    }
    ul.innerHTML = "";
    return;
  }
  zoneCarte.classList.add("cache");

  if (positionChoisie === "details") {
    document.getElementById("position-donnee").textContent = "Détails du GPS (données réelles)";
    if (maPosition === null) {
      html = lignePosition("GPS", erreurGPS, "attention");
    } else {
      const g = dernierGPS;
      html += lignePosition("Latitude", maPosition.lat.toFixed(5), "ok");
      html += lignePosition("Longitude", maPosition.lon.toFixed(5), "ok");
      html += lignePosition("Précision", Math.round(g.accuracy) + " m", g.accuracy > 100 ? "danger" : (g.accuracy > 30 ? "attention" : "ok"));
      html += lignePosition("Altitude", g.altitude === null ? "inconnue" : Math.round(g.altitude) + " m", "ok");
      html += lignePosition("Vitesse", g.speed === null ? "0 km/h" : Math.round(g.speed * 3.6) + " km/h", "ok");
      html += lignePosition("Dernière position", heureGPS, "ok");
    }
  } else {
    document.getElementById("position-donnee").textContent = "Itinéraire du raid et distances";
    const depart = maPosition || NAMIB;
    if (maPosition === null) html += '<li class="separateur">Pas de GPS : distances calculées depuis le camp.</li>';

    html += '<li class="separateur">Étapes prévues :</li>';
    // le dernier point de l'itinéraire = retour au camp, on ne le répète pas
    for (let i = 0; i < ITINERAIRE.length - 1; i++) {
      const point = { lat: ITINERAIRE[i][0], lon: ITINERAIRE[i][1] };
      const nom = i === 0 ? "Camp (départ et arrivée)" : "Étape " + i;
      const d = distanceKm(depart, point);
      html += lignePosition(nom, km(d) + " km", d < 0.5 ? "ok" : "attention");
    }

    html += '<li class="separateur">Hélisurfaces (évacuation) :</li>';
    for (const h of HELISURFACES) {
      const d = distanceKm(depart, h);
      html += lignePosition("Hélisurface " + h.nom, km(d) + " km", d > 50 ? "danger" : (d > 20 ? "attention" : "ok"));
    }
  }
  ul.innerHTML = html;
}

// ---------- 1b. MÉTÉO (réel, API Open-Meteo gratuite) ----------

// Ces 2 variables servent aussi dans l'onglet "Sortie"
let tempMaxDemain = null;
let orageDemain = false;

// Traduit le "code météo" d'Open-Meteo en texte
// (95, 96, 99 = orage)
function texteMeteo(code) {
  if (code === 0) return "Dégagé";
  if (code <= 3) return "Nuageux";
  if (code <= 48) return "Brouillard";
  if (code <= 67) return "Pluie";
  if (code <= 77) return "Neige";
  if (code <= 82) return "Averses";
  return "ORAGE";
}

// ---------- Formes géométriques (à la place des émojis) ----------
// type : "cercle", "carre", "triangle", "losange", "anneau" ou "ovale"
function forme(type, couleur) {
  return '<span class="forme forme-' + type + '" style="--couleur:' + couleur + '"></span>';
}

// Forme + couleur pour le temps qu'il fait
function formeMeteo(code) {
  if (code === 0) return forme("cercle", "#f4c430");   // soleil : rond jaune
  if (code <= 3) return forme("ovale", "#b0b0b0");     // nuages : ovale gris
  if (code <= 48) return forme("carre", "#d0d0d0");    // brouillard : carré gris clair
  if (code <= 67) return forme("losange", "#3a8ee6");  // pluie : losange bleu
  if (code <= 77) return forme("anneau", "#ffffff");   // neige : anneau blanc
  if (code <= 82) return forme("losange", "#7fc4ff");  // averses : losange bleu clair
  return forme("triangle", "#ff3b30");                 // orage : triangle rouge
}

function estUnOrage(code) {
  return code >= 95;
}

function changerLieuMeteo() {
  if (!meteoSurMaPosition && maPosition === null) {
    alert("Position GPS pas encore trouvée, réessaie dans quelques secondes.");
    return;
  }
  meteoSurMaPosition = !meteoSurMaPosition; // on inverse
  chargerMeteo();
}

let derniereMeteo = null; // on garde les données reçues pour les archives

function chargerMeteo() {
  // on choisit le lieu
  let lieu = NAMIB;
  let nomLieu = "Désert du Namib (démo)";
  if (meteoSurMaPosition && maPosition !== null) {
    lieu = maPosition;
    nomLieu = "Ma position";
  }
  document.getElementById("lieu-meteo").textContent = nomLieu;

  // l'adresse qu'on demande à Open-Meteo
  // past_days=3 → on reçoit aussi les 3 derniers jours (pour les archives)
  const url = "https://api.open-meteo.com/v1/forecast"
    + "?latitude=" + lieu.lat + "&longitude=" + lieu.lon
    + "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,wind_gusts_10m"
    + "&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation_probability,uv_index,wind_gusts_10m"
    + "&daily=temperature_2m_max,weather_code,precipitation_probability_max,uv_index_max"
    + "&past_days=3&forecast_days=7&timezone=auto";

  fetch(url)
    .then(reponse => reponse.json())
    .then(function (donnees) {
      // on garde une copie dans le téléphone, pour pouvoir l'afficher hors ligne
      try {
        localStorage.setItem("meteoSauvegardee", JSON.stringify({ quand: Date.now(), lieu: nomLieu, donnees: donnees }));
      } catch (e) { /* stockage plein : tant pis */ }
      traiterMeteo(donnees);
    })
    .catch(function () {
      // Pas de réseau : on affiche la dernière météo reçue, en disant de quand elle date
      const sauvegarde = JSON.parse(localStorage.getItem("meteoSauvegardee") || "null");
      if (sauvegarde) {
        traiterMeteo(sauvegarde.donnees);
        const heures = Math.round((Date.now() - sauvegarde.quand) / 3600000);
        const quand = new Date(sauvegarde.quand).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
        document.getElementById("lieu-meteo").textContent = sauvegarde.lieu + " (hors ligne)";
        document.getElementById("conseil-temps").textContent =
          "Hors ligne : météo reçue à " + quand + (heures >= 1 ? " (il y a " + heures + " h)" : "") + ". Les valeurs peuvent avoir changé.";
      } else {
        document.getElementById("conseil-temps").textContent = "Pas de connexion et aucune météo enregistrée.";
        document.getElementById("verdict-meteo").className = "pastille"; // grise = inconnu
        document.getElementById("verdict-meteo").setAttribute("aria-label", "inconnu");
      }
    });
}

// Affiche une réponse d'Open-Meteo (reçue à l'instant ou gardée en mémoire)
function traiterMeteo(donnees) {
  derniereMeteo = donnees;
  document.getElementById("maj-meteo").textContent = "Mise à jour à " + heureMaintenant();

  const temp = Math.round(donnees.current.temperature_2m);
  const humidite = donnees.current.relative_humidity_2m;
  const vent = Math.round(donnees.current.wind_speed_10m);
  const code = donnees.current.weather_code;

  afficherCiel(code);
  afficherTemperature(temp);
  document.getElementById("humidite").textContent = humidite;
  document.getElementById("vent").textContent = vent;

  if (humidite < 10) colorer("humidite", "attention"); // air très sec = déshydratation
  else colorer("humidite", "ok");

  if (vent > 60) { colorer("vent", "danger"); alerte("Vent violent : tempête possible !"); }
  else if (vent > 40) colorer("vent", "attention");
  else colorer("vent", "ok");

  // prévisions de demain (servent aussi dans l'onglet "Sortie")
  // on cherche la ligne d'aujourd'hui, celle de demain est juste après
  const j = donnees.daily;
  const iDemain = j.time.indexOf(donnees.current.time.slice(0, 10)) + 1;
  tempMaxDemain = Math.round(j.temperature_2m_max[iDemain]);
  orageDemain = estUnOrage(j.weather_code[iDemain]);
  if (orageDemain) alerte("Orage prévu demain !");
  else if (tempMaxDemain > 45) alerte("Demain > 45°C : reporter la sortie ?");

  // --- 2e rangée : UV, froid de la nuit, rafales, risque de tempête de sable ---
  const iAuj = iDemain - 1;
  const uv = j.uv_index_max ? j.uv_index_max[iAuj] : null;

  // température la plus basse dans les 18 prochaines heures (= la nuit qui vient)
  const h = donnees.hourly;
  const iHeure = h.time.indexOf(donnees.current.time.slice(0, 13) + ":00");
  let nuitMin = null;
  if (iHeure !== -1) {
    nuitMin = Math.round(Math.min(...h.temperature_2m.slice(iHeure, iHeure + 18)));
  }
  const rafales = donnees.current.wind_gusts_10m;
  afficherDangers(uv, nuitMin, rafales === undefined ? null : Math.round(rafales), vent, humidite);

  // si la fenêtre "Archives et prévisions" est ouverte, on la met à jour
  if (!document.getElementById("fenetre-meteo").classList.contains("cache")) afficherFenetre();
}

// UV, nuit, rafales et sable (séparé pour que le bouton de démo puisse l'utiliser)
function afficherDangers(uv, nuitMin, rafales, vent, humidite) {
  // --- UV : 0-2 faible, 3-7 moyen à fort, 8 et plus très fort ---
  if (uv === null || uv === undefined) {
    document.getElementById("uv").textContent = "--";
  } else {
    document.getElementById("uv").textContent = Math.round(uv);
    if (uv >= 8) colorer("uv", "danger");
    else if (uv >= 3) colorer("uv", "attention");
    else colorer("uv", "ok");
  }

  // --- Nuit : le désert peut devenir très froid ---
  if (nuitMin === null) {
    document.getElementById("nuit").textContent = "--";
  } else {
    document.getElementById("nuit").textContent = nuitMin;
    if (nuitMin < 5) colorer("nuit", "danger");
    else if (nuitMin < 12) colorer("nuit", "attention");
    else colorer("nuit", "ok");
  }

  // --- Rafales de vent ---
  if (rafales === null) {
    document.getElementById("rafales").textContent = "--";
  } else {
    document.getElementById("rafales").textContent = rafales;
    if (rafales >= 60) colorer("rafales", "danger");
    else if (rafales >= 40) colorer("rafales", "attention");
    else colorer("rafales", "ok");
  }

  // --- Risque de tempête de sable : ESTIMATION à partir du vent et de l'air sec ---
  // (le sable se soulève plus facilement quand il y a beaucoup de vent et que l'air est sec)
  const risque = risqueSable(vent, rafales, humidite); // calcul dans la partie 9

  const sable = document.getElementById("sable");
  document.getElementById("sable-texte").textContent = risque;
  if (risque === "fort") {
    sable.innerHTML = forme("triangle", "red");
    colorer("sable", "danger");
    alerte("Risque de tempête de sable : protège tes yeux et ton matériel, reste au camp.");
  } else if (risque === "moyen") {
    sable.innerHTML = forme("carre", "orange");
    colorer("sable", "attention");
  } else {
    sable.innerHTML = forme("cercle", "#2ecc40");
    colorer("sable", "ok");
  }

  // --- Conseil (le plus important d'abord) ---
  let conseil = "Conditions correctes.";
  if (nuitMin !== null && nuitMin < 12) conseil = "Nuit fraîche (" + nuitMin + " °C) : prévois des vêtements chauds.";
  if (uv !== null && uv >= 8) conseil = "UV très forts (" + Math.round(uv) + ") : crème, chapeau et lunettes de soleil.";
  if (risque === "fort") conseil = "Risque de tempête de sable (estimation) : reste au camp.";
  document.getElementById("conseil-temps").textContent = conseil;
}

// Ces 2 fonctions sont séparées pour que les boutons de démo puissent les utiliser
function afficherCiel(code) {
  // dans la petite case : l'icône en gros + le mot en petit (sans l'emoji)
  document.getElementById("ciel").innerHTML = formeMeteo(code);
  document.getElementById("ciel-texte").textContent = texteMeteo(code);
  if (estUnOrage(code)) {
    colorer("ciel", "danger");
    alerte("ORAGE IMMINENT : mets-toi à l'abri !");
  } else {
    colorer("ciel", "ok");
  }
}

function afficherTemperature(temp) {
  document.getElementById("temp").textContent = temp;
  if (temp > 45) { colorer("temp", "danger"); alerte("Chaleur extrême : reste à l'ombre !"); }
  else if (temp > 35) colorer("temp", "attention");
  else colorer("temp", "ok");
}

// "Le temps est-il bon ?" : on regarde la couleur des 4 cases
// (sert aussi pour "Suis-je en forme ?")
function majVerdict(cadre) {
  if (!cadre || !cadre.dataset.verdict) return; // ce cadre n'a pas de pastille de verdict
  const cases = cadre.querySelectorAll(".meteo-mini");
  let pire = "ok";
  for (const c of cases) {
    if (c.classList.contains("danger")) pire = "danger";
    else if (c.classList.contains("attention") && pire !== "danger") pire = "attention";
  }
  // le verdict est une pastille ronde : verte, orange ou rouge
  // (le texte "aria-label" est lu par les lecteurs d'écran, pour ceux qui ne voient pas la couleur)
  const textes = { ok: "oui, tout va bien", attention: "attention", danger: "non, danger" };
  // le cadre dit quelle pastille mettre à jour (data-verdict="verdict-meteo", "verdict-sante"...)
  const pastille = document.getElementById(cadre.dataset.verdict);
  pastille.className = "pastille " + pire;
  pastille.setAttribute("aria-label", textes[pire]);
}

// ---------- Fenêtre "Archives et prévisions" (style appli météo) ----------

let donneeChoisie = "temp";   // l'onglet affiché dans la fenêtre
let boutonQuiAOuvert = null;  // pour remettre le focus au bon endroit en fermant

// Juste l'icône du temps (sans le texte)
function iconeMeteo(code) {
  return formeMeteo(code); // les mêmes formes géométriques que dans le cockpit (pas d'émojis)
}

// État d'une valeur : mêmes seuils que les cases du cockpit
function etatValeur(type, v) {
  if (type === "temp") {
    if (v > 45) return "danger";
    if (v > 35) return "attention";
    return "ok";
  }
  if (type === "humidite") {
    if (v < 10) return "attention"; // air très sec
    return "ok";
  }
  if (type === "vent") {
    if (v > 60) return "danger";
    if (v > 40) return "attention";
    return "ok";
  }
  // ciel : v = probabilité de pluie
  if (v >= 60) return "attention";
  return "ok";
}

// Couleur des barres : les mêmes couleurs que le cockpit (vert / orange / rouge)
function couleurValeur(type, v) {
  if (type === "temp" && v < 10) return "steelblue"; // froid
  if (type === "ciel") return "steelblue";            // pluie = bleu
  const etat = etatValeur(type, v);
  if (etat === "danger") return "red";
  if (etat === "attention") return "orange";
  return "green";
}

// Nom court du jour : "Auj.", "Hier", "Ven."...
function nomDuJour(dateTexte, decalage) {
  if (decalage === 0) return "Auj.";
  if (decalage === -1) return "Hier";
  const nom = new Date(dateTexte + "T12:00").toLocaleDateString("fr-FR", { weekday: "short" });
  return nom.charAt(0).toUpperCase() + nom.slice(1); // "ven." → "Ven."
}

function ouvrirFenetre(type) {
  boutonQuiAOuvert = document.activeElement;
  document.getElementById("fenetre-meteo").classList.remove("cache");
  document.body.style.overflow = "hidden"; // la page derrière ne défile plus
  choisirDonnee(type);
  document.getElementById("fenetre-fermer").focus(); // pour le clavier
}

function fermerFenetre() {
  document.getElementById("fenetre-meteo").classList.add("cache");
  document.body.style.overflow = "";
  if (boutonQuiAOuvert) boutonQuiAOuvert.focus();
}

// La touche Échap ferme la fenêtre
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  if (!document.getElementById("fenetre-meteo").classList.contains("cache")) fermerFenetre();
  if (!document.getElementById("fenetre-sante").classList.contains("cache")) fermerFenetreSante();
});

function choisirDonnee(type) {
  donneeChoisie = type;
  // on allume l'onglet choisi
  for (const b of document.querySelectorAll("#fenetre-meteo .fenetre-onglets button")) {
    const actif = b.dataset.type === type;
    b.classList.toggle("actif", actif);
    b.setAttribute("aria-pressed", actif);
  }
  afficherFenetre();
}

// Remplit la fenêtre
function afficherFenetre() {
  const titres = { ciel: "Ciel et risque de pluie", temp: "Température (°C)", humidite: "Humidité (%)", vent: "Vent (km/h)" };
  const unites = { ciel: " %", temp: "°", humidite: " %", vent: "" };
  document.getElementById("fenetre-lieu").textContent = document.getElementById("lieu-meteo").textContent;
  document.getElementById("fenetre-donnee").textContent = titres[donneeChoisie];
  const ul = document.getElementById("fenetre-jours");

  if (derniereMeteo === null) {
    document.getElementById("fenetre-actuel").textContent = "Pas de données";
    ul.innerHTML = "<li>Pas encore de météo (connexion ?)</li>";
    return;
  }

  const c = derniereMeteo.current;
  document.getElementById("fenetre-actuel").textContent =
    Math.round(c.temperature_2m) + "° | " + texteMeteo(c.weather_code);

  // --- 1. On calcule le min et le max de chaque jour à partir des heures ---
  const colonnes = { ciel: "precipitation_probability", temp: "temperature_2m", humidite: "relative_humidity_2m", vent: "wind_speed_10m" };
  const valeursHeure = derniereMeteo.hourly[colonnes[donneeChoisie]];
  const heures = derniereMeteo.hourly.time;
  const jours = derniereMeteo.daily.time;           // ["2026-11-30", ...]
  const aujourdhuiTexte = c.time.slice(0, 10);
  const iAuj = jours.indexOf(aujourdhuiTexte);

  const lignes = [];
  for (let d = 0; d < jours.length; d++) {
    let min = Infinity, max = -Infinity;
    for (let h = 0; h < heures.length; h++) {
      const v = valeursHeure[h];
      if (heures[h].startsWith(jours[d]) && v !== null && v !== undefined) {
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    }
    if (min === Infinity) continue; // pas de données ce jour-là
    lignes.push({ date: jours[d], decalage: d - iAuj, min: Math.round(min), max: Math.round(max), code: derniereMeteo.daily.weather_code[d] });
  }

  // --- 2. Échelle commune à toutes les barres ---
  let echelleMin = Math.min(...lignes.map(l => l.min));
  let echelleMax = Math.max(...lignes.map(l => l.max));
  if (donneeChoisie === "ciel") { echelleMin = 0; echelleMax = 100; }
  const largeur = Math.max(1, echelleMax - echelleMin);

  // valeur actuelle (pour le petit point blanc sur la barre d'aujourd'hui)
  const actuelles = { ciel: null, temp: c.temperature_2m, humidite: c.relative_humidity_2m, vent: c.wind_speed_10m };
  const actuelle = actuelles[donneeChoisie];

  // --- 3. On dessine les lignes ---
  let html = "";
  for (const l of lignes) {
    if (l.decalage === lignes[0].decalage && l.decalage < 0) html += '<li class="separateur">Archives</li>';
    if (l.decalage === 0) html += '<li class="separateur">Aujourd\'hui et prévisions</li>';

    const gauche = (l.min - echelleMin) / largeur * 100;
    const taille = Math.max(3, (l.max - l.min) / largeur * 100);
    const degrade = "linear-gradient(to right, " + couleurValeur(donneeChoisie, l.min) + ", " + couleurValeur(donneeChoisie, l.max) + ")";

    let point = "";
    if (l.decalage === 0 && actuelle !== null) {
      const pos = (actuelle - echelleMin) / largeur * 100;
      point = '<span class="j-point" style="left:' + pos + '%"></span>';
    }

    // sous l'icône : la probabilité de pluie si elle est importante (comme sur iPhone)
    let pluie = "";
    const iJour = jours.indexOf(l.date);
    const probaPluie = derniereMeteo.daily.precipitation_probability_max ? derniereMeteo.daily.precipitation_probability_max[iJour] : null;
    if (probaPluie !== null && probaPluie >= 30) pluie = '<small class="j-pluie">' + probaPluie + " %</small>";

    // texte lu par les lecteurs d'écran
    const lu = nomDuJour(l.date, l.decalage) + ", " + texteMeteo(l.code) + ", minimum " + l.min + ", maximum " + l.max;

    // couleur du bord gauche de la ligne = état du jour (comme les cases du cockpit)
    let etatJour = etatValeur(donneeChoisie, l.max);
    if (donneeChoisie === "ciel" && estUnOrage(l.code)) etatJour = "danger";
    if (donneeChoisie === "humidite") etatJour = etatValeur("humidite", l.min); // c'est le minimum qui compte (air sec)

    html += '<li class="jour ' + etatJour + (l.decalage < 0 ? " passe" : "") + '" aria-label="' + lu + '">'
      + '<span class="j-nom">' + nomDuJour(l.date, l.decalage) + "</span>"
      + '<span class="j-icone">' + iconeMeteo(l.code) + pluie + "</span>"
      + '<span class="j-min">' + l.min + unites[donneeChoisie] + "</span>"
      + '<span class="j-barre"><span class="j-rempli" style="left:' + gauche + "%;width:" + taille + "%;background:" + degrade + '"></span>' + point + "</span>"
      + '<span class="j-max">' + l.max + unites[donneeChoisie] + "</span>"
      + "</li>";
  }
  ul.innerHTML = html;
}


chargerMeteo();
setInterval(chargerMeteo, 10 * 60 * 1000); // on recharge toutes les 10 minutes


// ---------- 1c. BATTERIE DU TÉLÉPHONE (réel, Chrome / Edge / Android) ----------

let batterieTelephone = null; // en %, utilisée aussi dans l'onglet "Sortie"

function afficherBatterie(bat) {
  batterieTelephone = Math.round(bat.level * 100);
  telephoneEnCharge = bat.charging;
  document.getElementById("bat-tel").textContent = batterieTelephone;
  document.getElementById("bat-tel-texte").textContent = bat.charging ? "% en charge" : "%";

  if (batterieTelephone < 20) { colorer("bat-tel", "danger"); alerte("Batterie du téléphone faible !"); }
  else if (batterieTelephone < 50) colorer("bat-tel", "attention");
  else colorer("bat-tel", "ok");
  majConseilMateriel();
}

if (navigator.getBattery) {
  navigator.getBattery().then(function (bat) {
    afficherBatterie(bat);
    // mise à jour automatique quand le niveau ou la charge change
    bat.addEventListener("levelchange", () => afficherBatterie(bat));
    bat.addEventListener("chargingchange", () => afficherBatterie(bat));
  });
} else {
  document.getElementById("bat-tel").textContent = "?";
  document.getElementById("bat-tel-texte").textContent = "pas dispo";
}


// ---------- 1d. ACTIVITÉ avec l'accéléromètre (réel, sur téléphone) ----------
// Idée : si le téléphone ne bouge plus du tout pendant longtemps,
// l'explorateur a peut-être fait un malaise → alerte au QG.

const SECONDES_AVANT_ALERTE = 30; // 30 s pour la démo (en vrai : plusieurs minutes)
let dernierMouvement = Date.now();
let capteurActif = false;

function quandLeTelephoneBouge(event) {
  const a = event.accelerationIncludingGravity;
  if (!a || a.x === null) return;
  // force totale ; au repos elle vaut environ 9,8 (la gravité)
  const force = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
  if (Math.abs(force - 9.8) > 1.5) {
    dernierMouvement = Date.now(); // ça bouge !
  }
}

function activerMouvement() {
  // Sur iPhone, il faut demander la permission
  if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
    DeviceMotionEvent.requestPermission().then(function (reponse) {
      if (reponse === "granted") demarrerCapteur();
      else document.getElementById("activite").textContent = "permission refusée";
    });
  } else {
    demarrerCapteur();
  }
}

function demarrerCapteur() {
  window.addEventListener("devicemotion", quandLeTelephoneBouge);
  capteurActif = true;
  dernierMouvement = Date.now();
  envoyerAuQG("Capteur de mouvement activé");
}

// Toutes les 2 s, on regarde depuis combien de temps rien n'a bougé
setInterval(function () {
  if (!capteurActif) return;
  const secondes = Math.round((Date.now() - dernierMouvement) / 1000);

  // dans la petite case : une icône en gros + un mot court en dessous
  const icone = document.getElementById("activite");
  const texte = document.getElementById("activite-texte");
  if (secondes < 5) {
    icone.innerHTML = forme("triangle", "#2ecc40"); // triangle vert = ça bouge
    texte.textContent = "en mouvement";
    colorer("activite", "ok");
  } else if (secondes < SECONDES_AVANT_ALERTE) {
    icone.innerHTML = forme("carre", "orange");     // carré orange = immobile
    texte.textContent = "immobile " + secondes + " s";
    colorer("activite", "attention");
  } else {
    icone.innerHTML = forme("carre", "red");        // carré rouge = immobile trop longtemps
    texte.textContent = "IMMOBILE " + secondes + " s";
    colorer("activite", "danger");
    alerte("Explorateur immobile depuis " + secondes + " s : malaise ?");
  }
  noterActivite(secondes);
}, 2000);


// ---------- 1e. DONNÉES SIMULÉES (pouls, robots, serpent) ----------
let eauBue = 0;
let batterieQrx = 100;
let modeQrx = "suivre";  // ce que fait le robot QrX16 : "suivre", "camp", "heli" ou "recharge"
// Ce que fait QrX16, en phrase (pour la fenêtre) et en court (pour la petite case)
const TEXTES_QRX = {
  suivre: "suit l'explorateur",
  camp: "revient au camp",
  heli: "va à l'hélisurface",
  recharge: "en recharge",
};
const TEXTES_COURTS_QRX = { suivre: "suit", camp: "→ camp", heli: "→ héli", recharge: "recharge" };

function texteCourtQrx() {
  return TEXTES_COURTS_QRX[modeQrx];
}
let detectionsCH = [];                // heures où CH2019 a vu un serpent
let telephoneEnCharge = false;

// Connexions réelles (partie 10) : déclarées ici car la simulation les utilise dès le démarrage
let qrxAppareil = null;        // l'appareil Bluetooth de QrX16 (null = pas connecté)
let qrxBatterieReelle = null;  // batterie lue en Bluetooth (null = on reste en simulation)
let qrxCommande = null;        // la "caractéristique" Bluetooth où on écrit les commandes
let station = { etat: "deconnectee", adresse: "http://192.168.4.1", donnees: null, heure: "" };
let pouls = 75; // le pouls change doucement, pas au hasard complet

function boire() {
  eauBue = eauBue + 0.5;
  recompense(2, "tu as bu 0,5 L");
  historiqueEau.push({ heure: heureMaintenant(), valeur: eauBue });
  envoyerAuQG("Eau bue : " + eauBue + " L au total");
  majEau();
}

function mettreAJourSimulation() {
  // le pouls bouge un peu au hasard, mais revient doucement vers 80 (un pouls normal) ;
  // il reste entre 55 et 150. Le bouton de démo "Simuler un pouls élevé" le fait monter.
  pouls = Math.min(150, Math.max(55, pouls + auHasard(-4, 4) + Math.round((80 - pouls) / 12)));
  // la batterie du robot baisse de 1 % de temps en temps
  if (qrxBatterieReelle !== null) batterieQrx = qrxBatterieReelle;           // vraie batterie (Bluetooth)
  else if (auHasard(1, 10) === 1) batterieQrx = Math.max(0, batterieQrx - 1); // sinon : simulation

  document.getElementById("pouls").textContent = pouls;
  document.getElementById("bat-qrx").textContent = batterieQrx;
  document.getElementById("qrx-texte").textContent = "% " + texteCourtQrx() + (qrxAppareil ? " BT" : "");

  if (pouls > 130) { colorer("pouls", "danger"); alerte("Pouls trop élevé : risque de coup de chaleur !"); }
  else if (pouls > 110) colorer("pouls", "attention");
  else colorer("pouls", "ok");
  verifierPouls(pouls); // la mascotte prévient si le cœur s'emballe (partie 14)

  if (batterieQrx < 20) colorer("bat-qrx", "danger");
  else if (batterieQrx < 50) colorer("bat-qrx", "attention");
  else colorer("bat-qrx", "ok");

  // Serpent : si la station du camp est connectée et donne l'info, on l'utilise ;
  // sinon, simulation : 1 chance sur 40 à chaque mise à jour
  const infoStation = station.etat === "connectee" && station.donnees && station.donnees.ch2019;
  const serpent = infoStation ? station.donnees.ch2019.serpent === true : auHasard(1, 40) === 1;
  if (serpent) {
    simulerSerpent();
  } else {
    document.getElementById("ch2019").innerHTML = forme("cercle", "#2ecc40"); // rond vert = rien à signaler
    document.getElementById("ch2019-texte").textContent = "RAS";
    colorer("ch2019", "ok");
  }
  majConseilMateriel();
}

setInterval(mettreAJourSimulation, 3000); // toutes les 3 s


// -------------------------------------------------------------
// 2. TÂCHES DU JOUR
//    - heure à laquelle chaque tâche a été faite
//    - compteur "4/6"
//    - tâche en retard = rouge + alerte
// -------------------------------------------------------------

// "avant" = heure limite (ex : 9 = à faire avant 9h00)
const taches = [
  { nom: "Bilan de santé du matin", avant: 9 },
  { nom: "Nettoyer les panneaux solaires", avant: 11 },
  { nom: "Vérifier l'éolienne", avant: 12 },
  { nom: "Contrôler le système d'eau", avant: 14 },
  { nom: "Vérifier les robots QrX16 et CH2019", avant: 16 },
  { nom: "Tour de contrôle du camp", avant: 20 },
];

// On sauvegarde : { "Bilan de santé du matin": "08:42", ... } + la date du jour
const aujourdhui = new Date().toDateString();
let tachesFaites = JSON.parse(localStorage.getItem("tachesFaites")) || {};
// nouvelle journée (ou ancienne version de la sauvegarde) → on repart de zéro
if (localStorage.getItem("dateTaches") !== aujourdhui || Array.isArray(tachesFaites)) {
  tachesFaites = {};
  localStorage.setItem("dateTaches", aujourdhui);
  localStorage.setItem("tachesFaites", JSON.stringify(tachesFaites));
}

let retardsDejaSignales = []; // pour ne pas répéter l'alerte de retard

function afficherTaches() {
  const ul = document.getElementById("liste-taches");
  ul.innerHTML = ""; // on vide la liste avant de la redessiner
  const heure = new Date().getHours();
  let nbFaites = 0;
  let nbRetard = 0;
  let prochaine = null;     // prochaine heure limite d'une tâche pas faite
  let nouveauxRetards = []; // retards pas encore signalés

  for (const t of taches) {
    const li = document.createElement("li");
    const heureFaite = tachesFaites[t.nom]; // undefined si pas faite
    let etat = "";        // couleur du bord gauche
    let info = "avant " + t.avant + "h";

    if (heureFaite) {
      nbFaites++;
      etat = "ok";
      info = "faite à " + heureFaite;
    } else if (heure >= t.avant) {
      nbRetard++;
      etat = "danger";
      info = "EN RETARD (avant " + t.avant + "h)";
      if (!retardsDejaSignales.includes(t.nom)) {
        retardsDejaSignales.push(t.nom);
        nouveauxRetards.push(t.nom);
      }
    } else if (prochaine === null || t.avant < prochaine) {
      prochaine = t.avant;
    }

    li.className = "jour " + etat;
    li.innerHTML = '<label class="j-label j-case"><input type="checkbox" ' + (heureFaite ? "checked" : "") + "> "
      + "<span>" + t.nom + "<br><small>" + info + "</small></span></label>";

    // quand on clique sur la case
    li.querySelector("input").onchange = function () {
      if (this.checked) {
        tachesFaites[t.nom] = heureMaintenant();
        recompense(2, "tâche faite");
        envoyerAuQG("Tâche faite : " + t.nom + " à " + tachesFaites[t.nom]);
      } else {
        delete tachesFaites[t.nom];
        envoyerAuQG("Tâche décochée : " + t.nom);
      }
      localStorage.setItem("tachesFaites", JSON.stringify(tachesFaites));
      afficherTaches();
    };

    ul.appendChild(li);
  }

  // une seule alerte pour tous les nouveaux retards
  if (nouveauxRetards.length > 0) {
    alerte("Tâche(s) en retard : " + nouveauxRetards.join(", "));
  }

  // --- les 4 petites cases ---
  const restantes = taches.length - nbFaites;
  document.getElementById("t-faites").textContent = nbFaites;
  document.getElementById("t-total").textContent = "sur " + taches.length;
  colorer("t-faites", restantes === 0 ? "ok" : "attention");

  document.getElementById("t-restantes").textContent = restantes;
  colorer("t-restantes", restantes === 0 ? "ok" : "attention");

  document.getElementById("t-retard").textContent = nbRetard;
  colorer("t-retard", nbRetard > 0 ? "danger" : "ok");

  document.getElementById("t-prochaine").textContent = prochaine === null ? "--" : prochaine + "h";
  colorer("t-prochaine", "ok");

  // --- conseil ---
  let conseil = "Toutes les tâches sont faites.";
  if (restantes > 0) conseil = "Il reste " + restantes + " tâche(s) à faire aujourd'hui.";
  if (nbRetard > 0) conseil = nbRetard + " tâche(s) en retard : commence par celles en rouge.";
  document.getElementById("conseil-taches").textContent = conseil;
}

function remettreAZero() {
  tachesFaites = {};
  retardsDejaSignales = [];
  localStorage.setItem("tachesFaites", JSON.stringify(tachesFaites));
  afficherTaches();
}

afficherTaches();
setInterval(afficherTaches, 60 * 1000); // on revérifie les retards chaque minute


// -------------------------------------------------------------
// 3. PRÉPARER UNE SORTIE
//    - la batterie doit TENIR toute la durée de la sortie
//    - conseil météo (orage / chaleur demain)
//    - bouton "Tout est prêt" actif seulement si tout est OK
// -------------------------------------------------------------

// charge = % actuel ; autonomie = nombre de jours avec une batterie à 100 %
// La radio et la balise sont simulées ; le téléphone utilise la VRAIE batterie
const appareils = {
  "Radio (simulé)": { charge: auHasard(30, 100), autonomie: 4 },
  "Balise GPS (simulé)": { charge: auHasard(30, 100), autonomie: 7 },
  "Téléphone (réel)": { charge: 100, autonomie: 2 },
};

let appareilsOK = false;

function preparerSortie() {
  const jours = Number(document.getElementById("duree").value);
  const difficulte = Number(document.getElementById("difficulte").value);

  // Règles simples (à adapter) :
  const litresEau = jours * (4 + 2 * difficulte); // plus c'est dur, plus on boit
  const rations = jours * 3;

  // --- Conseil météo ---
  const conseil = document.getElementById("conseil-meteo");
  conseil.textContent = "Coche le matériel au fur et à mesure.";
  if (orageDemain) conseil.textContent = "Orage prévu demain : sortie déconseillée.";
  else if (tempMaxDemain !== null && tempMaxDemain > 45)
    conseil.textContent = "Demain " + tempMaxDemain + " °C : reporte la sortie ou pars très tôt.";

  const ul = document.getElementById("liste-sortie");
  ul.innerHTML = "";

  // --- Matériel à cocher ---
  const materiel = [
    litresEau + " L d'eau",
    rations + " rations de nourriture",
    "Trousse de secours",
    "Crème solaire + chapeau",
    "Câbles de charge adaptés",
  ];
  if (jours >= 2) materiel.push("Panneau solaire portable");
  if (difficulte === 3) materiel.push("Emmener QrX16 (sortie difficile)");

  ul.innerHTML += '<li class="separateur">Matériel à emporter</li>';
  for (const m of materiel) {
    ul.innerHTML += '<li class="jour"><label class="j-label j-case"><input type="checkbox" class="case-sortie" onchange="verifierPret()"> '
      + "<span>" + m + "</span></label></li>";
  }
  ul.innerHTML += '<li class="separateur">Batteries pour ' + jours + ' jour(s)</li>';

  // les petites cases eau et repas
  document.getElementById("s-eau").textContent = litresEau;
  colorer("s-eau", "ok");
  document.getElementById("s-rations").textContent = rations;
  colorer("s-rations", "ok");

  // --- Batteries : est-ce que ça tiendra toute la sortie ? ---
  if (batterieTelephone !== null) appareils["Téléphone (réel)"].charge = batterieTelephone;
  appareilsOK = true;

  for (const nom in appareils) {
    const a = appareils[nom];
    // % nécessaire = jours / autonomie × 100
    const besoin = Math.round(jours / a.autonomie * 100);

    let texte, etat;
    if (besoin > 100) {
      appareilsOK = false;
      etat = "danger";
      texte = "ne tiendra pas : batterie externe";
    } else if (a.charge < besoin) {
      appareilsOK = false;
      etat = "danger";
      texte = a.charge + " %, il faut " + besoin + " % : À CHARGER";
    } else {
      etat = "ok";
      texte = a.charge + " % (besoin " + besoin + " %)";
    }
    ul.innerHTML += '<li class="jour ' + etat + '"><span class="j-label">' + nom + '</span><span class="j-valeur j-petit">' + texte + "</span></li>";
  }

  // la petite case batteries : rond vert si tout tient, triangle rouge sinon
  document.getElementById("s-batteries").innerHTML = appareilsOK ? forme("cercle", "#2ecc40") : forme("triangle", "red");
  document.getElementById("s-batteries-texte").textContent = appareilsOK ? "OK" : "à charger";
  colorer("s-batteries", appareilsOK ? "ok" : "danger");

  document.getElementById("bloc-paquetage").classList.remove("cache");
  document.getElementById("message-depart").textContent = "";
  verifierPret();
  envoyerAuQG("Préparation de sortie : " + jours + " jour(s), difficulté " + difficulte);

  // le paquetage est calculé : le serpent en costume encourage l'explorateur
  if (mascottePeut(CONSEIL)) {
    document.getElementById("popup-sortie").classList.remove("cache");
    document.getElementById("sortie-ok").focus();
  }
}

function fermerSortie() {
  document.getElementById("popup-sortie").classList.add("cache");
  document.getElementById("bloc-paquetage").scrollIntoView({ behavior: "smooth", block: "start" });
}
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("popup-sortie").classList.contains("cache")) fermerSortie();
});

// Le bouton "Tout est prêt" n'est cliquable que si tout est coché ET les batteries OK
function verifierPret() {
  const cases = document.querySelectorAll(".case-sortie");
  let toutCoche = true;
  let nbCoches = 0;
  for (const c of cases) {
    if (c.checked) nbCoches++;
    else toutCoche = false;
    // la ligne devient verte quand elle est cochée
    c.closest("li").className = "jour" + (c.checked ? " ok" : "");
  }
  document.getElementById("s-materiel").textContent = nbCoches + "/" + cases.length;
  colorer("s-materiel", toutCoche ? "ok" : "attention");
  const bouton = document.getElementById("bouton-pret");
  bouton.disabled = !(toutCoche && appareilsOK);

  const message = document.getElementById("message-depart");
  if (!appareilsOK) message.textContent = "Charge d'abord les appareils en rouge.";
  else if (!toutCoche) message.textContent = "Coche tout le matériel.";
  else message.textContent = "";
}

function departValide() {
  const jours = document.getElementById("duree").value;
  document.getElementById("message-depart").textContent = "Départ validé à " + heureMaintenant() + ". Bonne sortie !";
  envoyerAuQG("DÉPART VALIDÉ : sortie de " + jours + " jour(s), paquetage complet");
  recompense(5, "départ validé");
}

// Les jetons du jeu « Vrai ou Bluff ? » (casino.js) récompensent les bons réflexes
function recompense(nombre, raison) {
  if (typeof gagnerJetons === "function") gagnerJetons(nombre, raison);
}


// -------------------------------------------------------------
// 4. TEST DE VIGILANCE (temps de réaction : RÉEL)
//    - historique + moyenne → détecte une BAISSE de vigilance
//    - test automatique toutes les X minutes
//    - pas de réponse au test → alerte "inconscient ?"
// -------------------------------------------------------------
const MINUTES_ENTRE_TESTS = 2;       // 2 min pour la démo (en vrai : toutes les heures)
const SECONDES_POUR_REPONDRE = 10;   // si pas de réponse en 10 s → alerte
document.getElementById("minutes-test").textContent = MINUTES_ENTRE_TESTS;

let debutTest = 0;
let testEnCours = false;   // le rond est vert, on attend le clic
let testEnAttente = false; // le rond est gris, il va devenir vert
let minuteurPasDeReponse = null;
let minuteurTestAuto = null;
const rond = document.getElementById("rond");

// Historique sauvegardé : [{ heure: "08:42", ms: 320 }, ...]
let historique = JSON.parse(localStorage.getItem("historiqueReaction")) || [];

function lancerTest() {
  if (testEnCours || testEnAttente) return; // un test est déjà lancé
  testEnAttente = true;
  rond.style.background = "gray";
  document.getElementById("resultat-test").textContent = "Attends le vert...";

  // le rond devient vert après 2 à 5 secondes (au hasard)
  setTimeout(function () {
    testEnAttente = false;
    rond.style.background = "limegreen";
    debutTest = Date.now();
    testEnCours = true;

    // s'il ne touche pas le rond à temps → alerte
    minuteurPasDeReponse = setTimeout(function () {
      if (!testEnCours) return;
      testEnCours = false;
      rond.style.background = "red";
      document.getElementById("resultat-test").textContent = "Pas de réponse !";
      document.getElementById("v-dernier").textContent = "!";
      colorer("v-dernier", "danger");
      document.getElementById("vigilance-sante").textContent = "!";
      colorer("vigilance-sante", "danger");
      alerte("Pas de réponse au test de vigilance : explorateur inconscient ?");
    }, SECONDES_POUR_REPONDRE * 1000);
  }, auHasard(2000, 5000));
}

rond.onclick = function () {
  if (!testEnCours) return;
  testEnCours = false;
  clearTimeout(minuteurPasDeReponse);
  rond.style.background = "gray";

  const tempsMs = Date.now() - debutTest;
  const moyenneAvant = calculerMoyenne(); // moyenne AVANT ce test

  let verdict;
  if (tempsMs < 400) verdict = "Très bonne vigilance";
  else if (tempsMs < 700) verdict = "Vigilance moyenne";
  else verdict = "Vigilance faible : repose-toi !";

  // Comparaison avec ses propres résultats d'avant (au moins 3 tests)
  if (moyenneAvant !== null && historique.length >= 3 && tempsMs > moyenneAvant * 1.5) {
    verdict += " — BAISSE par rapport à ta moyenne (" + moyenneAvant + " ms)";
    alerte("Baisse de vigilance : " + tempsMs + " ms au lieu de " + moyenneAvant + " ms en moyenne");
  } else if (tempsMs >= 700) {
    alerte("Vigilance faible de l'explorateur !");
  }

  document.getElementById("resultat-test").textContent = tempsMs + " ms — " + verdict;
  envoyerAuQG("Test de vigilance : " + tempsMs + " ms (" + verdict + ")");

  // on enregistre dans l'historique
  historique.push({ heure: heureMaintenant(), ms: tempsMs });
  localStorage.setItem("historiqueReaction", JSON.stringify(historique));
  afficherHistorique();
  majVigilanceSante();

  // le test est fini : le serpent joueur de poker donne le résultat
  afficherPopupVigilance(tempsMs, verdict);
  recompense(3, "test de vigilance");
};

function afficherPopupVigilance(tempsMs, verdict) {
  const ms = document.getElementById("vigil-ms");
  ms.textContent = tempsMs + " ms";
  ms.className = "vigil-ms " + etatReaction(tempsMs); // vert, orange ou rouge
  document.getElementById("vigil-verdict").textContent = verdict;
  const moyenne = calculerMoyenne();
  document.getElementById("vigil-moyenne").textContent =
    historique.length > 1 ? "Ta moyenne : " + moyenne + " ms sur " + historique.length + " tests" : "Premier test enregistré";
  if (!mascottePeut(IMPORTANT)) return; // le résultat reste affiché dans l'onglet
  document.getElementById("popup-vigilance").classList.remove("cache");
  document.getElementById("vigil-ok").focus();
}
function fermerPopupVigilance() {
  document.getElementById("popup-vigilance").classList.add("cache");
}
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("popup-vigilance").classList.contains("cache")) fermerPopupVigilance();
});

// Moyenne des temps de réaction (null s'il n'y a pas encore de test)
function calculerMoyenne() {
  if (historique.length === 0) return null;
  let total = 0;
  for (const h of historique) total += h.ms;
  return Math.round(total / historique.length);
}

// État d'un temps de réaction : vert < 400 ms, orange < 700 ms, rouge au-delà
function etatReaction(ms) {
  if (ms >= 700) return "danger";
  if (ms >= 400) return "attention";
  return "ok";
}

function afficherHistorique() {
  const moyenne = calculerMoyenne();

  // --- les petites cases ---
  document.getElementById("v-nombre").textContent = historique.length;
  colorer("v-nombre", "ok");
  if (historique.length === 0) {
    document.getElementById("v-dernier").textContent = "--";
    document.getElementById("v-moyenne").textContent = "--";
  } else {
    const dernier = historique[historique.length - 1].ms;
    document.getElementById("v-dernier").textContent = dernier;
    colorer("v-dernier", etatReaction(dernier));
    document.getElementById("v-moyenne").textContent = moyenne;
    colorer("v-moyenne", etatReaction(moyenne));
  }

  // --- la liste : les 10 derniers tests, le plus récent en haut, avec une barre ---
  const ul = document.getElementById("historique");
  if (historique.length === 0) {
    ul.innerHTML = '<li class="separateur">Pas encore de test.</li>';
    return;
  }
  const couleurs = { ok: "#2ecc40", attention: "orange", danger: "red" };
  let html = "";
  for (const h of historique.slice(-10).reverse()) {
    const etat = etatReaction(h.ms);
    const largeur = Math.min(100, h.ms / 1000 * 100);
    html += '<li class="jour ' + etat + '"><span class="j-nom">' + h.heure + "</span>"
      + '<span class="j-barre"><span class="j-rempli" style="left:0;width:' + largeur + "%;background:" + couleurs[etat] + '"></span></span>'
      + '<span class="j-valeur">' + h.ms + " ms</span></li>";
  }
  ul.innerHTML = html;
}

function effacerHistorique() {
  historique = [];
  localStorage.setItem("historiqueReaction", JSON.stringify(historique));
  afficherHistorique();
}

// Case "Test automatique"
function changerTestAuto() {
  const coche = document.getElementById("test-auto").checked;
  majCaseAuto(coche);
  if (coche) {
    minuteurTestAuto = setInterval(function () {
      afficherOnglet("vigilance");
      bip();
      document.getElementById("resultat-test").textContent = "Test automatique !";
      lancerTest();
    }, MINUTES_ENTRE_TESTS * 60 * 1000);
    envoyerAuQG("Tests de vigilance automatiques activés");
  } else {
    clearInterval(minuteurTestAuto);
    envoyerAuQG("Tests de vigilance automatiques désactivés");
  }
}

// La petite case "Auto" : rond vert = activé, anneau gris = arrêté
function majCaseAuto(actif) {
  document.getElementById("v-auto").innerHTML = actif ? forme("cercle", "#2ecc40") : forme("anneau", "#aaa");
  document.getElementById("v-auto-texte").textContent = actif ? "activé" : "arrêté";
  colorer("v-auto", "ok");
}

// Le rond marche aussi au clavier : Entrée ou Espace
rond.addEventListener("keydown", function (e) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    rond.onclick();
  }
});

afficherHistorique();
majCaseAuto(false);


// -------------------------------------------------------------
// 5. QG : boutons de démo + message de démarrage
// -------------------------------------------------------------
function simulerOrage() {
  afficherOnglet("cockpit");
  afficherCiel(95); // 95 = code "orage" d'Open-Meteo
}

function simulerChaleur() {
  afficherOnglet("cockpit");
  afficherTemperature(52);
}

function simulerTempeteSable() {
  afficherOnglet("cockpit");
  afficherDangers(11, 9, 75, 45, 8); // UV 11, nuit 9 °C, rafales 75 km/h, vent 45 km/h, air sec
}

function simulerSerpent() {
  document.getElementById("ch2019").innerHTML = forme("triangle", "red"); // triangle rouge = danger
  document.getElementById("ch2019-texte").textContent = "SERPENT !";
  colorer("ch2019", "danger");
  detectionsCH.push(heureMaintenant());
  alerte("CH2019 a détecté un serpent près du camp !");
  majConseilMateriel();
}

envoyerAuQG("Cockpit démarré, explorateur connecté.");
mettreAJourSimulation();


// -------------------------------------------------------------
// 6. ESPACE SANTÉ ("Suis-je en forme ?")
//    Les 4 cases : pouls (simulé), eau, vigilance, activité
// -------------------------------------------------------------

const OBJECTIF_EAU = 6; // litres par jour dans le désert (à adapter)

// Les historiques (pour la fenêtre "Historique santé")
let historiquePouls = [];     // une mesure toutes les 30 s
let historiqueEau = [];       // à chaque fois qu'il boit
let historiqueActivite = [];  // à chaque changement (bouge / immobile)
let dernierEtatActivite = "";

// Combien il aurait dû boire à cette heure-ci (journée de 7h à 21h)
function eauAttendue() {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  const part = Math.min(1, Math.max(0, (h - 7) / 14));
  return Math.round(OBJECTIF_EAU * part * 2) / 2; // arrondi à 0,5 L
}

function majEau() {
  document.getElementById("eau").textContent = eauBue;
  const manque = eauAttendue() - eauBue;
  if (manque >= 2) colorer("eau", "danger");
  else if (manque >= 1) colorer("eau", "attention");
  else colorer("eau", "ok");
  majConseilSante();
  verifierSoif(manque); // la mascotte rappelle de boire si besoin (partie 13)
}

// Case vigilance = dernier temps de réaction du test
function majVigilanceSante() {
  const span = document.getElementById("vigilance-sante");
  if (historique.length === 0) {
    span.textContent = "--";
    return;
  }
  const dernier = historique[historique.length - 1].ms;
  span.textContent = dernier;
  if (dernier >= 700) colorer("vigilance-sante", "danger");
  else if (dernier >= 400) colorer("vigilance-sante", "attention");
  else colorer("vigilance-sante", "ok");
  majConseilSante();
}

// Appelée par le capteur de mouvement : on note seulement les changements
function noterActivite(secondes) {
  let etat = "bouge";
  if (secondes >= SECONDES_AVANT_ALERTE) etat = "immobile trop longtemps";
  else if (secondes >= 5) etat = "immobile";
  if (etat !== dernierEtatActivite) {
    dernierEtatActivite = etat;
    historiqueActivite.push({ heure: heureMaintenant(), etat: etat });
  }
}

// Une phrase de conseil sous le titre
function majConseilSante() {
  let conseil = "Tout va bien, continue comme ça.";
  const manque = eauAttendue() - eauBue;
  if (manque >= 1) conseil = "Pense à boire : il te manque environ " + manque + " L.";
  if (pouls > 110) conseil = "Pouls élevé : fais une pause à l'ombre.";
  if (historique.length > 0 && historique[historique.length - 1].ms >= 700)
    conseil = "Vigilance faible : repose-toi avant toute sortie.";
  document.getElementById("conseil-sante").textContent = conseil;
}

// Toutes les 30 s : on enregistre le pouls et on remet le conseil à jour
function mesureSante() {
  historiquePouls.push({ heure: heureMaintenant(), valeur: pouls });
  if (historiquePouls.length > 20) historiquePouls.shift(); // on garde les 20 dernières
  majEau();
}
setInterval(mesureSante, 30 * 1000);
mesureSante();
majVigilanceSante();


// ---------- Fenêtre "Historique santé" ----------
let santeChoisie = "pouls";
let boutonSante = null;

function ouvrirFenetreSante(type) {
  boutonSante = document.activeElement;
  document.getElementById("fenetre-sante").classList.remove("cache");
  document.body.style.overflow = "hidden";
  choisirSante(type);
  document.getElementById("sante-fermer").focus();
}

function fermerFenetreSante() {
  document.getElementById("fenetre-sante").classList.add("cache");
  document.body.style.overflow = "";
  if (boutonSante) boutonSante.focus();
}

function choisirSante(type) {
  santeChoisie = type;
  for (const b of document.querySelectorAll("#fenetre-sante .fenetre-onglets button")) {
    const actif = b.dataset.type === type;
    b.classList.toggle("actif", actif);
    b.setAttribute("aria-pressed", actif);
  }
  afficherFenetreSante();
}

function afficherFenetreSante() {
  document.getElementById("sante-actuel").textContent =
    "Pouls " + pouls + " bpm | eau bue " + eauBue + " L | " + document.getElementById("conseil-sante").textContent;

  // Pour chaque onglet : le titre, les lignes { heure, valeur, texte, etat }, et le maximum de la barre
  let titre = "";
  let lignes = [];
  let maxBarre = 1;

  if (santeChoisie === "pouls") {
    titre = "Pouls (bpm) — une mesure toutes les 30 s";
    maxBarre = 160;
    for (const m of historiquePouls) {
      let etat = "ok";
      if (m.valeur > 130) etat = "danger";
      else if (m.valeur > 110) etat = "attention";
      lignes.push({ heure: m.heure, valeur: m.valeur, texte: m.valeur + " bpm", etat: etat });
    }
  } else if (santeChoisie === "eau") {
    titre = "Eau bue (L) — objectif " + OBJECTIF_EAU + " L par jour";
    maxBarre = OBJECTIF_EAU;
    for (const m of historiqueEau) {
      lignes.push({ heure: m.heure, valeur: m.valeur, texte: m.valeur + " L", etat: "ok" });
    }
  } else if (santeChoisie === "vigilance") {
    titre = "Temps de réaction (ms) — plus c'est court, mieux c'est";
    maxBarre = 1000;
    for (const m of historique) {
      let etat = "ok";
      if (m.ms >= 700) etat = "danger";
      else if (m.ms >= 400) etat = "attention";
      lignes.push({ heure: m.heure, valeur: m.ms, texte: m.ms + " ms", etat: etat });
    }
  } else {
    titre = "Activité — changements détectés par le téléphone";
    for (const m of historiqueActivite) {
      let etat = "ok";
      if (m.etat === "immobile trop longtemps") etat = "danger";
      else if (m.etat === "immobile") etat = "attention";
      lignes.push({ heure: m.heure, valeur: null, texte: m.etat, etat: etat });
    }
  }

  document.getElementById("sante-donnee").textContent = titre;
  const ul = document.getElementById("sante-liste");

  if (lignes.length === 0) {
    ul.innerHTML = '<li class="separateur">Pas encore de mesure.</li>';
    return;
  }

  const couleurs = { ok: "green", attention: "orange", danger: "red" };
  let html = "";
  // la plus récente en haut
  for (const l of lignes.slice().reverse()) {
    let barre = '<span class="j-barre-vide"></span>';
    if (l.valeur !== null) {
      const largeur = Math.min(100, l.valeur / maxBarre * 100);
      barre = '<span class="j-barre"><span class="j-rempli" style="left:0;width:' + largeur
            + "%;background:" + couleurs[l.etat] + '"></span></span>';
    }
    html += '<li class="jour ' + l.etat + '">'
      + '<span class="j-nom">' + l.heure + "</span>"
      + barre
      + '<span class="j-valeur">' + l.texte + "</span>"
      + "</li>";
  }
  ul.innerHTML = html;
}


// -------------------------------------------------------------
// 7. MATÉRIEL ("Mon matériel est-il prêt ?")
//    Les 4 cases : batterie du téléphone, réseau, robot QrX16, robot CH2019
// -------------------------------------------------------------

// ---------- Réseau (réel) : le navigateur sait si on est connecté ----------
function majReseau() {
  if (navigator.onLine) {
    document.getElementById("reseau").innerHTML = forme("cercle", "#2ecc40"); // rond plein vert = connecté
    document.getElementById("reseau-texte").textContent = "en ligne";
    colorer("reseau", "ok");
    document.getElementById("q-liaison").innerHTML = forme("cercle", "#2ecc40");
    document.getElementById("q-liaison-texte").textContent = "en ligne";
    colorer("q-liaison", "ok");
  } else {
    document.getElementById("reseau").innerHTML = forme("anneau", "#aaa");    // anneau vide gris = pas de réseau
    document.getElementById("reseau-texte").textContent = "hors ligne";
    colorer("reseau", "attention");
    document.getElementById("q-liaison").innerHTML = forme("anneau", "#aaa");
    document.getElementById("q-liaison-texte").textContent = "coupée";
    colorer("q-liaison", "attention");
  }
  majConseilMateriel();
}
window.addEventListener("online", function () {
  majReseau();
  envoyerFileQG();
  envoyerFileServeur();          // alertes en attente pour le serveur du QG (partie 11)
  if (sos.actif) envoyerSOS();   // un SOS en cours repart tout de suite
  envoyerNotesEnAttente();       // notes écrites hors ligne (partie 12)
});
window.addEventListener("offline", function () { majReseau(); alerte("Plus de réseau : météo et QG indisponibles"); });


// Une phrase de conseil sous le titre
function majConseilMateriel() {
  let conseil = "Tout est prêt.";
  if (!navigator.onLine) conseil = "Hors ligne : pas de météo à jour ni de contact avec le QG.";
  if (batterieQrx < 20) conseil = "QrX16 presque vide : envoie-le se recharger.";
  if (batterieTelephone !== null && batterieTelephone < 20 && !telephoneEnCharge)
    conseil = "Batterie du téléphone faible : branche-le.";
  if (document.getElementById("ch2019-texte").textContent === "SERPENT !")
    conseil = "Serpent près du camp : reste vigilant.";
  document.getElementById("conseil-materiel").textContent = conseil;
}

// Commandes envoyées au robot QrX16 (simulé)
function commanderQrx(mode) {
  modeQrx = mode;
  if (mode === "recharge" && qrxBatterieReelle === null) batterieQrx = 100; // démo : recharge instantanée
  envoyerCommandeBluetooth(mode); // si QrX16 est connecté en Bluetooth, la commande lui est envoyée
  envoyerAuQG("Commande QrX16 : " + TEXTES_QRX[mode] + (qrxCommande ? " (envoyée en Bluetooth)" : ""));
  mettreAJourSimulation();
  majConseilMateriel();
  afficherFenetreMateriel();
}

majReseau();


// ---------- Fenêtre "Détails et commandes" ----------
let materielChoisi = "telephone";
let boutonMateriel = null;

function ouvrirFenetreMateriel(type) {
  boutonMateriel = document.activeElement;
  document.getElementById("fenetre-materiel").classList.remove("cache");
  document.body.style.overflow = "hidden";
  choisirMateriel(type);
  document.getElementById("materiel-fermer").focus();
}

function fermerFenetreMateriel() {
  document.getElementById("fenetre-materiel").classList.add("cache");
  document.body.style.overflow = "";
  if (boutonMateriel) boutonMateriel.focus();
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("fenetre-materiel").classList.contains("cache")) {
    fermerFenetreMateriel();
  }
});

function choisirMateriel(type) {
  materielChoisi = type;
  for (const b of document.querySelectorAll("#fenetre-materiel .fenetre-onglets button")) {
    const actif = b.dataset.type === type;
    b.classList.toggle("actif", actif);
    b.setAttribute("aria-pressed", actif);
  }
  afficherFenetreMateriel();
}

// Une ligne "nom ........ valeur" avec la couleur de l'état
function ligneMateriel(nom, valeur, etat) {
  return '<li class="jour ' + etat + '"><span class="j-label">' + nom + '</span><span class="j-valeur">' + valeur + "</span></li>";
}

function afficherFenetreMateriel() {
  document.getElementById("materiel-actuel").textContent = document.getElementById("conseil-materiel").textContent;
  let titre = "";
  let html = "";
  let actions = "";

  if (materielChoisi === "telephone") {
    titre = "Téléphone (données réelles)";
    let etatBat = "ok";
    if (batterieTelephone === null) etatBat = "attention";
    else if (batterieTelephone < 20) etatBat = "danger";
    else if (batterieTelephone < 50) etatBat = "attention";
    html += ligneMateriel("Batterie", batterieTelephone === null ? "inconnue" : batterieTelephone + " %", etatBat);
    html += ligneMateriel("En charge", telephoneEnCharge ? "oui" : "non", "ok");
    html += ligneMateriel("Réseau", navigator.onLine ? "en ligne" : "hors ligne", navigator.onLine ? "ok" : "attention");
    html += ligneMateriel("Type de connexion", typeConnexion(), "ok");
    html += ligneMateriel("GPS", maPosition ? "position trouvée" : "pas de position", maPosition ? "ok" : "attention");
    html += ligneMateriel("Capteur de mouvement", capteurActif ? "activé" : "pas activé", capteurActif ? "ok" : "attention");
    if (!capteurActif) actions = '<button class="meteo-bouton" onclick="activerMouvement(); afficherFenetreMateriel()">Activer le capteur de mouvement</button>';

  } else if (materielChoisi === "qrx") {
    titre = qrxAppareil ? "QrX16, la mule robot (connecté en Bluetooth)" : "QrX16, la mule robot (simulé)";
    let etatBat = "ok";
    if (batterieQrx < 20) etatBat = "danger";
    else if (batterieQrx < 50) etatBat = "attention";
    html += ligneMateriel("Batterie", batterieQrx + " %" + (qrxBatterieReelle !== null ? " (réelle)" : " (simulée)"), etatBat);
    html += ligneMateriel("Ce qu'il fait", TEXTES_QRX[modeQrx], "ok");
    html += ligneMateriel("Connexion", qrxAppareil ? "Bluetooth : " + (qrxAppareil.name || "appareil sans nom") : "aucune (simulation)", qrxAppareil ? "ok" : "attention");
    // commandes du sujet : le robot peut ramener l'explorateur au camp ou à une hélisurface
    actions = '<button class="meteo-bouton" onclick="commanderQrx(&quot;suivre&quot;)">Me suivre</button>'
      + '<button class="meteo-bouton" onclick="commanderQrx(&quot;camp&quot;)">Retour au camp</button>'
      + '<button class="meteo-bouton" onclick="commanderQrx(&quot;heli&quot;)">Aller à l’hélisurface</button>'
      + '<button class="meteo-bouton" onclick="commanderQrx(&quot;recharge&quot;)">Recharger (panneau solaire)</button>';

  } else if (materielChoisi === "ch2019") {
    titre = station.etat === "connectee" ? "CH2019, via la station du camp" : "CH2019, le robot qui surveille le camp (simulé)";
    html += ligneMateriel("État", "ronde autour du camp", "ok");
    html += ligneMateriel("Connexion", station.etat === "connectee" ? "station du camp (Wi-Fi)" : (station.etat === "demo" ? "station du camp (démo)" : "aucune (simulation)"), station.etat === "deconnectee" ? "attention" : "ok");
    html += ligneMateriel("Serpents vus", detectionsCH.length, detectionsCH.length > 0 ? "attention" : "ok");
    if (detectionsCH.length === 0) {
      html += '<li class="separateur">Aucune détection pour l\'instant.</li>';
    } else {
      html += '<li class="separateur">Dernières détections :</li>';
      for (const h of detectionsCH.slice(-5).reverse()) {
        html += ligneMateriel("Serpent détecté", h, "danger");
      }
    }

  } else {
    afficherConnexions(); // partie 10
    return;
  }

  document.getElementById("materiel-donnee").textContent = titre;
  document.getElementById("materiel-liste").innerHTML = html;
  document.getElementById("materiel-actions").innerHTML = actions;
}



// -------------------------------------------------------------
// 8. OUTILS : boussole, flèches vers le camp et l'hélisurface,
//    coucher du soleil, SOS, lampe. Tout marche SANS internet.
// -------------------------------------------------------------

let capActuel = null;        // direction où regarde le téléphone (0 = nord, 90 = est...)
let boussoleActive = false;

// Direction (en degrés) pour aller du point a au point b. 0 = nord, 90 = est.
function directionVers(a, b) {
  const rad = Math.PI / 180;
  const y = Math.sin((b.lon - a.lon) * rad) * Math.cos(b.lat * rad);
  const x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad)
          - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lon - a.lon) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

// 0° → "nord", 45° → "nord-est"...
function pointCardinal(degres) {
  const noms = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ouest", "ouest", "nord-ouest"];
  return noms[Math.round(degres / 45) % 8];
}
function pointCardinalCourt(degres) {
  const noms = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  return noms[Math.round(degres / 45) % 8];
}

// Où est la cible par rapport à l'endroit où je regarde ?
function positionRelative(direction, cap) {
  const ecart = (direction - cap + 360) % 360;
  if (ecart < 22.5 || ecart >= 337.5) return "devant toi";
  if (ecart < 67.5) return "devant, à droite";
  if (ecart < 112.5) return "à ta droite";
  if (ecart < 157.5) return "derrière, à droite";
  if (ecart < 202.5) return "derrière toi";
  if (ecart < 247.5) return "derrière, à gauche";
  if (ecart < 292.5) return "à ta gauche";
  return "devant, à gauche";
}

// ---------- Boussole (capteur du téléphone) ----------
function activerBoussole() {
  // Sur iPhone, il faut demander la permission
  if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
    DeviceOrientationEvent.requestPermission().then(function (reponse) {
      if (reponse === "granted") ecouterBoussole();
      else document.getElementById("texte-direction").textContent = "Boussole refusée : autorise les capteurs de mouvement dans les réglages du navigateur.";
    });
  } else {
    ecouterBoussole();
  }
}

function ecouterBoussole() {
  // Android donne une direction "absolue" (par rapport au nord) avec cet événement
  if ("ondeviceorientationabsolute" in window) {
    window.addEventListener("deviceorientationabsolute", quandLaBoussoleTourne);
  } else {
    window.addEventListener("deviceorientation", quandLaBoussoleTourne);
  }
  document.getElementById("bouton-boussole").classList.add("cache");
  envoyerAuQG("Boussole activée");

  // si rien n'arrive au bout de 3 s : pas de boussole (c'est le cas sur un PC)
  setTimeout(function () {
    if (!boussoleActive) {
      document.getElementById("o-cap-texte").textContent = "pas de capteur";
      document.getElementById("bouton-boussole").classList.remove("cache");
      majOutils();
    }
  }, 3000);
}

function quandLaBoussoleTourne(e) {
  let cap = null;
  if (e.webkitCompassHeading !== undefined && e.webkitCompassHeading !== null) {
    cap = e.webkitCompassHeading;        // iPhone : déjà par rapport au nord
  } else if (e.alpha !== null) {
    cap = (360 - e.alpha) % 360;          // Android : alpha tourne dans l'autre sens
  }
  if (cap === null) return;
  capActuel = cap;
  boussoleActive = true;
  majOutils();
}

// ---------- Coucher du soleil (calcul astronomique, sans internet) ----------
// Renvoie l'heure UTC (ex : 17.6 = 17h36) du lever (lever = true) ou du coucher du soleil
function heureSoleilUTC(date, lat, lon, lever) {
  const rad = Math.PI / 180;
  const debutAnnee = Date.UTC(date.getFullYear(), 0, 0);
  const jour = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - debutAnnee) / 86400000);
  const lngHeure = lon / 15;
  const t = jour + ((lever ? 6 : 18) - lngHeure) / 24;
  const M = 0.9856 * t - 3.289;                       // position moyenne du soleil
  let L = M + 1.916 * Math.sin(M * rad) + 0.020 * Math.sin(2 * M * rad) + 282.634;
  L = (L + 360) % 360;                                // longitude vraie du soleil
  let RA = Math.atan(0.91764 * Math.tan(L * rad)) / rad;
  RA = (RA + 360) % 360;
  RA = (RA + (Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90)) / 15;
  const sinDec = 0.39782 * Math.sin(L * rad);         // déclinaison du soleil
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosH = (Math.cos(90.833 * rad) - sinDec * Math.sin(lat * rad)) / (cosDec * Math.cos(lat * rad));
  if (cosH > 1 || cosH < -1) return null;             // le soleil ne se lève / couche pas ce jour-là
  let H = Math.acos(cosH) / rad;
  if (lever) H = 360 - H;
  const T = H / 15 + RA - 0.06571 * t - 6.622;
  return ((T - lngHeure) % 24 + 24) % 24;
}

// Transforme une heure UTC (17.6) du jour en vraie date
function dateDepuisUTC(heureUTC) {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + heureUTC * 3600000);
}

function majSoleil() {
  const lieu = maPosition || NAMIB;
  const coucherUTC = heureSoleilUTC(new Date(), lieu.lat, lieu.lon, false);
  if (coucherUTC === null) return "";
  const coucher = dateDepuisUTC(coucherUTC);
  const texteHeure = coucher.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  document.getElementById("o-soleil").textContent = texteHeure;

  const minutesRestantes = Math.round((coucher - new Date()) / 60000);
  let conseil;
  if (minutesRestantes <= 0) {
    document.getElementById("o-soleil-texte").textContent = "nuit";
    colorer("o-soleil", "attention");
    conseil = "Il fait nuit : évite de marcher, reste au camp.";
  } else {
    const h = Math.floor(minutesRestantes / 60);
    const m = minutesRestantes % 60;
    document.getElementById("o-soleil-texte").textContent = "reste " + h + "h" + String(m).padStart(2, "0");
    if (minutesRestantes < 60) {
      colorer("o-soleil", "attention");
      conseil = "Le soleil se couche dans moins d'une heure : prévois le retour.";
    } else {
      colorer("o-soleil", "ok");
      conseil = "Il reste " + h + " h " + m + " min de jour.";
    }
  }
  return conseil;
}

// ---------- Mise à jour de tout l'onglet ----------
function majOutils() {
  const cap = capActuel === null ? 0 : capActuel; // sans boussole : le nord est en haut
  const texte = document.getElementById("texte-direction");

  // le cadran tourne dans le sens inverse du téléphone, pour que N montre le vrai nord
  const cadran = document.getElementById("cadran");
  cadran.style.transform = "rotate(" + (-cap) + "deg)";
  cadran.style.setProperty("--cap", cap + "deg"); // pour garder les lettres N, E, S, O à l'endroit

  // case "Cap"
  if (capActuel !== null) {
    document.getElementById("o-cap").textContent = Math.round(capActuel) + "°";
    document.getElementById("o-cap-texte").textContent = pointCardinalCourt(capActuel);
    colorer("o-cap", "ok");
  } else {
    colorer("o-cap", "attention");
  }

  if (maPosition === null) {
    // sans GPS on ne peut pas savoir où est le camp
    for (const id of ["o-camp", "o-heli"]) {
      document.getElementById(id).textContent = "--";
      colorer(id, "attention");
    }
    document.getElementById("aiguille-camp").style.display = "none";
    document.getElementById("aiguille-heli").style.display = "none";
    texte.textContent = "Pas de GPS : impossible de calculer la direction du camp.";
  } else {
    // --- camp ---
    const dirCamp = directionVers(maPosition, NAMIB);
    const dCamp = distanceKm(maPosition, NAMIB);
    const aiguilleCamp = document.getElementById("aiguille-camp");
    aiguilleCamp.style.display = "block";
    aiguilleCamp.style.transform = "rotate(" + dirCamp + "deg)";
    document.getElementById("o-camp").textContent = km(dCamp);
    document.getElementById("o-camp-texte").textContent = "km " + pointCardinalCourt(dirCamp);
    if (dCamp > 30) colorer("o-camp", "danger");
    else if (dCamp > 10) colorer("o-camp", "attention");
    else colorer("o-camp", "ok");

    // --- hélisurface la plus proche ---
    const h = heliLaPlusProche(maPosition);
    const dirHeli = directionVers(maPosition, h.heli);
    const aiguilleHeli = document.getElementById("aiguille-heli");
    aiguilleHeli.style.display = "block";
    aiguilleHeli.style.transform = "rotate(" + dirHeli + "deg)";
    document.getElementById("o-heli").textContent = km(h.distance);
    document.getElementById("o-heli-texte").textContent = "km " + pointCardinalCourt(dirHeli);
    if (h.distance > 50) colorer("o-heli", "danger");
    else if (h.distance > 20) colorer("o-heli", "attention");
    else colorer("o-heli", "ok");

    // --- la phrase écrite ---
    if (dCamp < 0.1) {
      texte.textContent = "Tu es au camp.";
    } else if (capActuel !== null) {
      texte.textContent = "Le camp est " + positionRelative(dirCamp, capActuel) + ", à " + km(dCamp) + " km.";
    } else {
      texte.textContent = "Le camp est au " + pointCardinal(dirCamp) + ", à " + km(dCamp) + " km.";
    }
  }

  // conseil : la boussole d'abord, puis le soleil
  let conseil = majSoleil();
  if (capActuel === null) conseil = "Active la boussole (sur téléphone) pour que la flèche suive ton regard. " + conseil;
  document.getElementById("conseil-outils").textContent = conseil;
}

setInterval(majOutils, 5000); // GPS et soleil : toutes les 5 s (la boussole, elle, met à jour en direct)
majOutils();


// ---------- Écran plein : lampe et SOS ----------
let sosEnCours = false;
let verrouEcran = null; // pour empêcher l'écran de s'éteindre tout seul

function ouvrirEcranPlein(texte, couleur) {
  const ecran = document.getElementById("ecran-plein");
  ecran.style.background = couleur;
  document.getElementById("ecran-plein-texte").textContent = texte;
  ecran.classList.remove("cache");
  ecran.focus();
  // garder l'écran allumé (si le navigateur le permet)
  if (navigator.wakeLock) {
    navigator.wakeLock.request("screen").then(v => verrouEcran = v).catch(() => {});
  }
}

function eteindreEcran() {
  sosEnCours = false;
  document.getElementById("ecran-plein").classList.add("cache");
  if (verrouEcran) { verrouEcran.release(); verrouEcran = null; }
}

// La touche Échap éteint aussi
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("ecran-plein").classList.contains("cache")) eteindreEcran();
});

function allumerLampe() {
  ouvrirEcranPlein("Lampe allumée — toucher pour éteindre", "white");
}

// Un bip de la durée demandée (en ms)
function bipCourt(duree) {
  if (audio === null) return;
  const oscillateur = audio.createOscillator();
  const volume = audio.createGain();
  oscillateur.frequency.value = 880;
  volume.gain.value = 0.3;
  oscillateur.connect(volume);
  volume.connect(audio.destination);
  oscillateur.start();
  oscillateur.stop(audio.currentTime + duree / 1000);
}

// SOS en morse : ... --- ...  (point = 1 unité, trait = 3 unités)
function lancerSOS() {
  const UNITE = 200; // ms
  // [durée allumé, durée éteint] pour chaque signal
  const signaux = [];
  for (const lettre of ["...", "---", "..."]) {
    for (let i = 0; i < lettre.length; i++) {
      const allume = lettre[i] === "." ? UNITE : 3 * UNITE;
      const eteint = i === lettre.length - 1 ? 3 * UNITE : UNITE; // pause plus longue entre les lettres
      signaux.push([allume, eteint]);
    }
  }
  signaux[signaux.length - 1][1] = 7 * UNITE; // grande pause avant de recommencer

  // on prévient le QG : le SOS part par tous les canaux disponibles (partie 11)
  declencherSOS();

  sosEnCours = true;
  ouvrirEcranPlein("SOS en cours — toucher pour arrêter", "black");
  const ecran = document.getElementById("ecran-plein");
  let i = 0;

  function signalSuivant() {
    if (!sosEnCours) return;
    const [allume, eteint] = signaux[i % signaux.length];
    ecran.style.background = "white";                 // flash
    if (navigator.vibrate) navigator.vibrate(allume);
    bipCourt(allume);
    setTimeout(function () {
      ecran.style.background = "black";
      setTimeout(signalSuivant, eteint);
    }, allume);
    i++;
  }
  signalSuivant();
}


// -------------------------------------------------------------
// 9. FICHES DES CASES DU COCKPIT
//    On touche une case → une fenêtre explique ce que c'est, l'état actuel,
//    quoi faire, les risques, et montre l'historique.
// -------------------------------------------------------------

// Le texte de chaque fiche. conseils = ce qu'on affiche selon l'état de la case.
const INFOS_CASES = {
  ciel: {
    titre: "Ciel", source: "Réel — météo Open-Meteo",
    definition: "Le temps qu'il fait en ce moment.",
    maintenant: {
      ok: "Pas de pluie ni d'orage en ce moment.",
      attention: "Le temps change : le ciel est à surveiller.",
      danger: "Un orage est en cours ou tout proche. Dans le désert, il peut remplir les lits de rivière à sec en quelques minutes.",
    },
    conseils: { ok: "Rien à faire de particulier. Pense quand même à te protéger du soleil.", attention: "Surveille le ciel et reste près d'un abri.", danger: "Mets-toi à l'abri, éloigne-toi des lits de rivière et des points hauts, ne sors pas du camp." },
    risques: ["Crues soudaines dans les lits de rivière à sec.", "Foudre sur un terrain plat et découvert."],
  },
  temp: {
    titre: "Température", source: "Réel — météo Open-Meteo",
    definition: "La température de l'air en ce moment.",
    maintenant: {
      ok: "La température est supportable : le corps arrive à se refroidir normalement.",
      attention: "Il fait très chaud (plus de 35 °C) : le corps commence à avoir du mal à se refroidir.",
      danger: "Chaleur extrême (plus de 45 °C) : le corps n'arrive presque plus à se refroidir, le coup de chaleur peut arriver vite.",
    },
    conseils: { ok: "Continue à boire régulièrement.", attention: "Limite les efforts, reste à l'ombre aux heures chaudes et bois souvent.", danger: "Reste à l'ombre, ne fais aucun effort, bois et rafraîchis-toi. Reporte toute sortie." },
    risques: ["Coup de chaleur.", "Besoin en eau beaucoup plus grand.", "Le téléphone et les batteries peuvent surchauffer."],
  },
  humidite: {
    titre: "Humidité", source: "Réel — météo Open-Meteo",
    definition: "La quantité d'eau dans l'air.",
    maintenant: {
      ok: "L'air n'est pas trop sec : la perte d'eau du corps reste normale.",
      attention: "L'air est très sec (moins de 10 %) : tu perds beaucoup d'eau en respirant et par la peau, sans le sentir.",
      danger: "L'air est extrêmement sec : la déshydratation peut arriver très vite.",
    },
    conseils: { ok: "Rien de particulier.", attention: "Bois plus que d'habitude, même sans soif, et protège tes lèvres et tes yeux.", danger: "Surveille de près ta consommation d'eau." },
    risques: ["Déshydratation sans s'en rendre compte.", "Lèvres, yeux et nez qui se dessèchent.", "Air sec + vent = sable qui se soulève."],
  },
  vent: {
    titre: "Vent", source: "Réel — météo Open-Meteo",
    definition: "La vitesse moyenne du vent en ce moment.",
    maintenant: {
      ok: "Le vent est faible : il ne soulève pas le sable et ne gêne pas.",
      attention: "Le vent est fort (plus de 40 km/h) : il peut soulever du sable et gêner la marche.",
      danger: "Le vent est violent (plus de 60 km/h) : sable dans l'air, matériel en danger, marche très difficile.",
    },
    conseils: { ok: "Rien de particulier.", attention: "Fixe bien le matériel et protège tes yeux.", danger: "Reste au camp, protège le matériel, ne pars pas en sortie." },
    risques: ["Visibilité réduite par le sable.", "Déshydratation plus rapide.", "Panneaux solaires, éolienne et tente abîmés."],
  },
  uv: {
    titre: "Indice UV", source: "Réel — météo Open-Meteo",
    definition: "La force des rayons du soleil aujourd'hui (le maximum de la journée).",
    maintenant: {
      ok: "Les UV sont faibles aujourd'hui : le soleil brûle peu.",
      attention: "Les UV sont forts aujourd'hui : une peau non protégée peut brûler en moins d'une heure.",
      danger: "Les UV sont très forts aujourd'hui (8 ou plus) : une peau non protégée brûle en quelques minutes, et les yeux souffrent de la réverbération sur le sable.",
    },
    conseils: { ok: "Une protection légère suffit.", attention: "Chapeau, lunettes de soleil et crème.", danger: "Couvre ta peau, chapeau, lunettes, crème toutes les 2 heures, et évite le soleil de midi." },
    risques: ["Coups de soleil et brûlures.", "Lésions des yeux.", "Les brûlures aggravent la déshydratation."],
  },
  nuit: {
    titre: "Froid de la nuit", source: "Réel — prévisions Open-Meteo",
    definition: "La température la plus basse prévue dans les 18 prochaines heures.",
    maintenant: {
      ok: "La nuit qui vient sera douce : pas de risque de froid.",
      attention: "La nuit qui vient sera fraîche (moins de 12 °C) : l'écart avec la chaleur du jour fatigue le corps.",
      danger: "La nuit qui vient sera froide (moins de 5 °C) : risque de refroidissement en dormant.",
    },
    conseils: { ok: "Pas de précaution particulière.", attention: "Prévois des vêtements chauds et un bon sac de couchage.", danger: "Couvre-toi bien, ne dors pas à même le sol, garde les batteries au chaud." },
    risques: ["Hypothermie pendant le sommeil.", "Batteries qui se vident plus vite au froid."],
  },
  rafales: {
    titre: "Rafales", source: "Réel — météo Open-Meteo",
    definition: "Les coups de vent les plus forts en ce moment.",
    maintenant: {
      ok: "Les rafales sont faibles : pas de coups de vent dangereux.",
      attention: "Les rafales sont fortes (plus de 40 km/h) : des coups de vent brusques peuvent déplacer le matériel léger.",
      danger: "Les rafales sont violentes (plus de 60 km/h) : elles peuvent arracher la tente et soulever beaucoup de sable.",
    },
    conseils: { ok: "Rien de particulier.", attention: "Attache le matériel léger et évite les crêtes de dunes.", danger: "Reste au camp et mets le matériel à l'abri." },
    risques: ["Tente ou matériel emportés.", "Sable soulevé d'un coup.", "Perte d'équilibre sur une crête de dune."],
  },
  sable: {
    titre: "Risque de tempête de sable", source: "Estimation à partir du vent, des rafales et de l'humidité",
    definition: "Une estimation : aucune source ne donne directement les tempêtes de sable.",
    maintenant: {
      ok: "Le risque est faible : le vent n'est pas assez fort pour soulever beaucoup de sable.",
      attention: "Le risque est moyen : le vent peut soulever du sable par moments et réduire la visibilité.",
      danger: "Le risque est fort : vent puissant et air sec, une tempête de sable peut se former et cacher tous les repères.",
    },
    conseils: { ok: "Rien de particulier.", attention: "Prépare un foulard et des lunettes, garde la boussole à portée de main.", danger: "Reste au camp, protège tes yeux, ta bouche et le matériel. Si tu es dehors, abrite-toi et ne bouge plus." },
    risques: ["Se perdre faute de visibilité.", "Yeux et respiration irrités.", "Électronique et panneaux solaires abîmés."],
  },
  pouls: {
    titre: "Pouls", source: "Simulé — viendrait d'une montre connectée",
    definition: "Le nombre de battements du cœur par minute.",
    maintenant: {
      ok: "Ton pouls est normal.",
      attention: "Ton pouls est élevé (plus de 110) : c'est souvent un signe d'effort, de chaleur ou de manque d'eau.",
      danger: "Ton pouls est très élevé (plus de 130) : ton corps est en difficulté, cela peut annoncer un coup de chaleur ou un malaise.",
    },
    conseils: { ok: "Continue comme ça, avec des pauses régulières.", attention: "Arrête l'effort, mets-toi à l'ombre et bois.", danger: "Arrête tout, repose-toi à l'ombre, bois, et préviens le QG si ça ne baisse pas." },
    risques: ["Coup de chaleur.", "Déshydratation.", "Malaise."],
  },
  eau: {
    titre: "Eau bue", source: "Réel — ce que l'explorateur note avec le bouton",
    definition: "L'eau bue aujourd'hui, comparée à ce qu'il aurait fallu boire à cette heure-ci.",
    maintenant: {
      ok: "Tu as bu assez pour cette heure de la journée.",
      attention: "Tu as environ 1 L de retard sur ce que tu aurais dû boire.",
      danger: "Tu as 2 L de retard ou plus : ton corps commence à manquer d'eau.",
    },
    conseils: { ok: "Continue à boire régulièrement.", attention: "Bois maintenant, par petites gorgées.", danger: "Bois tout de suite et évite tout effort." },
    risques: ["Baisse de vigilance et d'énergie.", "Coup de chaleur plus probable.", "La soif arrive trop tard."],
  },
  "vigilance-sante": {
    titre: "Vigilance", source: "Réel — temps de réaction mesuré par le test",
    definition: "Le temps de réaction de ton dernier test de réflexes.",
    maintenant: {
      ok: "Tes réflexes sont bons (moins de 400 ms) : tu es bien éveillé.",
      attention: "Tes réflexes sont un peu lents (entre 400 et 700 ms) : la fatigue ou la chaleur commence à agir.",
      danger: "Tes réflexes sont lents (plus de 700 ms) ou tu n'as pas répondu : ta vigilance est faible.",
    },
    conseils: { ok: "Tout va bien.", attention: "Fais une pause et bois.", danger: "Repose-toi, ne pars pas en sortie, refais un test plus tard." },
    risques: ["Chute ou mauvaise décision.", "Malaise qui passe inaperçu."],
  },
  activite: {
    titre: "Activité", source: "Réel — accéléromètre du téléphone",
    definition: "Le téléphone détecte s'il bouge.",
    maintenant: {
      ok: "Le téléphone bouge : tu es actif.",
      attention: "Le téléphone ne bouge plus depuis un moment.",
      danger: "Le téléphone ne bouge plus depuis trop longtemps : c'est peut-être un malaise, le QG a été prévenu.",
    },
    conseils: { ok: "Rien à faire.", attention: "Si tout va bien, bouge simplement le téléphone.", danger: "Si tout va bien, bouge le téléphone pour annuler l'inquiétude." },
    risques: ["Malaise sans témoin.", "Chute avec perte de connaissance."],
  },
  "bat-tel": {
    titre: "Batterie du téléphone", source: "Réel — batterie du téléphone",
    definition: "La charge du téléphone qui sert de cockpit.",
    maintenant: {
      ok: "La batterie est suffisante.",
      attention: "La batterie est à moins de 50 % : elle risque de ne pas tenir toute une sortie.",
      danger: "La batterie est presque vide (moins de 20 %) : tu risques de perdre le GPS, la boussole et le contact avec le QG.",
    },
    conseils: { ok: "Rien à faire.", attention: "Recharge au camp avec le panneau solaire.", danger: "Branche le téléphone tout de suite et ne pars pas sans batterie externe." },
    risques: ["Plus de GPS ni de boussole.", "Plus d'alertes ni de QG."],
  },
  reseau: {
    titre: "Réseau", source: "Réel — connexion du téléphone",
    definition: "Indique si le téléphone peut communiquer avec le QG.",
    maintenant: {
      ok: "Tu es connecté : les messages partent tout de suite au QG.",
      attention: "Tu es hors ligne : les messages attendent dans une file et partiront au retour du réseau.",
      danger: "Tu es hors ligne.",
    },
    conseils: { ok: "Rien à faire.", attention: "Évite les sorties risquées tant que le réseau n'est pas revenu.", danger: "Évite les sorties risquées." },
    risques: ["Le QG n'est pas prévenu à temps.", "Météo qui n'est plus mise à jour."],
  },
  "bat-qrx": {
    titre: "Robot QrX16", source: "Simulé — robot imaginé par le sujet",
    definition: "La mule robot qui porte le matériel et peut te ramener au camp.",
    maintenant: {
      ok: "QrX16 est chargé et prêt.",
      attention: "La batterie de QrX16 est à moins de 50 % : elle risque de ne pas tenir une longue sortie.",
      danger: "La batterie de QrX16 est presque vide : il ne pourrait pas te ramener en cas d'urgence.",
    },
    conseils: { ok: "Rien à faire.", attention: "Prévois une recharge avant une longue sortie.", danger: "Envoie-le se recharger (bouton Détails et commandes)." },
    risques: ["Pas de retour automatique en cas d'urgence.", "Robot bloqué loin du camp."],
  },
  ch2019: {
    titre: "Robot CH2019", source: "Simulé — robot imaginé par le sujet",
    definition: "Le robot qui surveille les alentours du camp.",
    maintenant: {
      ok: "Rien à signaler autour du camp.",
      attention: "CH2019 surveille quelque chose : reste attentif.",
      danger: "CH2019 vient de détecter un serpent près du camp.",
    },
    conseils: { ok: "Rien à faire.", attention: "Regarde où tu marches.", danger: "Ne t'approche pas, regarde où tu mets les pieds et les mains, secoue chaussures et sac avant de les utiliser." },
    risques: ["Morsure venimeuse loin des secours.", "Serpent caché sous le sable, les pierres ou le matériel."],
  },
  "gps-precision": {
    titre: "Précision du GPS", source: "Réel — GPS du téléphone",
    definition: "La marge d'erreur de ta position.",
    maintenant: {
      ok: "Ta position est précise : tu peux te fier au GPS.",
      attention: "Ta position est moyennement précise (plus de 30 m d'erreur).",
      danger: "Ta position est imprécise (plus de 100 m d'erreur) : la direction du camp peut être fausse.",
    },
    conseils: { ok: "Rien à faire.", attention: "Va dans un endroit dégagé.", danger: "Ne te fie pas seulement au GPS : utilise aussi la boussole et tes repères." },
    risques: ["Mauvaise direction vers le camp.", "Secours qui cherchent au mauvais endroit."],
  },
  "dist-camp": {
    titre: "Distance au camp", source: "Réel — calculée avec le GPS",
    definition: "La distance à vol d'oiseau jusqu'au camp (le vrai trajet est plus long).",
    maintenant: {
      ok: "Tu es près du camp (moins de 10 km).",
      attention: "Tu es assez loin du camp (plus de 10 km) : le retour demandera du temps, de l'eau et de l'énergie.",
      danger: "Tu es loin du camp (plus de 30 km) : en cas de problème, l'aide mettra longtemps à arriver.",
    },
    conseils: { ok: "Rien à faire.", attention: "Garde assez d'eau pour le retour et surveille l'heure du coucher du soleil.", danger: "Vérifie ton eau et ta batterie, et repère l'hélisurface la plus proche." },
    risques: ["Manquer d'eau sur le retour.", "Être surpris par la nuit.", "Secours plus longs."],
  },
  helisurface: {
    titre: "Hélisurface la plus proche", source: "Réel — calculée avec le GPS",
    definition: "La zone où un hélicoptère peut se poser pour t'évacuer.",
    maintenant: {
      ok: "Une hélisurface est proche (moins de 20 km) : une évacuation serait rapide.",
      attention: "L'hélisurface la plus proche est à plus de 20 km : une évacuation prendrait du temps.",
      danger: "L'hélisurface la plus proche est à plus de 50 km : une évacuation serait longue.",
    },
    conseils: { ok: "Rien à faire.", attention: "Garde de la marge d'eau et de batterie.", danger: "Évite toute prise de risque." },
    risques: ["Évacuation longue.", "Hélicoptère bloqué par une tempête de sable."],
  },
  vitesse: {
    titre: "Vitesse", source: "Réel — GPS du téléphone",
    definition: "Ta vitesse de déplacement (0 sur un ordinateur).",
    maintenant: {
      ok: "Ton rythme est normal.",
      attention: "Ton rythme est inhabituel.",
      danger: "Ton rythme est inquiétant.",
    },
    conseils: { ok: "Fais des pauses régulières à l'ombre.", attention: "Ralentis et fais une pause.", danger: "Arrête-toi et repose-toi." },
    risques: ["Fatigue et transpiration plus fortes."],
  },
};

// Les cases météo ont un vrai historique horaire (Open-Meteo) : quelle colonne lire
const COLONNES_METEO = {
  ciel: "weather_code", temp: "temperature_2m", humidite: "relative_humidity_2m",
  vent: "wind_speed_10m", rafales: "wind_gusts_10m", uv: "uv_index",
};

// Même calcul que dans la case "Sable"
function risqueSable(vent, rafales, humidite) {
  const r = rafales === null || rafales === undefined ? vent : rafales;
  if (r >= 50 || (vent >= 35 && humidite < 30)) return "fort";
  if (r >= 35 || vent >= 25) return "moyen";
  return "faible";
}

// État (couleur) d'une valeur météo, avec les mêmes seuils que les cases
function etatMeteo(id, v) {
  if (v === null || v === undefined) return "";
  if (id === "temp") return v > 45 ? "danger" : (v > 35 ? "attention" : "ok");
  if (id === "humidite") return v < 10 ? "attention" : "ok";
  if (id === "vent") return v > 60 ? "danger" : (v > 40 ? "attention" : "ok");
  if (id === "rafales") return v >= 60 ? "danger" : (v >= 40 ? "attention" : "ok");
  if (id === "uv") return v >= 8 ? "danger" : (v >= 3 ? "attention" : "ok");
  if (id === "nuit") return v < 5 ? "danger" : (v < 12 ? "attention" : "ok");
  if (id === "ciel") return estUnOrage(v) ? "danger" : "ok";
  if (id === "sable") return v === "fort" ? "danger" : (v === "moyen" ? "attention" : "ok");
  return "";
}

// ---------- Relevé automatique des autres cases (toutes les minutes) ----------
const releves = {}; // { "bat-tel": [{ heure, texte, etat }, ...], ... }

// Le texte affiché dans une case (valeur + unité), ex : "100 % en charge"
function texteCase(id) {
  const span = document.getElementById(id);
  const unite = span.parentElement.querySelector(".mini-unite");
  if (id === "eau") return span.textContent.trim() + " L bus";              // pas d'unité dans cette case (il y a le bouton)
  if (id === "activite" && !capteurActif) return "capteur pas activé";
  return (span.textContent.trim() + " " + (unite ? unite.textContent.trim() : "")).trim();
}
function etatCase(id) {
  const c = document.getElementById(id).parentElement.classList;
  if (c.contains("danger")) return "danger";
  if (c.contains("attention")) return "attention";
  if (c.contains("ok")) return "ok";
  return "";
}

function releverCases() {
  for (const id in INFOS_CASES) {
    if (!releves[id]) releves[id] = [];
    releves[id].push({ heure: heureMaintenant(), texte: texteCase(id), etat: etatCase(id) });
    if (releves[id].length > 30) releves[id].shift(); // on garde les 30 derniers
  }
}
setTimeout(releverCases, 4000);      // un premier relevé juste après le démarrage
setInterval(releverCases, 60 * 1000); // puis toutes les minutes


// ---------- Historique d'une case : une liste de lignes { quand, texte, etat } ----------
function historiqueCase(id) {
  const lignes = [];
  let note = "";

  // 1. Météo : vraies données horaires, passées et prévues
  if ((COLONNES_METEO[id] || id === "sable" || id === "nuit") && derniereMeteo !== null) {
    const h = derniereMeteo.hourly;
    const i = h.time.indexOf(derniereMeteo.current.time.slice(0, 13) + ":00");
    if (i !== -1) {
      if (id === "nuit") {
        // la température minimale de chaque jour (3 jours passés + prévisions)
        note = "Température la plus basse de chaque jour (archives et prévisions).";
        const jours = derniereMeteo.daily.time;
        const aujourdhuiTexte = derniereMeteo.current.time.slice(0, 10);
        for (const jour of jours) {
          let min = Infinity;
          for (let k = 0; k < h.time.length; k++) {
            if (h.time[k].startsWith(jour) && h.temperature_2m[k] !== null) min = Math.min(min, h.temperature_2m[k]);
          }
          if (min === Infinity) continue;
          const decalage = Math.round((new Date(jour) - new Date(aujourdhuiTexte)) / 86400000);
          lignes.push({ quand: nomDuJour(jour, decalage), texte: Math.round(min) + " °C", etat: etatMeteo("nuit", min), passe: decalage < 0 });
        }
        return { lignes: lignes, note: note };
      }
      note = "Archives (heures passées) et prévisions (heures à venir), données Open-Meteo.";
      const decalages = [-24, -12, -6, -3, 0, 3, 6, 12, 24];
      for (const d of decalages) {
        const k = i + d;
        if (k < 0 || k >= h.time.length) continue;
        let valeur, texte;
        if (id === "sable") {
          valeur = risqueSable(h.wind_speed_10m[k], h.wind_gusts_10m ? h.wind_gusts_10m[k] : null, h.relative_humidity_2m[k]);
          texte = "risque " + valeur;
        } else {
          valeur = h[COLONNES_METEO[id]] ? h[COLONNES_METEO[id]][k] : null;
          if (valeur === null || valeur === undefined) continue;
          const unites = { temp: " °C", humidite: " %", vent: " km/h", rafales: " km/h", uv: "" };
          texte = id === "ciel" ? texteMeteo(valeur) : Math.round(valeur) + unites[id];
        }
        const quand = d === 0 ? "Maintenant" : (d < 0 ? "Il y a " + (-d) + " h" : "Dans " + d + " h");
        lignes.push({ quand: quand, texte: texte, etat: etatMeteo(id, valeur), passe: d < 0 });
      }
      return { lignes: lignes, note: note };
    }
  }

  // 2. Cases qui ont déjà leur propre historique
  if (id === "pouls") {
    note = "Une mesure toutes les 30 secondes (la plus récente en haut).";
    for (const m of historiquePouls.slice().reverse()) {
      lignes.push({ quand: m.heure, texte: m.valeur + " bpm", etat: m.valeur > 130 ? "danger" : (m.valeur > 110 ? "attention" : "ok") });
    }
    return { lignes: lignes, note: note };
  }
  if (id === "eau") {
    note = "Chaque fois que tu as noté de l'eau bue (le plus récent en haut).";
    for (const m of historiqueEau.slice().reverse()) lignes.push({ quand: m.heure, texte: m.valeur + " L au total", etat: "ok" });
    return { lignes: lignes, note: note };
  }
  if (id === "vigilance-sante") {
    note = "Les derniers tests de réflexes (le plus récent en haut).";
    for (const m of historique.slice(-10).reverse()) lignes.push({ quand: m.heure, texte: m.ms + " ms", etat: etatReaction(m.ms) });
    return { lignes: lignes, note: note };
  }
  if (id === "activite") {
    note = "Les changements détectés par le capteur de mouvement.";
    for (const m of historiqueActivite.slice().reverse()) {
      lignes.push({ quand: m.heure, texte: m.etat, etat: m.etat === "bouge" ? "ok" : (m.etat === "immobile" ? "attention" : "danger") });
    }
    return { lignes: lignes, note: note };
  }
  if (id === "ch2019") {
    note = "Les serpents détectés autour du camp.";
    for (const h of detectionsCH.slice().reverse()) lignes.push({ quand: h, texte: "serpent détecté", etat: "danger" });
    return { lignes: lignes, note: note };
  }

  // 3. Les autres : le relevé fait toutes les minutes depuis l'ouverture de l'appli
  note = "Relevé toutes les minutes depuis l'ouverture de l'appli (le plus récent en haut).";
  for (const r of (releves[id] || []).slice().reverse()) lignes.push({ quand: r.heure, texte: r.texte, etat: r.etat });
  return { lignes: lignes, note: note };
}


// ---------- Ouvrir / fermer la fiche ----------
let caseOuverte = null;
let boutonCase = null;

function ouvrirCase(id) {
  const info = INFOS_CASES[id];
  if (!info) return;
  caseOuverte = id;
  boutonCase = document.activeElement;

  const etat = etatCase(id);
  const textesEtat = { ok: "Situation normale", attention: "À surveiller", danger: "Danger", "": "Pas encore de mesure" };

  document.getElementById("case-titre").textContent = info.titre;
  document.getElementById("case-actuel").textContent = texteCase(id) || "--";
  let source = info.source;
  if (id === "bat-qrx" && qrxAppareil) source = "Réel — connecté en Bluetooth (" + (qrxAppareil.name || "sans nom") + ")";
  if (id === "ch2019" && station.etat === "connectee") source = "Réel — station du camp (Wi-Fi)";
  document.getElementById("case-source").textContent = "Source : " + source;

  const ligneEtat = document.getElementById("case-etat");
  ligneEtat.className = "jour " + etat;
  ligneEtat.innerHTML = '<span class="pastille ' + etat + '"></span><span class="j-label">' + textesEtat[etat] + "</span>";

  document.getElementById("case-definition").textContent = info.definition;

  // seulement la description de la situation ACTUELLE (pas tous les cas possibles)
  document.getElementById("case-maintenant").textContent =
    etat === "" ? "Pas encore de mesure pour cette case." : info.maintenant[etat];
  document.getElementById("case-conseil").textContent =
    etat === "" ? "Attends la première mesure." : info.conseils[etat];

  // les risques ne s'affichent que s'il y a quelque chose à surveiller
  const blocRisques = document.getElementById("bloc-risques");
  const ulRisques = document.getElementById("case-risques");
  ulRisques.innerHTML = "";
  if (etat === "attention" || etat === "danger") {
    blocRisques.classList.remove("cache");
    for (const r of info.risques) {
      const li = document.createElement("li");
      li.textContent = r;
      ulRisques.appendChild(li);
    }
  } else {
    blocRisques.classList.add("cache");
  }

  // historique
  const hist = historiqueCase(id);
  document.getElementById("case-historique-note").textContent = hist.note;
  const ulHist = document.getElementById("case-historique");
  if (hist.lignes.length === 0) {
    ulHist.innerHTML = '<li class="separateur">Pas encore d\'historique.</li>';
  } else {
    let html = "";
    for (const l of hist.lignes) {
      html += '<li class="jour ' + l.etat + (l.passe ? " passe" : "") + '"><span class="j-quand">' + l.quand
            + '</span><span class="j-valeur">' + l.texte + "</span></li>";
    }
    ulHist.innerHTML = html;
  }

  document.getElementById("fenetre-case").classList.remove("cache");
  document.getElementById("fenetre-case").scrollTop = 0;
  document.body.style.overflow = "hidden";
  document.getElementById("case-fermer").focus();
}

function fermerCase() {
  document.getElementById("fenetre-case").classList.add("cache");
  document.body.style.overflow = "";
  caseOuverte = null;
  if (boutonCase) boutonCase.focus();
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("fenetre-case").classList.contains("cache")) fermerCase();
});

// ---------- On rend chaque case du cockpit "cliquable" ----------
for (const id in INFOS_CASES) {
  const caseEl = document.getElementById(id).parentElement;
  caseEl.classList.add("cliquable");
  caseEl.setAttribute("role", "button");
  caseEl.setAttribute("tabindex", "0");
  caseEl.setAttribute("aria-label", "Fiche : " + INFOS_CASES[id].titre);

  caseEl.addEventListener("click", function (e) {
    if (e.target.closest("button")) return; // les petits boutons (+0,5 L, Activer) gardent leur rôle
    ouvrirCase(id);
  });
  caseEl.addEventListener("keydown", function (e) {
    if (e.target !== caseEl) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      ouvrirCase(id);
    }
  });
}


// -------------------------------------------------------------
// 10. CONNEXIONS : robot QrX16 en Bluetooth, station du camp en Wi-Fi
// -------------------------------------------------------------

// ---------- Bluetooth (Web Bluetooth : Chrome / Edge sur Android et PC, PAS sur iPhone) ----------
// Services Bluetooth "standards" qu'on sait lire :
//  - "battery_service" : la batterie (service officiel du Bluetooth, présent sur beaucoup d'appareils)
//  - le service "UART" de Nordic : très utilisé par les cartes de robot (ESP32, micro:bit...)
//    pour envoyer du texte. On l'utilise pour envoyer les commandes ("CAMP", "SUIVRE"...).
const SERVICE_UART = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const UART_ECRITURE = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
let messageConnexion = ""; // dernier message affiché dans l'onglet Connexions

function connecterQrxBluetooth() {
  if (!navigator.bluetooth) {
    messageConnexion = "Ce navigateur ne permet pas le Bluetooth. Utilise Chrome ou Edge (Android ou ordinateur). Ça ne marche pas sur iPhone.";
    afficherConnexions();
    return;
  }
  messageConnexion = "Choisis le robot dans la liste qui s'ouvre…";
  afficherConnexions();

  // le navigateur ouvre sa propre fenêtre pour choisir l'appareil (obligatoire, pour la sécurité)
  navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: ["battery_service", SERVICE_UART],
  })
    .then(function (appareil) {
      qrxAppareil = appareil;
      appareil.addEventListener("gattserverdisconnected", quandQrxSeDeconnecte);
      return appareil.gatt.connect();
    })
    .then(function (serveur) {
      messageConnexion = "QrX16 connecté en Bluetooth (" + (qrxAppareil.name || "appareil sans nom") + ").";
      envoyerAuQG("QrX16 connecté en Bluetooth : " + (qrxAppareil.name || "appareil sans nom"));
      lireBatterieBluetooth(serveur);
      preparerCommandesBluetooth(serveur);
      afficherConnexions();
    })
    .catch(function (erreur) {
      if (erreur.name === "NotFoundError") messageConnexion = "Connexion annulée : aucun appareil choisi.";
      else messageConnexion = "Connexion impossible : " + erreur.message;
      qrxAppareil = null;
      afficherConnexions();
    });
}

// La batterie, si l'appareil a le service batterie standard
function lireBatterieBluetooth(serveur) {
  serveur.getPrimaryService("battery_service")
    .then(service => service.getCharacteristic("battery_level"))
    .then(function (caracteristique) {
      // on lit une première fois...
      caracteristique.readValue().then(v => { qrxBatterieReelle = v.getUint8(0); mettreAJourSimulation(); afficherConnexions(); });
      // ...puis on demande à être prévenu à chaque changement
      caracteristique.startNotifications().then(function () {
        caracteristique.addEventListener("characteristicvaluechanged", function (e) {
          qrxBatterieReelle = e.target.value.getUint8(0);
        });
      }).catch(() => {});
    })
    .catch(function () {
      // pas de service batterie : la batterie reste simulée
      qrxBatterieReelle = null;
    });
}

// Les commandes, si l'appareil a le service UART
function preparerCommandesBluetooth(serveur) {
  serveur.getPrimaryService(SERVICE_UART)
    .then(service => service.getCharacteristic(UART_ECRITURE))
    .then(function (caracteristique) { qrxCommande = caracteristique; afficherConnexions(); })
    .catch(function () { qrxCommande = null; });
}

// Envoie une commande texte au robot : "SUIVRE", "CAMP", "HELI" ou "RECHARGE"
function envoyerCommandeBluetooth(mode) {
  if (!qrxCommande) return;
  const texte = mode.toUpperCase() + "\n";
  qrxCommande.writeValue(new TextEncoder().encode(texte)).catch(function () {
    alerte("La commande n'a pas pu être envoyée à QrX16 en Bluetooth.");
  });
}

function deconnecterQrx() {
  if (qrxAppareil && qrxAppareil.gatt.connected) qrxAppareil.gatt.disconnect();
  else quandQrxSeDeconnecte();
}

function quandQrxSeDeconnecte() {
  const etaitConnecte = qrxAppareil !== null;
  qrxAppareil = null;
  qrxBatterieReelle = null;
  qrxCommande = null;
  messageConnexion = "QrX16 est déconnecté.";
  if (etaitConnecte) envoyerAuQG("QrX16 déconnecté du Bluetooth");
  mettreAJourSimulation();
  afficherConnexions();
}


// ---------- Wi-Fi du camp ----------
// Un site web ne peut PAS choisir un réseau Wi-Fi : on rejoint le Wi-Fi du camp
// dans les réglages du téléphone. Ensuite, l'appli parle à la "station du camp"
// (un petit ordinateur sur ce Wi-Fi) à son adresse, par exemple http://192.168.4.1
// La station doit répondre à l'adresse /etat avec un texte JSON comme :
//   { "ch2019": { "serpent": false }, "qrx16": { "batterie": 80 } }

// Le type de connexion du téléphone (Chrome sur Android le donne, les autres non)
function typeConnexion() {
  const c = navigator.connection;
  if (!navigator.onLine) return "aucune";
  if (!c || !c.type) return "inconnu (le navigateur ne le dit pas)";
  const noms = { wifi: "Wi-Fi", cellular: "données mobiles", ethernet: "câble", bluetooth: "Bluetooth", none: "aucune" };
  return noms[c.type] || c.type;
}

let minuteurStation = null;

function connecterStation() {
  const champ = document.getElementById("adresse-station");
  if (champ) station.adresse = champ.value.trim().replace(/\/$/, ""); // enlève le "/" final
  // une page en https n'a pas le droit d'appeler une adresse en http (sécurité du navigateur)
  if (location.protocol === "https:" && station.adresse.startsWith("http:")) {
    messageConnexion = "Impossible : l'appli est en https et la station en http, le navigateur bloque. Ouvre l'appli depuis la station du camp, ou donne à la station une adresse en https.";
    afficherConnexions();
    return;
  }
  messageConnexion = "Recherche de la station à " + station.adresse + "…";
  afficherConnexions();
  interrogerStation(true);
}

// Demande l'état à la station (abandonne après 4 secondes)
function interrogerStation(premiereFois) {
  const controle = new AbortController();
  const minuteur = setTimeout(() => controle.abort(), 4000);
  fetch(station.adresse + "/etat", { signal: controle.signal })
    .then(reponse => reponse.json())
    .then(function (donnees) {
      clearTimeout(minuteur);
      station.donnees = donnees;
      station.heure = heureMaintenant();
      if (station.etat !== "connectee") envoyerAuQG("Station du camp connectée (Wi-Fi)");
      station.etat = "connectee";
      messageConnexion = "Station du camp connectée.";
      // la station connaît la batterie de QrX16 ? on l'utilise (si le Bluetooth ne la donne pas déjà)
      if (donnees.qrx16 && typeof donnees.qrx16.batterie === "number" && !qrxAppareil) qrxBatterieReelle = donnees.qrx16.batterie;
      // on redemande toutes les 10 secondes
      clearTimeout(minuteurStation);
      minuteurStation = setTimeout(() => interrogerStation(false), 10000);
      afficherConnexions();
    })
    .catch(function () {
      clearTimeout(minuteur);
      if (premiereFois) {
        messageConnexion = "Station introuvable à " + station.adresse + ". Vérifie que le téléphone est bien sur le Wi-Fi du camp.";
      } else if (station.etat === "connectee") {
        alerte("Connexion perdue avec la station du camp.");
        messageConnexion = "Connexion perdue avec la station du camp.";
      }
      station.etat = "deconnectee";
      station.donnees = null;
      if (!qrxAppareil) qrxBatterieReelle = null;
      afficherConnexions();
    });
}

// Pour la démo sans vraie station : on fait comme si elle répondait
function stationDemo() {
  clearTimeout(minuteurStation);
  station.etat = "demo";
  station.heure = heureMaintenant();
  messageConnexion = "Mode démo : la station du camp est simulée.";
  envoyerAuQG("Station du camp connectée (démo)");
  afficherConnexions();
}

function deconnecterStation() {
  clearTimeout(minuteurStation);
  if (station.etat !== "deconnectee") envoyerAuQG("Station du camp déconnectée");
  station.etat = "deconnectee";
  station.donnees = null;
  if (!qrxAppareil) qrxBatterieReelle = null;
  messageConnexion = "Station du camp déconnectée.";
  afficherConnexions();
}


// ---------- L'onglet "Connexions" de la fenêtre Détails et commandes ----------
function afficherConnexions() {
  // si la fenêtre n'est pas sur l'onglet Connexions, on ne redessine pas
  if (materielChoisi !== "connexions") return;
  document.getElementById("materiel-donnee").textContent = "Connexions";

  const bluetoothPossible = !!navigator.bluetooth;
  let html = "";
  html += '<li class="separateur">Robot QrX16 en Bluetooth</li>';
  html += ligneMateriel("Bluetooth du navigateur", bluetoothPossible ? "disponible" : "pas disponible", bluetoothPossible ? "ok" : "attention");
  html += ligneMateriel("QrX16", qrxAppareil ? "connecté : " + (qrxAppareil.name || "sans nom") : "pas connecté", qrxAppareil ? "ok" : "attention");
  if (qrxAppareil) {
    html += ligneMateriel("Batterie lue", qrxBatterieReelle !== null ? qrxBatterieReelle + " %" : "pas de service batterie", qrxBatterieReelle !== null ? "ok" : "attention");
    html += ligneMateriel("Commandes", qrxCommande ? "envoyées en Bluetooth" : "pas de service de commande", qrxCommande ? "ok" : "attention");
  }

  html += '<li class="separateur">Station du camp en Wi-Fi</li>';
  html += ligneMateriel("Connexion du téléphone", typeConnexion(), "ok");
  const textesStation = { connectee: "connectée (" + station.heure + ")", demo: "démo", deconnectee: "pas connectée" };
  html += ligneMateriel("Station du camp", textesStation[station.etat], station.etat === "deconnectee" ? "attention" : "ok");

  document.getElementById("materiel-liste").innerHTML = html;

  // boutons et champ d'adresse
  let actions = "";
  if (messageConnexion) actions += '<p class="petit centre message-connexion" aria-live="polite">' + messageConnexion + "</p>";
  actions += qrxAppareil
    ? '<button class="meteo-bouton" onclick="deconnecterQrx()">Déconnecter QrX16</button>'
    : '<button class="meteo-bouton" onclick="connecterQrxBluetooth()">Connecter QrX16 en Bluetooth</button>';
  actions += '<p class="petit centre">Pour le Wi-Fi : rejoins d’abord le Wi-Fi du camp dans les réglages du téléphone (un site web ne peut pas le faire à ta place).</p>';
  if (station.etat === "deconnectee") {
    actions += '<label class="champ-station">Adresse de la station <input id="adresse-station" type="text" value="' + station.adresse + '"></label>'
      + '<button class="meteo-bouton" onclick="connecterStation()">Se connecter à la station</button>'
      + '<button class="meteo-bouton" onclick="stationDemo()">Station en mode démo</button>';
  } else {
    actions += '<button class="meteo-bouton" onclick="deconnecterStation()">Déconnecter la station</button>';
  }
  document.getElementById("materiel-actions").innerHTML = actions;
}


// -------------------------------------------------------------
// 11. SOS RELIÉ AU QG
//    Quand on appuie sur SOS, le message part par TOUS les canaux disponibles :
//     1. le journal du QG dans l'appli (toujours) ;
//     2. la station du camp, si elle est connectée en Wi-Fi (elle relaie par satellite) ;
//     3. le serveur du QG (adresse réglée dans l'onglet QG), par internet ;
//     4. un SMS au téléphone du QG (bouton : le téléphone ouvre le SMS déjà écrit).
//    Sans réseau, le SOS attend et repart dès que le réseau revient.
//    Tant que le SOS est actif, la position est renvoyée toutes les 2 minutes.
// -------------------------------------------------------------
const MINUTES_ENTRE_SOS = 2;

// Le texte du SOS : heure, position, précision, batterie, lien vers la carte
function messageSOS() {
  let texte = "SOS EXPLORATEUR - " + heureMaintenant() + " - ";
  if (maPosition !== null) {
    texte += "position " + maPosition.lat.toFixed(5) + ", " + maPosition.lon.toFixed(5);
    if (dernierGPS) texte += " (a " + Math.round(dernierGPS.accuracy) + " m pres)";
    texte += " - carte : https://www.openstreetmap.org/?mlat=" + maPosition.lat.toFixed(5) + "&mlon=" + maPosition.lon.toFixed(5) + "#map=14/" + maPosition.lat.toFixed(5) + "/" + maPosition.lon.toFixed(5);
  } else {
    texte += "position inconnue (pas de GPS), dernier lieu connu : camp";
  }
  if (batterieTelephone !== null) texte += " - batterie " + batterieTelephone + " %";
  return texte;
}

// Envoie un texte au serveur du QG. priorite : 5 = urgent, 4 = haute, 3 = normale
// (format compatible avec ntfy : le texte dans le corps, titre et priorité dans les en-têtes)
function envoyerAuServeurQG(titre, texte, priorite) {
  return fetch(adresseServeurQG, {
    method: "POST",
    headers: { "Title": titre, "Priority": String(priorite), "Tags": priorite >= 5 ? "sos,warning" : "warning" },
    body: texte,
  }).then(function (reponse) {
    if (!reponse.ok) throw new Error("le serveur a répondu " + reponse.status);
    return reponse;
  });
}

// Une alerte normale : envoyée au serveur si possible, sinon gardée pour plus tard
function transmettreAlerteServeur(texte) {
  if (!adresseServeurQG) return;
  if (!navigator.onLine) { fileServeur.push(texte); return; }
  envoyerAuServeurQG("Alerte explorateur", texte, 4).catch(() => fileServeur.push(texte));
}
function envoyerFileServeur() {
  if (!adresseServeurQG || fileServeur.length === 0) return;
  const aEnvoyer = fileServeur;
  fileServeur = [];
  envoyerAuServeurQG("Alertes explorateur (envoyées en retard)", aEnvoyer.join("\n"), 4).catch(() => { fileServeur = aEnvoyer.concat(fileServeur); });
}

// ---------- Déclencher, envoyer, annuler ----------
function declencherSOS() {
  if (!sos.actif) {
    sos.actif = true;
    sos.debut = heureMaintenant();
    sos.envois = 0;
    clearInterval(sos.minuteur);
    sos.minuteur = setInterval(envoyerSOS, MINUTES_ENTRE_SOS * 60 * 1000);
    document.getElementById("bouton-qg").classList.add("sos-actif");
  }
  envoyerSOS();
}

function envoyerSOS() {
  if (!sos.actif) return;
  sos.envois++;
  const texte = messageSOS();

  // 1. le journal du QG (toujours)
  if (sos.envois === 1) alerte("SOS envoyé au QG");
  envoyerAuQG("ALERTE : " + (sos.envois === 1 ? "" : "SOS toujours actif (envoi n°" + sos.envois + ") - ") + texte);

  // 2. la station du camp (elle relaie par satellite)
  if (station.etat === "connectee") {
    sos.statutStation = "envoi en cours…";
    fetch(station.adresse + "/sos", { method: "POST", headers: { "Content-Type": "text/plain" }, body: texte })
      .then(r => { sos.statutStation = r.ok ? "envoyé à " + heureMaintenant() : "refusé par la station"; })
      .catch(() => { sos.statutStation = "échec, nouvel essai dans " + MINUTES_ENTRE_SOS + " min"; })
      .finally(afficherSOS);
  } else if (station.etat === "demo") {
    sos.statutStation = "envoyé à " + heureMaintenant() + " (démo)";
  } else {
    sos.statutStation = "pas connectée";
  }

  // 3. le serveur du QG (par internet)
  if (!adresseServeurQG) {
    sos.statutServeur = "pas réglé (voir Liaison QG plus bas)";
  } else if (!navigator.onLine) {
    sos.statutServeur = "en attente du réseau";
  } else {
    sos.statutServeur = "envoi en cours…";
    envoyerAuServeurQG("SOS Explorateur", texte, 5)
      .then(() => { sos.statutServeur = "reçu par le serveur à " + heureMaintenant(); })
      .catch(e => { sos.statutServeur = "échec (" + e.message + "), nouvel essai dans " + MINUTES_ENTRE_SOS + " min"; })
      .finally(afficherSOS);
  }

  afficherSOS();
}

function annulerSOS() {
  if (!sos.actif) return;
  sos.actif = false;
  clearInterval(sos.minuteur);
  document.getElementById("bouton-qg").classList.remove("sos-actif");
  const texte = "SOS ANNULE a " + heureMaintenant() + " : l'explorateur va bien.";
  envoyerAuQG(texte);
  if (adresseServeurQG && navigator.onLine) envoyerAuServeurQG("SOS annule", texte, 3).catch(() => {});
  if (station.etat === "connectee") fetch(station.adresse + "/sos", { method: "POST", body: texte }).catch(() => {});
  afficherSOS();
}

// ---------- Affichage dans l'onglet QG ----------
function afficherSOS() {
  const bloc = document.getElementById("bloc-sos");
  if (!sos.actif) { bloc.classList.add("cache"); return; }
  bloc.classList.remove("cache");

  document.getElementById("sos-etat").textContent = "SOS ACTIF depuis " + sos.debut + " — " + sos.envois + " envoi(s)";

  const etatDe = t => t.startsWith("envoyé") || t.startsWith("reçu") ? "ok" : (t.startsWith("pas") || t.startsWith("en attente") || t.startsWith("envoi en") ? "attention" : "danger");
  let html = "";
  html += ligneMateriel("Position", maPosition ? maPosition.lat.toFixed(4) + ", " + maPosition.lon.toFixed(4) : "inconnue", maPosition ? "ok" : "danger");
  html += ligneMateriel("Journal du QG", "envoyé", "ok");
  html += ligneMateriel("Station du camp", sos.statutStation, etatDe(sos.statutStation));
  html += ligneMateriel("Serveur du QG", sos.statutServeur, etatDe(sos.statutServeur));
  document.getElementById("sos-details").innerHTML = html;

  let actions = "";
  if (telephoneQG) {
    // le lien "sms:" ouvre l'appli SMS du téléphone avec le message déjà écrit (il faut juste appuyer sur Envoyer)
    actions += '<a class="meteo-bouton bouton-lien" href="sms:' + encodeURIComponent(telephoneQG) + "?body=" + encodeURIComponent(messageSOS()) + '">Envoyer aussi par SMS</a>';
  }
  actions += '<button class="meteo-bouton" onclick="envoyerSOS()">Renvoyer la position maintenant</button>';
  actions += '<button class="meteo-bouton bouton-annuler-sos" onclick="annulerSOS()">Je vais bien : annuler le SOS</button>';
  document.getElementById("sos-actions").innerHTML = actions;
}

// ---------- Réglages de la liaison (onglet QG) ----------
function enregistrerLiaisonQG() {
  adresseServeurQG = document.getElementById("adresse-qg").value.trim();
  telephoneQG = document.getElementById("telephone-qg").value.trim();
  localStorage.setItem("adresseServeurQG", adresseServeurQG);
  localStorage.setItem("telephoneQG", telephoneQG);
  document.getElementById("liaison-message").textContent =
    adresseServeurQG ? "Enregistré : le SOS et les alertes partiront vers le serveur du QG." : "Enregistré : pas de serveur, le SOS reste dans le journal (et la station du camp si elle est connectée).";
  if (sos.actif) afficherSOS();
}

function testerLiaisonQG() {
  enregistrerLiaisonQG();
  const message = document.getElementById("liaison-message");
  if (!adresseServeurQG) { message.textContent = "Écris d'abord l'adresse du serveur du QG."; return; }
  if (!navigator.onLine) { message.textContent = "Pas de réseau : le test est impossible pour l'instant."; return; }
  message.textContent = "Envoi du test…";
  envoyerAuServeurQG("Test Cockpit Explorateur", "Message de test envoye a " + heureMaintenant() + ". La liaison fonctionne.", 3)
    .then(() => { message.textContent = "Test reçu par le serveur à " + heureMaintenant() + "."; })
    .catch(e => { message.textContent = "Échec du test : " + e.message + ". Vérifie l'adresse."; });
}

// on remet les réglages enregistrés dans les champs
document.getElementById("adresse-qg").value = adresseServeurQG;
document.getElementById("telephone-qg").value = telephoneQG;


// -------------------------------------------------------------
// 12. MESSAGERIE : laisser une note au QG
//    La note part dans le journal du QG, à la station du camp (si connectée)
//    et au serveur du QG (si réglé). Sans réseau, elle attend.
//    Les notes et le brouillon sont gardés dans le téléphone.
// -------------------------------------------------------------
let notesQG = JSON.parse(localStorage.getItem("notesQG") || "[]"); // [{ quand, texte, statut }]

function sauverNotes() {
  localStorage.setItem("notesQG", JSON.stringify(notesQG));
}

// Pendant qu'on écrit : compteur de caractères + brouillon sauvegardé
function majNoteEnCours() {
  const texte = document.getElementById("note-qg").value;
  document.getElementById("compteur-note").textContent = texte.length;
  localStorage.setItem("brouillonNote", texte);
}

// Les boutons de messages rapides remplissent la note
function messageRapide(texte) {
  const zone = document.getElementById("note-qg");
  zone.value = texte;
  zone.focus();
  zone.setSelectionRange(texte.length, texte.length); // curseur à la fin
  majNoteEnCours();
}

function envoyerNote() {
  const zone = document.getElementById("note-qg");
  const texte = zone.value.trim();
  if (texte === "") { zone.focus(); return; }

  const note = { quand: heureMaintenant(), jour: new Date().toLocaleDateString("fr-FR"), texte: texte, statut: "" };
  notesQG.push(note);
  envoyerAuQG("Note de l'explorateur : " + texte); // 1. journal du QG
  transmettreNote(note);                            // 2 et 3. station et serveur

  zone.value = "";
  majNoteEnCours();
  sauverNotes();
  afficherNotes();
}

// Envoie une note à la station et au serveur du QG (ou la met en attente)
function transmettreNote(note) {
  if (!navigator.onLine && station.etat !== "connectee") {
    note.statut = "en attente du réseau";
    return;
  }
  const envois = [];
  if (station.etat === "connectee") {
    envois.push(fetch(station.adresse + "/note", { method: "POST", headers: { "Content-Type": "text/plain" }, body: note.texte }));
  }
  if (adresseServeurQG && navigator.onLine) {
    envois.push(envoyerAuServeurQG("Note de l'explorateur", "Note de " + note.quand + " : " + note.texte, 3));
  }
  if (envois.length === 0) {
    // ni station ni serveur réglés : la note reste dans le journal du QG de l'appli
    note.statut = "dans le journal du QG";
    return;
  }
  note.statut = "envoi en cours…";
  Promise.all(envois)
    .then(() => { note.statut = "reçue par le QG à " + heureMaintenant(); })
    .catch(() => { note.statut = "en attente du réseau"; })
    .finally(() => { sauverNotes(); afficherNotes(); });
}

// Le réseau revient : on envoie les notes qui attendaient
function envoyerNotesEnAttente() {
  for (const note of notesQG) {
    if (note.statut === "en attente du réseau") transmettreNote(note);
  }
  sauverNotes();
  afficherNotes();
}

function afficherNotes() {
  const ul = document.getElementById("liste-notes");
  document.getElementById("bouton-effacer-notes").classList.toggle("cache", notesQG.length === 0);
  if (notesQG.length === 0) {
    ul.innerHTML = '<li class="separateur">Aucune note envoyée.</li>';
    return;
  }
  ul.innerHTML = "";
  // la plus récente en haut
  for (const note of notesQG.slice().reverse()) {
    const etat = note.statut.startsWith("reçue") || note.statut.startsWith("dans le journal") ? "ok" : "attention";
    const li = document.createElement("li");
    li.className = "jour note " + etat;
    const entete = document.createElement("span");
    entete.className = "note-entete";
    entete.textContent = note.jour + " " + note.quand + " — " + note.statut;
    const texte = document.createElement("span");
    texte.className = "note-texte";
    texte.textContent = note.texte; // textContent : le texte de la note n'est jamais lu comme du code
    li.append(entete, texte);
    ul.appendChild(li);
  }
}

function effacerNotes() {
  notesQG = [];
  sauverNotes();
  afficherNotes();
}

// Au démarrage : on remet le brouillon et la liste des notes
document.getElementById("note-qg").value = localStorage.getItem("brouillonNote") || "";
majNoteEnCours();
afficherNotes();


// -------------------------------------------------------------
// 13. LA MASCOTTE RAPPELLE DE BOIRE
//    Quand la case Eau passe à l'orange ou au rouge (retard d'au moins 1 L),
//    le dessin "N'oublie pas de boire de l'eau !" s'affiche.
//    "J'ai bu 0,5 L" note l'eau tout de suite ; "Plus tard" ou la croix
//    le font revenir seulement 30 minutes après (choix gardé dans le téléphone).
// -------------------------------------------------------------
const MINUTES_AVANT_RAPPEL = 30;

function verifierSoif(manque) {
  const popup = document.getElementById("popup-soif");
  if (!popup) return;
  if (manque < 1) {               // il a assez bu : on range le dessin
    if (!popup.classList.contains("cache")) fermerSoif(false);
    return;
  }
  const repousseJusqua = Number(localStorage.getItem("soifRepousseeJusqua") || 0);
  if (Date.now() < repousseJusqua) return;          // il a dit "plus tard"
  if (!popup.classList.contains("cache")) {          // déjà affiché : on met juste le texte à jour
    majTexteSoif(manque);
    return;
  }
  if (!mascottePeut(IMPORTANT)) return;               // mascotte muette : la case Eau reste orange
  majTexteSoif(manque);
  popup.classList.remove("cache");
  document.getElementById("soif-boire").focus();     // le bouton utile est prêt au clavier
  envoyerAuQG("Rappel de la mascotte : boire de l'eau (retard d'environ " + manque + " L)");
}

function majTexteSoif(manque) {
  document.getElementById("soif-detail").textContent =
    "Tu as environ " + String(manque).replace(".", ",") + " L de retard pour cette heure-ci. Un verre maintenant, c'est déjà bien.";
}

// "J'ai bu 0,5 L" : on note l'eau (et le dessin se range tout seul s'il a rattrapé son retard)
function boireDepuisSoif() {
  boire();
  const manque = eauAttendue() - eauBue;
  if (manque >= 1) {
    majTexteSoif(manque);
    document.getElementById("soif-detail").textContent = "Bien joué ! " + document.getElementById("soif-detail").textContent;
  }
}

// "Plus tard" ou la croix : on ne le remontre pas pendant 30 minutes
function fermerSoif(repousser) {
  document.getElementById("popup-soif").classList.add("cache");
  if (repousser) localStorage.setItem("soifRepousseeJusqua", Date.now() + MINUTES_AVANT_RAPPEL * 60 * 1000);
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("popup-soif").classList.contains("cache")) fermerSoif(true);
});


// -------------------------------------------------------------
// 14. LA MASCOTTE PRÉVIENT QUAND LE CŒUR S'EMBALLE
//    Pouls au-dessus de 130 (case rouge) : le dessin "Ton cœur s'emballe !"
//    s'affiche, avec un cœur qui bat. Il se range tout seul quand le pouls
//    redescend sous 110. "Je fais une pause" prévient le QG ;
//    "Que faire ?" ouvre la fiche Coup de chaleur ; "Plus tard" = 10 minutes.
// -------------------------------------------------------------
function verifierPouls(valeur) {
  const popup = document.getElementById("popup-pouls");
  if (!popup) return;
  const visible = !popup.classList.contains("cache");
  if (valeur < 110) {                       // le pouls est redescendu
    if (visible) popup.classList.add("cache");
    return;
  }
  if (visible) { majTextePouls(valeur); return; }
  if (valeur <= 130) return;                // on ne prévient qu'à partir du rouge
  if (Date.now() < Number(localStorage.getItem("poulsRepousseJusqua") || 0)) return; // "plus tard"
  majTextePouls(valeur);
  popup.classList.remove("cache");
  document.getElementById("pouls-pause").focus();
}

function majTextePouls(valeur) {
  document.getElementById("pouls-detail").textContent =
    "Ton pouls est à " + valeur + " battements par minute. Arrête l'effort, mets-toi à l'ombre et bois un peu.";
}

function fermerPouls(minutes) {
  document.getElementById("popup-pouls").classList.add("cache");
  if (minutes) localStorage.setItem("poulsRepousseJusqua", Date.now() + minutes * 60 * 1000);
}

// "Je fais une pause" : on prévient le QG, et on ne redemande pas avant 10 minutes
function pausePouls() {
  envoyerAuQG("L'explorateur fait une pause (pouls à " + pouls + ")");
  fermerPouls(10);
}

// "Que faire ?" : la fiche de l'assistant de survie sur le coup de chaleur
function aidePouls() {
  fermerPouls(10);
  afficherOnglet("assistant");
  ouvrirFiche("coup-de-chaleur");
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("popup-pouls").classList.contains("cache")) fermerPouls(10);
});

// ---------- Boutons de démo (onglet QG) ----------
function simulerPoulsEleve() {
  localStorage.removeItem("poulsRepousseJusqua");
  pouls = 142;
  mettreAJourSimulation();
}

function simulerSoif() {
  localStorage.removeItem("soifRepousseeJusqua");
  verifierSoif(3); // comme s'il avait 3 L de retard
}



// -------------------------------------------------------------
// 16. LE PETIT SERPENT À CÔTÉ DU TITRE DE CHAQUE ONGLET
// -------------------------------------------------------------
document.getElementById("bouton-mascotte").innerHTML = dessinSerpent(""); // le bouton des réglages
for (const titre of document.querySelectorAll(".onglet > h1")) {
  const serpent = document.createElement("span");
  serpent.className = "titre-serpent";
  serpent.innerHTML = dessinSerpent(""); // la mascotte sans accessoire (dessin décoratif, ignoré par les lecteurs d'écran)
  titre.prepend(serpent);
}

// Le long serpent à cravate entre les rectangles, sur tous les onglets
// (un serpent avant chaque rectangle qui suit directement un autre rectangle)
for (const bloc of document.querySelectorAll(".onglet .bloc, #resultats-info")) {
  const avant = bloc.previousElementSibling;
  if (!avant || !avant.matches(".bloc, #resultats-info")) continue;
  const separateur = document.createElement("div");
  separateur.className = "serpent-separateur";
  separateur.setAttribute("aria-hidden", "true"); // c'est une décoration
  separateur.innerHTML = '<img src="serpent-long.svg" alt="">';
  bloc.before(separateur);
}

// -------------------------------------------------------------
// 17. ONGLET JEUX : le mah-jong, pour se détendre
// -------------------------------------------------------------

// ---------- L'accueil par la mascotte (à chaque ouverture de l'onglet) ----------
function ouvrirAccueilJeux() {
  if (localStorage.getItem("jeuxAccueilMasque") === "oui") return; // il a coché "Ne plus me le dire"
  if (!mascottePeut(CONSEIL)) return;                                // mascotte muette ou discrète
  document.getElementById("popup-jeux").classList.remove("cache");
  document.getElementById("jeux-cest-parti").focus();
}
function fermerAccueilJeux() {
  document.getElementById("popup-jeux").classList.add("cache");
  dessinerMahjong(); // le plateau prend la bonne taille maintenant qu'il est visible
}
function choixAccueilJeux() {
  localStorage.setItem("jeuxAccueilMasque", document.getElementById("jeux-ne-plus").checked ? "oui" : "non");
}
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("popup-jeux").classList.contains("cache")) fermerAccueilJeux();
});

// ---------- Le mah-jong (solitaire) ----------
// Les 20 tuiles différentes, chacune en 4 exemplaires (80 tuiles), en rouge et noir.
const CHIFFRES_MJ = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
const TUILES_MJ = [];
CHIFFRES_MJ.forEach(function (c, i) {   // les "caractères" : chiffre noir + 萬 rouge
  TUILES_MJ.push({ html: '<span class="mj-chiffre">' + c + '</span><span class="mj-wan">萬</span>', nom: (i + 1) + " de caractères" });
});
[["東", "vent d'est"], ["南", "vent du sud"], ["西", "vent d'ouest"], ["北", "vent du nord"], ["發", "dragon vert"]].forEach(function (t) {
  TUILES_MJ.push({ html: '<span class="mj-grand">' + t[0] + "</span>", nom: t[1] });   // en noir
});
[["中", "dragon rouge"], ["梅", "fleur de prunier"], ["蘭", "orchidée"], ["竹", "bambou"], ["菊", "chrysanthème"]].forEach(function (t) {
  TUILES_MJ.push({ html: '<span class="mj-grand rouge">' + t[0] + "</span>", nom: t[1] });   // en rouge
});
TUILES_MJ.push({ html: '<span class="mj-blanc"></span>', nom: "dragon blanc" });

// La pyramide : 8×6 tuiles en bas, 6×4 au milieu, 4×2 en haut = 80 tuiles
const FORME_MJ = [];
for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) FORME_MJ.push({ x: x, y: y, z: 0 });
for (let y = 1; y < 5; y++) for (let x = 1; x < 7; x++) FORME_MJ.push({ x: x, y: y, z: 1 });
for (let y = 2; y < 4; y++) for (let x = 2; x < 6; x++) FORME_MJ.push({ x: x, y: y, z: 2 });

let tuilesMj = [];          // les tuiles encore sur le plateau : {x, y, z, sorte}
let choisieMj = null;       // la tuile sélectionnée
let debutMj = null;         // heure du premier coup
let minuteurMj = null;
let recordMj = Number(localStorage.getItem("mahjongRecord") || 0); // en secondes, 0 = pas encore de record

function caseOccupee(liste, x, y, z) {
  return liste.some(t => t.x === x && t.y === y && t.z === z);
}
// Une tuile est libre si rien n'est dessus et si son côté gauche OU droit est vide
function estLibre(t, liste) {
  if (caseOccupee(liste, t.x, t.y, t.z + 1)) return false;
  return !caseOccupee(liste, t.x - 1, t.y, t.z) || !caseOccupee(liste, t.x + 1, t.y, t.z);
}

// Distribue les tuiles pour que la partie soit TOUJOURS faisable :
// on "démonte" le plateau à l'envers, en enlevant deux tuiles libres à la fois,
// et on donne la même image à ces deux tuiles.
function distribuer(places, paires) {
  for (let essai = 0; essai < 100; essai++) {
    const restantes = places.slice();
    const sortes = paires.slice().sort(() => Math.random() - 0.5);
    let reussi = true;
    while (restantes.length > 0) {
      const libres = restantes.filter(t => estLibre(t, restantes));
      if (libres.length < 2) { reussi = false; break; }
      libres.sort(() => Math.random() - 0.5);
      const sorte = sortes.pop();
      for (const t of [libres[0], libres[1]]) {
        t.sorte = sorte;
        restantes.splice(restantes.indexOf(t), 1);
      }
    }
    if (reussi) return;
  }
  // presque impossible : on distribue au hasard
  const sortes = paires.flatMap(s => [s, s]).sort(() => Math.random() - 0.5);
  places.forEach((t, i) => t.sorte = sortes[i]);
}

function nouvellePartieMahjong() {
  tuilesMj = FORME_MJ.map(p => ({ x: p.x, y: p.y, z: p.z }));
  const paires = [];
  for (let s = 0; s < TUILES_MJ.length; s++) paires.push(s, s); // 2 paires de chaque sorte = 4 tuiles
  distribuer(tuilesMj, paires);
  choisieMj = null;
  debutMj = null;
  clearInterval(minuteurMj);
  document.getElementById("mj-message").textContent = "Touche deux tuiles identiques et libres.";
  dessinerMahjong();
}

// Une nouvelle partie coûte 5 jetons (gagnés au « Vrai ou Bluff ? » ou en prenant soin de soi)
function acheterPartieMahjong() {
  if (typeof depenserJetons === "function" && !depenserJetons(5)) {
    document.getElementById("mj-message").textContent = "Il te faut 5 jetons : joue au « Vrai ou Bluff ? », bois ou fais un test de vigilance.";
    return;
  }
  nouvellePartieMahjong();
}

// Redistribue les tuiles qui restent (quand on est bloqué)
function melangerMahjong() {
  if (tuilesMj.length === 0) return;
  const compte = {};
  for (const t of tuilesMj) compte[t.sorte] = (compte[t.sorte] || 0) + 1;
  const paires = [];
  for (const s in compte) for (let i = 0; i < compte[s] / 2; i++) paires.push(Number(s));
  distribuer(tuilesMj, paires);
  choisieMj = null;
  document.getElementById("mj-message").textContent = "Tuiles mélangées.";
  dessinerMahjong();
}

// Les paires jouables tout de suite
function pairesLibres() {
  const libres = tuilesMj.filter(t => estLibre(t, tuilesMj));
  const paires = [];
  for (let i = 0; i < libres.length; i++)
    for (let j = i + 1; j < libres.length; j++)
      if (libres[i].sorte === libres[j].sorte) paires.push([libres[i], libres[j]]);
  return paires;
}

function indiceMahjong() {
  const paires = pairesLibres();
  if (paires.length === 0) {
    document.getElementById("mj-message").textContent = "Plus aucune paire libre : appuie sur Mélanger.";
    return;
  }
  const [a, b] = paires[0];
  document.getElementById("mj-message").textContent = "Indice : les deux " + TUILES_MJ[a.sorte].nom + ".";
  for (const t of [a, b]) t.indice = true;
  dessinerMahjong();
  setTimeout(function () { a.indice = b.indice = false; dessinerMahjong(); }, 1500);
}

function toucherTuile(t) {
  const message = document.getElementById("mj-message");
  if (!estLibre(t, tuilesMj)) { message.textContent = "Cette tuile est bloquée."; return; }
  if (!debutMj) { // le chrono démarre au premier coup
    debutMj = Date.now();
    minuteurMj = setInterval(majInfosMahjong, 1000);
  }
  if (choisieMj === t) { choisieMj = null; message.textContent = ""; }
  else if (choisieMj && choisieMj.sorte === t.sorte) {
    // une paire : on retire les deux tuiles
    tuilesMj = tuilesMj.filter(u => u !== t && u !== choisieMj);
    choisieMj = null;
    message.textContent = "Paire retirée !";
    if (tuilesMj.length === 0) finMahjong();
    else if (pairesLibres().length === 0) message.textContent = "Plus aucune paire libre : appuie sur Mélanger.";
  } else {
    choisieMj = t;
    message.textContent = TUILES_MJ[t.sorte].nom + " choisie.";
  }
  dessinerMahjong();
}

function finMahjong() {
  clearInterval(minuteurMj);
  const secondes = Math.round((Date.now() - debutMj) / 1000);
  let texte = "Bravo, plateau vidé en " + formatTemps(secondes) + " !";
  if (!recordMj || secondes < recordMj) {
    recordMj = secondes;
    localStorage.setItem("mahjongRecord", secondes);
    texte += " Nouveau record !";
  }
  document.getElementById("mj-message").textContent = texte;
  recompense(20, "mah-jong terminé");
  // le serpent et la machine à sous "GAGNÉ"
  document.getElementById("gagne-texte").textContent = texte.replace("Bravo, plateau", "Plateau") + " +20 jetons.";
  const rejouer = document.getElementById("gagne-rejouer");
  rejouer.textContent = "Rejouer (5 jetons)";
  rejouer.onclick = function () { fermerGagne(); acheterPartieMahjong(); };
  if (mascottePeut(CONSEIL)) document.getElementById("popup-gagne").classList.remove("cache");
  document.getElementById("gagne-rejouer").focus();
}
function fermerGagne() {
  document.getElementById("popup-gagne").classList.add("cache");
}
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") fermerGagne();
});

function formatTemps(s) {
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function majInfosMahjong() {
  const secondes = debutMj ? Math.round((Date.now() - debutMj) / 1000) : 0;
  document.getElementById("mj-paires").textContent = tuilesMj.length / 2;
  document.getElementById("mj-temps").textContent = formatTemps(secondes);
  document.getElementById("mj-record").textContent = recordMj ? formatTemps(recordMj) : "–";
  const coups = pairesLibres().length;
  document.getElementById("mj-coups").textContent = coups;
  document.getElementById("mj-coups").parentElement.classList.toggle("mj-alerte", coups === 0 && tuilesMj.length > 0);
}

// Dessine le plateau : chaque étage est décalé un peu vers le haut et la gauche (effet de pile)
function dessinerMahjong() {
  const plateau = document.getElementById("mj-plateau");
  const largeur = plateau.clientWidth || 340;
  const L = Math.floor((largeur - 12) / 8);   // largeur d'une tuile
  const H = Math.round(L * 1.3);               // hauteur d'une tuile
  plateau.style.height = (6 * H + 14) + "px";
  plateau.style.setProperty("--l", L + "px");
  plateau.innerHTML = "";
  const ordre = tuilesMj.slice().sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  for (const t of ordre) {
    const b = document.createElement("button");
    const libre = estLibre(t, tuilesMj);
    b.className = "mj-tuile" + (libre ? "" : " bloquee") + (t === choisieMj ? " choisie" : "") + (t.indice ? " indice" : "");
    b.style.left = (t.x * L + 8 - t.z * 4) + "px";
    b.style.top = (t.y * H + 8 - t.z * 4) + "px";
    b.style.width = L + "px";
    b.style.height = H + "px";
    b.innerHTML = TUILES_MJ[t.sorte].html;
    b.setAttribute("aria-label", TUILES_MJ[t.sorte].nom + (libre ? "" : ", bloquée"));
    b.onclick = function () { toucherTuile(t); };
    plateau.appendChild(b);
  }
  majInfosMahjong();
}
window.addEventListener("resize", function () {
  if (!document.getElementById("jeux").classList.contains("cache")) dessinerMahjong();
});

// on remet la case "Ne plus me le dire" comme l'explorateur l'avait laissée, et on prépare une partie
document.getElementById("jeux-ne-plus").checked = localStorage.getItem("jeuxAccueilMasque") === "oui";
nouvellePartieMahjong();


// -------------------------------------------------------------
// 18. JEUX EN PAUSE : la sécurité passe avant le jeu
//     L'appli demande d'économiser la batterie (GPS, SOS) : on ne joue pas
//     sous 30 %, ni pendant un danger (case rouge importante dans le cockpit).
// -------------------------------------------------------------
const BATTERIE_MIN_JEUX = 30;
const DANGERS_SANS_JEU = ["temp", "pouls", "sable", "ciel", "vigilance-sante", "activite", "ch2019", "dist-camp"];

function raisonPauseJeux() {
  if (batterieTelephone !== null && batterieTelephone < BATTERIE_MIN_JEUX) {
    return { texte: "Ta batterie est à " + batterieTelephone + " %. Garde-la pour le GPS et le SOS : les jeux reviennent au-dessus de " + BATTERIE_MIN_JEUX + " %.", accessoire: "batterie" };
  }
  for (const id of DANGERS_SANS_JEU) {
    if (etatCase(id) === "danger") {
      return { texte: "Danger en cours : « " + INFOS_CASES[id].titre + " » est en rouge dans le cockpit. Occupe-toi d'abord de ta sécurité, on jouera après.", accessoire: "exclamation" };
    }
  }
  return null;
}

// Affiche la pause (et cache les jeux) si besoin ; renvoie true si les jeux sont en pause
function jeuxEnPause() {
  const raison = raisonPauseJeux();
  document.getElementById("bloc-jeux-pause").classList.toggle("cache", !raison);
  for (const bloc of document.querySelectorAll("#jeux .jeu-bloc")) bloc.classList.toggle("cache", Boolean(raison));
  if (raison) {
    document.getElementById("jeux-pause-texte").textContent = raison.texte;
    document.getElementById("jeux-pause-serpent").innerHTML = dessinSerpent(raison.accessoire);
  }
  return Boolean(raison);
}


// -------------------------------------------------------------
// 19. « EN BREF » : une seule phrase en haut du cockpit
//     L'explorateur fatigué lit juste ça : tout va bien, ou LA chose à faire.
//     On regarde toutes les cases du cockpit, les rouges d'abord.
// -------------------------------------------------------------
// ordre d'importance quand plusieurs cases sont de la même couleur
const PRIORITE_RESUME = ["pouls", "activite", "vigilance-sante", "temp", "ciel", "sable", "eau", "dist-camp", "bat-tel", "uv", "nuit", "rafales", "vent", "humidite"];

function majResume() {
  const cases = [...document.querySelectorAll("#cockpit .meteo-mini .mini-valeur[id]")].map(v => v.id).filter(id => INFOS_CASES[id]);
  const rang = id => { const r = PRIORITE_RESUME.indexOf(id); return r < 0 ? 99 : r; };
  const rouges = cases.filter(id => etatCase(id) === "danger").sort((a, b) => rang(a) - rang(b));
  const oranges = cases.filter(id => etatCase(id) === "attention").sort((a, b) => rang(a) - rang(b));
  const texte = document.getElementById("resume-texte");
  const bouton = document.getElementById("resume-bouton");
  const pastille = document.getElementById("verdict-resume");

  const urgente = rouges[0] || oranges[0];
  if (!urgente) {
    texte.textContent = "Tout va bien. Continue comme ça, et pense à boire.";
    bouton.classList.add("cache");
    pastille.style.background = "#2ecc40";
    pastille.setAttribute("aria-label", "tout va bien");
    return;
  }
  const etat = rouges[0] ? "danger" : "attention";
  const autres = rouges.length + oranges.length - 1;
  const info = INFOS_CASES[urgente];
  texte.textContent = (etat === "danger" ? "À faire maintenant" : "À surveiller") + " (" + info.titre.toLowerCase() + ") : "
    + (info.conseils[etat] || info.conseils.danger || "") + (autres > 0 ? " (+ " + autres + " autre" + (autres > 1 ? "s" : "") + " plus bas)" : "");
  bouton.textContent = "Voir « " + info.titre + " »";
  bouton.onclick = function () { ouvrirCase(urgente); };
  bouton.classList.remove("cache");
  pastille.style.background = etat === "danger" ? "red" : "orange";
  pastille.setAttribute("aria-label", etat === "danger" ? "danger" : "attention");
}
setInterval(majResume, 3000);
setTimeout(majResume, 1500);


// -------------------------------------------------------------
// 20. SOS PARTOUT : un seul geste, avec 3 secondes pour annuler
//     (un appui par erreur ne déclenche pas les secours)
// -------------------------------------------------------------
let compteSos = 0;
let minuteurSos = null;

function sosRapide() {
  if (!document.getElementById("popup-sos-rapide").classList.contains("cache")) return;
  compteSos = 3;
  document.getElementById("sos-rapide-texte").textContent = "SOS dans " + compteSos + " secondes…";
  document.getElementById("popup-sos-rapide").classList.remove("cache");
  document.getElementById("sos-rapide-annuler").focus();
  minuteurSos = setInterval(function () {
    compteSos--;
    if (compteSos <= 0) { envoyerSosRapide(); return; }
    document.getElementById("sos-rapide-texte").textContent = "SOS dans " + compteSos + " seconde" + (compteSos > 1 ? "s" : "") + "…";
  }, 1000);
}
function envoyerSosRapide() {
  clearInterval(minuteurSos);
  document.getElementById("popup-sos-rapide").classList.add("cache");
  lancerSOS();
}
function annulerSosRapide() {
  clearInterval(minuteurSos);
  document.getElementById("popup-sos-rapide").classList.add("cache");
  document.getElementById("bouton-sos-partout").focus();
}
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("popup-sos-rapide").classList.contains("cache")) annulerSosRapide();
});

