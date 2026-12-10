# MARCIN PLATFORM – Instrukcja konfiguracji ręcznej

Wszystkie prawdziwe sekrety (klucze API, hasła, tokeny, certyfikaty usługi) są placeholderami – nie są w tym dokumencie ani w kodzie źródłowym.

## 1. Wykonane w kodzie (brak działań ręcznych)

- Reguły bezpieczeństwa baz: `notatnik_mamy`, `marvel_album`, `kalkulator_emerytalny_warianty` – tylko właściciel (e-mail), domyślna odmowa (pliki `database.rules.json` w każdym repozytorium).
- Usunięcie prawdziwych kluczy Firebase z publicznych `index.html` (MONOPOLY, KALKULATOR) – zastąpione placeholderami.
- Poprawa `.env.example` notatnik-mamy na projekt `marcin-dom` i RTDB `https://marcin-dom-default-rtdb.europe-west1.firebasedatabase.app`.
- Centralny design system `marcin-platform/design-system/` (wersja 1.0.0) + skrypt `sync.js` z lokalnymi kopiami `vendor/` we wszystkich aplikacjach.
- Portal MARCIN PLATFORM (`marcin-platform/index.html`): pulpit, pierścień 3D, nawigacja, topbar, logowanie, ustawienia, okna, powiadomienia, rejestr aplikacji.
- Niezależny backend SSO (`marcin-platform/sso-backend/`): `server.js`, `package.json`, `.env.example` – endpoints `/api/session/health`, `/api/session/login`, `/api/session/verify`, `/api/session/custom-token`, `/api/session/logout`, `/api/session/global-logout`.
- Klienci SSO w aplikacjach: `notatnik-mamy` (`src/services/sso.ts`, `src/hooks/useAuth.ts`), `market-status` (`src/services/sso.js`, `src/context/AuthContext.jsx`), `MONOPOLY` (`window.MONOPOLY_SSO`), `KALKULATOR` (`window.KALKULATOR_SSO`).

## 2. Wymagające ręcznej konfiguracji

### Firebase Console (projekt używany do Auth, np. `marcin-dom`)

1. Utwórz/wybierz projekt Firebase.
2. Build → Authentication → Metody logowania: włącz **Google**.
3. Build → Authentication → Ustawienia → Autoryzowane domeny: dodaj domeny portalu i aplikacji (np. `*.github.io`, własna domena, `localhost` dla dev).
4. Ustawienia projektu → Ogólne: dodaj aplikację webową, skopiuj konfigurację Firebase (apiKey, authDomain, projectId, appId, databaseURL).

### Google Cloud – ekran zgody OAuth

Google Cloud Console → API i usługi → Ekran zgody OAuth: nazwa aplikacji „MARCIN PLATFORM”, e-mail wsparcia/kontaktowy, domeny autoryzowane. Wymagane dla Google Sign-In w produkcji.

### Firebase Realtime Database – reguły każdej bazy

W każdym projekcie Firebase: Build → Realtime Database → Reguły, wklej treść odpowiedniego pliku `database.rules.json` (lub `firebase deploy`):

- `marcin-dom` / `notatnik_mamy` – właściciel `marcink0408@gmail.com` (zastąp swoim adresem w razie potrzeby).
- `monopoly-go-c374f` / `marvel_album` – właściciel (e-mail).
- `monopoly-go-c374f` / `kalkulator_emerytalny_warianty` – właściciel (e-mail).
### GitHub Actions Secrets (w każdym repozytorium aplikacji)

Settings → Secrets and variables → Actions: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_DATABASE_URL`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_OWNER_EMAIL`, `VITE_SSO_BACKEND_URL`. Plik `.env` nie jest commitowany.

### Zmienne środowiskowe per aplikacja

Skopiuj `.env.example` na `.env` (dev) lub ustaw w GitHub Secrets (produkcja). Uzupełnij prawdziwymi wartościami z Firebase Console. Dla MONOPOLY i KALKULATOR (czysty HTML) placeholdery w `index.html` zastąp rzeczywistymi wartościami lub zewnętrznym plikiem konfiguracyjnym.

