# MARCIN PLATFORM – Instrukcja konfiguracji ręcznej

Wszystkie prawdziwe sekrety (klucze API, hasła, tokeny, certyfikaty usługi) są placeholderami – nie są w tym dokumencie ani w kodzie źródłowym.

## 1. Wykonane w kodzie (brak działań ręcznych)

- Reguły bezpieczeństwa Firebase Realtime Database: `notatnik_mamy`, `marvel_album`, `kalkulator_emerytalny_warianty` – tylko właściciel z zweryfikowanym e-mailem (`auth.token.email === 'marcink0408@gmail.com' && auth.token.email_verified === true`), domyślna odmowa.
- Usunięcie prawdziwych kluczy Firebase z publicznych `index.html` (MONOPOLY, KALKULATOR) – zastąpione pustymi wartościami/placeholderami.
- Centralny design system `marcin-platform/design-system/` (zmienne CSS, komponenty: przyciski, karty, tabele, formularze, modale, powiadomienia, listy, avatary, breadcrumb, tabs, paginacja, skeleton, empty state) + lokalne kopie `vendor/` we wszystkich aplikacjach.
- Portal MARCIN PLATFORM (`marcin-platform/index.html`): pulpit, pierścień 3D, nawigacja, topbar, logowanie, ustawienia, okna, powiadomienia, rejestr aplikacji, kontrola właściciela.
- Niezależny backend SSO (`marcin-platform/sso-backend/`): `server.js`, `package.json`, `.env.example` – endpoints `/api/session/health`, `/api/session/login`, `/api/session/verify`, `/api/session/custom-token`, `/api/session/logout`, `/api/session/global-logout`. Komunikacja przez `Authorization: Bearer <idToken>` (brak ciasteczek, brak third-party cookies).
- Klienci SSO we wszystkich aplikacjach z obsługą `loginWithIdToken(idToken)`, `logout(getIdToken)`, `customToken(idToken, projectId)` — komunikacja przez Bearer token.
- Kontrola właściciela (`marcink0408@gmail.com`) po stronie klienta i serwera w każdej aplikacji: portal, notatnik-mamy, market-status, MONOPOLY-GO---KARTY, KALKULATOR-EMERYTALNY.

## 2. Wymagające ręcznej konfiguracji

### 2.1 Firebase Console – projekt `marcin-dom` (Auth + RTDB dla wszystkich aplikacji)

Wszystkie aplikacje korzystają z JEDNEGO projektu Firebase `marcin-dom` do uwierzytelniania (sesja współdzielona przez IndexedDB na tej samej domenie). Realtime Database jest niezależna per aplikacja.

1. Firebase Console → wybierz projekt `marcin-dom`.
2. Build → Authentication → Metody logowania: włącz **Google**.
3. Build → Authentication → Ustawienia → Autoryzowane domeny: dodaj `marcink0408-hue.github.io` oraz `localhost` (dla dev).
4. Ustawienia projektu → Ogólne: dodaj aplikację webową, skopiuj konfigurację (apiKey, authDomain, projectId, appId).
5. Build → Realtime Database → Reguły: wklej treść odpowiedniego pliku `database.rules.json` (patrz sekcja 2.8).

### 2.2 Firebase Console – projekt `monopoly-go-c374f` (RTDB dla Monopoly i Kalkulator)

Ten projekt służy wyłącznie jako baza danych (RTDB) dla Monopoly GO i Kalkulatora. Uwierzytelnianie odbywa się w projekcie `marcin-dom` (custom tokeny wystawiane przez backend SSO).

1. Firebase Console → wybierz projekt `monopoly-go-c374f`.
2. Build → Authentication → Metody logowania: włącz **Google** (wymagane dla poprawnego działania custom tokenów w tym projekcie).
3. Build → Authentication → Ustawienia → Autoryzowane domeny: dodaj `marcink0408-hue.github.io` oraz `localhost`.
4. Build → Realtime Database → Reguły: wklej treść `MONOPOLY-GO---KARTY/database.rules.json` oraz `KALKULATOR-EMERYTALNY/database.rules.json` (właściciel tylko).

### 2.3 Google Cloud – ekran zgody OAuth

