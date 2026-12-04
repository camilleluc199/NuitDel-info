// =============================================================
//  MODULE "INFO OU INTOX ?" — Défi A2TS (Maths, IA & Esprit critique)
//  Fonctionne sur :
//   - N'importe quel texte libre collé par l'utilisateur / le jury
//   - Les 3 exemples de démonstration (fiable, trompeur, difficile à vérifier)
//   - Toute info issue du Cockpit, du QG ou de l'Assistant de survie
// =============================================================

// Exemples du terrain : ce qu'un explorateur peut vraiment recevoir dans le désert
const EXEMPLES_INFO = {
  fiable:
    "Message radio du QG (4 décembre, 6 h 10) : selon les relevés de la station météo du camp et les prévisions Open-Meteo, une tempête de sable est probable cet après-midi, avec des rafales d'environ 60 km/h. Toutefois, l'heure exacte reste à confirmer. Par prudence, reporte la sortie prévue à 14 h et protège les panneaux solaires. Prochain point radio à 12 h.",
  intox:
    "ALERTE MAXIMALE !! Faites circuler à tous les explorateurs ! Une source secrète au camp voisin confirme qu'il fera 78 °C à l'ombre cet après-midi et que le QG vous cache la vérité ! Astuce miracle prouvée à 120 % : contre une morsure de serpent, il suffit d'aspirer le venin, ça guérit instantanément ! Tout le monde sait que ça marche, personne n'a jamais prouvé le contraire !!",
  incertain:
    "D'après un guide croisé hier sur la piste nord, le point d'eau de la vallée sèche serait de nouveau rempli depuis la dernière pluie. On pourrait y remplir les gourdes, à une douzaine de kilomètres du camp, ce qui éviterait de porter 6 L d'eau pour la prochaine sortie."
};

// -------------------------------------------------------------
// CORPUS BAYÉSIEN NAÏF ÉLARGI (fréquences d'apprentissage sur
// textes fiables vs textes trompeurs, lissage de Laplace alpha = 1)
// -------------------------------------------------------------
const CORPUS_DOCS_FIABLE = 60;
const CORPUS_DOCS_INTOX = 60;
const LAPLACE_ALPHA = 1;

// [motif_normalisé, freq_fiable, freq_intox, libellé_humain]
const LEXIQUE_BAYES = [
  // Marqueurs de méthode, sources et nuance
  ["selon", 38, 6, "Attribution explicite (« selon »)"],
  ["d'apres", 30, 7, "Attribution (« d'après »)"],
  ["etude", 34, 4, "Référence à une étude"],
  ["rapport", 26, 4, "Référence à un rapport"],
  ["enquete", 20, 3, "Référence à une enquête"],
  ["meta-analyse", 14, 0, "Référence à une méta-analyse"],
  ["publie", 24, 3, "Publication mentionnée"],
  ["protocole", 18, 1, "Vocabulaire méthodologique (« protocole »)"],
  ["echantillon", 16, 1, "Mention d'un échantillon statistique"],
  ["releves", 18, 2, "Données mesurées (« relevés »)"],
  ["donnees", 30, 5, "Appui sur des données"],
  ["chiffres", 20, 4, "Appui sur des chiffres"],
  ["statistique", 15, 2, "Vocabulaire statistique"],
  ["correlation", 15, 1, "Distinction corrélation / causalité"],
  ["risque", 28, 6, "Formulation probabiliste (« risque »)"],
  ["sous reserve", 16, 1, "Nuance épistémique (« sous réserve »)"],
  ["toutefois", 18, 2, "Connecteur de nuance (« toutefois »)"],
  ["cependant", 22, 3, "Connecteur de nuance (« cependant »)"],
  ["neanmoins", 16, 1, "Connecteur de nuance (« néanmoins »)"],
  ["probablement", 18, 3, "Nuance (« probablement »)"],
  ["en moyenne", 19, 2, "Formulation statistique (« en moyenne »)"],
  ["environ", 24, 4, "Ordre de grandeur nuancé (« environ »)"],
  ["significativement", 16, 1, "Terme statistique nuancé"],
  ["reste a confirmer", 14, 0, "Prudence sur les conclusions"],
  ["a ce stade", 14, 1, "Prudence temporelle (« à ce stade »)"],
  ["prudence", 17, 2, "Recommandation mesurée"],
  ["oms", 15, 1, "Organisme de santé reconnu (OMS)"],
  ["cnrs", 14, 1, "Organisme scientifique reconnu (CNRS)"],
  ["inserm", 13, 1, "Organisme médical reconnu (INSERM)"],
  ["insee", 14, 1, "Institut statistique reconnu (INSEE)"],
  ["nasa", 12, 2, "Organisme spatial reconnu (NASA)"],
  ["giec", 13, 1, "Groupe scientifique reconnu (GIEC)"],
  ["universite", 20, 3, "Source académique (« université »)"],
  ["institut", 18, 3, "Source institutionnelle (« institut »)"],
  ["meteo", 18, 5, "Contexte météorologique"],

  // Marqueurs de désinformation, manipulation ou sensationnalisme
  ["urgence absolue", 0, 26, "Sentiment d'urgence artificielle"],
  ["alerte maximale", 1, 20, "Tonalité alarmiste"],
  ["partagez", 2, 34, "Incitation virale (« partagez »)"],
  ["faites circuler", 0, 24, "Incitation virale (« faites circuler »)"],
  ["avant suppression", 0, 22, "Rhétorique de censure virale"],
  ["avant que ce soit supprime", 0, 20, "Rhétorique de censure virale"],
  ["sources secretes", 0, 21, "Source anonyme invérifiable"],
  ["source secrete", 0, 20, "Source anonyme invérifiable"],
  ["cachent la verite", 0, 28, "Rhétorique complotiste"],
  ["on vous cache", 0, 27, "Rhétorique complotiste"],
  ["les medias n'en parlent pas", 0, 24, "Rhétorique de secret médiatique"],
  ["ils ne veulent pas", 0, 21, "Rhétorique complotiste"],
  ["mensonge", 2, 22, "Registre accusatoire fort"],
  ["complot", 2, 20, "Champ lexical du complot"],
  ["reveillez-vous", 0, 22, "Injonction militante/virale"],
  ["miracle", 1, 29, "Promesse « miracle »"],
  ["remede secret", 0, 22, "Promesse thérapeutique douteuse"],
  ["prouvee a", 1, 18, "Certitude absolue non nuancée"],
  ["prouve a", 1, 18, "Certitude absolue non nuancée"],
  ["prouve scientifiquement", 3, 21, "Argument d'autorité générique"],
  ["instantanement", 1, 23, "Effet immédiat irréaliste"],
  ["tout le monde sait", 1, 21, "Faux consensus"],
  ["tous les vrais", 0, 19, "Appel au faux consensus"],
  ["personne n'a jamais prouve", 0, 22, "Sophisme (appel à l'ignorance)"],
  ["rien ne prouve que c'est faux", 0, 18, "Sophisme (appel à l'ignorance)"],
  ["scandale", 2, 24, "Registre émotionnel fort"],
  ["choquant", 1, 22, "Registre sensationnaliste"],
  ["hallucinant", 0, 20, "Registre sensationnaliste"],
  ["incroyable", 2, 22, "Registre sensationnaliste"],
  ["choc", 2, 23, "Registre sensationnaliste"],
  ["infaillible", 0, 20, "Absolutisme non scientifique"],
  ["100 % efficace", 0, 23, "Promesse absolue irréaliste"],
  ["100 % sur", 0, 20, "Certitude absolue"],
  ["sans aucun risque", 0, 19, "Négation absolue des risques"],
  ["garanti", 2, 21, "Promesse absolue (« garanti »)"],

  // Données simulées / estimées (utile lors du contrôle des capteurs du Cockpit)
  ["simule", 4, 14, "Donnée marquée comme simulée"],
  ["simulation", 5, 13, "Contexte de simulation"]
];

