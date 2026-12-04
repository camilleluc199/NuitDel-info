// =============================================================
//  ASSISTANT DE SURVIE — IA FRUGALE, 100 % DANS LE TÉLÉPHONE
//
//  Pas de gros modèle, pas de serveur : un petit moteur de recherche
//  "intelligent" (traitement du langage classique) sur la base de fiches
//  du fichier connaissances.js.
//
//  Étapes pour répondre à une question :
//   1. on nettoie le texte (minuscules, sans accents, sans ponctuation)
//   2. on enlève les petits mots inutiles ("le", "de", "the"...)
//   3. on ramène chaque mot à sa racine ("morsures" → "morsur")
//   4. on corrige les fautes de frappe (distance entre mots)
//   5. on donne un score à chaque fiche (méthode TF-IDF : un mot rare compte plus)
//   6. on calcule un niveau de confiance ; s'il est trop bas, on le DIT
// =============================================================


// ---------- 1 à 3 : préparer les mots ----------

// petits mots qui n'aident pas à comprendre la question
const MOTS_VIDES = new Set((
  "le la les un une des du de d l au aux et ou mais donc or ni car a à en dans par pour sur sous avec sans " +
  "je j tu il elle on nous vous ils elles me m te t se s moi toi lui leur y ce c cet cette ces mon ma mes ton ta tes son sa ses " +
  "qui que qu quoi quel quelle quels quelles comment pourquoi quand est sont suis es etre avoir ai as avons ont fait faire " +
  "pas ne n plus tres trop bien si deja encore aussi tout tous toute toutes quelque chose ca cela " +
  "the a an and or but of to in on at for with without by from is are am was were be been i you he she it we they " +
  "my your his her its our their me him them what how why when do does did have has had not no can could should would " +
  "this that these those there here please help"
).split(" "));

// mots anglais très fréquents : servent à deviner la langue de la question
// ("a" et "me" sont exclus : ils existent aussi en français)
const MOTS_ANGLAIS = new Set("the an i my is are what how do does should can you it of to in with have has was been am".split(" "));

// quelques mots de la vie courante ramenés au vocabulaire des fiches
const SYNONYMES = {
  mordre: "morsure", mordue: "morsure", morsures: "morsure",
  piquer: "piqure", piquee: "piqure",
  brulee: "brulure", brulant: "chaleur", canicule: "chaleur", cuit: "chaleur",
  assoiffe: "soif", deshydrater: "deshydratation",
  egaree: "perdu", perdue: "perdu", paume: "perdu", paumee: "perdu",
  evanouie: "evanoui", tombee: "tombe",
  saigner: "saignement", hemorragie: "saignement",
  tornade: "tempete", rafale: "vent", rafales: "vent",
  eclairs: "eclair", foudroye: "foudre",
  hypothermique: "hypothermie", glace: "froid", glacial: "froid",
  urgent: "urgence", mourir: "urgence", danger: "urgence",
  fatiguee: "fatigue", creve: "fatigue",
  tordu: "entorse", tordue: "entorse", foulure: "entorse", foule: "entorse",
};

