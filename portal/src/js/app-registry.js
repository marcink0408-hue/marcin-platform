/**
 * MARCIN PLATFORM – Rejestr aplikacji i segmentów pierścienia 3D
 *
 * Mechanizm rejestrowania aplikacji oraz ich segmentów w centralej pulpitowej
 * nawigacji (pierścień 3D). Liczba segmentów jest dynamiczna – każda nowo
 * zarejestrowana aplikacja automatycznie rozszerza mechanizm bez przebudowy
 * istniejącego kodu.
 *
 * Aplikacje pozostają niezależnymi repozytoriami. Rejestr przechowuje tylko
 * metadane nawigacyjne (tytuł, opis, ikona, URL, kolor segmentu) – nie dane
 * biznesowe ani logikę aplikacji.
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

  return { register, get, getAll, getVisible, count, indexOf, unregister };
})();

MARCIN_REGISTRY.register('market-status', {
  title: 'Market Status',
  desc: 'Notowania, sygnały i wykresy rynkowe',
  url: '../../marcin-apps/market-status/frontend-react/index.html',
  icon: '📈',
  color: '#e32619',
  group: 'trading',
  visible: true,
});

MARCIN_REGISTRY.register('marcin-dom', {
  title: 'MARCIN DOM',
  desc: 'Notatki, harmonogramy i zarządzanie domem',
  url: '../../marcin-apps/notatnik-mamy/index.html',
  icon: '🏠',
  color: '#388eff',
  group: 'dom',
  visible: true,
});

MARCIN_REGISTRY.register('monopoly-go-karty', {
  title: 'Monopoly GO – Karty',
  desc: 'Kolekcja kart i albumy',
  url: '../../marcin-apps/MONOPOLY-GO---KARTY/index.html',
  icon: '🃏',
  color: '#ffd474',
  group: 'gra',
  visible: true,
});

MARCIN_REGISTRY.register('kalkulator-emerytalny', {
  title: 'Kalkulator Emerytalny',
  desc: 'Planowanie emerytury i obliczenia ZUS',
  url: '../../marcin-apps/KALKULATOR-EMERYTALNY/index.html',
  icon: '💰',
  color: '#45e18c',
  group: 'finanse',
  visible: true,
});