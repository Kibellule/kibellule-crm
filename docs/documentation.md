# Kibellule CRM — plugin pour Super Productivity

- **Version actuelle** : 1.7.1
- **Super Productivity** : 20.1.0 minimum (`minSupVersion`)
- **Identifiant du plugin** : `kibellule-crm`
- **Langues** : français, anglais (anglais pour toutes les langues autres que le français)

Kibellule CRM réunit les anciens plugins **CRM Clients** (1.7.0) et **Canvas Markdown** (1.11.1), renommés **CRM** et **Canvas**. Le plugin ajoute deux entrées au menu de Super Productivity :
- **CRM** : contacts, entreprises, opportunités, échanges, devis et factures, relances et rentabilité, en réutilisant les projets, tâches, tags et le suivi du temps de SP ;
- **Canvas** : des surfaces infinies où l'on mélange notes Markdown, listes, liens web, photos, documents et fichiers kDrive.

---

## 1. Installation

1. Dans Super Productivity : **Paramètres › Plugins**, charger le fichier ZIP et confirmer l'installation.
2. **Activer le plugin** avec son interrupteur (liste « Plugins importés ») : dans SP 20.1.0, un plugin chargé depuis un ZIP est désactivé juste après l'installation (constaté en compilant SP 20.1.0, version web).
3. Deux entrées apparaissent dans le menu : **CRM** et **Canvas**, avec deux raccourcis clavier configurables (« Ouvrir le CRM », « Ouvrir Canvas »).
4. Une seule fois : créer un **dossier de tags « Clients »** dans le menu de gauche de SP (voir § 7).

> ⚠️ **Mise à jour** : charger le nouveau ZIP **sans supprimer** le plugin (les données sont gardées). **Supprimer** le plugin efface le CRM et tous les canvas. Un rappel de sauvegarde s'affiche dans le tableau de bord du CRM et dans la liste des canvas tous les 30 jours.
>
> Les anciens plugins `crm-clients` et `markdown-canvas` n'ont jamais été diffusés ; Kibellule CRM, avec son propre identifiant (`kibellule-crm`), ne lit pas leurs données.

Contenu du ZIP :

| Fichier | Rôle |
|---|---|
| `manifest.json` | Identité, version, langues, permission `deleteProject`, hook `taskCreated`, déclaration des données envoyées (WordPress mShots, Infomaniak kDrive) |
| `plugin.js` | Code chargé dans la fenêtre principale : menus, raccourcis, téléchargements, kDrive, liens, presse-papiers, canvas liés, tags automatiques |
| `index.html` | Page d'accueil qui contient les deux interfaces complètes (CRM et Canvas) |
| `i18n/fr.json`, `i18n/en.json` | Déclaration des langues pour la page des plugins |

---

## 2. Architecture de la fusion

**Organisation du dépôt**

| Chemin | Contenu |
|---|---|
| `src/crm/index.html` | Interface du CRM |
| `src/canvas/index.html` | Interface de Canvas (le tutoriel est inséré à la place de `/*@@TUTORIAL@@*/`) |
| `src/shell/index.html` | Page d'accueil qui affiche l'une ou l'autre interface |
| `src/tutorial/` | Contenu des deux canvas tutoriels, images et documents joints |
| `src/plugin.js` | Code exécuté dans la fenêtre principale de SP |
| `src/standalone/` | Canvas autonome, sans Super Productivity : voir [canvas-autonome.md](canvas-autonome.md) (jamais inclus dans le plugin) |
| `build.py` | Assemble `plugin/` et `dist/kibellule-crm-<version>.zip` (`python3 build.py`) |
| `tests/` | Tests Playwright avec une imitation de SP (`node tests/test.js`) |

- SP n'accepte qu'un `index.html` par plugin. Il contient une petite **page d'accueil** et les deux interfaces d'origine, chacune affichée dans un **cadre intérieur** (iframe `srcdoc`). Elles ne partagent ni styles ni variables, ce qui garde le code testé des deux plugins presque intact.
- Chaque cadre reçoit `PluginAPI` de la page d'accueil (`window.PluginAPI = parent.PluginAPI`).
- **Messages vers `plugin.js`** : SP n'accepte que les messages venant du cadre du plugin (contrôle de la source dans `PluginIndexComponent`). La page d'accueil relaie donc les messages des deux parties vers `plugin.js` et renvoie les réponses.
- **Choix de la partie affichée** : les entrées de menu CRM et Canvas appellent `showIndexHtmlAsView()` après avoir noté la vue demandée. Si l'interface est déjà affichée, SP ne la recharge pas (même route : vérifié dans `plugin-index.component.ts`). La page d'accueil interroge donc `plugin.js` (message `takePendingView`) toutes les 0,4 s tant qu'elle est visible. La dernière vue est mémorisée sur l'appareil.
- **CRM ↔ Canvas** : la passerelle non officielle `window.__spPluginBridge` n'existe plus. Les deux parties partagent maintenant les mêmes données : `plugin.js` lit et crée les canvas (`canvasList`, `canvasCreate`), et la page d'accueil bascule sur Canvas pour ouvrir le canvas demandé.
- Les clés de stockage des deux parties ne se chevauchent pas (CRM : `settings`, `projectTags`, `co_`, `ct_`, `op_`, `ix_` ; Canvas : `index`, `canvas_`, `card_`, `asset_`, `vault_`).
- **Taille** : SP refuse un `index.html` de plus de **1 Mo** (`MAX_PLUGIN_INDEX_HTML_SIZE`). La version 1.5.0 fait environ 690 Ko, images des tutoriels comprises.

---

## 3. Tutoriels

Au **premier lancement** de Canvas (aucun canvas existant), deux canvas sont créés et **épinglés** : **« Tutoriel Kibellule CRM »** (français, au-dessus) et **« Kibellule CRM tutorial »** (anglais, en dessous). Celui de la langue de SP s'ouvre.

- Ils présentent tout Kibellule CRM (CRM, liens avec SP, Canvas, kDrive, mises à jour) et contiennent chaque type de tuile : notes, liste « Premiers pas », lien vers Super Productivity (sans capture : elle demande ton accord), photo du tableau de bord du CRM, logo Kibellule affiché **sans tuile**, document joint (`Kibellule-CRM-aide-rapide.md` / `Kibellule-CRM-quick-help.md`), tuile transparente au titre masqué, fond « Nature » (FR) ou « Abstrait » (EN).
- kDrive est présenté par une **note** : une vraie tuile kDrive pointe vers le kDrive de l'utilisateur et a besoin de son jeton.
- Ils ne sont créés **qu'une fois** (réglage synchronisé `tutorialsDone`) : supprimés, ils ne reviennent pas.
- Les tuiles des tutoriels ne déclenchent pas le rappel de sauvegarde.
- La **note de bienvenue** des versions précédentes n'est plus ajoutée aux nouveaux canvas (elle faisait double emploi avec les tutoriels).

---

## 4. CRM

### 4.1 Ce qui vient de Super Productivity, ce qui est ajouté

| Besoin (article Notion) | Dans le plugin |
|---|---|
| Base **Contacts** | Ajoutée : fiche contact |
| Base **Entreprises** | Ajoutée : fiche entreprise |
| Base **Opportunités** (pipeline) | Ajoutée : fiche opportunité + vue Pipeline |
| Base **Interactions** | Ajoutée : échanges (journal) |
| Base **Tâches** | **Tâches SP** (rien de recréé) |
| Projet client | **Projet SP**, un par opportunité gagnée (un client peut en avoir plusieurs) |
| Regrouper les tâches d'un client | **Tag SP** du client (`👤 Nom`) |
| Temps passé | **Suivi du temps SP** du projet relié |
| Devis et factures | Faits dans **Indy** ; le CRM note numéro, date, échéance, montant, statut et lien |

