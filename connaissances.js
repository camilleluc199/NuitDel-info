// =============================================================
//  BASE DE CONNAISSANCES DE L'ASSISTANT DE SURVIE
//  Tout est dans ce fichier : il est téléchargé une fois, puis
//  l'assistant marche SANS INTERNET.
//
//  Une fiche =
//    id          : nom court
//    urgence     : true si c'est une situation d'urgence (affiche le bouton SOS)
//    motsCles    : mots que l'explorateur pourrait taper (français ET anglais)
//    titre, resume, etapes, aEviter : en français (fr) et en anglais (en)
//    source      : d'où vient l'information (vérifiable)
// =============================================================

const FICHES = [
  {
    id: "morsure-serpent", urgence: true,
    motsCles: ["serpent", "vipere", "cobra", "mamba", "morsure", "mordu", "mord", "venin", "venimeux", "crochets", "snake", "bite", "bitten", "venom", "viper"],
    titre: { fr: "Morsure de serpent", en: "Snake bite" },
    resume: {
      fr: "Une morsure de serpent venimeux est une urgence : il faut immobiliser la personne et la faire évacuer le plus vite possible.",
      en: "A venomous snake bite is an emergency: keep the person still and get evacuated as fast as possible.",
    },
    etapes: {
      fr: ["Éloigne-toi du serpent, sans essayer de l'attraper.", "Reste calme et bouge le moins possible : l'effort fait circuler le venin.", "Enlève bagues, montre et tout ce qui serre près de la morsure.", "Immobilise le membre mordu (attelle, écharpe).", "Préviens le QG avec le bouton SOS et demande une évacuation."],
      en: ["Move away from the snake, do not try to catch it.", "Stay calm and move as little as possible: effort spreads the venom.", "Remove rings, watch and anything tight near the bite.", "Immobilise the bitten limb (splint, sling).", "Alert HQ with the SOS button and ask for evacuation."],
    },
    aEviter: {
      fr: ["Ne pas inciser la plaie, ne pas aspirer le venin.", "Ne pas poser de garrot.", "Ne pas mettre de glace."],
      en: ["Do not cut the wound or suck the venom.", "Do not use a tourniquet.", "Do not apply ice."],
    },
    source: "OMS — aide-mémoire « Envenimations par morsure de serpent » (who.int)",
  },
  {
    id: "piqure-scorpion", urgence: true,
    motsCles: ["scorpion", "piqure", "pique", "dard", "araignee", "insecte", "sting", "stung", "spider", "insect"],
    titre: { fr: "Piqûre de scorpion ou d'araignée", en: "Scorpion or spider sting" },
    resume: {
      fr: "La plupart des piqûres sont douloureuses mais pas mortelles. Certaines espèces sont dangereuses : surveille les signes graves.",
      en: "Most stings are painful but not deadly. Some species are dangerous: watch for serious signs.",
    },
    etapes: {
      fr: ["Nettoie la piqûre à l'eau propre et au savon.", "Mets une compresse froide (linge mouillé) pour calmer la douleur.", "Reste au repos et surveille-toi pendant plusieurs heures.", "Signes graves (difficulté à respirer, sueurs, vomissements, malaise) : SOS immédiat."],
      en: ["Clean the sting with clean water and soap.", "Apply a cold compress (wet cloth) to ease the pain.", "Rest and watch yourself for several hours.", "Serious signs (trouble breathing, sweating, vomiting, fainting): SOS immediately."],
    },
    aEviter: {
      fr: ["Ne pas inciser ni aspirer.", "Ne pas poser de garrot."],
      en: ["Do not cut or suck the wound.", "Do not use a tourniquet."],
    },
    source: "OMS — informations sur les envenimations ; Croix-Rouge — guides de premiers secours",
  },
  {
    id: "coup-de-chaleur", urgence: true,
    motsCles: ["chaleur", "chaud", "coup", "hyperthermie", "insolation", "fievre", "brulant", "confus", "confusion", "etourdi", "vertige", "malaise", "heat", "hot", "heatstroke", "stroke", "dizzy", "faint"],
    titre: { fr: "Coup de chaleur", en: "Heat stroke" },
    resume: {
      fr: "Le coup de chaleur arrive quand le corps n'arrive plus à se refroidir. C'est une urgence vitale.",
      en: "Heat stroke happens when the body can no longer cool down. It is life-threatening.",
    },
    etapes: {
      fr: ["Arrête tout effort et mets-toi à l'ombre tout de suite.", "Enlève les vêtements en trop.", "Rafraîchis-toi : mouille la peau, la nuque, et fais de l'air.", "Bois de l'eau par petites gorgées si tu es bien conscient.", "Confusion, malaise ou peau brûlante et sèche : SOS immédiat."],
      en: ["Stop all effort and get into the shade right away.", "Remove extra clothing.", "Cool down: wet your skin and neck, and fan yourself.", "Sip water if you are fully conscious.", "Confusion, fainting or hot dry skin: SOS immediately."],
    },
    aEviter: {
      fr: ["Ne pas continuer à marcher « pour arriver ».", "Ne pas boire d'alcool."],
      en: ["Do not keep walking \"to get there\".", "Do not drink alcohol."],
    },
    source: "Santé publique France — canicule et fortes chaleurs ; OMS — chaleur et santé",
  },
  {
    id: "deshydratation", urgence: false,
    motsCles: ["eau", "boire", "soif", "deshydrate", "deshydratation", "urine", "fatigue", "mal", "tete", "lèvres", "seche", "rationner", "water", "drink", "thirst", "thirsty", "dehydration", "dehydrated", "headache"],
    titre: { fr: "Déshydratation", en: "Dehydration" },
    resume: {
      fr: "Dans le désert, on perd beaucoup d'eau sans s'en rendre compte. La soif arrive trop tard.",
      en: "In the desert you lose a lot of water without noticing. Thirst comes too late.",
    },
    etapes: {
      fr: ["Bois régulièrement par petites gorgées, même sans soif.", "Signes d'alerte : urine foncée, mal de tête, fatigue, bouche sèche.", "Reste à l'ombre aux heures les plus chaudes.", "Note l'eau bue avec le bouton +0,5 L de l'espace Santé."],
      en: ["Drink small sips regularly, even if not thirsty.", "Warning signs: dark urine, headache, tiredness, dry mouth.", "Stay in the shade during the hottest hours.", "Log the water you drink with the +0.5 L button in the Health area."],
    },
    aEviter: {
      fr: ["Ne pas « économiser » l'eau en buvant moins que nécessaire : il vaut mieux limiter l'effort et la transpiration.", "Ne pas boire de l'eau douteuse sans la traiter."],
      en: ["Do not \"save\" water by drinking less than needed: reduce effort and sweating instead.", "Do not drink doubtful water without treating it."],
    },
    source: "OMS — chaleur et santé ; guides de survie en milieu désertique",
  },
  {
    id: "coup-de-soleil", urgence: false,
    motsCles: ["soleil", "brulure", "brule", "coup", "peau", "rouge", "uv", "creme", "sun", "sunburn", "burn", "skin"],
    titre: { fr: "Coup de soleil et UV", en: "Sunburn and UV" },
    resume: {
      fr: "Avec des UV très forts, la peau brûle en quelques minutes et les yeux souffrent de la réverbération.",
      en: "With very strong UV, skin burns in minutes and eyes suffer from the glare.",
    },
    etapes: {
      fr: ["Couvre la peau : manches longues, chapeau à bord large.", "Mets de la crème solaire toutes les 2 heures.", "Porte des lunettes de soleil.", "Coup de soleil : mets-toi à l'ombre, rafraîchis la peau, bois davantage."],
      en: ["Cover your skin: long sleeves, wide-brimmed hat.", "Apply sunscreen every 2 hours.", "Wear sunglasses.", "Sunburn: get into the shade, cool the skin, drink more."],
    },
    aEviter: { fr: ["Ne pas percer les cloques."], en: ["Do not pop the blisters."] },
    source: "OMS — rayonnement ultraviolet (indice UV)",
  },
  {
    id: "froid-nuit", urgence: false,
    motsCles: ["froid", "nuit", "gele", "grelotte", "frissons", "hypothermie", "dormir", "cold", "night", "freezing", "shivering", "hypothermia"],
    titre: { fr: "Froid de la nuit", en: "Cold at night" },
    resume: {
      fr: "Dans le désert, la température peut chuter fortement la nuit. Un corps fatigué se refroidit vite.",
      en: "In the desert, temperature can drop sharply at night. A tired body cools quickly.",
    },
    etapes: {
      fr: ["Mets des couches de vêtements secs avant d'avoir froid.", "Isole-toi du sol (tapis, sac).", "Couvre la tête et les mains.", "Garde les batteries au chaud contre toi.", "Frissons forts, gestes maladroits, confusion : réchauffe-toi et préviens le QG."],
      en: ["Put on dry layers before you get cold.", "Insulate yourself from the ground (mat, bag).", "Cover your head and hands.", "Keep batteries warm close to your body.", "Strong shivering, clumsiness, confusion: warm up and alert HQ."],
    },
    aEviter: { fr: ["Ne pas dormir directement sur le sable."], en: ["Do not sleep directly on the sand."] },
    source: "Croix-Rouge — premiers secours (hypothermie)",
  },
  {
    id: "tempete-sable", urgence: false,
    motsCles: ["tempete", "sable", "poussiere", "vent", "visibilite", "nuage", "tente", "envole", "sandstorm", "sand", "dust", "storm", "wind", "visibility"],
    titre: { fr: "Tempête de sable", en: "Sandstorm" },
    resume: {
      fr: "Une tempête de sable cache tous les repères en quelques minutes : le danger principal est de se perdre.",
      en: "A sandstorm hides every landmark within minutes: the main danger is getting lost.",
    },
    etapes: {
      fr: ["Si tu es au camp, restes-y et protège le matériel.", "Si tu es dehors, arrête-toi et abrite-toi (rocher, robot, dos au vent).", "Couvre la bouche et le nez avec un foulard, protège les yeux.", "Ne marche pas sans visibilité : attends que ça passe.", "Note ta direction avec la boussole avant que la visibilité baisse."],
      en: ["If you are at camp, stay and protect the equipment.", "If you are outside, stop and take shelter (rock, robot, back to the wind).", "Cover mouth and nose with a scarf, protect your eyes.", "Do not walk without visibility: wait for it to pass.", "Note your direction with the compass before visibility drops."],
    },
    aEviter: { fr: ["Ne pas continuer à marcher dans la tempête."], en: ["Do not keep walking in the storm."] },
    source: "Organisation météorologique mondiale (OMM) — tempêtes de sable et de poussière",
  },
  {
    id: "orage-crue", urgence: true,
    motsCles: ["orage", "foudre", "eclair", "tonnerre", "pluie", "crue", "inondation", "riviere", "oued", "storm", "thunder", "lightning", "rain", "flood", "flash"],
    titre: { fr: "Orage et crue soudaine", en: "Thunderstorm and flash flood" },
    resume: {
      fr: "Dans le désert, un orage peut remplir un lit de rivière à sec en quelques minutes, même s'il pleut loin.",
      en: "In the desert, a storm can fill a dry riverbed within minutes, even if it rains far away.",
    },
    etapes: {
      fr: ["Éloigne-toi des lits de rivière à sec et des fonds de vallée.", "Monte sur un terrain plus haut, mais pas sur un sommet isolé.", "Pendant la foudre : éloigne-toi des objets métalliques, accroupis-toi pieds joints.", "Ne traverse jamais une zone inondée."],
      en: ["Move away from dry riverbeds and valley floors.", "Go to higher ground, but not an isolated summit.", "During lightning: move away from metal objects, crouch with feet together.", "Never cross a flooded area."],
    },
    aEviter: { fr: ["Ne pas camper dans un lit de rivière à sec."], en: ["Do not camp in a dry riverbed."] },
    source: "Organisation météorologique mondiale (OMM) ; services météo nationaux — conseils orages et crues",
  },
  {
    id: "perdu", urgence: false,
    motsCles: ["perdu", "perdre", "egare", "chemin", "retour", "retrouver", "direction", "camp", "ou", "suis", "lost", "way", "back", "find", "direction", "where"],
    titre: { fr: "Je suis perdu", en: "I am lost" },
    resume: {
      fr: "Quand on est perdu, le plus important est de s'arrêter et de ne pas s'épuiser à marcher au hasard.",
      en: "When lost, the most important thing is to stop and not exhaust yourself walking at random.",
    },
    etapes: {
      fr: ["Arrête-toi, assieds-toi à l'ombre et respire.", "Ouvre l'onglet Outils : la flèche orange montre le camp, la bleue l'hélisurface.", "Si le GPS ne marche pas, reviens sur tes traces tant qu'elles sont visibles.", "Économise ton énergie : marche tôt le matin ou en fin de journée.", "Si tu ne sais vraiment pas où aller : reste sur place et envoie un SOS."],
      en: ["Stop, sit in the shade and breathe.", "Open the Tools tab: the orange arrow points to camp, the blue one to the helipad.", "If GPS fails, follow your tracks back while they are visible.", "Save energy: walk early morning or late afternoon.", "If you really don't know where to go: stay put and send an SOS."],
    },
    aEviter: { fr: ["Ne pas marcher au hasard en pleine chaleur."], en: ["Do not wander at random in the heat."] },
    source: "Guides de survie et de randonnée ; consignes des services de secours",
  },
  {
    id: "orientation-sans-gps", urgence: false,
    motsCles: ["boussole", "nord", "sud", "est", "ouest", "soleil", "etoile", "orienter", "gps", "panne", "compass", "north", "south", "orientation", "stars"],
    titre: { fr: "S'orienter sans GPS", en: "Finding your way without GPS" },
    resume: {
      fr: "Si le GPS ne répond plus, la boussole et le soleil donnent une direction approximative.",
      en: "If GPS stops working, the compass and the sun give an approximate direction.",
    },
    etapes: {
      fr: ["Utilise la boussole de l'onglet Outils (elle marche sans internet).", "Le soleil se lève à l'est et se couche à l'ouest.", "Dans l'hémisphère sud (Namibie), à midi le soleil est au nord.", "Repère un point fixe lointain dans ta direction et marche vers lui."],
      en: ["Use the compass in the Tools tab (it works offline).", "The sun rises in the east and sets in the west.", "In the southern hemisphere (Namibia), at noon the sun is to the north.", "Pick a distant fixed point in your direction and walk towards it."],
    },
    aEviter: { fr: ["Ne pas se fier à une dune comme repère : elles bougent."], en: ["Do not use a dune as a landmark: they move."] },
    source: "Manuels d'orientation (topographie, astronomie de position)",
  },
  {
    id: "signaler-secours", urgence: true,
    motsCles: ["sos", "secours", "aide", "urgence", "appeler", "helicoptere", "signal", "miroir", "evacuation", "help", "rescue", "emergency", "helicopter", "call"],
    titre: { fr: "Appeler les secours", en: "Calling for help" },
    resume: {
      fr: "Le bouton SOS de l'onglet Outils envoie ta position au QG et fait clignoter l'écran en morse.",
      en: "The SOS button in the Tools tab sends your position to HQ and flashes the screen in Morse code.",
    },
    etapes: {
      fr: ["Appuie sur SOS dans l'onglet Outils.", "Sans réseau, le message attend et partira dès le retour du réseau.", "Reste visible : terrain dégagé, vêtement de couleur étalé au sol.", "Le jour, un miroir renvoie le soleil très loin ; la nuit, utilise la lampe.", "Le signal de détresse universel : 3 signaux répétés (3 flashs, 3 sifflets)."],
      en: ["Press SOS in the Tools tab.", "Without network, the message waits and is sent as soon as the network is back.", "Stay visible: open ground, colourful clothing spread on the ground.", "By day, a mirror reflects the sun very far; at night, use the torch.", "The universal distress signal: 3 repeated signals (3 flashes, 3 whistles)."],
    },
    aEviter: { fr: ["Ne pas s'éloigner de l'endroit signalé au QG."], en: ["Do not move away from the location sent to HQ."] },
    source: "Consignes des services de secours en montagne et en milieu isolé",
  },
  {
    id: "malaise", urgence: true,
    motsCles: ["malaise", "evanoui", "perte", "connaissance", "inconscient", "tombe", "respire", "faint", "fainted", "unconscious", "collapse", "breathing"],
    titre: { fr: "Malaise ou perte de connaissance", en: "Fainting or loss of consciousness" },
    resume: {
      fr: "Un malaise peut venir de la chaleur, du manque d'eau ou de la fatigue. Seul, il faut agir vite.",
      en: "Fainting can come from heat, lack of water or tiredness. Alone, you must act fast.",
    },
    etapes: {
      fr: ["Allonge-toi tout de suite à l'ombre, jambes surélevées si possible.", "Si tu te sens partir : appuie sur SOS avant.", "Bois un peu d'eau quand tu te sens mieux.", "Ne reprends pas l'effort tout de suite, refais un test de vigilance."],
      en: ["Lie down in the shade right away, legs raised if possible.", "If you feel yourself fading: press SOS first.", "Drink a little water once you feel better.", "Do not resume effort right away, do a vigilance test again."],
    },
    aEviter: { fr: ["Ne pas se relever brusquement."], en: ["Do not stand up suddenly."] },
    source: "Croix-Rouge — premiers secours (malaise)",
  },
  {
    id: "blessure-saignement", urgence: true,
    motsCles: ["blessure", "blesse", "coupure", "saigne", "saignement", "sang", "plaie", "wound", "cut", "bleeding", "blood"],
    titre: { fr: "Coupure et saignement", en: "Cut and bleeding" },
    resume: {
      fr: "Un saignement s'arrête en appuyant fort et longtemps directement sur la plaie.",
      en: "Bleeding is stopped by pressing hard and long directly on the wound.",
    },
    etapes: {
      fr: ["Appuie fort sur la plaie avec un tissu propre, sans relâcher.", "Garde la pression au moins 10 minutes.", "Si ça s'arrête : nettoie à l'eau propre et couvre d'un pansement.", "Saignement qui ne s'arrête pas : continue d'appuyer et envoie un SOS."],
      en: ["Press hard on the wound with a clean cloth, without letting go.", "Keep the pressure for at least 10 minutes.", "If it stops: clean with clean water and cover with a dressing.", "Bleeding that does not stop: keep pressing and send an SOS."],
    },
    aEviter: { fr: ["Ne pas retirer un objet planté dans la plaie."], en: ["Do not remove an object stuck in the wound."] },
    source: "Croix-Rouge — premiers secours (hémorragie)",
  },
  {
    id: "entorse-chute", urgence: false,
    motsCles: ["entorse", "cheville", "chute", "tombe", "fracture", "casse", "os", "douleur", "genou", "sprain", "ankle", "fall", "fracture", "broken", "pain"],
    titre: { fr: "Chute, entorse ou fracture", en: "Fall, sprain or fracture" },
    resume: {
      fr: "Après une chute, il faut immobiliser la zone douloureuse et ne pas forcer dessus.",
      en: "After a fall, immobilise the painful area and do not put weight on it.",
    },
    etapes: {
      fr: ["Arrête-toi et ne force pas sur la zone douloureuse.", "Immobilise-la (bandage, attelle improvisée).", "Rafraîchis la zone avec un linge mouillé.", "Si tu ne peux plus marcher : appelle QrX16 (Retour au camp) ou envoie un SOS."],
      en: ["Stop and do not force the painful area.", "Immobilise it (bandage, improvised splint).", "Cool the area with a wet cloth.", "If you can no longer walk: call QrX16 (Back to camp) or send an SOS."],
    },
    aEviter: { fr: ["Ne pas essayer de remettre un os en place."], en: ["Do not try to put a bone back in place."] },
    source: "Croix-Rouge — premiers secours (traumatismes)",
  },
  {
    id: "yeux-sable", urgence: false,
    motsCles: ["oeil", "yeux", "sable", "grain", "irrite", "rouge", "pique", "vision", "eye", "eyes", "sand", "irritated"],
    titre: { fr: "Sable dans les yeux", en: "Sand in the eyes" },
    resume: {
      fr: "Le sable irrite les yeux. Il faut rincer, jamais frotter.",
      en: "Sand irritates the eyes. Rinse, never rub.",
    },
    etapes: {
      fr: ["Ne frotte pas l'œil.", "Rince abondamment à l'eau propre.", "Cligne des yeux plusieurs fois.", "Douleur forte ou vision trouble qui dure : préviens le QG."],
      en: ["Do not rub the eye.", "Rinse thoroughly with clean water.", "Blink several times.", "Strong pain or lasting blurred vision: alert HQ."],
    },
    aEviter: { fr: ["Ne pas frotter."], en: ["Do not rub."] },
    source: "Croix-Rouge — premiers secours (corps étranger dans l'œil)",
  },
  {
    id: "ampoules", urgence: false,
    motsCles: ["ampoule", "pied", "pieds", "chaussure", "frottement", "marche", "blister", "foot", "feet", "shoe"],
    titre: { fr: "Ampoules aux pieds", en: "Blisters on the feet" },
    resume: {
      fr: "Le sable et la chaleur favorisent les ampoules, qui peuvent s'infecter.",
      en: "Sand and heat cause blisters, which can get infected.",
    },
    etapes: {
      fr: ["Arrête-toi dès que tu sens un frottement.", "Nettoie et protège avec un pansement spécial ampoule.", "Vide le sable des chaussures et change de chaussettes si possible."],
      en: ["Stop as soon as you feel rubbing.", "Clean and protect with a blister plaster.", "Empty the sand from your shoes and change socks if possible."],
    },
    aEviter: { fr: ["Ne pas arracher la peau de l'ampoule."], en: ["Do not tear off the blister skin."] },
    source: "Guides de randonnée — soins des pieds",
  },
  {
    id: "vigilance-fatigue", urgence: false,
    motsCles: ["fatigue", "sommeil", "dormir", "epuise", "reflexes", "vigilance", "concentration", "lent", "tired", "sleep", "exhausted", "focus"],
    titre: { fr: "Fatigue et baisse de vigilance", en: "Tiredness and low alertness" },
    resume: {
      fr: "La chaleur et le manque de sommeil font baisser les réflexes sans qu'on s'en rende compte.",
      en: "Heat and lack of sleep lower your reflexes without you noticing.",
    },
    etapes: {
      fr: ["Fais un test dans l'onglet Vigilance.", "Si tes réflexes baissent : pause à l'ombre, eau, et pas de décision importante.", "Dors aux heures fraîches si possible.", "Reporte les sorties risquées tant que la vigilance est faible."],
      en: ["Take a test in the Vigilance tab.", "If your reflexes drop: rest in the shade, water, and no important decisions.", "Sleep during the cooler hours if possible.", "Postpone risky trips while alertness is low."],
    },
    aEviter: { fr: ["Ne pas partir en sortie épuisé."], en: ["Do not set off exhausted."] },
    source: "Recherche sur la vigilance en conditions extrêmes ; consignes de sécurité au travail par forte chaleur",
  },
  {
    id: "preparer-sortie", urgence: false,
    motsCles: ["sortie", "partir", "preparer", "paquetage", "sac", "emporter", "materiel", "depart", "prevoir", "trip", "leave", "pack", "bag", "prepare"],
    titre: { fr: "Préparer une sortie", en: "Preparing a trip" },
    resume: {
      fr: "Une sortie se prépare : eau, batteries, météo et heure de retour.",
      en: "A trip needs preparation: water, batteries, weather and return time.",
    },
    etapes: {
      fr: ["Utilise l'onglet Sortie : il calcule l'eau et vérifie les batteries.", "Regarde la météo de demain (orage, chaleur, sable).", "Regarde l'heure du coucher du soleil dans Outils.", "Préviens le QG de ton départ et de ton itinéraire."],
      en: ["Use the Trip tab: it computes water and checks batteries.", "Check tomorrow's weather (storm, heat, sand).", "Check sunset time in Tools.", "Tell HQ about your departure and route."],
    },
    aEviter: { fr: ["Ne pas partir aux heures les plus chaudes."], en: ["Do not leave during the hottest hours."] },
    source: "Consignes de sécurité pour les sorties en milieu isolé",
  },
  {
    id: "panneaux-solaires", urgence: false,
    motsCles: ["panneau", "solaire", "energie", "electricite", "nettoyer", "charge", "eolienne", "batterie", "solar", "panel", "energy", "clean", "wind", "turbine"],
    titre: { fr: "Panneaux solaires et énergie", en: "Solar panels and energy" },
    resume: {
      fr: "Le sable sur les panneaux solaires fait baisser beaucoup la production d'électricité.",
      en: "Sand on solar panels greatly reduces electricity production.",
    },
    etapes: {
      fr: ["Nettoie les panneaux tôt le matin avec une brosse douce, sans eau si possible.", "Vérifie les câbles et les fixations après un vent fort.", "Recharge les batteries en priorité aux heures de plein soleil.", "Range batteries et appareils à l'ombre : la chaleur les abîme."],
      en: ["Clean panels early in the morning with a soft brush, without water if possible.", "Check cables and mountings after strong wind.", "Charge batteries first during full-sun hours.", "Store batteries and devices in the shade: heat damages them."],
    },
    aEviter: { fr: ["Ne pas gratter les panneaux avec un objet dur."], en: ["Do not scrape panels with a hard object."] },
    source: "Guides d'entretien des installations photovoltaïques en zone désertique",
  },
  {
    id: "batterie-telephone", urgence: false,
    motsCles: ["batterie", "telephone", "charge", "chargeur", "economiser", "vide", "eteint", "battery", "phone", "charger", "save", "empty"],
    titre: { fr: "Économiser la batterie", en: "Saving battery" },
    resume: {
      fr: "Sans batterie, plus de GPS, de boussole ni de SOS : il faut l'économiser.",
      en: "Without battery: no GPS, compass or SOS. Save it.",
    },
    etapes: {
      fr: ["Baisse la luminosité de l'écran.", "Coupe ce qui ne sert pas (Bluetooth si aucun robot connecté).", "Garde le téléphone à l'ombre : la chaleur vide la batterie.", "Emporte une batterie externe pour toute sortie de plus d'un jour."],
      en: ["Lower screen brightness.", "Turn off what you don't need (Bluetooth if no robot is connected).", "Keep the phone in the shade: heat drains the battery.", "Take a power bank for any trip longer than a day."],
    },
    aEviter: { fr: ["Ne pas laisser le téléphone au soleil."], en: ["Do not leave the phone in the sun."] },
    source: "Recommandations des fabricants de batteries lithium-ion",
  },
  {
    id: "eau-potable", urgence: false,
    motsCles: ["eau", "potable", "purifier", "filtrer", "bouillir", "source", "puits", "reservoir", "contaminee", "safe", "purify", "filter", "boil", "well"],
    titre: { fr: "Rendre l'eau potable", en: "Making water safe to drink" },
    resume: {
      fr: "Une eau trouvée sur place peut rendre malade : il faut la traiter avant de la boire.",
      en: "Water found on site can make you ill: treat it before drinking.",
    },
    etapes: {
      fr: ["Filtre d'abord l'eau trouble avec un tissu propre.", "Fais-la bouillir au moins 1 minute, ou utilise des pastilles de purification.", "Conserve-la dans un récipient propre et fermé.", "Vérifie régulièrement le réservoir du camp (tâche du jour)."],
      en: ["First filter cloudy water through a clean cloth.", "Boil it for at least 1 minute, or use purification tablets.", "Store it in a clean, closed container.", "Check the camp tank regularly (daily task)."],
    },
    aEviter: { fr: ["Ne pas boire d'eau stagnante non traitée."], en: ["Do not drink untreated stagnant water."] },
    source: "OMS — eau de boisson (traitement à domicile)",
  },
  {
    id: "robot-qrx16", urgence: false,
    motsCles: ["robot", "qrx16", "mule", "rentrer", "ramener", "porter", "bluetooth", "commande", "carry", "bring"],
    titre: { fr: "Utiliser le robot QrX16", en: "Using the QrX16 robot" },
    resume: {
      fr: "QrX16 porte le matériel et peut te ramener au camp ou à l'hélisurface.",
      en: "QrX16 carries equipment and can bring you back to camp or to the helipad.",
    },
    etapes: {
      fr: ["Ouvre Technologie → Détails et commandes → QrX16.", "« Retour au camp » ou « Aller à l'hélisurface » en cas de problème.", "Pour le connecter en Bluetooth : onglet Connexions.", "Vérifie sa batterie avant une longue sortie."],
      en: ["Open Technology → Details and commands → QrX16.", "\"Back to camp\" or \"Go to helipad\" if something goes wrong.", "To connect it via Bluetooth: Connections tab.", "Check its battery before a long trip."],
    },
    aEviter: { fr: ["Ne pas partir loin avec un robot presque vide."], en: ["Do not go far with an almost empty robot."] },
    source: "Fonctionnement de l'application (sujet Nuit de l'Info)",
  },
];
