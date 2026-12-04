// =============================================================
//  ASSISTANT VOCAL
//  On appuie sur le micro (en haut à droite), on parle, et l'appli
//  fait l'action toute seule puis répond à voix haute.
//
//  Exemples de commandes :
//   - "Envoie un message au QG : je rentre au camp"
//   - "Dis au QG que tout va bien"
//   - "SOS" / "Au secours"          (SOS envoyé après 5 s, sauf si on annule)
//   - "Quel temps fait-il ?"        - "Où est le camp ?"
//   - "J'ai bu un litre"            - "Comment je vais ?"
//   - "Allume la lampe"             - "Ouvre les tâches"
//   - "Lance un test de vigilance"  - "Qu'est-ce que tu sais faire ?"
//   - toute autre phrase → l'assistant de survie cherche une fiche
//
//  Si le navigateur n'a pas la reconnaissance vocale, on peut taper
//  la commande : elle est comprise de la même façon.
// =============================================================

const Reconnaissance = window.SpeechRecognition || window.webkitSpeechRecognition;
let ecouteEnCours = null;      // l'écoute en cours (pour pouvoir l'arrêter)
let attenteMessageQG = false;  // on a demandé "Qu'est-ce que je dis au QG ?"
let minuteurSOSVocal = null;   // compte à rebours avant l'envoi du SOS

// ---------- Parler (synthèse vocale : marche hors ligne avec les voix du téléphone) ----------
function dire(texte, ensuite) {
  document.getElementById("voix-reponse").textContent = texte;
  if (!("speechSynthesis" in window)) { if (ensuite) ensuite(); return; }
  speechSynthesis.cancel();
  const phrase = new SpeechSynthesisUtterance(texte);
  phrase.lang = "fr-FR";
  if (ensuite) phrase.onend = ensuite;
  speechSynthesis.speak(phrase);
}

// ---------- Ouvrir / fermer le panneau vocal ----------
function ouvrirPanneauVoix() {
  document.getElementById("panneau-voix").classList.remove("cache");
}
function fermerPanneauVoix() {
  arreterEcoute();
  annulerSOSVocal(false);
  attenteMessageQG = false;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  document.getElementById("panneau-voix").classList.add("cache");
}

// ---------- Écouter ----------
function ecouterCommande() {
  ouvrirPanneauVoix();
  const etat = document.getElementById("voix-etat");
  if (!Reconnaissance) {
    etat.textContent = "Ce navigateur ne reconnaît pas la voix. Écris ta commande ci-dessous.";
    document.getElementById("voix-texte").focus();
    return;
  }
  arreterEcoute();
  if ("speechSynthesis" in window) speechSynthesis.cancel();

  const ecoute = new Reconnaissance();
  ecoute.lang = "fr-FR";
  ecoute.interimResults = true;   // on affiche les mots pendant qu'on parle
  ecouteEnCours = ecoute;
  document.getElementById("bouton-voix").classList.add("ecoute");
  etat.textContent = attenteMessageQG ? "Je t'écoute : dis ton message pour le QG…" : "Je t'écoute…";

  ecoute.onresult = function (e) {
    const resultat = e.results[e.results.length - 1];
    document.getElementById("voix-entendu").textContent = "Tu as dit : « " + resultat[0].transcript + " »";
    if (resultat.isFinal) executerCommande(resultat[0].transcript);
  };
  ecoute.onerror = function (e) {
    const messages = {
      "network": "La reconnaissance vocale a besoin d'internet sur ce navigateur. Écris ta commande ci-dessous.",
      "not-allowed": "Le micro est refusé. Autorise-le dans les réglages du navigateur, ou écris ta commande.",
      "no-speech": "Je n'ai rien entendu. Appuie sur « Parler » et réessaie.",
    };
    etat.textContent = messages[e.error] || "Je n'ai pas compris. Réessaie ou écris ta commande.";
  };
  ecoute.onend = function () {
    document.getElementById("bouton-voix").classList.remove("ecoute");
    ecouteEnCours = null;
  };
  ecoute.start();
}

function arreterEcoute() {
  if (ecouteEnCours) { try { ecouteEnCours.abort(); } catch (e) {} }
  ecouteEnCours = null;
  document.getElementById("bouton-voix").classList.remove("ecoute");
}

// Commande tapée au clavier (même traitement que la voix)
function commandeTapee() {
  const champ = document.getElementById("voix-texte");
  const texte = champ.value.trim();
  if (texte === "") return false;
  champ.value = "";
  document.getElementById("voix-entendu").textContent = "Tu as écrit : « " + texte + " »";
  executerCommande(texte);
  return false; // empêche le formulaire de recharger la page
}


// =============================================================
//  COMPRENDRE LA COMMANDE ET L'EXÉCUTER
// =============================================================

