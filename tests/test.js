/* Tests de Kibellule CRM dans Chromium, avec une imitation de Super Productivity (tests/host.html).
   Prérequis : Node.js et Playwright (npm install playwright && npx playwright install chromium).
   Lancer après « python3 build.py » :  node tests/test.js */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const http = require('http');
const SRC = path.join(__dirname, '..', 'plugin') + '/';
const OUT = path.join(__dirname, 'screenshots');
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(fs.readFileSync(path.join(__dirname, 'host.html')));
}).listen(8765, '127.0.0.1');
const INDEX = fs.readFileSync(SRC + 'index.html', 'utf8');
const PJS = fs.readFileSync(SRC + 'plugin.js', 'utf8');
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function start(page, lang, clear) {
  await page.goto('http://127.0.0.1:8765/host.html?lang=' + lang);
  if (clear) await page.evaluate(() => localStorage.clear());
  await page.goto('http://127.0.0.1:8765/host.html?lang=' + lang);
  await page.evaluate(([i, p]) => { window.INDEX = i; boot(p); }, [INDEX, PJS]);
}
const shell = (page) => page.frames().find((f) => f.parentFrame() === page.mainFrame());
const kids = (page) => { const s = shell(page); return s ? page.frames().filter((f) => f.parentFrame() === s) : []; };
async function visibleApp(page) {
  const s = shell(page);
  return s.evaluate(() => [...document.querySelectorAll('iframe')].filter((f) => !f.hidden).map((f) => f.title).join(','));
}
async function appFrame(page, title) {
  const s = shell(page);
  for (let i = 0; i < 50; i++) {
    for (const f of kids(page)) { const el = await f.frameElement(); if ((await el.getAttribute('title')) === title) return f; }
    await sleep(100);
  }
}
// nouvelle barre (1.6.0) : menu Canvas et menu Ajouter
async function canvasMenu(f, v) {
  if (!(await f.locator('#cvMenu.open').count())) { await f.locator('#btnCanvas').click(); await sleep(250); }
  await f.locator('#cvMenu [data-cm="' + v + '"]').click();
}
async function addTile(f, type) { await f.locator('#btnAdd').click(); await sleep(250); await f.locator('#addMenu [data-add="' + type + '"]').click(); }
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await start(page, 'fr', true);
  ok((await page.evaluate(() => MENU.map((m) => m.label).join(','))) === 'CRM,Canvas', 'deux entrées de menu CRM, Canvas');
  await page.evaluate(() => openMenu('CRM'));
  await sleep(2500);
  ok((await visibleApp(page)) === 'CRM', 'CRM affiché');
  const crm = await appFrame(page, 'CRM');
  ok((await crm.evaluate(() => document.body.innerText)).includes('Tableau de bord'), 'CRM : tableau de bord rendu');
  await page.screenshot({ path: path.join(OUT, 'crm.png') });
  // clic sur Canvas alors que l'interface est déjà affichée
  await page.evaluate(() => openMenu('Canvas'));
  await sleep(4000);
  ok((await visibleApp(page)) === 'Canvas', 'Canvas affiché après clic menu (sans rechargement)');
  const cv = await appFrame(page, 'Canvas');
  const side = await cv.evaluate(() => document.querySelector('#canvasList').innerText);
  console.log('   liste :', JSON.stringify(side));
  ok(side.indexOf('Tutoriel Kibellule CRM') >= 0 && side.indexOf('Tutoriel Kibellule CRM') < side.indexOf('Kibellule CRM tutorial'), 'tutoriels FR puis EN');
  ok(!/Mon premier canvas/.test(side), 'pas de « Mon premier canvas »');
  ok((await cv.evaluate(() => document.querySelector('#canvasTitle').value)) === 'Tutoriel Kibellule CRM', 'tutoriel FR ouvert');
  const types = await cv.evaluate(() => [...document.querySelectorAll('.card')].map((c) => c.className.match(/card-(\w+)/)[1]));
  ok(['note', 'list', 'link', 'image', 'file'].every((t) => types.includes(t)), 'tous les types de tuile : ' + types.join(','));
  await sleep(1000);
  const imgs = await cv.evaluate(() => [...document.querySelectorAll('.card img')].map((i) => i.naturalWidth));
  ok(imgs.length === 2 && imgs.every((w) => w > 0), 'photos affichées ' + imgs);
  await page.screenshot({ path: path.join(OUT, 'tuto-fr.png') }); ok(await cv.evaluate(() => document.querySelector('#backupHint').hidden), 'pas de rappel de sauvegarde au premier lancement'); await cv.click('#btnFit'); await sleep(500); await page.screenshot({ path: path.join(OUT, 'tuto-fr-fit.png') });
  const st = await page.evaluate(() => { const k = Object.keys(STORE); return { canvas: k.filter((x) => x.startsWith('canvas_')).length, card: k.filter((x) => x.startsWith('card_') && STORE[x]).length, asset: k.filter((x) => x.startsWith('asset_') && STORE[x]).length, idx: JSON.parse(STORE.index) }; });
  ok(st.canvas === 5 && st.card === 44, 'stockage : ' + st.canvas + ' canvas (2 tutoriels + 3 modèles fournis), ' + st.card + ' tuiles, ' + st.asset + ' clés de fichiers');
  ok(st.idx.settings.tutorialsDone === true, 'réglage tutorialsDone enregistré');
  const pinned = await page.evaluate(() => Object.keys(STORE).filter((k) => k.startsWith('canvas_')).map((k) => JSON.parse(STORE[k])).filter((m) => m.pinned).length);
  ok(pinned === 2, 'les deux tutoriels épinglés');
  // plafond de taille des fichiers (500 Ko) : document trop lourd refusé, grosse photo recompressée
  const assetBytes = () => page.evaluate(() => Object.keys(STORE).filter((k) => /^asset_[^_]+$/.test(k) && STORE[k]).map((k) => {
    const v = STORE[k]; const m = /^chunks:(\d+):(\d+)$/.exec(v);
    const len = m ? +m[2] : v.length; return Math.floor((len - v.indexOf(',') - 1) * 3 / 4);
  }));
  const before = (await assetBytes()).length;
  await page.evaluate(() => { LOG.length = 0; });
  await cv.locator('#fileDoc').setInputFiles({ name: 'gros-devis.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(1200 * 1024, 7) });
  await sleep(1500);
  const logs = await page.evaluate(() => LOG.join(' | '));
  ok(/gros-devis\.pdf/.test(logs) && /500 Ko/.test(logs), 'document de 1,2 Mo refusé avec un message : ' + logs.slice(0, 160));
  ok((await assetBytes()).length === before, 'aucun fichier enregistré pour le document refusé');
  const png = await cv.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 2600; c.height = 1800;
    const x = c.getContext('2d'); const d = x.createImageData(2600, 1800);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = Math.random() * 255; d.data[i + 1] = Math.random() * 255; d.data[i + 2] = (i / 40) % 255; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); return c.toDataURL('image/png').split(',')[1];
  });
  const pngBuf = Buffer.from(png, 'base64');
  await cv.locator('#fileImage').setInputFiles({ name: 'photo-lourde.png', mimeType: 'image/png', buffer: pngBuf });
  await sleep(6000);
  const after = await assetBytes();
  const added = after.length - before;
  const biggest = Math.max(...after);
  ok(added === 1 && biggest <= 500 * 1024, 'photo de ' + Math.round(pngBuf.length / 1024) + ' Ko recompressée : ' + Math.round(biggest / 1024) + ' Ko (plafond 500 Ko)');
  // import d'une sauvegarde : photo lourde recompressée, document trop lourd remplacé par une note
  {
    const big = 'data:application/pdf;base64,' + Buffer.alloc(900 * 1024, 3).toString('base64');
    const backup = { format: 'sp-markdown-canvas', version: 2, index: { canvases: [{ id: 'b1' }] }, assets: { a1: big, a2: 'data:image/png;base64,' + png },
      canvases: { b1: { id: 'b1', title: 'Sauvegarde lourde', cards: [
        { id: 'k1', type: 'file', assetId: 'a1', fileName: 'archive.pdf', x: 0, y: 0, w: 288, h: 144 },
        { id: 'k2', type: 'image', assetId: 'a2', fileName: 'grande.png', x: 320, y: 0, w: 312, h: 300 }] } } };
    await page.evaluate(() => { LOG.length = 0; });
    await cv.locator('#fileJson').setInputFiles({ name: 'sauvegarde.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
    await sleep(8000);
    const imp = await page.evaluate(() => {
      const metas = Object.keys(STORE).filter((k) => k.startsWith('canvas_') && STORE[k]).map((k) => JSON.parse(STORE[k]));
      const m = metas.find((x) => x.title === 'Sauvegarde lourde'); if (!m) return null;
      return m.cardOrder.map((id) => JSON.parse(STORE['card_' + m.id + '_' + id] || 'null')).filter(Boolean).map((k) => k.type + ':' + (k.assetId ? 'fichier' : (k.content || '').slice(0, 40)));
    });
    const big2 = Math.max(...(await assetBytes()));
    const logs2 = await page.evaluate(() => LOG.join(' | '));
    ok(imp && imp.length === 2 && imp.some((x) => x.startsWith('note:📎')) && imp.some((x) => x === 'image:fichier'), 'sauvegarde importée : ' + JSON.stringify(imp));
    ok(big2 <= 500 * 1024 && /trop lourd/.test(logs2), 'aucun fichier > 500 Ko enregistré, message affiché');
  }
  // tutoriels : un document d'exemple dans le coffre pour chaque langue, une tuile Coffre dans chaque tutoriel
  ok(types.includes('vault'), 'tuile Coffre dans le tutoriel');
  ok((await page.evaluate(() => Object.keys(STORE).filter((k) => k.startsWith('vault_') && STORE[k]).length)) === 2, 'coffre : 2 documents d’exemple (FR, EN)');
  const nCards = () => cv.evaluate(() => document.querySelectorAll('#world .card').length);

  // bug 1 : cliquer-glisser une photo déplaçait… une copie ; maintenant la tuile se déplace, sans plein écran
  await cv.evaluate(() => { const v = document.querySelector('#btnFit'); v.click(); });
  await sleep(400);
  const n0 = await nCards();
  const photo = cv.locator('.card-image:not(.frameless) .img-wrap img').last(); // la dernière photo est au-dessus des autres
  const id0 = await photo.evaluate((img) => img.closest('.card').dataset.id);
  const left0 = await photo.evaluate((img) => img.closest('.card').style.left);
  const bb = await photo.boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(bb.x + bb.width / 2 + i * 12, bb.y + bb.height / 2 + i * 4);
  await page.mouse.up();
  await sleep(600);
  const left1 = await cv.evaluate((id) => document.querySelector('.card[data-id="' + id + '"]').style.left, id0);
  ok((await nCards()) === n0 && left1 !== left0, 'photo glissée : la tuile se déplace (' + left0 + ' → ' + left1 + '), aucune copie');
  ok(await cv.evaluate(() => document.querySelector('#modal').hidden), 'pas de plein écran après un déplacement');
  await page.mouse.click(bb.x + bb.width / 2 + 120, bb.y + bb.height / 2 + 40);
  await sleep(400);
  ok(await cv.evaluate(() => !!document.querySelector('#modal .lightbox')), 'un simple clic sur la photo l’agrandit toujours');
  await cv.evaluate(() => document.querySelector('#modal').click());
  await sleep(300);

  // bug 2 : le clic molette (collage de la sélection sous Linux) créait une tuile
  const paste = (txt) => cv.evaluate((txt) => {
    const dt = new DataTransfer(); dt.setData('text/plain', txt);
    document.querySelector('#viewport').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }, txt);
  const vb = await cv.locator('#viewport').boundingBox();
  await page.mouse.click(vb.x + 30, vb.y + vb.height - 30, { button: 'middle' });
  await paste('texte de la sélection');
  await sleep(500);
  ok((await nCards()) === n0, 'clic molette : aucune tuile créée');
  await sleep(900);
  await paste('collage voulu (Ctrl+V)');
  await sleep(500);
  ok((await nCards()) === n0 + 1, 'Ctrl+V crée toujours une tuile');

  // coffre à MD : import (avec aperçu), tuile, plein écran, modification, recherche, dossiers, réimport, sélection multiple
  page.on('dialog', (d) => d.accept());
  const vaultCount = () => page.evaluate(() => Object.keys(STORE).filter((k) => k.startsWith('vault_') && STORE[k]).length);
  const confirmImport = async (choice) => {
    await cv.locator('.vault-over').waitFor();
    if (choice) await cv.locator('.vault-over input[name="dup"][value="' + choice + '"]').check();
    const txt = await cv.locator('.vault-over').innerText();
    await cv.locator('.vault-over button[data-i="yes"]').click();
    await sleep(1500);
    return txt;
  };
  await cv.locator('#btnVault').click();
  await cv.locator('.vault-dlg').waitFor();
  let [chooser] = await Promise.all([page.waitForEvent('filechooser'), cv.locator('.vault-dlg button[data-v="files"]').click()]);
  await chooser.setFiles([
    { name: 'procedure-devis.md', mimeType: 'text/markdown', buffer: Buffer.from('# Procédure devis\n\nToujours **relire** le montant.\n\n- [ ] Envoyer') },
    { name: 'checklist-onboarding.md', mimeType: 'text/markdown', buffer: Buffer.from('# Onboarding client\n\nÉtapes du kibellulemot de démarrage.') },
    { name: 'image.png', mimeType: 'image/png', buffer: Buffer.from('x') },
  ]);
  const prev1 = await confirmImport();
  ok(/2 document/.test(prev1) && /1 fichier\(s\) ignoré/.test(prev1), 'aperçu avant import : 2 documents, 1 fichier ignoré');
  ok((await vaultCount()) === 4, 'coffre : 2 fichiers .md importés (le .png est ignoré)');
  ok((await cv.locator('.vault-item').count()) === 4, 'la fenêtre du coffre liste 4 documents');
  await page.screenshot({ path: path.join(OUT, 'coffre-fenetre.png') });

  // réimport d'un fichier modifié : remplacement proposé (par défaut), pas de doublon
  [chooser] = await Promise.all([page.waitForEvent('filechooser'), cv.locator('.vault-dlg button[data-v="files"]').click()]);
  await chooser.setFiles([{ name: 'procedure-devis.md', mimeType: 'text/markdown', buffer: Buffer.from('# Procédure devis\n\nToujours **relire** le montant. Version 2.\n\n- [ ] Envoyer') }]);
  const prev2 = await confirmImport();
  ok(/existe/.test(prev2), 'réimport : l’aperçu signale le document déjà présent');
  ok((await vaultCount()) === 4 && await page.evaluate(() => Object.keys(STORE).some((k) => k.startsWith('vault_') && /Version 2/.test(STORE[k] || ''))), 'réimport : document remplacé, pas de doublon');

  // import d'un dossier : arborescence gardée, dossiers techniques ignorés
  const fsx = require('fs'), os = require('os');
  const tmp = fsx.mkdtempSync(path.join(os.tmpdir(), 'kb-vault-'));
  const mk = (rel, txt) => { const f = path.join(tmp, 'projet', rel); fsx.mkdirSync(path.dirname(f), { recursive: true }); fsx.writeFileSync(f, txt); };
  mk('notes/idees.md', '# Idées\n\nUne idée.'); mk('docs/guide.md', '# Guide\n\nLe guide.');
  mk('node_modules/lib/README.md', '# lib'); mk('.git/info.md', '# git'); mk('logo.png', 'x');
  [chooser] = await Promise.all([page.waitForEvent('filechooser'), cv.locator('.vault-dlg button[data-v="folder"]').click()]);
  await chooser.setFiles(path.join(tmp, 'projet'));
  const prev3 = await confirmImport();
  ok(/2 document/.test(prev3) && /3 fichier\(s\) ignoré/.test(prev3), 'import d’un dossier : 2 documents, node_modules / .git / .png ignorés');
  const folders = await page.evaluate(() => Object.keys(STORE).filter((k) => k.startsWith('vault_') && STORE[k]).map((k) => JSON.parse(STORE[k]).folder).filter(Boolean).sort());
  ok(JSON.stringify(folders) === JSON.stringify(['projet/docs', 'projet/notes']), 'arborescence gardée : ' + folders.join(', '));
  await cv.locator('.vf', { hasText: 'notes' }).click();
  ok((await cv.locator('.vault-item').count()) === 1, 'clic sur un dossier : seuls ses documents sont listés');
  await page.screenshot({ path: path.join(OUT, 'coffre-dossiers.png') });

  // limite : plus de 300 documents d'un coup = refusé
  [chooser] = await Promise.all([page.waitForEvent('filechooser'), cv.locator('.vault-dlg button[data-v="files"]').click()]);
  await chooser.setFiles(Array.from({ length: 301 }, (_, n) => ({ name: 'n' + n + '.md', mimeType: 'text/markdown', buffer: Buffer.from('# N' + n) })));
  await cv.locator('.vault-over').waitFor();
  ok((await cv.locator('.vault-over button[data-i="yes"]').count()) === 0 && /trop/.test(await cv.locator('.vault-over').innerText()), 'plus de 300 documents : import refusé avec un message');
  await cv.locator('.vault-over button[data-i="no"]').click();
  ok((await vaultCount()) === 6, 'rien importé après refus');

  // sélection multiple : déplacer puis supprimer
  await cv.locator('.vf', { hasText: 'projet' }).first().click();
  await cv.locator('.v-all').check();
  await cv.locator('.vault-bulk select').selectOption('/');
  await sleep(800);
  ok(await page.evaluate(() => Object.keys(STORE).filter((k) => k.startsWith('vault_') && STORE[k]).every((k) => !JSON.parse(STORE[k]).folder)), 'documents cochés déplacés « Sans dossier »');
  await cv.locator('.vf', { hasText: 'Sans dossier' }).click();
  await cv.locator('.vault-item', { hasText: 'Idées' }).locator('.v-check').check();
  await cv.locator('.vault-item', { hasText: 'Guide' }).locator('.v-check').check();
  await cv.locator('.vault-bulk button[data-v="bulk-del"]').click();
  await sleep(800);
  ok((await vaultCount()) === 4, 'suppression de 2 documents cochés');
  await cv.locator('.vf').first().click();

  // tuile Coffre
  await cv.locator('.vault-dlg button[data-v="tile"]').click();
  await cv.locator('.vault-dlg').waitFor();
  await cv.locator('.vault-item', { hasText: 'Procédure devis' }).locator('.v-check').check();
  await cv.locator('.vault-item', { hasText: 'Onboarding client' }).locator('.v-check').check();
  await cv.locator('.vault-dlg button[data-v="ok"]').click();
  await sleep(500);
  const vcard = cv.locator('.card-vault').last();
  ok((await vcard.locator('a.vtitle').count()) === 2, 'tuile Coffre créée avec 2 documents');
  await vcard.locator('a.vtitle', { hasText: 'Procédure devis' }).click();
  await sleep(300);
  ok((await cv.locator('.vault-reader .vr-body h1').innerText()) === 'Procédure devis', 'clic sur le titre : document en plein écran');
  await page.screenshot({ path: path.join(OUT, 'coffre-plein-ecran.png') });
  await cv.locator('.vault-reader .vr-body input[type="checkbox"]').first().check();
  await sleep(1200);
  ok(await page.evaluate(() => Object.keys(STORE).some((k) => k.startsWith('vault_') && /- \[x\] Envoyer/.test(STORE[k] || ''))), 'case cochée en lecture : enregistrée dans le document');
  await cv.locator('.vault-reader button[data-r="edit"]').click();
  await cv.locator('.vault-reader .vr-text').fill('# Procédure devis\n\nVersion modifiée.');
  await cv.locator('.vault-reader button[data-r="save"]').click();
  await sleep(1200);
  ok(await page.evaluate(() => Object.keys(STORE).some((k) => k.startsWith('vault_') && /Version modifiée/.test(STORE[k] || ''))), 'modification enregistrée dans le coffre');
  await page.keyboard.press('Escape');
  await sleep(300);
  ok(await cv.evaluate(() => document.querySelector('#modal').hidden), 'Échap ferme le plein écran');
  await vcard.scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(OUT, 'coffre-tuile.png') });
  await cv.locator('#search').fill('kibellulemot');
  await sleep(400);
  ok((await cv.locator('#results li[data-vdoc]').count()) === 1, 'la recherche trouve le texte d’un document du coffre');
  await cv.locator('#results li[data-vdoc]').click();
  await sleep(300);
  ok((await cv.locator('.vault-reader h2').innerText()).includes('Onboarding client'), 'clic sur le résultat : document en plein écran');
  await page.keyboard.press('Escape');
  await cv.locator('#search').fill('');
  // 1.3.0 : barre de mise en forme du mode Modifier
  const docVal = () => cv.locator('.vault-reader .vr-text').inputValue();
  const selectText = (txt) => cv.locator('.vault-reader .vr-text').evaluate((ta, txt) => { const i = ta.value.indexOf(txt); ta.focus(); ta.setSelectionRange(i, i + txt.length); }, txt);
  await vcard.locator('a.vtitle', { hasText: 'Procédure devis' }).click();
  await cv.locator('.vault-reader button[data-r="edit"]').click();
  await cv.locator('.vault-reader .vr-text').fill('# Procédure devis\n\nRelire le montant avant envoi.\nUn\nDeux');
  await selectText('montant'); await cv.locator('.vr-tools button[data-fmt="b"]').click();
  ok((await docVal()).includes('**montant**'), 'barre : gras sur la sélection');
  await selectText('Un\nDeux'); await cv.locator('.vr-tools button[data-fmt="ol"]').click();
  ok((await docVal()).includes('1. Un\n2. Deux'), 'barre : liste numérotée sur plusieurs lignes');
  await selectText('1. Un\n2. Deux'); await cv.locator('.vr-tools button[data-fmt="task"]').click();
  ok((await docVal()).includes('- [ ] Un\n- [ ] Deux'), 'barre : liste → cases à cocher');
  await page.screenshot({ path: path.join(OUT, 'coffre-barre-outils.png') });

  // lien vers un autre document : sélection + 📄 → [[Titre|mot]]
  await selectText('envoi'); await cv.locator('.vr-tools button[data-fmt="wiki"]').click();
  await cv.locator('.vault-over .vp-q').waitFor();
  await page.screenshot({ path: path.join(OUT, 'coffre-choix-lien.png') });
  await cv.locator('.vault-over .vp-q').fill('onboard');
  await cv.locator('.vault-over [data-pick]').first().click();
  ok((await docVal()).includes('[[Onboarding client|envoi]]'), 'lien vers un document : [[Onboarding client|envoi]]');
  await cv.locator('.vault-reader .vr-text').evaluate((ta) => { ta.value += '\nVoir aussi [[Page inexistante]].'; });
  await cv.locator('.vault-reader button[data-r="save"]').click();
  await sleep(1000);
  ok((await cv.locator('.vr-body a.wikilink:not(.broken)').count()) === 1 && (await cv.locator('.vr-body a.wikilink.broken').count()) === 1, 'lecture : lien valide et lien vers un document absent (barré)');
  await page.screenshot({ path: path.join(OUT, 'coffre-liens.png') });
  await cv.locator('.vr-body a.wikilink:not(.broken)').click();
  await sleep(400);
  ok((await cv.locator('.vault-reader h2').innerText()).includes('Onboarding client'), 'clic sur le lien : l’autre document s’ouvre');
  ok((await cv.locator('.vault-reader button[data-r="prev"]').innerText()).includes('Procédure devis'), 'bouton retour vers le document précédent');
  ok((await cv.locator('.vr-back').innerText()).includes('Procédure devis'), 'documents qui pointent ici : Procédure devis');
  await page.screenshot({ path: path.join(OUT, 'coffre-retour-liens-entrants.png') });
  // renommage : le lien suit
  await cv.locator('.vault-reader button[data-r="edit"]').click();
  await cv.locator('.vault-reader .vr-title').fill('Accueil client');
  await cv.locator('.vault-reader button[data-r="save"]').click();
  await sleep(1200);
  ok(await page.evaluate(() => Object.keys(STORE).some((k) => k.startsWith('vault_') && /\[\[Accueil client\|envoi\]\]/.test(STORE[k] || ''))), 'renommage : le lien de « Procédure devis » suit le nouveau titre');
  await cv.locator('.vault-reader button[data-r="prev"]').click();
  await sleep(300);
  ok((await cv.locator('.vault-reader h2').innerText()).includes('Procédure devis'), 'retour au document précédent');
  const before2 = await vaultCount();
  await cv.locator('.vr-body a.wikilink.broken').click();
  await sleep(1000);
  ok((await vaultCount()) === before2 + 1 && (await cv.locator('.vault-reader h2').innerText()).includes('Page inexistante'), 'lien vers un document absent : créé et ouvert après confirmation');
  await page.keyboard.press('Escape');
  await sleep(300);

  // bug 1.3.0 : après l'insertion d'un lien, l'affichage sautait à la fin du document
  await cv.locator('#btnVault').click();
  await cv.locator('.vault-dlg button[data-v="new"]').click();
  await cv.locator('.vault-reader .vr-text').waitFor();
  const long = '# Long document\n\n' + Array.from({ length: 150 }, (_, n) => 'Ligne ' + n + (n === 75 ? ' motcible au milieu' : '')).join('\n');
  await cv.locator('.vault-reader .vr-text').fill(long);
  const st0 = await cv.locator('.vault-reader .vr-text').evaluate((ta) => {
    const i = ta.value.indexOf('motcible'); ta.focus(); ta.setSelectionRange(i, i + 8);
    ta.scrollTop = (ta.scrollHeight - ta.clientHeight) / 2; return ta.scrollTop;
  });
  await cv.locator('.vr-tools button[data-fmt="wiki"]').click();
  await cv.locator('.vault-over [data-pick]').first().click();
  await sleep(300);
  const st1 = await cv.locator('.vault-reader .vr-text').evaluate((ta) => ({ top: ta.scrollTop, max: ta.scrollHeight - ta.clientHeight, caretOk: ta.value.slice(0, ta.selectionStart).endsWith(']]') }));
  ok(st0 > 0 && Math.abs(st1.top - st0) < 40 && st1.top < st1.max - 40 && st1.caretOk, 'lien inséré : l’affichage reste au même endroit (' + Math.round(st0) + ' → ' + Math.round(st1.top) + ' px), curseur après le lien');
  await cv.locator('.vault-reader button[data-r="save"]').click();
  await sleep(800);
  const st2 = await cv.locator('.vault-reader .vr-body').evaluate((b) => ({ top: b.scrollTop, max: b.scrollHeight - b.clientHeight }));
  ok(st2.top > st2.max * 0.3 && st2.top < st2.max * 0.7, 'après Enregistrer : la lecture reprend vers le même endroit du document');
  await page.keyboard.press('Escape');
  await sleep(300);

  // tuile Note : barre de mise en forme complète, lien [[…]] cliquable
  const vbx = await cv.locator('#viewport').boundingBox();
  await page.mouse.dblclick(vbx.x + vbx.width - 200, vbx.y + vbx.height - 120);
  await sleep(300);
  const nta = cv.locator('.card textarea').first();
  await nta.fill('Voir [[Procédure devis]]\nalpha\nbeta');
  await nta.evaluate((ta) => { const i = ta.value.indexOf('alpha'); ta.focus(); ta.setSelectionRange(i, ta.value.length); ta.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); ta.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'Shift' })); });
  await sleep(300);
  ok(await cv.evaluate(() => !document.querySelector('#fmtbar').hidden && document.querySelectorAll('#fmtbar button').length === 13), 'tuile Note : barre de format avec 13 boutons');
  await cv.locator('#fmtbar button[data-fmt="ul"]').click();
  ok((await nta.inputValue()).includes('- alpha\n- beta'), 'tuile Note : liste à puces');
  await page.screenshot({ path: path.join(OUT, 'note-barre.png') });
  await cv.locator('#search').click();
  await sleep(400);
  const nwl = cv.locator('.card a.wikilink', { hasText: 'Procédure devis' }).first();
  ok(await nwl.count() === 1, 'tuile Note : [[Procédure devis]] affiché comme un lien');
  await nwl.click();
  await sleep(400);
  ok((await cv.locator('.vault-reader h2').innerText()).includes('Procédure devis'), 'tuile Note : clic sur le lien → document en plein écran');
  await page.keyboard.press('Escape');
  await sleep(300);
  // sauvegarde : le coffre (documents et dossiers) en fait partie
  await cv.evaluate(() => { document.querySelector('#modal').hidden = true; });
  await cv.locator('#btnVault').click();
  await cv.locator('.vault-dlg button[data-v="folder-new"]').click();
  await cv.locator('.vault-over input[name="n"]').fill('Archives/2026');
  await cv.locator('.vault-over button[type="submit"]').click();
  await sleep(500);
  await cv.locator('.vault-dlg button[data-v="close"]').click();
  await cv.locator('#btnExportAll').click();
  await sleep(2500);
  const bk = await page.evaluate(() => window.LAST_DOWNLOAD);
  const bkData = JSON.parse(bk.text);
  const nVault = await vaultCount();
  ok(bkData.vault && Object.keys(bkData.vault).length === nVault && (bkData.vaultFolders || []).includes('Archives/2026'),
    'sauvegarde : ' + Object.keys(bkData.vault || {}).length + ' documents du coffre et le dossier vide « Archives/2026 » inclus');
  global.KB_BACKUP = { text: bk.text, n: nVault, linked: Object.values(bkData.vault).some((d) => /\[\[Accueil client\|envoi\]\]/.test(d.content)) };
  await vcard.hover();
  await vcard.locator('.vrow').first().hover();
  await vcard.locator('.vrow').first().locator('.v-del').click();
  await sleep(400);
  ok((await vcard.locator('a.vtitle').count()) === 1 && (await vaultCount()) === 6, 'retirer de la tuile ne supprime pas du coffre');
  // téléchargement du document joint
  await cv.hover('.card-file'); await cv.click('.card-file [data-act="download"]'); await sleep(800);
  ok(!errs.length, 'aucune erreur JS ' + errs.join(' | '));
  // nouveau canvas : pas de note de bienvenue
  // retour au CRM puis création d'un canvas lié depuis le CRM
  await page.evaluate(() => openMenu('CRM')); await sleep(1500);
  ok((await visibleApp(page)) === 'CRM', 'retour au CRM');
  const r = await crm.evaluate(() => new Promise((res) => {
    const id = 'x1'; window.addEventListener('message', (e) => { if (e.data && e.data.messageId === id) res(e.data); });
    parent.postMessage({ type: 'PLUGIN_MESSAGE', messageId: id, message: { type: 'canvasList' } }, '*');
  }));
  ok(r.result && r.result.ok && r.result.canvases.length === 6 && r.result.canvases.filter((x) => x.template).length === 3, 'canvasList depuis le CRM : ' + (r.result && r.result.canvases.length) + ' dont 3 modèles signalés');
  await crm.evaluate(() => parent.postMessage({ type: 'PLUGIN_MESSAGE', messageId: 'x2', message: { type: 'canvasCreate', title: 'Canvas client test', tagId: 't1', projectId: '' } }, '*'));
  await sleep(2500);
  ok((await visibleApp(page)) === 'Canvas', 'Canvas ouvert après création depuis le CRM');
  ok((await cv.evaluate(() => document.querySelector('#canvasTitle').value)) === 'Canvas client test', 'canvas créé ouvert');
  ok((await cv.evaluate(() => document.querySelectorAll('.card').length)) === 0, 'nouveau canvas sans note de bienvenue');
  ok(!(await page.evaluate(() => LOG.includes('REJECTED source'))), 'aucun message refusé par l\'hôte');
  // rechargement : les tutoriels ne sont pas recréés
  await start(page, 'fr', false);
  await page.evaluate(() => openMenu('Canvas')); await sleep(3500);
  const n2 = await page.evaluate(() => Object.keys(STORE).filter((k) => k.startsWith('canvas_')).length);
  ok(n2 === 7, 'pas de nouveau tutoriel ni de nouveaux modèles au rechargement (' + n2 + ' canvas)');
  // tout supprimé puis relancé : un canvas vide, pas de tutoriel
  // anglais, installation neuve
  await start(page, 'en', true);
  await page.evaluate(() => openMenu('Canvas')); await sleep(4000);
  const cv2 = await appFrame(page, 'Canvas');
  ok((await cv2.evaluate(() => document.querySelector('#canvasTitle').value)) === 'Kibellule CRM tutorial', 'SP en anglais : tutoriel EN ouvert');
  // restauration de la sauvegarde dans une installation vierge : documents, dossiers, liens et tuiles Coffre
  {
    const before = await page.evaluate(() => Object.keys(STORE).filter((k) => k.startsWith('vault_') && STORE[k]).length);
    await cv2.locator('#fileJson').setInputFiles({ name: 'sauvegarde.json', mimeType: 'application/json', buffer: Buffer.from(global.KB_BACKUP.text) });
    await sleep(8000);
    const r = await page.evaluate(() => {
      const docs = Object.keys(STORE).filter((k) => k.startsWith('vault_') && STORE[k]).map((k) => JSON.parse(STORE[k]));
      const meta = JSON.parse(STORE.vaultmeta || '{}');
      const metas = Object.keys(STORE).filter((k) => k.startsWith('canvas_') && STORE[k]).map((k) => JSON.parse(STORE[k]));
      const ids = new Set(docs.map((d) => d.id));
      let tiles = 0, ok = 0;
      metas.forEach((m) => (m.cardOrder || []).forEach((cid) => { const k = JSON.parse(STORE['card_' + m.id + '_' + cid] || 'null'); if (k && k.type === 'vault') { tiles++; if ((k.docs || []).every((x) => ids.has(x))) ok++; } }));
      return { n: docs.length, folders: meta.folders || [], linked: docs.some((d) => /\[\[Accueil client\|envoi\]\]/.test(d.content)), tiles, ok };
    });
    ok(r.n === before + global.KB_BACKUP.n - 2, 'restauration : documents du coffre récupérés (' + r.n + ', dont les 2 exemples déjà présents : FR et EN dédoublonnés)');
    ok(r.folders.includes('Archives/2026'), 'restauration : dossier vide récupéré');
    ok(r.linked, 'restauration : liens [[…]] conservés');
    ok(r.tiles > 0 && r.tiles === r.ok, 'restauration : ' + r.tiles + ' tuile(s) Coffre pointant vers des documents existants');
  }
  await sleep(800);
  await page.screenshot({ path: path.join(OUT, 'tuto-en.png') });
  ok(!errs.length, 'aucune erreur JS ' + errs.join(' | '));
  // 1.4.0 : paiements partiels des factures (CRM)
  {
    const today = new Date().toISOString().slice(0, 10);
    await page.goto('http://127.0.0.1:8765/host.html?lang=fr');
    await page.evaluate((today) => {
      localStorage.clear();
      const op = { id: 'opT', title: 'Site vitrine', service: '', stage: 'won', wonAt: today, contactId: 'ctT', companyId: '', pricing: 'fixed', amount: 2300,
        quotes: [], taskIds: [], created: Date.now(),
        invoices: [{ id: 'inv1', number: 'F-001', date: today, dueDate: today, amount: 1800, status: 'sent' },
                   { id: 'inv2', number: 'F-000', date: today, dueDate: today, amount: 500, status: 'paid' }] };
      const ct = { id: 'ctT', firstName: 'Lucie', lastName: 'Moreau', name: 'Lucie Moreau', status: 'active', companyId: '', socials: [], created: Date.now() };
      localStorage.setItem('mockstore', JSON.stringify({ op_opT: JSON.stringify(op), ct_ctT: JSON.stringify(ct), settings: JSON.stringify({ lastBackupAt: Date.now() }) }));
    }, today);
    await page.goto('http://127.0.0.1:8765/host.html?lang=fr');
    await page.evaluate(([i, p]) => { window.INDEX = i; boot(p); }, [INDEX, PJS]);
    await page.evaluate(() => openMenu('CRM'));
    await sleep(3000);
    const crm3 = await appFrame(page, 'CRM');
    const num = (s) => String(s).replace(/[\s\u202f\u00a0]/g, '');
    const kpi = async () => num(await crm3.locator('.kpi', { hasText: 'Factures à encaisser' }).innerText());
    ok((await kpi()).includes('1800'), 'tableau de bord : 1 800 à encaisser (l’ancienne facture « Payée » est reprise comme réglée)');
    await crm3.locator('[data-nav="pipe"]').click(); await sleep(500);
    await crm3.locator('.opp', { hasText: 'Site vitrine' }).click(); await sleep(800);
    const inv = () => crm3.locator('.doc', { hasText: 'F-001' }).first();
    const docOf = (n) => crm3.locator('.doc').filter({ has: crm3.locator('input[value="' + n + '"]') }).first();
    ok((await docOf('F-000').locator('.inv-state').innerText()).includes('Payée'), 'facture « Payée » d’une version précédente : un règlement du montant total');
    ok((await docOf('F-001').locator('.inv-state').innerText()).includes('Envoyée'), 'facture sans règlement : Envoyée');
    await docOf('F-001').locator('[data-act="pay-add"]').click(); await sleep(400);
    const amt = docOf('F-001').locator('.pay input[data-pay$=":amount"]').first();
    await amt.fill('600'); await amt.press('Tab'); await sleep(600);
    ok((await docOf('F-001').locator('.inv-state').innerText()).includes('Partiellement payée'), 'acompte de 600 : Partiellement payée');
    ok(/Réglé:600.*restedû:1200/.test(num(await docOf('F-001').locator('.pay-foot').innerText())), 'affiché : réglé 600, reste dû 1 200');
    await page.screenshot({ path: path.join(OUT, 'crm-paiement-partiel.png') });
    await crm3.locator('[data-nav="dash"]').click(); await sleep(600);
    ok((await kpi()).includes('1200'), 'tableau de bord : 1 200 à encaisser après l’acompte');
    await crm3.locator('[data-nav="pipe"]').click(); await sleep(400);
    await crm3.locator('.opp', { hasText: 'Site vitrine' }).click(); await sleep(600);
    await docOf('F-001').locator('[data-act="pay-all"]').click(); await sleep(600);
    ok((await docOf('F-001').locator('.inv-state').innerText()).includes('Payée') && (await docOf('F-001').locator('.pay').count()) === 2, '« Tout payé » : règlement du solde ajouté, facture Payée');
    const stored = await page.evaluate(() => JSON.parse(STORE.op_opT).invoices.map((i) => i.status + ':' + (i.payments || []).map((p) => p.amount).join('+')));
    ok(JSON.stringify(stored) === JSON.stringify(['paid:600+1200', 'paid:500']), 'enregistré : ' + stored.join(' | '));
    await docOf('F-001').locator('.pay [data-act="pay-del"]').last().click(); await sleep(600);
    ok((await docOf('F-001').locator('.inv-state').innerText()).includes('Partiellement payée'), 'suppression d’un règlement : de nouveau Partiellement payée');
    await crm3.locator('[data-nav="dash"]').click(); await sleep(600);
    ok((await kpi()).includes('1200'), 'tableau de bord recalculé : 1 200 à encaisser');
  }
  // 1.4.1 : fiabilité de plugin.js (messages dans la langue de SP, kDrive, tags automatiques)
  {
    await start(page, 'fr', true);
    const call = (m) => page.evaluate((m) => window.PLUGIN_HANDLER(m), m);
    let r = await call({ type: 'inconnu' });
    ok(r.error === 'Type de message inconnu', 'message en français quand SP est en français');
    await page.evaluate(() => { window.MOCK_LANG = 'en'; });
    r = await call({ type: 'inconnu' });
    ok(r.error === 'Unknown message type', 'changement de langue de SP : message en anglais, sans recharger');
    await page.evaluate(() => { window.MOCK_LANG = 'fr'; });
    r = await call({ type: 'kdriveDrives' });
    ok(r.code === 'no_token', 'kDrive sans jeton : code no_token');
    await page.evaluate(() => { window.MOCK_SECRET = 'x'.repeat(40); window.fetch = async () => new Response('{"error":{"code":"not_authorized"}}', { status: 401 }); });
    r = await call({ type: 'kdriveDrives' });
    ok(r.code === 'auth' && /refusé ou expiré/.test(r.error), 'kDrive 401 : « jeton refusé ou expiré » (code auth)');
    await page.evaluate(() => { window.fetch = async () => { throw new DOMException('aborted', 'AbortError'); }; });
    r = await call({ type: 'kdriveList', driveId: 1, folderId: 1 });
    ok(r.code === 'timeout', 'kDrive sans réponse : code timeout');
    await page.evaluate(() => { window.fetch = async () => new Response('x', { headers: { 'content-length': String(30 * 1024 * 1024) } }); });
    r = await call({ type: 'kdriveFile', driveId: 1, fileId: 2, kind: 'download' });
    ok(r.code === 'too_large', 'fichier kDrive annoncé à 30 Mo : refusé avant téléchargement');
    await page.evaluate(() => { window.fetch = async () => new Response(new Uint8Array(26 * 1024 * 1024)); });
    r = await call({ type: 'kdriveFile', driveId: 1, fileId: 2, kind: 'download' });
    ok(r.code === 'too_large', 'fichier kDrive de 26 Mo sans taille annoncée : refusé');
    await page.evaluate(() => { window.fetch = async () => new Response('pas du JSON', { status: 200 }); });
    r = await call({ type: 'kdriveDrives' });
    ok(r.ok === false && r.code === 'exception', 'réponse kDrive illisible : message propre, pas d’erreur brute');
    r = await call({ type: 'downloadBinary', filename: 'a.pdf', dataUrl: 'data:application/pdf;base64,@@@' });
    ok(r.ok === false && /illisible/.test(r.error), 'téléchargement d’un fichier abîmé : message propre');
    // tags automatiques
    await page.evaluate(async () => {
      await window.mockIframeApi.persistDataSynced(JSON.stringify({ p1: ['t1'] }), 'projectTags');
      window.MOCK_TAGS = [{ id: 't1' }, { id: 'tUser' }];
      window.UPDATES = [];
      window.MOCK_TASKS = [{ id: 'k1', projectId: 'p1', tagIds: ['tUser'] }, { id: 'k2', projectId: 'p2', tagIds: [] }];
      window.HOOKS.taskCreated[0]({ task: { id: 'k1', projectId: 'p1', tagIds: [] } });
      window.HOOKS.taskCreated[0]({ task: { id: 'k2', projectId: 'p1', tagIds: [] } });
    });
    await sleep(900);
    let up = await page.evaluate(() => window.UPDATES);
    ok(up.length === 1 && up[0].id === 'k1' && JSON.stringify(up[0].tagIds) === '["tUser","t1"]', 'tags automatiques : le tag ajouté entre-temps est gardé (' + JSON.stringify(up) + ')');
    ok(!up.some((u) => u.id === 'k2'), 'tâche passée dans un autre projet : aucun tag ajouté');
    await page.evaluate(() => {
      window.UPDATES = []; window.MOCK_TASKS = [];
      window.HOOKS.taskCreated[0]({ task: { id: 'k3', projectId: 'p1', tagIds: [] } });
      setTimeout(() => { window.MOCK_TASKS = [{ id: 'k3', projectId: 'p1', tagIds: [] }]; }, 700);
    });
    await sleep(2000);
    up = await page.evaluate(() => window.UPDATES);
    ok(up.length === 1 && up[0].id === 'k3', 'tâche pas encore visible : ajoutée à la seconde tentative');
  }
  // 1.5.0 : dessin sur le canvas, sélection, tonalité du fond, dernier dossier kDrive
  {
    await start(page, 'fr', true);
    await page.evaluate(() => openMenu('Canvas')); await sleep(4000);
    const cvd = await appFrame(page, 'Canvas');
    await cvd.locator('#btnNewCanvas').click();
    await cvd.locator('#modal input[name="title"]').fill('Test dessin');
    await cvd.locator('#modal button[type="submit"]').click(); await sleep(800);
    const vp = await cvd.locator('#viewport').boundingBox();
    const view = await page.evaluate(() => { const k = Object.keys(STORE).find((x) => x.startsWith('canvas_') && STORE[x] && JSON.parse(STORE[x]).title === 'Test dessin'); return JSON.parse(STORE[k]).view; });
    const W = (x, y) => [vp.x + view.x + x * view.z, vp.y + view.y + y * view.z]; // monde → écran
    const meta = () => page.evaluate(() => { const k = Object.keys(STORE).find((x) => x.startsWith('canvas_') && STORE[x] && JSON.parse(STORE[x]).title === 'Test dessin'); return Object.assign({ id: k.slice(7) }, JSON.parse(STORE[k])); });
    const cid = (await meta()).id;
    const drawing = async () => { await sleep(1200); return page.evaluate((id) => (STORE['draw_' + id] ? JSON.parse(STORE['draw_' + id]) : []), cid); };
    const cards = async () => page.evaluate((id) => Object.keys(STORE).filter((x) => x.startsWith('card_' + id + '_') && STORE[x]).map((x) => JSON.parse(STORE[x])), cid);
    const drag = async (pts) => { await page.mouse.move(...W(...pts[0])); await page.mouse.down(); for (const q of pts.slice(1)) await page.mouse.move(...W(...q)); await page.mouse.up(); await sleep(150); };
    // deux notes
    await page.mouse.dblclick(...W(244, 124)); await sleep(300); await page.keyboard.type('Étape 1'); await page.keyboard.press('Escape'); await sleep(200);
    await page.mouse.dblclick(...W(744, 124)); await sleep(300); await page.keyboard.type('Étape 2'); await page.keyboard.press('Escape'); await sleep(1200);
    let cs = await cards();
    ok(cs.length === 2, 'deux notes posées sur le canvas');
    const n1 = cs.find((k) => k.content === 'Étape 1'), n2 = cs.find((k) => k.content === 'Étape 2');
    // barre de dessin
    await cvd.locator('#btnDraw').click(); await sleep(200);
    ok(await cvd.locator('#drawBar').isVisible() && (await cvd.locator('#drawBar .db-tools .on').getAttribute('data-dt')) === 'arrow', 'bouton Dessin : barre d’outils, flèche sélectionnée');
    // flèche d'une note à l'autre (commence sur la tuile : rien ne s'y passe)
    await drag([[n1.x + n1.w - 20, n1.y + 30], [n1.x + n1.w + 100, n1.y + 30], [n2.x + 10, n2.y + 30]]);
    let dr = await drawing();
    cs = await cards();
    ok(dr.length === 1 && dr[0].t === 'arrow' && cs.length === 2 && cs.find((k) => k.id === n1.id).x === n1.x, 'flèche tracée entre les deux notes, par-dessus la première sans la déplacer');
    // cadre autour de la note 2
    await cvd.locator('[data-dt="rect"]').click();
    await drag([[n2.x - 30, n2.y - 30], [n2.x + 100, n2.y + 50], [n2.x + n2.w + 30, n2.y + n2.h + 30]]);
    dr = await drawing();
    const frame = dr.find((x) => x.t === 'rect');
    const arrow0 = dr.find((x) => x.t === 'arrow');
    ok(frame && frame.w === n2.w + 60 && frame.h === n2.h + 60, 'cadre tracé autour de la note 2');
    // crayon et texte
    await page.keyboard.press('p');
    await drag(Array.from({ length: 50 }, (_, i) => [200 + i * 6, 420 + Math.round(Math.sin(i / 4) * 30)]));
    await page.keyboard.press('t'); await page.mouse.click(...W(220, 500)); await sleep(200);
    await page.keyboard.type('Relancer --> jeudi'); await page.keyboard.press('Control+Enter');
    dr = await drawing();
    const pen = dr.find((x) => x.t === 'pen');
    ok(pen && pen.pts.length < 50 && dr.some((x) => x.t === 'text' && x.text === 'Relancer --> jeudi'), 'crayon (tracé simplifié : ' + (pen && pen.pts.length) + ' points) et texte');
    // annuler / refaire
    await page.keyboard.press('Control+z'); dr = await drawing();
    ok(!dr.some((x) => x.t === 'text'), 'Ctrl+Z : le texte disparaît');
    await page.keyboard.press('Control+Shift+z'); dr = await drawing();
    ok(dr.some((x) => x.t === 'text'), 'Ctrl+Maj+Z : le texte revient');
    // sélection au rectangle : note 2 + cadre, puis déplacement d'un bloc
    await page.keyboard.press('v');
    await drag([[n2.x - 50, n2.y - 50], [n2.x + 100, n2.y + 100], [n2.x + n2.w + 50, n2.y + n2.h + 50]]);
    ok((await cvd.locator('.card.dsel').count()) === 1 && (await cvd.locator('#drawTop .dl-box').count()) === 1, 'sélection au rectangle : la note 2 et le cadre (pas la flèche qui dépasse)');
    await drag([[n2.x + 40, n2.y + 20], [n2.x + 100, n2.y + 50], [n2.x + 140, n2.y + 80]]);
    await sleep(1200);
    cs = await cards(); dr = await drawing();
    const n2b = cs.find((k) => k.id === n2.id), frameB = dr.find((x) => x.t === 'rect'), arrowB = dr.find((x) => x.t === 'arrow');
    ok(n2b.x === n2.x + 100 && n2b.y === n2.y + 60 && frameB.x === frame.x + 100 && frameB.y === frame.y + 60, 'la note et son cadre déplacés ensemble (+100, +60)');
    ok(arrowB.x1 === arrow0.x1 && arrowB.x2 === arrow0.x2 && cs.find((k) => k.id === n1.id).x === n1.x, 'la note 1 et la flèche, non sélectionnées, n’ont pas bougé');
    // outil normal : un clic sur le bord du cadre le déplace seul, comme une tuile
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await sleep(100);
    ok((await cvd.locator('#drawBar .db-tools .on').getAttribute('data-dt')) === 'pointer', 'Échap : retour à l’outil normal');
    await drag([[frameB.x, frameB.y + 40], [frameB.x - 20, frameB.y + 40], [frameB.x - 40, frameB.y + 40]]);
    await sleep(1200);
    cs = await cards(); dr = await drawing();
    ok(dr.find((x) => x.t === 'rect').x === frameB.x - 40 && cs.find((k) => k.id === n2.id).x === n2b.x, 'outil normal : le cadre pris par son bord se déplace seul');
    // fond vide : la vue se déplace toujours
    const before = (await meta()).view;
    await drag([[600, 700], [650, 720], [700, 740]]); await sleep(1200);
    ok((await meta()).view.x !== before.x, 'outil normal : un glisser sur le fond déplace toujours la vue');
    await drag([[700, 740], [650, 720], [600, 700]]); await sleep(900);
    // gomme, puis suppression au clavier
    await cvd.locator('#btnDraw').click(); await sleep(100); await cvd.locator('#btnDraw').click(); await sleep(100);
    await page.keyboard.press('e');
    await drag([[200 + 20 * 6, 380], [200 + 20 * 6, 420 + Math.round(Math.sin(20 / 4) * 30)], [200 + 20 * 6, 470]]);
    dr = await drawing();
    ok(!dr.some((x) => x.t === 'pen'), 'gomme : le tracé à main levée est effacé');
    await page.keyboard.press('v');
    const ar = dr.find((x) => x.t === 'arrow');
    await page.mouse.click(...W((ar.x1 + ar.x2) / 2 + 30, ar.y1)); await sleep(100);
    await page.keyboard.press('Delete'); dr = await drawing();
    ok(!dr.some((x) => x.t === 'arrow') && (await cards()).length === 2, 'Suppr : la flèche sélectionnée est effacée, les notes restent');
    await page.keyboard.press('Control+z'); dr = await drawing();
    ok(dr.some((x) => x.t === 'arrow'), 'Ctrl+Z : la flèche revient');
    // plans : la flèche est au-dessus des tuiles par défaut, le cadre dessous ; Premier plan / Arrière-plan
    ok((await cvd.locator('#drawFront line').count()) === 1 && (await cvd.locator('#drawLayer rect').count()) === 1, 'par défaut : flèche au-dessus des tuiles, cadre dessous');
    const arr = (await drawing()).find((x) => x.t === 'arrow');
    await page.mouse.click(...W(n1.x + n1.w - 10, arr.y1)); await sleep(100); // sur la tuile 1, là où passe la flèche
    ok((await cvd.locator('#drawTop [data-dh]').count()) === 2 && (await cvd.locator('.card.dsel').count()) === 0, 'clic sur la flèche posée sur une tuile : la flèche est prise, pas la tuile');
    await page.keyboard.press('['); dr = await drawing();
    ok(dr.find((x) => x.t === 'arrow').z === 'back' && (await cvd.locator('#drawLayer line').count()) === 1, 'touche [ : la flèche passe sous les tuiles');
    await cvd.locator('#drawBar [data-dorder="front"]').click(); dr = await drawing();
    ok(dr.find((x) => x.t === 'arrow').z === 'front' && dr[dr.length - 1].t === 'arrow' && (await cvd.locator('#drawFront line').count()) === 1, 'bouton Premier plan : la flèche repasse au-dessus');
    await page.keyboard.press('v'); await page.mouse.click(...W(n1.x + 40, n1.y + 60)); await sleep(100);
    await page.keyboard.press('['); await sleep(1300);
    ok((await meta()).cardOrder[0] === n1.id && (await cvd.evaluate(() => document.querySelector('#world .card').dataset.id)) === n1.id, 'tuile sélectionnée puis [ : elle passe derrière les autres tuiles');
    await page.keyboard.press('Escape');
    await page.screenshot({ path: path.join(OUT, 'dessin-canvas.png') });
    // tonalité du fond
    await cvd.locator('#drawBar [data-dclose]').click();
    ok((await cvd.locator('#drawFront text').getAttribute('fill')) === '#e9ecef', 'SP en thème sombre, tonalité auto : encre claire');
    await canvasMenu(cvd, 'tone:light'); await sleep(1300);
    ok((await meta()).tone === 'light' && (await cvd.evaluate(() => getComputedStyle(document.querySelector('#viewport')).backgroundColor)) === 'rgb(243, 244, 246)', 'fond « Points » forcé en clair alors que SP est en thème sombre');
    ok((await cvd.locator('#drawFront text').getAttribute('fill')) === '#1e1e1e', 'fond clair : l’encre des dessins devient noire');
    await page.screenshot({ path: path.join(OUT, 'dessin-fond-clair.png') });
    await canvasMenu(cvd, 'tone:dark'); await sleep(1300);
    ok((await meta()).tone === 'dark' && (await cvd.locator('#drawFront text').getAttribute('fill')) === '#e9ecef', 'tonalité sombre forcée : enregistrée, encre claire');
    await canvasMenu(cvd, 'bg:nature'); await page.keyboard.press('Escape'); await sleep(300);
    const natBg = await cvd.evaluate(() => getComputedStyle(document.querySelector('#viewport')).backgroundColor);
    ok(natBg === 'rgb(22, 32, 26)', 'fond Nature en version sombre grâce à la tonalité (' + natBg + ')');
    // recharge : dessin et tonalité retrouvés
    await start(page, 'fr', false);
    await page.evaluate(() => openMenu('Canvas')); await sleep(4000);
    const cvr = await appFrame(page, 'Canvas');
    await cvr.locator('#canvasList li', { hasText: 'Test dessin' }).first().click().catch(() => {}); await sleep(800);
    ok((await cvr.locator('#drawLayer > *, #drawFront > *').count()) === 3 && (await cvr.evaluate(() => document.querySelector('#viewport').dataset.tone)) === 'dark', 'après rechargement : 3 dessins et fond sombre retrouvés');
    // export JPG et Markdown
    await canvasMenu(cvr, 'jpg');
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), cvr.locator('#modal button[type="submit"]').click()]);
    const jpgPath = path.join(OUT, 'export-dessin.jpg'); await dl.saveAs(jpgPath);
    const jpg = fs.readFileSync(jpgPath);
    ok(jpg[0] === 0xff && jpg[1] === 0xd8 && jpg.length > 10000, 'export JPG avec les dessins (' + Math.round(jpg.length / 1024) + ' Ko)');
    await sleep(800);
    await canvasMenu(cvr, 'md');
    await cvr.locator('#modal button[type="submit"]').click(); await sleep(1500);
    const md = await page.evaluate(() => window.LAST_DOWNLOAD.text);
    const setLine = md.split('\n').find((l) => l.startsWith('<!-- canvas-settings ')) || '';
    ok(setLine.includes('"drawing"') && setLine.includes('"tone":"dark"') && !setLine.slice(21, -4).includes('-->'), 'export Markdown : dessins et tonalité inclus, « --> » échappé');
    await cvr.locator('#fileMd').setInputFiles({ name: 'test-dessin.md', mimeType: 'text/markdown', buffer: Buffer.from(md) }); await sleep(2500);
    const imp = await page.evaluate(() => { const k = Object.keys(STORE).filter((x) => x.startsWith('canvas_') && STORE[x]).map((x) => JSON.parse(STORE[x])).filter((c) => c.title === 'Test dessin'); return k.map((c) => ({ id: c.id, tone: c.tone, n: STORE['draw_' + c.id] ? JSON.parse(STORE['draw_' + c.id]).length : 0 })); });
    ok(imp.length === 2 && imp.every((c) => c.n === 3 && c.tone === 'dark'), 'réimport Markdown : dessins et tonalité identiques (' + JSON.stringify(imp.map((c) => c.n)) + ')');
    // dernier dossier kDrive
    await page.evaluate(() => {
      window.MOCK_SECRET = 'x'.repeat(40);
      const J = (o) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } });
      window.KD_CALLS = [];
      window.fetch = async (url) => {
        url = String(url); window.KD_CALLS.push(url);
        if (url.includes('/drive/init')) return J({ data: { drives: [{ id: 7, name: 'Mon kDrive' }] } });
        const m = /files\/(\d+)\/files/.exec(url);
        const f = m ? +m[1] : 0;
        if (f === 1) return J({ data: [{ id: 10, name: 'Clients', type: 'dir' }] });
        if (f === 10) return J({ data: [{ id: 20, name: 'Photos 2026', type: 'dir' }] });
        if (f === 20) return J({ data: [{ id: 30, name: 'atelier.jpg', type: 'file', extension_type: 'image', size: 1000 }] });
        return J({ data: [] });
      };
    });
    const kdBtn = { click: () => addTile(cvr, 'kdrive') };
    await kdBtn.click(); await sleep(800);
    await cvr.locator('.kd-item', { hasText: 'Clients' }).click(); await sleep(500);
    await cvr.locator('.kd-item', { hasText: 'Photos 2026' }).click(); await sleep(500);
    await cvr.locator('#modal [data-cancel]').click(); await sleep(300);
    await kdBtn.click(); await sleep(900);
    const crumbs = await cvr.locator('.kd-crumbs').innerText();
    ok(/Clients/.test(crumbs) && /Photos 2026/.test(crumbs) && (await cvr.locator('.kd-item', { hasText: 'atelier.jpg' }).count()) === 1, 'kDrive : rouvert directement dans le dernier dossier (' + crumbs.replace(/\s+/g, ' ') + ')');
    await cvr.locator('#modal [data-cancel]').click(); await sleep(300);
    await page.evaluate(() => { const f0 = window.fetch; window.fetch = async (url) => (/files\/20\/files/.test(String(url)) ? new Response('{"result":"error"}', { status: 404 }) : f0(url)); });
    await kdBtn.click(); await sleep(1200);
    ok((await cvr.locator('.kd-item', { hasText: 'Clients' }).count()) === 1, 'kDrive : dernier dossier supprimé → retour à la racine, sans erreur');
    await cvr.locator('#modal [data-cancel]').click();
  }
  // 1.6.0 : nouvelle barre de Canvas
  {
    await start(page, 'fr', true);
    await page.evaluate(() => openMenu('Canvas')); await sleep(4000);
    const cb = await appFrame(page, 'Canvas');
    await page.screenshot({ path: path.join(OUT, 'barre-sombre.png') });
    await cb.locator('#btnNewCanvas').click();
    await cb.locator('#modal input[name="title"]').fill('Test barre');
    await cb.locator('#modal button[type="submit"]').click(); await sleep(800);
    const vis = (sel) => cb.locator(sel).isVisible();
    ok(await vis('#btnAdd') && await vis('#btnDraw') && await vis('#btnVault') && await vis('#btnCanvas') && await vis('#zoomBox'), 'barre : Ajouter, Dessiner, Coffre, Canvas et zoom visibles');
    ok(/Ajouter/.test(await cb.locator('#btnAdd').innerText()) && /Dessiner/.test(await cb.locator('#btnDraw').innerText()) && /Canvas/.test(await cb.locator('#btnCanvas').innerText()), 'barre : les noms sont affichés');
    ok(!(await vis('#btnBg')) && !(await vis('#btnExport')) && !(await vis('[data-add="note"]')), 'anciens boutons retirés de la barre');
    // bulle d'aide
    await cb.locator('#btnAdd').hover(); await sleep(700);
    ok(/Ajouter une tuile/.test(await cb.locator('#tbTip').innerText()) && (await cb.locator('#tbTip kbd').innerText()) === 'N', 'bulle d’aide : nom et raccourci (N)');
    // menu Ajouter au clavier
    await cb.locator('#viewport').click({ position: { x: 900, y: 700 } }); await sleep(200);
    const nBefore = await cb.evaluate(() => document.querySelectorAll('#world .card').length);
    await page.keyboard.press('n'); await sleep(350);
    ok(await cb.locator('#addMenu.open').count() === 1 && await cb.locator('#addMenu [data-add]').count() === 6, 'touche N : menu Ajouter ouvert, 6 types de tuile');
    await page.screenshot({ path: path.join(OUT, 'menu-ajouter.png') });
    await cb.locator('#addMenu [data-add="list"]').click(); await sleep(400);
    ok((await cb.evaluate(() => document.querySelectorAll('#world .card').length)) === nBefore + 1 && !(await cb.locator('#addMenu.open').count()), 'Ajouter › Liste : une liste est ajoutée et le menu se ferme');
    await page.keyboard.press('Escape'); await sleep(100);
    await cb.locator('#btnAdd').click(); await sleep(250); await page.keyboard.press('Escape'); await sleep(300);
    ok(!(await cb.locator('#addMenu.open').count()), 'Échap ferme le menu Ajouter');
    // menu Canvas
    await cb.locator('#btnCanvas').click(); await sleep(350);
    const rows = await cb.locator('#cvMenu [data-cm]').evaluateAll((els) => els.map((e) => e.dataset.cm.split(':')[0]));
    ok(['bg', 'tone', 'link', 'snap', 'jpg', 'md', 'dup', 'del'].every((x) => rows.includes(x)), 'menu Canvas : fond, tonalité, lien, magnétisme, exports, dupliquer, supprimer');
    await page.screenshot({ path: path.join(OUT, 'menu-canvas.png') });
    await cb.locator('#cvMenu [data-cm="snap"]').click(); await sleep(900);
    const snap = await page.evaluate(() => { const k = Object.keys(STORE).find((x) => x.endsWith('index') || x === 'index'); return k ? JSON.parse(STORE[k]).settings.snap : null; });
    ok(snap === true && await cb.locator('#cvMenu.open .cm-switch.on').count() === 1, 'menu Canvas › Magnétisme : activé, enregistré, le menu reste ouvert');
    await cb.locator('#cvMenu [data-cm="snap"]').click(); await sleep(300);
    const nCanv = await cb.locator('#canvasList li').count();
    await cb.locator('#cvMenu [data-cm="dup"]').click(); await sleep(1500);
    ok((await cb.locator('#canvasList li').count()) === nCanv + 1 && /\(copie\)/.test(await cb.evaluate(() => document.querySelector('#canvasTitle').value)), 'menu Canvas › Dupliquer : copie créée et ouverte');
    // dessin : Maj+D, réglages contextuels, Échap
    await cb.locator('#viewport').click({ position: { x: 900, y: 700 } }); await sleep(200);
    await page.keyboard.press('Shift+D'); await sleep(300);
    ok(await vis('#drawBar') && await cb.locator('#drawBar .db-style.open').count() === 1, 'Maj+D : palette de dessin ouverte, réglages visibles (outil flèche)');
    await page.keyboard.press('v'); await sleep(250);
    ok(await cb.locator('#drawBar .db-style.open').count() === 0, 'outil Sélection sans sélection : réglages masqués');
    await page.keyboard.press('r'); await sleep(250);
    ok(await cb.locator('#drawBar .db-style.open').count() === 1 && await cb.locator('#drawBar .db-pos').isHidden(), 'outil Cadre : réglages visibles, « Position » masquée sans sélection');
    await page.screenshot({ path: path.join(OUT, 'palette-dessin.png') });
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await sleep(350);
    ok(!(await vis('#drawBar')), 'Échap (outil normal, puis fermeture) : palette fermée');
    // K et F
    await page.keyboard.press('k'); await sleep(500);
    ok(await cb.locator('.vault-over, #modal:not([hidden])').count() >= 1, 'touche K : le coffre s’ouvre');
    await page.keyboard.press('Escape'); await sleep(300);
    await cb.evaluate(() => { document.querySelector('#btnZoomIn').click(); document.querySelector('#btnZoomIn').click(); }); await sleep(200);
    const z1 = await cb.locator('#zoomLbl').innerText();
    await cb.locator('#viewport').click({ position: { x: 900, y: 700 } }); await page.keyboard.press('f'); await sleep(300);
    ok((await cb.locator('#zoomLbl').innerText()) !== z1, 'touche F : tout afficher (' + z1 + ' → ' + (await cb.locator('#zoomLbl').innerText()) + ')');
    // 1.6.1 : coffre → tuile avec les documents cochés ; listes déroulantes et bouton principal lisibles
    await page.keyboard.press('k'); await sleep(500);
    const items = cb.locator('.vault-item');
    const nDocs = await items.count();
    await items.nth(0).locator('.v-check').check();
    if (nDocs > 1) await items.nth(1).locator('.v-check').check();
    const want = Math.min(2, nDocs);
    const tileLbl = await cb.locator('[data-v="tile"]').innerText();
    ok(want === 0 || new RegExp(want > 1 ? 'ces ' + want + ' documents' : 'ce document').test(tileLbl), 'coffre : le bouton annonce les documents cochés (« ' + tileLbl + ' »)');
    await cb.locator('[data-v="tile"]').hover(); await sleep(250);
    const hov = await cb.locator('[data-v="tile"]').evaluate((el) => { const st = getComputedStyle(el), root = getComputedStyle(document.documentElement); return { bg: st.backgroundColor, color: st.color }; });
    ok(hov.bg === 'rgb(123, 147, 255)', 'bouton principal survolé : il garde sa couleur d’accent (' + hov.bg + ', texte ' + hov.color + ')');
    const nCardsV = await cb.evaluate(() => document.querySelectorAll('#world .card').length);
    await cb.locator('[data-v="tile"]').click(); await sleep(600);
    const vcard = await cb.evaluate(() => { const els = [...document.querySelectorAll('#world .card')]; const last = els[els.length - 1]; return { n: els.length, rows: last ? last.querySelectorAll('.vrow').length : 0 }; });
    ok(want === 0 || (vcard.n === nCardsV + 1 && vcard.rows === want), 'coffre › « Ajouter une tuile » : tuile créée avec les ' + want + ' documents cochés (' + vcard.rows + ')');
    await canvasMenu(cb, 'link'); await sleep(500);
    const selStyle = await cb.locator('#modal select').first().evaluate((el) => { const st = getComputedStyle(el); return { bg: st.backgroundColor, color: st.color, scheme: getComputedStyle(document.documentElement).colorScheme }; });
    ok(selStyle.scheme === 'dark' && selStyle.color === 'rgb(231, 233, 236)' && selStyle.bg === 'rgb(31, 34, 39)', 'thème sombre : liste déroulante « Lier ce canvas » claire sur fond sombre (' + JSON.stringify(selStyle) + ')');
    await page.screenshot({ path: path.join(OUT, 'lier-sombre.png') });
    await page.keyboard.press('Escape'); await sleep(300);
    // thème clair, fenêtre étroite
    await page.goto('about:blank');
    const pl = await b.newPage({ viewport: { width: 780, height: 800 } });
    await pl.goto('http://127.0.0.1:8765/host.html?lang=fr&theme=light');
    await pl.evaluate(([i, p]) => { window.INDEX = i; boot(p); }, [INDEX, PJS]);
    await pl.evaluate(() => openMenu('Canvas')); await sleep(4000);
    const cl = await appFrame(pl, 'Canvas');
    await sleep(600);
    const tight = await cl.evaluate(() => document.querySelector('#toolbar').className);
    ok(/tight/.test(tight) && await cl.locator('#btnAdd .bl').isVisible() && !(await cl.locator('#btnDraw .bl').isVisible()), 'fenêtre étroite : « Ajouter » garde son nom, les autres passent en icônes (' + tight + ')');
    ok((await cl.evaluate(() => document.querySelector('#toolbar').scrollWidth <= document.querySelector('#toolbar').clientWidth + 1)), 'fenêtre étroite : la barre tient sur une ligne');
    await pl.screenshot({ path: path.join(OUT, 'barre-claire-etroite.png') });
    await pl.close();
    // anglais
    await start(page, 'en', true);
    await page.evaluate(() => openMenu('Canvas')); await sleep(4000);
    const ce = await appFrame(page, 'Canvas');
    ok(/Add/.test(await ce.locator('#btnAdd').innerText()) && /Draw/.test(await ce.locator('#btnDraw').innerText()) && /Vault/.test(await ce.locator('#btnVault').innerText()), 'SP en anglais : Add, Draw, Vault');
    await ce.locator('#btnCanvas').click(); await sleep(300);
    ok(/Export as image/.test(await ce.locator('#cvMenu').innerText()) && /Delete canvas/.test(await ce.locator('#cvMenu').innerText()), 'SP en anglais : menu Canvas traduit');
  }
  // 1.7.0 : modèles de canvas
  {
    await start(page, 'fr', true);
    await page.evaluate(() => openMenu('Canvas')); await sleep(4500);
    const ct = await appFrame(page, 'Canvas');
    const metas = () => page.evaluate(() => Object.keys(STORE).filter((k) => k.startsWith('canvas_') && STORE[k]).map((k) => JSON.parse(STORE[k])));
    const cardsOf = (id) => page.evaluate((id) => Object.keys(STORE).filter((k) => k.startsWith('card_' + id + '_') && STORE[k]).length, id);
    const drawOf = (id) => page.evaluate((id) => (STORE['draw_' + id] ? JSON.parse(STORE['draw_' + id]).length : 0), id);
    let ms = await metas();
    const tpls = ms.filter((m) => m.template).map((m) => m.title).sort();
    ok(JSON.stringify(tpls) === JSON.stringify(['Charte graphique', 'Présentation de projet', 'Séance de coaching']), 'modèles fournis (FR) : ' + tpls.join(', '));
    ok((await ct.evaluate(() => document.querySelector('#canvasTitle').value)) === 'Tutoriel Kibellule CRM', 'au premier lancement, le tutoriel s’ouvre (pas un modèle)');
    const sec = ct.locator('#canvasList li[data-tplsec]');
    ok(await sec.count() === 1 && /Modèles\s*3/i.test(await sec.innerText()) && await ct.locator('#canvasList li[data-group="tpl"]').count() === 0, 'liste : section « Modèles » (3), repliée');
    await sec.click(); await sleep(300);
    ok(await ct.locator('#canvasList li[data-group="tpl"]').count() === 3, 'clic sur « Modèles » : les 3 modèles apparaissent');
    await page.screenshot({ path: path.join(OUT, 'modeles-liste.png') });
    // + Nouveau depuis un modèle
    const tplId = ms.find((m) => m.title === 'Présentation de projet').id;
    await ct.locator('#btnNewCanvas').click(); await sleep(300);
    const opts = await ct.locator('#modal select[name="from"] option').allInnerTexts();
    ok(opts.length === 4 && opts[0] === 'Canvas vierge', '« + Nouveau » : « Partir de » propose Canvas vierge et les 3 modèles');
    await ct.locator('#modal select[name="from"]').selectOption(tplId);
    await ct.locator('#modal button[type="submit"]').click(); await sleep(1500);
    ms = await metas();
    const made = ms.find((m) => m.title === 'Présentation de projet' && !m.template);
    ok(made && (await cardsOf(made.id)) === 6 && (await drawOf(made.id)) === 3, 'canvas créé depuis le modèle : 6 tuiles, 3 dessins, pas un modèle');
    ok((await ct.evaluate(() => document.querySelector('#canvasTitle').value)) === 'Présentation de projet' && (await cardsOf(tplId)) === 6, 'il est ouvert ; le modèle reste intact');
    // une modification du canvas ne touche pas le modèle
    await ct.locator('#canvasTitle').fill('Projet Atelier Lumen'); await sleep(1200);
    ms = await metas();
    ok(ms.find((m) => m.id === tplId).title === 'Présentation de projet', 'renommer le canvas ne renomme pas le modèle');
    // Enregistrer comme modèle
    await canvasMenu(ct, 'savetpl'); await sleep(300);
    await ct.locator('#modal input[name="title"]').fill('Mon modèle projet');
    await ct.locator('#modal button[type="submit"]').click(); await sleep(1500);
    ms = await metas();
    const mine = ms.find((m) => m.title === 'Mon modèle projet');
    ok(mine && mine.template && !ms.find((m) => m.id === made.id).template && (await cardsOf(mine.id)) === 6, 'menu Canvas › Enregistrer comme modèle : copie rangée dans « Modèles », le canvas reste ordinaire');
    ok(await ct.locator('#canvasList li[data-group="tpl"]').count() === 4, 'la section « Modèles » en compte 4');
    // un modèle : menu adapté, exporter puis réimporter
    await ct.locator('#canvasList li[data-group="tpl"]', { hasText: 'Mon modèle projet' }).click(); await sleep(600);
    await ct.locator('#btnCanvas').click(); await sleep(300);
    const cm = await ct.locator('#cvMenu').innerText();
    ok(/Nouveau canvas depuis ce modèle/.test(cm) && /Ne plus en faire un modèle/.test(cm) && !/Lier à un client/.test(cm), 'menu Canvas d’un modèle : nouveau canvas, ne plus en faire un modèle, pas de lien client');
    await page.screenshot({ path: path.join(OUT, 'modeles-menu.png') });
    await ct.locator('#cvMenu [data-cm="md"]').click(); await sleep(300);
    await ct.locator('#modal button[type="submit"]').click(); await sleep(1500);
    const mdT = await page.evaluate(() => window.LAST_DOWNLOAD.text);
    ok(/"template":true/.test(mdT), 'export du modèle (.md) : marqué comme modèle');
    await ct.locator('#fileMd').setInputFiles({ name: 'modele.md', mimeType: 'text/markdown', buffer: Buffer.from(mdT) }); await sleep(2500);
    ms = await metas();
    ok(ms.filter((m) => m.title === 'Mon modèle projet' && m.template).length === 2, 'import du fichier : il arrive dans « Modèles »');
    // ne plus en faire un modèle
    await canvasMenu(ct, 'untpl'); await sleep(1200);
    ms = await metas();
    ok(ms.filter((m) => m.title === 'Mon modèle projet' && m.template).length === 1, '« Ne plus en faire un modèle » : il redevient un canvas ordinaire');
    // depuis la fiche client du CRM
    await page.evaluate(() => {
      STORE['ct_c1'] = JSON.stringify({ id: 'c1', firstName: 'Ida', lastName: 'ZOLH', tagId: 't1', companyId: '', socials: [], created: Date.now() });
      localStorage.setItem('crm-clients-route', JSON.stringify({ view: 'ct', id: 'c1' }));
    });
    await page.evaluate(() => openMenu('CRM')); await sleep(3000);
    const crm7 = await appFrame(page, 'CRM');
    await crm7.locator('[data-act="canvas-new"]').click(); await sleep(800);
    const copts = await crm7.locator('#modal select[name="tpl"] option').allInnerTexts();
    ok(copts.length === 5 && copts[0] === 'Canvas vierge' && copts.some((x) => /Mon modèle projet/.test(x)), 'fiche client › + Canvas : « Partir de » propose Canvas vierge et les 4 modèles');
    await page.screenshot({ path: path.join(OUT, 'modeles-crm.png') });
    const coach = (await metas()).find((m) => m.title === 'Séance de coaching' && m.template);
    await crm7.locator('#modal select[name="tpl"]').selectOption(coach.id);
    await crm7.locator('#modal button[type="submit"]').click(); await sleep(3500);
    ms = await metas();
    const fromCrm = ms.find((m) => m.title === 'Ida ZOLH');
    ok(fromCrm && fromCrm.link.tagId === 't1' && !fromCrm.template && (await cardsOf(fromCrm.id)) === 6 && (await drawOf(fromCrm.id)) === 3, 'canvas créé depuis le CRM : lié au client, avec les 6 tuiles et les 3 dessins du modèle');
    ok((await visibleApp(page)) === 'Canvas' && (await ct.evaluate(() => document.querySelector('#canvasTitle').value)) === 'Ida ZOLH' && (await ct.evaluate(() => document.querySelectorAll('#world .card').length)) === 6, 'Canvas s’ouvre sur ce canvas, tuiles affichées');
    const openCv = async () => { await page.evaluate(() => openMenu('Canvas')); await sleep(800); };
    // 1.7.1 : actions depuis la liste de gauche (bouton ⋯, clic droit, double-clic)
    await page.evaluate(() => openMenu('Canvas')); await sleep(800);
    const row = (title) => ct.locator('#canvasList li[data-canvas]', { hasText: title }).first();
    const current0 = await ct.evaluate(() => document.querySelector('#canvasTitle').value);
    await row('Kibellule CRM tutorial').hover(); await sleep(200);
    await row('Kibellule CRM tutorial').locator('[data-more]').click(); await sleep(350);
    const rm = await ct.locator('#rowMenu.open').innerText();
    ok(/Renommer/.test(rm) && /Dupliquer/.test(rm) && /Enregistrer comme modèle/.test(rm) && /Supprimer le canvas/.test(rm), 'bouton ⋯ d’une ligne : Renommer, Dupliquer, Épingler, Dossier, Modèle, Supprimer');
    await page.screenshot({ path: path.join(OUT, 'menu-ligne.png') });
    await ct.locator('#rowMenu [data-rm="rename"]').click(); await sleep(300);
    await ct.locator('#modal input[name="title"]').fill('Tutoriel anglais'); await ct.locator('#modal button[type="submit"]').click(); await sleep(1200);
    ok(await row('Tutoriel anglais').count() === 1 && (await ct.evaluate(() => document.querySelector('#canvasTitle').value)) === current0, '⋯ › Renommer : un canvas non ouvert est renommé, le canvas ouvert ne change pas');
    // clic droit → Enregistrer comme modèle
    await row('Tutoriel anglais').click({ button: 'right' }); await sleep(350);
    ok(await ct.locator('#rowMenu.open').count() === 1, 'clic droit sur une ligne : le menu s’ouvre');
    await ct.locator('#rowMenu [data-rm="savetpl"]').click(); await sleep(300);
    await ct.locator('#modal button[type="submit"]').click(); await sleep(1500);
    ms = await metas();
    ok(ms.some((m) => m.title === 'Tutoriel anglais' && m.template) && ms.some((m) => m.title === 'Tutoriel anglais' && !m.template), 'clic droit › Enregistrer comme modèle : copie rangée dans « Modèles »');
    // double-clic → renommer
    await row('Projet Atelier Lumen').dblclick(); await sleep(400);
    ok(await ct.locator('#modal input[name="title"]').count() === 1, 'double-clic sur un titre : fenêtre Renommer');
    await page.keyboard.press('Escape'); await sleep(200);
    // supprimer un canvas non ouvert
    await openCv();
    const before = await ct.evaluate(() => document.querySelector('#canvasTitle').value);
    const tplRow = ct.locator('#canvasList li[data-group="tpl"]', { hasText: 'Tutoriel anglais' });
    await tplRow.click({ button: 'right' }); await sleep(350);
    const tm = await ct.locator('#rowMenu.open').innerText();
    ok(/Nouveau canvas depuis ce modèle/.test(tm) && /Supprimer le modèle/.test(tm) && !/Épingler/.test(tm), 'menu d’un modèle dans la liste : actions de modèle, pas d’épinglage');
    await ct.locator('#rowMenu [data-rm="del"]').click(); await sleep(300);
    await ct.locator('#modal button[type="submit"]').click(); await sleep(1500);
    ms = await metas();
    ok(!ms.some((m) => m.title === 'Tutoriel anglais' && m.template) && (await ct.evaluate(() => document.querySelector('#canvasTitle').value)) === before, '⋯ › Supprimer : le modèle est supprimé, le canvas ouvert reste affiché');
    await row('Tutoriel anglais').click({ button: 'right' }); await sleep(300); await page.keyboard.press('Escape'); await sleep(300);
    ok(await ct.locator('#rowMenu.open').count() === 0, 'Échap ferme le menu de ligne');
    // modèles fournis en anglais
    await start(page, 'en', true);
    await page.evaluate(() => openMenu('Canvas')); await sleep(4500);
    const tEn = (await metas()).filter((m) => m.template).map((m) => m.title).sort();
    ok(JSON.stringify(tEn) === JSON.stringify(['Brand guidelines', 'Coaching session', 'Project presentation']), 'modèles fournis (EN) : ' + tEn.join(', '));
  }
  console.log(fails ? fails + ' échec(s)' : 'TOUT OK');
  await b.close();
  server.close();
  process.exit(fails ? 1 : 0);
})();
