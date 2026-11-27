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
  ok(r.result && r.result.ok && r.result.canvases.length === 2, 'canvasList depuis le CRM : ' + (r.result && r.result.canvases.length));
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
  ok(n2 === 3, 'pas de nouveau tutoriel au rechargement (' + n2 + ' canvas)');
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