// Enlève le début d'une phrase ("que", ":", ",") pour garder le vrai message
function nettoyerDebut(texte) {
  return texte.replace(/^[\s:,.\-]+/, "").replace(/^(que |qu'|qu’|de |d'|d’|pour lui dire |pour dire )/i, "").trim();
}

// "0,5 litre", "1 litre", "2,5 litres" (en français : pluriel à partir de 2)
function texteLitres(n) {
  return String(n).replace(".", ",") + (n >= 2 ? " litres" : " litre");
}

// Une majuscule au début, un point à la fin
function enPhrase(texte) {
  texte = texte.trim();
  if (texte === "") return texte;
  texte = texte.charAt(0).toUpperCase() + texte.slice(1);
  return /[.!?]$/.test(texte) ? texte : texte + ".";
}

function executerCommande(phrase) {
  const t = nettoyer(phrase); // minuscules, sans accents (fonction de assistant.js)
  document.getElementById("voix-etat").textContent = "";

  // On attendait le contenu d'un message pour le QG
  if (attenteMessageQG) {
    attenteMessageQG = false;
    if (/^(annule|laisse tomber|rien)/.test(t)) { dire("D'accord, je n'envoie rien."); return; }
    envoyerMessageVocal(phrase);
    return;
  }

  // Annuler un SOS vocal en cours
  if (minuteurSOSVocal && /(annule|stop|arrete|non|fausse alerte)/.test(t)) {
    annulerSOSVocal(true);
    return;
  }

  // 1. SOS (en premier : c'est le plus important)
  if (/\b(sos|au secours|a l aide|appelle les secours|urgence vitale|mayday|help me)\b/.test(t)) {
    lancerSOSVocal();
    return;
  }

  // 2. Message au QG : "envoie un message au QG : ...", "dis au QG que ...", "préviens le QG que ..."
  if (/\b(qg|quartier general|base|hq)\b/.test(t) && /\b(envoie|envoyer|envoi|dis|dire|previens|prevenir|transmets|ecris|message|note|send|tell)\b/.test(t)) {
    // le message = ce qui vient après "QG" dans la phrase d'origine (on garde les accents)
    const position = phrase.search(/\b(qg|quartier g[ée]n[ée]ral|base|hq)\b/i);
    const motTrouve = phrase.slice(position).match(/^(qg|quartier g[ée]n[ée]ral|base|hq)/i);
    const contenu = nettoyerDebut(phrase.slice(position + (motTrouve ? motTrouve[0].length : 2)));
    if (contenu.length < 2) {
      attenteMessageQG = true;
      dire("Qu'est-ce que je dis au QG ?", () => ecouterSiPossible());
    } else {
      envoyerMessageVocal(contenu);
    }
    return;
  }

  // 3. Météo
  if (/\b(meteo|quel temps|temps qu il fait|temperature|il fait chaud|weather)\b/.test(t)) {
    afficherOnglet("cockpit");
    const temp = document.getElementById("temp").textContent;
    const humidite = document.getElementById("humidite").textContent;
    const vent = document.getElementById("vent").textContent;
    if (temp === "--") { dire("Je n'ai pas encore la météo."); return; }
    dire("Il fait " + temp + " degrés, " + humidite + " pour cent d'humidité, et le vent souffle à " + vent + " kilomètres heure. "
      + document.getElementById("conseil-temps").textContent);
    return;
  }

  // 4. Où est le camp / où suis-je
  if (/\b(ou est le camp|direction du camp|retourner au camp|chemin du camp|ou suis je|ou je suis|helisurface|where is the camp)\b/.test(t)) {
    afficherOnglet("outils");
    majOutils();
    dire(document.getElementById("texte-direction").textContent + " " + document.getElementById("conseil-position").textContent);
    return;
  }

  // 5. Eau bue : "j'ai bu un litre", "j'ai bu un demi-litre", "j'ai bu de l'eau"
  if (/\b(j ai bu|je viens de boire|j ai pris de l eau)\b/.test(t)) {
    let fois = 1; // 1 fois = 0,5 L
    if (/\b(deux litres|2 litres|2 l)\b/.test(t)) fois = 4;
    else if (/\b(un litre et demi|1 5 litre|1 5 l)\b/.test(t)) fois = 3;
    else if (/\b(un litre|1 litre|1 l)\b/.test(t)) fois = 2;
    for (let i = 0; i < fois; i++) boire();
    dire("C'est noté. Tu as bu " + texteLitres(eauBue) + " aujourd'hui.");
    return;
  }

  // 6. Santé
  if (/\b(comment je vais|ma sante|mon pouls|suis je en forme|how am i)\b/.test(t)) {
    dire("Ton pouls est à " + pouls + " battements par minute. Tu as bu " + texteLitres(eauBue) + ". "
      + document.getElementById("conseil-sante").textContent);
    return;
  }

  // 7. Lampe
  if (/\b(lampe|lumiere|torche|eclaire)\b/.test(t)) {
    allumerLampe();
    dire("Lampe allumée. Touche l'écran pour l'éteindre.");
    return;
  }

  // 8. Test de vigilance
  if (/\b(test de vigilance|test de reflexe|teste mes reflexes|vigilance)\b/.test(t) && /\b(lance|fais|commence|demarre|teste)\b/.test(t)) {
    afficherOnglet("vigilance");
    dire("Test de vigilance : touche le rond dès qu'il devient vert.", () => lancerTest());
    return;
  }

  // 9. Ouvrir un onglet : "ouvre les tâches", "va dans les outils"
  // mot entendu → [onglet à ouvrir, comment le dire]
  const onglets = {
    cockpit: ["cockpit", "le cockpit"], assistant: ["assistant", "l'assistant"], tache: ["taches", "les tâches"],
    sortie: ["sortie", "la sortie"], vigilance: ["vigilance", "la vigilance"], outil: ["outils", "les outils"],
    boussole: ["outils", "la boussole"], qg: ["qg", "le QG"],
  };
  if (/\b(ouvre|ouvrir|affiche|montre|va dans|va sur|aller)\b/.test(t)) {
    for (const mot in onglets) {
      if (t.includes(mot)) {
        afficherOnglet(onglets[mot][0]);
        dire("J'ouvre " + onglets[mot][1] + ".");
        return;
      }
    }
  }

  // 10. Aide
  if (/\b(aide moi a utiliser|que sais tu faire|qu est ce que tu sais faire|que peux tu faire|commandes|help)\b/.test(t)) {
    dire("Tu peux me dire par exemple : envoie un message au QG, SOS, quel temps fait-il, où est le camp, "
      + "j'ai bu un litre, comment je vais, allume la lampe, ou me poser une question de survie.");
    return;
  }

  // 11. Sinon : l'assistant de survie cherche une fiche
  const r = chercher(phrase);
  if (r.confiance === "elevee" || r.confiance === "moyenne") {
    afficherOnglet("assistant");
    r.question = phrase;
    afficherReponse(r);
    const f = r.meilleure;
    const langue = r.langue;
    dire(f.titre[langue] + ". " + f.resume[langue] + " " + f.etapes[langue].slice(0, 3).join(" ")
      + (r.confiance === "moyenne" ? " Je ne suis pas complètement sûr : vérifie la fiche à l'écran." : ""));
  } else {
    dire("Je n'ai pas compris. Tu peux dire par exemple : envoie un message au QG, SOS, ou quel temps fait-il.");
  }
}

