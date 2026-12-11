/**
 * MARCIN PLATFORM – Centrum powiadomień
 *
 * Wspólny mechanizm prezentowania powiadomień z aplikacji.
 * Nie wymyśla powiadomień – jeśli aplikacja nie ma adaptera powiadomień,
 * integracja jest oznaczana jako niepodłączona.
 */

const MARCIN_NOTIFICATIONS = (function () {
  'use strict';

  const state = {
    btn: null,
    badge: null,
    panel: null,
    list: null,
    toggleBtn: null,
    closeBtn: null,
    markAllBtn: null,
    isOpen: false,
    notifications: [],
    adapters: new Map(),
    unreadCount: 0,
  };

  function init(options = {}) {
    state.btn = document.getElementById('notificationsBtn');
    state.badge = document.getElementById('notificationsBadge');
    state.panel = document.getElementById('notificationsPanel');
    state.list = document.getElementById('notificationsList');
    state.toggleBtn = document.getElementById('notificationsToggle');
    state.closeBtn = document.getElementById('notificationsClose');
    state.markAllBtn = document.getElementById('notificationsMarkAll');

    if (!state.btn && !state.toggleBtn) {
      console.warn('[MARCIN_NOTIFICATIONS] Przycisk powiadomień nie znaleziony w DOM');
      return false;
    }

    if (!state.panel) {
      createPanel();
    }

    setupEvents();
    return true;
  }

  function createPanel() {
    const panel = document.createElement('div');
    panel.id = 'notificationsPanel';
    panel.className = 'notifications-panel hidden';
    panel.setAttribute('aria-label', 'Powiadomienia');
    panel.innerHTML =
      '<div class="notifications-header">' +
      '<h3>Powiadomienia</h3>' +
      '<button type="button" id="notificationsClose" class="btn btn-ghost btn-sm" aria-label="Zamknij">✕</button>' +
      '</div>' +
      '<div class="notifications-body">' +
      '<div class="notifications-empty" id="notificationsEmpty" style="display:none;">' +
      '<div class="empty-icon">🔔</div>' +
      '<div>Brak powiadomień</div>' +
      '</div>' +
      '<div class="notifications-list" id="notificationsList"></div>' +
      '</div>' +
      '<div class="notifications-footer">' +
      '<button type="button" id="notificationsMarkAll" class="btn btn-ghost btn-sm">Oznacz wszystkie jako przeczytane</button>' +
      '</div>';

    document.body.appendChild(panel);
    state.panel = panel;
    state.list = document.getElementById('notificationsList');
    state.closeBtn = document.getElementById('notificationsClose');
    state.markAllBtn = document.getElementById('notificationsMarkAll');
  }

  function setupEvents() {
    const trigger = state.btn || state.toggleBtn;
    if (trigger) {
      trigger.addEventListener('click', togglePanel);
    }
    if (state.closeBtn) {
      state.closeBtn.addEventListener('click', closePanel);
    }
    if (state.markAllBtn) {
      state.markAllBtn.addEventListener('click', markAllAsRead);
    }

    document.addEventListener('click', (e) => {
      if (state.isOpen && state.panel && !state.panel.contains(e.target) && !trigger.contains(e.target)) {
        closePanel();
      }
    });
  }

  function togglePanel() {
    if (state.isOpen) {
      closePanel();
    } else {
      openPanel();
    }
  }

  function openPanel() {
    state.isOpen = true;
    if (state.panel) state.panel.classList.remove('hidden');
    render();
  }

  function closePanel() {
    state.isOpen = false;
    if (state.panel) state.panel.classList.add('hidden');
  }

  function registerAdapter(adapter) {
    if (!adapter || !adapter.appId) {
      console.warn('[MARCIN_NOTIFICATIONS] Adapter musi mieć appId');
      return;
    }
    state.adapters.set(adapter.appId, adapter);
    console.log(`[MARCIN_NOTIFICATIONS] Zarejestrowano adapter: ${adapter.appName}`);
  }

  function addNotification(notif) {
    state.notifications.push({
      id: notif.id || Date.now().toString(),
      title: notif.title,
      content: notif.content || '',
      date: notif.date || new Date().toISOString(),
      url: notif.url || '#',
      appId: notif.appId || null,
      appName: notif.appName || 'System',
      read: notif.read !== false,
      ...notif,
    });
    updateUnreadCount();
    render();
    updateBadge();
  }

  async function loadFromAdapters() {
    state.notifications = [];
    for (const [appId, adapter] of state.adapters) {
      if (adapter.isAvailable && adapter.isAvailable()) {
        try {
          const notifs = await adapter.fetchNotifications();
          notifs.forEach((n) => {
            n.appId = appId;
            n.appName = adapter.appName || n.appName;
            state.notifications.push(n);
          });
        } catch (e) {
          console.warn(`[MARCIN_NOTIFICATIONS] Błąd adaptera ${adapter.appName}:`, e.message);
        }
      }
    }
    updateUnreadCount();
    render();
    updateBadge();
  }

  function markAsRead(id) {
    const notif = state.notifications.find((n) => n.id === id);
    if (notif) {
      notif.read = true;
      updateUnreadCount();
      render();
      updateBadge();
    }
  }

  function markAllAsRead() {
    state.notifications.forEach((n) => (n.read = true));
    updateUnreadCount();
    render();
    updateBadge();
  }

  function deleteNotification(id) {
    state.notifications = state.notifications.filter((n) => n.id !== id);
    updateUnreadCount();
    render();
    updateBadge();
  }

  function updateUnreadCount() {
    state.unreadCount = state.notifications.filter((n) => !n.read).length;
  }

  function updateBadge() {
    if (!state.badge) return;
    if (state.unreadCount > 0) {
      state.badge.textContent = state.unreadCount;
      state.badge.style.display = 'inline';
    } else {
      state.badge.style.display = 'none';
    }
  }

  function render() {
    if (!state.list) return;

    if (state.notifications.length === 0) {
      const empty = document.getElementById('notificationsEmpty');
      if (empty) empty.style.display = 'block';
      state.list.innerHTML = '';
      return;
    }

    const empty = document.getElementById('notificationsEmpty');
    if (empty) empty.style.display = 'none';

    const sorted = [...state.notifications].sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );

    state.list.innerHTML = sorted
      .map(
        (n) => `
      <div class="notification-item${n.read ? '' : ' unread'}" onclick="MARCIN_NOTIFICATIONS.itemClick('${n.id}')">
        <div class="notification-content">
          <div class="notification-title">${escapeHtml(n.title)}</div>
          <div class="notification-meta">
            <span class="notification-source">${escapeHtml(n.appName)}</span>
            <span class="notification-date">${formatDate(n.date)}</span>
          </div>
          <div class="notification-text">${escapeHtml(n.content)}</div>
        </div>
        <div class="notification-actions">
          ${!n.read ? '<span class="notification-dot"></span>' : ''}
          <button type="button" class="btn btn-ghost btn-sm" onclick="event.stopPropagation(); MARCIN_NOTIFICATIONS.markAsRead('${n.id}')" aria-label="Oznacz jako przeczytane">✓</button>
          ${n.url ? '<button type="button" class="btn btn-ghost btn-sm" onclick="event.stopPropagation(); window.open(\'' + escapeHtml(n.url) + '\', \'_blank\')" aria-label="Otwórz aplikację">→</button>' : ''}
        </div>
      </div>
    `
      )
      .join('');
  }

  function itemClick(id) {
    markAsRead(id);
    closePanel();
  }

  function formatDate(isoString) {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('pl-PL', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return isoString;
    }
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  return {
    init,
    togglePanel,
    openPanel,
    closePanel,
    isOpen: () => state.isOpen,
    registerAdapter,
    addNotification,
    loadFromAdapters,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getUnreadCount: () => state.unreadCount,
    getNotifications: () => state.notifications,
  };
})();