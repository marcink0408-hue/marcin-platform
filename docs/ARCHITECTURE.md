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

## Przepływ SSO (stan w kodzie)

Wszystkie aplikacje działają na tej samej domenie (`marcink0408-hue.github.io`, różne ścieżki). Firebase Auth przechowuje sesję w IndexedDB/localStorage, który jest współdzielony między wszystkimi ścieżkami tej samej domeny — nie wymaga ciasteczek third-party.

1. Użytkownik loguje się w portalu lub dowolnej aplikacji przez Google (Firebase Auth, projekt `marcin-dom`). Po stronie klienta sprawdzany jest adres e-mail oraz `email_verified === true` — tylko `marcink0408@gmail.com` z zweryfikowanym e-mailem ma dostęp.
2. Aplikacja wysyła token ID Firebase do backendu SSO (`POST /api/session/login` z nagłówkiem `Authorization: Bearer <idToken>`); backend weryfikuje token przez Firebase Admin, wymusza właściciela i zweryfikowany e-mail, wystawia sesję `marcin_session`.
3. Użytkownik otwiera inną aplikację — Firebase Auth wykrywa istniejącą sesję w IndexedDB (ta sama domena, ten sam projekt `marcin-dom`), `onAuthStateChanged` przekazuje użytkownika, aplikacja sprawdza właściciela i `email_verified` i udostępnia interfejs. Brak ponownego logowania.
4. Aplikacje Monopoly GO i Kalkulator Emerytalny (dane w projekcie `monopoly-go-c374f`): po zalogowaniu w `marcin-dom` wymieniają ID token na Firebase Custom Token dla `monopoly-go-c374f` (`POST /api/session/custom-token`) i wywołują `signInWithCustomToken` w osobnej instancji Auth tego projektu, dzięki czemu reguły RTDB (`auth != null && auth.token.email === 'marcink0408@gmail.com' && auth.token.email_verified === true`) działają.
5. Wylogowanie z dowolnej aplikacji (`POST /api/session/global-logout`) czyści ciasteczko sesji, odwołuje `revokeRefreshTokens(uid)` we WSZYSTKIE skonfigurowane projekty Firebase (`marcin-dom` i `monopoly-go-c374f`) i wyloukowuje Firebase Auth lokalnie — dostęp jest unieważniony we wszystkich aplikacjach.

## Centralny pulpit (dashboard)

Portal główny (`marcin-platform/portal/src/index.html`) pełni rolę centralnego pulpitu ekosystemu. Zawiera:

| Komponent | Opis |
|-----------|------|
| Pierścień 3D | Interaktywna nawigacja między aplikacjami, generowana dynamicznie z `MARCIN_REGISTRY`. Obsługuje mysz, dotyk i klawiaturę. |
| Szybki dostęp | Siatka kafelków aplikacji z rejestru, zawsze widoczna. |
| Boczne menu | Nawigacja po portalu i aplikacjach, zwijane na małych ekranach. |
| Globalna wyszukiwarka | Pole w topbarze, przeszukuje rejestr aplikacji i zarejestrowane adaptery wyszukiwania. |
| Centralny asystent AI | Panel czatu dostępny z każdego miejsca przez FAB i przycisk w topbarze. Architektura z plugowalnym dostawcą modelu i adapterami aplikacji. |
| Powiadomienia | Centrum powiadomień z licznikiem nieprzeczytanych, źródłem, datą, treścią i linkiem do aplikacji. |
| Ustawienia użytkownika | Panel z danymi konta, listą aplikacji ekosystemu i informacjami o design systemie. |
| System okien | Mechanizm okien szczegółowych (przesuwane, maksymalizowane, zamykane). |

Rejestr aplikacji (`portal/src/js/app-registry.js`) jest centralnym źródłem metadanych dla wszystkich aplikacji. Każda aplikacja jest rejestrowana z: id, tytuł, opis, ikona, URL, kolor, grupa, kategoria, wersja, status, oraz flagi integracyjne (`aiIntegration`, `searchAdapter`, `notificationAdapter`).

