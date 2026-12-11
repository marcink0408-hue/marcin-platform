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

Wszystkie aplikacje działają na tej samej domenie (`marcink0408-hue.github.io`, różne ścieżki). Firebase Auth przechowuje sesję w IndexedDB, który jest współdzielony między wszystkimi ścieżkami tej samej domeny — nie wymaga ciasteczek third-party.

1. Użytkownik loguje się w portalu lub dowolnej aplikacji przez Google (Firebase Auth). Po stronie klienta sprawdzany jest adres e-mail — tylko `marcink0408@gmail.com` ma dostęp.
2. Portal (lub aplikacja) wysyła token ID Firebase do backendu SSO (`POST /api/session/login` z CSRF); backend weryfikuje token przez Firebase Admin, wymusza właściciela i wystawia sesję `marcin_session` (HttpOnly, Secure, SameSite=None).
3. Użytkownik otwiera inną aplikację — Firebase Auth wykrywa istniejącą sesję w IndexedDB (ta sama domena), `onAuthStateChanged` przekazuje użytkownika, aplikacja sprawdza właściciela i udostępnia interfejs. Brak ponownego logowania.
4. Opcjonalnie: aplikacja może pobrać Firebase Custom Token z backendu SSO (`POST /api/session/custom-token`) i wywołać `signInWithCustomToken` dla lokalnej sesji Auth w swoim projekcie Firebase (dostęp do RTDB zgodnie z regułami).
5. Wylogowanie z dowolnej aplikacji (`POST /api/session/global-logout`) czyści ciasteczka sesji, odwołuje `revokeRefreshTokens(uid)` w obu projektach Firebase i wyloukowuje Firebase Auth lokalnie — dostęp jest unieważniony we wszystkich aplikacjach.

## Ograniczenia obecnego hostingu

Aplikacje są na różnych ścieżkach tej samej domeny (`marcink0408-hue.github.io/*`). Firebase Auth współdzieli sesję przez IndexedDB w ramach jednej domeny — nie wymaga to ciasteczek third-party. Backend SSO (custom tokeny, globalne wylogowanie) używa ciasteczek `SameSite=None`, które mogą być blokowane przez przeglądarki przy cross-origin wywołaniach. W takim przypadku podstawowe logowanie Firebase Auth (jedna domena) nadal działa, ale funkcje backendowe SSO mogą być niedostępne.

Pełne SSO z globalnym wylogowaniem wymaga wdrożenia backendu SSO na hoście HTTPS i ustawienia `VITE_SSO_BACKEND_URL` w każdej aplikacji. Do momentu wdrożenia backendu aplikacje działają z własnym logowaniem Google (Firebase Auth), bez centralnego zarządzania sesją.

GitHub Pages to hosting statyczny — nie może przechowywać sekretów ani realizować serwerowej ochrony; backend SSO musi być osobną usługą HTTPS.