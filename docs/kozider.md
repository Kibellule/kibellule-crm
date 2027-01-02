# Kozider

**Penser, noter, relier.**

Kozider est Canvas seul, dans un navigateur, sans Super Productivity ni CRM. C'est **une seule page HTML** : pas de serveur, pas de compte, pas d'installation.

## Mode d'emploi

**Fabriquer la page**

```bash
python3 build.py standalone   # crée dist/kozider-<version>.html
```

**L'utiliser**, au choix :
- double-cliquer sur le fichier : il s'ouvre dans le navigateur ;
- ou déposer ce fichier, renommé `index.html`, sur un hébergement web (GitHub Pages, par exemple). Chaque visiteur a alors ses propres canvas, dans son navigateur.

**Au premier lancement**, deux tutoriels (français et anglais) et trois modèles sont créés. La langue et le thème suivent le navigateur ; on peut les changer en bas à gauche.

**Au doigt** : un doigt déplace la vue (sur une tuile aussi), deux doigts zooment, deux touchers sur le fond créent une note. L'en-tête d'une tuile sert à la déplacer. Sur téléphone, **Ajouter**, **Dessiner**, **Coffre** et le zoom sont en bas de l'écran, et la liste des canvas s'ouvre avec le bouton en haut à gauche.

**Passer du plugin à la version autonome, ou l'inverse** : bouton **Sauvegarde** d'un côté, **Importer** de l'autre. Tuiles, photos, documents, dessins, fonds, modèles et coffre suivent.

**Passer de « Kibellule Canvas » 0.1.0 à Kozider** : les canvas déjà enregistrés sont repris si la page garde la même adresse web. Pour un fichier ouvert par double-clic, Chromium les reprend aussi malgré le nouveau nom de fichier ; ce n'est pas garanti dans les autres navigateurs. Faire une **Sauvegarde** dans l'ancienne page d'abord, puis **Importer** dans la nouvelle si la liste est vide.

**Mettre à jour** : garder le même navigateur et la même adresse. Pour un fichier ouvert par double-clic, garder le même dossier et le même nom de fichier. Faire une sauvegarde avant.

## Ce qui change par rapport au plugin

| Dans le plugin | Dans la version autonome |
|---|---|
| Données dans Super Productivity (`loadSyncedData`, `persistDataSynced`, `listSyncedDataKeys`) | IndexedDB, dans le navigateur |
| Synchronisation entre appareils (`PERSISTED_DATA_CHANGED`) | Seulement entre les onglets du même navigateur |
| Langue (`getCurrentLanguage`, `LANGUAGE_CHANGE`) et thème (`cfg.theme`) de SP | Ceux du navigateur, ou choisis en bas à gauche |
| Messages (`showSnack`) | Affichés en bas de la page |
| Téléchargements et ouverture de liens par `plugin.js` | Faits par la page |
| Presse-papiers : la page, sinon `plugin.js` | La page seulement ; sinon Ctrl+V |
| Tags et projets SP (`getAllTags`, `getAllProjects`), lien avec un client | Masqués. Le lien d'un canvas importé est gardé et revient avec la sauvegarde |
| kDrive | Masqué. Une tuile kDrive importée garde son lien « Ouvrir dans kDrive », sans aperçu |

Code : `src/standalone/`. `adapter.js` remplace `PluginAPI` et `plugin.js` ; `inside.js` adapte l'interface et contient le tutoriel ; `touch.js` ajoute les gestes et l'affichage sur téléphone ; `textes.json` remplace les textes qui parlent de Super Productivity. `src/canvas/index.html` reste la source commune et le plugin ne reçoit rien de ce dossier.

## Limites

- **Les canvas restent dans un seul navigateur, sur un seul appareil.** Vider les données du navigateur les efface. Un rappel de sauvegarde s'affiche tous les 30 jours.
- **Les données ne sont pas chiffrées** : toute personne qui utilise la même session du navigateur peut les lire.
- **500 Ko par fichier joint**, comme dans le plugin, pour que les sauvegardes restent échangeables.
- L'espace total dépend du navigateur. S'il est plein, un message d'erreur s'affiche.
- La capture d'un site envoie son adresse à WordPress.com mShots, après accord, comme dans le plugin. Elle n'a pas été essayée avec le vrai service.
- **Testé dans Chromium seulement.** Le téléphone est simulé dans Chromium : écran de 360 px, gestes et clavier. Firefox, Safari et l'iPhone restent à essayer, surtout pour un fichier ouvert par double-clic.

