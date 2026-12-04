// =============================================================
//  « VRAI OU BLUFF ? » : le croupier de survie (défi casino)
//
//  Le serpent-croupier affirme une règle de survie. L'explorateur
//  mise ses jetons : « Vrai » ou « Bluff ! ».
//
//  L'IA du croupier (frugale, hors ligne, explicable) :
//   1. regarde le cockpit (mêmes règles que l'assistant, REGLES) :
//      s'il fait trop chaud, elle parle de chaleur ;
//   2. retient tes erreurs par thème et te repose les thèmes mal connus
//      (maîtrise estimée avec la règle de Laplace : (bonnes+1)/(total+2)) ;
//   3. joue contre toi : si tu réponds souvent « Vrai », elle bluffe plus ;
//   4. tire sa carte à la roulette (tirage pondéré par ces scores)
//      et explique pourquoi elle l'a choisie.
//
//  Les jetons ne s'achètent pas (aucun argent réel) : on les gagne
//  en prenant soin de soi (boire, tâches, test de vigilance, départ préparé).
//
//  Chargé après connaissances.js, app.js et assistant.js.
// =============================================================

// ---------- Les cartes du croupier ----------
// fiche : la fiche de l'assistant qui explique la réponse
// vrai  : true = l'affirmation est vraie, false = c'est un bluff
const AFFIRMATIONS = [
  { fiche: "morsure-serpent", vrai: false, texte: "Après une morsure de serpent, il faut aspirer le venin.", explication: "Aspirer ou inciser n'enlève pas le venin et abîme la plaie. Immobilise le membre et envoie un SOS." },
  { fiche: "morsure-serpent", vrai: true, texte: "Après une morsure de serpent, il faut bouger le moins possible.", explication: "L'effort fait circuler le venin plus vite : reste calme et immobile." },
  { fiche: "morsure-serpent", vrai: false, texte: "Un garrot bien serré empêche le venin de monter.", explication: "Le garrot est à éviter. Enlève plutôt ce qui serre (bagues, montre) et immobilise le membre." },
  { fiche: "piqure-scorpion", vrai: true, texte: "La plupart des piqûres de scorpion sont douloureuses mais pas mortelles.", explication: "Mais surveille les signes graves (difficulté à respirer, sueurs, malaise) : dans ce cas, SOS." },
  { fiche: "piqure-scorpion", vrai: false, texte: "Une piqûre de scorpion se soigne en posant un garrot.", explication: "Pas de garrot : nettoie, mets une compresse froide et reste au repos." },
  { fiche: "coup-de-chaleur", vrai: false, texte: "En plein coup de chaleur, mieux vaut continuer à marcher pour arriver vite au camp.", explication: "Il faut arrêter tout effort et se mettre à l'ombre tout de suite." },
  { fiche: "coup-de-chaleur", vrai: true, texte: "Peau brûlante et sèche avec de la confusion : c'est une urgence, il faut un SOS.", explication: "Ce sont les signes d'un coup de chaleur grave." },
  { fiche: "coup-de-chaleur", vrai: false, texte: "Un petit verre d'alcool aide le corps à supporter la chaleur.", explication: "L'alcool déshydrate : à éviter complètement dans le désert." },
  { fiche: "deshydratation", vrai: false, texte: "Dans le désert, il suffit de boire quand on a soif.", explication: "La soif arrive trop tard : bois régulièrement par petites gorgées, même sans soif." },
  { fiche: "deshydratation", vrai: true, texte: "Une urine foncée est un signe de manque d'eau.", explication: "Avec le mal de tête, la fatigue et la bouche sèche, c'est un signal d'alerte." },
  { fiche: "deshydratation", vrai: false, texte: "Pour tenir plus longtemps, il faut économiser son eau en buvant moins.", explication: "Mieux vaut limiter l'effort et la transpiration que boire moins que nécessaire." },
  { fiche: "coup-de-soleil", vrai: true, texte: "Avec des UV très forts, il faut remettre de la crème solaire toutes les 2 heures.", explication: "Et couvrir la peau : manches longues et chapeau à bord large." },
  { fiche: "coup-de-soleil", vrai: false, texte: "Il faut percer les cloques d'un coup de soleil pour guérir plus vite.", explication: "Ne perce pas les cloques : elles protègent la peau en dessous." },
  { fiche: "coup-de-soleil", vrai: true, texte: "Les lunettes de soleil protègent les yeux de la réverbération sur le sable.", explication: "Le sable renvoie beaucoup de lumière : les yeux souffrent vite sans protection." },
  { fiche: "froid-nuit", vrai: false, texte: "Dans le désert, il fait chaud aussi la nuit : pas besoin de vêtements chauds.", explication: "La température peut chuter fortement la nuit : prévois des couches de vêtements secs." },
  { fiche: "froid-nuit", vrai: true, texte: "La nuit, il vaut mieux s'isoler du sol que dormir directement sur le sable.", explication: "Le sol froid vole la chaleur du corps : un tapis ou un sac isole." },
  { fiche: "froid-nuit", vrai: true, texte: "Garder les batteries au chaud contre soi la nuit les aide à tenir.", explication: "Le froid fait baisser la charge disponible des batteries." },
  { fiche: "tempete-sable", vrai: false, texte: "Pendant une tempête de sable, il faut marcher vite pour en sortir.", explication: "Sans visibilité, on se perd : arrête-toi, abrite-toi et attends que ça passe." },
  { fiche: "tempete-sable", vrai: true, texte: "Avant que la visibilité baisse, il faut noter sa direction avec la boussole.", explication: "Après, tous les repères disparaissent." },
  { fiche: "orage-crue", vrai: false, texte: "Un lit de rivière à sec est un bon endroit pour camper à l'abri du vent.", explication: "Un orage, même lointain, peut le remplir en quelques minutes." },
  { fiche: "orage-crue", vrai: true, texte: "Un orage qui tombe loin peut quand même inonder la vallée où tu es.", explication: "L'eau descend les lits de rivière à sec très vite." },
  { fiche: "orage-crue", vrai: false, texte: "Pendant la foudre, le plus sûr est de monter sur le sommet le plus haut.", explication: "Monte plus haut que les fonds de vallée, mais jamais sur un sommet isolé." },
  { fiche: "perdu", vrai: false, texte: "Quand on est perdu, il faut marcher au hasard pour trouver un repère.", explication: "On s'épuise : arrête-toi à l'ombre et utilise la boussole de l'onglet Outils." },
  { fiche: "perdu", vrai: true, texte: "Quand on est perdu, la première chose à faire est de s'arrêter à l'ombre.", explication: "S'arrêter évite de s'épuiser et laisse le temps de réfléchir." },
  { fiche: "orientation-sans-gps", vrai: true, texte: "En Namibie (hémisphère sud), à midi le soleil est au nord.", explication: "Dans l'hémisphère sud, le soleil de midi indique le nord." },
  { fiche: "orientation-sans-gps", vrai: false, texte: "Une dune est un bon repère pour retrouver son chemin.", explication: "Les dunes bougent avec le vent : choisis plutôt un rocher ou un relief." },
  { fiche: "signaler-secours", vrai: true, texte: "Le signal de détresse universel, c'est 3 signaux répétés : 3 flashs ou 3 coups de sifflet.", explication: "C'est un code compris partout." },
  { fiche: "signaler-secours", vrai: false, texte: "Après avoir envoyé un SOS, il faut partir à la rencontre des secours.", explication: "Reste à l'endroit signalé au QG, sinon les secours ne te trouveront pas." },
  { fiche: "signaler-secours", vrai: true, texte: "Sans réseau, le SOS de l'appli attend et part dès le retour du réseau.", explication: "Il est gardé dans la file d'attente du QG, en priorité." },
  { fiche: "malaise", vrai: false, texte: "Après un malaise, il faut se relever vite pour ne pas s'endormir.", explication: "Reste allongé à l'ombre, jambes surélevées : se relever brusquement peut te refaire tomber." },
  { fiche: "malaise", vrai: true, texte: "Si tu te sens partir, il faut appuyer sur SOS avant de perdre connaissance.", explication: "Seul, personne d'autre ne pourra prévenir le QG." },
  { fiche: "blessure-saignement", vrai: true, texte: "Pour arrêter un saignement, il faut appuyer fort au moins 10 minutes.", explication: "Sans relâcher, avec un tissu propre." },
  { fiche: "blessure-saignement", vrai: false, texte: "Il faut retirer tout de suite un objet planté dans une plaie.", explication: "Ne le retire pas : il bouche peut-être la plaie. Appuie autour et envoie un SOS." },
  { fiche: "entorse-chute", vrai: false, texte: "Après une chute, il faut essayer de remettre l'os en place.", explication: "Ne touche pas à l'os : immobilise la zone et appelle QrX16 ou le QG." },
  { fiche: "yeux-sable", vrai: false, texte: "Du sable dans l'œil ? Il suffit de bien frotter.", explication: "Ne frotte jamais : rince abondamment à l'eau propre." },
  { fiche: "ampoules", vrai: false, texte: "Il faut arracher la peau d'une ampoule pour qu'elle sèche.", explication: "Elle protège la plaie : nettoie et mets un pansement spécial." },
  { fiche: "vigilance-fatigue", vrai: true, texte: "La chaleur peut faire baisser tes réflexes sans que tu t'en rendes compte.", explication: "C'est pour ça que l'onglet Vigilance mesure tes réflexes." },
  { fiche: "vigilance-fatigue", vrai: false, texte: "Quand on est fatigué, c'est le bon moment pour prendre les décisions importantes.", explication: "Fatigué, on se trompe plus : pause, eau, et pas de décision importante." },
  { fiche: "preparer-sortie", vrai: false, texte: "Le meilleur moment pour partir en sortie, c'est en début d'après-midi.", explication: "Ce sont les heures les plus chaudes : pars tôt le matin." },
  { fiche: "preparer-sortie", vrai: true, texte: "Avant une sortie, il faut prévenir le QG de son itinéraire.", explication: "Si tu as un problème, le QG saura où te chercher." },
  { fiche: "panneaux-solaires", vrai: true, texte: "Le sable sur les panneaux solaires fait beaucoup baisser la production d'électricité.", explication: "Nettoie-les tôt le matin avec une brosse douce." },
  { fiche: "panneaux-solaires", vrai: false, texte: "Pour nettoyer un panneau solaire, on peut gratter le sable avec un couteau.", explication: "Un objet dur raye le panneau : utilise une brosse douce." },
  { fiche: "batterie-telephone", vrai: false, texte: "Laisser le téléphone au soleil aide à garder la batterie chargée.", explication: "La chaleur vide et abîme la batterie : garde-le à l'ombre." },
  { fiche: "batterie-telephone", vrai: true, texte: "Couper le Bluetooth quand aucun robot n'est connecté économise la batterie.", explication: "Chaque fonction inutile consomme de l'énergie." },
  { fiche: "eau-potable", vrai: false, texte: "L'eau d'une flaque claire se boit sans la traiter.", explication: "Même claire, une eau stagnante peut rendre malade : filtre-la et fais-la bouillir." },
  { fiche: "eau-potable", vrai: true, texte: "Faire bouillir l'eau au moins 1 minute la rend plus sûre à boire.", explication: "Ou utilise des pastilles de purification." },
  { fiche: "robot-qrx16", vrai: true, texte: "QrX16 peut te ramener au camp si tu ne peux plus marcher.", explication: "Technologie → Détails et commandes → QrX16 → « Retour au camp »." },
  { fiche: "robot-qrx16", vrai: false, texte: "On peut partir loin avec QrX16 même si sa batterie est presque vide.", explication: "Vérifie sa batterie avant une longue sortie : il ne pourrait pas te ramener." },
];

