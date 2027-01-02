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
      '- **🗄 Coffre** dans la barre du haut (touche K) : créer un document, importer des fichiers `.md` ou **tout un dossier**, rechercher\n' +
      '- Une **tuile Coffre** liste les documents utiles au canvas en cours (bouton **+**)\n' +
      '- Un clic sur un titre ouvre le document **en plein écran**, avec **Modifier** et **Télécharger (.md)**\n' +
      '- La recherche à gauche fouille aussi dans le coffre\n' +
      '- En mode **Modifier** : barre de mise en forme ; sélectionne un mot puis **📄 [[ ]]** pour le relier à un autre document, par exemple [[Bienvenue dans le coffre]]\n\n' +
      '> Retirer un document d’une tuile ne le supprime pas du coffre.' },
    en: { title: 'Welcome to the vault', content: '# Welcome to the vault 🗄\n\n' +
      'The **MD vault** keeps all your Markdown documents in Super Productivity, synced across all your devices.\n\n' +
      '- **🗄 Vault** in the top bar (K key): create a document, import `.md` files or **a whole folder**, search\n' +
      '- A **Vault tile** lists the documents you need for the current canvas (**+** button)\n' +
      '- Click a title to open the document **full screen**, with **Edit** and **Download (.md)**\n' +
      '- The search on the left also looks inside the vault\n' +
      '- In **Edit** mode: formatting bar; select a word then **📄 [[ ]]** to link it to another document, for example [[Welcome to the vault]]\n\n' +
      '> Removing a document from a tile does not delete it from the vault.' },
  };
  const TUTO = {
    fr: {
      title: 'Tutoriel Kibellule CRM',
      drawing: [
        { t: 'rect', x: 440, y: 848, w: 368, h: 440, stroke: '#f08c00', sw: 3 },
        { t: 'arrow', x1: 884, y1: 1372, x2: 820, y2: 1298, stroke: '#f08c00', sw: 3 },
        { t: 'text', x: 892, y: 1356, text: 'Dessiner ✏️ : flèches, cadres, textes\nau-dessus ou sous les tuiles', stroke: 'ink', fs: 22 },
      ],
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
        { type: 'vault', color: 'brown', title: 'Coffre à MD', docs: [a.vaultDoc], x: 48, y: 1296, w: 384, h: 168 },
        { type: 'link', color: 'cyan', url: 'https://super-productivity.com/', title: 'Super Productivity', x: 456, y: 864, w: 336, h: 192,
          description: 'Une tuile **lien**. Au survol, l’icône appareil photo capture le site (service WordPress mShots, ton accord est demandé avant).' },
        { type: 'file', color: 'lime', assetId: a.doc, fileName: TUTO_DOC.fr.name, mime: 'text/markdown', size: TUTO_DOC.fr.size, x: 456, y: 1080, w: 336, h: 192,
          description: 'Un **document** joint : télécharge-le avec l’icône ⬇ au survol.' },
        { type: 'note', color: 'pink', x: 816, y: 864, w: 384, h: 408, content:
          '## ☁️ kDrive\n\n' +
          'Une tuile kDrive affiche une photo ou un document **lu directement depuis ton kDrive** (Infomaniak) : rien n’est copié dans Super Productivity.\n\n' +
          '- **＋ Ajouter › kDrive** dans la barre du haut\n' +
          '- Colle un jeton API (scope **drive**) créé sur manager.infomaniak.com\n' +
          '- Choisis tes fichiers dans l’explorateur\n\n' +
          '*L’explorateur fonctionne dans l’application de bureau.*' },
        { type: 'note', color: 'none', hideTitle: true, x: 1224, y: 864, w: 432, h: 432, content:
          '## Organiser un canvas\n\n' +
          '- Déplace une tuile par son en-tête, ou par sa poignée ⠿ quand le titre est masqué (comme ici)\n' +
          '- Au survol : couleur (13 couleurs ou transparente), titre, modifier, supprimer\n' +
          '- Une photo peut s’afficher **sans tuile**, comme le logo\n' +
          '- **＋ Ajouter** (touche N) : note, liste, lien, photo, document, kDrive ; ou glisse un fichier, ou colle (Ctrl+V)\n' +
          '- Zoom en bas à droite (ou Ctrl + molette), **F** pour tout afficher\n' +
          '- Menu **Canvas** (en haut à droite) : fond (celui-ci est « Nature »), tonalité claire ou sombre, lien vers un client ou un projet, magnétisme, export JPG ou Markdown\n' +
          '- **✏️ Dessiner** (Maj+D) : flèches, cadres, formes et textes ; outil **Sélection** pour déplacer tuiles et dessins ensemble\n' +
          '- Ctrl+Z / Ctrl+Maj+Z : annuler, refaire\n' +
          '- **🧩 Modèles** (liste à gauche) : des canvas prêts à reprendre avec « + Nouveau » ; menu Canvas › Enregistrer comme modèle\n' +
          '- Dans la liste à gauche, **⋯** ou **clic droit** sur un canvas : renommer, dupliquer, modèle, supprimer\n' +
          '- Survole un bouton : son nom et son raccourci s’affichent\n' +
          '- **Sauvegarde** de tous les canvas : en bas de la liste' },
      ],
    },
    en: {
      title: 'Kibellule CRM tutorial',
      drawing: [
        { t: 'rect', x: 440, y: 848, w: 368, h: 440, stroke: '#f08c00', sw: 3 },
        { t: 'arrow', x1: 884, y1: 1372, x2: 820, y2: 1298, stroke: '#f08c00', sw: 3 },
        { t: 'text', x: 892, y: 1356, text: 'Draw ✏️: arrows, frames, text\nabove or under the tiles', stroke: 'ink', fs: 22 },
      ],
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
        { type: 'vault', color: 'brown', title: 'MD vault', docs: [a.vaultDoc], x: 48, y: 1296, w: 384, h: 168 },
        { type: 'link', color: 'cyan', url: 'https://super-productivity.com/', title: 'Super Productivity', x: 456, y: 864, w: 336, h: 192,
          description: 'A **link** tile. On hover, the camera icon captures the site (WordPress mShots service, your consent is asked first).' },
        { type: 'file', color: 'lime', assetId: a.doc, fileName: TUTO_DOC.en.name, mime: 'text/markdown', size: TUTO_DOC.en.size, x: 456, y: 1080, w: 336, h: 192,
          description: 'An attached **document**: download it with the ⬇ icon on hover.' },
        { type: 'note', color: 'pink', x: 816, y: 864, w: 384, h: 408, content:
          '## ☁️ kDrive\n\n' +
          'A kDrive tile shows a photo or a document **read directly from your kDrive** (Infomaniak): nothing is copied into Super Productivity.\n\n' +
          '- **＋ Add › kDrive** in the top bar\n' +
          '- Paste an API token (scope **drive**) created on manager.infomaniak.com\n' +
          '- Pick your files in the browser\n\n' +
          '*The file browser works in the desktop app.*' },
        { type: 'note', color: 'none', hideTitle: true, x: 1224, y: 864, w: 432, h: 432, content:
          '## Organizing a canvas\n\n' +
          '- Move a tile by its header, or by its ⠿ handle when the title is hidden (like here)\n' +
          '- On hover: color (13 colors or transparent), title, edit, delete\n' +
          '- A photo can be shown **without a tile**, like the logo\n' +
          '- **＋ Add** (N key): note, list, link, photo, document, kDrive; or drop a file, or paste (Ctrl+V)\n' +
          '- Zoom at the bottom right (or Ctrl + wheel), **F** to show everything\n' +
          '- **Canvas** menu (top right): background (this one is “Abstract”), light or dark tone, link to a client or a project, snap to grid, JPG or Markdown export\n' +
          '- **✏️ Draw** (Shift+D): arrows, frames, shapes and text; **Select** tool to move tiles and drawings together\n' +
          '- Ctrl+Z / Ctrl+Shift+Z: undo, redo\n' +
          '- **🧩 Templates** (list on the left): ready-made canvases to start from with “+ New”; Canvas menu › Save as template\n' +
          '- In the list on the left, **⋯** or **right-click** a canvas: rename, duplicate, template, delete\n' +
          '- Hover a button to see its name and shortcut\n' +
          '- **Backup** of all canvases: at the bottom of the list' },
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
      c.drawing = (T.drawing || []).map((x) => Object.assign({ id: uid() }, x));
      await saveCanvas(id);
      made[lang] = id;
    }
    state.index.settings.tutorialsDone = true;
    await saveIndex();
    return made;
  }

  /* ================= Modèles fournis (1.7.0) =================
     Trois modèles de départ, dans la langue de SP, créés une seule fois (réglage synchronisé « templatesSeeded »).
     Ce sont des modèles ordinaires : l'utilisateur peut les modifier, les renommer ou les supprimer. */
  const STARTER_TEMPLATES = {
    fr: [
      { title: 'Présentation de projet', cards: [
        { type: 'note', color: 'yellow', x: 48, y: 48, w: 456, h: 264, content: '# Nom du projet\n\n**Client :** …\n**Date :** …\n\n## Contexte\nPourquoi ce projet ? Quelle est la situation de départ ?' },
        { type: 'list', color: 'green', title: 'Objectifs', x: 552, y: 48, w: 384, h: 264, items: [{ text: 'Objectif 1 : …' }, { text: 'Objectif 2 : …' }, { text: 'Objectif 3 : …' }] },
        { type: 'note', color: 'orange', x: 984, y: 48, w: 336, h: 264, content: '## Budget\n- Poste 1 : … €\n- Poste 2 : … €\n\n**Total :** … €' },
        { type: 'note', color: 'blue', x: 48, y: 360, w: 456, h: 240, content: '## Livrables\n- Livrable 1\n- Livrable 2\n- Livrable 3' },
        { type: 'list', color: 'purple', title: 'Étapes', x: 552, y: 360, w: 384, h: 240, items: [{ text: 'Cadrage' }, { text: 'Conception' }, { text: 'Production' }, { text: 'Livraison' }] },
        { type: 'note', color: 'pink', x: 984, y: 360, w: 336, h: 240, content: '## Prochaines étapes\n- [ ] Valider le devis\n- [ ] Planifier le lancement' },
      ], drawing: [
        { t: 'rect', x: 528, y: 24, w: 432, h: 600, stroke: '#1c7ed6', sw: 3 },
        { t: 'text', x: 540, y: -14, text: 'Le cœur du projet', stroke: '#1c7ed6', fs: 22 },
        { t: 'arrow', x1: 940, y1: 480, x2: 978, y2: 480, stroke: '#f08c00', sw: 3 },
      ] },
      { title: 'Charte graphique', cards: [
        { type: 'note', color: 'yellow', x: 48, y: 48, w: 408, h: 288, content: '# Charte graphique\n\n**Client :** …\n**Version :** 1.0\n\nLes règles d’utilisation de l’identité visuelle.' },
        { type: 'note', color: 'blue', x: 504, y: 48, w: 408, h: 288, content: '## Logo\n- Version principale\n- Version monochrome\n- Zone de protection : …\n- Taille minimale : …\n\nGlisse ici les fichiers du logo.' },
        { type: 'note', color: 'purple', x: 960, y: 48, w: 408, h: 288, content: '## Typographies\n- Titres : **…** (gras)\n- Texte courant : …\n- Tailles : titres 32 px, texte 16 px' },
        { type: 'note', color: 'grey', x: 48, y: 384, w: 864, h: 216, content: '## Couleurs\nPrincipale **#1C7ED6** · Secondaire **#F08C00** · Accent **#2F9E44** · Fond **#F3F4F6**\n\nRemplace les codes et les pastilles (outil Dessiner) par ceux de ta charte.' },
        { type: 'list', color: 'green', title: 'À faire / À éviter', x: 960, y: 384, w: 408, h: 216, items: [{ text: '✅ Respecter la zone de protection' }, { text: '✅ Utiliser les couleurs de la charte' }, { text: '⛔ Déformer le logo' }, { text: '⛔ Changer les couleurs du logo' }] },
        { type: 'note', color: 'orange', x: 960, y: 648, w: 408, h: 192, content: '## Photos et icônes\nStyle, ambiance : glisse ici des exemples.' },
      ], drawing: [
        { t: 'rect', x: 48, y: 648, w: 180, h: 96, stroke: '#1c7ed6', sw: 1.5, fill: '#1c7ed6', z: 'back' },
        { t: 'rect', x: 252, y: 648, w: 180, h: 96, stroke: '#f08c00', sw: 1.5, fill: '#f08c00', z: 'back' },
        { t: 'rect', x: 456, y: 648, w: 180, h: 96, stroke: '#2f9e44', sw: 1.5, fill: '#2f9e44', z: 'back' },
        { t: 'rect', x: 660, y: 648, w: 180, h: 96, stroke: 'ink', sw: 1.5, fill: '#f3f4f6', z: 'back' },
        { t: 'text', x: 48, y: 756, text: 'Principale\n#1C7ED6', stroke: 'ink', fs: 16 },
        { t: 'text', x: 252, y: 756, text: 'Secondaire\n#F08C00', stroke: 'ink', fs: 16 },
        { t: 'text', x: 456, y: 756, text: 'Accent\n#2F9E44', stroke: 'ink', fs: 16 },
        { t: 'text', x: 660, y: 756, text: 'Fond\n#F3F4F6', stroke: 'ink', fs: 16 },
      ] },
      { title: 'Séance de coaching', cards: [
        { type: 'note', color: 'yellow', x: 48, y: 48, w: 408, h: 240, content: '# Séance de coaching\n\n**Personne :** …\n**Date :** …\n**Séance n° :** …' },
        { type: 'note', color: 'blue', x: 504, y: 48, w: 408, h: 240, content: '## Où en es-tu ?\nMétéo du jour, faits marquants depuis la dernière séance.' },
        { type: 'list', color: 'green', title: 'Objectifs de la séance', x: 960, y: 48, w: 384, h: 240, items: [{ text: '…' }, { text: '…' }] },
        { type: 'note', color: 'purple', x: 48, y: 336, w: 408, h: 264, content: '## Obstacles et ressources\n**Ce qui freine :** …\n\n**Ce qui aide :** …' },
        { type: 'list', color: 'orange', title: 'Plan d’action', x: 504, y: 336, w: 408, h: 264, items: [{ text: 'Action 1 — pour le …' }, { text: 'Action 2 — pour le …' }, { text: 'Action 3 — pour le …' }] },
        { type: 'note', color: 'pink', x: 960, y: 336, w: 384, h: 264, content: '## Engagements\nAvant la prochaine séance, je m’engage à :\n- [ ] …\n- [ ] …' },
      ], drawing: [
        { t: 'arrow', x1: 916, y1: 168, x2: 956, y2: 168, stroke: '#2f9e44', sw: 3 },
        { t: 'arrow', x1: 916, y1: 468, x2: 956, y2: 468, stroke: '#f08c00', sw: 3 },
        { t: 'text', x: 504, y: 628, text: 'Bilan des engagements à la prochaine séance ↩', stroke: 'ink', fs: 20 },
      ] },
    ],
    en: [
      { title: 'Project presentation', cards: [
        { type: 'note', color: 'yellow', x: 48, y: 48, w: 456, h: 264, content: '# Project name\n\n**Client:** …\n**Date:** …\n\n## Context\nWhy this project? What is the starting point?' },
        { type: 'list', color: 'green', title: 'Goals', x: 552, y: 48, w: 384, h: 264, items: [{ text: 'Goal 1: …' }, { text: 'Goal 2: …' }, { text: 'Goal 3: …' }] },
        { type: 'note', color: 'orange', x: 984, y: 48, w: 336, h: 264, content: '## Budget\n- Item 1: …\n- Item 2: …\n\n**Total:** …' },
        { type: 'note', color: 'blue', x: 48, y: 360, w: 456, h: 240, content: '## Deliverables\n- Deliverable 1\n- Deliverable 2\n- Deliverable 3' },
        { type: 'list', color: 'purple', title: 'Steps', x: 552, y: 360, w: 384, h: 240, items: [{ text: 'Scoping' }, { text: 'Design' }, { text: 'Production' }, { text: 'Delivery' }] },
        { type: 'note', color: 'pink', x: 984, y: 360, w: 336, h: 240, content: '## Next steps\n- [ ] Approve the quote\n- [ ] Plan the kick-off' },
      ], drawing: [
        { t: 'rect', x: 528, y: 24, w: 432, h: 600, stroke: '#1c7ed6', sw: 3 },
        { t: 'text', x: 540, y: -14, text: 'The heart of the project', stroke: '#1c7ed6', fs: 22 },
        { t: 'arrow', x1: 940, y1: 480, x2: 978, y2: 480, stroke: '#f08c00', sw: 3 },
      ] },
      { title: 'Brand guidelines', cards: [
        { type: 'note', color: 'yellow', x: 48, y: 48, w: 408, h: 288, content: '# Brand guidelines\n\n**Client:** …\n**Version:** 1.0\n\nThe rules for using the visual identity.' },
        { type: 'note', color: 'blue', x: 504, y: 48, w: 408, h: 288, content: '## Logo\n- Main version\n- Monochrome version\n- Clear space: …\n- Minimum size: …\n\nDrop the logo files here.' },
        { type: 'note', color: 'purple', x: 960, y: 48, w: 408, h: 288, content: '## Typography\n- Headings: **…** (bold)\n- Body text: …\n- Sizes: headings 32 px, body 16 px' },
        { type: 'note', color: 'grey', x: 48, y: 384, w: 864, h: 216, content: '## Colours\nPrimary **#1C7ED6** · Secondary **#F08C00** · Accent **#2F9E44** · Background **#F3F4F6**\n\nReplace the codes and swatches (Draw tool) with your own.' },
        { type: 'list', color: 'green', title: 'Do / Don’t', x: 960, y: 384, w: 408, h: 216, items: [{ text: '✅ Respect the clear space' }, { text: '✅ Use the brand colours' }, { text: '⛔ Stretch the logo' }, { text: '⛔ Change the logo colours' }] },
        { type: 'note', color: 'orange', x: 960, y: 648, w: 408, h: 192, content: '## Photos and icons\nStyle, mood: drop examples here.' },
      ], drawing: [
        { t: 'rect', x: 48, y: 648, w: 180, h: 96, stroke: '#1c7ed6', sw: 1.5, fill: '#1c7ed6', z: 'back' },
        { t: 'rect', x: 252, y: 648, w: 180, h: 96, stroke: '#f08c00', sw: 1.5, fill: '#f08c00', z: 'back' },
        { t: 'rect', x: 456, y: 648, w: 180, h: 96, stroke: '#2f9e44', sw: 1.5, fill: '#2f9e44', z: 'back' },
        { t: 'rect', x: 660, y: 648, w: 180, h: 96, stroke: 'ink', sw: 1.5, fill: '#f3f4f6', z: 'back' },
        { t: 'text', x: 48, y: 756, text: 'Primary\n#1C7ED6', stroke: 'ink', fs: 16 },
        { t: 'text', x: 252, y: 756, text: 'Secondary\n#F08C00', stroke: 'ink', fs: 16 },
        { t: 'text', x: 456, y: 756, text: 'Accent\n#2F9E44', stroke: 'ink', fs: 16 },
        { t: 'text', x: 660, y: 756, text: 'Background\n#F3F4F6', stroke: 'ink', fs: 16 },
      ] },
      { title: 'Coaching session', cards: [
        { type: 'note', color: 'yellow', x: 48, y: 48, w: 408, h: 240, content: '# Coaching session\n\n**Client:** …\n**Date:** …\n**Session #:** …' },
        { type: 'note', color: 'blue', x: 504, y: 48, w: 408, h: 240, content: '## Where are you now?\nMood of the day, highlights since the last session.' },
        { type: 'list', color: 'green', title: 'Session goals', x: 960, y: 48, w: 384, h: 240, items: [{ text: '…' }, { text: '…' }] },
        { type: 'note', color: 'purple', x: 48, y: 336, w: 408, h: 264, content: '## Obstacles and resources\n**What holds you back:** …\n\n**What helps:** …' },
        { type: 'list', color: 'orange', title: 'Action plan', x: 504, y: 336, w: 408, h: 264, items: [{ text: 'Action 1 — by …' }, { text: 'Action 2 — by …' }, { text: 'Action 3 — by …' }] },
        { type: 'note', color: 'pink', x: 960, y: 336, w: 384, h: 264, content: '## Commitments\nBefore the next session, I commit to:\n- [ ] …\n- [ ] …' },
      ], drawing: [
        { t: 'arrow', x1: 916, y1: 168, x2: 956, y2: 168, stroke: '#2f9e44', sw: 3 },
        { t: 'arrow', x1: 916, y1: 468, x2: 956, y2: 468, stroke: '#f08c00', sw: 3 },
        { t: 'text', x: 504, y: 628, text: 'Review the commitments at the next session ↩', stroke: 'ink', fs: 20 },
      ] },
    ],
  };
  async function createStarterTemplates() {
    const list = STARTER_TEMPLATES[LANG === 'fr' ? 'fr' : 'en'];
    const now = Date.now();
    for (let i = list.length - 1; i >= 0; i--) { // chaque canvas se place en tête : le premier modèle finit en haut
      const T = list[i];
      const id = await createCanvas(T.title);
      const c = state.canvases[id];
      c.template = true;
      c.view = { x: 40, y: 80, z: 0.8 };
      c.cards = T.cards.map((k) => {
        const card = Object.assign({ id: uid(), created: now, tuto: true }, k);
        if (card.items) card.items = card.items.map((it) => ({ id: uid(), text: it.text, done: !!it.done }));
        return card;
      });
      c.drawing = (T.drawing || []).map((x) => Object.assign({ id: uid() }, x));
      await saveCanvas(id);
    }
    state.index.settings.templatesSeeded = true;
    await saveIndex();
  }
