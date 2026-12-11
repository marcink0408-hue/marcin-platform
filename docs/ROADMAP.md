# ROADMAP – LOGICZNA KOLEJNOŚĆ DALEJSZEGO ROZWOJU

Ekosystem rozwijany jest etapami, od fundamentu po integracje. Nie wykonujemy integracji produkcyjnych na tym etapie.

## Etap 1 – Fundament (teraz, zakończony)

- Repozytorium `marcin-platform` z dokumentacją (`docs/`).
- Design system: zmienne stylistyczne, komponenty, układ, responsywność (`design-system/css/`).
- Szkielet portalu głównego (HTML/CSS/JS).
- Decyzje architektoniczne zapisane (`docs/DECISIONS.md`).

**Wynik:** gotowy fundament do dalszego rozwoju, brak atrap, brak integracji produkcyjnych.

## Etap 2 – Portal główny i logowanie (zrealizowano)

- Uruchomienie portalu głównego z pulpitem, kafelkami aplikacji, górnym paskiem, bocznym menu.
- Centralne uwierzytelnianie (Firebase Auth, Google, tylko właściciel).
- Jeden wspólny system logowania dla portalu.
- Brak płatnych usług.

## Etap 3 – Design system w produkcji (zrealizowano)

- Kolory Market Status pobrane z kodu i zapisane w `docs/DESIGN_SYSTEM.md` (sekcja 2).
- Wdrożenie wspólnych komponentów (przyciski, karty, tabele, modale, powiadomienia, wyszukiwarka) w portalu.
- Identyczny układ górnego paska i bocznego menu w portalu.
- Wariant jasny zmiennych CSS dla aplikacji o jasnym motywie (np. notatnik-mamy).

## Etap 4 – Centralny pulpit i nawigacja (zrealizowano)

- **Centralny pulpit** (`portal/src/index.html`) z pierścieniem 3D, szybkim dostępem, globalną wyszukiwarką, asystentem AI, powiadomieniami i ustawieniami.
- **Rejestr aplikacji** (`portal/src/js/app-registry.js`) – centralne źródło metadanych z flagami integracyjnymi (`aiIntegration`, `searchAdapter`, `notificationAdapter`).
- **Wspólny mechanizm okien szczegółów** (otwarcie, zamknięcie, powiększanie, przesuwanie, przewijanie, kontekst pod oknem, klawiatura, małe ekrany).
- **Jednolita nawigacja** między aplikacjami (kafelek, boczne menu, selektor w topbarze).
- **Globalna wyszukiwarka** (`portal/src/js/global-search.js`) – rozszerzalny mechanizm dostawców (`SearchProvider`), wyniki z rejestru aplikacji i zarejestrowanych adapterów.
- **Centralny asystent AI** (`portal/src/js/ai-assistant.js`) – panel czatu, zarządzanie kontekstem, historia rozmów, abstrakcja dostawcy modelu (`AIModelProvider`), adaptery aplikacji (`AppAdapter`). Domyślnie `DemoProvider` (brak rzeczywistego dostawcy AI).
- **Centrum powiadomień** (`portal/src/js/notifications.js`) – licznik nieprzeczytanych, źródło, data, treść, link do aplikacji, oznaczanie jako przeczytane.
- **Ustawienia użytkownika** – panel z danymi konta, listą aplikacji ekosystemu, informacjami o design systemie.
- **prefers-reduced-motion** – obsługa zmniejszonego ruchu dla dostępności.
- **Responsywność** – dostosowanie paneli do urządzeń mobilnych.

## Etap 5 – Podłączenie pierwszej aplikacji

- Wybranie jednej aplikacji do podłączenia jako pilotaż (np. Market Status lub MONOPOLY GO---KARTY).
- Stworzenie adaptera danych aplikacji (wyszukiwarka, szczegóły, uprawnienia).
- Integracja z globalną wyszukiwarką i asystentem AI (architektura, bez kosztownej implementacji AI).
- Weryfikacja, że aplikacja działa niezależnie i używa design systemu.

