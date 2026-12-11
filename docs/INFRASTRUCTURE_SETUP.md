# MARCIN PLATFORM – Instrukcja konfiguracji infrastruktury (ETAP 1)

Ten dokument opisuje krok po kroku, jak przygotować infrastrukturę niezbędną do wdrożenia MARCIN PLATFORM i wszystkich czterech aplikacji:
- MARCIN DOM (notatnik-mamy)
- Market Status (market-status)
- Monopoly GO – Karty (MONOPOLY-GO---KARTY)
- Kalkulator Emerytalny (KALKULATOR-EMERYTALNY)

**Uwaga:** Na tym etapie NIE publikujemy aplikacji na GitHub Pages i NIE uruchamiamy buildów ani testów. Wszystkie sekrety (klucze API, certyfikaty kont usługi) muszą zostać wprowadzone ręcznie przez właściciela – nie znajdują się w kodzie ani w repozytorium.

---

## 1. Architektura infrastruktury

MARCIN PLATFORM składa się z pięciu niezależnych repozytoriów:

| Repozitorium | Gałąź | Technologia | Rola |
|---|---|---|---|
| `marcin-platform` | `main` | HTML/CSS/JS + Node.js | Portal główny + backend SSO |
| `notatnik-mamy` | `main` | React 18 + Vite + TypeScript | MARCIN DOM (Firebase RTDB: `marcin-dom`) |
| `market-status` | `v3` | Python + React/Vite | Notowania i sygnały rynkowe (brak Firebase) |
| `MONOPOLY-GO---KARTY` | `main` | HTML/JS + React + Vite | Kolekcja kart Monopoly (Firebase RTDB: `monopoly-go-c374f`) |
| `KALKULATOR-EMERYTALNY` | `main` | HTML/JS + React + Vite | Planowanie emerytalne (Firebase RTDB: `monopoly-go-c374f`) |

### Komponenty infrastruktury

1. **Portal MARCIN PLATFORM** (`marcin-platform/index.html`) – centralny pulpit, pierścień 3D, globalna wyszukiwarka, asystent AI, powiadomienia, rejestr aplikacji (`MARCIN_REGISTRY`), logowanie przez Google (Firebase Auth).
2. **Backend SSO** (`marcin-platform/sso-backend/server.js`) – osobna usługa Node.js, weryfikuje Firebase ID tokeny, wystawia ciasteczko sesji `marcin_session`, wystawia Firebase Custom Tokeny dla projektów aplikacji, obsługuje globalne wylogowanie (`revokeRefreshTokens`).
3. **Firebase Auth (projekt `marcin-dom`)** – wspólne logowanie Google dla wszystkich aplikacji, sesja współdzielona przez IndexedDB w ramach jednej domeny (`marcink0408-hue.github.io`).
4. **Firebase Realtime Database:**
   - Projekt `marcin-dom`, ścieżka `notatnik_mamy` – dane MARCIN DOM.
   - Projekt `monopoly-go-c374f`, ścieżki `marvel_album` i `kalkulator_emerytalny_warianty` – dane Monopoly i Kalkulatora (dostęp przez Custom Tokeny z backendu SSO).
5. **GitHub Pages** – hosting statyczny dla wszystkich aplikacji (do skonfigurowania ręcznie, nie na tym etapie).

### Kontrakt integracyjny portalu (zachowywany bez zmian)

- **postMessage** – każda aplikacja eksponuje `initPortalBridge()` i nasłuchuje wiadomości z portalu na origin `https://marcink0408-hue.github.io`.
- **Adaptery AI** – każda aplikacja może zarejestrować dostawcę kontekstu AI (`ai_context`, `search`, `notifications`, `get_record`).
- **Globalna wyszukiwarka** – portal wywołuje adaptery wyszukiwania zarejestrowane w aplikacjach.
- **Powiadomienia** – aplikacje dostarczają powiadomienia przez adapter powiadomień.
- **Adresy aplikacji** – zdefiniowane w `MARCIN_REGISTRY` w `marcin-platform/index.html` oraz w stałych `APP_URL` w każdej aplikacji.

## 2. Wykorzystanie istniejącego projektu Firebase

