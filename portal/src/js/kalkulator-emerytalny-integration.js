/**
 * MARCIN PLATFORM – adapter integracyjny dla Kalkulatora Emerytalnego.
 * Komunikuje się z aplikacją Kalkulator Emerytalny przez ukryty iframe i postMessage.
 * Wszystkie wiadomości są weryfikowane pod kątem origin, source, typu i danych.
 * Żadne tokeny uwierzytelniające nie są przekazywane przez ten kanał.
 */
const KALKULATOR_EMERYTALNY_URL = "https://marcink0408-hue.github.io/KALKULATOR-EMERYTALNY/";
const PORTAL_ORIGIN = "https://marcink0408-hue.github.io";
const MESSAGE_TYPE_REQUEST = "KALKULATOR_EMERYTALNY_INTEGRATION_REQUEST";
const MESSAGE_TYPE_RESPONSE = "KALKULATOR_EMERYTALNY_INTEGRATION_RESPONSE";

const KALKULATOR_EMERYTALNY_INTEGRATION = (function () {
  "use strict";

  const state = {
    iframe: null,
    iframeReady: false,
    pendingRequests: new Map(),
  };

  function ensureIframe() {
    if (state.iframe) return state.iframe;
    var iframe = document.createElement("iframe");
    iframe.src = KALKULATOR_EMERYTALNY_URL;
    iframe.style.display = "none";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    iframe.setAttribute("aria-hidden", "true");
    iframe.onload = function () {
      state.iframeReady = true;
      console.log("[KALKULATOR_EMERYTALNY_INTEGRATION] Iframe załadowany");
    };
    iframe.onerror = function () {
      console.warn("[KALKULATOR_EMERYTALNY_INTEGRATION] Błąd ładowania iframe Kalkulatora Emerytalnego");
    };
    document.body.appendChild(iframe);
    state.iframe = iframe;
    return iframe;
  }

  function sendRequest(action, payload, timeoutMs) {
    if (timeoutMs === void 0) { timeoutMs = 5000; }
    return new Promise(function (resolve, reject) {
      var iframe = ensureIframe();
      if (!state.iframeReady) {
        var waitTimer = setTimeout(function () {
          clearTimeout(waitTimer);
          sendRequest(action, payload, timeoutMs).then(resolve, reject);
        }, 300);
        return;
      }
      var id = "ke_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      var request = {
        type: MESSAGE_TYPE_REQUEST,
        id: id,
        action: action,
        payload: payload || {},
        timestamp: new Date().toISOString(),
      };
      var timer = setTimeout(function () {
        state.pendingRequests.delete(id);
        reject(new Error("Timeout oczekiwania na odpowiedź od Kalkulatora Emerytalnego"));
      }, timeoutMs);
      state.pendingRequests.set(id, { resolve: resolve, reject: reject, timer: timer });
      try {
        iframe.contentWindow.postMessage(request, PORTAL_ORIGIN);
      } catch (e) {
        state.pendingRequests.delete(id);
        clearTimeout(timer);
        reject(new Error("Nie można wysłać wiadomości do Kalkulatora Emerytalnego: " + e.message));
      }
    });
  }

  function setupResponseListener() {
    window.addEventListener("message", function (event) {
      if (event.origin !== PORTAL_ORIGIN) return;
      if (!state.iframe || event.source !== state.iframe.contentWindow) return;
      var data = event.data;
      if (!data || data.type !== MESSAGE_TYPE_RESPONSE) return;
      if (!data.requestId || typeof data.requestId !== "string") return;
      var pending = state.pendingRequests.get(data.requestId);
      if (!pending) return;
      clearTimeout(pending.timer);
      state.pendingRequests.delete(data.requestId);
      if (data.success) {
        pending.resolve(data.data);
      } else {
        pending.reject(new Error(data.error || "Błąd z Kalkulatora Emerytalnego"));
      }
    });
  }

  function isAvailable() {
    return !!state.iframe && state.iframeReady;
  }

  async function fetchContext(query, context) {
    try {
      var data = await sendRequest("ai_context", { query: query || "", limit: 10 });
      if (!data) return null;
      return data;
    } catch (e) {
      console.warn("[KALKULATOR_EMERYTALNY_INTEGRATION] Błąd fetchContext:", e.message);
      return null;
    }
  }

  async function search(query) {
    try {
      var results = await sendRequest("search", { query: query, limit: 10 });
      if (!results || !Array.isArray(results)) return [];
      return results.map(function (r) {
        return {
          id: r.id,
          title: r.title,
          description: r.description || "",
          url: r.url || "#",
          appId: "kalkulator-emerytalny",
          appName: "Kalkulator Emerytalny",
          icon: r.icon || "💰",
          source: "Kalkulator Emerytalny",
          type: r.type || "",
          date: r.date || "",
        };
      });
    } catch (e) {
      console.warn("[KALKULATOR_EMERYTALNY_INTEGRATION] Błąd search:", e.message);
      return [];
    }
  }

  async function fetchNotifications() {
    try {
      var data = await sendRequest("notifications", {}, 5000);
      if (!data || !Array.isArray(data)) return [];
      return data.map(function (n) {
        return {
          id: n.id || "ke_" + Date.now(),
          title: n.title || "",
          content: n.content || "",
          date: n.date || new Date().toISOString(),
          category: n.category || "info",
          source: n.source || "Kalkulator Emerytalny",
          url: n.url || KALKULATOR_EMERYTALNY_URL,
          appId: "kalkulator-emerytalny",
          appName: "Kalkulator Emerytalny",
          read: n.read !== false,
        };
      });
    } catch (e) {
      console.warn("[KALKULATOR_EMERYTALNY_INTEGRATION] Błąd fetchNotifications:", e.message);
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
    appId: "kalkulator-emerytalny",
    appName: "Kalkulator Emerytalny",
  };
})();

// Inicjalizacja natychmiast po załadowaniu skryptu
if (typeof window !== "undefined") {
  KALKULATOR_EMERYTALNY_INTEGRATION.init();
}

// Eksport do window (dla rejestracji w portalu)
window.KALKULATOR_EMERYTALNY_INTEGRATION = KALKULATOR_EMERYTALNY_INTEGRATION;
