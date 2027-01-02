<p align="center"><img src="docs/images/logo.jpg" alt="Kibellule" width="160"></p>

# Kibellule CRM

Plugin pour [Super Productivity](https://super-productivity.com) (version 20.1.0 ou plus récente) qui ajoute deux espaces au menu de gauche :

- **CRM** : un CRM simple pour indépendants. Contacts, entreprises, opportunités et pipeline, échanges, devis et factures, relances, rentabilité. Il réutilise les **projets, tâches, tags et le suivi du temps** de Super Productivity.
- **Canvas** : des surfaces libres où l'on mélange notes Markdown, listes, liens web, photos, documents et fichiers kDrive, avec des **flèches, cadres et textes dessinés** entre les tuiles. Un canvas peut être lié à un client ou à un projet, et apparaît alors dans la fiche du client.

![Tableau de bord du CRM (données fictives)](docs/images/tableau-de-bord.jpg)

![Canvas](docs/images/Canva.jpg)

![Dessin sur le canvas : flèches, cadres et texte entre les tuiles](docs/images/canvas-dessin.jpg)

**Dernière version : [1.7.1](https://github.com/Kibellule/kibellule-crm/releases/latest)** — **modèles de canvas** : enregistre ta façon de présenter un projet ou une charte graphique et repars-en en un clic, y compris depuis la fiche d'un client du CRM ; trois modèles fournis. Et dans la liste des canvas, un bouton **⋯** ou un **clic droit** pour renommer, dupliquer, faire un modèle ou supprimer.


## Installation

1. Télécharge `kibellule-crm-<version>.zip` dans les [Releases](https://github.com/Kibellule/kibellule-crm/releases).
2. Dans Super Productivity : **Paramètres › Plugins**, charge le fichier ZIP et confirme l'installation.
3. **Active le plugin** avec son interrupteur, dans la liste des plugins importés : il est désactivé juste après l'installation.
4. Les entrées **CRM** et **Canvas** apparaissent dans le menu. Au premier lancement de Canvas, deux canvas tutoriels (français et anglais) présentent le plugin.

> ⚠️ **Mise à jour** : charge le nouveau ZIP **sans supprimer** le plugin, tes données sont gardées. **Supprimer** le plugin efface le CRM et tous les canvas. Pense aux sauvegardes (CRM › Paramètres, et bouton Sauvegarde dans Canvas).

## Fonctions principales

| CRM | Canvas |
|---|---|
| Tableau de bord : pipeline, gagné, reste dû des factures, relances, projets en cours | Tuiles : note Markdown, liste, lien (avec capture du site), photo, document, kDrive, coffre |
| Fiches contacts et entreprises, réseaux sociaux, notes | **Dessin** : flèches, lignes, cadres, formes, crayon et texte, au-dessus ou sous les tuiles |
| Pipeline par glisser-déposer | **Sélection** de tuiles et de dessins, déplacés d'un bloc ; premier plan / arrière-plan |
| Opportunité gagnée → projet SP, tag client et tâches types | Couleurs, fonds (tonalité claire, sombre ou auto), dossiers, épinglage, recherche plein texte |
| Devis et factures (faits dans Indy, suivis ici), **paiements partiels** : acomptes, échéances, reste dû | Barre de mise en forme Markdown, annuler / refaire, magnétisme, zoom |
| Taux horaire ou TJM réel à la clôture du projet | Export JPG et Markdown, sauvegarde JSON, lien vers un client ou un projet SP |
| | Fichiers lus directement depuis kDrive (Infomaniak), dernier dossier retenu |
| | **Modèles** : présentation de projet, charte graphique, séance de coaching, ou les tiens ; à partager en fichier |
| | **Coffre à MD** : tous tes documents Markdown (importés d'un dossier du PC, rangés en dossiers), lus en plein écran, reliés entre eux par des liens `[[…]]` |

Toutes les données sont enregistrées dans Super Productivity et suivent sa synchronisation. La documentation complète est dans [`docs/documentation.md`](docs/documentation.md).

## Canvas sans Super Productivity (version d'essai)

Canvas peut aussi s'utiliser seul, dans un navigateur : une page HTML, sans compte ni serveur. Les canvas restent dans le navigateur, et les sauvegardes s'échangent avec le plugin. Mode d'emploi et limites : [`docs/canvas-autonome.md`](docs/canvas-autonome.md).

## Développement

```bash
python3 build.py                 # crée plugin/ et dist/kibellule-crm-<version>.zip
python3 build.py standalone      # crée dist/kibellule-canvas-<version>.html (Canvas autonome)
node tests/test.js               # tests dans Chromium (Playwright) avec une imitation de Super Productivity
node tests/standalone.test.js    # tests de Canvas autonome (après les deux constructions)
```

Organisation des sources : voir la section « Architecture » de la [documentation](docs/documentation.md).

---

## English

**Kibellule CRM** is a plugin for [Super Productivity](https://super-productivity.com) (20.1.0 or later). It adds two spaces to the left menu:

- **CRM**: a simple CRM for freelancers. Contacts, companies, opportunities and pipeline, interactions, quotes and invoices (with partial payments), follow-ups, profitability, built on Super Productivity's projects, tasks, tags and time tracking.
- **Canvas**: free-form boards mixing Markdown notes, lists, web links, photos, documents and kDrive files, with **arrows, frames and text drawn** between the tiles, and an MD vault of linked Markdown documents. A canvas can be linked to a client or a project.

**Install**: download the ZIP from the [Releases](https://github.com/Kibellule/kibellule-crm/releases), then in Super Productivity go to **Settings › Plugins**, upload it and **turn the plugin on** with its toggle (it is disabled right after installation). To update, upload the new ZIP **without removing** the plugin: removing it erases all its data.

The interface follows Super Productivity's language (French, or English for every other language). The full documentation is in French.

## Licence

[MIT](LICENSE) © 2026 Kibellule
