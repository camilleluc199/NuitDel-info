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

// Affiche une alerte en haut + son + vibration + envoi au QG
let derniereAlerte = "";
function alerte(message) {
  if (message === derniereAlerte) return; // évite de répéter la même alerte
  derniereAlerte = message;

  const bandeau = document.getElementById("bandeau-alerte");
  bandeau.textContent = "⚠️ " + message;
  bandeau.classList.remove("cache");

  bip();                                                  // alerte sonore
  if (navigator.vibrate) navigator.vibrate([400, 200, 400]); // vibre (Android)
  envoyerAuQG("ALERTE : " + message);

  // le bandeau disparaît après 6 secondes
  setTimeout(function () {
    bandeau.classList.add("cache");
    derniereAlerte = "";
  }, 6000);
}

// Ajoute une ligne dans le journal du QG
function envoyerAuQG(texte) {
  const li = document.createElement("li");
  li.textContent = heureMaintenant() + " — " + texte;
  document.getElementById("journal-qg").prepend(li); // le plus récent en haut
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
  L.marker([NAMIB.lat, NAMIB.lon]).addTo(carte).bindPopup("⛺ Camp de base (Namib)");
  for (const h of HELISURFACES) {
    L.marker([h.lat, h.lon]).addTo(carte).bindPopup("🚁 " + h.nom);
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
    document.getElementById("conseil-position").textContent = "📡 Pas de position : sors à découvert ou vérifie les autorisations.";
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
  if (dCamp > 10) conseil = "🏕️ Tu es à " + km(dCamp) + " km du camp : surveille ton eau pour le retour.";
  if (dCamp > 30) conseil = "⚠️ Loin du camp (" + km(dCamp) + " km) : en cas de problème, " + h.heli.nom + " à " + km(h.distance) + " km.";
  if (precision > 100) conseil = "📡 GPS imprécis (" + precision + " m) : position à prendre avec prudence.";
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

      // on place (ou déplace) le point "Moi" sur la carte
      if (carte === null) return; // pas de carte
      if (marqueurMoi === null) {
        marqueurMoi = L.marker([maPosition.lat, maPosition.lon]).addTo(carte).bindPopup("📍 Moi");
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
    document.getElementById("position-donnee").textContent = "🗺️ Carte";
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
    document.getElementById("position-donnee").textContent = "📍 Détails du GPS (données réelles)";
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
    document.getElementById("position-donnee").textContent = "🧭 Itinéraire du raid et distances";
    const depart = maPosition || NAMIB;
    if (maPosition === null) html += '<li class="separateur">Pas de GPS : distances calculées depuis le camp.</li>';

    html += '<li class="separateur">Étapes prévues :</li>';
    // le dernier point de l'itinéraire = retour au camp, on ne le répète pas
    for (let i = 0; i < ITINERAIRE.length - 1; i++) {
      const point = { lat: ITINERAIRE[i][0], lon: ITINERAIRE[i][1] };
      const nom = i === 0 ? "⛺ Camp (départ et arrivée)" : "🚩 Étape " + i;
      const d = distanceKm(depart, point);
      html += lignePosition(nom, km(d) + " km", d < 0.5 ? "ok" : "attention");
    }

    html += '<li class="separateur">Hélisurfaces (évacuation) :</li>';
    for (const h of HELISURFACES) {
      const d = distanceKm(depart, h);
      html += lignePosition("🚁 " + h.nom, km(d) + " km", d > 50 ? "danger" : (d > 20 ? "attention" : "ok"));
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
  if (code === 0) return "Ciel dégagé ☀️";
  if (code <= 3) return "Nuageux ⛅";
  if (code <= 48) return "Brouillard 🌫️";
  if (code <= 67) return "Pluie 🌧️";
  if (code <= 77) return "Neige ❄️";
  if (code <= 82) return "Averses 🌦️";
  return "ORAGE ⛈️";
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
    + "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code"
    + "&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation_probability"
    + "&daily=temperature_2m_max,weather_code,precipitation_probability_max"
    + "&past_days=3&forecast_days=7&timezone=auto";

  fetch(url)
    .then(reponse => reponse.json())
    .then(function (donnees) {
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

      // si la fenêtre "Archives et prévisions" est ouverte, on la met à jour
      if (!document.getElementById("fenetre-meteo").classList.contains("cache")) afficherFenetre();
    })
    .catch(function () {
      document.getElementById("maj-meteo").textContent = "⚠️ Pas de connexion : météo indisponible";
      document.getElementById("verdict-meteo").textContent = "❓";
    });
}

// Ces 2 fonctions sont séparées pour que les boutons de démo puissent les utiliser
function afficherCiel(code) {
  // dans la petite case : l'icône en gros + le mot en petit (sans l'emoji)
  document.getElementById("ciel").textContent = iconeMeteo(code);
  document.getElementById("ciel-texte").textContent = texteMeteo(code).replace(/\s\S+$/, "");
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
  const cases = cadre.querySelectorAll(".meteo-mini");
  let pire = "ok";
  for (const c of cases) {
    if (c.classList.contains("danger")) pire = "danger";
    else if (c.classList.contains("attention") && pire !== "danger") pire = "attention";
  }
  let texte = "✅";
  if (pire === "danger") texte = "❌";
  else if (pire === "attention") texte = "⚠️";
  // le cadre dit quel verdict mettre à jour (data-verdict="verdict-meteo" ou "verdict-sante")
  document.getElementById(cadre.dataset.verdict).textContent = texte;
}

// ---------- Fenêtre "Archives et prévisions" (style appli météo) ----------

let donneeChoisie = "temp";   // l'onglet affiché dans la fenêtre
let boutonQuiAOuvert = null;  // pour remettre le focus au bon endroit en fermant

// Juste l'icône du temps (sans le texte)
function iconeMeteo(code) {
  if (code === 0) return "☀️";
  if (code <= 2) return "🌤️";
  if (code === 3) return "☁️";
  if (code <= 48) return "🌫️";
  if (code <= 67) return "🌧️";
  if (code <= 77) return "❄️";
  if (code <= 82) return "🌦️";
  return "⛈️";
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
    if (l.decalage === lignes[0].decalage && l.decalage < 0) html += '<li class="separateur">📜 Archives</li>';
    if (l.decalage === 0) html += '<li class="separateur">🔮 Aujourd\'hui et prévisions</li>';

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
  document.getElementById("bat-tel-texte").textContent = bat.charging ? "% 🔌 charge" : "%";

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
    icone.textContent = "🚶";
    texte.textContent = "en mouvement";
    colorer("activite", "ok");
  } else if (secondes < SECONDES_AVANT_ALERTE) {
    icone.textContent = "🧍";
    texte.textContent = "immobile " + secondes + " s";
    colorer("activite", "attention");
  } else {
    icone.textContent = "⚠️";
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
const TEXTES_COURTS_QRX = { suivre: "suit", camp: "→ camp", heli: "→ héli", recharge: "🔌" };

function texteCourtQrx() {
  return TEXTES_COURTS_QRX[modeQrx];
}
let detectionsCH = [];                // heures où CH2019 a vu un serpent
let telephoneEnCharge = false;
let pouls = 75; // le pouls change doucement, pas au hasard complet

function boire() {
  eauBue = eauBue + 0.5;
  historiqueEau.push({ heure: heureMaintenant(), valeur: eauBue });
  envoyerAuQG("Eau bue : " + eauBue + " L au total");
  majEau();
}

function mettreAJourSimulation() {
  // le pouls monte ou descend un peu (entre -4 et +5), et reste entre 55 et 150
  pouls = Math.min(150, Math.max(55, pouls + auHasard(-4, 5)));
  // la batterie du robot baisse de 1 % de temps en temps
  if (auHasard(1, 10) === 1) batterieQrx = Math.max(0, batterieQrx - 1);

  document.getElementById("pouls").textContent = pouls;
  document.getElementById("bat-qrx").textContent = batterieQrx;
  document.getElementById("qrx-texte").textContent = "% " + texteCourtQrx();

  if (pouls > 130) { colorer("pouls", "danger"); alerte("Pouls trop élevé : risque de coup de chaleur !"); }
  else if (pouls > 110) colorer("pouls", "attention");
  else colorer("pouls", "ok");

  if (batterieQrx < 20) colorer("bat-qrx", "danger");
  else if (batterieQrx < 50) colorer("bat-qrx", "attention");
  else colorer("bat-qrx", "ok");

  // Serpent : 1 chance sur 40 à chaque mise à jour
  if (auHasard(1, 40) === 1) {
    simulerSerpent();
  } else {
    document.getElementById("ch2019").textContent = "✅";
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
  let nouveauxRetards = []; // retards pas encore signalés

  for (const t of taches) {
    const li = document.createElement("li");
    const heureFaite = tachesFaites[t.nom]; // undefined si pas faite

    let texte = '<input type="checkbox" ' + (heureFaite ? "checked" : "") + "> "
              + t.nom + " <small>(avant " + t.avant + "h)</small>";

    if (heureFaite) {
      nbFaites++;
      li.classList.add("faite");
      texte += " ✅ <small>faite à " + heureFaite + "</small>";
    } else if (heure >= t.avant) {
      nbRetard++;
      li.classList.add("en-retard");
      texte += " ❗ EN RETARD";
      if (!retardsDejaSignales.includes(t.nom)) {
        retardsDejaSignales.push(t.nom);
        nouveauxRetards.push(t.nom);
      }
    }
    li.innerHTML = texte;

    // quand on clique sur la case
    li.querySelector("input").onchange = function () {
      if (this.checked) {
        tachesFaites[t.nom] = heureMaintenant();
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

  // compteur en haut
  let resume = nbFaites + " / " + taches.length + " tâches faites";
  if (nbRetard > 0) resume += " — " + nbRetard + " en retard";
  document.getElementById("compteur-taches").textContent = resume;
  if (nbRetard > 0) colorer("compteur-taches", "danger");
  else if (nbFaites < taches.length) colorer("compteur-taches", "attention");
  else colorer("compteur-taches", "ok");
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
  conseil.textContent = "";
  if (orageDemain) conseil.textContent = "⛈️ Orage prévu demain : sortie déconseillée !";
  else if (tempMaxDemain !== null && tempMaxDemain > 45)
    conseil.textContent = "🔥 Demain " + tempMaxDemain + "°C : reporte la sortie ou pars très tôt.";
  conseil.style.color = "orange";

  const ul = document.getElementById("liste-sortie");
  ul.innerHTML = "";

  // --- Matériel à cocher ---
  const materiel = [
    "💧 " + litresEau + " L d'eau",
    "🍫 " + rations + " rations de nourriture",
    "🩹 Trousse de secours",
    "🧴 Crème solaire + chapeau",
    "🔌 Câbles de charge adaptés",
  ];
  if (jours >= 2) materiel.push("☀️ Panneau solaire portable");
  if (difficulte === 3) materiel.push("🚙 Emmener QrX16 (sortie difficile)");

  for (const m of materiel) {
    ul.innerHTML += '<li><input type="checkbox" class="case-sortie" onchange="verifierPret()"> ' + m + "</li>";
  }

  // --- Batteries : est-ce que ça tiendra toute la sortie ? ---
  if (batterieTelephone !== null) appareils["Téléphone (réel)"].charge = batterieTelephone;
  appareilsOK = true;

  for (const nom in appareils) {
    const a = appareils[nom];
    // % nécessaire = jours / autonomie × 100
    const besoin = Math.round(jours / a.autonomie * 100);

    if (besoin > 100) {
      appareilsOK = false;
      ul.innerHTML += '<li style="color:red">🔋 ' + nom + " : même chargé à 100 %, il ne tiendra pas "
                    + jours + " jours → prends une batterie externe !</li>";
    } else if (a.charge < besoin) {
      appareilsOK = false;
      ul.innerHTML += '<li style="color:red">🔋 ' + nom + " : " + a.charge + " %, il faut " + besoin
                    + " % pour " + jours + " jour(s) → À CHARGER !</li>";
    } else {
      ul.innerHTML += '<li style="color:lightgreen">🔋 ' + nom + " : " + a.charge + " % (besoin " + besoin + " %) OK</li>";
    }
  }

  document.getElementById("bouton-pret").classList.remove("cache");
  document.getElementById("message-depart").textContent = "";
  verifierPret();
  envoyerAuQG("Préparation de sortie : " + jours + " jour(s), difficulté " + difficulte);
}

// Le bouton "Tout est prêt" n'est cliquable que si tout est coché ET les batteries OK
function verifierPret() {
  const cases = document.querySelectorAll(".case-sortie");
  let toutCoche = true;
  for (const c of cases) {
    if (!c.checked) toutCoche = false;
  }
  const bouton = document.getElementById("bouton-pret");
  bouton.disabled = !(toutCoche && appareilsOK);

  const message = document.getElementById("message-depart");
  if (!appareilsOK) message.textContent = "Charge d'abord les appareils en rouge.";
  else if (!toutCoche) message.textContent = "Coche tout le matériel.";
  else message.textContent = "";
}

function departValide() {
  const jours = document.getElementById("duree").value;
  document.getElementById("message-depart").textContent = "🚀 Départ validé à " + heureMaintenant() + ". Bonne sortie !";
  envoyerAuQG("DÉPART VALIDÉ : sortie de " + jours + " jour(s), paquetage complet");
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
      document.getElementById("resultat-test").textContent = "❌ Pas de réponse !";
      document.getElementById("vigilance-sante").textContent = "❌";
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
  if (tempsMs < 400) verdict = "Très bonne vigilance ✅";
  else if (tempsMs < 700) verdict = "Vigilance moyenne ⚠️";
  else verdict = "Vigilance faible ❌ Repose-toi !";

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
};

// Moyenne des temps de réaction (null s'il n'y a pas encore de test)
function calculerMoyenne() {
  if (historique.length === 0) return null;
  let total = 0;
  for (const h of historique) total += h.ms;
  return Math.round(total / historique.length);
}

function afficherHistorique() {
  const moyenne = calculerMoyenne();
  if (moyenne === null) {
    document.getElementById("moyenne").textContent = "Pas encore de test.";
  } else {
    document.getElementById("moyenne").textContent =
      "Moyenne : " + moyenne + " ms sur " + historique.length + " test(s)";
  }

  // les 5 derniers tests, le plus récent en haut
  const ul = document.getElementById("historique");
  ul.innerHTML = "";
  const derniers = historique.slice(-5).reverse();
  for (const h of derniers) {
    ul.innerHTML += "<li>" + h.heure + " : " + h.ms + " ms</li>";
  }
}

function effacerHistorique() {
  historique = [];
  localStorage.setItem("historiqueReaction", JSON.stringify(historique));
  afficherHistorique();
}

// Case "Test automatique"
function changerTestAuto() {
  const coche = document.getElementById("test-auto").checked;
  if (coche) {
    minuteurTestAuto = setInterval(function () {
      afficherOnglet("vigilance");
      bip();
      document.getElementById("resultat-test").textContent = "🔔 Test automatique !";
      lancerTest();
    }, MINUTES_ENTRE_TESTS * 60 * 1000);
    envoyerAuQG("Tests de vigilance automatiques activés");
  } else {
    clearInterval(minuteurTestAuto);
    envoyerAuQG("Tests de vigilance automatiques désactivés");
  }
}

afficherHistorique();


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

function simulerSerpent() {
  document.getElementById("ch2019").textContent = "🐍";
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
  if (manque >= 1) conseil = "💧 Pense à boire : il te manque environ " + manque + " L.";
  if (pouls > 110) conseil = "❤️ Pouls élevé : fais une pause à l'ombre.";
  if (historique.length > 0 && historique[historique.length - 1].ms >= 700)
    conseil = "🧠 Vigilance faible : repose-toi avant toute sortie.";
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
    "❤️ " + pouls + " bpm | 💧 " + eauBue + " L | " + document.getElementById("conseil-sante").textContent;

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
    document.getElementById("reseau").textContent = "📶";
    document.getElementById("reseau-texte").textContent = "en ligne";
    colorer("reseau", "ok");
  } else {
    document.getElementById("reseau").textContent = "🚫";
    document.getElementById("reseau-texte").textContent = "hors ligne";
    colorer("reseau", "attention");
  }
  majConseilMateriel();
}
window.addEventListener("online", function () { majReseau(); envoyerAuQG("Réseau revenu"); });
window.addEventListener("offline", function () { majReseau(); alerte("Plus de réseau : météo et QG indisponibles"); });


// Une phrase de conseil sous le titre
function majConseilMateriel() {
  let conseil = "Tout est prêt.";
  if (!navigator.onLine) conseil = "🚫 Hors ligne : pas de météo à jour ni de contact avec le QG.";
  if (batterieQrx < 20) conseil = "🚙 QrX16 presque vide : envoie-le se recharger.";
  if (batterieTelephone !== null && batterieTelephone < 20 && !telephoneEnCharge)
    conseil = "📱 Batterie du téléphone faible : branche-le.";
  if (document.getElementById("ch2019-texte").textContent === "SERPENT !")
    conseil = "🐍 Serpent près du camp : reste vigilant.";
  document.getElementById("conseil-materiel").textContent = conseil;
}

// Commandes envoyées au robot QrX16 (simulé)
function commanderQrx(mode) {
  modeQrx = mode;
  if (mode === "recharge") batterieQrx = 100; // démo : recharge instantanée au panneau solaire
  envoyerAuQG("Commande QrX16 : " + TEXTES_QRX[mode]);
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
    titre = "📱 Téléphone (données réelles)";
    let etatBat = "ok";
    if (batterieTelephone === null) etatBat = "attention";
    else if (batterieTelephone < 20) etatBat = "danger";
    else if (batterieTelephone < 50) etatBat = "attention";
    html += ligneMateriel("Batterie", batterieTelephone === null ? "inconnue" : batterieTelephone + " %", etatBat);
    html += ligneMateriel("En charge", telephoneEnCharge ? "oui 🔌" : "non", "ok");
    html += ligneMateriel("Réseau", navigator.onLine ? "en ligne 📶" : "hors ligne 🚫", navigator.onLine ? "ok" : "attention");
    html += ligneMateriel("GPS", maPosition ? "position trouvée 📍" : "pas de position", maPosition ? "ok" : "attention");
    html += ligneMateriel("Capteur de mouvement", capteurActif ? "activé" : "pas activé", capteurActif ? "ok" : "attention");
    if (!capteurActif) actions = '<button class="meteo-bouton" onclick="activerMouvement(); afficherFenetreMateriel()">🏃 Activer le capteur de mouvement</button>';

  } else if (materielChoisi === "qrx") {
    titre = "🚙 QrX16, la mule robot (simulé)";
    let etatBat = "ok";
    if (batterieQrx < 20) etatBat = "danger";
    else if (batterieQrx < 50) etatBat = "attention";
    html += ligneMateriel("Batterie", batterieQrx + " %", etatBat);
    html += ligneMateriel("Ce qu'il fait", TEXTES_QRX[modeQrx], "ok");
    // commandes du sujet : le robot peut ramener l'explorateur au camp ou à une hélisurface
    actions = '<button class="meteo-bouton" onclick="commanderQrx(&quot;suivre&quot;)">📍 Me suivre</button>'
      + '<button class="meteo-bouton" onclick="commanderQrx(&quot;camp&quot;)">🏕️ Retour au camp</button>'
      + '<button class="meteo-bouton" onclick="commanderQrx(&quot;heli&quot;)">🚁 Aller à l’hélisurface</button>'
      + '<button class="meteo-bouton" onclick="commanderQrx(&quot;recharge&quot;)">🔌 Recharger (panneau solaire)</button>';

  } else {
    titre = "🐍 CH2019, le robot qui surveille le camp (simulé)";
    html += ligneMateriel("État", "ronde autour du camp", "ok");
    html += ligneMateriel("Serpents vus", detectionsCH.length, detectionsCH.length > 0 ? "attention" : "ok");
    if (detectionsCH.length === 0) {
      html += '<li class="separateur">Aucune détection pour l\'instant.</li>';
    } else {
      html += '<li class="separateur">Dernières détections :</li>';
      for (const h of detectionsCH.slice(-5).reverse()) {
        html += ligneMateriel("🐍 Serpent détecté", h, "danger");
      }
    }
  }

  document.getElementById("materiel-donnee").textContent = titre;
  document.getElementById("materiel-liste").innerHTML = html;
  document.getElementById("materiel-actions").innerHTML = actions;
}

