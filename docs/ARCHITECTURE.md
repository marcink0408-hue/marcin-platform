# Architektura techniczna – MARCIN PLATFORM

## Przegląd ekosystemu
MARCIN PLATFORM to jeden portal główny i cztery niezależne aplikacje. Każda aplikacja zachowuje własne repozytorium, historię Git, cykl wdrożeniowy, dane i technologię. Portal jest centralnym punktem dostępu i zarządzania; awaria portalu lub jednego modułu nie uniemożliwia działania pozostałych aplikacji ani nie powoduje utraty danych.

| Repozitorium | Gałąź | Technologia | Baza |
|---|---|---|---|
| marcin-platform | main | HTML/CSS/JS (portal, design system, backend SSO) | — |
| market-status | v3 | Python (silnik) + React/Vite (frontend-react) | Pliki JSON (`output/`/`data/`) + `localStorage` |
| notatnik-mamy | main | React 18 + Vite + TypeScript + Tailwind | Firebase RTDB (projekt `marcin-dom`) |
| MONOPOLY-GO---KARTY | main | HTML/JS + jQuery + Tesseract.js (OCR) | Firebase RTDB (projekt `monopoly-go-c374f`, `marvel_album`) |
| KALKULATOR-EMERYTALNY | main | HTML/JS + Chart.js | Firebase RTDB (projekt `monopoly-go-c374f`, `kalkulator_emerytalny_warianty`) |

## Filary architektury

- Niezależność repozytoriów – aplikacje nie są łączone ani przenoszone do jednego repo.
- Wspólny portal – pulpit, pierścień 3D, nawigacja, topbar, logowanie, ustawienia, okna, powiadomienia, prezentacja aplikacji.
- Wspólny design system – `marcin-platform/design-system/`; lokalne kopie w `vendor/design-system/css/` w każdej aplikacji (brak zależności od zewnętrznego CDN).
- Centralne uwierzytelnianie – portal loguje przez Google (Firebase Auth); backend SSO wystawia ciasteczko sesji; aplikacje rozpoznają sesję bez ponownego logowania (po wdrożeniu backendu i domeny).
- Bezpieczna komunikacja – reguły baz (tylko właściciel), brak sekretów w frontendzie, ciasteczka `HttpOnly`/`Secure`/`SameSite=None`, brak tokenów w URL.
- Niezależne wdrażanie – każda aplikacja osobno (GitHub Pages / Firebase Hosting); brak mikrousług i płatnych usług.

## Przepływ SSO (docelowy)

1. Użytkownik loguje się w portalu przez Google (Firebase Auth).
2. Portal wysyła token ID do backendu SSO (`POST /api/session/login`); backend weryfikuje przez Firebase Admin i wystawia ciasteczko sesji.
3. Użytkownik otwiera aplikację; aplikacja weryfikuje sesję (`GET /api/session/verify`). Jeśli aktywna, pomija ekran logowania i loguje się w lokalnym Firebase Auth przez niestandardowy token (`POST /api/session/custom-token` → `signInWithCustomToken`).
4. Wylogowanie z portalu (`POST /api/session/global-logout`) czyści ciasteczka i odwołuje odświeżanie Firebase (`revokeRefreshTokens`).

## Ograniczenia obecnego hostingu

Aplikacje są na różnych originach (GitHub Pages / Firebase Hosting). Firebase Auth nie współdzieli sesji między originami automatycznie. Pełne SSO bez ponownego logowania wymaga wdrożenia backendu SSO, wspólnej domeny (lub wspólnej domeny ciasteczka), CORS, autoryzowanych domen Firebase oraz certyfikatu usługi Firebase. Do momentu przeprowadzenia tych czynności ręcznych aplikacje działają z własnym logowaniem.