
  /* ================= Écran tactile (version autonome) ================= */
  const phone = () => window.innerWidth <= 720;
  /* Deux doigts : zoomer et déplacer la vue, même sur une tuile ou pendant un dessin. Écouté sur le document, avant
     les gestes à un doigt de Canvas, qui sont interrompus quand le second doigt se pose. */
  const fingers = new Map();
  let pinch = null, tilePan = null;
  const twoFingers = () => {
    const [a, b] = [...fingers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
  };
  function startPinch() {
    if (ddrag && ddrag.mode === 'draw') { ddrag = null; renderDrawSel(); } // tracé à peine commencé : abandonné
    else if (ddrag && (ddrag.mode === 'text' || ddrag.mode === 'band')) { ddrag = null; renderDrawSel(); }
    else endDrawDrag();
    if (drag) { drag.img = null; endDrag(); }
    tilePan = null;
    pinch = twoFingers();
  }
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    if (e.isPrimary) { fingers.clear(); pinch = null; } // un doigt dont la fin n'a pas été signalée
    if (!e.target.closest('#viewport') || e.target.closest('#drawBar') || !cur()) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) startPinch();
    if (fingers.size > 1) { e.stopPropagation(); return; }
    drawBar.classList.add('kc-fold'); // les réglages du dessin laissent la place ; toucher l'outil les rouvre
    // un doigt sur le contenu d'une tuile : la vue suit le doigt, comme sur le fond (un contenu trop long défile en hauteur)
    const body = dtool === 'pointer' && e.target.closest('.card-body');
    if (body && !e.target.closest('textarea, .grip, img.shot, .img-wrap img') && e.target !== document.activeElement) {
      const v = cur().view;
      tilePan = { sx: e.clientX, sy: e.clientY, ox: v.x, oy: v.y, on: false, scrolls: body.scrollHeight > body.clientHeight + 12 };
    }
  }, true);
  document.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    f.x = e.clientX; f.y = e.clientY;
    if (pinch) {
      e.stopPropagation();
      if (fingers.size < 2) return;
      const n = twoFingers(), r = viewport.getBoundingClientRect(), v = cur().view;
      v.x += n.x - pinch.x; v.y += n.y - pinch.y;
      zoomAt(n.d / pinch.d, n.x - r.left, n.y - r.top);
      pinch = n;
    } else if (tilePan) {
      const dx = e.clientX - tilePan.sx, dy = e.clientY - tilePan.sy;
      if (!tilePan.on && Math.hypot(dx, dy) > 8) {
        if (tilePan.scrolls && Math.abs(dy) >= Math.abs(dx)) { tilePan = null; return; }
        tilePan.on = true;
      }
      if (tilePan.on) { const v = cur().view; v.x = tilePan.ox + dx; v.y = tilePan.oy + dy; applyView(); }
    }
  }, true);
  const fingerUp = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (pinch) {
      e.stopPropagation();
      suppressClickUntil = Date.now() + 300;
      if (!fingers.size) pinch = null; // le doigt qui reste ne déplace rien : pas de saut de la vue
    }
    if (tilePan && tilePan.on) { suppressClickUntil = Date.now() + 300; scheduleSave(null, true); }
    tilePan = null;
  };
  document.addEventListener('pointerup', fingerUp, true);
  document.addEventListener('pointercancel', fingerUp, true);
  // le navigateur ne doit ni défiler ni zoomer la page pendant ces gestes
  viewport.addEventListener('touchmove', (e) => { if (e.cancelable && (pinch || e.touches.length > 1 || (tilePan && tilePan.on))) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari
  drawBar.addEventListener('pointerdown', (e) => { if (e.target.closest('.db-tools')) drawBar.classList.remove('kc-fold'); }, true);
  $('#btnDraw').addEventListener('click', () => drawBar.classList.remove('kc-fold'), true);

  /* ---------- Liste des canvas : tiroir sur téléphone ---------- */
  const sideOpen = () => phone() && !$('#side').classList.contains('mobile-hidden');
  let sideTouched = false;
  document.addEventListener('pointerdown', (e) => {
    sideTouched = e.pointerType === 'touch';
    if (!sideOpen() || !e.target.closest('#main')) return;
    e.preventDefault(); e.stopPropagation();
    fingers.clear();
    $('#side').classList.add('mobile-hidden');
    const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
    document.addEventListener('click', stop, { capture: true, once: true }); // ce toucher ferme la liste, rien d'autre
    setTimeout(() => document.removeEventListener('click', stop, true), 400);
  }, true);
  $('#btnCompact').addEventListener('click', (e) => {
    if (!phone() || $('#side').classList.contains('compact')) return;
    e.stopImmediatePropagation();
    $('#side').classList.add('mobile-hidden');
  }, true);
  // appui long : il sert à déplacer le canvas ; le menu s'ouvre avec ⋯
  $('#side').addEventListener('contextmenu', (e) => { if (sideTouched && e.target.closest('#canvasList')) { e.preventDefault(); e.stopPropagation(); } }, true);

  /* ---------- Clavier de l'écran ---------- */
  const vv = window.visualViewport;
  function fitKeyboard() {
    if (!vv || Math.abs(vv.scale - 1) > 0.01) return;
    document.documentElement.style.setProperty('--kc-h', Math.round(vv.height) + 'px');
    window.scrollTo(0, 0);
    showEdited();
  }
  function showEdited() { // la tuile en cours de saisie reste visible au-dessus du clavier
    const el = document.activeElement;
    if (!cur() || !el || !el.matches('.card textarea, .card input[type="text"]')) return;
    const r = (el.matches('textarea') ? el.closest('.card') : el).getBoundingClientRect(), top = 64, bottom = vv.height - 66;
    const dy = r.top < top || r.height > bottom - top ? top - r.top : Math.min(0, bottom - r.bottom);
    if (Math.abs(dy) < 2) return;
    cur().view.y += dy;
    applyView(); scheduleSave(null, true);
  }
  if (vv && window.matchMedia('(pointer: coarse)').matches) {
    vv.addEventListener('resize', fitKeyboard);
    document.addEventListener('focusin', () => setTimeout(showEdited, 350));
    fitKeyboard();
  }
