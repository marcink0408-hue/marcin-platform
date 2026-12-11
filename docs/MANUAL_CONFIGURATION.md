# MARCIN PLATFORM – Instrukcja konfiguracji ręcznej

Wszystkie prawdziwe sekrety (klucze API, hasła, tokeny, certyfikaty usługi) są placeholderami – nie są w tym dokumencie ani w kodzie źródłowym.

## 1. Wykonane w kodzie (brak działań ręcznych)

- Reguły bezpieczeństwa Firebase Realtime Database: `notatnik_mamy`, `marvel_album`, `kalkulator_emerytalny_warianty` – tylko właściciel z zweryfikowanym e-mailem (`auth.token.email === 'marcink0408@gmail.com' && auth.token.email_verified === true`), domyślna odmowa.
- Usunięcie prawdziwych kluczy Firebase z publicznych `index.html` (MONOPOLY, KALKULATOR) – zastąpione pustymi wartościami/placeholderami.
- Centralny design system `marcin-platform/design-system/` (wersja 1.0.0) + skrypt `sync.js` z lokalnymi kopiami `vendor/` we wszystkich aplikacjach.
- Portal MARCIN PLATFORM (`marcin-platform/index.html`): pulpit, pierścień 3D, nawigacja, topbar, logowanie, ustawienia, okna, powiadomienia, rejestr aplikacji, kontrola właściciela.
- Niezależny backend SSO (`marcin-platform/sso-backend/`): `server.js`, `package.json`, `.env.example` – endpoints `/api/session/health`, `/api/session/csrf-token`, `/api/session/login`, `/api/session/verify`, `/api/session/custom-token`, `/api/session/logout`, `/api/session/global-logout`.
- Klienci SSO we wszystkich aplikacjach z obsługą CSRF, loginWithIdToken, customToken, global logout.
- Kontrola właściciela (`marcink0408@gmail.com`) po stronie klienta w każdej aplikacji: portal, notatnik-mamy, market-status, MONOPOLY-GO---KARTY, KALKULATOR-EMERYTALNY.

## 2. Wymagające ręcznej konfiguracji

### 2.1 Firebase Console – projekt `marcin-dom` (Auth + RTDB dla notatnik-mamy)

1. Firebase Console → wybierz projekt `marcin-dom`.
2. Build → Authentication → Metody logowania: włącz **Google**.
3. Build → Authentication → Ustawienia → Autoryzowane domeny: dodaj `marcink0408-hue.github.io` oraz `localhost` (dla dev).
4. Ustawienia projektu → Ogólne: dodaj aplikację webową, skopiuj konfigurację (apiKey, authDomain, projectId, appId).
5. Build → Realtime Database → Reguły: wklej treść `notatnik-mamy/database.rules.json` (właściciel tylko).

### 2.2 Firebase Console – projekt `monopoly-go-c374f` (RTDB dla Monopoly i Kalkulator)

1. Firebase Console → wybierz projekt `monopoly-go-c374f`.
2. Build → Authentication → Metody logowania: włącz **Google** (właściciel loguje się w projekcie `marcin-dom`, custom tokeny są wystawiane przez backend SSO).
3. Build → Authentication → Ustawienia → Autoryzowane domeny: dodaj `marcink0408-hue.github.io` oraz `localhost`.
4. Build → Realtime Database → Reguły: wklej treść `MONOPOLY-GO---KARTY/database.rules.json` oraz `KALKULATOR-EMERYTALNY/database.rules.json` (właściciel tylko).

### 2.3 Google Cloud – ekran zgody OAuth

Google Cloud Console → API i usługi → Ekran zgody OAuth:
- Nazwa aplikacji: „MARCIN PLATFORM”
- E-mail wsparcia: właściciel konta
- Domeny autoryzowane: `marcink0408-hue.github.io`
- Użytkownicy testowi: dodaj `marcink0408@gmail.com` (w trybie testowym)
- W trybie produkcyjnym: opublikuj ekran zgody (usunięcie ograniczenia listy użytkowników).

### 2.4 Klucze kont usługi Firebase Admin (dla backendu SSO)

Dla każdego projektu Firebase (`marcin-dom`, `monopoly-go-c374f`):
1. Firebase Console → Ustawienia projektu → Konta usługi.
2. „Generuj nowy klucz prywatny” → pobierz plik JSON.
3. Zawartość pliku JSON wklej jako wartość zmiennej środowiskowej backendu (patrz sekcja 2.6).
4. Nigdy nie commituj kluczy do repozytorium.
### 2.5 Zmienne środowiskowe per aplikacja (GitHub Secrets)

