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

## Filary uwierzytelniania (SSO)

Wszystkie aplikacje ekosystemu działają na tej samej domenie (`marcink0408-hue.github.io`, różne ścieżki) i korzystają z JEDNEGO centralnego projektu Firebase `marcin-dom` do uwierzytelniania. Firebase Auth przechowuje sesję w IndexedDB, który jest współdzielony automatycznie między wszystkimi ścieżkami tej samej domeny — nie wymaga ciasteczek third-party ani osobnej domeny.

1. Użytkownik loguje się raz przez Google w dowolnej aplikacji lub portalu (Firebase Auth, projekt `marcin-dom`). Po stronie klienta sprawdzany jest adres e-mail — tylko `marcink0408@gmail.com` ma dostęp.
2. Po zalogowaniu aplikacja wysyła Firebase ID token do backendu SSO (`POST /api/session/login` z nagłówkiem `Authorization: Bearer <idToken>`). Backend weryfikuje token przez Firebase Admin i rejestruje sesję użytkownika (bez ciasteczek). ID token służy wyłącznie do globalnego wylogowania.
3. Przy wejściu do każdej aplikacji `onAuthStateChanged` wykrywa istniejącą sesję Firebase Auth w IndexedDB (ten sam origin, ten sam projekt) i przywraca użytkownika — nie ma potrzeby ponownego wyświetlania okna Google.
4. Backend SSO (@marcin-platform/sso-backend) służy wyłącznie do globalnego wylogowania: wywołuje `revokeRefreshTokens(uid)` we wszystkich skonfigurowanych projektach Firebase (`marcin-dom`, `monopoly-go-c374f`), unieważniając sesje i odświeżanie tokenów we wszystkich aplikacjach.
5. Brak tokenów w URL, brak długotrwałych tokenów w `localStorage`/`sessionStorage`, brak ciasteczek `SameSite=None` (third-party cookies).

## Globalne wylogowanie

Wylogowanie z dowolnej aplikacji:
1. Wysyła `POST /api/session/global-logout` z `Authorization: Bearer <idToken>` do backendu SSO.
2. Backend wywołuje `admin.auth().revokeRefreshTokens(uid)` we wszystkich skonfigurowanych projektach Firebase, unieważniając odświeżanie tokenów.
3. Lokalnie czyści sesję Firebase Auth (`signOut`) w bieżącej aplikacji.
4. Wszystkie pozostałe aplikacje utracą dostęp przy kolejnym odświeżeniu strony lub nächsten żądaniu do bazy (reguły baz wymagają ważnego tokena Firebase).

## Ograniczenia obecnego hostingu

Firebase Auth współdzieli sesję przez IndexedDB w ramach jednej domeny (`marcink0408-hue.github.io`). Dzięki temu podstawowe SSO (jedno logowanie, dostęp po odświeżeniu, bezpośrednie wejście) działa bez żadnego backendu i bez ciasteczek cross-origin.

Backend SSO jest opcjonalny i służy tylko do globalnego wylogowania (revokeRefreshTokens). Pełne globalne wylogowanie wymaga wdrożenia backendu SSO na hoście HTTPS i ustawienia `VITE_SSO_BACKEND_URL` w każdej aplikacji. Do momentu wdrożenia backendu aplikacje działają z własnym logowaniem Google (Firebase Auth na jednej domenie) — logowanie raz, dostęp we wszystkich aplikacjach, ale brak scentralizowanego odwoływania tokenów.

GitHub Pages to hosting statyczny — nie może przechowywać sekretów ani realizować serwerowej ochrony; backend SSO musi być osobną usługą HTTPS.