Istnieje projekt Firebase **`marcin-dom`** (Auth + Realtime Database). Nie tworzymy nowego projektu.

### Firebase Auth – projekt `marcin-dom`

- Uwierzytelnianie przez Google dla wszystkich 5 aplikacji + portal.
- Tylko konto `marcink0408@gmail.com` z zweryfikowanym e-mailem ma dostęp (weryfikacja po stronie klienta i backendu).
- Sesja Firebase Auth (IndexedDB/localStorage) jest współdzielona między wszystkimi ścieżkami tej samej domeny (`marcink0408-hue.github.io/*`).

### Firebase Realtime Database

| Projekt | Ścieżka | Aplikacja | Reguły |
|---|---|---|---|
| `marcin-dom` | `notatnik_mamy` | notatnik-mamy | Tylko `marcink0408@gmail.com` + `email_verified === true` |
| `monopoly-go-c374f` | `marvel_album` | MONOPOLY-GO---KARTY | Tylko `marcink0408@gmail.com` + `email_verified === true` |
| `monopoly-go-c374f` | `kalkulator_emerytalny_warianty` | KALKULATOR-EMERYTALNY | Tylko `marcink0408@gmail.com` + `email_verified === true` |

Dostęp do baz w projekcie `monopoly-go-c374f` odbywa się przez **Firebase Custom Tokeny** wystawiane przez backend SSO (aplikacja najpierw loguje się w `marcin-dom`, a następnie wymienia ID token na Custom Token dla `monopoly-go-c374f`).

### Reguły bezpieczeństwa (nie zmieniać bez konieczności)

Wszystkie pliki `database.rules.json` w repozytoriach już zawierają reguły "tylko właściciel, email_verified". Nie wprowadzać `.read: true` ani `.write: true`. Reguły należy wdrożyć w Firebase Console (patrz sekcja 7).

## 3. Wymagane domeny Firebase Authorized Domains

Dla obu projektów Firebase (`marcin-dom` i `monopoly-go-c374f`) należy dodać w **Firebase Console → Authentication → Ustawienia → Autoryzowane domeny**:

1. `marcink0408-hue.github.io` – domena produkcyjna GitHub Pages.
2. `localhost` – do 개발 lokalnego (development).

**Nie dodawać** przypadkowych domen ani przykładowych adresów (np. `example.com`).

## 4. Zmienne środowiskowe per repozytorium

Wszystkie zmienne z prefiksem `VITE_` są widoczne w frontendzie (Vite wystawia je w kodzie klienta). Sekrety backendu (np. klucze kont usługi Firebase Admin) są przechowywane wyłącznie po stronie backendu SSO i nigdy nie trafiają do frontendu.

### 4.1 marcin-platform/sso-backend (backend SSO – sekrety backendowe)

Plik `.env.example` już istnieje. Zmienne (nie dla frontendu):

| Zmienna | Opis | Przykładowa wartość |
|---|---|---|
| `PORT` | Port serwera | `3000` |
| `BACKEND_URL` | Publiczny adres backendu | `https://sso-backend.render.com` |
| `COOKIE_DOMAIN` | Domena ciasteczka sesji (opcjonalnie) | `marcink0408-hue.github.io` lub puste |
| `CORS_ORIGIN` | Dozwolone originy CORS | `https://marcink0408-hue.github.io` |
| `FIREBASE_PORTAL_PROJECT_ID` | Projekt Firebase do weryfikacji ID tokenów | `marcin-dom` |
| `FIREBASE_SERVICE_ACCOUNTS` | JSON mapujący projectId → klucz konta usługi | `{"marcin-dom":"{...}","monopoly-go-c374f":"{...}"}` |
| `AUTHZ_CUSTOM_TOKEN_PROJECTS` | Dozwolone projekty dla Custom Tokenów | `marcin-dom,monopoly-go-c374f` |
| `OWNER_EMAIL` | E-mail właściciela (jedyny z dostępem) | `marcink0408@gmail.com` |
| `LOGIN_MAX_REQUESTS` | Limit żądań logowania na IP | `10` |
| `LOGIN_WINDOW_MS` | Okno rate limitingu (ms) | `600000` |

