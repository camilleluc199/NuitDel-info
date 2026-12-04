# 🧭 Assistant de survie — défi « IA frugale et inclusive »

Fonctionnalité intelligente intégrée au **Cockpit Explorateur** (sujet national de la Nuit de l'Info 2026 :
*l'assistance numérique d'un explorateur en conditions extrêmes*).

> **En une phrase** : un assistant qui répond aux questions de survie de l'explorateur
> (« j'ai été mordu par un serpent », « je suis perdu », « I am lost »…), **entièrement dans le téléphone,
> sans internet**, avec une base de connaissances de **25 Ko** et une réponse en **moins d'un millième de seconde**.

---

## 1. Le besoin

Un explorateur seul dans le désert du Namib :

- n'a **pas de connexion permanente** (liaison satellite lente, coûteuse, parfois coupée) ;
- n'a qu'**un téléphone**, avec une batterie limitée ;
- est **fatigué**, a chaud, et doit prendre vite la bonne décision ;
- peut parler **français ou anglais** (équipes internationales).

Une IA « classique » dans le cloud est inutilisable dans ces conditions. Il lui faut une aide **utile tout de suite,
même hors ligne, qui consomme presque rien et qui sait dire « je ne sais pas »**.

## 2. Ce que fait l'assistant (onglet **Assistant**)

| Fonction | Détail |
|---|---|
| Questions en langage naturel | On tape (ou on dicte) sa question avec ses mots, fautes comprises. |
| Réponse structurée | Résumé, étapes « Que faire », « À ne pas faire », bouton SOS pour les urgences. |
| **Source vérifiable** | Chaque fiche indique sa source (OMS, Croix-Rouge, OMM…). |
| **Niveau de confiance** | Élevée / moyenne / faible, avec une forme ET une couleur ET un texte. |
| **« Je ne sais pas »** | Si la question n'est pas comprise, l'assistant le dit et propose des pistes, au lieu d'inventer. |
| Explication | « Mots compris : mordu, serpent — 0,20 ms » : on voit pourquoi cette réponse. |
| **Conseils du moment** | L'assistant lit l'état du cockpit (UV, chaleur, eau, sable, serpent…) et propose les fiches utiles **sans qu'on demande**. |
| **Bilingue FR / EN** | Langue détectée automatiquement, ou choisie (Auto / Français / English). |
| **Voix** | Lecture de la réponse à voix haute (voix du téléphone, marche hors ligne). Dictée de la question si le navigateur le permet. |
| **Assistant vocal** | Bouton micro sur tous les onglets : « envoie un message au QG… », « SOS », « où est le camp ? »… L'appli comprend la commande (mêmes outils de traitement du langage + règles), l'exécute et répond à voix haute. Les commandes peuvent aussi être tapées. |
| Mesures en direct | Taille de la base, temps de réponse, mémoire, état hors ligne, fichiers chargés sans réseau. |

La base contient **22 fiches** : morsure de serpent, piqûre de scorpion, coup de chaleur, déshydratation, coup de soleil,
froid de la nuit, tempête de sable, orage et crue, je suis perdu, s'orienter sans GPS, appeler les secours, malaise,
saignement, chute/entorse, sable dans les yeux, ampoules, fatigue, préparer une sortie, panneaux solaires,
batterie du téléphone, eau potable, robot QrX16.

## 3. Méthode : pourquoi pas un gros modèle de langage ?

Un grand modèle de langage demande un serveur et internet. Même un **petit modèle quantifié** pèse en général
**plusieurs centaines de Mo**, met plusieurs secondes à répondre sur un téléphone modeste, vide la batterie,
et peut **inventer** une réponse fausse — inacceptable pour un conseil de premiers secours.

Nous avons choisi une **IA hybride, classique et explicable** (traitement automatique du langage + recherche documentaire + règles) :

1. **Nettoyage** : minuscules, accents et ponctuation enlevés.
2. **Mots vides** retirés (« le », « de », « the »…), **synonymes** ramenés au vocabulaire des fiches (« paumé » → « perdu », « tordu » → « entorse »).
3. **Racinisation** légère : « morsures » → « morsur », « piqué » → « piqu » (français et anglais).
4. **Correction des fautes de frappe** : distance d'édition (lettre en trop, en moins, changée ou inversée), seulement pour les mots de 5 lettres ou plus, en gardant la première lettre — pour éviter les fausses corrections (« tordu » ≠ « mordu »).
5. **Classement TF-IDF** pondéré : un mot-clé compte 3, un mot du titre 2, un mot du résumé 1 ; un mot rare compte plus qu'un mot fréquent.
6. **Confiance** = part du score maximum possible atteinte par la meilleure fiche, abaissée si deux fiches sont à égalité ou si tout repose sur des corrections de fautes. En dessous du seuil : **pas de réponse inventée**.
7. **Règles de contexte** : « si la case UV est rouge → fiche Coup de soleil », etc. (14 règles).

Avantages : **25 Ko**, **instantané**, **hors ligne**, **explicable** (on affiche les mots compris), **les réponses viennent toujours de fiches écrites et sourcées** (aucune réponse générée au hasard).

## 4. Gestion responsable

- **Données personnelles** : les questions ne sont **ni envoyées ni enregistrées**. Tout le calcul se fait dans le téléphone. Les données de santé (pouls, eau, réflexes) restent dans le navigateur (`localStorage`) et ne partent qu'au QG choisi par l'explorateur.
- **Réponses incertaines** : niveau de confiance toujours affiché ; « Question non comprise » plutôt qu'une mauvaise réponse ; « Confiance moyenne : vérifie que c'est bien ta situation » quand c'est douteux.
- **Santé** : chaque réponse rappelle que les fiches **ne remplacent pas un médecin** et propose le **SOS** pour les urgences.
- **Données périmées** : hors ligne, la météo affichée est la dernière reçue, **avec son heure** (« Hors ligne : météo reçue à 00:34. Les valeurs peuvent avoir changé »).

## 5. Fonctionnement hors ligne

| Élément | Hors ligne ? | Comment |
|---|---|---|
| L'application entière | ✅ | **Service worker** (`sw.js`) : les fichiers sont gardés dans le téléphone après la 1re visite. Application installable (PWA, `manifest.json`). |
| Assistant de survie | ✅ | Base de connaissances et moteur dans le téléphone. |
| Lecture à voix haute | ✅ | Voix intégrées au téléphone. |
| Météo | ⚠️ partiel | Dernière météo reçue (avec les prévisions sur 7 jours), affichée avec son heure. |
| Messages au QG | ⚠️ différé | File d'attente : envoyés automatiquement au retour du réseau, **alertes en premier**. |
| SOS | ⚠️ différé | Enregistré dans le journal, renvoyé toutes les 2 min et dès le retour du réseau ; SMS possible sans internet. |
| Boussole, GPS, coucher du soleil, SOS, lampe | ✅ | Capteurs du téléphone et calcul astronomique local. |
| Carte | ⚠️ partiel | Les morceaux de carte déjà vus restent en cache. |
| Dictée vocale | ❌ souvent | Selon le navigateur, la reconnaissance vocale passe par internet : on peut toujours taper. |

## 6. Mesures (refaites le 4 décembre 2026, version finale)

**Environnement de test** : navigateur Chromium 158 (moteur de Chrome), écran simulé de téléphone 390 × 844,
machine virtuelle Linux, 2 cœurs Intel Xeon 2,1 GHz, 8 Go de mémoire. Application servie en local (`python -m http.server`).
La machine de test n'a pas accès à internet : la phase « avec internet » utilise une réponse Open-Meteo enregistrée,
servie comme si elle venait du réseau. La phase « hors connexion » coupe le serveur **et** le réseau du navigateur.

| Mesure | Valeur |
|---|---|
| Taille de la base de connaissances (`connaissances.js`) | **27,2 Ko** (9,7 Ko compressé) |
| Taille du moteur de l'assistant (`assistant.js`) | 20,8 Ko (7,4 Ko compressé) |
| Taille du croupier « Vrai ou Bluff ? » (`casino.js`, voir section 7) | 21,2 Ko (7,4 Ko compressé) |
| Taille de toute l'application (18 fichiers, dessins compris) | **481 Ko** (138 Ko compressé) |
| Construction de l'index au démarrage | **7 ms** |
| Vocabulaire indexé | 455 racines, 22 fiches |
| Temps de réponse moyen de l'assistant (2 000 questions) | **0,018 ms** |
| Temps de choix d'une carte par le croupier (2 000 tirages) | **0,011 ms** |
| Mémoire JavaScript de toute la page | environ 9,5 Mo |
| Rechargement de la page **hors connexion** | **0,11 s** (14 fichiers sur 14 servis depuis le téléphone, 455 Ko de réseau économisés) |
| Requêtes réseau par question | **0** (mesuré pendant la question) |

L'onglet **Assistant → Frugalité** (ligne repliée « Voir les mesures ») affiche ces mesures en direct sur l'appareil utilisé.

## 7. Une 2ᵉ IA frugale : le croupier « Vrai ou Bluff ? » (onglet Jeux)

Pour faire **réviser** les bons réflexes, et pas seulement répondre aux questions : le serpent-croupier affirme une règle
de survie, l'explorateur mise des jetons (sans valeur réelle) sur « Vrai » ou « Bluff ! ». 48 cartes, chacune reliée à une
fiche de la base de connaissances (même source vérifiable). L'IA, **sans réseau et explicable** :

- lit le cockpit avec les mêmes règles que l'assistant : un thème lié à une case rouge sort 6 fois plus souvent ;
- estime la maîtrise de chaque thème (règle de Laplace : (bonnes + 1) / (total + 2)) et repose les thèmes mal connus ;
- adapte son taux de bluff aux habitudes du joueur ;
- affiche toujours « Pourquoi cette carte ? » et renvoie vers la fiche qui explique la réponse.

Les statistiques restent dans le téléphone (`localStorage`), rien n'est envoyé.

## 8. Démonstration (scénario et captures)

**Situation** : l'explorateur est en sortie, sans réseau, et se fait mordre par un serpent.

1. **Avec internet** : ouvrir l'appli (adresse GitHub Pages ou serveur local). Le cockpit charge la météo.
   Dans **Assistant**, la partie « Pour maintenant » propose déjà des fiches selon les cases orange ou rouges.
2. **Couper le réseau** : outils de développement (F12) → onglet **Network** → **Offline** (ou mode avion sur le téléphone). Recharger la page : **elle s'ouvre quand même**, avec la dernière météo reçue et son heure.
3. Taper « *j'ai été mordu par un serpent* » → fiche **Morsure de serpent**, confiance élevée, étapes, « À ne pas faire », source OMS, bouton **SOS**.
4. Appuyer sur **Lire à voix haute** : la fiche est lue, toujours hors ligne.
5. Taper « *serpnet morssure* » (fautes) → la bonne fiche, mais **confiance moyenne** et les corrections affichées.
6. Taper « *I am lost* » → réponse **en anglais**.
7. Taper « *recette de crêpes* » → **« Question non comprise »** : l'assistant n'invente pas.
8. Onglet **Jeux** : le croupier « Vrai ou Bluff ? » marche aussi hors ligne.
9. Appuyer sur **SOS** (onglet Outils) : le message part dans la file d'attente du QG (« en attente »).
10. **Remettre le réseau** : les messages en attente partent, alertes en premier.

**Captures** (dossier `captures/`, prises automatiquement pendant le test ci-dessus) :

| Avec internet | Hors connexion |
|---|---|
| ![Cockpit en ligne](captures/1-en-ligne-cockpit.png) | ![Cockpit hors ligne : dernière météo reçue, avec son heure](captures/3-hors-ligne-cockpit.png) |
| ![Assistant en ligne](captures/2-en-ligne-assistant.png) | ![Assistant hors ligne : même réponse](captures/4-hors-ligne-assistant.png) |

| Fautes de frappe (hors ligne) | Question hors sujet (hors ligne) | Croupier (hors ligne) |
|---|---|---|
| ![Confiance moyenne et corrections](captures/5-hors-ligne-fautes.png) | ![Question non comprise](captures/6-hors-ligne-non-comprise.png) | ![Vrai ou Bluff hors ligne](captures/7-hors-ligne-croupier.png) |

## 9. Reproduire et tester

```bash
git clone https://github.com/camilleluc199/NuitDel-info.git
cd NuitDel-info
python -m http.server 8000
# puis ouvrir http://localhost:8000 dans Chrome ou Edge
```

Le service worker ne s'active que sur un site `http(s)` (pas en ouvrant le fichier directement).
Le plus simple sur téléphone : **GitHub Pages** (Settings → Pages → branche `main`).

**Questions de test et résultat attendu** :

| Question | Fiche attendue | Confiance |
|---|---|---|
| j'ai été mordu par un serpent | Morsure de serpent | élevée |
| un scorpion m'a piqué | Piqûre de scorpion | élevée |
| je me sens confus et j'ai très chaud | Coup de chaleur | élevée |
| je me suis tordu la cheville | Chute, entorse ou fracture | élevée |
| tempette de sabel | Tempête de sable | moyenne (fautes corrigées) |
| I was bitten by a snake | Snake bite (en anglais) | élevée |
| quelle est la capitale de la France | — | « Question non comprise » |

## 10. Limites et pistes

- La base contient 22 fiches : elle se complète facilement (un objet par fiche dans `connaissances.js`).
- Le moteur comprend les mots, pas les phrases complexes ni les négations (« je n'ai **pas** été mordu »).
- Langues : français et anglais. **Arabe et hassaniya non faits** : il faudrait traduire les fiches et adapter la racinisation (le moteur, lui, n'a pas besoin de changer).
- Les sources sont indiquées par organisme et document ; un lien direct par fiche serait un plus.
- Piste : un petit modèle de langage local pourrait reformuler les réponses, **en gardant les fiches comme seule source** (RAG léger).