// ---------- Ce que le croupier retient (gardé dans le téléphone) ----------
const JETONS_DEPART = 20;
let jetons = Number(localStorage.getItem("jetons") ?? JETONS_DEPART);
let statsThemes = JSON.parse(localStorage.getItem("croupierStats") || "{}"); // { fiche: { bonnes, total } }
let reponsesVrai = Number(localStorage.getItem("croupierRepVrai") || 0);    // combien de fois tu as dit "Vrai"
let reponsesTotal = Number(localStorage.getItem("croupierRepTotal") || 0);
let serieBluff = 0;
let miseChoisie = 5;
let carteActuelle = null;   // { affirmation, raisons, doublee }
let dernieresCartes = [];   // pour ne pas reposer la même carte trop vite

function sauverCroupier() {
  localStorage.setItem("jetons", jetons);
  localStorage.setItem("croupierStats", JSON.stringify(statsThemes));
  localStorage.setItem("croupierRepVrai", reponsesVrai);
  localStorage.setItem("croupierRepTotal", reponsesTotal);
}

// ---------- 1. La situation : quels thèmes comptent MAINTENANT ? ----------
// On réutilise les règles de l'assistant : telle case orange/rouge → telle fiche
function situationParFiche() {
  const poids = {}; // fiche → { valeur, raison }
  for (const regle of REGLES) {
    const etat = etatCase(regle.caseId);
    if (!regle.etats.includes(etat)) continue;
    const valeur = etat === "danger" ? 6 : 3; // le thème compte 6 fois (rouge) ou 3 fois (orange) plus
    if (!poids[regle.fiche] || poids[regle.fiche].valeur < valeur) {
      poids[regle.fiche] = { valeur: valeur, raison: INFOS_CASES[regle.caseId].titre + (etat === "danger" ? " en rouge" : " en orange") + " dans le cockpit" };
    }
  }
  return poids;
}

