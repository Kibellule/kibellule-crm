/* Kibellule CRM – plugin.js (script classique, pas un module)
   Réunit les anciens plugins « CRM Clients » et « Canvas Markdown ». Deux entrées de menu (CRM et Canvas)
   ouvrent la même interface (index.html), qui affiche l'une ou l'autre partie. */

/* Langue de Super Productivity, relue à chaque appel : les messages suivent un changement de langue. */
function isFr() {
  try { return String((PluginAPI.getCurrentLanguage && PluginAPI.getCurrentLanguage()) || 'fr').toLowerCase().indexOf('fr') === 0; }
  catch (e) { return true; }
}
function T(fr, en) { return isFr() ? fr : en; }

/* Vue demandée par une entrée de menu ou un raccourci. SP ne recharge pas l'interface si elle est déjà
   affichée (même route) : l'interface vient donc lire cette demande (message « takePendingView »). */
var pendingView = null;
function openView(view, canvasId) {
  pendingView = { view: view, canvasId: canvasId || null };
  PluginAPI.showIndexHtmlAsView();
}

PluginAPI.registerMenuEntry({ label: 'CRM', icon: 'contacts', onClick: function () { openView('crm'); } });
PluginAPI.registerMenuEntry({ label: 'Canvas', icon: 'dashboard', onClick: function () { openView('canvas'); } });

PluginAPI.registerShortcut({
  id: 'open-kibellule-crm',
  label: T('Ouvrir le CRM', 'Open the CRM'),
  onExec: function () { openView('crm'); },
});
PluginAPI.registerShortcut({
  id: 'open-kibellule-canvas',
  label: T('Ouvrir Canvas', 'Open Canvas'),
  onExec: function () { openView('canvas'); },
});

function cleanFileName(name, fallback) {
  var s = String(name || fallback).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim();
  return (s || fallback).slice(0, 120);
}

/* Fichier binaire (JPG, photo, document joint) : PluginAPI.downloadFile n'écrit que du texte
   UTF-8, donc on passe par un lien de téléchargement dans la fenêtre de l'app. */
function downloadDataUrl(filename, dataUrl) {
  var m = /^data:([^;,]*)(;base64)?,([\s\S]*)$/.exec(dataUrl);
  if (!m) throw new Error('Données invalides');
  var mime = m[1] || 'application/octet-stream';
  var blob;
  if (m[2]) {
    var bin = atob(m[3]);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    blob = new Blob([bytes], { type: mime });
  } else {
    blob = new Blob([decodeURIComponent(m[3])], { type: mime });
  }
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
}

/* Messages envoyés par l'interface (index.html) : l'iframe n'a pas accès à downloadFile ni aux secrets,
   et un lien ouvert depuis l'iframe hérite de son isolation (refusé par certains sites sur le web). */
