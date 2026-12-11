/**
 * MARCIN PLATFORM – adapter integracyjny dla MARCIN DOM (notatnik-mamy).
 * Komunikuje się z aplikacją MARCIN DOM przez ukryty iframe i postMessage.
 * Wszystkie wiadomości są weryfikowane pod kątem origin, source, typu i danych.
 * Żadne tokeny uwierzytelniające nie są przekazywane przez ten kanał.
 */
const MARCIN_DOM_URL = "https://marcink0408-hue.github.io/notatnik-mamy/";
const PORTAL_ORIGIN = "https://marcink0408-hue.github.io";
const MESSAGE_TYPE_REQUEST = "MARCIN_DOM_INTEGRATION_REQUEST";
const MESSAGE_TYPE_RESPONSE = "MARCIN_DOM_INTEGRATION_RESPONSE";

const MARCIN_DOM_INTEGRATION = (function () {
  "use strict";

  const state = {
    iframe: null,
    iframeReady: false,
    pendingRequests: new Map(),
  };

  function ensureIframe() {
    if (state.iframe) return state.iframe;
    const iframe = document.createElement("iframe");
    iframe.src = MARCIN_DOM_URL;
    iframe.style.display = "none";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    iframe.setAttribute("aria-hidden", "true");
    iframe.onload = () => { state.iframeReady = true; console.log("[MARCIN_DOM_INTEGRATION] Iframe załadowany"); };
    iframe.onerror = () => { console.warn("[MARCIN_DOM_INTEGRATION] Błąd ładowania iframe MARCIN DOM"); };
    document.body.appendChild(iframe);
    state.iframe = iframe;
    return iframe;
  }

  function sendRequest(action, payload, timeoutMs = 5000) {
    return new Promise((resolve, reject) => {
      const iframe = ensureIframe();
      if (!state.iframeReady) {
        const waitTimer = setTimeout(() => {
          clearTimeout(waitTimer);
          sendRequest(action, payload, timeoutMs).then(resolve, reject);
        }, 300);
        return;
      }
      const id = "md_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const request = {
        type: MESSAGE_TYPE_REQUEST,
        id,
        action,
        payload: payload || {},
        timestamp: new Date().toISOString(),
      };
      const timer = setTimeout(() => {
        state.pendingRequests.delete(id);
        reject(new Error("Timeout oczekiwania na odpowiedź od MARCIN DOM"));
      }, timeoutMs);
      state.pendingRequests.set(id, { resolve, reject, timer });
      try {
        iframe.contentWindow.postMessage(request, PORTAL_ORIGIN);
      } catch (e) {
        state.pendingRequests.delete(id);
        clearTimeout(timer);
        reject(new Error("Nie można wysłać wiadomości do MARCIN DOM: " + e.message));
      }
    });
  }

  function setupResponseListener() {
    window.addEventListener("message", (event) => {
      if (event.origin !== PORTAL_ORIGIN) return;
      if (!state.iframe || event.source !== state.iframe.contentWindow) return;
      const data = event.data;
      if (!data || data.type !== MESSAGE_TYPE_RESPONSE) return;
      if (!data.requestId || typeof data.requestId !== "string") return;
      const pending = state.pendingRequests.get(data.requestId);
      if (!pending) return;
      clearTimeout(pending.timer);
      state.pendingRequests.delete(data.requestId);
      if (data.success) {
        pending.resolve(data.data);
      } else {
        pending.reject(new Error(data.error || "Błąd z MARCIN DOM"));
      }
    });
  }

  function isAvailable() {
    return !!state.iframe && state.iframeReady;
  }

  async function fetchContext(query, context) {
    try {
      const data = await sendRequest("ai_context", { query: query || "", limit: 10 });
      if (!data) return null;
      const summary = data.summary || {};
      const lines = [
        "MARCIN DOM – dostępne dane:",
        "- Notatki: " + (summary.notes || 0),
        "- Paragony: " + (summary.receipts || 0),
        "- Dokumenty: " + (summary.documents || 0),
        "- Rachunki/media: " + (summary.media || 0),
        "- Przychody: " + (summary.incomes || 0),
        "- Wydatki: " + (summary.expenses || 0),
      ];
      if (data.recentActivity && data.recentActivity.length) {
        lines.push("\nOstatnia aktywność:");
        data.recentActivity.slice(0, 10).forEach(function (a) {
          var d = a.date ? new Date(a.date).toLocaleDateString("pl-PL") : "";
          lines.push("- [" + a.type + "] " + a.title + " (" + d + ")");
        });
      }
      return lines.join("\n");
    } catch (e) {
      console.warn("[MARCIN_DOM_INTEGRATION] Błąd fetchContext:", e.message);
      return null;
    }
  }

  async function search(query) {
    try {
      const results = await sendRequest("search", { query: query, limit: 10 });
      if (!results || !Array.isArray(results)) return [];
      return results.map(function (r) {
        return {
          id: r.id,
          title: r.title,
          description: r.description || "",
          url: r.url || "#",
          appId: "marcin-dom",
          appName: "MARCIN DOM",
          icon: "🏠",
          source: "MARCIN DOM",
          type: r.type || "",
          date: r.date || "",
        };
      });
    } catch (e) {
      console.warn("[MARCIN_DOM_INTEGRATION] Błąd search:", e.message);
      return [];
    }
  }

  async function fetchNotifications() {
    try {
      const data = await sendRequest("notifications", {}, 5000);
      if (!data || !Array.isArray(data)) return [];
      return data.map(function (n) {
        return {
          id: n.id || "md_" + Date.now(),
          title: n.title || "",
          content: n.content || "",
          date: n.date || new Date().toISOString(),
          category: n.category || "info",
          source: n.source || "MARCIN DOM",
          url: n.url || MARCIN_DOM_URL,
          appId: "marcin-dom",
          appName: "MARCIN DOM",
          read: n.read !== false,
        };
      });
    } catch (e) {
      console.warn("[MARCIN_DOM_INTEGRATION] Błąd fetchNotifications:", e.message);
      return [];
    }
  }

  function init() {
    setupResponseListener();
    ensureIframe();
    return true;
  }

  return {
    init: init,
    isAvailable: isAvailable,
    fetchContext: fetchContext,
    search: search,
    fetchNotifications: fetchNotifications,
    appId: "marcin-dom",
    appName: "MARCIN DOM",
  };
})();

// Inicjalizacja natychmiast po załadowaniu skryptu
if (typeof window !== "undefined") {
  MARCIN_DOM_INTEGRATION.init();
}

// Eksport do window (dla rejestracji w portalu)
window.MARCIN_DOM_INTEGRATION = MARCIN_DOM_INTEGRATION;