// ---------- 2. Ce que l'explorateur connaît : maîtrise par thème ----------
function maitrise(fiche) {
  const s = statsThemes[fiche] || { bonnes: 0, total: 0 };
  return (s.bonnes + 1) / (s.total + 2); // règle de Laplace : 0,5 quand on ne sait rien
}

// ---------- 3. Contre qui il joue : la probabilité de bluffer ----------
// Si tu dis souvent « Vrai », le croupier bluffe plus (et inversement).
function probaBluff() {
  if (reponsesTotal < 4) return 0.5; // il ne te connaît pas encore
  const tauxVrai = reponsesVrai / reponsesTotal;
  return Math.min(0.75, Math.max(0.25, tauxVrai));
}

// ---------- 4. Le tirage : une roulette pondérée ----------
function tirerALaRoulette(candidats) {
  const total = candidats.reduce((somme, c) => somme + c.poids, 0);
  let bille = Math.random() * total;
  for (const c of candidats) {
    bille -= c.poids;
    if (bille <= 0) return c;
  }
  return candidats[candidats.length - 1];
}

function choisirCarte() {
  const situation = situationParFiche();
  const bluffer = Math.random() < probaBluff();

  let candidats = AFFIRMATIONS
    .filter(a => !dernieresCartes.includes(a))
    .map(function (a) {
      const s = situation[a.fiche];
      const m = maitrise(a.fiche);
      // poids = (base + ce que tu connais mal) × (importance dans la situation actuelle)
      const poids = (1 + 3 * (1 - m)) * (s ? s.valeur : 1);
      return { affirmation: a, poids: poids, situation: s, maitrise: m };
    });
  const memeType = candidats.filter(c => c.affirmation.vrai !== bluffer);
  if (memeType.length > 0) candidats = memeType;

  const choix = tirerALaRoulette(candidats);
  dernieresCartes.push(choix.affirmation);
  if (dernieresCartes.length > 8) dernieresCartes.shift();

  // les raisons du choix, en clair (l'IA s'explique)
  const raisons = [];
  const stats = statsThemes[choix.affirmation.fiche];
  if (choix.situation) raisons.push(choix.situation.raison);
  if (stats && stats.total > stats.bonnes) raisons.push("tu t'es trompé " + (stats.total - stats.bonnes) + " fois sur ce thème");
  if (!stats) raisons.push("thème que tu n'as pas encore joué");
  if (raisons.length === 0) raisons.push("thème que tu connais bien, pour vérifier");

  return { affirmation: choix.affirmation, raisons: raisons, doublee: Boolean(choix.situation), pBluff: probaBluff() };
}