const POIDS_CRITERES = {
  sources: 0.30,
  ton: 0.25,
  logique: 0.20,
  ia: 0.25
};

let derniereAnalyseInfo = null;

// -------------------------------------------------------------
// OUTILS DE BASE
// -------------------------------------------------------------
function normaliserTexte(texte) {
  return texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function echapperHtml(texte) {
  return texte
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function borner(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function etatDepuisScore(score) {
  if (score >= 70) return "ok";
  if (score >= 45) return "attention";
  return "danger";
}

function majPastilleInfo(etat, libelle) {
  const pastille = document.getElementById("verdict-info");
  if (!pastille) return;
  pastille.className = etat ? "pastille " + etat : "pastille";
  pastille.setAttribute("aria-label", libelle || "en attente");
}

function chargerExempleInfo(cle) {
  const textarea = document.getElementById("texte-info");
  textarea.value = EXEMPLES_INFO[cle] || "";
  afficherProvenanceInfo("");
  lancerAnalyseInfo();
}

function afficherProvenanceInfo(provenance) {
  const el = document.getElementById("provenance-info");
  if (!el) return;
  if (provenance) {
    el.textContent = "Provenance : " + provenance + " (tu peux aussi modifier le texte librement)";
    el.classList.remove("cache");
  } else {
    el.textContent = "";
    el.classList.add("cache");
  }
}

function effacerAnalyseInfo() {
  document.getElementById("texte-info").value = "";
  document.getElementById("resultats-info").classList.add("cache");
  majPastilleInfo("", "en attente");
  document.getElementById("titre-verdict-info").textContent = "Colle un texte à vérifier";
  document.getElementById("resume-info").textContent =
    "Colle n'importe quelle information ci-dessous, ou utilise un exemple de démo.";
  afficherProvenanceInfo("");
  derniereAnalyseInfo = null;
}

// -------------------------------------------------------------
// GESTION OPTIONNELLE DE LA CLÉ GEMINI (stockage navigateur)
// -------------------------------------------------------------
function majBadgeLLM() {
  const cle = localStorage.getItem("cleGeminiInfo") || "";
  const badge = document.getElementById("badge-llm-actif");
  const statut = document.getElementById("statut-cle-gemini");
  if (!badge) return;
  if (cle.trim().length > 10) {
    badge.textContent = "IA en ligne : activée";
    badge.className = "reel";
    if (statut) statut.textContent = "Clé enregistrée localement.";
  } else {
    badge.textContent = "IA en ligne : désactivée";
    badge.className = "simule";
    if (statut) statut.textContent = "Aucune clé enregistrée (mode 100 % local actif).";
  }
}

function sauvegarderCleGemini() {
  const val = document.getElementById("cle-gemini").value.trim();
  if (val) {
    localStorage.setItem("cleGeminiInfo", val);
  } else {
    localStorage.removeItem("cleGeminiInfo");
  }
  majBadgeLLM();
}

// -------------------------------------------------------------
// COUCHE 1 : DÉTECTION D'INDICES (Sources, Ton, Logique)
// -------------------------------------------------------------
function trouverCorrespondances(texte, regex, type, label, detail) {
  const trouvees = [];
  const flags = regex.flags.includes("g") ? regex.flags : regex.flags + "g";
  const r = new RegExp(regex.source, flags);
  let m;
  while ((m = r.exec(texte)) !== null) {
    if (m[0].length === 0) break;
    trouvees.push({
      start: m.index,
      end: m.index + m[0].length,
      extrait: m[0],
      type: type,
      label: label,
      detail: detail
    });
  }
  return trouvees;
}

function analyserSources(texte) {
  let score = 35; // point de départ prudent (sans source, un texte n'est pas prouvé)
  const indices = [];
  let nbPreuvesVerifiables = 0;
  let estDonneeSimulee = false;
  let estEstimation = false;

  // Liens URL
  const urls = trouverCorrespondances(
    texte,
    /(?:https?:\/\/|www\.)[^\s)]+/gi,
    "pos",
    "Lien externe fourni",
    "Une URL permet de remonter à la source (à vérifier)."
  );
  if (urls.length > 0) {
    score += 22;
    nbPreuvesVerifiables += urls.length;
    indices.push(...urls);
  }

  // Organismes / institutions / médias de référence
  const orgs = trouverCorrespondances(
    texte,
    /\b(OMS|WHO|ONU|UNESCO|CNRS|INSERM|INRAE|CEA|NASA|ESA|CNES|IRIT|I\.D\.E\.E\.|Météo-France|Open-Meteo|GIEC|IPCC|ADEME|ANSES|HAS|INSEE|Eurostat|AFP|Reuters|Université|Institut|Observatoire|Académie|Ministère|Santé publique France|The Lancet|Nature)\b/gi,
    "pos",
    "Organisme ou source nommée",
    "Référence à une institution ou source identifiable."
  );
  if (orgs.length > 0) {
    score += Math.min(24, orgs.length * 12);
    nbPreuvesVerifiables += orgs.length;
    indices.push(...orgs);
  }

  // Citations ou références bibliographiques / méthodologiques
  const citations = trouverCorrespondances(
    texte,
    /(?:«[^»]{10,120}»|"[^"]{10,120}"|\b(?:doi\s*:|arxiv|et al\.|méta-analyse|comité de lecture)\b)/gi,
    "pos",
    "Citation ou référence précise",
    "Extrait cité ou référence documentaire vérifiable."
  );
  if (citations.length > 0) {
    score += Math.min(16, citations.length * 8);
    nbPreuvesVerifiables += 1;
    indices.push(...citations);
  }

  // Dates / références temporelles précises
  const dates = trouverCorrespondances(
    texte,
    /\b(?:\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|(?:19|20)\d{2}|(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+(?:19|20)\d{2})\b/gi,
    "pos",
    "Repère daté",
    "Repère temporel utile pour contextualiser l'information."
  );
  if (dates.length > 0) {
    score += 10;
    nbPreuvesVerifiables += 1;
    indices.push(...dates);
  }

  // Données chiffrées avec unités précises
  const mesures = trouverCorrespondances(
    texte,
    /\b\d+(?:[.,]\d+)?\s*(?:°C|%|L|litres?|km\/h|km|m|ms|bpm|h|heures?|jours?|ans?|millions?|milliards?|habitants?|patients?|participants?)\b/gi,
    "pos",
    "Donnée chiffrée contextualisée",
    "Chiffre accompagné d'une unité ou d'une population."
  );
  if (mesures.length > 0) {
    score += Math.min(12, mesures.length * 4);
  }

  // Attributions rigoureuses
  const attribs = trouverCorrespondances(
    texte,
    /\b(selon (?:l'étude|le rapport|les données|l'OMS|le CNRS|la NASA|l'INSEE|Météo-France|les chercheurs|les auteurs)|d'après (?:les relevés|l'étude|le rapport|les chiffres)|protocoles? médicaux|publiés? (?:par|dans|en))\b/gi,
    "pos",
    "Attribution méthodique",
    "Indique l'origine précise de l'affirmation."
  );
  if (attribs.length > 0) {
    score += 12;
    nbPreuvesVerifiables += 1;
    indices.push(...attribs);
  }

  // Capteurs réels embarqués (Cockpit / GPS / téléphone)
  const capteursReels = trouverCorrespondances(
    texte,
    /\b(Réel\s*[—–-]\s*[^.\n]+|calcul astronomique|capteur du téléphone|GPS du téléphone|Bluetooth|Wi-Fi)\b/gi,
    "pos",
    "Mesure directe identifiée",
    "Donnée issue d'un capteur physique ou d'une API identifiée."
  );
  if (capteursReels.length > 0) {
    score += 18;
    nbPreuvesVerifiables += 1;
    indices.push(...capteursReels);
  }

  // Données simulées ou estimées (provenance Cockpit/QG)
  const simules = trouverCorrespondances(
    texte,
    /\b(Simulé(?:\s*[—–-][^.\n]+)?|simule(?:r|e|s)?|bouton de démo|donnée simulée)\b/gi,
    "neu",
    "Donnée simulée",
    "Information issue d'une simulation logicielle et non d'un capteur physique réel."
  );
  if (simules.length > 0) {
    estDonneeSimulee = true;
    score -= 18;
    indices.push(...simules);
  }

  const estimations = trouverCorrespondances(
    texte,
    /\b(Estimation\s*[—–-][^.\n]+|estimé(?:e)? à partir de)\b/gi,
    "neu",
    "Estimation indirecte",
    "Calcul heuristique à partir d'autres grandeurs, comportant une marge d'erreur."
  );
  if (estimations.length > 0) {
    estEstimation = true;
    indices.push(...estimations);
  }

  // Sources vagues ou anonymes
  const vagues = trouverCorrespondances(
    texte,
    /\b(des sources secrètes|une source secrète|source anonyme|on dit que|il paraît que|on m'a dit|tout le monde sait|d'après un (?:ingénieur|chercheur|expert|témoin|ami|proche)|des scientifiques disent|certains affirment|beaucoup pensent)\b/gi,
    "neu",
    "Source vague ou anonyme",
    "Aucune identité ni référence précise ne permet de vérifier cette source."
  );
  if (vagues.length > 0) {
    score -= Math.min(28, vagues.length * 14);
    indices.push(...vagues);
  }

  return {
    score: borner(Math.round(score), 0, 100),
    indices: indices,
    nbPreuvesVerifiables: nbPreuvesVerifiables,
    aSourceVague: vagues.length > 0,
    estDonneeSimulee: estDonneeSimulee,
    estEstimation: estEstimation
  };
}

function analyserTon(texte) {
  let score = 72;
  const indices = [];
  const mots = texte.trim().split(/\s+/).filter(Boolean);

  // Mots en MAJUSCULES (>= 4 lettres, hors sigles connus)
  const majuscules = trouverCorrespondances(
    texte,
    /\b(?!(?:OMS|ONU|CNRS|INSERM|INRAE|CEA|NASA|ESA|CNES|IRIT|GIEC|IPCC|ADEME|ANSES|INSEE|AFP|GPS|SOS|HTTPS?)\b)[A-ZÉÈÊÀÂÎÏÔÙÛÇ]{4,}\b/g,
    "neg",
    "Casse en majuscules",
    "Usage de majuscules typique des messages alarmistes ou clickbait."
  );
  if (majuscules.length > 0) {
    score -= Math.min(30, majuscules.length * 10);
    indices.push(...majuscules);
  }

  // Ponctuation excessive (!!, ?!, ???)
  const ponct = trouverCorrespondances(
    texte,
    /[!?]{2,}/g,
    "neg",
    "Ponctuation émotionnelle",
    "Répétition de ! ou ? visant à provoquer une réaction émotionnelle."
  );
  if (ponct.length > 0) {
    score -= Math.min(20, ponct.length * 10);
    indices.push(...ponct);
  }

  // Trop de points d'exclamation simples dans un texte court
  const nbExclam = (texte.match(/!/g) || []).length;
  if (nbExclam >= 3 && ponct.length === 0) {
    score -= 10;
  }

  // Vocabulaire sensationnaliste / complotiste / clickbait généraliste
  const sensationalisme = trouverCorrespondances(
    texte,
    /\b(urgence absolue|alerte maximale|partagez|faites circuler|avant suppression|avant que ce soit (?:censuré|supprimé)|nous cachent la vérité|on vous cache|les médias n'en parlent pas|silence médiatique|ils ne veulent pas que|mensonge d'état|complot|réveillez-vous|miracle|remède secret|instantanément|scandale|choquant|hallucinant|incroyable|choc|infaillible|sans aucun risque|100\s*%\s*(?:efficace|sûr|garanti|prouvé)|tous les vrais experts)\b/gi,
    "neg",
    "Rhétorique sensationnaliste ou virale",
    "Terme émotionnel, absolutiste ou incitant au partage sans recul."
  );
  if (sensationalisme.length > 0) {
    score -= Math.min(48, sensationalisme.length * 14);
    indices.push(...sensationalisme);
  }

  // Absolutismes excessifs
  const absolus = trouverCorrespondances(
    texte,
    /\b(preuve irréfutable|indiscutablement|dans 100 % des cas|toujours vrai|jamais prouvé)\b/gi,
    "neg",
    "Formulation absolutiste",
    "En science et en information rigoureuse, les absolus sans nuance sont suspects."
  );
  if (absolus.length > 0) {
    score -= Math.min(20, absolus.length * 10);
    indices.push(...absolus);
  }

  // Nuance épistémique / conditionnel scientifique
  const nuances = trouverCorrespondances(
    texte,
    /\b(sous réserve|significativement|risque|prudence|probablement|environ|en moyenne|toutefois|cependant|néanmoins|corrélation|reste à confirmer|à ce stade|permettrait|atteindrait|réduirait|pourrait|suggère|estime)\b/gi,
    "pos",
    "Nuance ou conditionnel",
    "Marqueur de prudence et de rigueur (évite les certitudes absolues)."
  );
  if (nuances.length > 0) {
    score += Math.min(24, nuances.length * 6);
    indices.push(...nuances);
  }

  return {
    score: borner(Math.round(score), 0, 100),
    indices: indices,
    nbMots: mots.length,
    nbMarqueursTonNegatifs: majuscules.length + ponct.length + sensationalisme.length + absolus.length
  };
}

function analyserLogiqueEtTerrain(texte) {
  let score = 80;
  const indices = [];
  const anomalies = [];

  // 1. Pourcentages > 100 % hors contexte de hausse/croissance multiplicative
  const pctRegex = /\b(\d+(?:[.,]\d+)?)\s*%/g;
  let m;
  while ((m = pctRegex.exec(texte)) !== null) {
    const val = parseFloat(m[1].replace(",", "."));
    if (val > 100) {
      const contexteAvant = normaliserTexte(texte.slice(Math.max(0, m.index - 28), m.index));
      const estCroissance = /(hausse|augmentation|augmente|progresse|bond|multiplication|de \+|jusqu'a \+)/.test(contexteAvant);
      if (!estCroissance) {
        score -= 32;
        const ind = {
          start: m.index,
          end: m.index + m[0].length,
          extrait: m[0],
          type: "neg",
          label: "Pourcentage > 100 % (" + val + " %)",
          detail: "Une probabilité, certitude ou proportion d'un total ne peut pas dépasser 100 %."
        };
        indices.push(ind);
        anomalies.push(ind.label);
      }
    }
  }

  // 2. Températures atmosphériques irréalistes + croisement réel Open-Meteo
  const tempMatches = trouverCorrespondances(
    texte,
    /(-?\d+(?:[.,]\d+)?)\s*°\s*C/gi,
    "neu",
    "Température citée",
    "Température relevée dans le texte."
  );
  for (const tm of tempMatches) {
    const t = parseFloat(tm.extrait.replace(",", "."));
    if (t > 58 || t < -90) {
      score -= 35;
      tm.type = "neg";
      tm.label = "Température irréaliste (" + t + " °C)";
      tm.detail = "Record terrestre sous abri ≈ 56,7 °C : valeur physiquement incohérente pour l'air ambiant.";
      indices.push(tm);
      anomalies.push(tm.label);
    } else if (typeof derniereMeteo !== "undefined" && derniereMeteo && derniereMeteo.current) {
      const norm = normaliserTexte(texte);
      if (norm.includes("namib") || norm.includes("actuellement")) {
        const tReelle = Math.round(derniereMeteo.current.temperature_2m);
        const ecart = Math.abs(t - tReelle);
        if (ecart >= 18) {
          score -= 15;
          tm.type = "neg";
          tm.label = "Écart avec Open-Meteo (" + t + "°C vs " + tReelle + "°C)";
          tm.detail = "La station Open-Meteo du Cockpit relève actuellement " + tReelle + " °C.";
          indices.push(tm);
          anomalies.push(tm.label);
        }
      }
    }
  }

  // 3. Sophismes & raccourcis logiques généralistes
  const sophismes = trouverCorrespondances(
    texte,
    /\b(personne n'a jamais prouvé le contraire|rien ne prouve que c'est faux|tous les vrais experts le savent|guérit instantanément|remplace tout traitement|eau de mer|donc ça prouve que|la preuve que)\b/gi,
    "neg",
    "Sophisme ou raccourci logique",
    "Inversion de la charge de la preuve, causalité hâtive ou conseil physiologiquement dangereux."
  );
  if (sophismes.length > 0) {
    score -= Math.min(40, sophismes.length * 18);
    indices.push(...sophismes);
    anomalies.push("Sophisme ou raccourci logique détecté");
  }

  // 4. Projections futures non vérifiables empiriquement aujourd'hui
  const futurSpeculatif = trouverCorrespondances(
    texte,
    /\b(dès l'année prochaine|bientôt|prochainement|permettrait de doubler|va tout changer)\b/gi,
    "neu",
    "Projection future",
    "Annonce prospective impossible à vérifier empiriquement aujourd'hui."
  );
  if (futurSpeculatif.length > 0) {
    score -= 10;
    indices.push(...futurSpeculatif);
  }

  return {
    score: borner(Math.round(score), 0, 100),
    indices: indices,
    anomalies: anomalies
  };
}

// -------------------------------------------------------------
// COUCHE 2 : CLASSIFIEUR BAYÉSIEN NAÏF (IA EMBARQUÉE EXPLICABLE)
// -------------------------------------------------------------
function analyserBayesien(texte) {
  const norm = normaliserTexte(texte);
  const vocabSize = LEXIQUE_BAYES.length;
  const logPrior = Math.log(CORPUS_DOCS_FIABLE / CORPUS_DOCS_INTOX); // 0 (50/50)

  let sommeLLR = logPrior;
  const traitsTrouves = [];

  for (const [motif, cFiable, cIntox, libelle] of LEXIQUE_BAYES) {
    const motifEchappe = motif.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regexMotif = new RegExp("(^|[^a-z0-9'])" + motifEchappe + "(s|es)?($|[^a-z0-9'])");
    if (regexMotif.test(norm)) {
      const pF = (cFiable + LAPLACE_ALPHA) / (CORPUS_DOCS_FIABLE + LAPLACE_ALPHA * vocabSize);
      const pI = (cIntox + LAPLACE_ALPHA) / (CORPUS_DOCS_INTOX + LAPLACE_ALPHA * vocabSize);
      const llr = Math.log(pF / pI);
      sommeLLR += llr;
      traitsTrouves.push({ motif: motif, libelle: libelle, llr: llr });
    }
  }

  const probaFiable = 1 / (1 + Math.exp(-sommeLLR));
  const scoreIA = Math.round(probaFiable * 100);

  return {
    score: borner(scoreIA, 0, 100),
    probaFiable: probaFiable,
    sommeLLR: sommeLLR,
    traitsTrouves: traitsTrouves
  };
}

// -------------------------------------------------------------
// COUCHE 3 : SCORE GLOBAL + INDICE D'INCERTITUDE
// -------------------------------------------------------------
function calculerSynthese(resSrc, resTon, resLog, resIA) {
  const scoreGlobal = Math.round(
    POIDS_CRITERES.sources * resSrc.score +
    POIDS_CRITERES.ton * resTon.score +
    POIDS_CRITERES.logique * resLog.score +
    POIDS_CRITERES.ia * resIA.score
  );

  const valeurs = [resSrc.score, resTon.score, resLog.score, resIA.score];
  const moyenne = valeurs.reduce((a, b) => a + b, 0) / valeurs.length;
  const variance = valeurs.reduce((acc, v) => acc + (v - moyenne) ** 2, 0) / valeurs.length;
  const ecartType = Math.sqrt(variance);

  let incertitude = 15;

  // 1) Taille d'échantillon
  if (resTon.nbMots < 15) incertitude += 38;
  else if (resTon.nbMots < 35) incertitude += 20;
  else if (resTon.nbMots < 55) incertitude += 8;

  // 2) Preuves vérifiables / données simulées ou estimées
  if (resSrc.estDonneeSimulee) incertitude += 35;
  else if (resSrc.estEstimation) incertitude += 22;

  if (resSrc.nbPreuvesVerifiables === 0) incertitude += 32;
  else if (resSrc.nbPreuvesVerifiables === 1) incertitude += 14;
  if (resSrc.aSourceVague) incertitude += 12;

  // 3) Divergence entre critères
  incertitude += Math.round(ecartType * 0.55);

  // 4) Peu de traits reconnus par le classifieur
  if (resIA.traitsTrouves.length < 2) incertitude += 12;

  // Convergence forte
  if (resSrc.nbPreuvesVerifiables >= 3 && ecartType < 12 && !resSrc.estDonneeSimulee) incertitude -= 6;
  if (resTon.nbMarqueursTonNegatifs >= 3 && resLog.anomalies.length >= 1) incertitude -= 8;

  incertitude = borner(Math.round(incertitude), 8, 95);
  const marge = Math.round((incertitude / 100) * 35);

  return {
    scoreGlobal: borner(scoreGlobal, 0, 100),
    incertitude: incertitude,
    marge: marge,
    ecartType: Math.round(ecartType * 10) / 10
  };
}

// -------------------------------------------------------------
// RENDU DU TEXTE ANNOTÉ (sans chevauchement ni faille XSS)
// -------------------------------------------------------------
function genererTexteAnnote(texte, tousIndices) {
  const tries = tousIndices
    .slice()
    .sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));

  let html = "";
  let curseur = 0;

  for (const ind of tries) {
    if (ind.start < curseur) continue;
    html += echapperHtml(texte.slice(curseur, ind.start));
    const classe = ind.type === "pos" ? "hl-pos" : (ind.type === "neg" ? "hl-neg" : "hl-neu");
    html += '<span class="' + classe + '" title="' + echapperHtml(ind.label + " : " + ind.detail) + '">'
         + echapperHtml(texte.slice(ind.start, ind.end))
         + "</span>";
    curseur = ind.end;
  }
  html += echapperHtml(texte.slice(curseur));
  return html;
}

// -------------------------------------------------------------
// GÉNÉRATION DES INCERTITUDES ET QUESTIONS D'ESPRIT CRITIQUE
// -------------------------------------------------------------
function genererIncertitudesEtQuestions(resSrc, resTon, resLog, resIA, synthese) {
  const incertitudes = [];
  const questions = [];

  if (resSrc.estDonneeSimulee) {
    incertitudes.push("Cette information provient d'une simulation logicielle ou d'un scénario de démo : elle ne reflète pas une mesure physique réelle.");
    questions.push("Un capteur physique réel (Bluetooth, station Wi-Fi ou mesure manuelle) confirme-t-il cette valeur ?");
  }

  if (resSrc.estEstimation) {
    incertitudes.push("Cette valeur est une estimation indirecte calculée à partir d'autres grandeurs, avec une marge d'erreur.");
    questions.push("Les conditions locales (abri, relief, microclimat) confirment-elles cette estimation ?");
  }

  if (resSrc.nbPreuvesVerifiables === 0) {
    incertitudes.push("Aucune source primaire vérifiable (lien, institution, date, étude publiée) n'est fournie : impossible de confirmer les faits indépendamment.");
    questions.push("Qui est l'auteur précis de cette affirmation et où la donnée d'origine a-t-elle été publiée ?");
  } else {
    incertitudes.push("Les organismes, liens ou citations mentionnés ne garantissent pas à eux seuls l'exactitude des chiffres : une vérification à la source reste utile.");
  }

  if (resSrc.aSourceVague) {
    incertitudes.push("Attribution anonyme ou floue : l'identité et l'expertise réelle de la source restent inconnues.");
  }

  if (resTon.nbMots < 35) {
    incertitudes.push("Texte court (" + resTon.nbMots + " mots) : le contexte complet manque (date, lieu, conditions de mesure).");
    questions.push("Quel est le contexte complet (date, échantillon, protocole) absent de cet extrait ?");
  }

  if (synthese.ecartType >= 20) {
    incertitudes.push("Désaccord important entre les critères (écart-type σ = " + synthese.ecartType + "), signe d'un texte ambigu (ex. ton calme mais absence de preuves).");
  }

  if (resTon.nbMarqueursTonNegatifs > 0) {
    questions.push("Le ton urgent ou sensationnaliste cherche-t-il à court-circuiter ta réflexion avant vérification ?");
  }

  if (resLog.anomalies.length > 0) {
    questions.push("Les ordres de grandeur et liens de causalité annoncés sont-ils compatibles avec les lois physiques et médicales connues ?");
  }

  incertitudes.push("Limite méthodologique : l'IA embarquée analyse les indices textuels et la cohérence interne, mais ne croise pas automatiquement avec toutes les bases externes du web.");
  questions.push("Peux-tu recouper cette information avec au moins deux sources indépendantes et datées ?");

  return { incertitudes: incertitudes, questions: questions };
}

// -------------------------------------------------------------
// OPTION IA GÉNÉRATIVE (GEMINI API SI CLÉ FOURNIE)
// -------------------------------------------------------------
async function appelerGeminiOptionnel(texte, cle) {
  const box = document.getElementById("llm-analyse-box");
  box.classList.remove("cache");
  box.innerHTML = "Analyse complémentaire par Gemini en cours...";

  const prompt =
    "Analyse la fiabilité du texte suivant en français. Réponds UNIQUEMENT en JSON valide avec les clés : " +
    '{"affirmations_cles": ["..."], "biais_detectes": ["..."], "zones_incertitude": ["..."], "synthese": "..."}. ' +
    "Texte : " + texte;

  try {
    const rep = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" +
        encodeURIComponent(cle),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
        })
      }
    );
    if (!rep.ok) throw new Error("HTTP " + rep.status);
    const data = await rep.json();
    const brut = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const json = JSON.parse(brut);

    let html = "<strong>Complément IA générative (Gemini) :</strong><br>";
    if (json.synthese) html += "<p>" + echapperHtml(json.synthese) + "</p>";
    if (Array.isArray(json.affirmations_cles) && json.affirmations_cles.length > 0) {
      html += "<strong>Affirmations clés extraites :</strong><ul>" +
        json.affirmations_cles.map(a => "<li>" + echapperHtml(String(a)) + "</li>").join("") + "</ul>";
    }
    if (Array.isArray(json.zones_incertitude) && json.zones_incertitude.length > 0) {
      html += "<strong>Zones d'ombre relevées par le LLM :</strong><ul>" +
        json.zones_incertitude.map(z => "<li>" + echapperHtml(String(z)) + "</li>").join("") + "</ul>";
    }
    box.innerHTML = html;
  } catch (err) {
    box.innerHTML =
      "Appel Gemini indisponible (" + echapperHtml(err.message) +
      "). L'analyse mathématique et bayésienne locale reste 100 % active.";
  }
}

// -------------------------------------------------------------
// ORCHESTRATION PRINCIPALE & MISE À JOUR DE L'INTERFACE
// -------------------------------------------------------------
function majCaseCritere(idCase, idScore, score) {
  const c = document.getElementById(idCase);
  if (!c) return;
  c.classList.remove("ok", "attention", "danger");
  c.classList.add(etatDepuisScore(score));
  document.getElementById(idScore).textContent = score;
}

function lancerAnalyseInfo(provenanceOptionnelle) {
  if (typeof provenanceOptionnelle === "string") {
    afficherProvenanceInfo(provenanceOptionnelle);
  }
  const texte = document.getElementById("texte-info").value.trim();
  if (texte.length < 5) {
    majPastilleInfo("attention", "texte trop court");
    document.getElementById("titre-verdict-info").textContent = "Texte trop court";
    document.getElementById("resume-info").textContent = "Colle au moins une phrase complète (5 caractères minimum) pour lancer l'analyse.";
    document.getElementById("resultats-info").classList.add("cache");
    return;
  }

  const resSrc = analyserSources(texte);
  const resTon = analyserTon(texte);
  const resLog = analyserLogiqueEtTerrain(texte);
  const resIA = analyserBayesien(texte);
  const synthese = calculerSynthese(resSrc, resTon, resLog, resIA);
  const recul = genererIncertitudesEtQuestions(resSrc, resTon, resLog, resIA, synthese);

  let etat = "attention";
  let titre = "Douteux ou à recouper";
  let resume = "Plusieurs éléments restent fragiles, simulés ou manquants.";

  if (resSrc.estDonneeSimulee) {
    etat = "attention";
    titre = "Information simulée (non mesurée)";
    resume = "Cette donnée provient d'une simulation de l'application : fiable pour tester, mais pas comme mesure réelle.";
  } else if (synthese.incertitude >= 60 && synthese.scoreGlobal >= 40 && synthese.scoreGlobal < 75) {
    etat = "attention";
    titre = "Difficile à vérifier (incertitude élevée)";
    resume = "Le ton semble mesuré mais les preuves vérifiables manquent pour trancher.";
  } else if (synthese.scoreGlobal >= 70) {
    etat = "ok";
    titre = "Plausible et bien sourcé";
    resume = "Les indices de méthode, de nuance et de sourçage sont favorables (à confirmer à la source).";
  } else if (synthese.scoreGlobal < 45) {
    etat = "danger";
    titre = "Forte suspicion d'intox";
    resume = "Signaux d'alarme rhétoriques, manque de sources fiables ou incohérences logiques.";
  }

  majPastilleInfo(etat, titre);
  // pas d'émoji : la pastille de couleur du titre montre déjà le verdict
  document.getElementById("titre-verdict-info").textContent = titre + " (" + synthese.scoreGlobal + "/100)";
  document.getElementById("resume-info").textContent = resume;

  // Mise à jour des jauges de fiabilité et d'incertitude
  const minInt = borner(synthese.scoreGlobal - synthese.marge, 0, 100);
  const maxInt = borner(synthese.scoreGlobal + synthese.marge, 0, 100);

  document.getElementById("score-global").textContent = synthese.scoreGlobal;
  document.getElementById("intervalle-confiance").textContent = "entre " + minInt + " et " + maxInt;
  majCaseCritere("case-fiab", "score-global", synthese.scoreGlobal); // case verte / orange / rouge

  const barreF = document.getElementById("barre-fiabilite");
  barreF.style.width = synthese.scoreGlobal + "%";
  barreF.style.background =
    synthese.scoreGlobal >= 70 ? "green" : (synthese.scoreGlobal >= 45 ? "orange" : "red");

  document.getElementById("score-incertitude").textContent = synthese.incertitude;
  const nivInc =
    synthese.incertitude >= 60 ? "ÉLEVÉE" : (synthese.incertitude >= 35 ? "MODÉRÉE" : "FAIBLE");
  document.getElementById("niveau-incertitude").textContent = "% (" + nivInc.toLowerCase() + ")";
  // incertitude : vert si faible, orange si modérée, rouge si élevée
  const caseIncert = document.getElementById("case-incert");
  caseIncert.classList.remove("ok", "attention", "danger");
  caseIncert.classList.add(synthese.incertitude >= 60 ? "danger" : synthese.incertitude >= 35 ? "attention" : "ok");

  const barreU = document.getElementById("barre-incertitude");
  barreU.style.width = synthese.incertitude + "%";
  barreU.style.background =
    synthese.incertitude >= 60 ? "orange" : (synthese.incertitude >= 35 ? "#d29922" : "steelblue");

  // Mise à jour des 4 sous-critères
  majCaseCritere("case-src", "score-src", resSrc.score);
  majCaseCritere("case-ton", "score-ton", resTon.score);
  majCaseCritere("case-log", "score-log", resLog.score);
  majCaseCritere("case-ia", "score-ia", resIA.score);

  const tousIndices = [...resSrc.indices, ...resTon.indices, ...resLog.indices];
  document.getElementById("texte-annote").innerHTML = genererTexteAnnote(texte, tousIndices);

  const ulIndices = document.getElementById("liste-indices");
  if (tousIndices.length === 0) {
    ulIndices.innerHTML = '<li class="jour attention"><span class="j-label">Aucun marqueur fort repéré (texte trop neutre ou court).</span></li>';
  } else {
    // on regroupe les indices du même type : une ligne courte par type, avec les mots repérés
    const groupes = new Map();
    for (const ind of tousIndices) {
      if (!groupes.has(ind.label)) groupes.set(ind.label, { ind: ind, extraits: [] });
      const g = groupes.get(ind.label);
      if (!g.extraits.includes(ind.extrait)) g.extraits.push(ind.extrait);
    }
    let htmlInd = "";
    for (const g of groupes.values()) {
      const etatInd = g.ind.type === "pos" ? "ok" : (g.ind.type === "neg" ? "danger" : "attention");
      htmlInd +=
        '<li class="jour ' + etatInd + '" title="' + echapperHtml(g.ind.detail) + '">' +
        '<span class="j-label">' + echapperHtml(g.ind.label) + '</span>' +
        '<span class="j-valeur j-petit">« ' + g.extraits.map(echapperHtml).join(" », « ") + ' »</span>' +
        "</li>";
    }
    ulIndices.innerHTML = htmlInd;
  }

  // en mots simples (la formule complète est dans « Méthode & limites »)
  document.getElementById("formule-detail").textContent =
    "Fiabilité = 30 % sources (" + resSrc.score + ") + 25 % ton (" + resTon.score + ") + 20 % logique (" + resLog.score +
    ") + 25 % IA (" + resIA.score + ") = " + synthese.scoreGlobal + "/100. " +
    "Selon l'IA, il y a " + Math.round(resIA.probaFiable * 100) + " % de chances que ce message soit fiable.";

  const bayesDiv = document.getElementById("bayes-mots");
  if (resIA.traitsTrouves.length === 0) {
    bayesDiv.innerHTML = '<span class="petit">Aucun mot repéré par l’IA : elle ne penche ni d’un côté ni de l’autre (50 %).</span>';
  } else {
    bayesDiv.innerHTML = resIA.traitsTrouves
      .slice()
      .sort((a, b) => Math.abs(b.llr) - Math.abs(a.llr))
      .map(t => {
        const cls = t.llr >= 0 ? "pos" : "neg";
        const signe = t.llr >= 0 ? "+" : "";
        return '<span class="bayes-tag ' + cls + '" title="LLR ' + signe + t.llr.toFixed(2) + '">' +
          echapperHtml(t.libelle) + (t.llr >= 0 ? " : plutôt fiable" : " : plutôt intox") + "</span>";
      })
      .join("");
  }

  document.getElementById("liste-incertitudes").innerHTML =
    recul.incertitudes.map(u => "<li>" + echapperHtml(u) + "</li>").join("");
  document.getElementById("liste-questions").innerHTML =
    recul.questions.map(q => "<li>" + echapperHtml(q) + "</li>").join("");

  document.getElementById("resultats-info").classList.remove("cache");

  derniereAnalyseInfo = {
    titre: titre,
    score: synthese.scoreGlobal,
    incertitude: synthese.incertitude
  };

  const cleGemini = localStorage.getItem("cleGeminiInfo") || "";
  const llmBox = document.getElementById("llm-analyse-box");
  if (cleGemini.trim().length > 10) {
    appelerGeminiOptionnel(texte, cleGemini.trim());
  } else {
    llmBox.classList.add("cache");
    llmBox.innerHTML = "";
  }
}

function envoyerRapportInfoQG() {
  if (!derniereAnalyseInfo) return;
  if (typeof envoyerAuQG === "function") {
    envoyerAuQG(
      "Vérification Info/Intox : " + derniereAnalyseInfo.titre +
      " (Fiabilité " + derniereAnalyseInfo.score + "/100, Incertitude " +
      derniereAnalyseInfo.incertitude + " %)"
    );
  }
  if (typeof afficherOnglet === "function") {
    afficherOnglet("qg");
  }
}

// -------------------------------------------------------------
// PONT DIRECT DEPUIS LES AUTRES ONGLETS (COCKPIT, QG, ASSISTANT)
// Ouvre directement l'onglet "Info ?" avec le texte et lance l'analyse
// -------------------------------------------------------------
function verifierTexteDansInfo(texte, provenance) {
  const textarea = document.getElementById("texte-info");
  if (!textarea) return;
  textarea.value = texte;
  if (typeof afficherOnglet === "function") {
    afficherOnglet("info-intox");
  }
  lancerAnalyseInfo(provenance || "");
}

function verifierFicheDansInfo() {
  if (typeof caseOuverte === "undefined" || !caseOuverte || typeof INFOS_CASES === "undefined") return;
  const info = INFOS_CASES[caseOuverte];
  if (!info) return;

  const valeur = document.getElementById("case-actuel")?.textContent || "--";
  const source = document.getElementById("case-source")?.textContent || ("Source : " + info.source);
  const maintenant = document.getElementById("case-maintenant")?.textContent || "";
  const conseil = document.getElementById("case-conseil")?.textContent || "";

  const texte =
    info.titre + " — Valeur actuelle : " + valeur + ". " +
    source + ". " +
    maintenant + " " + conseil;

  if (typeof fermerCase === "function") fermerCase();
  verifierTexteDansInfo(texte.trim(), "Fiche Cockpit (" + info.titre + ")");
}

function verifierAssistantDansInfo() {
  const contenu = document.getElementById("r-contenu")?.innerText?.trim() || "";
  const confiance = document.getElementById("r-confiance")?.textContent?.trim() || "";
  if (!contenu) return;
  const texte = (confiance ? confiance + ". " : "") + contenu;
  verifierTexteDansInfo(texte, "Réponse de l'Assistant de survie");
}

function ajouterBoutonVerifLigneQG(li) {
  if (!li || li.querySelector(".qg-verif-btn")) return;
  const msgEl = li.querySelector(".j-message");
  if (!msgEl) return;
  const texteMsg = msgEl.textContent.trim();
  if (!texteMsg || texteMsg.startsWith("Vérification Info/Intox")) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "mini-bouton qg-verif-btn";
  btn.textContent = "Vérifier";
  btn.title = "Rumeur ou réalité ? Vérifier ce message";
  btn.onclick = function () {
    const estAlerte = li.classList.contains("danger");
    const prefixe = estAlerte ? "Alerte reçue au QG : " : "Message du journal QG : ";
    verifierTexteDansInfo(prefixe + texteMsg, "Journal du QG");
  };
  li.appendChild(btn);
}

function initialiserPontQG() {
  const ul = document.getElementById("journal-qg");
  if (!ul) return;
  for (const li of ul.querySelectorAll("li")) {
    ajouterBoutonVerifLigneQG(li);
  }
  if (typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(function (mutations) {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1 && node.tagName === "LI") {
            ajouterBoutonVerifLigneQG(node);
          }
        }
      }
    });
    observer.observe(ul, { childList: true });
  }
}

// -------------------------------------------------------------
// FENÊTRE MODALE "MÉTHODE, MATHS & LIMITES"
// -------------------------------------------------------------
let boutonMethode = null;

function ouvrirFenetreMethode() {
  boutonMethode = document.activeElement;
  document.getElementById("fenetre-methode").classList.remove("cache");
  document.body.style.overflow = "hidden";
  document.getElementById("methode-fermer").focus();
}

function fermerFenetreMethode() {
  document.getElementById("fenetre-methode").classList.add("cache");
  document.body.style.overflow = "";
  if (boutonMethode) boutonMethode.focus();
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    const f = document.getElementById("fenetre-methode");
    if (f && !f.classList.contains("cache")) fermerFenetreMethode();
  }
});

majBadgeLLM();
initialiserPontQG();