### 4.2 notatnik-mamy (MARCIN DOM)

Plik `.env.example` już istnieje i jest poprawny. Zmienne publiczne (VITE_):

| Zmienna | Opis | Wartość |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Klucz API Firebase (projekt `marcin-dom`) | Z Firebase Console |
| `VITE_FIREBASE_AUTH_DOMAIN` | authDomain Firebase | `marcin-dom.firebaseapp.com` |
| `VITE_FIREBASE_DATABASE_URL` | URL Realtime Database | `https://marcin-dom-default-rtdb.europe-west1.firebasedatabase.app` |
| `VITE_FIREBASE_PROJECT_ID` | projectId Firebase | `marcin-dom` |
| `VITE_FIREBASE_STORAGE_BUCKET` | Bucket Storage | `marcin-dom.appspot.com` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | ID nadawcy FCM | Z Firebase Console |
| `VITE_FIREBASE_APP_ID` | appId Firebase | Z Firebase Console |
| `VITE_OWNER_EMAIL` | E-mail właściciela | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | Adres backendu SSO | `https://sso-backend.render.com` (wymagane do pełnego SSO) |

### 4.3 market-status (frontend-react)

Plik `.env.example` już istnieje. Zmienne publiczne:

| Zmienna | Opis | Wartość |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Klucz API Firebase (projekt `marcin-dom`) | Z Firebase Console |
| `VITE_FIREBASE_AUTH_DOMAIN` | authDomain Firebase | `marcin-dom.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | projectId Firebase | `marcin-dom` |
| `VITE_FIREBASE_APP_ID` | appId Firebase | Z Firebase Console |
| `VITE_OWNER_EMAIL` | E-mail właściciela | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | Adres backendu SSO | `https://sso-backend.render.com` |

Uwaga: Market Status nie używa Firebase Realtime Database (dane w plikach JSON), ale używa Firebase Auth do logowania.

### 4.4 MONOPOLY-GO---KARTY

Plik `.env.example` został zaktualizowany. Zmienne publiczne:

| Zmienna | Opis | Wartość |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Klucz API Firebase (projekt `marcin-dom`) | Z Firebase Console |
| `VITE_FIREBASE_AUTH_DOMAIN` | authDomain Firebase | `marcin-dom.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | projectId Firebase (Auth) | `marcin-dom` |
| `VITE_FIREBASE_APP_ID` | appId Firebase | Z Firebase Console |
| `VITE_FIREBASE_DATABASE_URL` | URL RTDB (projekt `monopoly-go-c374f`) | `https://monopoly-go-c374f-default-rtdb.europe-west1.firebasedatabase.app` |
| `VITE_OWNER_EMAIL` | E-mail właściciela | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | Adres backendu SSO (wymagany do Custom Tokenów) | `https://sso-backend.render.com` |

### 4.5 KALKULATOR-EMERYTALNY

Plik `.env.example` został zaktualizowany. Zmienne publiczne:

| Zmienna | Opis | Wartość |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Klucz API Firebase (projekt `marcin-dom`) | Z Firebase Console |
| `VITE_FIREBASE_AUTH_DOMAIN` | authDomain Firebase | `marcin-dom.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | projectId Firebase (Auth) | `marcin-dom` |
| `VITE_FIREBASE_APP_ID` | appId Firebase | Z Firebase Console |
| `VITE_FIREBASE_DATABASE_URL` | URL RTDB (projekt `monopoly-go-c374f`) | `https://monopoly-go-c374f-default-rtdb.europe-west1.firebasedatabase.app` |
| `VITE_OWNER_EMAIL` | E-mail właściciela | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | Adres backendu SSO (wymagany do Custom Tokenów) | `https://sso-backend.render.com` |

### 4.6 Rozdzielenie zmiennych publicznych i sekretów

| Typ | Przykład | Gdzie przechowywane |
|---|---|---|
| Publiczne (frontend) | `VITE_FIREBASE_*`, `VITE_OWNER_EMAIL`, `VITE_SSO_BACKEND_URL` | `.env.example` (w repo), `.env` (lokalnie, ignorowane), GitHub Secrets (Actions) |
| Sekrety (tylko backend) | `FIREBASE_SERVICE_ACCOUNTS` (klucze JSON kont usługi) | Tylko zmienne środowiskowe backendu SSO, nigdy w repozytorium |