// Relance l'écoute après une question de l'appli (si le micro est disponible)
function ecouterSiPossible() {
  if (Reconnaissance) ecouterCommande();
  else document.getElementById("voix-etat").textContent = "Écris ton message pour le QG ci-dessous.";
}

// ---------- Envoyer un message au QG (utilise la messagerie, partie 12 de app.js) ----------
function envoyerMessageVocal(contenu) {
  const message = enPhrase(contenu).slice(0, 300);
  document.getElementById("note-qg").value = message;
  envoyerNote();
  const note = notesQG[notesQG.length - 1];
  const suite = note.statut === "en attente du réseau"
    ? " Pas de réseau : il partira dès que le réseau revient."
    : "";
  dire("Message envoyé au QG : " + message + suite);
}

// ---------- SOS vocal : 5 secondes pour annuler (en cas de mauvaise compréhension) ----------
function lancerSOSVocal() {
  let reste = 5;
  const etat = document.getElementById("voix-etat");
  document.getElementById("voix-annuler-sos").classList.remove("cache");
  etat.textContent = "SOS dans " + reste + " secondes…";
  dire("J'envoie un SOS dans 5 secondes. Dis annuler pour arrêter.", () => ecouterSiPossible());
  clearInterval(minuteurSOSVocal);
  minuteurSOSVocal = setInterval(function () {
    reste--;
    etat.textContent = "SOS dans " + reste + " secondes…";
    if (reste <= 0) {
      clearInterval(minuteurSOSVocal);
      minuteurSOSVocal = null;
      document.getElementById("voix-annuler-sos").classList.add("cache");
      arreterEcoute();
      etat.textContent = "SOS envoyé.";
      lancerSOS(); // le même SOS que le bouton : écran en morse + envoi au QG
      // on ne cache pas l'écran morse : c'est un vrai SOS
    }
  }, 1000);
}

function annulerSOSVocal(parler) {
  if (!minuteurSOSVocal) return;
  clearInterval(minuteurSOSVocal);
  minuteurSOSVocal = null;
  document.getElementById("voix-annuler-sos").classList.add("cache");
  document.getElementById("voix-etat").textContent = "SOS annulé.";
  if (parler) dire("D'accord, j'annule le SOS.");
}
