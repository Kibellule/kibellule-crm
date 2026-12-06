<p align="center"><img src="docs/images/logo.jpg" alt="Kibellule" width="160"></p>

# Kibellule CRM

Plugin pour [Super Productivity](https://super-productivity.com) (version 20.1.0 ou plus récente) qui ajoute deux espaces au menu de gauche :

- **CRM** : un CRM simple pour indépendants. Contacts, entreprises, opportunités et pipeline, échanges, devis et factures, relances, rentabilité. Il réutilise les **projets, tâches, tags et le suivi du temps** de Super Productivity.
- **Canvas** : des surfaces libres où l'on mélange notes Markdown, listes, liens web, photos, documents et fichiers kDrive. Un canvas peut être lié à un client ou à un projet, et apparaît alors dans la fiche du client.

![Tableau de bord du CRM (données fictives)](docs/images/tableau-de-bord.jpg)

![Canvas](docs/images/Canva.jpg)


## Installation

1. Télécharge `kibellule-crm-<version>.zip` dans les [Releases](https://github.com/Kibellule/kibellule-crm/releases).
2. Dans Super Productivity : **Paramètres › Plugins**, charge le fichier ZIP et confirme l'installation.
3. **Active le plugin** avec son interrupteur, dans la liste des plugins importés : il est désactivé juste après l'installation.
4. Les entrées **CRM** et **Canvas** apparaissent dans le menu. Au premier lancement de Canvas, deux canvas tutoriels (français et anglais) présentent le plugin.

> ⚠️ **Mise à jour** : charge le nouveau ZIP **sans supprimer** le plugin, tes données sont gardées. **Supprimer** le plugin efface le CRM et tous les canvas. Pense aux sauvegardes (CRM › Paramètres, et bouton Sauvegarde dans Canvas).

## Fonctions principales

| CRM | Canvas |
|---|---|
| Tableau de bord : pipeline, gagné, factures à encaisser, relances, projets en cours | Tuiles : note Markdown, liste, lien (avec capture du site), photo, document, kDrive, coffre |
| Fiches contacts et entreprises, réseaux sociaux, notes | Couleurs, fonds, dossiers, épinglage, recherche plein texte |
| Pipeline par glisser-déposer | Annuler / refaire, magnétisme, zoom |
| Opportunité gagnée → projet SP, tag client et tâches types | Export JPG et Markdown, sauvegarde JSON |
| Devis et factures (faits dans Indy, suivis ici) | Lien vers un client ou un projet SP |
| Taux horaire ou TJM réel à la clôture du projet | Fichiers lus directement depuis kDrive (Infomaniak) |
| | **Coffre à MD** : tous tes documents Markdown, importés d'un dossier du PC, lus en plein écran |

Toutes les données sont enregistrées dans Super Productivity et suivent sa synchronisation. La documentation complète est dans [`docs/documentation.md`](docs/documentation.md).

## Développement

```bash
python3 build.py        # crée plugin/ et dist/kibellule-crm-<version>.zip
node tests/test.js      # tests dans Chromium (Playwright) avec une imitation de Super Productivity
```

Organisation des sources : voir la section « Architecture » de la [documentation](docs/documentation.md).

---

## English

**Kibellule CRM** is a plugin for [Super Productivity](https://super-productivity.com) (20.1.0 or later). It adds two spaces to the left menu:

- **CRM**: a simple CRM for freelancers. Contacts, companies, opportunities and pipeline, interactions, quotes and invoices, follow-ups, profitability, built on Super Productivity's projects, tasks, tags and time tracking.
- **Canvas**: free-form boards mixing Markdown notes, lists, web links, photos, documents and kDrive files, which can be linked to a client or a project.

**Install**: download the ZIP from the [Releases](https://github.com/Kibellule/kibellule-crm/releases), then in Super Productivity go to **Settings › Plugins**, upload it and **turn the plugin on** with its toggle (it is disabled right after installation). To update, upload the new ZIP **without removing** the plugin: removing it erases all its data.

The interface follows Super Productivity's language (French, or English for every other language). The full documentation is in French.

## Licence

[MIT](LICENSE) © 2026 Kibellule