// minuscules, sans accents, sans ponctuation
function nettoyer(texte) {
  return texte.toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")  // enlève les accents
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// ramène un mot à sa racine (version très simple, pour le français et l'anglais)
function racine(mot) {
  if (mot.length > 4 && (mot.endsWith("s") || mot.endsWith("x"))) mot = mot.slice(0, -1);
  const fins = ["ement", "ation", "euse", "eur", "ees", "ee", "er", "ez", "ing", "ed"];
  for (const fin of fins) {
    if (mot.endsWith(fin) && mot.length - fin.length >= 4) { mot = mot.slice(0, -fin.length); break; }
  }
  if (mot.length > 4 && mot.endsWith("e")) mot = mot.slice(0, -1);
  return mot;
}

// texte → liste de racines utiles
function motsUtiles(texte) {
  const resultat = [];
  for (let mot of nettoyer(texte).split(" ")) {
    if (mot === "" || MOTS_VIDES.has(mot)) continue;
    if (SYNONYMES[mot]) mot = SYNONYMES[mot];
    resultat.push(racine(mot));
  }
  return resultat;
}


// ---------- Construction de l'index (une seule fois, au démarrage) ----------
// poids : un mot-clé compte plus qu'un mot du titre, qui compte plus qu'un mot du résumé
const index = [];                 // pour chaque fiche : { racine: poids }
const nbFichesAvecMot = {};       // pour chaque racine : dans combien de fiches elle apparaît
let vocabulaire = [];             // toutes les racines connues (pour corriger les fautes)

function construireIndex() {
  for (const fiche of FICHES) {
    const poids = {};
    const ajouter = (texte, p) => {
      for (const r of motsUtiles(texte)) poids[r] = Math.max(poids[r] || 0, p);
    };
    ajouter(fiche.motsCles.join(" "), 3);
    ajouter(fiche.titre.fr + " " + fiche.titre.en, 2);
    ajouter(fiche.resume.fr + " " + fiche.resume.en, 1);
    index.push(poids);
    for (const r in poids) nbFichesAvecMot[r] = (nbFichesAvecMot[r] || 0) + 1;
  }
  vocabulaire = Object.keys(nbFichesAvecMot);
}

// IDF : un mot présent dans peu de fiches est plus "parlant"
function idf(r) {
  return Math.log(1 + FICHES.length / nbFichesAvecMot[r]);
}


// ---------- 4 : corriger les fautes de frappe ----------
// distance entre deux mots = nombre de fautes pour passer de l'un à l'autre
// (lettre en trop, en moins, changée, ou deux lettres inversées comme "serpnet")
function distance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const d = [];
  for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
  for (let j = 0; j <= b.length; j++) { d[0][j] = j; }
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cout = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cout);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// trouve le mot connu le plus proche (ou null si aucun n'est assez proche)
function corriger(r) {
  if (nbFichesAvecMot[r]) return r;
  if (r.length < 5) return null;           // mots courts : trop de risques de se tromper
  const tolerance = r.length >= 8 ? 2 : 1;
  let meilleur = null, meilleureDistance = 99;
  for (const v of vocabulaire) {
    if (v[0] !== r[0]) continue;           // on suppose que la 1re lettre est juste
    const d = distance(r, v);
    if (d < meilleureDistance) { meilleureDistance = d; meilleur = v; }
  }
  return meilleureDistance <= tolerance ? meilleur : null;
}


// ---------- 5 et 6 : chercher et mesurer la confiance ----------
function chercher(question) {
  const debut = performance.now();
  const racines = motsUtiles(question);
  const reconnus = [];     // mots compris
  const corrections = [];  // fautes corrigées
  for (const r of racines) {
    const c = corriger(r);
    if (c === null) continue;
    if (c !== r) corrections.push(r + " → " + c);
    if (!reconnus.includes(c)) reconnus.push(c);
  }

  // score de chaque fiche
  const scores = index.map((poids, i) => {
    let s = 0;
    for (const r of reconnus) if (poids[r]) s += poids[r] * idf(r);
    return { fiche: FICHES[i], score: s };
  }).sort((a, b) => b.score - a.score);

  // confiance = part du score maximum possible atteinte par la meilleure fiche
  let scoreMax = 0;
  for (const r of reconnus) scoreMax += 3 * idf(r);
  const meilleur = scores[0];
  const ratio = scoreMax > 0 ? meilleur.score / scoreMax : 0;

  let confiance;
  if (meilleur.score === 0) confiance = "aucune";
  else if (ratio >= 0.5 && meilleur.score >= 2) confiance = "elevee";
  else if (ratio >= 0.25) confiance = "moyenne";
  else confiance = "faible";
  // deux fiches presque à égalité : on est moins sûr
  if (confiance === "elevee" && scores[1].score >= 0.9 * meilleur.score) confiance = "moyenne";
  // tout a été compris grâce à des corrections de fautes : on est moins sûr aussi
  if (confiance === "elevee" && corrections.length > 0 && corrections.length >= reconnus.length) confiance = "moyenne";

  return {
    meilleure: meilleur.fiche,
    autres: scores.slice(1, 4).filter(s => s.score > 0 && s.score >= 0.4 * meilleur.score).map(s => s.fiche),
    confiance: confiance,
    ratio: ratio,
    reconnus: reconnus,
    corrections: corrections,
    langue: devinerLangue(question),
    duree: performance.now() - debut,
  };
}

// La question est-elle en anglais ? (on compte les petits mots anglais)
function devinerLangue(question) {
  const mots = nettoyer(question).split(" ");
  const anglais = mots.filter(m => MOTS_ANGLAIS.has(m)).length;
  return anglais >= 1 && anglais / mots.length >= 0.2 ? "en" : "fr";
}


// =============================================================
//  INTERFACE DE L'ONGLET ASSISTANT
// =============================================================

let langueChoisie = "auto";      // "auto", "fr" ou "en"
let derniereReponse = null;      // pour la lecture à voix haute
const tempsDeReponse = [];       // pour les mesures

