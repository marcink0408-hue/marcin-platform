/**
 * MARCIN PLATFORM – Logika pierścienia 3D (centralna nawigacja pulpitowa)
 *
 * Odpowiada za:
 * - generowanie segmentów pierścienia z MARCIN_REGISTRY (dynamiczna liczba),
 * - pozycjonowanie segmentów wokół koła (równomierny rozkład kątów),
 * - obrót pierścienia (przeciąganie myszą / dotykiem),
 * - wybór aplikacji i tryb "split" (rozdzielanie segmentów),
 * - płynne przejście do wybranej aplikacji (otwarcie URL),
 * - fallback do siatki kafelków gdy renderowanie 3D jest niedostępne.
 *
 * Wszystko działa w czystym Vanilla JS – brak zależności zewnętrznych.
 */

const MARCIN_RING3D = (function () {
  'use strict';

  const CONFIG = {
    radius: 9,
    rotationSpeed: 0.15,
    autoRotate: false,
    splitZ: 14,
  };

  let state = {
    container: null,
    ring: null,
    core: null,
    openBtn: null,
    fallback: null,
    apps: [],
    currentAngle: 0,
    targetAngle: 0,
    isDragging: false,
    startAngle: 0,
    startX: 0,
    selectedId: null,
    splitMode: false,
    animationFrame: null,
    useFallback: false,
  };

  function init(options = {}) {
    state.container = document.getElementById('ringContainer');
    state.ring = document.getElementById('ring3d');
    state.core = document.getElementById('ringCore');
    state.openBtn = document.getElementById('ringOpenBtn');
    state.fallback = document.getElementById('ringFallback');

    if (!state.container || !state.ring) {
      console.warn('[MARCIN_RING3D] Kontener lub pierścień nie znaleziony w DOM');
      return false;
    }

    if (typeof MARCIN_REGISTRY !== 'undefined') {
      state.apps = MARCIN_REGISTRY.getVisible();
    } else {
      state.apps = [];
    }

    state.useFallback = !supportsCSS3D();

    if (state.useFallback) {
      state.container.classList.add('hidden');
      state.fallback.classList.remove('hidden');
      renderFallback();
      setupFallbackEvents();
      return true;
    }

    state.container.classList.remove('hidden');
    state.fallback.classList.add('hidden');

    renderRing();
    setupRingEvents();
    animate();

    return true;
  }

  function supportsCSS3D() {
    const el = document.createElement('div');
    const props = ['perspective', 'webkitPerspective', 'MozPerspective'];
    return props.some((p) => p in el.style);
  }

  function renderRing() {
    const apps = state.apps;
    const count = apps.length;
    if (count === 0) return;

    const existing = state.ring.querySelectorAll('.ring-segment');
    existing.forEach((el) => el.remove());
    const btn = state.ring.querySelector('.ring-open-btn');
    if (btn) btn.remove();

    const angleStep = (2 * Math.PI) / count;

    apps.forEach((app, i) => {
      const angle = i * angleStep;
      const segment = document.createElement('div');
      segment.className = 'ring-segment';
      segment.setAttribute('role', 'button');
      segment.setAttribute('aria-label', app.title);
      segment.tabIndex = 0;
      segment.dataset.appId = app.id;

      const rotateY = (angle * 180) / Math.PI;
      segment.style.transform = `translateX(-50%) translateY(-50%) rotateY(${rotateY}deg)`;

      segment.innerHTML =
        '<div class="ring-segment-face">' +
        '  <div class="ring-segment-icon">' + escapeHtml(app.icon) + '</div>' +
        '  <div class="ring-segment-title">' + escapeHtml(app.title) + '</div>' +
        '</div>' +
        '<div class="ring-segment-accent" style="border-color:' + escapeHtml(app.color) + ';"></div>';

      state.ring.appendChild(segment);

      segment.addEventListener('click', () => selectApp(app.id));
      segment.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') selectApp(app.id);
      });
    });

    const openBtn = document.createElement('button');
    openBtn.className = 'ring-open-btn';
    openBtn.type = 'button';
    openBtn.textContent = 'Otwórz aplikację';
    openBtn.setAttribute('aria-label', 'Otwórz wybraną aplikację');
    openBtn.addEventListener('click', openSelectedApp);
    state.ring.appendChild(openBtn);
    state.openBtn = openBtn;

    updateRingTransform();
  }

  function renderFallback() {
    const apps = state.apps;
    if (!state.fallback || apps.length === 0) return;
    state.fallback.innerHTML = '';

    apps.forEach((app) => {
      const tile = document.createElement('a');
      tile.className = 'app-tile';
      tile.href = app.url;
      tile.target = '_blank';
      tile.rel = 'noopener noreferrer';
      tile.setAttribute('aria-label', app.title);
      tile.innerHTML =
        '<div class="icon" aria-hidden="true">' + escapeHtml(app.icon) + '</div>' +
        '<div class="title">' + escapeHtml(app.title) + '</div>' +
        '<div class="desc">' + escapeHtml(app.desc) + '</div>';
      state.fallback.appendChild(tile);
    });
  }

  function setupFallbackEvents() {
    // Brak zdarzeń – kafelki są zwykłymi linkami (<a>)
  }

  function setupRingEvents() {
    const ring = state.ring;

    ring.addEventListener('mousedown', onDragStart);
    window.addEventListener('mousemove', onDragMove);
    window.addEventListener('mouseup', onDragEnd);

    ring.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);

    ring.addEventListener('wheel', onWheel, { passive: false });

    ring.addEventListener('keydown', onRingKeyDown);
  }

  function onDragStart(e) {
    if (state.splitMode) return;
    state.isDragging = true;
    state.startAngle = state.currentAngle;
    state.startX = e.clientX;
    state.container.style.cursor = 'grabbing';
  }

  function onDragMove(e) {
    if (!state.isDragging) return;
    const dx = e.clientX - state.startX;
    state.targetAngle = state.startAngle + dx * CONFIG.rotationSpeed;
    updateRingTransform();
  }

  function onDragEnd() {
    state.isDragging = false;
    state.container.style.cursor = 'grab';
  }

  function onTouchStart(e) {
    if (state.splitMode) return;
    state.isDragging = true;
    state.startAngle = state.currentAngle;
    state.startX = e.touches[0].clientX;
    state.container.style.cursor = 'grabbing';
  }

  function onTouchMove(e) {
    if (!state.isDragging) return;
    const dx = e.touches[0].clientX - state.startX;
    state.targetAngle = state.startAngle + dx * CONFIG.rotationSpeed;
    updateRingTransform();
    e.preventDefault();
  }

  function onTouchEnd() {
    state.isDragging = false;
    state.container.style.cursor = 'grab';
  }

  function onWheel(e) {
    e.preventDefault();
    state.targetAngle += e.deltaY * 0.005;
    updateRingTransform();
  }

  function onRingKeyDown(e) {
    if (state.splitMode) return;
    const step = 0.2;
    if (e.key === 'ArrowLeft') {
      state.targetAngle -= step;
      updateRingTransform();
    } else if (e.key === 'ArrowRight') {
      state.targetAngle += step;
      updateRingTransform();
    }
  }

  function animate() {
    if (!state.isDragging) {
      state.currentAngle += (state.targetAngle - state.currentAngle) * 0.1;
      updateRingTransform();
    }
    state.animationFrame = requestAnimationFrame(animate);
  }

  function updateRingTransform() {
    if (!state.ring) return;
    state.ring.style.transform = `rotateY(${-state.currentAngle}rad)`;
  }

  function selectApp(appId) {
    const app = MARCIN_REGISTRY ? MARCIN_REGISTRY.get(appId) : null;
    if (!app) return;

    state.selectedId = appId;

    const segments = state.ring.querySelectorAll('.ring-segment');
    segments.forEach((seg) => {
      seg.classList.toggle('active', seg.dataset.appId === appId);
    });

    state.splitMode = true;
    state.container.classList.add('split');

    if (state.openBtn) {
      state.openBtn.textContent = 'Otwórz ' + escapeHtml(app.title);
      state.openBtn.style.opacity = '1';
      state.openBtn.style.pointerEvents = 'auto';
    }

    if (state.openBtn) state.openBtn.focus();
  }

  function openSelectedApp() {
    if (!state.selectedId) return;
    const app = MARCIN_REGISTRY ? MARCIN_REGISTRY.get(state.selectedId) : null;
    if (!app || !app.url) return;

    window.open(app.url, '_blank', 'noopener,noreferrer');

    setTimeout(resetRing, 600);
  }

  function resetRing() {
    state.selectedId = null;
    state.splitMode = false;
    state.container.classList.remove('split');

    const segments = state.ring.querySelectorAll('.ring-segment');
    segments.forEach((seg) => seg.classList.remove('active'));

    if (state.openBtn) {
      state.openBtn.style.opacity = '0';
      state.openBtn.style.pointerEvents = 'none';
    }
  }

  function addAppSegment(app) {
    state.apps.push(app);
    renderRing();
  }

  function removeAppSegment(appId) {
    state.apps = state.apps.filter((a) => a.id !== appId);
    if (state.selectedId === appId) resetRing();
    renderRing();
  }

  function refresh() {
    if (typeof MARCIN_REGISTRY !== 'undefined') {
      state.apps = MARCIN_REGISTRY.getVisible();
    }
    renderRing();
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  return {
    init,
    addAppSegment,
    removeAppSegment,
    refresh,
    selectApp,
    openSelectedApp,
    resetRing,
  };
})();