## Tests

```bash
python3 build.py && python3 build.py standalone
node tests/standalone.test.js
```

Vérifiés : premier lancement, langue et thème, exports JPG et Markdown, onglet fermé juste après une frappe, deux onglets, fichier ouvert directement, page affichée dans le cadre d'un autre site, téléphone simulé (commandes accessibles, zoom à deux doigts, déplacement, dessin, clavier), 12 Mo de documents, sauvegarde plugin → autonome → plugin sans perte, aucune requête extérieure.

## Et ensuite : avis sur la version en ligne

**C'est jouable, mais c'est un autre métier que le plugin.** La page actuelle fournit l'éditeur. Il manque un serveur, des comptes et la responsabilité de données de clients. Je conseille trois étapes, en vérifiant l'intérêt avant d'ajouter la suivante.

| Étape | Ce qu'il faut | Difficulté |
|---|---|---|
| 1. **Partage en lecture** : un lien à envoyer au client | Comptes, base de données, stockage des fichiers, liens secrets révocables | Moyenne |
| 2. **Modification à plusieurs** | Droits par canvas (lire, commenter, modifier), invitations, synchronisation en direct | Élevée |
| 3. **Abonnement** | Paiement, limites par formule, factures, résiliation, support | Moyenne, mais engageante |

**Modification à plusieurs.** Les données sont déjà séparées tuile par tuile : deux personnes sur des tuiles différentes ne se gêneraient pas. Écrire à deux dans la même note demande un outil de fusion. Yjs avec un serveur [Hocuspocus](https://tiptap.dev/docs/hocuspocus/server/hooks.md), qui prévoit l'authentification et l'enregistrement des documents, est une piste à essayer. Un premier palier plus simple : une seule personne à la fois par tuile.

**Abonnement.** Tarifs lus sur [la page de Stripe](https://stripe.com/fr/pricing?no_link=1) le 2 janvier 2027 : 1,5 % + 0,25 € par carte standard de l'EEE, plus 0,7 % pour les abonnements. Sur 5 € par mois, cela fait environ 0,36 €, soit 7 %. L'abonnement annuel réduit la part fixe. Stripe affiche aussi une offre « Managed Payments » à 3,5 % par transaction ; ce qu'elle prend en charge, TVA comprise, est à vérifier.

**Données des clients.** Tu hébergerais des données pour le compte de tes abonnés. La [CNIL](https://cnil.fr/reglement-europeen-sur-la-protection-des-donnees-un-guide-pour-accompagner-les-sous-traitants) range les hébergeurs et éditeurs de logiciels en ligne parmi les sous-traitants : registre, sécurité, aide en cas de fuite de données. CGV, résiliation en ligne, TVA et statut de l'activité sont à valider avec un professionnel.

**Code public et abonnement.** La licence MIT permet à d'autres d'héberger et de vendre Kozider. Ce que tu vendrais, c'est le service : hébergement, partage, sauvegardes, support. Le code du serveur peut rester dans un dépôt privé.

### Choix à faire par Christophe

1. **Premier service payant** : partage en lecture seul, ou modification à plusieurs dès le départ ? *Conseil : le partage en lecture, montré à quelques indépendants avant de coder la suite.*
2. **Le client invité** : avec un compte, ou un simple lien ? *Conseil : un lien pour lire, une adresse email vérifiée pour modifier.*
3. **Hébergement** : service tout prêt (moins d'entretien) ou serveur à toi (plus de contrôle) ? *Conseil : service tout prêt, avec des données dans l'Union européenne.*
4. **Code du serveur** : public ou privé ? *Conseil : privé au début ; l'ouvrir plus tard reste possible, l'inverse non.*
5. **Prix et version gratuite** : quel tarif, et quelles limites ? *À décider après les premiers retours ; je n'ai pas étudié la concurrence.*
6. **Adresse du site** : le nom est choisi, Kozider. *L'adresse web reste à réserver.*
7. **Temps à y consacrer** : pannes, sauvegardes et support ne s'arrêtent pas une fois le service lancé.