// ---------- L'affichage ----------
function nouvelleCarteBluff() {
  carteActuelle = choisirCarte();
  const fiche = FICHES.find(f => f.id === carteActuelle.affirmation.fiche);
  document.getElementById("vb-theme").textContent = fiche.titre.fr;
  document.getElementById("vb-texte").textContent = "« " + carteActuelle.affirmation.texte + " »";
  document.getElementById("vb-pourquoi").textContent = "Pourquoi cette carte ? " + carteActuelle.raisons.join(" · ") + "."
    + (carteActuelle.doublee ? " Carte du moment : gains doublés !" : "");
  document.getElementById("vb-carte").classList.toggle("doublee", carteActuelle.doublee);
  document.getElementById("vb-carte").classList.remove("retournee", "gagne", "perdu");
  document.getElementById("vb-resultat").innerHTML = "";
  document.getElementById("vb-vrai").disabled = false;
  document.getElementById("vb-bluff").disabled = false;
  majCroupier();
}

function choisirMise(m) {
  miseChoisie = m;
  for (const b of document.querySelectorAll(".vb-mise")) b.setAttribute("aria-pressed", Number(b.dataset.mise) === m);
  majCroupier();
}

function repondreBluff(direVrai) {
  if (!carteActuelle || document.getElementById("vb-vrai").disabled) return;
  const mise = Math.min(miseChoisie, jetons);
  if (mise <= 0) {
    document.getElementById("vb-resultat").innerHTML = "<p class='vb-verdict'>Plus de jetons ! Gagne-en en prenant soin de toi (voir en bas).</p>";
    return;
  }
  const a = carteActuelle.affirmation;
  const gagne = direVrai === a.vrai;

  // ce que le croupier apprend
  reponsesTotal++;
  if (direVrai) reponsesVrai++;
  const s = statsThemes[a.fiche] || { bonnes: 0, total: 0 };
  s.total++;
  if (gagne) s.bonnes++;
  statsThemes[a.fiche] = s;

  let texte;
  if (gagne) {
    const gain = mise * (carteActuelle.doublee ? 2 : 1);
    jetons += gain;
    serieBluff++;
    texte = "Gagné ! +" + gain + " jeton" + (gain > 1 ? "s" : "");
    sonJetons(true);
  } else {
    jetons -= mise;
    serieBluff = 0;
    texte = "Perdu… −" + mise + " jeton" + (mise > 1 ? "s" : "");
    sonJetons(false);
  }
  sauverCroupier();

  const carte = document.getElementById("vb-carte");
  carte.classList.add("retournee", gagne ? "gagne" : "perdu");
  document.getElementById("vb-vrai").disabled = true;
  document.getElementById("vb-bluff").disabled = true;
  document.getElementById("vb-resultat").innerHTML =
    "<p class='vb-verdict " + (gagne ? "ok" : "danger") + "'>" + texte + "</p>"
    + "<p><strong>" + (a.vrai ? "C'était vrai." : "C'était un bluff !") + "</strong> " + a.explication + "</p>"
    + "<p class='vb-strategie'>Le croupier bluffait " + Math.round(carteActuelle.pBluff * 100) + " % du temps"
    + (reponsesTotal >= 4 ? (carteActuelle.pBluff > 0.5 ? " : tu réponds souvent « Vrai »." : carteActuelle.pBluff < 0.5 ? " : tu crois souvent au bluff." : ".") : " (il apprend encore à te connaître).") + "</p>"
    + "<div class='jeu-boutons'><button class='mj-bouton noir' onclick=\"voirFicheBluff('" + a.fiche + "')\">Voir la fiche</button>"
    + "<button id='vb-suivante' class='mj-bouton' onclick='nouvelleCarteBluff()'>Carte suivante</button></div>";
  document.getElementById("vb-suivante").focus();
  majCroupier();

  // jackpot : 5 bonnes réponses de suite → la machine à sous GAGNÉ
  if (serieBluff > 0 && serieBluff % 5 === 0) {
    jetons += 10;
    sauverCroupier();
    majCroupier();
    afficherJackpot("Série de " + serieBluff + " bonnes réponses : jackpot, +10 jetons !");
  }
}