Google Cloud Console → API i usługi → Ekran zgody OAuth:
- Nazwa aplikacji: „MARCIN PLATFORM”
- E-mail wsparcia: właściciel konta
- Domeny autoryzowane: `marcink0408-hue.github.io`
- Użytkownicy testowi: dodaj `marcink0408@gmail.com` (w trybie testowym)
- W trybie produkcyjnym: opublikuj ekran zgody (usunięcie ograniczenia listy użytkowników).

### 2.4 Klucze kont usługi Firebase Admin (dla backendu SSO – opcjonalny, tylko globalne wylogowanie)

Dla każdego projektu Firebase (`marcin-dom`, `monopoly-go-c374f`):
1. Firebase Console → Ustawienia projektu → Konta usługi.
2. „Generuj nowy klucz prywatny” → pobierz plik JSON.
3. Zawartość pliku JSON wklej jako wartość zmiennej środowiskowej backendu (patrz sekcja 2.6).
4. Nigdy nie commituj kluczy do repozytorium.

### 2.5 Zmienne środowiskowe per aplikacja (GitHub Secrets)

Każde repozytorium aplikacji: Settings → Secrets and variables → Actions:

| Zmienna | Opis |
|---|---|
| `VITE_FIREBASE_API_KEY` | klucz API Firebase (projekt `marcin-dom`) |
| `VITE_FIREBASE_AUTH_DOMAIN` | authDomain Firebase (`marcin-dom`) |
| `VITE_FIREBASE_PROJECT_ID` | projectId Firebase (`marcin-dom`) |
| `VITE_FIREBASE_APP_ID` | appId Firebase (`marcin-dom`) |
| `VITE_FIREBASE_DATABASE_URL` | URL RTDB (opcjonalnie, dla notatnik-mamy i kalkulator, projekt `marcin-dom` lub `monopoly-go-c374f`) |
| `VITE_OWNER_EMAIL` | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | publiczny adres backendu SSO (np. `https://sso-backend.render.com`); opcjonalny — tylko do globalnego wylogowania |

Plik `.env` nie jest commitowany. W dev kopiuj `.env.example` na `.env` i uzupełnij.

### 2.6 Backend SSO (`marcin-platform/sso-backend/`) — opcjonalny, tylko globalne wylogowanie

1. Wdróż `server.js` na darmowym hoście Node.js (np. Render, Railway, Koyeb) jako usługę HTTPS.
2. Zmienne środowiskowe backendu:
   - `PORT` (np. 3000 lub PORT z hosta)
   - `BACKEND_URL` (publiczny adres backendu, np. `https://sso-backend.render.com`)
   - `CORS_ORIGIN` (np. `https://marcink0408-hue.github.io`)
   - `FIREBASE_PORTAL_PROJECT_ID` = `marcin-dom`
   - `FIREBASE_SERVICE_ACCOUNTS` = JSON mapujący projectId → zawartość klucza konta usługi, np. `{"marcin-dom":"{...}","monopoly-go-c374f":"{...}"}`
   - `AUTHZ_CUSTOM_TOKEN_PROJECTS` = `marcin-dom,monopoly-go-c374f`
   - `OWNER_EMAIL` = `marcink0408@gmail.com`
   - `LOGIN_MAX_REQUESTS` = `10` (na IP, na 10 minut)
   - `LOGIN_WINDOW_MS` = `600000`
3. Klucz konta usługi: Firebase Console → Ustawienia projektu → Konta usługi → Generuj nowy klucz prywatny. Nigdy nie commituj tego pliku.

### 2.7 GitHub Pages

Każde repozytorium aplikacji: Settings → Pages → Source „Deploy from a branch”, wybierz gałąź i katalog, Save.

Adresy aplikacji (do wpisania w `MARCIN_REGISTRY` w `marcin-platform/index.html`):
- Portal: `https://marcink0408-hue.github.io/marcin-platform/` (lub główny katalog repo)
- MARCIN DOM (notatnik-mamy): `https://marcink0408-hue.github.io/notatnik-mamy/`
- Market Status: `https://marcink0408-hue.github.io/market-status/`
- Monopoly GO – Karty: `https://marcink0408-hue.github.io/MONOPOLY-GO---KARTY/`
- Kalkulator Emerytalny: `https://marcink0408-hue.github.io/KALKULATOR-EMERYTALNY/`

### 2.8 Reguły baz danych – wdrożenie

Zmiana pliku `database.rules.json` w repozytorium **nie wdraża** reguł do Firebase Console. Dla każdej bazy:

1. Firebase Console → Build → Realtime Database → Reguły.
2. Wklej treść odpowiedniego pliku `database.rules.json`.
3. Kliknij „Opublikuj”.

