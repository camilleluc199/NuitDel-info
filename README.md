# 🧭 Cockpit Explorateur — Nuit de l'Info 2026

Application web d'assistance numérique pour un explorateur seul en conditions extrêmes
(mission « Seul dans le Namib »). L'explorateur est fatigué : l'appli surveille pour lui
la météo, sa santé, son matériel et sa position, et l'alerte seulement quand c'est utile.

## ▶️ Lancer l'application

Ouvrir `index.html` dans **Chrome** ou **Edge**. Pour le mode hors ligne (service worker),
servir le dossier comme un site : `python -m http.server 8000` puis `http://localhost:8000`.

- Affichage téléphone sur PC : `F12` puis `Ctrl + Maj + M`.
- Fausse position GPS (pour se mettre dans le désert) : `F12` → `⋮` → *More tools* → *Sensors*,
  latitude `-24.85`, longitude `15.42`.
- Sur un vrai téléphone, le GPS et le capteur de mouvement demandent un site en **https**
  (par exemple avec GitHub Pages : *Settings* → *Pages* → branche `main`).

## 📱 Les onglets

| Onglet | Rôle |
|---|---|
| 💬 **Assistant** | Assistant de survie hors ligne (IA frugale) : questions en français ou en anglais, réponses sourcées avec niveau de confiance, lecture à voix haute, conseils selon l'état du cockpit, mesures de frugalité. Voir [DEFI-IA-FRUGALE.md](DEFI-IA-FRUGALE.md) |
| 🧭 **Cockpit** | En haut, **« En bref »** : une seule phrase (« Tout va bien » ou la chose à faire maintenant, la plus urgente d'abord) et un bouton vers la bonne fiche. Puis 4 blocs : Météo (avec UV, froid de la nuit, rafales, risque de tempête de sable), Santé, Technologie (téléphone et robots), Position |
| ✅ **Tâches** | Tâches du jour avec heure limite, heure de réalisation, compteur et retards |
| 🎒 **Sortie** | Calcul du paquetage (eau, nourriture, matériel), vérification que les batteries tiennent toute la sortie, bouton « Tout est prêt » |
| 🧠 **Vigilance** | Test de réflexe, historique, détection d'une baisse, test automatique, alerte si pas de réponse |
| 📡 **QG** | Petit rond en haut à gauche de chaque onglet, avec un badge pour les alertes non vues. Messagerie pour laisser des notes au QG (messages rapides, brouillon gardé, envoi différé sans réseau). Journal de tout ce qui est envoyé au QG, file d'attente hors ligne (les messages partent au retour du réseau, les alertes en premier), boutons de démo repliés dans « Boutons de démonstration » (orage, chaleur, serpent, tempête de sable, pouls, soif) |
| 🧰 **Outils** | Boussole avec une flèche vers le camp (distance de l'hélisurface la plus proche dans une case), direction écrite en toutes lettres, coucher du soleil calculé hors ligne, SOS en morse (écran, vibration, son, position au QG), lampe |
| 🔍 **Rumeur ou réalité ?** (dans Outils) | **Défi A2TS — Info ou intox ?** Vérifier un message radio, une rumeur ou une alerte avant d'agir (aussi depuis les fiches du Cockpit, le QG et l'Assistant) : maths explicables, IA bayésienne, comparaison avec la vraie météo |

Chaque onglet suit la même présentation : de grands rectangles en dégradé de gris, un titre
encadré avec une pastille de verdict (vert / orange / rouge), un conseil en une phrase,
4 cases colorées et des boutons. Les alertes s'affichent dans une notification arrondie
qu'on ferme avec la croix ou en la faisant glisser.

Chaque case du cockpit se touche (petit « i ») : une fiche explique la situation actuelle,
quoi faire, les risques s'il y en a, et montre l'historique (archives et prévisions
Open-Meteo pour la météo, mesures enregistrées pour le reste).

## ✅ Réel ou 🔘 simulé ?

| Donnée | Source |
|---|---|
| Météo actuelle, archives et prévisions | **Réel** — API gratuite [Open-Meteo](https://open-meteo.com) |
| Position, précision, vitesse, distances | **Réel** — GPS du téléphone |
| Batterie du téléphone, réseau | **Réel** — API du navigateur (batterie : Chrome / Edge) |
| Activité (immobilité) | **Réel** — accéléromètre du téléphone |
| Boussole | **Réel** — capteur d'orientation du téléphone (pas disponible sur PC) |
| Coucher du soleil | **Réel** — calcul astronomique à partir de la position, sans internet |
| Temps de réaction | **Réel** — mesuré par le test |
| Pouls | Simulé (viendrait d'une montre connectée) |
| Robots QrX16 et CH2019 | Simulés (robots imaginés par le sujet) |

Les données simulées sont signalées dans l'appli par une étiquette grise **SIMULÉ**.

## 🔗 Connexions (fenêtre « Détails et commandes » → onglet Connexions)

- **Robot QrX16 en Bluetooth** (Web Bluetooth : Chrome ou Edge sur Android et ordinateur, pas sur iPhone).
  L'appli lit la batterie si l'appareil a le service Bluetooth standard `battery_service`, et envoie
  les commandes (`SUIVRE`, `CAMP`, `HELI`, `RECHARGE`) en texte si l'appareil a le service UART de Nordic
  (`6e400001-b5a3-f393-e0a9-e50e24dcca9e`), très utilisé sur les cartes ESP32.
- **Station du camp en Wi-Fi** : on rejoint d'abord le Wi-Fi du camp dans les réglages du téléphone
  (un site web ne peut pas le faire). L'appli interroge ensuite la station (par défaut `http://192.168.4.1`)
  toutes les 10 secondes à l'adresse `/etat`, qui doit répondre en JSON avec l'en-tête
  `Access-Control-Allow-Origin: *` :

  ```json
  { "ch2019": { "serpent": false }, "qrx16": { "batterie": 80 } }
  ```

  Une page en https ne peut pas appeler une station en http : dans ce cas, servir l'appli depuis la station.
  Un bouton « mode démo » simule la station.

## 🎙️ Assistant vocal

Le bouton micro (en haut à droite de chaque onglet) écoute une commande, l'exécute et répond à voix haute :

| On dit | L'appli fait |
|---|---|
| « Envoie un message au QG : je rentre au camp » / « Dis au QG que tout va bien » | envoie la note au QG (messagerie) |
| « Envoie un message au QG » | demande « Qu'est-ce que je dis au QG ? », puis envoie la réponse |
| « SOS » / « Au secours » | SOS envoyé après 5 secondes, sauf si on dit « annule » |
| « Quel temps fait-il ? » | lit la météo et le conseil |
| « Où est le camp ? » | lit la direction et la distance du camp |
| « J'ai bu un litre » | note l'eau bue |
| « Comment je vais ? » | lit le pouls, l'eau et le conseil santé |
| « Allume la lampe » / « Ouvre les tâches » / « Lance un test de vigilance » | fait l'action |
| toute autre question | l'assistant de survie lit la fiche trouvée |

La reconnaissance vocale dépend du navigateur (Chrome, Edge ; souvent avec internet). Sans micro ou sans réseau,
on peut **taper la même commande** dans le panneau : elle est comprise de la même façon. Les réponses parlées
utilisent les voix du téléphone et marchent hors ligne.

## 🐍 La mascotte

Un serpent vert à cravate rouge, dessiné par l'équipe :

- **toutes les notifications** l'affichent, avec un accessoire selon la situation (parapluie pour l'orage,
  lunettes de soleil pour la chaleur, foulard pour le sable, cœur pour le pouls, pile pour la batterie,
  gyrophare pour le SOS…) ; le message sort de sa bouche dans une bulle, rouge si c'est grave ;
- quand l'explorateur **ne boit pas assez**, il dit « N'oublie pas de boire de l'eau ! » (bouton « J'ai bu 0,5 L ») ;
- quand le **pouls est trop élevé**, il dit « Ton cœur s'emballe ! Pause à l'ombre. » (boutons « Je fais une pause »,
  « Que faire ? » qui ouvre la fiche Coup de chaleur, « Plus tard »).

Boutons de démo dans l'onglet QG : « Simuler un pouls élevé », « Simuler la soif ».

## 🃏 Onglet Jeux

Pour souffler pendant une pause à l'ombre : à chaque ouverture de l'onglet, la mascotte apparaît avec des cartes de casino et dit « Tu es un peu brelan ? Ce jeu va te détendre ! » (case « Ne plus me le dire » pour la masquer, gardée en mémoire).

Le jeu **Mah-jong** (solitaire), aux couleurs rouge et noir : 80 tuiles en pyramide sur 3 étages, à retirer par paires identiques et libres (rien dessus, côté gauche ou droit dégagé). Les tuiles sont distribuées pour que chaque partie soit faisable. Quand le plateau est vide, le serpent dit « Super, tu as réussi ! » à côté d'une machine à sous dont les rouleaux affichent G A G N É (`mascotte-gagne.svg`). Boutons Indice, Mélanger et Nouvelle partie ; chrono et meilleur temps gardés dans le téléphone. Fonctionne hors ligne.

## 🎰 Défi casino : « Vrai ou Bluff ? » (onglet Jeux, `casino.js`)

Le serpent-croupier affirme une règle de survie ; l'explorateur mise ses jetons sur « Vrai » ou « Bluff ! ». Le but : réviser les bons réflexes qui comptent **aujourd'hui**.

L'IA du croupier est frugale (hors ligne, quelques millisecondes) et **explique chaque choix** (« Pourquoi cette carte ? ») :
1. **Situation** : elle lit le cockpit avec les mêmes règles que l'assistant (case orange ou rouge → thème 3 ou 6 fois plus probable). S'il fait 45 °C, elle parle de chaleur. Ces cartes « du moment » paient double.
2. **Apprentissage** : elle retient tes réponses par thème et estime ta maîtrise (règle de Laplace : (bonnes + 1) / (total + 2)). Les thèmes mal connus reviennent plus souvent ; la liste « Ce que le croupier a appris sur toi » les montre.
3. **Elle joue contre toi** : si tu réponds souvent « Vrai », elle bluffe plus (et inversement).
4. **Tirage à la roulette** : la carte est tirée au hasard, pondérée par ces scores.

**La sécurité d'abord** : les jeux se mettent en pause quand la batterie du téléphone passe sous 30 % (on la garde pour le GPS et le SOS) ou quand un danger important est en rouge dans le cockpit ; le serpent explique pourquoi.

Les **jetons** n'ont aucune valeur réelle et ne s'achètent pas : ils récompensent les bons réflexes (boire, tâches, test de vigilance, départ validé). Ils servent à miser, et une partie de mah-jong coûte 5 jetons. 5 bonnes réponses de suite déclenchent le jackpot (la machine à sous GAGNÉ). Chaque réponse renvoie vers la fiche de l'assistant qui l'explique.

## 🐍 Défi mascotte : réglages et réactions (`mascotte.js`)

Le petit serpent en haut à droite ouvre les **réglages de la mascotte** (au clavier : Tab, flèches, Échap) :
- un curseur **Muette ↔ Discrète ↔ Normale ↔ Mode Clippy**, gardé dans le téléphone (`localStorage`) ;
  - *Muette* : seulement les urgences vitales (SOS, pouls dangereux, pas de réponse au test) ;
  - *Discrète* : + alertes de danger, rappel de boire, résultat du test de réflexes ;
  - *Normale* (par défaut) : + conseil à la 1re ouverture de chaque onglet, encouragements, aide quand une question n'est pas comprise, « tout va bien ? » après 5 min sans toucher l'appli ;
  - *Mode Clippy* : volontairement insistant (commentaires à chaque onglet et pendant la saisie, inactivité après 1 min), pour comparer avec le réglage sobre ;
- **Réduire la mascotte** : les messages restent, sans les dessins du serpent ;
- chaque bulle a un bouton **« Moins souvent »** qui baisse d'un niveau tout de suite.

**Réactions au contexte** : dangers (accessoire selon la situation : parapluie, lunettes, foulard, gyrophare…), manque d'eau (raccourci « J'ai bu 0,5 L »), pouls trop rapide, arrivée sur un onglet, question non comprise (bouton « Voir les sujets fréquents »), inactivité (bouton « Faire le test »), réussites (paquetage, mah-jong, jackpot), résultat du test de vigilance.

