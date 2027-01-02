/* Tests de Kozider (Canvas autonome) dans Chromium, et de l'échange de sauvegardes avec le plugin (imitation de SP : tests/host.html).
   Lancer après « python3 build.py » et « python3 build.py standalone » :  node tests/standalone.test.js
   Un seul scénario :  node tests/standalone.test.js telephone */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.join(__dirname, '..');
const version = /STANDALONE_VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'build.py'), 'utf8'))[1];
const FILE = path.join(ROOT, 'dist', 'kozider-' + version + '.html');
const HTML = fs.readFileSync(FILE);
const PLUGIN = ['index.html', 'plugin.js'].map((f) => fs.readFileSync(path.join(ROOT, 'plugin', f), 'utf8'));
const EMBED = '<!doctype html><script>window.GOT=[];addEventListener("message",(e)=>GOT.push(e.data))</script><iframe src="/" style="width:1400px;height:900px"></iframe>';
const server = http.createServer((req, res) => {
  const p = req.url.split('?')[0];
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(p === '/host.html' ? fs.readFileSync(path.join(__dirname, 'host.html')) : p === '/embed' ? EMBED : HTML);
});
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const json = (name, data) => ({ name, mimeType: 'application/json', buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)) });
const titles = (f) => f.evaluate(() => [...document.querySelectorAll('#canvasList li[data-canvas]')].map((x) => x.innerText.split('\n')[0]));
const waitTitle = (f, title) => f.waitForFunction((x) => document.querySelector('#canvasTitle').value === x, title);
const store = (p) => p.evaluate(() => new Promise((res) => {
  indexedDB.open('kibellule-canvas').onsuccess = (e) => {
    const s = e.target.result.transaction('data').objectStore('data'), out = {};
    s.openCursor().onsuccess = (ev) => { const c = ev.target.result; if (c) { out[c.key] = c.value; c.continue(); } else { e.target.result.close(); res(out); } };
  };
}));
const waitStore = async (p, test) => { for (let i = 0; i < 50; i++) { if (test(JSON.stringify(await store(p)))) return true; await p.waitForTimeout(100); } return false; };
const importBackup = (f, data) => f.locator('#fileJson').setInputFiles(json('sauvegarde.json', data));
// contenu d'une sauvegarde sans les identifiants, recréés à l'import
function essence(b) {
  const asset = (id) => (id ? b.assets[id] : undefined);
  const docs = (ids) => ids && ids.map((i) => (b.vault[i] || {}).content);
  return JSON.stringify(Object.values(b.canvases).filter((c) => c.title === 'Projet Dupont').map((c) => ({
    title: c.title, bg: c.bg, tone: c.tone, link: c.link, template: c.template, drawing: c.drawing.map((d) => Object.assign({}, d, { id: 0 })),
    cards: c.cards.map((k) => Object.assign({}, k, { id: 0, assetId: asset(k.assetId), docs: docs(k.docs) })),
  })));
}
const SAMPLE = {
  format: 'sp-markdown-canvas', version: 2, index: { canvases: [{ id: 'c1' }], folders: [] }, assets: { a1: 'data:image/png;base64,' + PNG },
  vault: { v1: { id: 'v1', title: 'Brief', content: '# Brief client', folder: 'Clients', created: 1, updated: 1 } }, vaultFolders: ['Clients'],
  canvases: { c1: { id: 'c1', title: 'Projet Dupont', bg: 'nature', tone: 'dark', link: { tagId: 't1', projectId: 'p9' },
    drawing: [{ id: 'd1', t: 'arrow', x1: 10, y1: 10, x2: 200, y2: 90, stroke: '#f08c00', sw: 3 }],
    cards: [
      { id: 'k1', type: 'note', content: '# Idée\nTexte', color: 'blue', x: 48, y: 96, w: 288, h: 192 },
      { id: 'k2', type: 'list', title: 'À faire', items: [{ id: 'i1', text: 'Un', done: true }], x: 360, y: 96, w: 288, h: 192 },
      { id: 'k3', type: 'image', assetId: 'a1', fileName: 'p.png', caption: '', x: 672, y: 96, w: 200, h: 192 },
      { id: 'k4', type: 'image', kdrive: { driveId: 12, fileId: 34, name: 'plan.jpg', ext: 'image' }, fileName: 'plan.jpg', x: 48, y: 312, w: 288, h: 150 },
      { id: 'k5', type: 'vault', title: 'Docs', docs: ['v1'], x: 360, y: 312, w: 288, h: 144 }] } },
};
async function plugin(browser, port) {
  const page = await (await browser.newContext({ viewport: { width: 1500, height: 950 } })).newPage();
  await page.goto('http://127.0.0.1:' + port + '/host.html?lang=fr');
  await page.evaluate(([i, p]) => { window.INDEX = i; boot(p); openMenu('Canvas'); }, PLUGIN);
  for (let i = 0; i < 100; i++) {
    for (const f of page.frames()) if (f.parentFrame() && f.parentFrame() !== page.mainFrame() && await f.evaluate(() => !!document.querySelector('#canvasTitle') && !!document.querySelector('#canvasTitle').value)) return { page, f };
    await page.waitForTimeout(100);
  }
  throw new Error('plugin non chargé');
}
async function pluginBackup({ page, f }) {
  await page.evaluate(() => { window.LAST_DOWNLOAD = null; });
  await f.click('#btnExportAll');
  await page.waitForFunction(() => window.LAST_DOWNLOAD);
  return page.evaluate(() => window.LAST_DOWNLOAD.text);
}
async function download(page, act) { const [d] = await Promise.all([page.waitForEvent('download'), act()]); return { name: d.suggestedFilename(), buf: fs.readFileSync(await d.path()) }; }

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port, URL = 'http://127.0.0.1:' + port + '/';
  // UTF-8 : sinon Chromium renomme « download » les fichiers dont le nom a des accents
  const browser = await chromium.launch({ env: Object.assign({}, process.env, { LC_ALL: 'C.UTF-8' }) });
  const errs = [], outside = [];
  const open = async (opts, url) => {
    const ctx = await browser.newContext(Object.assign({ locale: 'fr-FR', viewport: { width: 1500, height: 950 }, acceptDownloads: true }, opts));
    ctx.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(URL)) outside.push(r.url()); });
    ctx.on('page', (p) => { p.setDefaultTimeout(10000); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.location().url)) errs.push(m.text()); }); });
    const page = await ctx.newPage();
    await page.goto(url || URL);
    return page;
  };

  const scenarios = {
    async demarrage() {
      const p = await open();
      await waitTitle(p, 'Découvrir Kozider');
      const list = await titles(p);
      ok(list[0] === 'Découvrir Kozider' && list[1] === 'Discover Kozider', 'premier lancement : tutoriels FR puis EN');
      const text = await p.evaluate(() => document.body.innerText + [...document.querySelectorAll('[title]')].filter((e) => e.offsetParent).map((e) => e.title).join('\n'));
      const left = text.split('\n').filter((l) => /Super Productivity|kDrive|plugin\.js|\bSP\b/.test(l));
      ok((await p.title()) === 'Kozider' && /^Kozider/.test(await p.locator('#side').innerText()) && !/Kibellule Canvas/.test(text), 'nom affiché : Kozider');
      ok(!left.length, 'aucun texte visible sur Super Productivity ou kDrive' + (left.length ? ' : ' + left.join(' | ') : ''));
      await p.click('#btnAdd');
      ok((await p.locator('#addMenu [data-add]').count()) === 5 && !(await p.locator('[data-add="kdrive"]').count()), 'menu Ajouter : 5 types, sans kDrive');
      await p.keyboard.press('Escape');
      await p.click('#btnCanvas');
      ok(!(await p.locator('#cvMenu [data-cm="link"]').count()) && (await p.locator('#cvMenu [data-cm="jpg"]').count()) === 1, 'menu Canvas : sans lien client, avec export');
      const jpg = await download(p, () => p.click('#cvMenu [data-cm="jpg"]').then(async () => { const b = p.locator('#modal button[type="submit"]'); if (await b.count()) await b.click(); }));
      ok(/\.jpg$/.test(jpg.name) && jpg.buf[0] === 0xff && jpg.buf[1] === 0xd8 && jpg.buf.length > 20000, 'export JPG : ' + jpg.name + ', ' + jpg.buf.length + ' octets');
      await p.click('#btnCanvas');
      const md = await download(p, () => p.click('#cvMenu [data-cm="md"]').then(async () => { const b = p.locator('#modal button[type="submit"]'); if (await b.count()) await b.click(); }));
      ok(/\.md$/.test(md.name) && md.buf.toString('utf8').includes('# Découvrir Kozider'), 'export Markdown avec accents');
      await p.locator('#fileDoc').setInputFiles({ name: 'gros.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(900 * 1024, 7) });
      await p.waitForSelector('.kc-snack');
      const snack = await p.locator('.kc-snack').last().innerText();
      ok(/500 Ko/.test(snack) && !/kDrive|synchron/.test(snack), 'message affiché pour un fichier trop lourd : ' + snack);
      await p.reload();
      await waitTitle(p, 'Découvrir Kozider');
      ok((await titles(p)).length === list.length, 'rechargement : pas de nouveau tutoriel');
      await p.context().close();
    },
    async langueEtTheme() {
      const p = await open({ locale: 'de-DE', colorScheme: 'dark' });
      await waitTitle(p, 'Discover Kozider');
      const theme = () => p.evaluate(() => document.documentElement.dataset.theme);
      ok((await p.locator('#btnExportAll').innerText()) === 'Backup' && (await p.locator('#kcTheme option').first().innerText()) === 'Auto theme', 'navigateur en allemand : interface en anglais');
      ok((await theme()) === 'dark', 'thème sombre du système suivi');
      await p.emulateMedia({ colorScheme: 'light' });
      await p.waitForFunction(() => document.documentElement.dataset.theme === 'light').catch(() => {});
      ok((await theme()) === 'light', 'changement de thème du système suivi');
      await p.selectOption('#kcTheme', 'dark');
      await p.selectOption('#kcLang', 'fr');
      ok((await theme()) === 'dark' && (await p.locator('#btnExportAll').innerText()) === 'Sauvegarde', 'thème et langue choisis appliqués sans rechargement');
      await p.reload();
      await waitTitle(p, 'Discover Kozider');
      ok((await theme()) === 'dark' && (await p.locator('#btnExportAll').innerText()) === 'Sauvegarde' && (await p.inputValue('#kcLang')) === 'fr', 'thème et langue gardés');
      await p.context().close();
    },
    async fermetureRapide() {
      const p = await open();
      await waitTitle(p, 'Découvrir Kozider');
      await p.locator('.card-note').first().dblclick({ position: { x: 150, y: 150 } });
      await p.locator('.card textarea').first().fill('TEXTE TAPÉ JUSTE AVANT DE FERMER');
      await p.close({ runBeforeUnload: true }); // avant les 0,7 s d'attente de l'enregistrement
      const p2 = await p.context().newPage();
      await p2.goto(URL);
      await waitTitle(p2, 'Découvrir Kozider');
      ok((await p2.locator('#world').innerText()).includes('TEXTE TAPÉ JUSTE AVANT DE FERMER'), 'onglet fermé juste après la frappe : texte gardé');
      ok(await p2.evaluate(() => !Object.keys(localStorage).some((k) => /journal/.test(k))), 'journal de fermeture vidé après reprise');
      // journal périmé : la donnée a changé depuis, il ne doit pas l'écraser
      await p2.evaluate(() => localStorage.setItem('kibellule-canvas-journal-vieux', JSON.stringify([['index', 'autre', '{}']])));
      await p2.reload();
      await waitTitle(p2, 'Découvrir Kozider');
      ok((await titles(p2)).length > 1, 'journal périmé ignoré');
      await p2.context().close();
    },
    async deuxOnglets() {
      const a = await open();
      await waitTitle(a, 'Découvrir Kozider');
      const b = await a.context().newPage();
      await b.goto(URL);
      await waitTitle(b, 'Découvrir Kozider');
      await a.locator('.card-note').first().dblclick({ position: { x: 150, y: 150 } });
      await a.locator('.card textarea').first().fill('ÉCRIT DANS LE PREMIER ONGLET');
      let seen = true;
      try { await b.waitForFunction(() => document.querySelector('#world').innerText.includes('ÉCRIT DANS LE PREMIER ONGLET')); } catch (e) { seen = false; }
      ok(seen, 'deux onglets : la modification arrive dans le second');
      await a.context().close();
    },
    async sauvegardes() {
      // plugin → autonome → plugin
      const pl = await plugin(browser, port);
      await importBackup(pl.f, SAMPLE);
      await pl.f.waitForFunction(() => document.querySelector('#canvasList').innerText.includes('Projet Dupont'));
      const fromPlugin = await pluginBackup(pl);
      const p = await open();
      await waitTitle(p, 'Découvrir Kozider');
      await importBackup(p, fromPlugin);
      await p.waitForFunction(() => document.querySelector('#canvasList').innerText.includes('Projet Dupont'));
      await p.locator('#canvasList li[data-canvas]', { hasText: 'Projet Dupont' }).first().click();
      await waitTitle(p, 'Projet Dupont');
      ok((await p.locator('.card').count()) === 5 && (await p.locator('.card img[src^="data:"]').count()) === 1, 'sauvegarde du plugin ouverte : 5 tuiles, photo affichée');
      ok((await p.locator('a[data-kd-link]').count()) > 0 && !(await p.locator('.kd-missing').count()), 'tuile kDrive importée : lien gardé, sans erreur');
      ok(!/tag supprimé|projet supprimé/.test(await p.locator('#side').innerText()), 'lien client importé : gardé sans être affiché');
      const back = await download(p, () => p.click('#btnExportAll'));
      ok(/^kozider-\d{4}-\d\d-\d\d\.json$/.test(back.name), 'sauvegarde téléchargée : ' + back.name);
      const alone = JSON.parse(back.buf.toString('utf8')), first = JSON.parse(fromPlugin);
      ok(alone.format === first.format && alone.version === first.version && essence(alone) === essence(first), 'plugin → autonome : même contenu (tuiles, photo, dessin, fond, lien, coffre)');
      const pl2 = await plugin(browser, port);
      await importBackup(pl2.f, back.buf.toString('utf8'));
      await pl2.f.waitForFunction(() => document.querySelector('#canvasList').innerText.includes('Projet Dupont'));
      ok(essence(JSON.parse(await pluginBackup(pl2))) === essence(first), 'autonome → plugin : même contenu');
      // gros volume : au-delà de ce que localStorage accepterait
      const big = 'data:application/pdf;base64,' + Buffer.alloc(450 * 1024, 5).toString('base64');
      const heavy = { format: SAMPLE.format, version: 2, index: { canvases: [{ id: 'h' }] }, assets: {}, canvases: { h: { id: 'h', title: 'Volumineux', cards: [] } } };
      for (let i = 0; i < 20; i++) { heavy.assets['h' + i] = big; heavy.canvases.h.cards.push({ id: 'h' + i, type: 'file', assetId: 'h' + i, fileName: i + '.pdf', x: i * 10, y: 0, w: 288, h: 144 }); }
      await importBackup(p, heavy);
      ok(await waitStore(p, (s) => s.includes('Volumineux') && s.length > 11e6), '12 Mo de documents enregistrés');
      await Promise.all([pl.page.context().close(), pl2.page.context().close(), p.context().close()]);
    },
    async telephone() {
      const p = await open({ viewport: { width: 360, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
      await waitTitle(p, 'Découvrir Kozider');
      const cdp = await p.context().newCDPSession(p);
      const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
      const gesture = async (from, to) => { // tous les doigts se posent l'un après l'autre, bougent, puis se lèvent
        for (let i = 1; i <= from.length; i++) await touch('touchStart', from.slice(0, i));
        for (let s = 1; s <= 8; s++) await touch('touchMove', from.map(([x, y], i) => [x + (to[i][0] - x) * s / 8, y + (to[i][1] - y) * s / 8]));
        await touch('touchEnd', []);
        await p.waitForTimeout(350); // Chromium ignore un toucher qui suit un geste de trop près
      };
      const view = () => p.evaluate(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('#world')).transform); return { x: m.e, y: m.f, z: m.a }; });
      const reach = (sels) => p.evaluate((list) => list.filter((sel) => { // éléments cachés, hors écran ou recouverts
        const el = document.querySelector(sel), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const hit = document.elementFromPoint(x, y);
        return !r.width || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || !hit || !(el === hit || el.contains(hit));
      }), sels);
      const bar = await reach(['#btnSide', '#canvasTitle', '#btnUndo', '#btnRedo', '#btnCanvas', '#btnAdd', '#btnDraw', '#btnVault', '#btnFit']);
      ok(!bar.length, 'téléphone (360 px) : toutes les commandes sont accessibles' + (bar.length ? ' ; manquent ' + bar : ''));
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'téléphone : pas de débordement en largeur');
      await p.tap('#btnSide');
      const side = await reach(['#btnNewCanvas', '#search', '#btnNewFolder', '#btnExportAll', '#btnImportAll', '#kcLang', '#kcTheme']);
      ok(!side.length, 'téléphone : liste des canvas entièrement accessible' + (side.length ? ' ; manquent ' + side : ''));
      await p.touchscreen.tap(345, 300);
      await p.waitForTimeout(450);
      ok(await p.evaluate(() => document.querySelector('#side').classList.contains('mobile-hidden')), 'téléphone : toucher à côté referme la liste');
      let a = await view();
      await gesture([[150, 300], [210, 300]], [[90, 300], [270, 300]]);
      let b = await view();
      ok(Math.abs(b.z / a.z - 3) < 0.35 || b.z === 2.5, 'pincer à deux doigts : zoom ' + a.z.toFixed(2) + ' → ' + b.z.toFixed(2));
      ok(Math.abs((180 - b.x) / b.z - (180 - a.x) / a.z) < 3 && Math.abs((300 - b.y) / b.z - (300 - a.y) / a.z) < 3, 'pincer : le point entre les doigts reste en place');
      await gesture([[90, 300], [270, 300]], [[150, 300], [210, 300]]);
      const box = async (loc) => { const r = await loc.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2, r]; };
      const list = p.locator('.card-list');
      a = await view();
      const [, , lr] = await box(list);
      const lx = Math.max(lr.x, 0) + 60, ly = lr.y + lr.height - 12;
      await gesture([[lx, ly]], [[lx + 50, ly - 90]]);
      b = await view();
      ok(Math.abs(b.x - a.x - 50) < 3 && Math.abs(b.y - a.y + 90) < 3, 'un doigt sur une tuile : la vue se déplace (' + [b.x - a.x, b.y - a.y].map(Math.round) + ')');
      await list.evaluate((e) => { e.style.height = '150px'; }); // liste trop longue pour sa tuile
      a = await view();
      const body = list.locator('.card-body'), [cx, cy] = await box(body);
      await gesture([[cx, cy]], [[cx, cy - 60]]);
      await p.waitForTimeout(200);
      b = await view();
      ok(Math.abs(b.y - a.y) < 1 && (await body.evaluate((e) => e.scrollTop)) > 10, 'tuile trop longue : son contenu défile au doigt');
      await gesture([[cx, cy]], [[cx + 60, cy]]);
      b = await view();
      ok(Math.abs(b.x - a.x - 60) < 3, 'tuile trop longue : glisser sur le côté déplace la vue (' + Math.round(b.x - a.x) + ')');
      await list.evaluate((e) => { e.style.height = '312px'; });
      const check = p.locator('.card-list .li-row input[type="checkbox"]').nth(2);
      const was = await check.isChecked();
      await check.tap();
      ok((await check.isChecked()) !== was, 'toucher une case la coche toujours');
      const head = p.locator('.card-list .card-label');
      const pos = () => list.evaluate((e) => [parseFloat(e.style.left), parseFloat(e.style.top)]);
      const p0 = await pos(), [hx, hy] = await box(head);
      await gesture([[hx, hy]], [[hx + 40, hy + 40]]);
      const p1 = await pos();
      ok(p1[0] > p0[0] + 20 && p1[1] > p0[1] + 20, 'un doigt sur l’en-tête : la tuile se déplace');
      // dessin : tracé à un doigt, pincement sans tracé parasite
      const shapes = () => p.evaluate(() => document.querySelectorAll('#drawLayer [data-sid], #drawFront [data-sid], #drawLayer > *, #drawFront > *').length);
      await p.tap('#btnDraw');
      const n0 = await shapes();
      await gesture([[330, 420]], [[300, 560]]);
      const n1 = await shapes();
      await gesture([[150, 300], [230, 300]], [[120, 300], [270, 300]]);
      ok(n1 > n0 && (await shapes()) === n1, 'dessiner au doigt : un tracé, et aucun tracé en pinçant');
      ok(await p.evaluate(() => getComputedStyle(document.querySelector('#drawBar .db-style')).visibility === 'hidden'), 'dessiner : les réglages laissent la place au dessin');
      await p.tap('#btnDraw');
      await p.tap('#btnAdd');
      await p.waitForTimeout(300);
      ok(!(await reach(['#addMenu [data-add="note"]', '#addMenu [data-add="file"]'])).length && !/double-clic|Ctrl/i.test(await p.locator('#addMenu').innerText()), 'menu Ajouter : visible en entier, conseils pour le tactile');
      await p.locator('#addMenu [data-add="note"]').tap();
      await p.locator('.card textarea').waitFor();
      await p.setViewportSize({ width: 360, height: 380 }); // le clavier prend la place du bas
      await p.waitForTimeout(600);
      const ta = await p.locator('.card textarea').boundingBox();
      ok(ta.y >= 60 && ta.y < 200, 'clavier ouvert : la note en cours reste visible (haut à ' + Math.round(ta.y) + ' px)');
      ok((await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.card textarea')).fontSize))) >= 16, 'saisie en 16 px : pas de zoom automatique sur iPhone');
      await p.context().close();
    },
    async fichierEtCadre() {
      const f = await open({}, 'file://' + FILE);
      await waitTitle(f, 'Découvrir Kozider');
      await f.fill('#canvasTitle', 'Depuis un fichier');
      await f.keyboard.press('Tab');
      await waitStore(f, (s) => s.includes('Depuis un fichier'));
      await f.reload();
      await waitTitle(f, 'Depuis un fichier');
      ok(true, 'page ouverte par double-clic (file://) : données gardées');
      await f.context().close();
      const e = await open({}, URL + 'embed');
      const inner = e.frames()[1];
      await waitTitle(inner, 'Découvrir Kozider');
      const d = await download(e, () => inner.click('#btnExportAll'));
      ok(d.buf.length > 1000 && (await e.evaluate(() => GOT.length)) === 0, 'dans le cadre d’un autre site : rien ne lui est envoyé');
      await e.context().close();
    },
  };
  await Promise.all(Object.entries(scenarios).filter(([n]) => !process.argv[2] || n === process.argv[2]).map(async ([name, run]) => {
    try { await run(); } catch (e) { ok(false, name + ' : ' + e.message.split('\n').slice(0, 3).join(' ')); }
  }));
  ok(!errs.length, 'aucune erreur JavaScript' + (errs.length ? ' : ' + [...new Set(errs)].join(' | ') : ''));
  ok(!outside.length, 'aucune requête vers l’extérieur' + (outside.length ? ' : ' + outside.join(', ') : ''));
  console.log(fails ? fails + ' échec(s)' : 'TOUT OK');
  await browser.close();
  server.close();
  process.exit(fails ? 1 : 0);
})();