### Backend SSO (`marcin-platform/sso-backend/`)

1. Wdróż `server.js` na darmowym hoście (np. Render/Railway) jako usługę Node.js.
2. Zmienne środowiskowe backendu: `PORT`, `BACKEND_URL` (adres publiczny backendu), `COOKIE_DOMAIN` (wspólna domena ciasteczka, np. `.twojadomena.example`), `CORS_ORIGIN` (lista originów portalu i aplikacji), `FIREBASE_SERVICE_ACCOUNT` (cała zawartość pliku JSON klucza konta usługi Firebase jako jedna zmienna).
3. Klucz konta usługi: Firebase Console → Ustawienia projektu → Konta usługi → Generuj nowy klucz prywatny. Nigdy nie commituj tego pliku.

### Domena i DNS (wymagane dla pełnego SSO)

Aplikacje na różnych originach nie współdzielą automatycznie sesji Firebase Auth. Dla pełnego SSO skonfiguruj:
- wspólną domenę (lub wspólną domenę ciasteczka `COOKIE_DOMAIN`) dla portalu i aplikacji,
- rekordy DNS (A/CNAME) wskazujące na portal i backend SSO,
- autoryzowane domeny w Firebase Auth obejmujące te originy.

### GitHub Pages

Każde repozytorium aplikacji: Settings → Pages → Source „Deploy from a branch”, wybierz gałąź i katalog, Save. Portal `marcin-platform`同样 (główny katalog, plik `index.html`).

### Konfiguracja ciasteczek i adresów callback

Ciasteczko sesji `marcin_session`: `HttpOnly`, `Secure`, `SameSite=None`, domena `COOKIE_DOMAIN`, ścieżka `/`. CORS backendu (`CORS_ORIGIN`) musi obejmować originy portalu i aplikacji z `credentials: true`. Nie przekazuj tokenów w URL; nie używaj niezabezpieczonego `postMessage`.

### Wymagane ustawienia produkcyjne

- Firebase Auth: Google włączone, autoryzowane domeny ustawione, ekran zgody OAuth opublikowany (nie tryb testowy z ograniczoną listą użytkowników).
- Reguły baz wdrożone (nie `.read: true` / `.write: true`).
- Backend SSO dostępny przez HTTPS, ciasteczka `Secure`/`SameSite=None`.
- Zmienne `VITE_*` ustawione w GitHub Secrets, nie w kodzie.

## 3. Oczekujące na wdrożenie (po wdrożeniu kodu i powyższej konfiguracji)

- Wdrożenie backendu SSO i ustawienie `VITE_SSO_BACKEND_URL` w każdej aplikacji.
- Wpisanie prawdziwych adresów URL aplikacji w `MARCIN_REGISTRY` (`marcin-platform/index.html`).
- Wdrożenie reguł Firebase w Firebase Console dla wszystkich trzech baz.
- Włączenie GitHub Pages i wdrożenie aplikacji na swoje adresy.
- Testowanie logowania SSO: portal → aplikacja bez ponownego logowania; globalne wylogowanie.

## 4. Ograniczenia obecnego hostingu (nie do usunięcia samoistnie przez kod)

- Aplikacje hostowane na różnych originach (GitHub Pages / Firebase Hosting) – Firebase Auth nie współdzieli sesji między originami bez backendu i wspólnej domeny/ciasteczka.
- GitHub Pages to hosting statyczny – nie może przechowywać sekretów ani realizować serwerowej ochrony; backend SSO musi być osobną usługą.
- Pełne SSO (jedno logowanie dla wszystkich aplikacji bez ponownego wyświetlania ekranu) nie jest aktywne do momentu wdrożenia backendu SSO, domeny, CORS i certyfikatu usługi Firebase. Do tego czasu aplikacje wymagają osobnego logowania Google (zgodnie z kodem).