Pliki `.env` zawierające prawdziwe dane są ignorowane przez Git w każdym repozytorium (patrz `.gitignore`).

## 5. Wymagane GitHub Secrets

Dla każdego repozytorium aplikacji: **Settings → Secrets and variables → Actions**.

### notatnik-mamy

| Nazwa sekretu | Wartość (do uzupełnienia przez właściciela) |
|---|---|
| `VITE_FIREBASE_API_KEY` | Z Firebase Console, projekt `marcin-dom` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `marcin-dom.firebaseapp.com` |
| `VITE_FIREBASE_DATABASE_URL` | `https://marcin-dom-default-rtdb.europe-west1.firebasedatabase.app` |
| `VITE_FIREBASE_PROJECT_ID` | `marcin-dom` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `marcin-dom.appspot.com` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Z Firebase Console |
| `VITE_FIREBASE_APP_ID` | Z Firebase Console |
| `VITE_OWNER_EMAIL` | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | Publiczny adres backendu SSO (np. `https://sso-backend.render.com`) |

### market-status (frontend-react)

| Nazwa sekretu | Wartość |
|---|---|
| `VITE_FIREBASE_API_KEY` | Z Firebase Console, projekt `marcin-dom` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `marcin-dom.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | `marcin-dom` |
| `VITE_FIREBASE_APP_ID` | Z Firebase Console |
| `VITE_OWNER_EMAIL` | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | Publiczny adres backendu SSO |

### MONOPOLY-GO---KARTY

| Nazwa sekretu | Wartość |
|---|---|
| `VITE_FIREBASE_API_KEY` | Z Firebase Console, projekt `marcin-dom` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `marcin-dom.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | `marcin-dom` |
| `VITE_FIREBASE_APP_ID` | Z Firebase Console |
| `VITE_FIREBASE_DATABASE_URL` | `https://monopoly-go-c374f-default-rtdb.europe-west1.firebasedatabase.app` |
| `VITE_OWNER_EMAIL` | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | Publiczny adres backendu SSO |

### KALKULATOR-EMERYTALNY

| Nazwa sekretu | Wartość |
|---|---|
| `VITE_FIREBASE_API_KEY` | Z Firebase Console, projekt `marcin-dom` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `marcin-dom.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | `marcin-dom` |
| `VITE_FIREBASE_APP_ID` | Z Firebase Console |
| `VITE_FIREBASE_DATABASE_URL` | `https://monopoly-go-c374f-default-rtdb.europe-west1.firebasedatabase.app` |
| `VITE_OWNER_EMAIL` | `marcink0408@gmail.com` |
| `VITE_SSO_BACKEND_URL` | Publiczny adres backendu SSO |

### marcin-platform (backend SSO – zmienne środowiskowe usługi, nie GitHub Secrets)

Zmienne te należy ustawić w panelu hosta backendu (Render, Railway, Koyeb itp.), nie jako GitHub Secrets:
`PORT`, `BACKEND_URL`, `COOKIE_DOMAIN`, `CORS_ORIGIN`, `FIREBASE_PORTAL_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNTS`, `AUTHZ_CUSTOM_TOKEN_PROJECTS`, `OWNER_EMAIL`, `LOGIN_MAX_REQUESTS`, `LOGIN_WINDOW_MS`.

## 6. Wykaz adresów aplikacji i usług

Adresy poniżej są zgodne z kodem (plik `marcin-platform/index.html`, rejestr `MARCIN_REGISTRY`, stałe `APP_URL` w aplikacjach). **Nie wpisywać przykładowych domen.**