## Centralny asystent AI

Asystent AI (`portal/src/js/ai-assistant.js`) implementuje architekturę modułową z rozdzieleniem odpowiedzialności:

| Warstwa | Odpowiedzialność | Plik |
|----------|------------------|------|
| Interfejs rozmowy | Panel czatu, historia wiadomości, pole wpisywania, stany ładowania i błędów | `ai-assistant.js` |
| Zarządzanie kontekstem | Bieżąca aplikacja użytkownika, kontekst sesji, dane użytkownika | `ai-assistant.js` |
| Historia rozmów | Przechowywanie wiadomości w pamięci sesji, możliwość nowej rozmowy | `ai-assistant.js` |
| Dostawca modelu AI | Abstrakcja `AIModelProvider` – wymienny bez zmiany UI i integracji | `ai-assistant.js` |
| Integracje z aplikacjami | Adaptery `AppAdapter` – każda aplikacja może zarejestrować własny adapter | `ai-assistant.js` |

Domyślnie używany jest `DemoProvider` – szkielet architektoniczny bez rzeczywistego dostawcy modelu. Aby podłączyć prawdziwy model AI, należy zaimplementować klasę dziedziczącą po `AIModelProvider` i zarejestrować ją przez `MARCIN_AI_ASSISTANT.setProvider()`.

Aktywne adaptery aplikacji:
- **MARCIN DOM** (`marcin-dom`) – `aiIntegration: true`, `searchAdapter: true`, `notificationAdapter: true`
- **Market Status** (`market-status`) – `aiIntegration: true`, `searchAdapter: true`, `notificationAdapter: true`
- **Monopoly GO – Karty** (`monopoly-go-karty`) – `aiIntegration: true`, `searchAdapter: true`, `notificationAdapter: true`
- **Kalkulator Emerytalny** (`kalkulator-emerytalny`) – `aiIntegration: true`, `searchAdapter: true`, `notificationAdapter: true`

Brak kluczy API w kodzie frontendowym. Brak płatnych usług. Brak fikcyjnych endpointów.

## Globalna wyszukiwarka

Wyszukiwarka (`portal/src/js/global-search.js`) używa rozszerzalnego mechanizmu dostawców (`SearchProvider`). Każda aplikacja może zarejestrować własny adapter wyszukiwania przez `MARCIN_GLOBAL_SEARCH.registerProvider()`. Wyniki zawierają nazwę źródła, nazwę aplikacji, opis i URL do przejścia. Nie pokazuje fikcyjnych wyników – jeśli aplikacja nie ma zarejestrowanego providera, nie jest symulowane przeszukiwanie.

## Powiadomienia

Centrum powiadomień (`portal/src/js/notifications.js`) prezentuje powiadomienia z aplikacji. Każda aplikacja może zarejestrować adapter powiadomień przez `MARCIN_NOTIFICATIONS.registerAdapter()`. Jeśli aplikacja nie ma adaptera, integracja jest oznaczana jako niepodłączona. Nie wymyśla powiadomień.

Ograniczenia obecnego hostingu

Aplikacje są na różnych ścieżkach tej samej domeny (`marcink0408-hue.github.io/*`). Firebase Auth współdzieli sesję przez IndexedDB w ramach jednej domeny — nie wymaga to ciasteczek third-party. Backend SSO (custom tokeny, globalne wylogowanie) wymaga wdrożenia na hoście HTTPS i ustawienia `VITE_SSO_BACKEND_URL`. Do momentu wdrożenia backendu aplikacje działają z własnym logowaniem Google (Firebase Auth), bez centralnego zarządzania sesją i bez globalnego wylogowania.

GitHub Pages to hosting statyczny — nie może przechowywać sekretów ani realizować serwerowej ochrony; backend SSO musi być osobną usługą HTTPS.