Każde repozytorium aplikacji: Settings → Secrets and variables → Actions:

| Zmienna | Opis |
|---|---|
| `VITE_FIREBASE_API_KEY` | klucz API Firebase (z konfiguracji aplikacji webowej) |
| `VITE_FIREBASE_AUTH_DOMAIN` | authDomain Firebase |
| `VITE_FIREBASE_PROJECT_ID` | projectId Firebase |
| `VITE_FIREBASE_APP_ID` | appId Firebase |
| `VITE_FIREBASE_DATABASE_URL` | URL RTDB (opcjonalnie, dla notatnik-mamy i kalkulator) |
| `VITE_OWNER_EMAIL` | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | publiczny adres backendu SSO (np. `https://marcin-platform-sso.onrender.com`) |

Plik `.env` nie jest commitowany. W dev kopiuj `.env.example` na `.env` i uzupełnij.

### 2.6 Backend SSO (`marcin-platform/sso-backend/`)

1. Wdróż `server.js` na darmowym hoście Node.js (np. Render, Railway, Koyeb) jako usługę HTTPS.
2. Zmienne środowiskowe backendu:
   - `PORT` (np. 3000 lub PORT z hosta)
   - `BACKEND_URL` (publiczny adres backendu, np. `https://marcin-platform-sso.onrender.com`)
   - `COOKIE_DOMAIN` (opcjonalnie; pozostaw puste dla GitHub Pages na różnych ścieżkach tej samej domeny)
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

1. Upewnij się, że backend SSO jest wdrożony i `VITE_SSO_BACKEND_URL` jest ustawiony w każdej aplikacji.
2. Otwórz portal: `https://marcink0408-hue.github.io/marcin-platform/`.
3. Kliknij „Zaloguj przez Google”.
4. Wybierz konto `marcink0408@gmail.com` (tylko to konto ma dostęp).
5. Po zalogowaniu portal ustanawia sesję Firebase Auth (IndexedDB, współdzielona między ścieżkami tej samej domeny) oraz sesję SSO w backendzie.
6. Przejdź do dowolnej aplikacji z paska bocznego lub pierścienia 3D – sesja jest już aktywna, brak ponownego logowania.

## 4. Procedura globalnego wylogowania

1. W dowolnej aplikacji kliknij „Wyloguj (wszędzie)” (lub odpowiednik w stopce/nagłówku).
2. Backend SSO unieważnia sesję `marcin_session` oraz wywołuje `revokeRefreshTokens(uid)` w projekcie `marcin-dom`.
3. Firebase Auth w każdej aplikacji jest wyloukowany lokalnie (signOut).
4. Dostęp do wszystkich aplikacji i obu projektów Firebase jest unieważniony.

## 5. Ograniczenia obecnej infrastruktury i przeglądarek

- Aplikacje na różnych ścieżkach tej samej domeny (`marcink0408-hue.github.io/*`) współdzielą sesję Firebase Auth przez IndexedDB – nie wymaga to ciasteczek third-party.
- Backend SSO używa ciasteczek `HttpOnly`, `Secure`, `SameSite=None` – może być blokowany przez przeglądarki przy cross-origin wywołaniach z GitHub Pages. W takim przypadku SSO (custom token, global logout) nie działa, ale podstawowe logowanie Firebase Auth (jedna domena) nadal działa.
- GitHub Pages to hosting statyczny – nie może przechowywać sekretów ani realizować serwerowej ochrony; backend SSO musi być osobną usługą HTTPS.
- Pełne SSO z globalnym wylogowaniem wymaga wdrożenia backendu SSO i ustawienia `VITE_SSO_BACKEND_URL`. Do tego czasu aplikacje wymagają osobnego logowania Google (zgodnie z kodem).
- Nie ma publicznej rejestracji i dostępu dla innych kont Google – tylko `marcink0408@gmail.com`.

## 6. Elementy zaimplementowane vs wymagające ręcznej konfiguracji