function voirFicheBluff(id) {
  afficherOnglet("assistant");
  ouvrirFiche(id);
}

function afficherJackpot(texte) {
  document.getElementById("gagne-texte").textContent = texte;
  const bouton = document.getElementById("gagne-rejouer");
  bouton.textContent = "Continuer";
  bouton.onclick = fermerGagne;
  if (!mascottePeut(CONSEIL)) return; // les jetons sont quand même gagnés
  document.getElementById("popup-gagne").classList.remove("cache");
  bouton.focus();
}

// Les cases du haut et ce que le croupier a appris
function majCroupier() {
  document.getElementById("vb-jetons").textContent = jetons;
  document.getElementById("vb-serie").textContent = serieBluff;
  let bonnes = 0, total = 0;
  for (const f in statsThemes) { bonnes += statsThemes[f].bonnes; total += statsThemes[f].total; }
  document.getElementById("vb-taux").textContent = total ? Math.round(bonnes / total * 100) : "--";
  document.getElementById("vb-bluffs").textContent = Math.round(probaBluff() * 100);
  document.getElementById("vb-jetons").parentElement.classList.toggle("mj-alerte", jetons < 5);

  for (const b of document.querySelectorAll(".vb-mise")) b.disabled = Number(b.dataset.mise) > jetons;

  // les 3 thèmes les moins bien connus (parmi ceux déjà joués)
  const joues = Object.keys(statsThemes).sort((x, y) => maitrise(x) - maitrise(y)).slice(0, 3);
  document.getElementById("vb-appris").innerHTML = joues.length === 0
    ? "<li class='separateur'>Joue quelques cartes : le croupier notera tes points faibles.</li>"
    : joues.map(function (f) {
        const fiche = FICHES.find(x => x.id === f);
        const pct = Math.round(maitrise(f) * 100);
        const etat = pct >= 70 ? "ok" : pct >= 45 ? "attention" : "danger";
        return "<li class='jour " + etat + "'><span class='j-label'>" + fiche.titre.fr + "</span><span class='j-valeur j-petit'>maîtrise " + pct + " %</span></li>";
      }).join("");
}