const TEXTES = {
  fr: { faire: "Que faire", eviter: "À ne pas faire", source: "Source", pourquoi: "Mots compris", corrige: "fautes corrigées",
        voirAussi: "Voir aussi", lire: "Lire à voix haute", sos: "Ouvrir le SOS", avertissement: "Ces fiches ne remplacent pas un médecin. En cas d'urgence grave, utilise le SOS.",
        confiance: { elevee: "Confiance élevée", moyenne: "Confiance moyenne : vérifie que c'est bien ta situation", faible: "Je ne suis pas sûr d'avoir compris", aucune: "Je n'ai pas trouvé de réponse" },
        nonCompris: "Question non comprise",
        pasCompris: "Je n'ai pas trouvé de fiche qui correspond. Essaie avec d'autres mots, ou choisis un sujet ci-dessous. En cas d'urgence, utilise le SOS.",
        peutEtre: "Tu cherches peut-être :" },
  en: { faire: "What to do", eviter: "Do not", source: "Source", pourquoi: "Understood words", corrige: "typos fixed",
        voirAussi: "See also", lire: "Read aloud", sos: "Open SOS", avertissement: "These guides do not replace a doctor. In a serious emergency, use SOS.",
        confiance: { elevee: "High confidence", moyenne: "Medium confidence: check this matches your situation", faible: "I am not sure I understood", aucune: "I found no answer" },
        nonCompris: "Question not understood",
        pasCompris: "I found no matching guide. Try other words, or pick a topic below. In an emergency, use SOS.",
        peutEtre: "Maybe you are looking for:" },
};

function choisirLangue(l) {
  langueChoisie = l;
  for (const b of document.querySelectorAll(".assistant-langue button")) {
    b.classList.toggle("actif", b.dataset.langue === l);
    b.setAttribute("aria-pressed", b.dataset.langue === l);
  }
  if (derniereReponse) afficherReponse(derniereReponse);
}

function poserQuestion(texte) {
  texte = (texte || document.getElementById("question").value).trim();
  if (texte === "") return false;
  document.getElementById("question").value = texte;
  const r = chercher(texte);
  r.question = texte;
  tempsDeReponse.push(r.duree);
  afficherReponse(r);
  majMesures();
  return false; // empêche le formulaire de recharger la page
}

// Ouvre directement une fiche (suggestions, conseils du moment)
function ouvrirFiche(id) {
  const fiche = FICHES.find(f => f.id === id);
  afficherReponse({ meilleure: fiche, autres: [], confiance: "elevee", reconnus: [], corrections: [], langue: "fr", duree: 0, directe: true });
}

function afficherReponse(r) {
  derniereReponse = r;
  const langue = langueChoisie === "auto" ? r.langue : langueChoisie;
  const t = TEXTES[langue];
  const bloc = document.getElementById("bloc-reponse");
  bloc.classList.remove("cache");

  // --- niveau de confiance (forme + couleur + texte) ---
  const formes = { elevee: forme("cercle", "#2ecc40"), moyenne: forme("carre", "orange"), faible: forme("triangle", "red"), aucune: forme("triangle", "red") };
  document.getElementById("r-confiance").innerHTML = formes[r.confiance] + " <span>" + t.confiance[r.confiance] + "</span>";
  document.getElementById("r-confiance").className = "r-confiance " + ({ elevee: "ok", moyenne: "attention", faible: "danger", aucune: "danger" })[r.confiance];

  const contenu = document.getElementById("r-contenu");
  const incertain = r.confiance === "faible" || r.confiance === "aucune";

  if (incertain) {
    // on préfère dire qu'on ne sait pas plutôt que donner une mauvaise réponse
    document.getElementById("r-titre").textContent = t.nonCompris;
    mascotteQuestionNonComprise(); // la mascotte propose de l'aide (mascotte.js)
    let html = "<p class='case-texte'>" + t.pasCompris + "</p><p class='petit'>" + t.peutEtre + "</p><div class='suggestions'>";
    const pistes = r.confiance === "faible" ? [r.meilleure].concat(r.autres) : FICHES.filter(f => f.urgence).slice(0, 4);
    for (const f of pistes) html += "<button class='puce' onclick=\"ouvrirFiche('" + f.id + "')\">" + f.titre[langue] + "</button>";
    html += "</div>";
    contenu.innerHTML = html;
  } else {
    const f = r.meilleure;
    document.getElementById("r-titre").textContent = f.titre[langue];
    let html = "<p class='case-texte'>" + f.resume[langue] + "</p>";
    html += "<h3 class='case-rubrique'>" + t.faire + "</h3><ol class='case-liste'>";
    for (const e of f.etapes[langue]) html += "<li>" + e + "</li>";
    html += "</ol><h3 class='case-rubrique'>" + t.eviter + "</h3><ul class='case-liste'>";
    for (const e of f.aEviter[langue]) html += "<li>" + e + "</li>";
    html += "</ul>";
    if (f.urgence) html += "<button class='bouton-sos-petit' onclick=\"afficherOnglet('outils')\">" + t.sos + "</button>";
    html += "<p class='petit'>" + t.source + " : " + f.source + "</p>";
    if (r.autres.length > 0) {
      html += "<p class='petit'>" + t.voirAussi + " :</p><div class='suggestions'>";
      for (const a of r.autres) html += "<button class='puce' onclick=\"ouvrirFiche('" + a.id + "')\">" + a.titre[langue] + "</button>";
      html += "</div>";
    }
    html += "<button class='meteo-bouton' onclick='lireReponse()'>" + t.lire + "</button>";
    contenu.innerHTML = html;
  }

  // --- explication : pourquoi cette réponse ---
  let pourquoi = "";
  if (!r.directe) {
    pourquoi = t.pourquoi + " : " + (r.reconnus.length ? r.reconnus.join(", ") : "aucun");
    if (r.corrections.length) pourquoi += " (" + t.corrige + " : " + r.corrections.join(", ") + ")";
    pourquoi += " — " + r.duree.toFixed(2) + " ms";
  }
  document.getElementById("r-pourquoi").textContent = pourquoi;
  document.getElementById("r-avertissement").textContent = t.avertissement;
  // on amène la réponse à l'écran (et le focus, pour les lecteurs d'écran et le clavier)
  const titre = document.getElementById("r-titre");
  titre.focus({ preventScroll: true });
  titre.scrollIntoView({ block: "start" });
  window.scrollBy(0, -80); // pour ne pas passer sous le rond QG
}


