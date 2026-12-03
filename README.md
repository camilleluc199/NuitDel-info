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

## 📱 Les 5 onglets

| Onglet | Rôle |
|---|---|
| 🧭 **Cockpit** | 4 blocs : « Le temps est-il bon ? », « Suis-je en forme ? », « Mon matériel est-il prêt ? », « Où suis-je ? » |
| ✅ **Tâches** | Tâches du jour avec heure limite, heure de réalisation, compteur et retards |
| 🎒 **Sortie** | Calcul du paquetage (eau, nourriture, matériel), vérification que les batteries tiennent toute la sortie, bouton « Tout est prêt » |
| 🧠 **Vigilance** | Test de réflexe, historique, détection d'une baisse, test automatique, alerte si pas de réponse |
| 📡 **QG** | Journal de tout ce qui est envoyé au QG + boutons de démo (orage, chaleur, serpent) |

Chaque bloc du cockpit suit la même présentation : un titre avec un verdict automatique
(✅ / ⚠️ / ❌), un conseil en une phrase, 4 cases colorées (vert / orange / rouge)
et un bouton qui ouvre une fenêtre de détails.

## ✅ Réel ou 🔘 simulé ?

| Donnée | Source |
|---|---|
| Météo actuelle, archives et prévisions | **Réel** — API gratuite [Open-Meteo](https://open-meteo.com) |
| Position, précision, vitesse, distances | **Réel** — GPS du téléphone |
| Batterie du téléphone, réseau | **Réel** — API du navigateur (batterie : Chrome / Edge) |
| Activité (immobilité) | **Réel** — accéléromètre du téléphone |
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
- Le QG n'est pas un vrai serveur : les messages sont affichés dans l'onglet QG.
- Le pouls et les robots sont simulés.
