/**
 * MARCIN PLATFORM – Centralny rejestr aplikacji i metadanych integracyjnych
 *
 * Mechanizm rejestrowania aplikacji oraz ich segmentów w centralej pulpitowej
 * nawigacji (pierścień 3D). Liczba segmentów jest dynamiczna – każda nowo
 * zarejestrowana aplikacja automatycznie rozszerza mechanizm bez przebudowy
 * istniejącego kodu.
 *
 * Aplikacje pozostają niezależnymi repozytoriami. Rejestr przechowuje tylko
 * metadane nawigacyjne i integracyjne – nie dane biznesowe ani logikę aplikacji.
 *
 * Pola integracyjne (używane przez asystenta AI, wyszukiwarkę, powiadomienia):
 *   aiIntegration    – czy aplikacja udostępnia dane dla asystenta AI (boolean)
 *   searchAdapter    – czy aplikacja ma adapter wyszukiwania (boolean)
 *   notificationAdapter – czy aplikacja ma adapter powiadomień (boolean)
 *   version          – wersja aplikacji (string, opcjonalnie)
 *   category         – kategoria aplikacji (string)
 */

const MARCIN_REGISTRY = (function () {
  'use strict';

  const apps = new Map();
  const order = [];

  function register(id, opts) {
    if (!id || typeof id !== 'string') {
      throw new Error('[MARCIN_REGISTRY] id aplikacji jest wymagane');
    }
    if (apps.has(id)) {
      apps.set(id, { ...apps.get(id), ...opts });
      return;
    }
    apps.set(id, opts);
    order.push(id);
  }

  function get(id) {
    return apps.get(id) || null;
  }

  function getAll() {
    return order.map((id) => ({ id, ...apps.get(id) }));
  }

  function getVisible() {
    return order.map((id) => ({ id, ...apps.get(id) })).filter((app) => app.visible !== false);
  }

  function count() {
    return order.length;
  }

  function indexOf(id) {
    return order.indexOf(id);
  }

  function unregister(id) {
    if (!apps.has(id)) return false;
    apps.delete(id);
    const i = order.indexOf(id);
    if (i !== -1) order.splice(i, 1);
    return true;
  }

  // Aplikacje z włączoną integracją AI
  function getAIEnabled() {
    return order
      .map((id) => ({ id, ...apps.get(id) }))
      .filter((app) => app.aiIntegration === true && app.visible !== false);
  }

  // Aplikacje z adapterem wyszukiwania
  function getSearchEnabled() {
    return order
      .map((id) => ({ id, ...apps.get(id) }))
      .filter((app) => app.searchAdapter === true && app.visible !== false);
  }

  // Aplikacje z adapterem powiadomień
  function getNotificationEnabled() {
    return order
      .map((id) => ({ id, ...apps.get(id) }))
      .filter((app) => app.notificationAdapter === true && app.visible !== false);
  }

  // Aplikacje po grupie
  function getByGroup(group) {
    return order
      .map((id) => ({ id, ...apps.get(id) }))
      .filter((app) => app.group === group && app.visible !== false);
  }

  // Wszystkie grupy
  function getGroups() {
    const groups = new Set();
    order.forEach((id) => {
      const app = apps.get(id);
      if (app.group) groups.add(app.group);
    });
    return Array.from(groups);
  }

  return {
    register,
    get,
    getAll,
    getVisible,
    count,
    indexOf,
    unregister,
    getAIEnabled,
    getSearchEnabled,
    getNotificationEnabled,
    getByGroup,
    getGroups,
  };
})();

MARCIN_REGISTRY.register('market-status', {
  title: 'Market Status',
  desc: 'Notowania, sygnały i wykresy rynkowe',
  url: 'https://marcink0408-hue.github.io/market-status/',
  icon: '📈',
  color: '#e32619',
  group: 'trading',
  category: 'Finanse',
  version: '3.0',
  visible: true,
  status: 'aktywna',
  aiIntegration: true,
  searchAdapter: true,
  notificationAdapter: true,
});

MARCIN_REGISTRY.register('marcin-dom', {
  title: 'MARCIN DOM',
  desc: 'Notatki, paragony, dokumenty, budżet, media, przychody – zarządzanie domem',
  url: 'https://marcink0408-hue.github.io/notatnik-mamy/',
  icon: '🏠',
  color: '#388eff',
  group: 'dom',
  category: 'Produktywność',
  version: '2.0.0',
  visible: true,
  status: 'aktywna',
  aiIntegration: true,
  searchAdapter: true,
  notificationAdapter: true,
});

MARCIN_REGISTRY.register('monopoly-go-karty', {
  title: 'Monopoly GO – Karty',
  desc: 'Kolekcja kart, albumy, wymiany i postęp zbiorów',
  url: 'https://marcink0408-hue.github.io/MONOPOLY-GO---KARTY/',
  icon: '🃏',
  color: '#f0c419',
  group: 'gra',
  category: 'Rozrywka',
  version: '1.0.0',
  visible: true,
  status: 'aktywna',
  aiIntegration: true,
  searchAdapter: true,
  notificationAdapter: true,
});

MARCIN_REGISTRY.register('kalkulator-emerytalny', {
  title: 'Kalkulator Emerytalny',
  desc: 'Planowanie emerytury i obliczenia ZUS',
  url: 'https://marcink0408-hue.github.io/KALKULATOR-EMERYTALNY/',
  icon: '💰',
  color: '#3b82f6',
  group: 'finanse',
  category: 'Finanse',
  version: '1.0',
  visible: true,
  status: 'aktywna',
  aiIntegration: false,
  searchAdapter: false,
  notificationAdapter: false,
});