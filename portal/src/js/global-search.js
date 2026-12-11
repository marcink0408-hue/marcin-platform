/**
 * MARCIN PLATFORM – Globalna wyszukiwarka ekosystemu
 *
 * Rozszerzalny mechanizm dostawców wyszukiwania. Każda aplikacja może
 * udostępnić własny adapter wyszukiwania. Wyniki są prezentowane w
 * jednolitym formacie z możliwością przejścia do właściwego miejsca.
 *
 * Zasady:
 *   - Nie pokazuje fikcyjnych wyników
 *   - Jeśli aplikacja nie ma adaptera wyszukiwania, nie symuluje przeszukiwania
 *   - Adaptery są rejestrowane przez MARCIN_GLOBAL_SEARCH.registerProvider()
 */

const MARCIN_GLOBAL_SEARCH = (function () {
  'use strict';

  const state = {
    input: null,
    resultsContainer: null,
    clearBtn: null,
    providers: new Map(),
    isOpen: false,
    debounceTimer: null,
  };

  class SearchProvider {
    constructor(appId, appName) {
      this.appId = appId;
      this.appName = appName;
    }
    async search(query) {
      return [];
    }
    isAvailable() {
      return false;
    }
  }

  function init(options = {}) {
    state.input = document.getElementById('globalSearch');
    state.resultsContainer = document.getElementById('searchResults');
    state.clearBtn = document.getElementById('searchClear');

    if (!state.input) {
      console.warn('[MARCIN_GLOBAL_SEARCH] Pole wyszukiwania nie znalezione w DOM');
      return false;
    }

    if (!state.resultsContainer) {
      state.resultsContainer = document.createElement('div');
      state.resultsContainer.id = 'searchResults';
      state.resultsContainer.className = 'search-results';
      state.input.parentNode.appendChild(state.resultsContainer);
    }

    setupEvents();
    return true;
  }

  function setupEvents() {
    if (!state.input) return;

    state.input.addEventListener('input', (e) => {
      const q = e.target.value.trim();
      if (!q) {
        hideResults();
        if (state.clearBtn) state.clearBtn.style.display = 'none';
        return;
      }
      if (state.clearBtn) state.clearBtn.style.display = 'block';

      clearTimeout(state.debounceTimer);
      state.debounceTimer = setTimeout(() => {
        performSearch(q);
      }, 150);
    });

    state.input.addEventListener('focus', () => {
      if (state.input.value.trim()) {
        showResults();
      }
    });

    state.input.addEventListener('blur', () => {
      setTimeout(() => hideResults(), 200);
    });

    if (state.clearBtn) {
      state.clearBtn.addEventListener('click', () => {
        state.input.value = '';
        state.clearBtn.style.display = 'none';
        hideResults();
        state.input.focus();
      });
    }

    document.addEventListener('click', (e) => {
      if (
        state.resultsContainer &&
        !state.resultsContainer.contains(e.target) &&
        e.target !== state.input
      ) {
        hideResults();
      }
    });

    state.input.addEventListener('keydown', (e) => {
      if (!state.isOpen) return;
      const items = state.resultsContainer.querySelectorAll('.search-result-item');
      const active = state.resultsContainer.querySelector('.search-result-item.active');
      let index = Array.from(items).indexOf(active);

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        index = (index + 1) % items.length;
        setActiveItem(items[index]);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        index = (index - 1 + items.length) % items.length;
        setActiveItem(items[index]);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (active) {
          active.click();
        }
      }
    });
  }

  function registerProvider(provider) {
    if (!provider || !provider.appId) {
      console.warn('[MARCIN_GLOBAL_SEARCH] Provider musi mieć appId');
      return;
    }
    state.providers.set(provider.appId, provider);
    console.log(`[MARCIN_GLOBAL_SEARCH] Zarejestrowano providera: ${provider.appName}`);
  }

  function getProvider(appId) {
    return state.providers.get(appId) || null;
  }

  function getAllProviders() {
    return Array.from(state.providers.values());
  }

  function getAvailableProviders() {
    return getAllProviders().filter((p) => p.isAvailable && p.isAvailable());
  }

  async function performSearch(query) {
    const availableProviders = getAvailableProviders();
    const allResults = [];

    for (const provider of availableProviders) {
      try {
        const results = await provider.search(query);
        results.forEach((r) => {
          r.appId = provider.appId;
          r.appName = provider.appName;
          allResults.push(r);
        });
      } catch (e) {
        console.warn(`[MARCIN_GLOBAL_SEARCH] Błąd providera ${provider.appName}:`, e.message);
      }
    }

    if (typeof MARCIN_REGISTRY !== 'undefined') {
      const registryApps = MARCIN_REGISTRY.getVisible();
      const qLower = query.toLowerCase();
      registryApps.forEach((app) => {
        const match =
          app.title.toLowerCase().includes(qLower) ||
          (app.desc && app.desc.toLowerCase().includes(qLower));
        if (match && !allResults.some((r) => r.appId === app.id)) {
          allResults.push({
            title: app.title,
            description: app.desc || '',
            url: app.url,
            appId: app.id,
            appName: app.title,
            icon: app.icon,
            source: 'Rejestr aplikacji',
          });
        }
      });
    }

    renderResults(allResults, query);
  }

  function renderResults(results, query) {
    if (!state.resultsContainer) return;

    if (results.length === 0) {
      state.resultsContainer.innerHTML =
        '<div class="search-result-item search-empty">Brak wyników dla: "' +
        escapeHtml(query) +
        '"</div>';
      showResults();
      return;
    }

    let html = '';
    results.forEach((r) => {
      html +=
        '<a href="' +
        escapeHtml(r.url || '#') +
        '" class="search-result-item" target="_blank" rel="noopener noreferrer">' +
        '<div class="search-result-info">' +
        '<div class="search-result-title">' +
        escapeHtml(r.title) +
        '</div>' +
        '<div class="search-result-app">' +
        (r.appName || '') +
        (r.source ? ' • ' + r.source : '') +
        '</div>' +
        '<div class="search-result-desc">' +
        escapeHtml(r.description || '') +
        '</div>' +
        '</div>' +
        '<div class="search-result-icon">' +
        (r.icon || '🔗') +
        '</div>' +
        '</a>';
    });

    state.resultsContainer.innerHTML = html;
    showResults();
  }

  function showResults() {
    if (!state.resultsContainer) return;
    state.resultsContainer.classList.add('open');
    state.isOpen = true;
  }

  function hideResults() {
    if (!state.resultsContainer) return;
    state.resultsContainer.classList.remove('open');
    state.isOpen = false;
  }

  function setActiveItem(item) {
    const items = state.resultsContainer.querySelectorAll('.search-result-item');
    items.forEach((i) => i.classList.remove('active'));
    if (item) item.classList.add('active');
    item.scrollIntoView({ block: 'nearest' });
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  return {
    init,
    registerProvider,
    getProvider,
    getAllProviders,
    getAvailableProviders,
    performSearch,
    SearchProvider,
  };
})();