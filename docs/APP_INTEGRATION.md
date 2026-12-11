# Integracja aplikacji – MARCIN PLATFORM

## Zasada

Każda aplikacja pozostaje niezależnym repozytorium z własną technologią, bazą i cyklem wdrożenia. Portal (`marcin-platform`) nie zawiera kopii aplikacji i nie modyfikuje ich kodu. Integracja polega na prezentacji aplikacji w portalu (rejestr `MARCIN_REGISTRY`) oraz opcjonalnym adapterze do odczytu danych (np. dla asystenta AI lub globalnej wyszukiwarki), bez ingerencji w kod źródłowy aplikacji.

## Rejestr aplikacji (portal, `marcin-platform/portal/src/js/app-registry.js`)

`MARCIN_REGISTRY` definiuje kafelki w pierścieniu 3D, siatkę szybkiego dostępu, boczne menu oraz metadane dla asystenta AI, wyszukiwarki i powiadomień. Każdy wpis zawiera:

| Pole | Opis |
|------|------|
| `id` | Unikalny identyfikator aplikacji (string) |
| `title` | Nazwa wyświetlana |
| `desc` | Krótki opis |
| `url` | Adres aplikacji (GitHub Pages lub inny) |
| `icon` | Emoji ikona |
| `color` | Kolor segmentu pierścienia i akcentu |
| `group` | Grupa aplikacji (np. `trading`, `dom`, `gra`, `finanse`) |
| `category` | Kategoria (np. `Finanse`, `Produktywność`, `Rozrywka`) |
| `version` | Wersja aplikacji (opcjonalnie) |
| `visible` | Czy aplikacja jest widoczna w portalu (boolean) |
| `status` | Status dostępności (np. `aktywna`, `w_drożeniu`) |
| `aiIntegration` | Czy aplikacja udostępnia dane dla asystenta AI (boolean) |
| `searchAdapter` | Czy aplikacja ma adapter wyszukiwania (boolean) |
| `notificationAdapter` | Czy aplikacja ma adapter powiadomień (boolean) |

Adresy aplikacji wskazują na wdrożenia GitHub Pages i muszą zostać ustawione ręcznie po wdrożeniu każdej aplikacji (patrz `docs/MANUAL_CONFIGURATION.md`).

Obecne wpisy: `marcin-dom` (MARCIN DOM), `market-status` (Market Status), `monopoly-go-karty` (Monopoly GO – Karty), `kalkulator-emerytalny` (Kalkulator Emerytalny).

### Dodawanie nowej aplikacji

Aby dodać nową aplikację do portalu, wystarczy zarejestrować ją w `MARCIN_REGISTRY`:

```javascript
MARCIN_REGISTRY.register('nowa-aplikacja', {
  title: 'Nazwa Aplikacji',
  desc: 'Opis aplikacji',
  url: 'https://marcink0408-hue.github.io/nowa-aplikacja/',
  icon: '📱',
  color: '#388eff',
  group: 'kategoria',
  category: 'Kategoria',
  version: '1.0',
  visible: true,
  status: 'aktywna',
  aiIntegration: false,
  searchAdapter: false,
  notificationAdapter: false,
});
```

Nie trzeba modyfikować żadnych innych komponentów – pierścień 3D, szybki dostęp, boczne menu, wyszukiwarka i ustawienia automatycznie uwzględnią nową aplikację.

## Aplikacje po integracji

### notatnik-mamy (MARCIN DOM)

React/Vite, Firebase RTDB (`marcin-dom`, `notatnik_mamy`). Moduły: notatnik, budżet, paragony, dokumenty, OCR, odczyt plików, dyktowanie głosowe, multimedia, ustawienia. Reguły baz: tylko właściciel (e-mail). SSO: klient `src/services/sso.ts`, weryfikacja sesji i `signInWithCustomToken` w `src/hooks/useAuth.ts`.

### Market Status

Python (silnik sygnałów/backtestów) + React/Vite frontend (`frontend-react`). Dane rynkowe publiczne (JSON); prywatne ustawienia w `localStorage`. Firebase Auth wyłącznie jako brama logowania. SSO: `src/services/sso.js`, `src/context/AuthContext.jsx`.

#### Integracja z MARCIN PLATFORM

