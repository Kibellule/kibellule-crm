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
  ok(st.canvas === 2 && st.card === 28, 'stockage : ' + st.canvas + ' canvas, ' + st.card + ' tuiles, ' + st.asset + ' clés de fichiers');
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
  const photo = cv.locator('.card-image:not(.frameless) .img-wrap img').first();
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
  ok(r.result && r.result.ok && r.result.canvases.length === 3, 'canvasList depuis le CRM : ' + (r.result && r.result.canvases.length));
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
  ok(n2 === 4, 'pas de nouveau tutoriel au rechargement (' + n2 + ' canvas)');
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
  // 1.5.0 : tableau blanc
  {
    await start(page, 'fr', true);
    await page.evaluate(() => openMenu('Canvas')); await sleep(4000);
    const cvb = await appFrame(page, 'Canvas');
    const nCards0 = await cvb.evaluate(() => document.querySelectorAll('#world .card').length);
    await cvb.locator('[data-add="board"]').click(); await sleep(500);
    ok(await cvb.locator('.board-ed').isVisible(), 'bouton Tableau : l’éditeur plein écran s’ouvre');
    ok((await cvb.locator('.bd-tools button.on').getAttribute('data-tool')) === 'pen', 'tableau vide : le crayon est sélectionné');
    const box = await cvb.locator('.bd-svg').boundingBox();
    const X = (x) => box.x + x, Y = (y) => box.y + y;
    const dragLine = async (pts) => { await page.mouse.move(X(pts[0][0]), Y(pts[0][1])); await page.mouse.down(); for (const [x, y] of pts.slice(1)) await page.mouse.move(X(x), Y(y)); await page.mouse.up(); await sleep(150); };
    const card = () => page.evaluate(() => { const k = Object.keys(STORE).filter((x) => x.startsWith('card_') && STORE[x]).map((x) => JSON.parse(STORE[x])).find((c) => c.type === 'board' && !c.tuto); return k || null; });
    const shapesNow = async () => { await sleep(1300); const k = await card(); return k ? k.shapes : []; };
    // crayon : 60 points, tracé simplifié
    const wave = Array.from({ length: 60 }, (_, i) => [300 + i * 6, 420 + Math.round(Math.sin(i / 5) * 40)]);
    await dragLine(wave);
    let sh = await shapesNow();
    ok(sh.length === 1 && sh[0].t === 'pen' && sh[0].pts.length < 60 && sh[0].pts.length > 3, 'crayon : tracé enregistré et simplifié (' + (sh[0] && sh[0].pts.length) + ' points au lieu de 60)');
    // rectangle + remplissage
    await page.keyboard.press('r');
    await dragLine([[420, 200], [520, 250], [600, 290]]);
    await cvb.locator('[data-fill="#a5d8ff"]').click();
    sh = await shapesNow();
    const rect = sh.find((x) => x.t === 'rect');
    ok(rect && rect.w === 180 && rect.h === 90 && rect.fill === '#a5d8ff', 'rectangle 180 × 90 dessiné puis rempli en bleu');
    // flèche, losange, ellipse, ligne
    await page.keyboard.press('a'); await dragLine([[620, 245], [700, 245], [760, 245]]);
    await page.keyboard.press('d'); await dragLine([[780, 200], [860, 260], [900, 290]]);
    await page.keyboard.press('o'); await dragLine([[950, 200], [1020, 250], [1060, 290]]);
    await page.keyboard.press('l'); await dragLine([[420, 330], [800, 330]]);
    // texte (contient « --> » pour tester l'export Markdown)
    await page.keyboard.press('t'); await page.mouse.click(X(430), Y(225)); await sleep(200);
    await page.keyboard.type('Idée --> Action'); await page.keyboard.press('Control+Enter');
    sh = await shapesNow();
    const types = sh.map((x) => x.t).sort().join(',');
    ok(types === 'arrow,diamond,ellipse,line,pen,rect,text', 'formes créées : ' + types);
    ok(sh.find((x) => x.t === 'text').text === 'Idée --> Action', 'texte saisi sur le tableau');
    // annuler / refaire
    await cvb.locator('.bd-svg').focus();
    await page.keyboard.press('Control+z'); sh = await shapesNow();
    ok(!sh.some((x) => x.t === 'text'), 'Ctrl+Z : le texte disparaît');
    await page.keyboard.press('Control+Shift+z'); sh = await shapesNow();
    ok(sh.some((x) => x.t === 'text'), 'Ctrl+Maj+Z : le texte revient');
    // déplacer le losange avec l'outil de sélection
    await page.keyboard.press('v');
    const dia0 = sh.find((x) => x.t === 'diamond');
    await dragLine([[840, 203], [860, 230], [880, 263]]);
    sh = await shapesNow();
    const dia1 = sh.find((x) => x.t === 'diamond');
    ok(dia1.x === dia0.x + 40 && dia1.y === dia0.y + 60, 'sélection : le losange a été déplacé de 40 × 60');
    // gomme sur la ligne
    await page.keyboard.press('e'); await dragLine([[600, 310], [600, 330], [600, 350]]);
    sh = await shapesNow();
    ok(!sh.some((x) => x.t === 'line'), 'gomme : la ligne est effacée');
    await page.screenshot({ path: path.join(OUT, 'tableau-clair.png') });
    // fond foncé
    await cvb.locator('[data-bd="dark"]').click(); await sleep(1300);
    ok(await cvb.locator('.board-ed.dark').count() === 1 && (await card()).dark === true, 'fond foncé : activé et enregistré');
    const inkDark = await cvb.locator('.bd-world path').first().getAttribute('stroke');
    ok(inkDark === '#e9ecef', 'fond foncé : l’encre noire est affichée claire');
    await page.screenshot({ path: path.join(OUT, 'tableau-fonce.png') });
    await cvb.locator('.bd-title').fill('Atelier cadrage');
    await page.keyboard.press('Escape');
    await cvb.locator('[data-bd="close"]').click().catch(() => {}); await sleep(600);
    ok(await cvb.evaluate(() => document.querySelector('#modal').hidden), 'Fermer : retour au canvas');
    const tile = cvb.locator('.card-board', { hasText: 'Atelier cadrage' }).first();
    ok((await tile.locator('.board-prev.dark svg *').count()) > 5 && (await tile.locator('.card-label').innerText()).includes('Atelier cadrage'), 'tuile : aperçu du dessin (fond foncé) et titre');
    ok((await cvb.evaluate(() => document.querySelectorAll('#world .card').length)) === nCards0 + 1, 'une seule tuile ajoutée');
    await tile.scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(OUT, 'tableau-tuile.png') });
    // recherche
    await cvb.locator('#search').fill('Action'); await sleep(400);
    ok(/Atelier cadrage/.test(await cvb.locator('#results').innerText()), 'recherche : le texte du tableau est trouvé');
    await cvb.locator('#search').fill('');
    // export JPG
    await cvb.locator('#btnExport').click(); await cvb.locator('#popover [data-v="jpg"]').click();
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), cvb.locator('#modal button[type="submit"]').click()]);
    const jpgPath = path.join(OUT, 'export-avec-tableau.jpg'); await dl.saveAs(jpgPath);
    const jpg = require('fs').readFileSync(jpgPath);
    ok(jpg.length > 20000 && jpg[0] === 0xff && jpg[1] === 0xd8, 'export JPG du canvas avec le tableau (' + Math.round(jpg.length / 1024) + ' Ko)');
    // export Markdown puis réimport
    await sleep(800);
    await cvb.locator('#btnExport').click(); await cvb.locator('#popover [data-v="md"]').click();
    await cvb.locator('#modal button[type="submit"]').click(); await sleep(1500);
    const md = await page.evaluate(() => window.LAST_DOWNLOAD.text);
    const boardLine = md.split('\n').find((l) => l.startsWith('<!-- canvas-card ') && l.includes('"board"')) || '';
    ok(boardLine && !boardLine.slice(17, -4).includes('-->'), 'export Markdown : tableau inclus, « --> » du texte échappé');
    await cvb.locator('#fileMd').setInputFiles({ name: 'reimport.md', mimeType: 'text/markdown', buffer: Buffer.from(md) });
    await sleep(2500);
    const boards = await page.evaluate(() => Object.keys(STORE).filter((x) => x.startsWith('card_') && STORE[x]).map((x) => JSON.parse(STORE[x])).filter((c) => c.type === 'board' && c.title === 'Atelier cadrage'));
    ok(boards.length === 2 && boards[1].shapes.length === boards[0].shapes.length && boards[1].dark && boards.some((b) => b.shapes.some((x) => x.text === 'Idée --> Action')) && boards.every((b) => b.dark),
      'réimport Markdown : tableau identique (' + boards.map((b) => b.shapes.length).join(' / ') + ' formes)');
  }
  console.log(fails ? fails + ' échec(s)' : 'TOUT OK');
  await b.close();
  server.close();
  process.exit(fails ? 1 : 0);
})();
