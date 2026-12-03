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
  ok(st.canvas === 2 && st.card === 24, 'stockage : ' + st.canvas + ' canvas, ' + st.card + ' tuiles, ' + st.asset + ' clés de fichiers');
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
  await sleep(800);
  await page.screenshot({ path: path.join(OUT, 'tuto-en.png') });
  ok(!errs.length, 'aucune erreur JS ' + errs.join(' | '));
  console.log(fails ? fails + ' échec(s)' : 'TOUT OK');
  await b.close();
  server.close();
  process.exit(fails ? 1 : 0);
})();