PluginAPI.onMessage(async function (msg) {
  if (!msg || typeof msg !== 'object') return { ok: false, error: T('Message invalide', 'Invalid message') };

  if (msg.type === 'takePendingView') {
    var v = pendingView;
    pendingView = null;
    return { ok: true, view: v && v.view, canvasId: v && v.canvasId };
  }

  if (msg.type === 'downloadText') {
    if (typeof msg.text !== 'string') return { ok: false, error: T('Contenu invalide', 'Invalid content') };
    await PluginAPI.downloadFile(cleanFileName(msg.filename, 'export.txt'), msg.text);
    return { ok: true };
  }

  if (msg.type === 'downloadBinary') {
    var platform = PluginAPI.cfg && PluginAPI.cfg.platform;
    if (platform === 'android' || platform === 'ios') {
      return { ok: false, error: T('Le téléchargement de fichiers binaires n’est pas disponible sur mobile.', 'Downloading binary files is not available on mobile.') };
    }
    if (typeof msg.dataUrl !== 'string' || msg.dataUrl.indexOf('data:') !== 0) {
      return { ok: false, error: T('Contenu invalide', 'Invalid content') };
    }
    try { downloadDataUrl(cleanFileName(msg.filename, 'fichier'), msg.dataUrl); }
    catch (e) { return { ok: false, error: T('Fichier illisible : ', 'Unreadable file: ') + kdErr(e) }; }
    return { ok: true };
  }

  if (msg.type === 'openUrl') {
    // liens web, kDrive, email et téléphone, ouverts depuis la fenêtre principale
    var url = String(msg.url || '');
    if (!/^(https?:\/\/|mailto:|tel:)/i.test(url) || url.length > 2000) return { ok: false, error: T('Lien refusé', 'Link refused') };
    var w = window.open(url, '_blank', 'noopener,noreferrer');
    return { ok: true, opened: !!w };
  }

  if (msg.type === 'readClipboard') {
    // Lecture du presse-papiers depuis la fenêtre principale (le cadre du plugin n'y a pas toujours accès)
    try {
      var text = navigator.clipboard && navigator.clipboard.readText ? await navigator.clipboard.readText() : '';
      return { ok: true, text: String(text || '').slice(0, 2000) };
    } catch (e) { return { ok: false, error: kdErr(e) }; }
  }

  if (msg.type === 'kdriveSetToken') {
    var clean = String(msg.token || '').trim().replace(/^bearer\s+/i, '').replace(/^["']|["']$/g, '').replace(/\s+/g, '');
    if (!/^[A-Za-z0-9._~+\/=-]{20,300}$/.test(clean)) {
      return { ok: false, error: T('Ce texte ne ressemble pas à un jeton API Infomaniak (lettres et chiffres, sans accents ni tirets longs).', 'This does not look like an Infomaniak API token (letters and digits, no accents or long dashes).') };
    }
    await PluginAPI.setSecret(KDRIVE_SECRET, clean);
    return { ok: true };
  }
  if (msg.type === 'kdriveHasToken') return { ok: true, has: !!(await PluginAPI.getSecret(KDRIVE_SECRET)) };
  if (msg.type === 'kdriveForget') { await PluginAPI.deleteSecret(KDRIVE_SECRET); return { ok: true }; }
  if (msg.type === 'kdriveDrives' || msg.type === 'kdriveList' || msg.type === 'kdriveFile') {
    try {
      if (msg.type === 'kdriveDrives') return await kdriveDrives();
      if (msg.type === 'kdriveList') return await kdriveList(msg.driveId, msg.folderId);
      return await kdriveFile(msg.driveId, msg.fileId, msg.kind);
    } catch (e) { return { ok: false, code: 'exception', error: T('Réponse inattendue de kDrive : ', 'Unexpected kDrive response: ') + kdErr(e) }; }
  }

  /* Canvas liés aux fiches du CRM : les deux parties partagent maintenant les mêmes données. */
  try {
    if (msg.type === 'canvasList') return { ok: true, canvases: await listCanvases() };
    if (msg.type === 'canvasCreate') {
      var id = await createLinkedCanvas({ title: msg.title, tagId: msg.tagId, projectId: msg.projectId, templateId: msg.templateId });
      return { ok: !!id, id: id };
    }
    if (msg.type === 'canvasOpen') {
      if (!safeId(msg.id)) return { ok: false };
      openView('canvas', String(msg.id));
      return { ok: true };
    }
  } catch (e) { return { ok: false, error: kdErr(e) }; }

  return { ok: false, error: T('Type de message inconnu', 'Unknown message type') };
});

/* ===== Canvas liés à un client ou un projet ===== */
function safeId(id) { return /^[A-Za-z0-9_-]{1,64}$/.test(String(id || '')); }
async function readCanvasMeta(id) {
  try { var m = JSON.parse((await PluginAPI.loadSyncedData('canvas_' + id)) || 'null'); return m && m.id === id ? m : null; }
  catch (e) { return null; }
}
async function listCanvases() {
  var idx = {};
  try { idx = JSON.parse((await PluginAPI.loadSyncedData('index')) || '{}') || {}; } catch (e) { idx = {}; }
  var keys = typeof PluginAPI.listSyncedDataKeys === 'function' ? await PluginAPI.listSyncedDataKeys('canvas_') : [];
  var ids = keys.map(function (k) { return k.slice(7); });
  var order = Array.isArray(idx.order) ? idx.order : [];
  ids.sort(function (a, b) { var ia = order.indexOf(a), ib = order.indexOf(b); return (ia < 0 ? -1 : ia) - (ib < 0 ? -1 : ib); });
  var out = [];
  for (var i = 0; i < ids.length; i++) {
    var m = await readCanvasMeta(ids[i]);
    if (!m) continue;
    var l = m.link && typeof m.link === 'object' ? m.link : {};
    out.push({ id: m.id, title: String(m.title || ''), updated: m.updated || 0, tagId: String(l.tagId || ''), projectId: String(l.projectId || ''), cards: Array.isArray(m.cardOrder) ? m.cardOrder.length : 0, template: !!m.template });
  }
  return out;
}
function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
async function createLinkedCanvas(opts) {
  opts = opts || {};
  var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  var now = Date.now();
  var link = { tagId: String(opts.tagId || '').slice(0, 64), projectId: String(opts.projectId || '').slice(0, 64) };
  var meta = { id: id, title: String(opts.title || 'Canvas').slice(0, 200), created: now, updated: now, view: { x: 40, y: 40, z: 1 }, bg: '', link: link, folderId: '', pinned: false, cardOrder: [] };
  // depuis un modèle (1.7.0) : tuiles, dessins, fond et tonalité copiés ; le lien est celui du client
  var tpl = opts.templateId && safeId(opts.templateId) ? await readCanvasMeta(String(opts.templateId)) : null;
  if (tpl && tpl.template) {
    meta.bg = typeof tpl.bg === 'string' ? tpl.bg : '';
    if (tpl.tone === 'light' || tpl.tone === 'dark') meta.tone = tpl.tone;
    if (tpl.view && typeof tpl.view.z === 'number') meta.view = tpl.view;
    var order = Array.isArray(tpl.cardOrder) ? tpl.cardOrder : [];
    for (var i = 0; i < order.length; i++) {
      if (!safeId(order[i])) continue;
      var card = null;
      try { card = JSON.parse((await PluginAPI.loadSyncedData('card_' + tpl.id + '_' + order[i])) || 'null'); } catch (e) { card = null; }
      if (!card || typeof card !== 'object') continue;
      card.id = newId();
      delete card.tuto;
      if (Array.isArray(card.items)) card.items.forEach(function (it) { if (it && typeof it === 'object') it.id = newId(); });
      await PluginAPI.persistDataSynced(JSON.stringify(card), 'card_' + id + '_' + card.id); // les photos restent partagées avec le modèle
      meta.cardOrder.push(card.id);
    }
    var drawing = await PluginAPI.loadSyncedData('draw_' + tpl.id);
    if (drawing) await PluginAPI.persistDataSynced(drawing, 'draw_' + id);
  }
  await PluginAPI.persistDataSynced(JSON.stringify(meta), 'canvas_' + id); // en dernier : Canvas trouve alors les tuiles déjà là
  return id;
}

/* ===== kDrive =====
   Le jeton reste sur cet appareil (setSecret : jamais synchronisé, jamais exporté).
   Les fichiers sont lus depuis kDrive à l'affichage : rien n'est stocké dans Super Productivity. */
var KDRIVE_SECRET = 'kdrive_token';
var KD_API = 'https://api.kdrive.infomaniak.com';

function kdErr(e) { return (e && e.message ? e.message : String(e)).slice(0, 200); }
function blobToDataUrl(blob) {
  return new Promise(function (resolve, reject) {
    var r = new FileReader();
    r.onload = function () { resolve(r.result); };
    r.onerror = function () { reject(r.error); };
    r.readAsDataURL(blob);
  });
}
async function kdAuth() {
  var t = await PluginAPI.getSecret(KDRIVE_SECRET);
  return t ? { Authorization: 'Bearer ' + t } : null;
}
var KD_TIMEOUT_MS = 20000;            // une requête bloquée ne doit pas attendre indéfiniment
var KD_MAX_FILE_BYTES = 25 * 1024 * 1024; // aperçu ou téléchargement : au-delà, fichier chargé en mémoire trop lourd
async function kdFetch(url) {
  var auth = await kdAuth();
  if (!auth) return { ok: false, code: 'no_token', error: T('Aucun jeton kDrive sur cet appareil', 'No kDrive token on this device') };
  var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, KD_TIMEOUT_MS) : null;
  var res;
  try { res = await fetch(url, { headers: auth, signal: ctrl ? ctrl.signal : undefined }); }
  catch (e) {
    if (timer) clearTimeout(timer);
    if (e && e.name === 'AbortError') return { ok: false, code: 'timeout', error: T('kDrive ne répond pas (délai dépassé).', 'kDrive did not respond (timed out).') };
    return { ok: false, code: 'network', error: kdErr(e) };
  }
  if (timer) clearTimeout(timer);
  if (res.status === 401 || res.status === 403) {
    return { ok: false, code: 'auth', status: res.status, error: T('Jeton kDrive refusé ou expiré : enregistre-en un nouveau.', 'kDrive token refused or expired: save a new one.') };
  }
  if (!res.ok) {
    var j = null; try { j = await res.json(); } catch (e2) { /* pas du JSON */ }
    return { ok: false, code: res.status === 404 ? 'not_found' : 'http', status: res.status,
      error: (j && j.error && (j.error.description || j.error.code)) || ('HTTP ' + res.status) };
  }
  return { ok: true, res: res };
}
var isId = function (v) { return /^\d+$/.test(String(v)); };

async function kdriveDrives() {
  var r = await kdFetch(KD_API + '/2/drive/init?no_avatar_default=1&with=drives');
  if (!r.ok) return r;
  var j = await r.res.json();
  var d = j && j.data;
  var list = d && Array.isArray(d.drives) ? d.drives : (Array.isArray(d) ? d : []);
  return { ok: true, drives: list.map(function (x) { return { id: x.id, name: x.name || String(x.id) }; }) };
}

async function kdriveList(driveId, folderId) {
  if (!isId(driveId) || !isId(folderId)) return { ok: false, error: T('Identifiant invalide', 'Invalid identifier') };
  var items = [], cursor = null;
  for (var page = 0; page < 40; page++) {
    var url = KD_API + '/3/drive/' + driveId + '/files/' + folderId + '/files?with=supported_by' +
      (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
    var r = await kdFetch(url);
    if (!r.ok) return r;
    var j = await r.res.json();
    var data = Array.isArray(j.data) ? j.data : (j.data && Array.isArray(j.data.files) ? j.data.files : []);
    data.forEach(function (x) {
      items.push({
        id: x.id, name: x.name, type: x.type, ext: x.extension_type || '', size: x.size || 0, mime: x.mime_type || '',
        modified: x.last_modified_at || 0, thumb: Array.isArray(x.supported_by) && x.supported_by.indexOf('thumbnail') >= 0,
      });
    });
    cursor = j.cursor;
    if (!j.has_more || !cursor) break;
  }
  return { ok: true, items: items };
}

async function kdriveFile(driveId, fileId, kind) {
  if (!isId(driveId) || !isId(fileId) || ['thumbnail', 'preview', 'download'].indexOf(kind) < 0) {
    return { ok: false, error: T('Requête invalide', 'Invalid request') };
  }
  var r = await kdFetch(KD_API + '/2/drive/' + driveId + '/files/' + fileId + '/' + kind);
  if (!r.ok) return r;
  var tooBig = function (size) {
    return { ok: false, code: 'too_large', size: size, error: T('Fichier trop lourd pour être affiché ici (25 Mo au plus) : ouvre-le dans kDrive.', 'File too large to show here (25 MB max): open it in kDrive.') };
  };
  var declared = Number((r.res.headers && r.res.headers.get('content-length')) || 0);
  if (declared > KD_MAX_FILE_BYTES) {
    try { if (r.res.body && r.res.body.cancel) await r.res.body.cancel(); } catch (e) { /* déjà interrompue */ }
    return tooBig(declared);
  }
  var blob = await r.res.blob();
  if (blob.size > KD_MAX_FILE_BYTES) return tooBig(blob.size);
  return { ok: true, dataUrl: await blobToDataUrl(blob), mime: blob.type, size: blob.size };
}

/* ===== Tags automatiques des tâches créées directement dans Super Productivity =====
   Le CRM tient à jour la clé « projectTags » (projet SP → tags du contact, de l'entreprise
   et du service). Une tâche principale créée dans l'un de ces projets reçoit ces tags. */
(function () {
  var hook = (PluginAPI.Hooks && PluginAPI.Hooks.TASK_CREATED) || 'taskCreated';
  try {
    PluginAPI.registerHook(hook, function (payload) {
      var task = payload && payload.task;
      if (!task || task.parentId || !task.projectId) return;
      var taskId = (payload && payload.taskId) || task.id;
      if (!taskId) return;
      setTimeout(function () { applyProjectTags(taskId, task, 0); }, 400);
    });
  } catch (e) { /* hook indisponible */ }
})();
/* On relit la tâche au moment d'écrire : un tag ajouté entre-temps par l'utilisateur est gardé,
   et rien n'est fait si la tâche a été supprimée, est devenue une sous-tâche ou a changé de projet. */
async function applyProjectTags(taskId, initial, attempt) {
  try {
    var map = JSON.parse((await PluginAPI.loadSyncedData('projectTags')) || '{}') || {};
    var want = map[initial.projectId];
    if (!Array.isArray(want) || !want.length) return;
    var task = initial;
    if (typeof PluginAPI.getTasks === 'function') {
      var tasks = (await PluginAPI.getTasks()) || [];
      task = null;
      for (var i = 0; i < tasks.length; i++) if (tasks[i].id === taskId) { task = tasks[i]; break; }
      if (!task) { // pas encore visible : une seule nouvelle tentative
        if (attempt < 1) setTimeout(function () { applyProjectTags(taskId, initial, attempt + 1); }, 1000);
        return;
      }
      if (task.parentId || task.projectId !== initial.projectId) return;
    }
    var tags = await PluginAPI.getAllTags();
    var exists = {};
    tags.forEach(function (t) { exists[t.id] = true; });
    var cur = Array.isArray(task.tagIds) ? task.tagIds.slice() : [];
    var missing = want.filter(function (id) { return exists[id] && cur.indexOf(id) < 0; });
    if (!missing.length) return;
    await PluginAPI.updateTask(taskId, { tagIds: cur.concat(missing) });
  } catch (e) {
    try { console.warn('[Kibellule CRM] tags automatiques non ajoutés', e); } catch (e2) { /* console indisponible */ }
  }
}
