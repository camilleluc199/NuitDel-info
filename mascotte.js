// =============================================================
//  LA MASCOTTE : réglages, niveau de parole et réactions au contexte
//  (défi « mascotte d'interface »)
//
//  - 4 niveaux, gardés dans le téléphone (localStorage) :
//      0 Muette   : seulement les urgences vitales
//      1 Discrète : + les alertes de danger et les rappels importants
//      2 Normale  : + les conseils, encouragements, questions d'inactivité
//      3 Clippy   : elle commente TOUT (pour comparer avec le réglage sobre)
//  - « Réduire » : les messages restent, mais sans les dessins du serpent.
//  - Bouton « Moins souvent » dans chaque bulle : baisse d'un niveau.
//
//  Chargé AVANT app.js (app.js l'utilise pour savoir s'il peut parler).
// =============================================================

const NIVEAUX_MASCOTTE = [
  { nom: "Muette", desc: "Seulement les urgences vitales : SOS, pouls dangereux, pas de réponse au test." },
  { nom: "Discrète", desc: "Les alertes de danger et les rappels importants (boire, résultat du test de réflexes)." },
  { nom: "Normale", desc: "En plus : un conseil la 1re fois que tu ouvres un onglet, les encouragements, l'aide quand une question n'est pas comprise, et « tout va bien ? » si tu ne touches plus l'appli." },
  { nom: "Mode Clippy", desc: "Elle commente absolument tout, à chaque onglet et pendant que tu écris. Pour comparer… et vite revenir à Normale !" },
];
// importance d'une intervention : elle s'affiche si importance <= niveau choisi
const URGENCE = 0, IMPORTANT = 1, CONSEIL = 2, BAVARD = 3;

let niveauMascotte = Number(localStorage.getItem("mascotteNiveau") ?? 2);
let mascotteReduite = localStorage.getItem("mascotteReduite") === "oui";

function mascottePeut(importance) {
  return importance <= niveauMascotte;
}

// ---------- Le panneau de réglage ----------
function ouvrirReglageMascotte() {
  document.getElementById("mascotte-niveau").value = niveauMascotte;
  document.getElementById("mascotte-reduite").checked = mascotteReduite;
  majReglageMascotte();
  document.getElementById("panneau-mascotte").classList.remove("cache");
  document.getElementById("mascotte-niveau").focus();
}
function fermerReglageMascotte() {
  document.getElementById("panneau-mascotte").classList.add("cache");
  document.getElementById("bouton-mascotte").focus();
}
function changerNiveauMascotte(valeur) {
  niveauMascotte = Number(valeur);
  localStorage.setItem("mascotteNiveau", niveauMascotte);
  majReglageMascotte();
}
function changerReduiteMascotte(oui) {
  mascotteReduite = oui;
  localStorage.setItem("mascotteReduite", oui ? "oui" : "non");
  majReglageMascotte();
}
function majReglageMascotte() {
  const n = NIVEAUX_MASCOTTE[niveauMascotte];
  const curseur = document.getElementById("mascotte-niveau");
  curseur.setAttribute("aria-valuetext", n.nom);
  document.getElementById("mascotte-niveau-nom").textContent = n.nom;
  document.getElementById("mascotte-niveau-desc").textContent = n.desc;
  document.body.classList.toggle("mascotte-reduite", mascotteReduite);
  document.body.classList.toggle("mode-clippy", niveauMascotte === 3);
  const bouton = document.getElementById("bouton-mascotte");
  bouton.setAttribute("aria-label", "Réglages de la mascotte (niveau : " + n.nom + (mascotteReduite ? ", réduite" : "") + ")");
  bouton.dataset.niveau = niveauMascotte;
}
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !document.getElementById("panneau-mascotte").classList.contains("cache")) fermerReglageMascotte();
});

// ---------- La mascotte parle (sans prévenir le QG, sans bip) ----------
let minuteurParole = null;
function parlerMascotte(texte, importance, options) {
  if (!mascottePeut(importance)) return false;
  options = options || {};
  const notif = document.getElementById("bandeau-alerte");
  // on ne cache jamais une vraie alerte avec un conseil
  if (!notif.classList.contains("cache") && notif.dataset.source === "alerte") return false;
  notif.dataset.source = "mascotte";
  document.getElementById("notif-texte").textContent = texte;
  document.getElementById("notif-serpent").innerHTML = dessinSerpent(options.accessoire || "");
  const action = document.getElementById("notif-action");
  if (options.action) {
    action.textContent = options.action.texte;
    action.onclick = function () { fermerNotif(); options.action.faire(); };
    action.classList.remove("cache");
  } else {
    action.classList.add("cache");
  }
  notif.classList.remove("urgent");
  notif.style.transform = "";
  notif.style.opacity = "";
  notif.classList.remove("cache");
  clearTimeout(minuteurNotif);
  minuteurNotif = setTimeout(fermerNotif, options.action ? 12000 : 8000);
  return true;
}

// « Moins souvent » : on baisse d'un niveau, et on le dit
function mascotteMoinsSouvent() {
  if (niveauMascotte > 0) changerNiveauMascotte(niveauMascotte - 1);
  document.getElementById("notif-texte").textContent = "D'accord, je parlerai moins : niveau « "
    + NIVEAUX_MASCOTTE[niveauMascotte].nom + " ». Tu peux changer ça avec le petit serpent en haut.";
  document.getElementById("notif-action").classList.add("cache");
  clearTimeout(minuteurNotif);
  minuteurNotif = setTimeout(fermerNotif, 5000);
}