**Accessibilité** : tout est écrit (rien ne dépend du son), boutons utilisables au clavier, focus placé sur le bouton utile, Échap ferme les fenêtres, animations coupées avec `prefers-reduced-motion`.

## 🆘 SOS relié au QG

Un **bouton SOS rouge est visible sur tous les onglets** (en bas à droite) : un seul geste, puis 3 secondes pour annuler en cas d'appui par erreur.


Le bouton **SOS** (onglet Outils) déclenche l'envoi par **tous les canaux disponibles**, avec le suivi de chacun
dans l'onglet QG :

1. le **journal du QG** dans l'appli (toujours) ;
2. la **station du camp**, si elle est connectée en Wi-Fi : `POST /sos` (elle relaie par satellite) ;
3. le **serveur du QG** réglé dans **QG → Liaison QG** : `POST` du texte à l'adresse indiquée, avec les en-têtes
   `Title`, `Priority` (5 = urgent) et `Tags`. Ce format est celui de **ntfy** : par exemple l'adresse
   `https://ntfy.sh/un-nom-secret`, et l'appli ntfy sur le téléphone du QG abonnée au même nom reçoit une notification.
   Le nom sert de mot de passe : en choisir un long et difficile à deviner ;
4. un **SMS** déjà rédigé vers le téléphone du QG (bouton : il suffit d'appuyer sur Envoyer).

Le message contient l'heure, la position GPS, sa précision, un lien vers la carte et la batterie. Tant que le SOS
est actif, la position est renvoyée **toutes les 2 minutes** ; sans réseau, l'envoi attend et repart au retour
du réseau. « Je vais bien : annuler le SOS » prévient le QG. Les autres alertes partent aussi vers le serveur du QG
(priorité haute).

## 🗂️ Fichiers

- `index.html` : structure des écrans
- `style.css` : apparence
- `app.js` : tout le fonctionnement, découpé en parties numérotées et commentées
- `assistant.js` : le moteur de l'assistant de survie et son onglet
- `voix.js` : l'assistant vocal (commandes parlées ou tapées)
- `connaissances.js` : les 22 fiches de survie (français et anglais, avec sources)
- `sw.js`, `manifest.json`, `icone.svg` : application installable et utilisable hors ligne
- `DEFI-IA-FRUGALE.md` : documentation du défi « IA frugale » (méthode, mesures, démonstration)
- `info-intox.js` : module **Info ou Intox ?** (analyse statistique, logique, IA bayésienne, incertitude, ponts Cockpit/QG/Assistant)
- `mascotte.js` : les réglages de la mascotte (niveau de parole, réduire) et ses réactions
- `casino.js` : le jeu « Vrai ou Bluff ? » (cartes, IA du croupier, jetons)
- `mascotte.svg`, `mascotte-soif.svg`, `mascotte-pouls.svg`, `mascotte-cartes.svg` : la mascotte de l'équipe (un serpent à cravate), sa version « N'oublie pas de boire de l'eau ! », sa version « Ton cœur s'emballe ! » sa version joueuse de cartes « Tu es un peu brelan ? Ce jeu va te détendre ! » et sa version gagnante avec la machine à sous (`mascotte-gagne.svg`), `mascotte-sortie.svg` (en costume noir et lunettes de soleil, quand le paquetage est calculé : « Ton robot et toi formez la paire d'as du désert, mes petits serpents. Courage pour cette future aventure ! »), `mascotte-vigilance.svg` (le serpent joueur de poker qui dit « Tu bluffes ou quoi ? » et donne le résultat du test de réflexes), et `serpent-long.svg` : le long serpent couché qui sépare les rectangles de chaque onglet

---

## 🔍 Défi A2TS — « Info ou intox ? Les maths et l’IA à l’épreuve »

### 🌐 Adresse publique du prototype déployé
- **Site déployé (GitHub Pages) :** `https://camilleluc199.github.io/NuitDel-info/` *(à activer dans Settings → Pages → branche `main`, ou remplacer par votre URL Vercel/Netlify)*

### ✨ Fonctionnalités du module
Rangé dans l'onglet **Outils** (bloc « Rumeur ? », bouton « Rumeur ou réalité ? »), car un explorateur reçoit des messages radio, des rumeurs et des alertes qu'il doit vérifier avant d'agir. Relié à toutes les interfaces de l'application :
1. **Analyse d'un message reçu :** l'explorateur colle ou tape un message radio, une rumeur ou une alerte ; le module repère les indices, calcule la fiabilité et affiche ce qui reste incertain.
2. **Vérification en un clic depuis les autres écrans :** bouton **« Vérifier cette info »** dans les fiches `i` du **Cockpit** (20 indicateurs réels, estimés ou simulés), sur les réponses de l'**Assistant** et bouton **« Vérifier »** sur chaque ligne du journal du **QG** — chaque clic ouvre directement « Rumeur ou réalité ? » avec l'analyse complète.
3. **3 messages du terrain pour la démonstration :**
   - **1. Message radio du QG (fiable) :** tempête de sable annoncée, sourcée (station du camp, Open-Meteo), datée et nuancée.
   - **2. Rumeur alarmiste (intox) :** source secrète, chiffres impossibles (`120 %`, `78 °C` à l'ombre, démenti par la vraie météo), sophisme et conseil dangereux (aspirer le venin).
   - **3. Rumeur à vérifier :** un point d'eau rempli, au ton calme mais rapporté par « un guide croisé hier », sans preuve vérifiable.
4. **Surlignage des indices dans le texte** (vert = rigueur/source/nuance, rouge = alerte/exagération/anomalie, jaune = à vérifier).
5. **Aide à l'esprit critique :** section *« Ce qui reste incertain »*, questions réflexes générées dynamiquement et transmission possible du rapport au journal du **QG**.

### 🧮 Méthodes mathématiques et IA utilisées
- **Score multicritères pondéré :**  
  `F = 0,30 · S_sources + 0,25 · S_ton + 0,20 · S_logique + 0,25 · S_IA`
- **IA embarquée (Classifieur Bayésien Naïf Multinomial) :**  
  Environ 70 traits lexicaux et rhétoriques en français ; chaque trait `w` détecté apporte un rapport de vraisemblance logarithmique `LLR(w) = ln(P(w | Fiable) / P(w | Intox))` avec lissage de Laplace (`α = 1`). La probabilité a posteriori `P(Fiable | texte)` est calculée via la sigmoïde logistique sur la somme des LLR, en affichant les mots contributifs.
- **Option IA générative (facultative) :** possibilité de renseigner localement une clé API Google Gemini pour extraire les affirmations clés et zones d'ombre sans exposer de secret dans le dépôt.
- **Logique & croisement réel :** détection de bornes mathématiques impossibles (`> 100 %` hors hausses), de températures irréalistes et comparaison avec la météo réelle **Open-Meteo** déjà chargée dans le Cockpit.
- **Calcul explicite de l'incertitude `U ∈ [8 %, 95 %]` :** combine la taille de l'échantillon (nombre de mots), la présence de données simulées ou estimées, l'absence de preuves externes vérifiables et l'écart-type `σ` entre les 4 sous-scores.

### ⚠️ Limites du résultat
- **Pas de vérification factuelle sur tout le web en temps réel :** hors données Open-Meteo locales (ou LLM optionnel), le module évalue la **qualité épistémique et la cohérence interne** du texte sans vérifier l'existence réelle d'une URL ou d'une étude externe.
- **Sensibilité à l'ironie et au contexte implicite :** une citation sarcastique peut déclencher des marqueurs sensationnalistes.
- **Outil d'aide à l'esprit critique :** le score oriente l'analyse et met en évidence les zones d'ombre, mais ne remplace pas le jugement humain ni le recoupement de sources primaires.

## 🛠️ Technologies

HTML, CSS et JavaScript sans framework. Carte : [Leaflet](https://leafletjs.com) + OpenStreetMap.
Sauvegarde dans le navigateur (`localStorage`) : rien n'est envoyé à un serveur,
les données de santé restent sur le téléphone.

## ⚠️ Limites connues

- Sans internet : la météo affichée est la dernière reçue (avec son heure), la carte n'affiche que les zones déjà vues.
- Le QG n'est pas un vrai serveur : les messages sont affichés dans l'onglet QG
  (en vrai, ils partiraient par liaison satellite).
- Le risque de tempête de sable est une estimation (vent, rafales, air sec).
- Le pouls et les robots sont simulés.