| Usługa | Adres | Źródło w kodzie | Status |
|---|---|---|---|
| Portal MARCIN PLATFORM | `https://marcink0408-hue.github.io/marcin-platform/` | `index.html` (MARCIN_REGISTRY) | Do skonfigurowania (GitHub Pages) |
| MARCIN DOM (notatnik-mamy) | `https://marcink0408-hue.github.io/notatnik-mamy/` | `index.html`, `portal-bridge.ts` | Do skonfigurowania (GitHub Pages) |
| Market Status | `https://marcink0408-hue.github.io/market-status/` | `index.html`, `portalBridge.js` | Do skonfigurowania (GitHub Pages) |
| Monopoly GO – Karty | `https://marcink0408-hue.github.io/MONOPOLY-GO---KARTY/` | `index.html`, `constants.ts` | Do skonfigurowania (GitHub Pages) |
| Kalkulator Emerytalny | `https://marcink0408-hue.github.io/KALKULATOR-EMERYTALNY/` | `index.html`, `constants.ts` | Do skonfigurowania (GitHub Pages) |
| Backend SSO | `https://sso.marcin-platform.example` (placeholder) | `sso-backend/.env.example` | **Wymaga ręcznego wdrożenia i ustawienia** |
| Firebase Auth Domain | `marcin-dom.firebaseapp.com` | `.env.example`, kod aplikacji | Z Firebase Console |
| Realtime Database URL (marcin-dom) | `https://marcin-dom-default-rtdb.europe-west1.firebasedatabase.app` | `database.rules.json`, `.env.example` | Z Firebase Console |
| Realtime Database URL (monopoly-go-c374f) | `https://monopoly-go-c374f-default-rtdb.europe-west1.firebasedatabase.app` | `.env.example` (MONOPOLY, KALKULATOR) | Z Firebase Console |

**Uwaga:** Adres backendu SSO nie jest jeszcze znany – należy go ustawić po wdrożeniu usługi backendowej. Wszystkie aplikacje odwołują się do niego przez zmienną `VITE_SSO_BACKEND_URL`, więc zmiana adresu wymaga edycji tylko w jednym miejscu (GitHub Secrets / .env) per aplikacja, nie wyszukiwania i podmieniania w wielu plikach.

Aplikacje nie korzystają z lokalnych ścieżek do sąsiednich repozytoriów – wszystkie adresy są absolutnymi URL GitHub Pages.

## 7. Instrukcja konfiguracji Firebase Console

### 7.1 Projekt `marcin-dom`