// ---------- Les jetons se gagnent en prenant soin de soi ----------
// appelé par app.js : boire, tâche faite, test de vigilance, départ validé, mah-jong fini
function gagnerJetons(nombre, raison) {
  jetons += nombre;
  sauverCroupier();
  majCroupier();
  document.getElementById("vb-dernier-gain").textContent = "+" + nombre + " jetons : " + raison + " (" + heureMaintenant() + ")";
}
function depenserJetons(nombre) {
  if (jetons < nombre) return false;
  jetons -= nombre;
  sauverCroupier();
  majCroupier();
  return true;
}

// ---------- Le petit bruit des jetons ----------
function sonJetons(gagne) {
  if (typeof audio === "undefined" || audio === null) return; // le son n'est permis qu'après un clic
  const notes = gagne ? [1320, 1760, 2093] : [440, 330];
  notes.forEach(function (f, i) {
    const o = audio.createOscillator();
    const v = audio.createGain();
    o.frequency.value = f;
    v.gain.value = 0.15;
    o.connect(v);
    v.connect(audio.destination);
    const debut = audio.currentTime + i * 0.08;
    o.start(debut);
    o.stop(debut + 0.07);
  });
}

// ---------- Démarrage ----------
choisirMise(5);
nouvelleCarteBluff();
