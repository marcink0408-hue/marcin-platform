# Integracja aplikacji – MARCIN PLATFORM

## Zasada

Każda aplikacja pozostaje niezależnym repozytorium z własną technologią, bazą i cyklem wdrożenia. Portal (`marcin-platform`) nie zawiera kopii aplikacji i nie modyfikuje ich kodu. Integracja polega na prezentacji aplikacji w portalu (rejestr `MARCIN_REGISTRY`) oraz opcjonalnym adapterze do odczytu danych (np. dla asystenta AI lub globalnej wyszukiwarki), bez ingerencji w kod źródłowy aplikacji.

## Rejestr aplikacji (portal, `marcin-platform/index.html`)

`MARCIN_REGISTRY` definiuje kafelki w pierścieniu 3D i siatce portalu. Każdy wpis zawiera: `id`, `name`, `icon`, `color`, `url` (adres aplikacji), `desc`. Adresy są placeholderami i muszą zostać ustawione ręcznie po wdrożeniu każdej aplikacji (patrz `docs/MANUAL_CONFIGURATION.md`).

Obecne wpisy: `marcin-dom` (MARCIN DOM), `market-status` (Market Status), `monopoly` (Monopoly GO – Karty), `kalkulator` (Kalkulator Emerytalny).

## Aplikacje po integracji

### notatnik-mamy (MARCIN DOM)

React/Vite, Firebase RTDB (`marcin-dom`, `notatnik_mamy`). Moduły: notatnik, budżet, paragony, dokumenty, OCR, odczyt plików, dyktowanie głosowe, multimedia, ustawienia. Reguły baz: tylko właściciel (e-mail). SSO: klient `src/services/sso.ts`, weryfikacja sesji i `signInWithCustomToken` w `src/hooks/useAuth.ts`.

### Market Status

Python (silnik sygnałów/backtestów) + React/Vite frontend (`frontend-react`). Dane rynkowe publiczne (JSON); prywatne ustawienia w `localStorage`. Firebase Auth wyłącznie jako brama logowania. SSO: `src/services/sso.js`, `src/context/AuthContext.jsx`.

### MONOPOLY GO – Karty

Pojedynczy `index.html`, Firebase (`monopoly-go-c374f`, `marvel_album`), OCR (Tesseract.js). Kolekcje, karty, wyszukiwanie, filtrowanie, blitze, skanowanie. SSO: klient `window.MONOPOLY_SSO` w `index.html`.

### Kalkulator Emerytalny

Pojedynczy `index.html`, Firebase (`monopoly-go-c374f`, `kalkulator_emerytalny_warianty`), Chart.js. Formularze, warianty, symulacje, wyniki, wykresy, zestawienia, ustawienia. SSO: klient `window.KALKULATOR_SSO` w `index.html`.

## Adaptery i globalna wyszukiwarka (planowane)

Portal może odczytywać publiczne dane aplikacji (np. `output/*.json` Market Status, dane Firebase przez adapter) w ramach uprawnień zalogowanego użytkownika. Adaptery nie modyfikują danych aplikacji. Pełna integracja asystenta AI wymaga dalszej konfiguracji (patrz `docs/AI_ASSISTANT.md`).