## Etap 6 – Podłączenie pozostałych aplikacji

- Podłączenie `notatnik-mamy`, `KALKULATOR-EMERYTALNY` i pozostałej aplikacji zgodnie z `docs/APP_INTEGRATION.md`.
- Każda aplikacja wdrażana niezależnie, bez przebudowy kodu źródłowego.

## Etap 7 – Centralny asystent AI (opcjonalnie, po zgode)

- Wdrożenie centralnego asystenta AI zgodnie z `docs/AI_ASSISTANT.md`.
- Tylko po uzyskaniu zgody użytkownika na ewentualne koszty usług AI.
- Brak automatycznego dostępu do wszystkich baz; dostęp kontrolowany przez uprawnienia.

## Etap 8 – SSO i rozwój dalszy (zaimplementowane w kodzie, oczekujące na wdrożenie)

- Backend sesji SSO zaimplementowany (`marcin-platform/sso-backend/server.js`): weryfikacja tokena ID Firebase po stronie serwera (`Authorization: Bearer <idToken>`), wymuszenie właściciela (`marcink0408@gmail.com` + email_verified), rate limiting, endpointy `/api/session/health`, `/api/session/login`, `/api/session/verify`, `/api/session/custom-token`, `/api/session/logout`, `/api/session/global-logout`, obsługa wielu projektów Firebase (revokeRefreshTokens we wszystkich projektach przy globalnym wylogowaniu). Brak ciasteczek, brak third-party cookies.
- Klienci SSO zaimplementowani we wszystkich aplikacjach (`notatnik-mamy`, `market-status`, `MONOPOLY-GO---KARTY`, `KALKULATOR-EMERYTALNY`) z obsługą `loginWithIdToken(idToken)`, `logout(getIdToken)`, `customToken(idToken, projectId)` — komunikacja przez Bearer token.
- Jedno logowanie Google (projekt `marcin-dom`): sesja współdzielona przez IndexedDB na tej samej domenie — dostęp do wszystkich aplikacji bez ponownego logowania, po odświeżeniu strony i przy bezpośrednim wejściu.
- Kontrola właściciela po stronie klienta i serwera w każdej aplikacji — tylko `marcink0408@gmail.com` ma dostęp.
- Reguły baz danych (właściciel + email_verified) zaimplementowane w kodzie, oczekujące na wdrożenie w Firebase Console.
- **Oczekujące na wdrożenie przez właściciela:** wdrożenie backendu SSO (HTTPS) tylko dla globalnego wylogowania, zmienne `VITE_SSO_BACKEND_URL` w aplikacjach, certyfikat usługi Firebase w backendu, CORS oraz reguły baz w Firebase Console. Do momentu wdrożenia backendu aplikacje działają z własnym logowaniem Google (Firebase Auth na jednej domenie) — logowanie raz, dostęp we wszystkich aplikacjach, brak scentralizowanego odwoływania tokenów.
- Redesign wizualny wszystkich pięciu aplikacji zgodnie z centralnym design systemem (`marcin-platform/design-system/`): spójna typografia, odstępy, karty, panele, formularze, tabele, przyciski, modale, powiadomienia, animacje, responsywność.
- Dodawanie kolejnych aplikacji w przyszłości zgodnie z tym samym schematem.
- Niezależne wdrażanie każdej aplikacji.

## Zasady przy wdrażaniu każdego etapu

1. Nie modyfikuj istniejących repozytoriów aplikacji.
2. Nie dodawaj płatnych usług bez zgody użytkownika.
3. Nie twórz atrap ani nie deklaruj jako działającego tego, co jest tylko zaplanowane.
4. Każdy etap musi być zgodny z `docs/DESIGN_SYSTEM.md`, `docs/WINDOWS_AND_NAVIGATION.md`, `docs/AUTH_AND_SECURITY.md`.
5. Przed każdym etapem przeczytać `docs/DECISIONS.md`.
