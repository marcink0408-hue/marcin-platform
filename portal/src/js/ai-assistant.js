/**
 * MARCIN PLATFORM – Centralny asystent AI
 *
 * Architektura modułowa z rozdzieleniem odpowiedzialności:
 *   - Interfejs rozmowy (UI panelu czatu)
 *   - Zarządzanie kontekstem (kontekst aplikacji, sesja, historia)
 *   - Historia rozmów (przechowywanie w pamięci sesji)
 *   - Dostawca modelu AI (abstrakcja, wymienny bez zmiany UI)
 *   - Integracje z aplikacjami (adaptery, interfejs integracyjny)
 *
 * Zasady:
 *   - Nie ma fikcyjnych endpointów ani sztucznie symulowanych funkcji
 *   - Nie ma kluczy API w kodzie frontendowym
 *   - Dostawca modelu jest wymienny (interfejs AIModelProvider)
 *   - Integracje z aplikacjami przez adaptery (interfejs AppAdapter)
 *   - Asystent uzyskuje dostęp do danych aplikacji tylko przez zaimplementowane adaptery
 *   - Brak płatnych usług, brak subskrypcji
 */

const MARCIN_AI_ASSISTANT = (function () {
  'use strict';

  const state = {
    container: null,
    panel: null,
    toggleBtn: null,
    messagesContainer: null,
    input: null,
    sendBtn: null,
    newChatBtn: null,
    closeBtn: null,
    isOpen: false,
    isLoading: false,
    currentAppContext: null,
    conversationId: null,
    messages: [],
    provider: null,
    adapters: new Map(),
    errorMsg: null,
  };

  class AIModelProvider {
    constructor(name) {
      this.name = name;
    }
    async generateResponse(messages, context) {
      throw new Error('Metoda generateResponse musi zostać zaimplementowana przez dostawcę');
    }
    isAvailable() {
      return false;
    }
  }

  class DemoProvider extends AIModelProvider {
    constructor() {
      super('Demo (brak skonfigurowanego dostawcy)');
    }
    isAvailable() {
      return false;
    }
    async generateResponse(messages, context) {
      const lastUserMsg = messages[messages.length - 1];
      return `Asystent AI nie jest jeszcze skonfigurowany.

Otrzymano pytanie: "${lastUserMsg.content}"

Aby asystent mógł odpowiadać na pytania, należy:
1. Wdrożyć backend AI (np. lokalny model LLM lub bezpłatne API open-source)
2. Zaimplementować klasę dziedziczącą po AIModelProvider
3. Zarejestrować dostawcę przez MARCIN_AI_ASSISTANT.setProvider()

Obecnie asystent działa jako szkielet architektoniczny – interfejs, kontekst,
historia i adaptery są gotowe, ale brak rzeczywistego dostawcy modelu.

Dostępne aplikacje w rejestrze: ${context.apps
        .map((a) => a.title)
        .join(', ')}

Bieżący kontekst aplikacji: ${context.currentApp ? context.currentApp.title : 'brak'}`;
    }
  }

  class AppAdapter {
    constructor(appId, appName) {
      this.appId = appId;
      this.appName = appName;
    }
    async search(query) {
      return [];
    }
    async fetchContext(query, context) {
      return null;
    }
    async fetchNotifications() {
      return [];
    }
    isAvailable() {
      return false;
    }
  }

  function init(options = {}) {
    state.container = document.getElementById('aiAssistantContainer');
    state.panel = document.getElementById('aiAssistantPanel');
    state.toggleBtn = document.getElementById('aiAssistantToggle');
    state.messagesContainer = document.getElementById('aiMessages');
    state.input = document.getElementById('aiInput');
    state.sendBtn = document.getElementById('aiSendBtn');
    state.newChatBtn = document.getElementById('aiNewChat');
    state.closeBtn = document.getElementById('aiCloseBtn');
    state.errorMsg = document.getElementById('aiErrorMsg');

    if (!state.container || !state.panel) {
      console.warn('[MARCIN_AI_ASSISTANT] Kontener asystenta nie znaleziony w DOM');
      return false;
    }

    state.provider = new DemoProvider();
    setupEvents();
    return true;
  }

  function setupEvents() {
    if (!state.toggleBtn || !state.panel) return;
    state.toggleBtn.addEventListener('click', togglePanel);
    if (state.closeBtn) {
      state.closeBtn.addEventListener('click', closePanel);
    }
    if (state.newChatBtn) {
      state.newChatBtn.addEventListener('click', startNewConversation);
    }
    if (state.sendBtn) {
      state.sendBtn.addEventListener('click', sendMessage);
    }
    if (state.input) {
      state.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendMessage();
        }
      });
      state.input.addEventListener('input', () => {
        state.input.style.height = 'auto';
        state.input.style.height = state.input.scrollHeight + 'px';
      });
    }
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
    state.panel.classList.add('open');
    if (state.toggleBtn) state.toggleBtn.setAttribute('aria-expanded', 'true');
    if (state.input) state.input.focus();
    renderMessages();
    scrollToBottom();
  }

  function closePanel() {
    state.isOpen = false;
    state.panel.classList.remove('open');
    if (state.toggleBtn) state.toggleBtn.setAttribute('aria-expanded', 'false');
  }

  function setAppContext(appContext) {
    state.currentAppContext = appContext;
    console.log('[MARCIN_AI_ASSISTANT] Kontekst aplikacji:', appContext);
  }

  function clearAppContext() {
    state.currentAppContext = null;
  }

  function registerAdapter(adapter) {
    if (!adapter || !adapter.appId) {
      console.warn('[MARCIN_AI_ASSISTANT] Adapter musi mieć appId');
      return;
    }
    state.adapters.set(adapter.appId, adapter);
    console.log(`[MARCIN_AI_ASSISTANT] Zarejestrowano adapter dla: ${adapter.appName}`);
  }

  function getAdapter(appId) {
    return state.adapters.get(appId) || null;
  }

  function getAllAdapters() {
    return Array.from(state.adapters.values());
  }

  function setProvider(provider) {
    if (!(provider instanceof AIModelProvider)) {
      console.warn('[MARCIN_AI_ASSISTANT] Dostawca musi implementować AIModelProvider');
      return;
    }
    state.provider = provider;
    console.log(`[MARCIN_AI_ASSISTANT] Ustawiono dostawcę: ${provider.name}`);
  }

  function startNewConversation() {
    state.conversationId = Date.now().toString();
    state.messages = [];
    renderMessages();
    state.input.focus();
    hideError();
  }

  function addMessage(role, content, metadata = {}) {
    const msg = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
      role,
      content,
      timestamp: new Date().toISOString(),
      ...metadata,
    };
    state.messages.push(msg);
    renderMessages();
    scrollToBottom();
    return msg;
  }

  async function sendMessage() {
    if (!state.input || state.isLoading) return;
    const text = state.input.value.trim();
    if (!text) return;

    addMessage('user', text);
    state.input.value = '';
    state.input.style.height = 'auto';

    setLoading(true);
    hideError();

    try {
      const context = {
        currentApp: state.currentAppContext,
        apps: MARCIN_REGISTRY ? MARCIN_REGISTRY.getVisible() : [],
        user: window.MARCIN_AUTH ? window.MARCIN_AUTH.user : null,
        conversationId: state.conversationId,
      };

      let contextData = '';
      const adapters = getAllAdapters();
      for (const adapter of adapters) {
        if (adapter.isAvailable && adapter.isAvailable()) {
          try {
            const data = await adapter.fetchContext(text, context);
            if (data) {
              contextData += '\n\n[Dane z ' + adapter.appName + ']\n' + data;
            }
          } catch (e) {
            console.warn('[MARCIN_AI_ASSISTANT] Błąd adaptera ' + adapter.appName + ':', e.message);
          }
        }
      }

      const messagesForModel = [
        ...state.messages.slice(-10),
        { role: 'user', content: text + contextData },
      ];

      const response = await state.provider.generateResponse(messagesForModel, context);
      addMessage('assistant', response);
    } catch (err) {
      console.error('[MARCIN_AI_ASSISTANT] Błąd:', err);
      showError('Błąd podczas komunikacji z asystentem: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function renderMessages() {
    if (!state.messagesContainer) return;
    state.messagesContainer.innerHTML = '';

    if (state.messages.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'ai-message ai-empty';
      empty.textContent =
        'Rozpocznij rozmowę z asystentem AI. Możesz zapytać o aplikacje, dane lub poprosić o pomoc.';
      state.messagesContainer.appendChild(empty);
      return;
    }

    state.messages.forEach((msg) => {
      const el = document.createElement('div');
      el.className = 'ai-message ai-' + msg.role;
      const time = new Date(msg.timestamp).toLocaleTimeString('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
      });
      el.innerHTML =
        '<div class="ai-message-content">' +
        escapeHtml(msg.content) +
        '</div>' +
        '<div class="ai-message-time">' +
        time +
        '</div>';
      if (msg.appSource) {
        el.innerHTML += '<div class="ai-message-source">Źródło: ' + escapeHtml(msg.appSource) + '</div>';
      }
      state.messagesContainer.appendChild(el);
    });
  }

  function scrollToBottom() {
    if (!state.messagesContainer) return;
    state.messagesContainer.scrollTop = state.messagesContainer.scrollHeight;
  }

  function setLoading(loading) {
    state.isLoading = loading;
    if (state.sendBtn) {
      state.sendBtn.disabled = loading;
      state.sendBtn.textContent = loading ? '…' : 'Wyślij';
    }
    if (state.input) state.input.disabled = loading;
  }

  function showError(msg) {
    if (!state.errorMsg) return;
    state.errorMsg.textContent = msg;
    state.errorMsg.style.display = 'block';
  }

  function hideError() {
    if (!state.errorMsg) return;
    state.errorMsg.style.display = 'none';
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
    setAppContext,
    clearAppContext,
    registerAdapter,
    getAdapter,
    getAllAdapters,
    setProvider,
    sendMessage,
    startNewConversation,
    AIModelProvider,
    AppAdapter,
    DemoProvider,
  };
})();