// ---------- Réaction 1 : arrivée sur un onglet ----------
// Normale : un vrai conseil, la 1re fois seulement. Clippy : un commentaire à chaque fois.
const ASTUCES_ONGLETS = {
  cockpit: "Touche le petit « i » d'une case : je t'explique la situation et quoi faire maintenant.",
  assistant: "Pose ta question avec tes mots, même sans internet. Les fautes de frappe ne me font pas peur.",
  taches: "Coche une tâche dès qu'elle est faite : je préviens le QG, et tu gagnes 2 jetons.",
  sortie: "Indique la durée et la difficulté, puis « Calculer le paquetage » : je vérifie l'eau et les batteries pour toi.",
  vigilance: "Touche le rond dès qu'il devient vert. Si tu es plus lent que d'habitude, je te le dirai.",
  outils: "La flèche orange de la boussole montre le camp, même sans GPS ni internet.",
  qg: "Tout ce que tu envoies au QG est ici. Sans réseau, les messages attendent et partent plus tard.",
  "info-intox": "Une rumeur au camp ? Colle-la ici : je t'aide à repérer ce qui est fiable et ce qui ne l'est pas.",
};
const BAVARDAGES_ONGLETS = {
  cockpit: "Il semble que tu regardes le cockpit ! Veux-tu que je t'explique ce qu'est un cockpit ?",
  assistant: "Oh, tu vas poser une question ? J'ADORE les questions ! Veux-tu de l'aide pour poser une question ?",
  taches: "Une liste de tâches ! Veux-tu de l'aide pour lire une liste ?",
  sortie: "Tu prépares une sortie ? Conseil : pour sortir, passe par la porte. Avec de l'eau.",
  vigilance: "Tu bluffes ou quoi ? Je te regarde. Je te regarde toujours.",
  outils: "Une boussole ! Le nord est… par là ! Ou par là ? Veux-tu de l'aide ?",
  qg: "Le QG ! Tu veux que je leur dise bonjour ? Je peux leur dire bonjour. Bonjour le QG !",
  "info-intox": "Il semble que tu doutes d'une info. Moi, je ne doute jamais. Sauf quand je bluffe.",
  jeux: "Encore toi ! Tu as vu mes cartes ? J'ai un brelan. Ou pas. Je bluffe peut-être.",
};
let astucesVues = JSON.parse(localStorage.getItem("mascotteAstucesVues") || "[]");

function mascotteArriveeOnglet(nom) {
  if (niveauMascotte === 3 && BAVARDAGES_ONGLETS[nom]) {
    parlerMascotte(BAVARDAGES_ONGLETS[nom], BAVARD, { accessoire: "exclamation" });
    return;
  }
  if (!ASTUCES_ONGLETS[nom] || astucesVues.includes(nom)) return;
  if (parlerMascotte(ASTUCES_ONGLETS[nom], CONSEIL)) {
    astucesVues.push(nom);
    localStorage.setItem("mascotteAstucesVues", JSON.stringify(astucesVues));
  }
}

// ---------- Réaction 2 : question non comprise (blocage de saisie) ----------
function mascotteQuestionNonComprise() {
  parlerMascotte("Je n'ai pas compris ta question. Essaie avec des mots simples, comme « soif », « perdu » ou « mordu ».", CONSEIL, {
    action: { texte: "Voir les sujets fréquents", faire: function () {
      const premier = document.querySelector("#suggestions button");
      document.getElementById("suggestions").scrollIntoView({ block: "center" });
      if (premier) premier.focus();
    } },
  });
}

// ---------- Réaction 3 : inactivité prolongée ----------
// Normale : après 5 minutes sans toucher l'appli. Clippy : après 1 minute.
const MINUTES_INACTIVITE = { 2: 5, 3: 1 };
let derniereActivite = Date.now();
let inactiviteSignalee = false;
for (const evenement of ["pointerdown", "keydown", "scroll", "touchstart"]) {
  window.addEventListener(evenement, function () { derniereActivite = Date.now(); inactiviteSignalee = false; }, { passive: true });
}
setInterval(function () {
  const minutes = MINUTES_INACTIVITE[niveauMascotte];
  if (!minutes || inactiviteSignalee) return;
  if (Date.now() - derniereActivite < minutes * 60000) return;
  inactiviteSignalee = true;
  parlerMascotte("Tu es toujours là ? Si tu te sens fatigué, un test de réflexes prend 10 secondes.", CONSEIL, {
    accessoire: "sommeil",
    action: { texte: "Faire le test", faire: function () { afficherOnglet("vigilance"); lancerTest(); } },
  });
}, 15000);

// ---------- Mode Clippy : il commente même pendant que tu écris ----------
let dernierBavardageSaisie = 0;
document.getElementById("question").addEventListener("input", function () {
  if (niveauMascotte < 3 || Date.now() - dernierBavardageSaisie < 20000) return;
  dernierBavardageSaisie = Date.now();
  parlerMascotte("Il semble que tu écris une question ! Veux-tu de l'aide pour écrire une question ?", BAVARD, { accessoire: "exclamation" });
});

// ---------- Démarrage ----------
majReglageMascotte();
// le conseil du cockpit, un peu après l'ouverture de l'appli (s'il n'y a pas d'alerte)
setTimeout(function () { mascotteArriveeOnglet("cockpit"); }, 4000);
