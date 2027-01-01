  /* ================= Tutoriels Kibellule CRM =================
     Deux canvas (français au-dessus, anglais en dessous), épinglés, créés une seule fois : au premier
     lancement, quand il n'existe encore aucun canvas (réglage synchronisé « tutorialsDone »).
     Chaque type de tuile y figure : note, liste, lien, photo (avec et sans tuile), document ; kDrive est
     présenté par une note (une vraie tuile kDrive pointe vers le kDrive de l'utilisateur). */
  const TUTO_IMG = __TUTO_IMG__;
  const TUTO_DOC = __TUTO_DOC__;
  const TUTO_VAULT = {
    fr: { title: 'Bienvenue dans le coffre', content: '# Bienvenue dans le coffre 🗄\n\n' +
      'Le **coffre à MD** range tous tes documents Markdown dans Super Productivity, synchronisés sur tous tes appareils.\n\n' +
      '- **🗄 Coffre** dans la barre d’outils : créer un document, importer des fichiers `.md` ou **tout un dossier**, rechercher\n' +
      '- Une **tuile Coffre** liste les documents utiles au canvas en cours (bouton **+**)\n' +
      '- Un clic sur un titre ouvre le document **en plein écran**, avec **Modifier** et **Télécharger (.md)**\n' +
      '- La recherche à gauche fouille aussi dans le coffre\n' +
      '- En mode **Modifier** : barre de mise en forme ; sélectionne un mot puis **📄 [[ ]]** pour le relier à un autre document, par exemple [[Bienvenue dans le coffre]]\n\n' +
      '> Retirer un document d’une tuile ne le supprime pas du coffre.' },
    en: { title: 'Welcome to the vault', content: '# Welcome to the vault 🗄\n\n' +
      'The **MD vault** keeps all your Markdown documents in Super Productivity, synced across all your devices.\n\n' +
      '- **🗄 Vault** in the toolbar: create a document, import `.md` files or **a whole folder**, search\n' +
      '- A **Vault tile** lists the documents you need for the current canvas (**+** button)\n' +
      '- Click a title to open the document **full screen**, with **Edit** and **Download (.md)**\n' +
      '- The search on the left also looks inside the vault\n' +
      '- In **Edit** mode: formatting bar; select a word then **📄 [[ ]]** to link it to another document, for example [[Welcome to the vault]]\n\n' +
      '> Removing a document from a tile does not delete it from the vault.' },
  };
  const TUTO = {
    fr: {
      title: 'Tutoriel Kibellule CRM',
      bg: 'nature',
      cards: (a) => [
        { type: 'image', assetId: a.logo, fileName: 'kibellule.jpg', title: 'Kibellule', caption: '', frameless: true, hideTitle: true, color: 'none', x: 48, y: 48, w: 264, h: 264 },
        { type: 'note', color: 'yellow', x: 336, y: 48, w: 504, h: 312, content:
          '# Bienvenue dans Kibellule CRM 👋\n\n' +
          'Kibellule CRM ajoute deux espaces dans le menu de gauche de Super Productivity :\n' +
          '- **CRM** : contacts, entreprises, opportunités, échanges, devis et factures\n' +
          '- **Canvas** : des tableaux libres pour tes notes, listes, liens, photos et documents\n\n' +
          'Ce canvas est un **mini tuto** : chaque tuile est un exemple. Déplace-les, modifie-les ou supprime-les librement.' },
        { type: 'list', color: 'green', title: 'Premiers pas', x: 864, y: 48, w: 432, h: 336, items: [
          { text: 'Ouvrir ce tutoriel', done: true },
          { text: 'CRM › Paramètres : devise, services, objectif', done: false },
          { text: 'Créer un prospect : « + Nouveau prospect »', done: false },
          { text: 'Pipeline : glisser une opportunité en « Gagné »', done: false },
          { text: 'Fiche client : « + Canvas » pour un canvas lié', done: false },
          { text: 'SP : ranger les tags dans un dossier « Clients »', done: false },
          { text: 'Faire une sauvegarde du CRM et des canvas', done: false },
        ] },
        { type: 'note', color: 'red', x: 1320, y: 48, w: 312, h: 336, content:
          '## ⚠️ Mises à jour\n\n' +
          'Charge le nouveau ZIP **sans supprimer** le plugin : tes données sont gardées.\n\n' +
          '**Supprimer** le plugin efface le CRM et tous les canvas. Pense aux sauvegardes.' },
        { type: 'note', color: 'blue', x: 48, y: 408, w: 384, h: 384, content:
          '## Le CRM en bref\n\n' +
          '- **Tableau de bord** : pipeline, gagné, factures à encaisser, relances, projets en cours\n' +
          '- **Contacts** et **Entreprises** : fiches, réseaux sociaux, notes\n' +
          '- **Pipeline** : glisse une opportunité d’une étape à l’autre\n' +
          '- **Échanges** : appels, emails, réunions, avec tâche de suivi\n' +
          '- **Devis et factures** : faits dans Indy, suivis ici\n' +
          '- **Rentabilité** : taux horaire ou TJM réel à la clôture du projet' },
        { type: 'image', assetId: a.dash, fileName: 'tableau-de-bord-crm.jpg', title: 'Le tableau de bord du CRM', color: 'indigo', x: 456, y: 408, w: 600, h: 432,
          caption: 'Exemple avec des données de test. Clique sur la photo pour l’agrandir.' },
        { type: 'note', color: 'purple', x: 1080, y: 408, w: 408, h: 384, content:
          '## Relié à Super Productivity\n\n' +
          '- Les tâches créées depuis le CRM sont de **vraies tâches SP**, avec le tag du client\n' +
          '- Une opportunité **gagnée** crée son **projet SP** (et ses tâches types)\n' +
          '- Le temps suivi dans SP alimente la **rentabilité**\n' +
          '- Tags : contact, entreprise et service, chacun avec son icône\n' +
          '- Range les nouveaux tags dans un dossier **Clients** (à la main : SP ne le permet pas aux plugins)' },
        { type: 'note', color: 'orange', x: 48, y: 864, w: 384, h: 408, content:
          '## Une note Markdown\n\n' +
          'Double-clique pour la modifier. Sélectionne du texte pour faire apparaître la barre de mise en forme.\n\n' +
          '**gras**, *italique*, ~~barré~~, `code`, [lien](https://super-productivity.com)\n\n' +
          '> Une citation\n\n' +
          '- [x] Une case cochée\n' +
          '- [ ] Une case à cocher : clique dessus !' },
        { type: 'board', color: 'grey', title: 'De l’idée à l’action', dark: false, x: 456, y: 1296, w: 336, h: 216, shapes: [
          { id: 'b1', t: 'rect', x: 0, y: 0, w: 150, h: 70, stroke: '#1e1e1e', sw: 3, fill: '#ffec99' },
          { id: 'b2', t: 'text', x: 22, y: 20, text: 'Idée', stroke: '#1e1e1e', fs: 22 },
          { id: 'b3', t: 'arrow', x1: 165, y1: 35, x2: 265, y2: 35, stroke: '#1971c2', sw: 3 },
          { id: 'b4', t: 'ellipse', x: 280, y: -5, w: 150, h: 80, stroke: '#2f9e44', sw: 3, fill: '#b2f2bb' },
          { id: 'b5', t: 'text', x: 312, y: 20, text: 'Action', stroke: '#1e1e1e', fs: 22 },
          { id: 'b6', t: 'pen', pts: [[20, 110], [60, 95], [100, 120], [140, 100], [180, 118], [220, 98], [260, 116]], stroke: '#e03131', sw: 3 },
        ] },
        { type: 'vault', color: 'brown', title: 'Coffre à MD', docs: [a.vaultDoc], x: 48, y: 1296, w: 384, h: 168 },
        { type: 'link', color: 'cyan', url: 'https://super-productivity.com/', title: 'Super Productivity', x: 456, y: 864, w: 336, h: 192,
          description: 'Une tuile **lien**. Au survol, l’icône appareil photo capture le site (service WordPress mShots, ton accord est demandé avant).' },
        { type: 'file', color: 'lime', assetId: a.doc, fileName: TUTO_DOC.fr.name, mime: 'text/markdown', size: TUTO_DOC.fr.size, x: 456, y: 1080, w: 336, h: 192,
          description: 'Un **document** joint : télécharge-le avec l’icône ⬇ au survol.' },
        { type: 'note', color: 'pink', x: 816, y: 864, w: 384, h: 408, content:
          '## ☁️ kDrive\n\n' +
          'Une tuile kDrive affiche une photo ou un document **lu directement depuis ton kDrive** (Infomaniak) : rien n’est copié dans Super Productivity.\n\n' +
          '- Bouton **kDrive** de la barre d’outils\n' +
          '- Colle un jeton API (scope **drive**) créé sur manager.infomaniak.com\n' +
          '- Choisis tes fichiers dans l’explorateur\n\n' +
          '*L’explorateur fonctionne dans l’application de bureau.*' },
        { type: 'note', color: 'none', hideTitle: true, x: 1224, y: 864, w: 432, h: 432, content:
          '## Organiser un canvas\n\n' +
          '- Déplace une tuile par son en-tête, ou par sa poignée ⠿ quand le titre est masqué (comme ici)\n' +
          '- Au survol : couleur (13 couleurs ou transparente), titre, modifier, supprimer\n' +
          '- Une photo peut s’afficher **sans tuile**, comme le logo\n' +
          '- Ajoute une tuile avec les boutons, en glissant un fichier ou en collant (Ctrl+V)\n' +
          '- Ctrl + molette pour zoomer, l’aimant pour aligner sur la grille\n' +
          '- **Fond** : celui-ci est « Nature »\n' +
          '- **🖊 Tableau** : formes, flèches, texte et dessin à main levée, fond blanc ou foncé\n' +
          '- **Lier** (icône chaîne) : rattache un canvas à un client ou un projet\n' +
          '- Ctrl+Z / Ctrl+Maj+Z : annuler, refaire\n' +
          '- **Exporter** en JPG ou Markdown, **Sauvegarde** en bas de la liste' },
      ],
    },
    en: {
      title: 'Kibellule CRM tutorial',
      bg: 'abstract',
      cards: (a) => [
        { type: 'image', assetId: a.logo, fileName: 'kibellule.jpg', title: 'Kibellule', caption: '', frameless: true, hideTitle: true, color: 'none', x: 48, y: 48, w: 264, h: 264 },
        { type: 'note', color: 'yellow', x: 336, y: 48, w: 504, h: 312, content:
          '# Welcome to Kibellule CRM 👋\n\n' +
          'Kibellule CRM adds two spaces to the left menu of Super Productivity:\n' +
          '- **CRM**: contacts, companies, opportunities, interactions, quotes and invoices\n' +
          '- **Canvas**: free-form boards for your notes, lists, links, photos and documents\n\n' +
          'This canvas is a **mini tutorial**: each tile is an example. Move, edit or delete them freely.' },
        { type: 'list', color: 'green', title: 'First steps', x: 864, y: 48, w: 432, h: 336, items: [
          { text: 'Open this tutorial', done: true },
          { text: 'CRM › Settings: currency, services sold, target', done: false },
          { text: 'Create a lead: “+ New lead”', done: false },
          { text: 'Pipeline: drag an opportunity to “Won”', done: false },
          { text: 'Client record: “+ Canvas” for a linked canvas', done: false },
          { text: 'SP: move client tags into a “Clients” folder', done: false },
          { text: 'Back up the CRM and the canvases', done: false },
        ] },
        { type: 'note', color: 'red', x: 1320, y: 48, w: 312, h: 336, content:
          '## ⚠️ Updates\n\n' +
          'Upload the new ZIP **without removing** the plugin: your data is kept.\n\n' +
          '**Removing** the plugin erases the CRM and all canvases. Remember to back up.' },
        { type: 'note', color: 'blue', x: 48, y: 408, w: 384, h: 384, content:
          '## The CRM at a glance\n\n' +
          '- **Dashboard**: pipeline, won deals, invoices to collect, follow-ups, ongoing projects\n' +
          '- **Contacts** and **Companies**: records, social networks, notes\n' +
          '- **Pipeline**: drag an opportunity from one stage to the next\n' +
          '- **Interactions**: calls, emails, meetings, with a follow-up task\n' +
          '- **Quotes and invoices**: made in Indy, tracked here\n' +
          '- **Profitability**: actual hourly or daily rate when the project is closed' },
        { type: 'image', assetId: a.dash, fileName: 'crm-dashboard.jpg', title: 'The CRM dashboard', color: 'indigo', x: 456, y: 408, w: 600, h: 432,
          caption: 'Example with test data (French interface). Click the photo to enlarge it.' },
        { type: 'note', color: 'purple', x: 1080, y: 408, w: 408, h: 384, content:
          '## Connected to Super Productivity\n\n' +
          '- Tasks created from the CRM are **real SP tasks**, with the client tag\n' +
          '- A **won** opportunity gets its own **SP project** (and its template tasks)\n' +
          '- Time tracked in SP feeds **profitability**\n' +
          '- Tags: contact, company and service, each with its own icon\n' +
          '- Move new tags into a **Clients** folder (by hand: SP does not let plugins do it)' },
        { type: 'note', color: 'orange', x: 48, y: 864, w: 384, h: 408, content:
          '## A Markdown note\n\n' +
          'Double-click to edit it. Select text to show the formatting bar.\n\n' +
          '**bold**, *italic*, ~~strikethrough~~, `code`, [link](https://super-productivity.com)\n\n' +
          '> A quote\n\n' +
          '- [x] A checked box\n' +
          '- [ ] A checkbox: click it!' },
        { type: 'board', color: 'grey', title: 'From idea to action', dark: false, x: 456, y: 1296, w: 336, h: 216, shapes: [
          { id: 'b1', t: 'rect', x: 0, y: 0, w: 150, h: 70, stroke: '#1e1e1e', sw: 3, fill: '#ffec99' },
          { id: 'b2', t: 'text', x: 22, y: 20, text: 'Idea', stroke: '#1e1e1e', fs: 22 },
          { id: 'b3', t: 'arrow', x1: 165, y1: 35, x2: 265, y2: 35, stroke: '#1971c2', sw: 3 },
          { id: 'b4', t: 'ellipse', x: 280, y: -5, w: 150, h: 80, stroke: '#2f9e44', sw: 3, fill: '#b2f2bb' },
          { id: 'b5', t: 'text', x: 312, y: 20, text: 'Action', stroke: '#1e1e1e', fs: 22 },
          { id: 'b6', t: 'pen', pts: [[20, 110], [60, 95], [100, 120], [140, 100], [180, 118], [220, 98], [260, 116]], stroke: '#e03131', sw: 3 },
        ] },
        { type: 'vault', color: 'brown', title: 'MD vault', docs: [a.vaultDoc], x: 48, y: 1296, w: 384, h: 168 },
        { type: 'link', color: 'cyan', url: 'https://super-productivity.com/', title: 'Super Productivity', x: 456, y: 864, w: 336, h: 192,
          description: 'A **link** tile. On hover, the camera icon captures the site (WordPress mShots service, your consent is asked first).' },
        { type: 'file', color: 'lime', assetId: a.doc, fileName: TUTO_DOC.en.name, mime: 'text/markdown', size: TUTO_DOC.en.size, x: 456, y: 1080, w: 336, h: 192,
          description: 'An attached **document**: download it with the ⬇ icon on hover.' },
        { type: 'note', color: 'pink', x: 816, y: 864, w: 384, h: 408, content:
          '## ☁️ kDrive\n\n' +
          'A kDrive tile shows a photo or a document **read directly from your kDrive** (Infomaniak): nothing is copied into Super Productivity.\n\n' +
          '- **kDrive** button in the toolbar\n' +
          '- Paste an API token (scope **drive**) created on manager.infomaniak.com\n' +
          '- Pick your files in the browser\n\n' +
          '*The file browser works in the desktop app.*' },
        { type: 'note', color: 'none', hideTitle: true, x: 1224, y: 864, w: 432, h: 432, content:
          '## Organizing a canvas\n\n' +
          '- Move a tile by its header, or by its ⠿ handle when the title is hidden (like here)\n' +
          '- On hover: color (13 colors or transparent), title, edit, delete\n' +
          '- A photo can be shown **without a tile**, like the logo\n' +
          '- Add a tile with the buttons, by dropping a file or by pasting (Ctrl+V)\n' +
          '- Ctrl + wheel to zoom, the magnet to align to the grid\n' +
          '- **Background**: this one is “Abstract”\n' +
          '- **🖊 Board**: shapes, arrows, text and freehand drawing, white or dark background\n' +
          '- **Link** (chain icon): attach a canvas to a client or a project\n' +
          '- Ctrl+Z / Ctrl+Shift+Z: undo, redo\n' +
          '- **Export** as JPG or Markdown, **Backup** at the bottom of the list' },
      ],
    },
  };
  async function createTutorials() {
    const made = {};
    // l'anglais d'abord : chaque nouveau canvas se place en tête, le français finit donc au-dessus
    for (const lang of ['en', 'fr']) {
      const T = TUTO[lang];
      const id = await createCanvas(T.title);
      const c = state.canvases[id];
      c.pinned = true;
      c.bg = T.bg;
      c.view = { x: 24, y: 24, z: 0.9 };
      const assets = {
        logo: await putAsset(TUTO_IMG.logo),
        dash: await putAsset(TUTO_IMG.dash),
        doc: await putAsset(TUTO_DOC[lang].dataUrl),
        vaultDoc: uid(),
      };
      const vnow = Date.now();
      await saveVaultDoc({ id: assets.vaultDoc, title: TUTO_VAULT[lang].title, content: TUTO_VAULT[lang].content, created: vnow, updated: vnow });
      const now = Date.now();
      c.cards = T.cards(assets).map((k) => {
        const card = Object.assign({ id: uid(), created: now, tuto: true }, k);
        if (card.items) card.items = card.items.map((it) => ({ id: uid(), text: it.text, done: it.done }));
        return card;
      });
      await saveCanvas(id);
      made[lang] = id;
    }
    state.index.settings.tutorialsDone = true;
    await saveIndex();
    return made;
  }