// ---------- Voix : lire la réponse (marche hors ligne avec les voix du téléphone) ----------
function lireReponse() {
  if (!("speechSynthesis" in window) || !derniereReponse) return;
  const langue = langueChoisie === "auto" ? derniereReponse.langue : langueChoisie;
  const f = derniereReponse.meilleure;
  const texte = f.titre[langue] + ". " + f.resume[langue] + " " + f.etapes[langue].join(" ");
  speechSynthesis.cancel();
  const phrase = new SpeechSynthesisUtterance(texte);
  phrase.lang = langue === "en" ? "en-US" : "fr-FR";
  speechSynthesis.speak(phrase);
}

// ---------- Voix : poser la question en parlant (selon le navigateur, peut demander internet) ----------
function ecouterQuestion() {
  const Reconnaissance = window.SpeechRecognition || window.webkitSpeechRecognition;
  const message = document.getElementById("message-micro");
  if (!Reconnaissance) {
    message.textContent = "La dictée vocale n'est pas disponible sur ce navigateur.";
    return;
  }
  const ecoute = new Reconnaissance();
  ecoute.lang = langueChoisie === "en" ? "en-US" : "fr-FR";
  message.textContent = "Je t'écoute…";
  ecoute.onresult = function (e) {
    message.textContent = "";
    poserQuestion(e.results[0][0].transcript);
  };
  ecoute.onerror = function (e) {
    message.textContent = e.error === "network"
      ? "La dictée vocale a besoin d'internet sur ce navigateur. Tape ta question à la place."
      : "Je n'ai pas entendu. Réessaie ou tape ta question.";
  };
  ecoute.start();
}


// ---------- "Pour maintenant" : l'assistant regarde le cockpit ----------
// règle : si telle case est orange ou rouge → telle fiche est utile
const REGLES = [
  { caseId: "temp", etats: ["attention", "danger"], fiche: "coup-de-chaleur" },
  { caseId: "pouls", etats: ["danger"], fiche: "coup-de-chaleur" },
  { caseId: "eau", etats: ["attention", "danger"], fiche: "deshydratation" },
  { caseId: "humidite", etats: ["attention", "danger"], fiche: "deshydratation" },
  { caseId: "uv", etats: ["danger"], fiche: "coup-de-soleil" },
  { caseId: "nuit", etats: ["attention", "danger"], fiche: "froid-nuit" },
  { caseId: "sable", etats: ["attention", "danger"], fiche: "tempete-sable" },
  { caseId: "ciel", etats: ["danger"], fiche: "orage-crue" },
  { caseId: "vigilance-sante", etats: ["attention", "danger"], fiche: "vigilance-fatigue" },
  { caseId: "activite", etats: ["danger"], fiche: "malaise" },
  { caseId: "ch2019", etats: ["danger"], fiche: "morsure-serpent" },
  { caseId: "bat-tel", etats: ["attention", "danger"], fiche: "batterie-telephone" },
  { caseId: "gps-precision", etats: ["danger"], fiche: "orientation-sans-gps" },
  { caseId: "dist-camp", etats: ["danger"], fiche: "perdu" },
];

