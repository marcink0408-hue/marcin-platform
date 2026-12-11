/**
 * MARCIN PLATFORM â€“ adapter integracyjny dla Monopoly GO â€“ Karty.
 * Komunikuje siÄ™ z aplikacjÄ… Monopoly GO â€“ Karty przez ukryty iframe i postMessage.
 * Wszystkie wiadomoĹ›ci sÄ… weryfikowane pod kÄ…tem origin, source, typu i danych.
 * Ĺ»adne tokeny uwierzytelniajÄ…ce nie sÄ… przekazywane przez ten kanaĹ‚.
 */
const MONOPOLY_GO_KARTY_URL = "https://marcink0408-hue.github.io/MONOPOLY-GO---KARTY/";
const PORTAL_ORIGIN = "https://marcink0408-hue.github.io";
const MESSAGE_TYPE_REQUEST = "MONOPOLY_GO_KARTY_INTEGRATION_REQUEST";
const MESSAGE_TYPE_RESPONSE = "MONOPOLY_GO_KARTY_INTEGRATION_RESPONSE";

const MONOPOLY_GO_KARTY_INTEGRATION = (function () {
  "use strict";

  const state = {
    iframe: null,
    iframeReady: false,
    pendingRequests: new Map(),
  };

  function ensureIframe() {
    if (state.iframe) return state.iframe;
    var iframe = document.createElement("iframe");
    iframe.src = MONOPOLY_GO_KARTY_URL;
    iframe.style.display = "none";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    iframe.setAttribute("aria-hidden", "true");
    iframe.onload = function () {
      state.iframeReady = true;
      console.log("[MONOPOLY_GO_KARTY_INTEGRATION] Iframe zaĹ‚adowany");
    };
    iframe.onerror = function () {
      console.warn("[MONOPOLY_GO_KARTY_INTEGRATION] BĹ‚Ä…d Ĺ‚adowania iframe Monopoly GO â€“ Karty");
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
      var id = "mgk_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      var request = {
        type: MESSAGE_TYPE_REQUEST,
        id: id,
        action: action,
        payload: payload || {},
        timestamp: new Date().toISOString(),
      };
      var timer = setTimeout(function () {
        state.pendingRequests.delete(id);
        reject(new Error("Timeout oczekiwania na odpowiedĹş od Monopoly GO â€“ Karty"));
      }, timeoutMs);
      state.pendingRequests.set(id, { resolve: resolve, reject: reject, timer: timer });
      try {
        iframe.contentWindow.postMessage(request, PORTAL_ORIGIN);
      } catch (e) {
        state.pendingRequests.delete(id);
        clearTimeout(timer);
        reject(new Error("Nie moĹĽna wysĹ‚aÄ‡ wiadomoĹ›ci do Monopoly GO â€“ Karty: " + e.message));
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
        pending.reject(new Error(data.error || "BĹ‚Ä…d z Monopoly GO â€“ Karty"));
      }

    });
  }

  async function fetchContext(query, context) {
    try {
      var data = await sendRequest("ai_context", { query: query || "", limit: 10 });
      if (!data) return null;
      var lines = [
        "MONOPOLY GO â€“ KARTY â€“ dane kolekcji:",
        "- ĹÄ…cznie kart: " + (data.totalCards || 0),
        "- Posiadane karty: " + (data.ownedCards || 0),
        "- BrakujÄ…ce karty: " + (data.missingCards || 0),
        "- Karty powielone (duplikaty): " + (data.duplicateCards || 0) + " (" + (data.totalDuplicates || 0) + " sztuk)",
        "- Albumy/zestawy: " + (data.totalAlbums || 0),
        "- UkoĹ„czone albumy: " + (data.completedAlbums || 0),
        "- Albumy w toku: " + (data.inProgressAlbums || 0),
        "- Historia wymian: " + (data.totalTrades || 0),
      ];
      if (data.neededCards && data.neededCards.length) {
        lines.push("\nKarty potrzebne do ukoĹ„czenia zestawĂłw:");
        data.neededCards.slice(0, 10).forEach(function (c) {
          lines.push("- " + c.name + " (" + c.album + ")");
        });
      }
      if (data.tradeAvailable && data.tradeAvailable.length) {
        lines.push("\nKarty dostÄ™pne do wymiany (duplikaty):");
        data.tradeAvailable.slice(0, 10).forEach(function (c) {
          lines.push("- " + c.name + " Ă—" + c.duplicates);
        });
      }
      if (data.recentTrades && data.recentTrades.length) {
        lines.push("\nOstatnie wymiany:");
        data.recentTrades.slice(0, 5).forEach(function (t) {
          lines.push("- " + (t.partner || "Nieznany") + " â€“ " + t.type);
        });
      }
      return lines.join("\n");
    } catch (e) {
      console.warn("[MONOPOLY_GO_KARTY_INTEGRATION] BĹ‚Ä…d fetchContext:", e.message);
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
          appId: "monopoly-go-karty",
          appName: "Monopoly GO â€“ Karty",
          icon: r.icon || "đźŹ",
          source: "Monopoly GO â€“ Karty",
          type: r.type || "",
          date: r.date || "",
        };
      });
    } catch (e) {
      console.warn("[MONOPOLY_GO_KARTY_INTEGRATION] BĹ‚Ä…d search:", e.message);
      return [];
    }
  }

  async function fetchNotifications() {
    try {
      var data = await sendRequest("notifications", {}, 5000);
      if (!data || !Array.isArray(data)) return [];
      return data.map(function (n) {
        return {
          id: n.id || "mgk_" + Date.now(),
          title: n.title || "",
          content: n.content || "",
          date: n.date || new Date().toISOString(),
          category: n.category || "info",
          source: n.source || "Monopoly GO â€“ Karty",
          url: n.url || MONOPOLY_GO_KARTY_URL,
          appId: "monopoly-go-karty",
          appName: "Monopoly GO â€“ Karty",
          read: n.read !== false,
        };
      });
    } catch (e) {
      console.warn("[MONOPOLY_GO_KARTY_INTEGRATION] BĹ‚Ä…d fetchNotifications:", e.message);
      return [];
    }
  }

  function isAvailable() {
    return !!state.iframe && state.iframeReady;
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
    appId: "monopoly-go-karty",
    appName: "Monopoly GO â€“ Karty",
  };
})();

// Inicjalizacja natychmiast po zaĹ‚adowaniu skryptu
if (typeof window !== "undefined") {
  MONOPOLY_GO_KARTY_INTEGRATION.init();
}

// Eksport do window (dla rejestracji w portalu)
window.MONOPOLY_GO_KARTY_INTEGRATION = MONOPOLY_GO_KARTY_INTEGRATION;