Market Status jest zintegrowany z portalem przez adapter postMessage (`frontend-react/src/integration/portalBridge.js` oraz `portal/src/js/market-status-integration.js`).

**Aktywne możliwości integracyjne:**
- `aiIntegration: true` – adapter udostępnia kontekst dla centralnego asystenta AI (sygnały, instrumenty, wyniki, statystyki)
- `searchAdapter: true` – adapter udostępnia wyniki dla globalnej wyszukiwarki (instrumenty, sygnały, strategie)
- `notificationAdapter: true` – adapter udostępnia powiadomienia (nowe sygnały, zmiany statusów, TP/SL, nieaktualne dane, błędy pipeline)

Komunikacja odbywa się przez ukryty iframe w portalu i `postMessage` z weryfikacją `origin` i `source`. Żadne tokeny uwierzytelniające nie są przekazywane.

Adres aplikacji: `https://marcink0408-hue.github.io/market-status/`

### MONOPOLY GO – Karty

Pojedynczy `index.html`, Firebase (`monopoly-go-c374f`, `marvel_album`), OCR (Tesseract.js). Kolekcje, karty, wyszukiwanie, filtrowanie, blitze, skanowanie. SSO: klient `window.MONOPOLY_SSO` w `index.html`.

#### Integracja z MARCIN PLATFORM

Monopoly GO – Karty jest zintegrowany z portalem przez adapter postMessage (`js/integration/portal-bridge.js` w aplikacji oraz `portal/src/js/monopoly-go-karty-integration.js` w portalu).

**Aktywne możliwości integracyjne:**
- `aiIntegration: true` – adapter udostępnia kontekst dla centralnego asystenta AI (statystyki kolekcji, postęp albumów, karty do ukończenia zestawów, duplikaty do wymiany, historia wymian, karty pasujące do zapytania)
- `searchAdapter: true` – adapter udostępnia wyniki dla globalnej wyszukiwarki (karty, albumy/zestawy, wymiany)
- `notificationAdapter: true` – adapter udostępnia powiadomienia (ukończenie zestawu, postęp albumu, nowe duplikaty, karty dostępne do wymiany, ostatnia brakująca karta)

Komunikacja odbywa się przez ukryty iframe w portalu i `postMessage` z weryfikacją `origin` i `source`. Żadne tokeny uwierzytelniające nie są przekazywane.

Adres aplikacji: `https://marcink0408-hue.github.io/MONOPOLY-GO---KARTY/`

### Kalkulator Emerytalny

Pojedynczy `index.html`, Firebase (`monopoly-go-c374f`, `kalkulator_emerytalny_warianty`), Chart.js. Formularze, warianty, symulacje, wyniki, wykresy, zestawienia, ustawienia. SSO: klient `window.KALKULATOR_SSO` w `index.html`.

#### Integracja z MARCIN PLATFORM

Kalkulator Emerytalny jest zintegrowany z portalem przez adapter postMessage (`src/integration/portal-bridge/` w aplikacji oraz `portal/src/js/kalkulator-emerytalny-integration.js` w portalu).

**Aktywne możliwości integracyjne:**
- `aiIntegration: true` – adapter udostępnia kontekst dla centralnego asystenta AI (zapisane warianty, scenariusze, parametry obliczeń, projekcje, wyniki symulacji, porównania wariantów)
- `searchAdapter: true` – adapter udostępnia wyniki dla globalnej wyszukiwarki (zapisane warianty, scenariusze)
- `notificationAdapter: true` – adapter udostępnia powiadomienia (zakończone obliczenia wariantów, zmiany zapisanych scenariuszy)

Komunikacja odbywa się przez ukryty iframe w portalu i `postMessage` z weryfikacją `origin` i `source`. Żadne tokeny uwierzytelniające nie są przekazywane.

Adres aplikacji: `https://marcink0408-hue.github.io/KALKULATOR-EMERYTALNY/`

## Adaptery i globalna wyszukiwarka (planowane)

Portal może odczytywać publiczne dane aplikacji (np. `output/*.json` Market Status, dane Firebase przez adapter) w ramach uprawnień zalogowanego użytkownika. Adaptery nie modyfikują danych aplikacji. Pełna integracja asystenta AI wymaga dalszej konfiguracji (patrz `docs/AI_ASSISTANT.md`).