| Element | Stan w kodzie | Wymaga ręcznej konfiguracji | Uwagi |
|---|---|---|---|
| Centralne logowanie Google | Zaimplementowane (wszystkie 5 aplikacji + portal) | Tak | Firebase Console: projekt `marcin-dom`, metoda Google, autoryzowana domena `marcink0408-hue.github.io` |
| Wspólna sesja pięciu aplikacji | Zaimplementowane (IndexedDB/localStorage, ten sam origin i projekt `marcin-dom`) | Nie | Działa automatycznie po skonfigurowaniu Firebase Auth w każdej aplikacji |
| Dostęp do baz `marcin-dom` | Zaimplementowane (reguły: tylko właściciel, `email_verified === true`) | Tak | Reguły z `notatnik-mamy/database.rules.json` należy wdrożyć w Firebase Console |
| Dostęp do baz `monopoly-go-c374f` | Zaimplementowane (custom token → `signInWithCustomToken`, reguły: tylko właściciel, `email_verified === true`) | Tak | Reguły z `MONOPOLY-GO---KARTY/database.rules.json` i `KALKULATOR-EMERYTALNY/database.rules.json` należy wdrożyć w Firebase Console; wymaga wdrożonego backendu SSO dla custom tokenów |
| Ograniczenie do właściciela | Zaimplementowane (klient: `email === 'marcink0408@gmail.com'` && `email_verified === true`; backend: weryfikacja ID tokena; reguły baz: tak) | Tak | E-mail właściciela w `VITE_OWNER_EMAIL` i `OWNER_EMAIL` (backend) |
| Globalne wylogowanie | Zaimplementowane (`revokeRefreshTokens` we wszystkich projektach Firebase przez backend) | Tak | Wymaga wdrożonego backendu SSO z `FIREBASE_SERVICE_ACCOUNTS` dla obu projektów |
| Ochrona bezpośrednich adresów | Zaimplementowane (interfejs ukryty, reguły baz odrzucają nieautoryzowany odczyt/zapis) | Nie | Działa dzięki regułom Firebase RTDB po stronie serwera |

### Czynności ręczne do wykonania przez właściciela

1. **Firebase Console — projekt `marcin-dom`:**
   - Włącz Authentication → Google
   - Dodaj `marcink0408-hue.github.io` i `localhost` do Autoryzowanych domen
   - Utwórz aplikację webową, skopiuj konfigurację (apiKey, authDomain, projectId, appId)
   - Wdróż reguły z `notatnik-mamy/database.rules.json` do Realtime Database

2. **Firebase Console — projekt `monopoly-go-c374f`:**
   - Włącz Authentication → Google
   - Dodaj `marcink0408-hue.github.io` i `localhost` do Autoryzowanych domen
   - Wdróż reguły z `MONOPOLY-GO---KARTY/database.rules.json` oraz `KALKULATOR-EMERYTALNY/database.rules.json` do Realtime Database

3. **Google Cloud — ekran zgody OAuth:**
   - Domeny autoryzowane: `marcink0408-hue.github.io`
   - Użytkownicy testowi: `marcink0408@gmail.com`

4. **Klucze kont usługi Firebase Admin:**
   - Dla obu projektów (`marcin-dom`, `monopoly-go-c374f`): wygeneruj klucz prywatny JSON w Firebase Console → Ustawienia projektu → Konta usługi
   - Wklej jako `FIREBASE_SERVICE_ACCOUNTS` w zmiennych backendu SSO

5. **GitHub Secrets (każde repozytorium aplikacji):**
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_DATABASE_URL` (dla notatnik-mamy, MONOPOLY, Kalkulator)
   - `VITE_OWNER_EMAIL=marcink0408@gmail.com`
   - `VITE_SSO_BACKEND_URL` (adres wdrożonego backendu SSO)

6. **Backend SSO (`marcin-platform/sso-backend/`):**
   - Wdróż `server.js` na hoście HTTPS (Render/Railway/Koyeb)
   - Ustaw zmienne: `PORT`, `BACKEND_URL`, `CORS_ORIGIN`, `FIREBASE_PORTAL_PROJECT_ID=marcin-dom`, `FIREBASE_SERVICE_ACCOUNTS`, `AUTHZ_CUSTOM_TOKEN_PROJECTS=marcin-dom,monopoly-go-c374f`, `OWNER_EMAIL=marcink0408@gmail.com`

7. **GitHub Pages:**
   - Włącz Pages dla każdego repozytorium aplikacji oraz dla `marcin-platform`
   - Adresy aplikacji wpisz w `MARCIN_REGISTRY` w `marcin-platform/index.html`

Nie wymagano od właściciela żadnych działań, które można bezpiecznie wykonać w kodzie (wszystkie poprawki kodu zostały zastosowane). System nie jest produkcyjny do momentu wykonania powyższej konfiguracji ręcznej i wdrożenia backendu SSO.
