# 🧭 Cockpit Explorateur — Nuit de l'Info 2026

Application web d'assistance numérique pour un explorateur seul en conditions extrêmes
(mission « Seul dans le Namib »). L'explorateur est fatigué : l'appli surveille pour lui
la météo, sa santé, son matériel et sa position, et l'alerte seulement quand c'est utile.

## ▶️ Lancer l'application

Aucune installation : ouvrir `index.html` dans **Chrome** ou **Edge**.

- Affichage téléphone sur PC : `F12` puis `Ctrl + Maj + M`.
- Fausse position GPS (pour se mettre dans le désert) : `F12` → `⋮` → *More tools* → *Sensors*,
  latitude `-24.85`, longitude `15.42`.
- Sur un vrai téléphone, le GPS et le capteur de mouvement demandent un site en **https**
  (par exemple avec GitHub Pages : *Settings* → *Pages* → branche `main`).

## 📱 Les 6 onglets

| Onglet | Rôle |
|---|---|
| 🧭 **Cockpit** | 4 blocs : Météo (avec UV, froid de la nuit, rafales, risque de tempête de sable), Santé, Technologie (téléphone et robots), Position |
| ✅ **Tâches** | Tâches du jour avec heure limite, heure de réalisation, compteur et retards |
| 🎒 **Sortie** | Calcul du paquetage (eau, nourriture, matériel), vérification que les batteries tiennent toute la sortie, bouton « Tout est prêt » |
| 🧠 **Vigilance** | Test de réflexe, historique, détection d'une baisse, test automatique, alerte si pas de réponse |
| 📡 **QG** | Petit rond en haut à gauche de chaque onglet, avec un badge pour les alertes non vues. Journal de tout ce qui est envoyé au QG, file d'attente hors ligne (les messages partent au retour du réseau, les alertes en premier), boutons de démo (orage, chaleur, serpent, tempête de sable) |
| 🧰 **Outils** | Boussole avec flèches vers le camp et l'hélisurface, direction écrite en toutes lettres, coucher du soleil calculé hors ligne, SOS en morse (écran, vibration, son, position au QG), lampe |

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

## 🗂️ Fichiers

- `index.html` : structure des écrans
- `style.css` : apparence
- `app.js` : tout le fonctionnement, découpé en parties numérotées et commentées

## 🛠️ Technologies

HTML, CSS et JavaScript sans framework. Carte : [Leaflet](https://leafletjs.com) + OpenStreetMap.
Sauvegarde dans le navigateur (`localStorage`) : rien n'est envoyé à un serveur,
les données de santé restent sur le téléphone.

## ⚠️ Limites connues

- Sans internet : pas de nouvelle météo ni de carte (le reste de l'appli fonctionne).
- Le QG n'est pas un vrai serveur : les messages sont affichés dans l'onglet QG
  (en vrai, ils partiraient par liaison satellite).
- Le risque de tempête de sable est une estimation (vent, rafales, air sec).
- Le pouls et les robots sont simulés.
