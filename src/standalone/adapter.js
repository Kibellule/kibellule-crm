/* Kozider (Canvas autonome) – adaptateur navigateur.
   Fournit à src/canvas/index.html le même « PluginAPI » que Super Productivity (stockage, langue, thème, messages)
   et répond aux messages normalement traités par src/plugin.js (téléchargements, liens). Chargé avant le reste de la page.
   Les données vont dans IndexedDB : localStorage est limité à environ 5 Mo, trop peu pour des photos. */
(function () {
  'use strict';
  // Noms d'avant « Kozider », à ne pas changer : ce sont eux qui retrouvent les canvas déjà enregistrés dans les navigateurs.
  var DB_NAME = 'kibellule-canvas', STORE = 'data', PREFS = 'kibellule-canvas-prefs', JOURNAL = 'kibellule-canvas-journal-';
  var hooks = {};
  function fire(name, payload) { (hooks[name] || []).forEach(function (f) { try { f(payload); } catch (e) { console.error(e); } }); }

  /* ---------- Préférences de ce navigateur : langue et thème ---------- */
  var prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(PREFS) || '{}') || {}; } catch (e) { prefs = {}; }
  function savePrefs() { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) { /* stockage refusé : réglage valable jusqu'à la fermeture */ } }
  var darkMq = window.matchMedia('(prefers-color-scheme: dark)');
  function language() { return prefs.lang || (/^fr/i.test(navigator.language || '') ? 'fr' : 'en'); }
  function theme() { return prefs.theme || (darkMq.matches ? 'dark' : 'light'); }
  function T(fr, en) { return language() === 'fr' ? fr : en; }

  /* ---------- Stockage ---------- */
  function done(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () { resolve(); };
      tx.onerror = tx.onabort = function () {
        var e = tx.error;
        reject(e && e.name === 'QuotaExceededError'
          ? new Error(T('l’espace réservé à ce site dans le navigateur est plein', 'the browser storage for this site is full')) : e || new Error('IndexedDB'));
      };
    });
  }
  function result(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function openDb() {
    return new Promise(function (resolve, reject) {
      var req;
      try { req = indexedDB.open(DB_NAME, 1); } catch (e) { reject(e); return; }
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { req.result.onversionchange = function () { req.result.close(); }; resolve(req.result); };
      req.onerror = function () { reject(new Error(T('ce navigateur refuse le stockage local (navigation privée ?)', 'this browser refuses local storage (private browsing?)'))); };
    });
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return s.length + ':' + h; }

  /* Journal de fermeture : les écritures IndexedDB lancées pendant la fermeture d'un onglet peuvent être perdues.
     La page note alors dans localStorage (synchrone) ce qui n'était pas encore écrit ; on le reprend ici, sauf si
     la donnée a changé entre-temps (autre onglet). Entrées : [clé, empreinte de l'ancienne valeur, nouvelle valeur]. */
  var tabKey = JOURNAL + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  async function replayJournals(db) {
    var keys = [];
    try { for (var i = 0; i < localStorage.length; i++) if (localStorage.key(i).indexOf(JOURNAL) === 0) keys.push(localStorage.key(i)); } catch (e) { return; }
    for (var j = 0; j < keys.length; j++) {
      var entries = [];
      try { entries = JSON.parse(localStorage.getItem(keys[j])) || []; } catch (e) { /* journal illisible : abandonné */ }
      var tx = db.transaction(STORE, 'readwrite'), st = tx.objectStore(STORE), end = done(tx);
      entries.forEach(function (en) {
        var r = st.get(en[0]);
        r.onsuccess = function () { if (hash(r.result || '') === en[1]) st.put(en[2], en[0]); };
      });
      await end;
      localStorage.removeItem(keys[j]);
    }
  }
  var ready = openDb().then(async function (db) { await replayJournals(db); return db; });
  ready.catch(function () { /* l'erreur est affichée par Canvas au premier chargement */ });

  /* ---------- Plusieurs onglets ouverts : chacun relit les données quand un autre écrit ---------- */
  var channel = null, notifyTimer = null;
  try { channel = new BroadcastChannel(DB_NAME); channel.onmessage = function () { fire('persistedDataChanged'); }; } catch (e) { /* relecture au retour sur l'onglet */ }
  function notifyTabs() {
    if (!channel || notifyTimer) return;
    notifyTimer = setTimeout(function () { notifyTimer = null; channel.postMessage('changed'); }, 300);
  }

  /* ---------- Messages courts en bas de l'écran ---------- */
  function showSnack(s) {
    var box = document.getElementById('kcSnacks');
    if (!box) { box = document.createElement('div'); box.id = 'kcSnacks'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    var el = document.createElement('div');
    el.className = 'kc-snack ' + String(s.type || 'INFO').toLowerCase();
    el.textContent = s.msg;
    box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(function () { el.remove(); }, s.type === 'ERROR' || s.type === 'WARNING' ? 9000 : 4000);
  }

  /* ---------- Téléchargements et liens (rôle de plugin.js) ---------- */
  function cleanFileName(name, fallback) {
    return (String(name || fallback).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim() || fallback).slice(0, 120);
  }
  function download(filename, blob) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }
  function dataUrlBlob(dataUrl) {
    var m = /^data:([^;,]*)[^,]*?(;base64)?,([\s\S]*)$/.exec(String(dataUrl));
    if (!m) throw new Error(T('Contenu invalide', 'Invalid content'));
    var raw = m[2] ? atob(m[3]) : null;
    return new Blob([raw == null ? decodeURIComponent(m[3]) : Uint8Array.from(raw, function (c) { return c.charCodeAt(0); })], { type: m[1] || 'application/octet-stream' });
  }
  function handle(msg) {
    try {
      if (msg.type === 'downloadText') { download(cleanFileName(msg.filename, 'export.txt').replace(/^kibellule-canvas-/, 'kozider-'), new Blob([msg.text], { type: 'text/plain;charset=utf-8' })); return { ok: true }; }
      if (msg.type === 'downloadBinary') { download(cleanFileName(msg.filename, 'fichier'), dataUrlBlob(msg.dataUrl)); return { ok: true }; }
      if (msg.type === 'openUrl' && /^(https?:\/\/|mailto:|tel:)/i.test(String(msg.url || ''))) { window.open(msg.url, '_blank', 'noopener,noreferrer'); return { ok: true }; }
      if (msg.type === 'takePendingOpen') return { ok: true, id: null };
    } catch (e) { return { ok: false, error: e.message }; }
    return { ok: false, error: T('Non disponible dans la version autonome', 'Not available in the standalone version') };
  }
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.source !== window || !d || d.type !== 'PLUGIN_MESSAGE') return;
    window.postMessage({ type: 'PLUGIN_MESSAGE_RESPONSE', messageId: d.messageId, result: handle(d.message || {}) }, '*');
  });

  window.PluginAPI = {
    // « web » : Canvas n'essaie pas de lire kDrive et n'affiche que le lien des tuiles kDrive importées
    cfg: { platform: 'web', get theme() { return theme(); } },
    Hooks: { PERSISTED_DATA_CHANGED: 'persistedDataChanged', LANGUAGE_CHANGE: 'languageChange' },
    registerHook: function (name, f) { (hooks[name] = hooks[name] || []).push(f); },
    getCurrentLanguage: async function () { return language(); },
    loadSyncedData: async function (key) {
      var db = await ready, v = await result(db.transaction(STORE).objectStore(STORE).get(key));
      return v == null ? null : v;
    },
    persistDataSynced: async function (value, key) {
      var db = await ready, tx = db.transaction(STORE, 'readwrite'), end = done(tx);
      tx.objectStore(STORE).put(value, key);
      await end;
      notifyTabs();
    },
    listSyncedDataKeys: async function (prefix) {
      var db = await ready;
      return result(db.transaction(STORE).objectStore(STORE).getAllKeys(prefix ? IDBKeyRange.bound(prefix, prefix + '\uffff') : null));
    },
    // pas de tags ni de projets ici : les liens d'une sauvegarde importée sont gardés tels quels
    getAllTags: async function () { return []; },
    getAllProjects: async function () { return []; },
    showSnack: showSnack,
  };

  /* Utilisé par src/standalone/inside.js */
  window.KibelluleStandalone = {
    prefs: prefs,
    language: language,
    setLanguage: function (v) { prefs.lang = v; savePrefs(); fire('languageChange', { code: v }); },
    setTheme: function (v) { prefs.theme = v; savePrefs(); },
    onSystemTheme: function (f) { darkMq.addEventListener('change', f); },
    hash: hash,
    /* renvoie false si le navigateur n'a pas pu garder le journal */
    writeJournal: function (entries) {
      try { if (entries.length) localStorage.setItem(tabKey, JSON.stringify(entries)); else localStorage.removeItem(tabKey); return true; }
      catch (e) { return !entries.length; }
    },
  };
  // demande au navigateur de ne pas effacer ces données quand il manque de place
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) { /* non pris en charge */ }
})();