## 3. Procedura pierwszego logowania

1. Otwórz dowolną aplikację lub portal: `https://marcink0408-hue.github.io/marcin-platform/`.
2. Kliknij „Zaloguj przez Google”.
3. Wybierz konto `marcink0408@gmail.com` (tylko to konto ma dostęp).
4. Po zalogowaniu sesja Firebase Auth jest zapisana w IndexedDB (ten sam origin, ten sam projekt `marcin-dom`).
5. Przejdź do dowolnej innej aplikacji z paska bocznego lub pierścienia 3D – sesja jest już aktywna (onAuthStateChanged przywraca użytkownika), brak ponownego logowania.
6. (Opcjonalnie) Jeśli backend SSO jest wdrożony i `VITE_SSO_BACKEND_URL` ustawiony, sesja jest także zarejestrowana w backendzie do celów globalnego wylogowania.

## 4. Procedura globalnego wylogowania

1. W dowolnej aplikacji kliknij „Wyloguj (wszędzie)” (lub odpowiednik w nagłówku).
2. Aplikacja wysyła `POST /api/session/global-logout` z `Authorization: Bearer <idToken>` do backendu SSO (jeśli skonfigurowany).
3. Backend wywołuje `revokeRefreshTokens(uid)` we wszystkich skonfigurowanych projektach Firebase (`marcin-dom`, `monopoly-go-c374f`), unieważniając odświeżanie tokenów.
4. Firebase Auth w każdej aplikacji jest wyloukowany lokalnie (signOut).
5. Dostęp do wszystkich aplikacji jest unieważniony przy kolejnym odświeżeniu lub żądaniu do bazy.

## 5. Ograniczenia obecnej infrastruktury i przeglądarek

- Aplikacje na różnych ścieżkach tej samej domeny (`marcink0408-hue.github.io/*`) współdzielą sesję Firebase Auth przez IndexedDB — nie wymaga to ciasteczek third-party ani osobnej domeny.
- Podstawowe SSO (jedno logowanie, dostęp po odświeżeniu, bezpośrednie wejście) działa bez żadnego backendu i bez ciasteczek cross-origin.
- Backend SSO jest opcjonalny i służy wyłącznie do globalnego wylogowania (revokeRefreshTokens). Pełne globalne wylogowanie wymaga wdrożenia backendu SSO na hoście HTTPS i ustawienia `VITE_SSO_BACKEND_URL` w każdej aplikacji.
- GitHub Pages to hosting statyczny — nie może przechowywać sekretów ani realizować serwerowej ochrony; backend SSO musi być osobną usługą HTTPS.
- Nie ma publicznej rejestracji i dostępu dla innych kont Google — tylko `marcink0408@gmail.com`.

## 6. Elementy zaimplementowane vs wymagające ręcznej konfiguracji

| Element | Status |
|---|---|
| Jedno logowanie Google (projekt `marcin-dom`, wszystkie aplikacje) | Zaimplementowane w kodzie |
| Sesja współdzielona przez IndexedDB (ten sam origin) | Zaimplementowane w kodzie |
| Dostęp po odświeżeniu strony i bezpośrednie wejście | Zaimplementowane w kodzie |
| Globalne wylogowanie (backend SSO + revokeRefreshTokens) | Zaimplementowane w kodzie, wymaga wdrożenia backendu na hoście HTTPS |
| Kontrola właściciela (e-mail) w kodzie i regułach baz | Zaimplementowane w kodzie, reguły wymagają wdrożenia w Firebase Console |
| Reguły baz danych (właściciel, email_verified) | Zaimplementowane w kodzie, wymagają wdrożenia w Firebase Console |
| Firebase Auth (Google, autoryzowane domeny) | Wymaga ręcznej konfiguracji w Firebase Console |
| Ekran zgody OAuth Google Cloud | Wymaga ręcznej konfiguracji |
| Klucze kont usługi Firebase Admin (backend SSO) | Wymaga ręcznej konfiguracji (nie w kodzie) |
| GitHub Secrets (`VITE_*`, `VITE_SSO_BACKEND_URL`) | Wymaga ręcznej konfiguracji |
| GitHub Pages i adresy aplikacji | Wymaga ręcznej konfiguracji |
| Wdrożenie reguł baz w Firebase Console | Wymaga ręcznej konfiguracji |