---

### 4.2 Fonctions

#### Fiches
| Fiche | Champs |
|---|---|
| **Contact** | **Prénom et nom** (le tag utilise « Prénom Nom »), entreprise (vide = particulier ; un contact existant peut être rattaché depuis la fiche entreprise), fonction, email, téléphone, site web, adresse, source (**liste modifiable dans les paramètres**, ex. « Apporteur : Jean Martin ») + précision libre, **réseaux sociaux** (nombre libre, réseau reconnu automatiquement), statut (Prospect, Client actif, Client inactif, Partenaire), notes. Dernier échange calculé automatiquement. |
| **Entreprise** | Nom, case **« Indépendant »** (l'entreprise sert aussi de contact : statut, source, présence dans la liste des contacts et le tableau de bord, sans fiche « Sans nom »), secteur, taille, site web, email, téléphone, adresse, SIRET, n° de TVA, réseaux sociaux, notes. Synthèse : CA gagné, pipeline, temps passé sur les projets gagnés (et taux horaire obtenu), nombre de contacts. |
| **Opportunité** | Titre, **service** (liste des services vendus dans les paramètres), étape (Qualification › Proposition envoyée › Négociation › Gagné / Perdu), contact, entreprise, type de prix (**Forfait** ou **Au temps passé**), **montant prévu**, probabilité (sinon automatique selon l'étape : 20 / 50 / 75 %), clôture estimée, projet SP, notes, **devis** et **factures**. |
| **Échange** | Date, type (Appel, Email, Réunion, Message, Autre), contact, entreprise, opportunité, résumé ; option « Créer une tâche de suivi ». **Modifiable** après coup (icône crayon au survol). |

Boutons d'email, de téléphone et de site : ouvrent le lien (`mailto:`, `tel:`, `https:`) depuis `plugin.js`.

#### Vues
- **Fiches** : les boutons « Échange » et « Opportunité » sont dans leurs cartes (plus en double dans l'en-tête). Carte **Opportunités et projets** : bouton « + Opportunité », projet SP lié, suppression (🗑).
- **Supprimer une opportunité / un projet** : si le projet est en cours, une alerte conseille de le clôturer plutôt (la suppression sert pour un essai ou une erreur) ; option pour supprimer aussi le projet SP et toutes ses tâches.
- **Ordre du menu** : Tableau de bord, Contacts, Entreprises, Pipeline, Échanges, Paramètres.
- **Tableau de bord** : pipeline en cours (et pondéré), gagné **cette semaine / ce mois / ce trimestre / cette année** (au choix), factures à encaisser (et en retard), relances des 7 prochains jours (retards en rouge), projets gagnés en cours avec barre de budget temps, prospects chauds (échange il y a moins de 7 jours), clients à recontacter (aucun échange depuis plus de 90 jours, réglable), derniers échanges.
- **Tuiles du tableau de bord** (sous la ligne d'indicateurs) : déplaçables par leur poignée ⠿ (glisser-déposer, entre les deux colonnes aussi) ou via le menu **⋯** (↑, ↓, autre colonne) ; **couleur** au choix dans ce menu (13 couleurs comme Canvas, par défaut ou transparente). Disposition et couleurs enregistrées dans les paramètres (synchronisées).
- **Projets gagnés en cours** : client (contact ou entreprise) et code client affichés sous chaque projet.
- **Dernière vue** : en revenant au CRM depuis une autre vue de SP, la dernière page consultée est réaffichée (mémorisée sur l'appareil) ; « Retour » ramène à la liste correspondante.
- **Pipeline** : colonnes par étape avec total, **glisser-déposer** pour changer d'étape (sur mobile : changer l'étape dans la fiche). Une opportunité ne sort jamais du pipeline : les colonnes Gagné et Perdu sont triées de la plus récente à la plus ancienne et filtrées par **période** (ce mois, ce trimestre — par défaut —, cette année, tout) ; les opportunités en cours restent toujours visibles. Filtres par **client** (entreprise ou contact) et par **service**. Badges sur les cartes gagnées : Terminé, Payé, En retard.
- **Contacts** et **Entreprises** : recherche, filtre par statut.
- **Échanges** : journal de tous les échanges, recherche, filtre par type.

#### Client d'une opportunité
- Entreprise renseignée → le client est l'entreprise ; sinon → le contact lui-même (un salarié peut donc aussi être client à titre personnel).

#### Prix des services
- Dans **Paramètres › Services vendus**, chaque service peut avoir un **prix** (facultatif, HT ou TTC selon le réglage).
- Choisir le service (fenêtres « Nouvelle opportunité » / « Nouveau prospect » ou fiche opportunité) **pré-remplit le « Montant prévu »**.
- Le montant reste **modifiable** pour un projet particulier : la fiche rappelle alors le prix du service (« adapté pour ce projet ») avec un bouton **Remettre**.
- Un montant modifié à la main n'est jamais écrasé ; un montant égal au prix du service suit le changement de service.

#### Saisie des durées
- L'unité est obligatoire : `20min`, `45mn`, `2h`, `1h30`, `1,5h` ou `1:30`. Un nombre seul (`20`) est refusé (ambigu : minutes ou heures ?) : le champ passe en rouge, un message précise le format, et rien n'est créé.
- À la sortie du champ, la durée est remise en forme (`90min` → `1h30`).

#### Projet SP et étapes
- Le projet SP ne se crée que pour une opportunité **gagnée** : avant, la zone « Projet SP » est grisée avec une explication.
- Opportunité **perdue** alors qu'un projet ou des tâches de suivi existent : fenêtre de choix — garder le projet, **terminer ses tâches et le masquer du menu** (par défaut, réversible dans SP), ou **le supprimer avec ses tâches** ; et terminer les tâches de suivi de l'opportunité. Archiver au sens de SP reste à faire dans SP (action réservée, inaccessible aux plugins).
- La suppression d'un projet SP nécessite la permission `deleteProject`, déclarée dans le manifeste depuis la 1.6 (dans SP 20.1.0 l'appel est refusé sans elle : la suppression proposée en 1.3–1.5 échouait).

#### Tâches types par service
- **Paramètres › Services vendus › Tâches** : liste des tâches qui composent le projet, avec sous-tâches (case « sous » : sous-tâche de la tâche au-dessus) et temps prévus (`2h`, `1h30`, `45min`). Total prévu affiché ; ↑ pour réordonner, Entrée pour ajouter une ligne.
- Quand une opportunité de ce service est **gagnée**, la fenêtre propose (coché par défaut) de créer ces tâches dans le projet SP, avec les tags du contact, de l'entreprise et du service. Aussi proposé à la création manuelle du projet, et via « Ajouter les tâches types » dans la carte « Tâches du projet » si le projet a été relié autrement (une seule fois par opportunité).
- Une tâche qui a des sous-tâches prend la somme de leurs temps (règle de SP) ; son propre temps est ignoré.
- SP ajoute les nouvelles tâches en haut de la liste : elles sont créées dans l'ordre inverse pour garder l'ordre du modèle (à vérifier dans SP).

#### Tâches du projet (fiche opportunité)
- Liste des tâches et sous-tâches du projet SP relié, avec temps estimé (modifiable : `2h`, `1h30`, `45min`, ou un nombre d'heures) et temps passé ; total estimé du projet.
- Ajout de tâches (Entrée pour valider) et de sous-tâches (+). Les tâches sont créées dans le projet SP avec les tags du contact, de l'entreprise et du service ; les sous-tâches n'ont pas de tags dans SP (règle de SP).
- Dès qu'une tâche a des sous-tâches, SP remplace son estimation par la somme du temps restant de ses sous-tâches (vérifié dans le code de SP) : estimer alors les sous-tâches.
- **Tâches créées directement dans SP** dans un projet relié : elles reçoivent aussi ces tags (hook `taskCreated` dans `plugin.js`, qui lit la clé `projectTags` tenue à jour par le CRM). Les tâches déjà présentes sont complétées à l'ouverture du CRM (50 par passage).

#### Projets SP : nommage
- Un projet par opportunité gagnée, nommé selon un **modèle réglable** : `{client} – {service}` (par défaut), `{service} – {client}`, `{client} – {titre}` ou `{titre}`.
- `{client}` est le **code client** (3 caractères) : celui saisi sur la fiche contact ou entreprise, sinon les initiales du contact (`JV`) ou les 3 premières lettres de l'entreprise (`MIC`). Exemple : `JV – Charte graphique`. Le code est demandé dans la fenêtre « Gagné » s'il n'est pas encore saisi.
- Si le nom existe déjà : l'année est ajoutée (`KRISTO PHOTOS – Charte graphique 2027`), puis un numéro.
- Recommandation : garder le client en premier (tous ses projets se suivent), et **archiver** dans SP les projets terminés pour garder le menu court. Les dossiers de projets de SP restent possibles, mais à la main (aucune API pour y ranger un projet).

#### Canvas liés (avec Canvas ≥ 1.10)
- Les fiches contact, entreprise et opportunité listent les canvas liés au tag du client (contact, son entreprise, ses contacts) ou aux projets de ses opportunités.
- Clic → Canvas s'ouvre sur ce canvas. Bouton **+ Canvas** : crée un canvas déjà lié au client (et au projet depuis une opportunité), puis l'ouvre.
- Fonctionne grâce à une **passerelle non officielle** (voir § 7) ; sans elle, un message d'aide s'affiche.

#### Projets et tâches dans les fiches
- Les fiches contact et entreprise listent les projets SP de leurs opportunités gagnées, avec le temps passé et **toutes les tâches du projet** (à faire, cochables, ouvrables dans SP). Les projets terminés sont repliés.

#### Rentabilité (fiche opportunité)
- **Temps passé** = somme du temps des tâches du projet SP relié, **tâches archivées comprises**. Seules les tâches principales sont comptées (le temps d'une tâche parente est déjà la somme de ses sous-tâches).
- **Taux horaire réel** (ou **TJM réel**) = montant prévu ÷ temps passé : affiché **seulement après « Clôturer le projet »** (en cours de projet il serait trompeur). La clôture note la date de fin, **demande quoi faire des tâches non terminées** (les laisser, ou les marquer terminées, sous-tâches comprises), signale ce qui reste à facturer, puis affiche le taux réel (vert / rouge) et un bilan. « Rouvrir » annule la clôture.
- En cours de projet : budget temps consommé et temps restant avant de passer sous l'objectif.
- **Budget temps** = montant prévu ÷ objectif, avec barre de progression et message « Reste X avant de passer sous l'objectif » ou « Dépassement de X : le forfait était sous-évalué ».
- Rappel de l'estimation des tâches saisie dans SP.

#### Devis et factures (Indy)
- Lignes saisies à la main : n°, date, (échéance pour les factures), montant, statut, lien vers Indy.
- Statuts devis : Brouillon, Envoyé, Accepté, Refusé (au choix).
- **Factures : règlements** (acomptes, paiements en plusieurs fois) : chaque facture a sa liste de règlements (date, montant), avec **+ Règlement** et **Tout payé** (ajoute le solde restant, daté du jour). Le statut est **calculé** : Envoyée (aucun règlement), **Partiellement payée**, Payée (solde nul). **En retard** s'affiche si l'échéance est passée et qu'il reste un solde. Les factures « Payées » des versions précédentes sont reprises comme un règlement du montant total.
- Totaux : facturé, encaissé (somme des règlements), à encaisser (**reste dû réel**), reste à facturer (montant prévu − facturé). Le tableau de bord « Factures à encaisser » additionne les restes dus.

#### Tâches et tags dans Super Productivity
- Toute tâche créée depuis le CRM est une **vraie tâche SP** : avec le **tag du client**, dans le **projet de l'opportunité** s'il existe, sinon dans la **Boîte de réception** (`INBOX_PROJECT`, toujours indiqué explicitement : sans projet, SP mettrait la tâche dans le contexte affiché).
- Cocher une tâche dans le CRM la termine dans SP ; cliquer sur son titre l'ouvre dans le panneau de SP (`selectTask`).
- **Tags** : un par type, avec **icône** et **couleur** propres — contact (icône personne, bleu), entreprise (icône entreprise, orange), service (icône étiquette, vert). Plus d'emoji en préfixe (SP affichait l'icône et l'emoji, en double) ; un préfixe reste réglable dans les paramètres. Les tags des versions précédentes sont convertis une fois (emoji retiré, icône et couleur ajoutées) ; les tags qui ne sont reliés à aucune fiche (après une perte de données) se convertissent via « Récupérer ».
- **Tags d'une tâche** : contact **et** son entreprise (ou l'inverse), plus le **service** de l'opportunité. Le tag d'un service est créé dès l'ajout du service dans les paramètres, et renommé avec lui.
- **Tag client** : Le « client » est l'entreprise, ou le contact lui-même s'il n'a pas d'entreprise. Le tag est créé à la première tâche, au passage en « Gagné », ou par le bouton « Créer le tag client ». Il est renommé avec l'entreprise.

#### Automatisations (reprises de l'article)
| Déclencheur | Action |
|---|---|
| Opportunité → **Proposition envoyée** | Tâche « Relancer : … » à J+7 (réglable) |
| Opportunité → **Gagné** | Fenêtre : contact en « Client actif », création du projet SP, création du tag client ; date de gain notée |
| Client actif **sans échange depuis 30 jours** (réglable) | Tâche « Prendre des nouvelles de … » ; vérifié **à l'ouverture du CRM**, au plus 10 à la fois, une seule fois par période sans échange |
| Bouton **Nouveau prospect** | Crée contact + entreprise (existante ou nouvelle) + première opportunité |

#### Paramètres
- Devise (EUR, CHF, USD, CAD, GBP) ; montants **HT** ou **TTC** (libellé utilisé partout, aucune conversion).
- Objectif en **taux horaire** (par défaut) ou en **TJM** + heures par jour.
- Relances automatiques : activées ou non, délais.
- Préfixe des tags clients.
- **Sauvegarde** : export / import JSON, export des contacts en CSV (séparateur `;`, compatible Excel). Date de la dernière sauvegarde affichée.
- **Récupérer depuis Super Productivity** : après une suppression du plugin, recrée des fiches à partir des tags `👤` / `🏢` / `🏷️` restés dans SP, et des opportunités gagnées à partir des projets (un projet « Client – Service [année] » est rattaché au client et au service correspondants). Les échanges, devis, factures et notes ne sont pas récupérables ainsi.

---

---

## 5. Canvas

### 5.1 Fonctions

#### Barre du haut (1.6.0)
La barre flotte au-dessus du canvas, en trois groupes, avec les noms des commandes affichés (ils passent en bulle d'aide quand la fenêtre est étroite, sauf « Ajouter ») :
- **à gauche** : titre du canvas, annuler / refaire ;
- **au centre** : **＋ Ajouter** (menu : Note, Liste, Lien, Photo, Document, kDrive, chacun avec une phrase d'explication), **✏️ Dessiner**, **🗄 Coffre** ;
- **à droite** : état de l'enregistrement et menu **Canvas** : fonds et tonalité (le menu reste ouvert pour comparer), lien vers un client ou un projet, magnétisme (interrupteur), export JPG ou Markdown, duplication, et **Supprimer le canvas…** en rouge, à l'écart.
- **Zoom** en bas à droite : −, pourcentage, +, tout afficher.
- **Bulles d'aide** au survol : nom de la commande et son raccourci.
- **Raccourcis** (hors saisie de texte, une fois le clic fait dans le canvas) : **N** menu Ajouter, **Maj+D** Dessiner, **K** Coffre, **F** tout afficher, Ctrl+Z / Ctrl+Maj+Z, Suppr, Échap. Vérifié dans le code de SP : ses raccourcis sont écoutés par sa propre page, et les frappes faites dans le cadre du plugin ne lui parviennent pas. Exceptions : les raccourcis **globaux** de l'application de bureau (par défaut Ctrl+Maj+X, afficher / masquer SP), captés par le système ; sur Mac, le menu de l'application déclare Cmd+Z, Cmd+Maj+Z, Cmd+Q et Cmd+W (passage jusqu'à Canvas non vérifié).
- Respect des réglages système « réduire les animations » et « réduire la transparence ».

#### Canvas (la « base de données »)
- Liste des canvas dans le menu de gauche ; **recherche plein texte** dans tous les canvas (notes, listes, liens, légendes, noms de fichiers).
- Créer, renommer, supprimer, **dupliquer** un canvas **depuis la liste** : bouton **⋯** au survol ou **clic droit** sur un canvas (Ouvrir, Renommer, Dupliquer, Épingler, Ranger dans un dossier, Enregistrer comme modèle, Supprimer ; pour un modèle : Nouveau canvas depuis ce modèle, Ne plus en faire un modèle). **Double-clic** sur un titre : renommer. Flèches haut / bas et Échap dans le menu.
- **Réordonner** par clic maintenu puis glisser (aussi d'un dossier à l'autre, ou vers « Épinglés »).
- **Dossiers** (bouton « + Dossier ») : renommer, supprimer (les canvas sont gardés), replier ; icône 📁 au survol d'un canvas pour le ranger.
- **Épingler** (icône punaise au survol) : le canvas reste en haut de la liste, hors des dossiers.
- **Menu compact** (‹ / ›) : colonne d'initiales.
- **Lien avec un client ou un projet** (menu **Canvas › Lier à un client ou un projet**) : un canvas peut être rattaché à un tag SP (les tags clients `👤 …` / `🏢 …` créés par le CRM sont proposés en premier, puis les tags de service `🏷️ …`) et/ou à un projet SP. Le nom s'affiche sur le bouton et dans la liste ; un **filtre** au-dessus de la liste n'affiche que les canvas d'un client ou d'un projet.
- **Fond par canvas** (menu **Canvas**, ligne Apparence) : Points (par défaut), Fleuri, Abstrait, Nature, Table en bois, Paysage de nuit. Dessinés en SVG dans le code, en version claire et sombre.
- Zoom (Ctrl + molette, boutons), déplacement de la vue, « Ajuster », **magnétisme** sur la grille.
- **Annuler / refaire** (boutons et Ctrl+Z / Ctrl+Maj+Z).

#### Tuiles
| Type | Détails |
|---|---|
| **Note** | Markdown (titres, gras, italique, barré, code, citations, listes, cases à cocher cliquables, liens). Double-clic pour éditer ; une barre de mise en forme (H1, H2, gras, italique) apparaît quand on sélectionne du texte. |
| **Liste** | Titre, cases à cocher qui barrent le texte, ajout de ligne (+ ou Entrée), poignée pour réordonner, suppression au survol. |
| **Lien** | Adresse, titre, description ; **capture du site** via le service WordPress mShots (accord demandé à la première utilisation). |
| **Photo** | Compressée (2000 px max, qualité 85 %), titre, légende, plein écran, téléchargement, affichage **sans tuile**. |
| **Document** | Tout type de fichier jusqu’à **500 Ko**, téléchargement ; les `.md` et `.txt` de moins de 100 Ko deviennent des notes. Au-delà de 500 Ko : message, et conseil d’utiliser une tuile kDrive ou un lien. |
| **kDrive** | Photos et documents **lus directement depuis kDrive** (rien n'est stocké dans Super Productivity), voir § 4. |
| **Coffre** | Liste de documents du **coffre à MD** (voir ci-dessous) ; clic sur un titre : document en plein écran ; **+** pour en ajouter, ✕ au survol pour en retirer (le document reste dans le coffre). |

Outils au survol d'une tuile : couleur (13 couleurs + **transparente**), afficher/masquer le titre, modifier, supprimer, télécharger, ouvrir dans kDrive.
- **Couleur aléatoire** à la création de chaque tuile.
- Titre masqué : la barre d'outils flotte au-dessus de la tuile, et une **poignée de déplacement** apparaît au survol (dans le coin des photos, au-dessus du coin gauche des autres tuiles).
- Ajout par boutons, **glisser-déposer** ou **coller** (photos, fichiers, liens, texte).
- **Cliquer-glisser une photo** déplace sa tuile ; un simple clic l'affiche en plein écran.
- **Molette** : maintenir le bouton central et bouger la souris déplace la vue. Le clic molette ne colle rien dans le canvas (sous Linux, il collait la dernière sélection) ; dans un champ de texte, il colle normalement.

#### Modèles de canvas (1.7.0)
- Un **modèle** est un canvas ordinaire marqué comme modèle : il se modifie comme les autres et se range dans la section **🧩 Modèles** de la liste de gauche (repliable ; survol : « nouveau canvas depuis ce modèle », « dupliquer »).
- **Créer depuis un modèle** : « + Nouveau » propose « Partir de » (canvas vierge ou un modèle ; titre vide = nom du modèle), ou menu **Canvas › Nouveau canvas depuis ce modèle** quand le modèle est ouvert. Sont copiés : tuiles, dessins, fond, tonalité, vue. Ne sont pas copiés : lien client ou projet, épinglage, dossier. Les canvas déjà créés ne changent pas si le modèle est modifié.
- **Enregistrer comme modèle** (menu Canvas d'un canvas ordinaire) : crée une **copie** rangée dans « Modèles » ; le canvas d'origine ne change pas. **Ne plus en faire un modèle** (menu Canvas d'un modèle) : il redevient un canvas ordinaire.
- **Depuis la fiche client du CRM** : « + Canvas » propose « Partir de » ; le canvas est créé par `plugin.js` avec les tuiles et dessins du modèle (clés `card_…` et `draw_…` copiées, méta écrite en dernier) et **lié au client**.
- **Modèles fournis** (une seule fois, dans la langue de SP, réglage synchronisé `templatesSeeded`) : Présentation de projet, Charte graphique, Séance de coaching (Project presentation, Brand guidelines, Coaching session). Modifiables ou supprimables.
- **Partager un modèle** : menu Canvas › **Exporter le modèle (.md)** ; le fichier porte `"template":true` dans `canvas-settings`, et **Importer** le range directement dans « Modèles » (photos comprises, intégrées au fichier).
- Photos : partagées entre un modèle et ses copies. Le nettoyage automatique vérifie tous les canvas, modèles compris, avant d'effacer une image.
- Pas de champs à remplir automatiquement (`{client}`, `{date}`) : non retenu.

#### Dessin sur le canvas
- Bouton **✏️ Dessiner** (Maj+D) : ouvre la **palette verticale** à gauche (outils, puis « Terminé »). Couleurs, remplissage, épaisseur et position n'apparaissent que quand ils servent : outil de forme actif ou sélection. Les dessins se posent **directement sur le canvas** : flèches entre des notes ou des photos, cadres autour d'un groupe de tuiles, etc.
- **Outils** (raccourci entre parenthèses, palette ouverte) : normal (Échap, qui ferme ensuite la palette), sélection (V), cadre (R), losange (D), ellipse (O), flèche (A), ligne (L), crayon à main levée (P), texte (T), gomme (E). Maj : carré, cercle, lignes à 45°.
- **Réglages** : couleur du trait (encre, 4 couleurs, autre couleur), remplissage (aucun + 4 teintes semi-transparentes), épaisseur (pour un texte : sa taille). Ils s'appliquent aussi aux dessins sélectionnés. L'**encre** est noire sur un fond clair et blanche sur un fond sombre.
- **Outil Sélection** : un rectangle tracé sur le fond sélectionne les tuiles et les dessins **entièrement** dedans ; Maj+clic ajoute ou retire un élément. Glisser un élément sélectionné déplace **toute la sélection**. Suppr efface la sélection (tuiles comprises), Ctrl+Z annule.
- **Outil normal** (barre fermée aussi) : un clic sur un dessin le prend et le déplace **comme une tuile** ; un cadre se prend par son bord, son intérieur reste le fond (la vue se déplace, les tuiles restent utilisables). Double-clic sur un texte : le modifier. Poignée pour redimensionner la forme sélectionnée (extrémités pour une ligne ou une flèche).
- **Plans** : par défaut, flèches, lignes, textes et tracés au crayon se posent **au-dessus** des tuiles ; cadres, losanges et ellipses **dessous** (ils entourent des tuiles sans les masquer). Boutons **Premier plan** / **Arrière-plan** de la barre (touches `]` et `[`) : ils agissent sur la sélection, dessins et tuiles. Un dessin au premier plan se prend par un clic même s'il passe sur une tuile.
- Les **flèches sont libres** : elles ne suivent pas une tuile déplacée seule (pour déplacer l'ensemble, utiliser la sélection).
- Avec un outil de dessin ou la sélection, les clics ne touchent pas le contenu des tuiles (pas de case cochée par erreur).
- Enregistrement : une clé par canvas (`draw_<id>`), formes vectorielles, tracés à main levée simplifiés, environ 230 Ko au plus par canvas (message au-delà). Synchronisé, inclus dans l'annulation, l'export JPG, l'export Markdown (dans `canvas-settings`), la sauvegarde et la duplication d'un canvas. Les textes dessinés ne sont pas fouillés par la recherche.

#### Tonalité du fond
- Menu **Canvas**, ligne **Tonalité** : **Auto** (suit le thème de Super Productivity, comme avant), **Clair** ou **Sombre**, pour chaque canvas. Elle s'applique au fond « Points » et aux fonds illustrés qui ont deux versions (Fleuri, Abstrait, Nature, Table en bois) ; « Paysage de nuit » reste sombre. Les tuiles gardent les couleurs du thème de SP.

#### Coffre à MD
- Bouton **🗄 Coffre** : tous tes documents Markdown, rangés dans le plugin et **synchronisés** sur tous tes appareils (une clé par document, `vault_<id>` ; les dossiers vides dans `vaultmeta`).
- **Dossiers** (colonne de gauche) : « Tous les documents », « Sans dossier », puis l'arborescence. **+ Dossier** (« / » pour un sous-dossier) ; au survol d'un dossier : renommer, ou supprimer le dossier **avec ses documents** (confirmation).
- **+ Nouveau**, **Importer des .md** (plusieurs fichiers) ou **Importer un dossier** : dans le dossier affiché. L'import d'un dossier du PC **garde son arborescence** et ignore les autres formats et les dossiers techniques (`node_modules`, dossiers cachés, `vendor`, `dist`, `build`…).
- **Aperçu avant chaque import** : nombre de documents, de dossiers, taille, fichiers ignorés. **300 documents au plus par import** (le coffre est synchronisé sur chaque appareil : importer un sous-dossier à la fois).
- **Réimport d'un fichier modifié** : reconnu par son chemin d'origine (ou, pour les documents plus anciens, par son titre). Choix : **remplacer** (par défaut, le document garde sa place dans les tuiles), garder l'ancienne version, ou garder les deux.
- **Sélection multiple** : cases à cocher, « Tout cocher (liste affichée) », puis **Déplacer vers…** un dossier ou **Supprimer**. Recherche dans les titres et le contenu.
- Chaque document : lecture **en plein écran** (Échap pour fermer), **Modifier** (titre et texte), **Télécharger (.md)**. Les cases à cocher sont cliquables en lecture et enregistrées.
- **Barre de mise en forme** en mode Modifier : titres H1 à H3, gras, italique, barré, code, liste à puces, liste numérotée, cases à cocher, citation, bloc de code, séparateur, lien web, lien vers un document. Un clic applique ou retire la mise en forme sur la sélection (ou les lignes sélectionnées). Les tuiles Note ont la même barre (sauf bloc de code et séparateur), qui apparaît quand on sélectionne du texte.
- **Liens entre documents** (notation Obsidian) : sélectionner un mot puis **📄 [[ ]]**, choisir le document (ou en créer un) → `[[Titre]]`, ou `[[Titre|mot]]` si le mot diffère du titre. Un lien vise un document par son titre (majuscules ignorées) ou par le nom de son fichier d'origine : les liens d'un dossier Obsidian importé fonctionnent. En lecture : clic → l'autre document, bouton **← retour** ; lien vers un document absent **barré** (clic : proposition de le créer). Les liens marchent aussi dans les tuiles Note.
- **Documents qui pointent ici** : liste en bas de chaque document, cliquable.
- **Renommage** : changer le titre d'un document met à jour les liens `[[…]]` des autres documents du coffre (pas ceux des tuiles Note).
- **Tuile Coffre** : « Ajouter une tuile Coffre au canvas », puis cocher les documents utiles à ce canvas.
- La **recherche** de la liste des canvas fouille aussi le coffre ; un clic sur un résultat ouvre le document.
- Le coffre fait partie de la **sauvegarde** JSON : documents, dossiers (y compris vides), liens. À l'import, un document déjà présent (même identifiant, ou même titre et même contenu) n'est pas recréé, et les tuiles Coffre sont reliées aux bons documents. L'export `.md` d'un canvas garde les références de la tuile Coffre.
- Pourquoi pas un dossier du PC relu en direct : un plugin ne peut pas lire un dossier de façon fiable et durable (accès au disque réservé aux plugins qui demandent l'exécution de code sur l'ordinateur, absent du web et du mobile). Le coffre fonctionne partout, y compris sur le téléphone.

#### Import / export
- **Canvas › Exporter en image (JPG)** : image du canvas (fond, tuiles, photos), nom de fichier modifiable.
- **Canvas › Exporter en Markdown (.md)** : Markdown lisible partout (le fond et le lien client/projet sont gardés dans le commentaire `canvas-settings`) ; chaque tuile est précédée d'un commentaire invisible (position, taille, couleur…), qui permet un **réimport à l'identique** (photos et documents inclus en base64, références kDrive conservées).
- **Importer › Importer un canvas (.md)** : accepte aussi un Markdown quelconque (découpé aux séparateurs `---`).
- **Sauvegarde / Importer une sauvegarde** : un fichier JSON avec tous les canvas et leurs fichiers.

#### Note de bienvenue
Présente les fonctions principales. Elle est ajoutée aux nouveaux canvas jusqu'à ce qu'on coche « Ne plus afficher cette note dans les nouveaux canvas » (réglage synchronisé).

---

### 5.2 kDrive (Infomaniak)

**Mise en place (une fois par appareil)**
1. Ouvrir <https://manager.infomaniak.com>, page de gestion des jetons API, créer un jeton.
2. Dans la fenêtre « Scopes », sélectionner **`drive` — Produits Drive** uniquement (`user_info` n'est pas nécessaire, vérifié).
3. Dans le plugin : **＋ Ajouter › kDrive**, coller le jeton (bouton **Coller**, ou Ctrl+V si le navigateur refuse l'accès au presse-papiers).
4. Le plugin trouve seul les kDrive accessibles : **aucun identifiant à saisir**.

Le jeton est stocké avec `PluginAPI.setSecret` : il reste sur l'appareil, sans synchro ni export.

**Fonctionnement**
- Explorateur : choix du kDrive, navigation dans les dossiers, miniatures (photos et PDF), sélection multiple. Le **dernier dossier ouvert est retenu** (par kDrive, synchronisé) : l’explorateur se rouvre à cet endroit, ou à la racine si le dossier a disparu.
- La tuile ne garde que la **référence** du fichier (kDrive, identifiant, nom).
- Ouverture dans kDrive (icône ↗) : éditeur en ligne pour DOCX/XLSX/PPTX/ODT/ODS/ODP (`/app/office/…`), lien interne pour le reste (`/app/drive/…/redirect/…`).

| | Application de bureau | Version web |
|---|---|---|
| Explorateur, ajout de fichiers | ✅ | ❌ (kDrive répond « 504 » aux requêtes venant du navigateur) |
| Aperçu des photos, miniature des PDF | ✅ | Remplacé par le nom du fichier |
| Ouvrir dans kDrive (↗) | ✅ | ✅ (le lien est ouvert par `plugin.js`) |
| Téléchargement par le plugin | Photos uniquement | — |

Adresses de l'API utilisées (trouvées dans le code source de l'app Android officielle kDrive) :
- `GET https://api.kdrive.infomaniak.com/2/drive/init?with=drives` — liste des kDrive
- `GET …/3/drive/{kDrive}/files/{dossier}/files?with=supported_by` — contenu d'un dossier (racine = `1`, pagination par `cursor`)
- `GET …/2/drive/{kDrive}/files/{fichier}/thumbnail | preview | download`
- En-tête `Authorization: Bearer <jeton>`

---

---

## 6. Données et synchronisation

Tout est enregistré avec `PluginAPI.persistDataSynced` et suit la synchronisation de Super Productivity.

### 6.1 CRM

Tout est enregistré avec `PluginAPI.persistDataSynced`, **une clé par fiche** (même principe que Canvas 1.4) :

| Clé | Contenu |
|---|---|
| `settings` | Paramètres |
| `co_<id>` | Entreprise |
| `ct_<id>` | Contact |
| `op_<id>` | Opportunité (avec ses devis, factures et tâches créées) |
| `ix_<id>` | Échange |

- La liste des fiches est lue avec `listSyncedDataKeys(préfixe)` (disponible dans SP 20.1.0, vérifié dans le code source).
- Relecture automatique sur `PERSISTED_DATA_CHANGED` et au retour au premier plan ; un champ en cours de saisie n'est pas écrasé.
- Les tâches, projets et tags sont relus sur le hook `DATA_CHANGED` (au plus toutes les 1,5 s), les tâches archivées au plus une fois par minute ou avec le bouton « Actualiser ».
- Suppression : la clé est réécrite vide (l'API n'a pas de suppression).

---

### 6.2 Canvas

Tout est enregistré avec `PluginAPI.persistDataSynced` (clés séparées) et suit donc la synchronisation de Super Productivity.

| Clé | Contenu |
|---|---|
| `index` | Ordre des canvas, **dossiers** (nom, ouvert/fermé) + réglages (magnétisme, menu compact, kDrive par défaut, note de bienvenue…) |
| `canvas_<id>` | Titre, vue, fond, lien client/projet, **dossier, épinglé**, ordre des tuiles |
| `card_<canvas>_<tuile>` | **Une clé par tuile** |
| `asset_<id>` (+ `asset_<id>_<n>`) | Photo ou document, en data URL ; découpé en morceaux de 200 Ko au-delà de 200 Ko |

- **Pourquoi une clé par tuile** : la synchro de Super Productivity garde la version la plus récente de chaque clé. Avec un seul bloc par canvas, un appareil écrasait les ajouts de l'autre. Une tuile par clé évite ce problème.
- **Relecture automatique** : quand la synchro apporte des données (hook `PERSISTED_DATA_CHANGED`) ou quand la fenêtre revient au premier plan. Une tuile en cours d'édition n'est pas écrasée.
- **Nettoyage des fichiers** : après suppression d'une tuile, ses fichiers ne sont vidés qu'au changement de canvas, pour que « Annuler » puisse la restaurer. Chaque appareil ne nettoie que ce qu'il a lui-même retiré. L'API n'a pas de suppression : une clé « supprimée » est réécrite vide.
- **Conversion automatique** des données des versions précédentes (un bloc par canvas → une clé par tuile).

---

---

## 7. Limites connues

### 7.1 CRM (vérifiées dans le code de SP 20.1.0)

- **Dossier de tags** : aucune fonction de l'API ne permet à un plugin de ranger un tag dans un dossier (`updateTagTree` ne fait pas partie des actions autorisées). Il faut glisser chaque nouveau tag client dans le dossier « Clients » à la main ; une notification le rappelle.
- **Lien CRM ↔ Canvas** : l'API ne permet pas à un plugin de lire les données d'un autre ni d'ouvrir son interface (`allowed-plugin-actions.const.ts`). Mais SP exécute tous les `plugin.js` dans la même fenêtre (`new Function`, `plugin-runner.ts`) : Canvas y expose `window.__spPluginBridge['markdown-canvas']` (lister, ouvrir, créer), que le `plugin.js` du CRM appelle. C'est **non officiel** : une future version de SP pourrait isoler les plugins ; le CRM afficherait alors un message d'aide. La fusion des plugins supprimera ce besoin.
- **Dossiers de projets** : comme pour les tags, aucune API pour ranger un projet dans un dossier.
- **Ouvrir un projet SP depuis le CRM** : non proposé, `setActiveWorkContext` change le contexte sans naviguer vers le projet.
- **Relances d'inactivité** : vérifiées seulement à l'ouverture du CRM. Si deux appareils ouvrent le CRM avant d'être synchronisés, une relance peut être créée en double.
- **Indy** : pas d'intégration ; saisie manuelle des références. Un MCP Indy existerait (à vérifier), utile pour la future partie IA.
- Montants : HT ou TTC est un libellé, il n'y a pas de calcul de TVA.
- Liens `mailto:` et `tel:` : ouverts par `plugin.js` (`window.open`) ; comportement réel dans l'application de bureau et sur mobile **à tester**.

---

### 7.2 Canvas

- **256 Ko par donnée enregistrée** (limite de Super Productivity) : les fichiers sont découpés, mais une seule tuile ne peut dépasser 240 Ko de texte.
- **500 Ko par fichier joint** (photos, documents, captures de sites), demandé par le mainteneur de Super Productivity : les fichiers sont dans les données synchronisées, envoyées à chaque appareil. Les photos sont recompressées (qualité puis taille, jusqu’à 800 px) pour viser 300 Ko ; un document plus lourd est refusé avec un message. À l’import d’un canvas `.md` ou d’une sauvegarde, un fichier trop lourd est remplacé par une note « fichier trop lourd, non importé ». L’API des plugins n’offre pas de stockage local non synchronisé : garder les fichiers hors synchro voudrait dire les perdre sur les autres appareils. Pour les gros fichiers, kDrive (rien n’est stocké dans SP).
- Sur mobile (Android/iOS), le téléchargement des JPG, photos et documents n'est pas disponible ; les exports texte (MD, sauvegarde) devraient fonctionner.
- La capture de site dépend de WordPress mShots (gratuit) ; elle peut prendre jusqu'à 2 minutes.
- Le clic droit (menu contextuel) n'est pas géré par le plugin.
- La description du plugin dans la page des plugins reste en français (non traduisible dans le manifeste).
- Le lien est stocké par identifiant : un canvas importé dans une autre installation de SP garde un lien vers un tag ou un projet qui n'y existe pas (affiché « tag supprimé » / « projet supprimé »).
- Le plugin CRM ne peut pas lire les données de Canvas (chaque plugin n'accède qu'à ses propres données) : la fiche client du CRM ne liste pas ses canvas.

---

- **Fusion** : la page d'accueil interroge `plugin.js` toutes les 0,4 s pour savoir si une entrée de menu a été cliquée ; un clic peut donc mettre jusqu'à une demi-seconde à changer de partie.
- Les limites ci-dessus qui parlent de la passerelle entre les deux plugins ne s'appliquent plus : le CRM lit directement les canvas.

---

## 8. Notes techniques — API de plugins de Super Productivity 20.1.0

Vérifiées dans le code source de Super Productivity (tag `v20.1.0`) ou par des tests réels. Utiles pour les prochains plugins.

**Fonctions selon l'endroit où le code tourne**
- Dans l'interface (`index.html`, iframe), **plusieurs fonctions n'existent pas** : `downloadFile`, `setSecret`/`getSecret`, `log`, `registerMenuEntry`, `registerShortcut`… Elles ne sont disponibles que dans `plugin.js`.
- Dans l'iframe, `formatDate`, `translate` et `getCurrentLanguage` sont **asynchrones** (elles renvoient une promesse).
- `cfg` ne contient **pas** la langue : utiliser `getCurrentLanguage()` et le hook `LANGUAGE_CHANGE`.

**Échanges entre l'iframe et `plugin.js`**
- L'iframe envoie `window.parent.postMessage({ type: 'PLUGIN_MESSAGE', messageId, message }, '*')`. Super Productivity le transmet au gestionnaire `PluginAPI.onMessage` de `plugin.js`.
- La réponse revient avec le type `PLUGIN_MESSAGE_RESPONSE` (ou `PLUGIN_MESSAGE_ERROR`) et le même `messageId`.

**Fichiers et réseau**
- `downloadFile` écrit **uniquement du texte UTF-8**. Pour un fichier binaire (JPG, PDF…), `plugin.js` crée un lien de téléchargement depuis un Blob dans la fenêtre principale (ordinateur et web).
- `PluginAPI.request` lit toujours la réponse comme du texte et **refuse les redirections**. Il ne convient donc pas pour récupérer des images ou des fichiers.

**Stockage**
- `persistDataSynced` accepte **256 Ko maximum par clé** (pas de limite sur le total) et regroupe les écritures rapprochées d'une même clé (une par seconde) sans en perdre.
- La synchro garde la version la plus récente **de chaque clé**.

**Sécurité du navigateur**
- L'iframe est isolée (`sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"`), sans `allow-downloads`. Sur le web, un onglet ouvert depuis l'iframe hérite de l'isolation : certains sites le refusent (LibreWolf : `NS_ERROR_DOM_COOP_FAILED`). Solution : ouvrir le lien depuis `plugin.js` (`window.open`).
- La politique de sécurité de l'app autorise les images externes et les requêtes vers n'importe quelle adresse (`img-src *`, `connect-src *`).

**Barre d'outils**
- La barre mesure si elle tient sur une ligne ; sinon les libellés sont masqués (icônes seules, nom complet en infobulle), puis le nom du lien est raccourci, puis masqué.

**Passerelle pour le CRM (non officielle)**
- `plugin.js` expose `window.__spPluginBridge['markdown-canvas']` : `listCanvases()`, `openCanvas(id)`, `createCanvas({ title, tagId, projectId })`. Possible parce que SP exécute tous les `plugin.js` dans la même fenêtre (`plugin-runner.ts`, `new Function`).
- L'ouverture passe par `showIndexHtmlAsView()` de Canvas lui-même ; l'interface récupère le canvas demandé par le message `takePendingOpen`.

**Entre plugins**
- Un plugin ne lit que ses propres données (`persistDataSynced` / `loadSyncedData` sont rangés par identifiant de plugin).
- Un plugin ne peut pas ouvrir l'interface d'un autre plugin (`showPluginPanel` refusé pour un autre plugin, `allowed-plugin-actions.const.ts`).
- Terrain commun : les tâches, projets et tags de SP, lisibles par tous les plugins.
- Aucune fonction ne permet de ranger un tag ou un projet dans un dossier du menu.

**Divers**
- Pour afficher « Français » dans la page des plugins : `"i18n": { "languages": ["fr", …] }` dans le manifeste, plus un fichier `i18n/<langue>.json` dans le ZIP.

---

---

## 9. Historique des versions

| Version | Principaux changements |
|---|---|
| 1.7.1 | **Actions depuis la liste de gauche** : bouton ⋯ et clic droit sur un canvas (renommer, dupliquer, épingler, dossier, modèle, supprimer, même un canvas qui n'est pas ouvert), double-clic pour renommer |
| 1.7.0 | **Modèles de canvas** : section « Modèles », création depuis un modèle (« + Nouveau », menu Canvas, **fiche client du CRM**), « Enregistrer comme modèle », export / import d'un modèle, **3 modèles fournis** (présentation de projet, charte graphique, séance de coaching) ; la liste de gauche n'est plus réécrite sans changement (un clic pouvait être perdu pendant un enregistrement) |
| 1.6.1 | Corrections : listes déroulantes lisibles en thème sombre (ex. « Lier ce canvas »), boutons principaux qui gardent leur couleur au survol, coffre : « Ajouter une tuile » reprend directement les documents cochés |
| 1.6.0 | **Nouvelle barre de Canvas**, d'après les principes de design d'Apple : trois groupes flottants en verre dépoli, noms affichés, grandes icônes au trait ; menu **＋ Ajouter** (types de tuile expliqués) ; menu **Canvas** (fond, tonalité, lien, magnétisme, exports, duplication, suppression à l'écart) ; zoom en bas à droite ; palette de dessin verticale aux réglages contextuels ; bulles d'aide avec raccourcis ; raccourcis N, Maj+D, K, F (pas de conflit avec ceux de SP) ; tutoriels mis à jour |
| 1.5.0 | **Dessin sur le canvas** (flèches, cadres, formes, crayon, texte, gomme ; au-dessus ou sous les tuiles, premier plan / arrière-plan) et **outil Sélection** (tuiles et dessins déplacés ensemble) ; **tonalité du fond** claire, sombre ou auto par canvas ; kDrive : **dernier dossier retenu** ; exemple de dessin dans les tutoriels ; la tuile Coffre apparaît dans l’export JPG |
| 1.4.1 | Fiabilité (pistes relevées par une relecture du code par d’autres IA, vérifiées une à une) : kDrive avec message clair pour un jeton refusé ou expiré, délai maximal de 20 s, limite de 25 Mo pour l’aperçu et le téléchargement, réponses inattendues rattrapées ; tags automatiques des tâches relus juste avant l’écriture (un tag ajouté entre-temps est gardé, rien si la tâche a changé de projet) ; messages de `plugin.js` en français et en anglais, selon la langue courante de SP |
| 1.4.0 | **Paiements partiels** des factures (CRM) : règlements par facture (date, montant), « + Règlement » et « Tout payé », statut calculé Envoyée / Partiellement payée / Payée, reste dû réel au tableau de bord et dans l’opportunité ; reprise automatique des factures « Payées » ; suggestion d’un utilisateur sur GitHub |
| 1.3.0 | **Barre de mise en forme Markdown** (coffre et tuiles Note) ; **liens entre documents** `[[…]]` (choix du document, navigation avec retour, liens absents barrés et création, documents qui pointent ici, mise à jour au renommage, liens Obsidian) ; restauration d’une sauvegarde sans doublon des documents identiques |
| 1.2.0 | **Coffre à MD** (documents Markdown synchronisés, dossiers, import de fichiers ou d'un dossier avec aperçu et remplacement des fichiers réimportés, sélection multiple, tuile Coffre, lecture et modification en plein écran, recherche) ; corrections : cliquer-glisser une photo la dupliquait (elle déplace maintenant sa tuile), le clic molette collait la sélection dans le canvas (il déplace maintenant la vue) |
| 1.1.0 | Plafond de **500 Ko par fichier** (demande du mainteneur de SP) : photos recompressées automatiquement (objectif 300 Ko), document trop lourd refusé avec un message, fichiers trop lourds remplacés par une note à l’import d’un `.md` ou d’une sauvegarde ; activation du plugin ajoutée aux étapes d’installation |
| 1.0.0 | Première version publique. Fusion de CRM Clients 1.7.0 et Canvas Markdown 1.11.1 en **Kibellule CRM** ; parties renommées **CRM** et **Canvas** ; deux entrées de menu et deux raccourcis ; tutoriels FR et EN épinglés créés au premier lancement ; note de bienvenue retirée ; lien CRM ↔ Canvas sans passerelle non officielle ; textes d'aide des tags mis à jour |

### CRM Clients (avant la fusion)

| Version | Principaux changements |
|---|

### Canvas Markdown (avant la fusion)

| Version | Principaux changements |
|---|

---

## 10. Méthode de test

Version 1.7.1 testée dans Chromium (Playwright) avec une **API simulée** de Super Productivity, qui reproduit le contrôle de provenance des messages de SP, avec les vrais `plugin.js` et `index.html` du ZIP :
- deux entrées de menu CRM et Canvas ; passage de l'un à l'autre sans rechargement de l'interface ;
- tutoriels FR puis EN, épinglés, tous les types de tuile, photos affichées, 26 tuiles enregistrées (dont une tuile Coffre par tutoriel) ; tutoriel EN ouvert quand SP est en anglais ;
- pas de nouveau tutoriel au rechargement ; pas de rappel de sauvegarde au premier lancement ;
- depuis le CRM : liste des canvas, création d'un canvas lié puis ouverture dans Canvas ; nouveau canvas sans note de bienvenue ;
- plafond de 500 Ko : document de 1,2 Mo refusé avec le message, photo PNG de 13 Mo recompressée à environ 240 Ko, sauvegarde contenant des fichiers lourds importée sans dépasser la limite ;
- photo cliquée-glissée : la tuile se déplace sans copie ni plein écran ; simple clic : plein écran ;
- clic molette : aucune tuile créée ; Ctrl+V crée toujours une tuile ;
- coffre : aperçu avant import, import de fichiers `.md` (un `.png` ignoré), réimport d'un fichier modifié (remplacé, sans doublon), import d'un dossier (arborescence gardée, `node_modules`, `.git` et autres formats ignorés), refus au-delà de 300 documents, filtre par dossier, déplacement et suppression de documents cochés, tuile Coffre, plein écran, case cochée enregistrée, modification, recherche, retrait d'une tuile sans suppression du coffre ;
- barre de mise en forme (gras, liste numérotée, cases à cocher) ; lien `[[Titre|mot]]` créé depuis la sélection ; lien valide et lien barré ; navigation, retour et documents qui pointent ici ; renommage suivi par les liens ; création d'un document depuis un lien absent ; barre complète et lien cliquable dans une tuile Note ;
- sauvegarde puis restauration dans une installation vierge : documents, dossier vide, liens et tuiles Coffre récupérés, documents d'exemple non dupliqués ;
- paiements partiels : ancienne facture « Payée » reprise comme réglée, acompte de 600 sur 1 800 (Partiellement payée, reste dû 1 200), tableau de bord recalculé, « Tout payé », suppression d'un règlement ;
- `plugin.js` : messages qui suivent la langue de SP, kDrive sans jeton / jeton refusé / sans réponse / fichier trop lourd (annoncé ou non) / réponse illisible, fichier abîmé au téléchargement, tags automatiques (tag ajouté entre-temps gardé, tâche changée de projet ignorée, seconde tentative) ;
- liste 1.7.1 : bouton ⋯ (toutes les entrées), renommer un canvas non ouvert, clic droit › Enregistrer comme modèle, double-clic › Renommer, menu d'un modèle, suppression d'un canvas non ouvert (le canvas ouvert reste), Échap ;
- modèles 1.7.0 : 3 modèles fournis (FR et EN), tutoriel ouvert en premier, section repliée puis dépliée, « + Nouveau » depuis un modèle (6 tuiles, 3 dessins, modèle intact), renommage indépendant, « Enregistrer comme modèle », menu d'un modèle, export puis import dans « Modèles », « Ne plus en faire un modèle », fiche client › + Canvas depuis un modèle (lié au client, tuiles et dessins copiés, Canvas ouvert) ;
- 1.6.1 : tuile Coffre créée depuis les documents cochés, bouton principal survolé, liste déroulante en thème sombre ;
- barre 1.6.0 : groupes et noms visibles, anciens boutons retirés, bulle d'aide avec raccourci, touche N et menu Ajouter (6 types, ajout, fermeture, Échap), menu Canvas (toutes les entrées, magnétisme enregistré, duplication), Maj+D et réglages contextuels de la palette, Échap en deux temps, touches K et F, fenêtre étroite (noms repliés, une seule ligne) en thème clair, menus traduits en anglais ;
- dessin : plans par défaut (flèche dessus, cadre dessous), flèche prise par un clic sur une tuile, touche [ et bouton Premier plan, tuile passée derrière les autres ; notes posées, flèche tracée par-dessus une tuile sans la déplacer, cadre, crayon simplifié, texte, annuler / refaire, sélection au rectangle (tuile + cadre), déplacement d’un bloc, éléments non sélectionnés immobiles, cadre déplacé seul avec l’outil normal, vue toujours déplaçable, gomme, Suppr et Ctrl+Z ; tonalité claire / sombre (fond, encre), fond Nature sombre ; rechargement ; export JPG ; export et réimport Markdown ; kDrive rouvert dans le dernier dossier, retour à la racine s’il a disparu ;
- aucune erreur JavaScript, aucun message refusé par l'hôte simulé.

Les tests des versions précédentes de chaque partie restent valables pour leurs fonctions (code repris tel quel).

**Pas encore testé dans Super Productivity réel** : à faire par l'utilisateur (ordinateur et web).