function majConseilsDuMoment() {
  const zone = document.getElementById("conseils-maintenant");
  const dejaVues = new Set();
  let html = "";
  for (const regle of REGLES) {
    const etat = etatCase(regle.caseId);
    if (!regle.etats.includes(etat) || dejaVues.has(regle.fiche)) continue;
    dejaVues.add(regle.fiche);
    const fiche = FICHES.find(f => f.id === regle.fiche);
    html += "<li class='jour " + etat + "'><button class='lien-fiche' onclick=\"ouvrirFiche('" + fiche.id + "')\">"
          + "<span class='j-label'>" + fiche.titre.fr + "</span><span class='j-statut'>car : " + INFOS_CASES[regle.caseId].titre + "</span></button></li>";
  }
  zone.innerHTML = html || "<li class='separateur'>Rien d'urgent dans le cockpit pour l'instant.</li>";
}


// ---------- Mesures de frugalité (affichées dans l'onglet) ----------
function majMesures() {
  // taille de la base de connaissances
  const tailleBase = new Blob([JSON.stringify(FICHES)]).size;
  document.getElementById("m-base").textContent = (tailleBase / 1024).toFixed(0);

  // temps de réponse moyen
  if (tempsDeReponse.length > 0) {
    const moyenne = tempsDeReponse.reduce((a, b) => a + b, 0) / tempsDeReponse.length;
    document.getElementById("m-temps").textContent = moyenne < 1 ? moyenne.toFixed(2) : moyenne.toFixed(1);
  }
  colorer("m-temps", "ok");
  colorer("m-base", "ok");

  // mémoire utilisée par la page (Chrome seulement)
  if (performance.memory) {
    document.getElementById("m-memoire").textContent = (performance.memory.usedJSHeapSize / 1048576).toFixed(1);
    colorer("m-memoire", "ok");
  } else {
    document.getElementById("m-memoire-texte").textContent = "non mesurable";
  }

  // hors ligne : le service worker garde l'appli en mémoire
  const actif = "serviceWorker" in navigator && navigator.serviceWorker.controller;
  document.getElementById("m-horsligne").innerHTML = actif ? forme("cercle", "#2ecc40") : forme("anneau", "#aaa");
  document.getElementById("m-horsligne-texte").textContent = actif ? "prêt" : "pas activé";
  colorer("m-horsligne", actif ? "ok" : "attention");

  // fichiers servis depuis le cache (= sans réseau) au chargement de la page
  const ressources = performance.getEntriesByType("navigation").concat(performance.getEntriesByType("resource"));
  let total = 0, depuisCache = 0, octetsEvites = 0;
  for (const r of ressources) {
    if (!r.decodedBodySize) continue;
    total++;
    if (r.transferSize === 0) { depuisCache++; octetsEvites += r.decodedBodySize; }
  }
  document.getElementById("m-details").textContent =
    "Base de connaissances : " + FICHES.length + " fiches, " + (tailleBase / 1024).toFixed(1) + " Ko. "
    + "Questions posées : " + tempsDeReponse.length + ". "
    + "Fichiers chargés sans réseau : " + depuisCache + " sur " + total
    + (octetsEvites ? " (" + (octetsEvites / 1024).toFixed(0) + " Ko économisés)" : "") + ".";
}


// ---------- Démarrage ----------
const debutIndex = performance.now();
construireIndex();
const dureeIndex = performance.now() - debutIndex;

// les sujets proposés au départ
(function afficherSuggestions() {
  const ids = ["morsure-serpent", "coup-de-chaleur", "perdu", "tempete-sable", "deshydratation", "signaler-secours"];
  let html = "";
  for (const id of ids) html += "<button class='puce' onclick=\"ouvrirFiche('" + id + "')\">" + FICHES.find(f => f.id === id).titre.fr + "</button>";
  document.getElementById("suggestions").innerHTML = html;
})();

majConseilsDuMoment();
setInterval(majConseilsDuMoment, 5000);
setTimeout(majMesures, 1500);

// ---------- Hors ligne : on installe le service worker (sw.js) ----------
// (il ne marche que si l'appli est ouverte depuis un site http(s), pas depuis un fichier)
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").then(() => setTimeout(majMesures, 1500)).catch(() => {});
}