1. Zaloguj się do [Firebase Console](https://console.firebase.google.com/).
2. Wybierz projekt `marcin-dom`.
3. **Build → Authentication → Metody logowania:** włącz **Google**.
4. **Build → Authentication → Ustawienia → Autoryzowane domeny:**
   - Dodaj `marcink0408-hue.github.io`
   - Dodaj `localhost`
5. **Ustawienia projektu → Ogólne → Twoje aplikacje:**
   - Dodaj aplikację webową (ikona `</>`).
   - Skopiuj obiekt konfiguracyjny: `apiKey`, `authDomain`, `projectId`, `appId` (oraz `storageBucket`, `messagingSenderId` jeśli dostępne).
   - Wklej wartości do `.env.example` (lub `.env`) w każdym repozytorium oraz do `index.html` portalu.
6. **Build → Realtime Database → Reguły:**
   - Wklej treść pliku `notatnik-mamy/database.rules.json`.
   - Kliknij **Opublikuj**.

### 7.2 Projekt `monopoly-go-c374f`

1. W Firebase Console wybierz projekt `monopoly-go-c374f`.
2. **Build → Authentication → Metody logowania:** włącz **Google**.
3. **Build → Authentication → Ustawienia → Autoryzowane domeny:**
   - Dodaj `marcink0408-hue.github.io`
   - Dodaj `localhost`
4. **Build → Realtime Database → Reguły:**
   - Dla ścieżki `marvel_album`: wklej treść `MONOPOLY-GO---KARTY/database.rules.json`.
   - Dla ścieżki `kalkulator_emerytalny_warianty`: wklej treść `KALKULATOR-EMERYTALNY/database.rules.json`.
   - Kliknij **Opublikuj** po każdej zmianie.

### 7.3 Google Cloud – ekran zgody OAuth

1. Przejdź do [Google Cloud Console](https://console.cloud.google.com/) → **API i usługi → Ekran zgody OAuth**.
2. Nazwa aplikacji: `MARCIN PLATFORM`.
3. E-mail wsparcia: adres właściciela konta.
4. **Domeny autoryzowane:** dodaj `marcink0408-hue.github.io`.
5. **Użytkownicy testowi:** dodaj `marcink0408@gmail.com` (w trybie testowym).
6. W trybie produkcyjnym: opublikuj ekran zgody (usunie ograniczenie listy użytkowników testowych).

### 7.4 Klucze kont usługi Firebase Admin (dla backendu SSO)

Dla każdego projektu (`marcin-dom`, `monopoly-go-c374f`):

1. Firebase Console → **Ustawienia projektu → Konta usługi**.
2. Kliknij **„Generuj nowy klucz prywatny”** → pobierz plik JSON.
3. Zawartość pliku JSON wklej jako wartość zmiennej `FIREBASE_SERVICE_ACCOUNTS` w zmiennych środowiskowych backendu SSO (format JSON: `{"marcin-dom":"{zawartość klucza 1}","monopoly-go-c374f":"{zawartość klucza 2}"}`).
4. **Nigdy nie commituj** kluczy do repozytorium ani nie wklejaj ich do kodu frontendowego.

## 8. Instrukcja dodawania GitHub Secrets

Dla każdego repozytorium aplikacji (notatnik-mamy, market-status, MONOPOLY-GO---KARTY, KALKULATOR-EMERYTALNY):

1. Otwórz repozytorium na GitHubie.
2. Przejdź do **Settings → Secrets and variables → Actions**.
3. Kliknij **New repository secret**.
4. Wpisz nazwę sekretu (np. `VITE_FIREBASE_API_KEY`) i wartość (z Firebase Console).
5. Powtórz dla wszystkich zmiennych z sekcji 5.
6. Sekrety są dostępne podczas GitHub Actions (np. przy buildzie) i mogą być użyte do wstrzyknięcia do `.env` lub bezpośrednio jako zmienne środowiskowe Vite.

Dla backendu SSO (`marcin-platform/sso-backend/`): zmienne środowiskowe ustawia się w panelu hosta usługi (Render/Railway/Koyeb), nie jako GitHub Secrets.

## 9. Czynności wymagające ręcznego wykonania przez właściciela

Poniższe czynności **nie possono** zostać wykonane w kodzie i wymagają interwencji właściciela w panelach Firebase / Google Cloud / GitHub / hosta backendu:

1. **Firebase Console – projekt `marcin-dom`:** włączenie Google Auth, dodanie autoryzowanych domen, utworzenie aplikacji webowej, skopiowanie konfiguracji, wdrożenie reguł RTDB.
2. **Firebase Console – projekt `monopoly-go-c374f`:** włączenie Google Auth, dodanie autoryzowanych domen, wdrożenie reguł RTDB dla `marvel_album` i `kalkulator_emerytalny_warianty`.
3. **Google Cloud Console:** skonfigurowanie ekranu zgody OAuth (domena autoryzowana, użytkownik testowy).
4. **Firebase Console (oba projekty):** wygenerowanie kluczy kont usługi (JSON) i wklejenie ich jako `FIREBASE_SERVICE_ACCOUNTS` w backendzie SSO.
5. **Wdrożenie backendu SSO:** wdrożenie `server.js` na hoście HTTPS (Render/Railway/Koyeb), ustawienie wszystkich zmiennych środowiskowych backendu.
6. **GitHub Secrets:** dodanie wszystkich zmiennych `VITE_*` do każdego repozytorium aplikacji.
7. **GitHub Pages:** włączenie Pages dla każdego repozytorium oraz dla `marcin-platform`, wpisanie adresów aplikacji w `MARCIN_REGISTRY` w `marcin-platform/index.html`.
8. **Uzupełnienie konfiguracji Firebase w `marcin-platform/index.html`:** wpisanie prawdziwych wartości `apiKey`, `authDomain`, `projectId`, `appId` oraz `SSO_BACKEND`.

## 10. Konfiguracja już gotowa w kodzie

Poniższe elementy zostały już zaimplementowane i nie wymagają zmian w kodzie:

- [x] Reguły bezpieczeństwa Firebase Realtime Database w plikach `database.rules.json` (tylko właściciel, `email_verified === true`, domyślna odmowa).
- [x] Usunięcie prawdziwych kluczy Firebase z publicznych plików `index.html` (MONOPOLY, KALKULATOR) – zastąpione pustymi placeholderami.
- [x] Centralny design system `marcin-platform/design-system/` (wersja 1.0.0) + skrypt `sync.js`.
- [x] Portal MARCIN PLATFORM (`marcin-platform/index.html`): pulpit, pierścień 3D, nawigacja, topbar, logowanie, ustawienia, okna, powiadomienia, rejestr aplikacji, kontrola właściciela.
- [x] Backend SSO (`marcin-platform/sso-backend/`): `server.js`, `package.json`, `.env.example` – wszystkie endpointy sesji.
- [x] Klienci SSO we wszystkich aplikacjach z obsługą CSRF, loginWithIdToken, customToken, global logout.
- [x] Kontrola właściciela (`marcink0408@gmail.com`) po stronie klienta w każdej aplikacji.
- [x] Mosty integracyjne (postMessage) we wszystkich aplikacjach: `portal-bridge.ts` (notatnik-mamy), `portalBridge.js` (market-status), `portal-bridge/` (MONOPOLY, KALKULATOR).
- [x] Pliki `.gitignore` we wszystkich repozytoriach ignorują `.env` i `node_modules`.
- [x] Pliki `vite.config.*` z poprawnymi `base` dla GitHub Pages.
- [x] Pliki `.env.example` we wszystkich repozytoriach (zaktualizowane w MONOPOLY i KALKULATOR do standardu `VITE_`).

## 11. Brakujące dane (nie da się ustalić z repozytoriów)

Poniższe wartości **muszą zostać dostarczone przez właściciela** – nie występują w kodzie ani w dokumentacji:

1. **Prawdziwy `apiKey` Firebase** dla projektu `marcin-dom` (z Firebase Console → Ustawienia projektu → Ogólne → Twoje aplikacje).
2. **Prawdziwy `appId` Firebase** dla projektu `marcin-dom` (z Firebase Console).
3. **Prawdziwy `messagingSenderId` Firebase** (opcjonalnie, wymagany przez notatnik-mamy).
4. **Prawdziwy `storageBucket` Firebase** (opcjonalnie, wymagany przez notatnik-mamy).
5. **Adres URL wdrożonego backendu SSO** (np. `https://sso-backend.render.com`) – ustalany po wdrożeniu usługi.
6. **Zawartość kluczy kont usługi Firebase Admin (JSON)** dla projektów `marcin-dom` i `monopoly-go-c374f` (generowane w Firebase Console → Konta usługi).
7. **Nazwa użytkownika/hosta backendu SSO** i ewentualna domena ciasteczka (`COOKIE_DOMAIN`) jeśli aplikacje i portal nie są pod jedną wspólną domeną wyższą rzędną.
8. **Adresy URL GitHub Pages** po włączeniu Pages (mogą się różnić w zależności od konfiguracji repozytorium – główny katalog vs podkatalog).

Nie tworzyć atrap konfiguracji z fikcyjnymi wartościami – wszystkie pola oznaczone jako `TWÓJ_*` lub `placeholder` muszą zostać zastąpione prawdziwymi danymi przed wdrożeniem.

---

## Podsumowanie kroków (kolejność wykonania)

1. Skonfigurować Firebase Console (projekty `marcin-dom` i `monopoly-go-c374f`).
2. Wygenerować klucze kont usługi Firebase Admin dla obu projektów.
3. Wdrożyć backend SSO na hoście HTTPS i ustawić jego zmienne środowiskowe.
4. Dodać GitHub Secrets do każdego repozytorium aplikacji.
5. Uzupełnić konfigurację Firebase w `marcin-platform/index.html`.
6. Włączyć GitHub Pages dla wszystkich repozytoriów.
7. Wdrożyć reguły RTDB w Firebase Console.
8. Wpisać adresy aplikacji w `MARCIN_REGISTRY` w `marcin-platform/index.html`.

Po wykonaniu powyższych kroków infrastruktura będzie gotowa do wdrożenia aplikacji (kolejny etap).