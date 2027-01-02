  /* ================= Kozider (Canvas autonome) =================
     Inséré par build.py dans le script de Canvas, à la place des tutoriels du plugin : adapte les textes, retire ce qui
     dépend de Super Productivity et ajoute les réglages de langue et de thème. Le plugin ne contient pas ce code. */
  const KS = window.KibelluleStandalone;

  /* Textes qui parlent de Super Productivity, de synchronisation ou de kDrive : [texte d'origine, français, anglais].
     build.py vérifie que chaque texte d'origine existe toujours dans src/canvas/index.html. */
  const ALT_TEXTS = /*@@ALT_TEXTS@@*/;
  const ALT = {};
  const TOUCH = window.matchMedia('(hover: none)').matches; // textes marqués « tactile » : seulement sur téléphone et tablette
  ALT_TEXTS.forEach(([from, fr, en, mode]) => { if (mode && !TOUCH) return; ALT[from] = fr; EN[fr] = en; });
  const pluginT = t;
  t = (fr, p) => pluginT(ALT[fr] != null ? ALT[fr] : fr, p);

  // liens vers un client ou un projet SP : gardés dans les données (retour possible vers le plugin), mais pas affichés
  linkNames = () => [];
  renderLinkFilter = () => {};
  $('#side .side-head strong').textContent = 'Kozider';
  $('#linkFilter').remove();
  $('#addMenu [data-add="kdrive"]').remove();
  const pluginMenuHtml = canvasMenuHtml;
  canvasMenuHtml = () => {
    const box = document.createElement('template');
    box.innerHTML = pluginMenuHtml();
    const link = box.content.querySelector('[data-cm="link"]');
    if (link) link.remove();
    return box.innerHTML;
  };

  /* ---------- Langue et thème ---------- */
  Object.assign(EN, { 'Langue': 'Language', 'Thème': 'Theme', 'Thème auto': 'Auto theme', 'Thème clair': 'Light theme', 'Thème sombre': 'Dark theme' });
  const prefRow = document.createElement('div');
  prefRow.className = 'side-foot kc-prefs';
  prefRow.innerHTML = '<select id="kcLang" aria-label="Langue" title="Langue"><option value="fr">Français</option><option value="en">English</option></select>' +
    '<select id="kcTheme" aria-label="Thème" title="Thème"><option value="">Thème auto</option><option value="light">Thème clair</option><option value="dark">Thème sombre</option></select>';
  $('#side').appendChild(prefRow);
  $('#kcLang').value = KS.language();
  $('#kcTheme').value = KS.prefs.theme || '';
  $('#kcLang').onchange = (e) => { KS.setLanguage(e.target.value); updateBackupHint(); };
  $('#kcTheme').onchange = (e) => { KS.setTheme(e.target.value); applyTheme(); };
  KS.onSystemTheme(() => applyTheme());

  /* ---------- Fermeture de l'onglet ---------- */
  /* L'enregistrement attend 0,7 s après la dernière frappe. Ce qui n'est pas encore écrit est noté dans le journal. */
  function unsavedEntries() {
    const out = [];
    const add = (key, js) => { const prev = lastSaved[key] || ''; if (prev !== js) out.push([key, KS.hash(prev), js]); };
    Object.values(state.canvases).forEach((c) => {
      const live = new Set();
      c.cards.forEach((k) => {
        const key = cardKey(c.id, k.id), js = JSON.stringify(k);
        live.add(key);
        if (js.length <= MAX_CARD_CHARS) add(key, js);
      });
      Object.keys(lastSaved).forEach((key) => { if (key.startsWith(CARD_PREFIX + c.id + '_') && !live.has(key)) add(key, ''); });
      const djs = drawJson(c);
      if (djs.length <= MAX_CARD_CHARS) add(DRAW_PREFIX + c.id, djs);
      add(CANVAS_PREFIX + c.id, canvasMetaJson(c));
    });
    if (out.length) add(INDEX_KEY, indexJson());
    return out;
  }
  let kcLoaded = false;
  window.addEventListener('beforeunload', (e) => {
    if (kcLoaded && !KS.writeJournal(unsavedEntries())) { e.preventDefault(); e.returnValue = ''; } // journal impossible : le navigateur demande confirmation
  });
  window.addEventListener('pagehide', () => { if (kcLoaded) KS.writeJournal(unsavedEntries()); });
  const dropJournal = () => KS.writeJournal([]);
  window.addEventListener('pageshow', (e) => { if (e.persisted) dropJournal(); }); // page reprise telle quelle par le navigateur
  kbReadyLater(() => { kcLoaded = true; });
  function kbReadyLater(f) { setTimeout(() => kbReady.then(f), 0); } // kbReady est déclaré plus bas dans la page

  /* ================= Tutoriel de la version autonome ================= */
  const TUTO_LOGO = /*@@TUTO_LOGO@@*/;
  const TUTO_ALONE = {
    fr: {
      title: 'Découvrir Kozider', vault: { title: 'Bienvenue dans le coffre', content: '# Bienvenue dans le coffre 🗄\n\n' +
        'Le **coffre à MD** range tes documents Markdown dans ce navigateur.\n\n' +
        '- **🗄 Coffre** (touche K) : créer un document, importer des fichiers `.md` ou **tout un dossier**, rechercher\n' +
        '- Une **tuile Coffre** liste les documents utiles au canvas en cours\n' +
        '- En mode **Modifier**, sélectionne un mot puis **📄 [[ ]]** pour le relier à un autre document\n\n' +
        '> Retirer un document d’une tuile ne le supprime pas du coffre.' },
      draw: 'Dessiner ✏️ : flèches, cadres, textes',
      hello: '# Bienvenue dans Kozider 👋\n\n**Penser, noter, relier.** Des tableaux libres pour mettre tes idées en forme : notes, listes, liens, photos, documents et dessins.\n\n' +
        'Ce canvas est un **mini tuto** : déplace, modifie ou supprime les tuiles librement.',
      data: '## ⚠️ Tes données\n\nElles restent **dans ce navigateur**, sur cet appareil. Rien n’est envoyé en ligne, sauf l’adresse d’un site si tu demandes sa capture.\n\n' +
        'Vider les données du navigateur **efface tes canvas** : fais des **sauvegardes** (bas de la liste à gauche).',
      list: ['Premiers pas', 'Ouvrir ce tutoriel', 'Double-clic : nouvelle note', 'Glisser une photo sur le canvas', '« + Nouveau » : un modèle', 'Faire une sauvegarde'],
      note: '## Une note Markdown\n\nDouble-clique pour la modifier.\n\n**gras**, *italique*, ~~barré~~, `code`\n\n> Une citation\n\n- [x] Une case cochée\n- [ ] Une case à cocher : clique dessus !',
      tips: '## Organiser et partager\n\n- **＋ Ajouter** (touche N) : note, liste, lien, photo, document\n- **✏️ Dessiner** (Maj+D), **F** pour tout afficher, Ctrl+Z pour annuler\n' +
        '- Menu **Canvas** : fond, tonalité, modèle, export en image JPG ou en Markdown\n- **⋯** ou clic droit dans la liste : renommer, dupliquer, supprimer\n- Langue et thème : en bas de la liste\n- Au doigt : pince pour zoomer',
      plugin: 'Kozider vient de Canvas, un plugin relié à un CRM, tes projets et tes tâches. Les **sauvegardes** passent de l’un à l’autre.',
      vaultCard: 'Coffre à MD',
    },
    en: {
      title: 'Discover Kozider', vault: { title: 'Welcome to the vault', content: '# Welcome to the vault 🗄\n\n' +
        'The **MD vault** keeps your Markdown documents in this browser.\n\n' +
        '- **🗄 Vault** (K key): create a document, import `.md` files or **a whole folder**, search\n' +
        '- A **Vault tile** lists the documents you need for the current canvas\n' +
        '- In **Edit** mode, select a word then **📄 [[ ]]** to link it to another document\n\n' +
        '> Removing a document from a tile does not delete it from the vault.' },
      draw: 'Draw ✏️: arrows, frames, text',
      hello: '# Welcome to Kozider 👋\n\n**Think, note, connect.** Free-form boards to shape your ideas: notes, lists, links, photos, documents and drawings.\n\n' +
        'This canvas is a **mini tutorial**: move, edit or delete the tiles freely.',
      data: '## ⚠️ Your data\n\nIt stays **in this browser**, on this device. Nothing is sent online, except a site address when you ask for its screenshot.\n\n' +
        'Clearing the browser data **erases your canvases**: make **backups** (bottom of the list on the left).',
      list: ['First steps', 'Open this tutorial', 'Double-click: new note', 'Drop a photo on the canvas', '“+ New”: pick a template', 'Make a backup'],
      note: '## A Markdown note\n\nDouble-click to edit it.\n\n**bold**, *italic*, ~~strikethrough~~, `code`\n\n> A quote\n\n- [x] A checked box\n- [ ] A checkbox: click it!',
      tips: '## Organize and share\n\n- **＋ Add** (N key): note, list, link, photo, document\n- **✏️ Draw** (Shift+D), **F** to show everything, Ctrl+Z to undo\n' +
        '- **Canvas** menu: background, tone, template, export as a JPG image or Markdown\n- **⋯** or right-click in the list: rename, duplicate, delete\n- Language and theme: bottom of the list\n- Touch: pinch to zoom',
      plugin: 'Kozider comes from Canvas, a plugin connected to a CRM, your projects and your tasks. **Backups** move from one to the other.',
      vaultCard: 'MD vault',
    },
  };
  async function createTutorials() {
    const made = {};
    for (const lang of ['en', 'fr'].sort((a) => (a === LANG ? 1 : -1))) { // celui de la langue courante finit en haut
      const T = TUTO_ALONE[lang];
      const id = await createCanvas(T.title);
      const c = state.canvases[id], now = Date.now(), vid = uid();
      const logo = await putAsset(TUTO_LOGO);
      await saveVaultDoc({ id: vid, title: T.vault.title, content: T.vault.content, created: now, updated: now });
      c.pinned = true;
      c.bg = lang === 'fr' ? 'nature' : 'abstract';
      c.view = { x: 24, y: 72, z: 0.9 };
      c.cards = [
        { type: 'image', assetId: logo, fileName: 'kibellule.jpg', title: 'Kibellule', caption: '', frameless: true, hideTitle: true, color: 'none', x: 48, y: 48, w: 240, h: 240 },
        { type: 'note', color: 'yellow', x: 312, y: 48, w: 456, h: 264, content: T.hello },
        { type: 'note', color: 'red', x: 792, y: 48, w: 408, h: 264, content: T.data },
        { type: 'list', color: 'green', title: T.list[0], x: 48, y: 336, w: 360, h: 312, items: T.list.slice(1).map((text, i) => ({ id: uid(), text, done: !i })) },
        { type: 'note', color: 'orange', x: 432, y: 336, w: 336, h: 336, content: T.note },
        { type: 'note', color: 'blue', x: 792, y: 336, w: 408, h: 336, content: T.tips },
        { type: 'vault', color: 'brown', title: T.vaultCard, docs: [vid], x: 48, y: 672, w: 360, h: 144 },
        { type: 'link', color: 'cyan', url: 'https://github.com/Kibellule/kibellule-crm', title: 'Kibellule CRM', x: 792, y: 696, w: 408, h: 192, description: T.plugin },
      ].map((k) => Object.assign({ id: uid(), created: now, tuto: true }, k));
      c.drawing = [
        { id: uid(), t: 'arrow', x1: 540, y1: 768, x2: 540, y2: 684, stroke: '#f08c00', sw: 3 },
        { id: uid(), t: 'text', x: 432, y: 780, text: T.draw, stroke: 'ink', fs: 18 },
      ];
      await saveCanvas(id);
      made[lang] = id;
    }
    state.index.settings.tutorialsDone = true;
    await saveIndex();
    return made;
  }
