# MARCIN PLATFORM – Instrukcja konfiguracji ręcznej

Ten dokument opisuje wszystkie czynności, które należy wykonać ręcznie w panelach zewnętrznych (Firebase Console, Google Cloud, GitHub) przed uruchomieniem ekosystemu MARCIN PLATFORM w środowisku produkcyjnym.

> **Uwaga:** Żadne prawdziwe sekrety (klucze API, hasła, tokeny) nie są przechowywane w tym dokumencie ani w kodzie źródłowym. Wszystkie wartości są placeholderami.

---

## 1. Firebase Authentication – wspólne SSO

### Usługa: Firebase Authentication
### Projekt: `marcin-dom` (lub inny wybrany projekt wspólny dla całego ekosystemu)

| Krok | Ścieżka w panelu | Opcja do włączenia / ustawienia | Wymagane domeny |
|------|------------------|----------------------------------|-----------------|
| 1.1 | Firebase Console → Projekt → Ustawienia projektu → Ogólne | Dodaj aplikację webową (ikona `</>`) | — |
| 1.2 | Firebase Console → Build → Authentication → Metody logowania | **Google** – włączone | — |
| 1.3 | Firebase Console → Build → Authentication → Ustawienia | Autoryzowane domeny (Authorized domains) | `marcink0408-hue.github.io`, `localhost` (dev) |
| 1.4 | Firebase Console → Build → Authentication → Ustawienia | Adres e-mail właściciela (używany w regułach bazy) | — |

### Zmienne środowiskowe (do ustawienia w każdej aplikacji)

| Zmienna | Przykładowa wartość | Gdzie ustawić |
|---------|---------------------|---------------|
| `VITE_FIREBASE_API_KEY` | `AIzaSy...` | GitHub Secrets / .env |
| `VITE_FIREBASE_AUTH_DOMAIN` | `marcin-dom.firebaseapp.com` | GitHub Secrets / .env |
| `VITE_FIREBASE_PROJECT_ID` | `marcin-dom` | GitHub Secrets / .env |
| `VITE_FIREBASE_APP_ID` | `1:...:web:...` | GitHub Secrets / .env |
| `VITE_OWNER_EMAIL` | `wlasciciel@example.com` | GitHub Secrets / .env (opcjonalnie) |

### GitHub Secrets (dla GitHub Actions)

W każdym repozytorium aplikacji: Settings → Secrets and variables → Actions → New repository secret

| Nazwa sekretu | Przykładowa wartość |
|---------------|---------------------|
| `VITE_FIREBASE_API_KEY` | `AIzaSy...` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `marcin-dom.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | `marcin-dom` |
| `VITE_FIREBASE_APP_ID` | `1:...:web:...` |
| `VITE_OWNER_EMAIL` | `wlasciciel@example.com` |

---

## 2. Firebase Realtime Database – reguły bezpieczeństwa

### Usługa: Firebase Realtime Database

Każda aplikacja ma własną ścieżkę w bazie. Reguły należy wdrożyć w Firebase Console → Build → Realtime Database → Reguły.

#### notatnik-mamy (projekt `marcin-dom`, ścieżka `notatnik_mamy`)
Plik: `marcin-apps/notatnik-mamy/database.rules.json` (już w kodzie)

```json
{
  "rules": {
    "notatnik_mamy": {
      ".read": "auth != null && auth.token.email === 'TWÓJ_ADRES_EMAIL_WŁAŚCICIELA'",
      ".write": "auth != null && auth.token.email === 'TWÓJ_ADRES_EMAIL_WŁAŚCICIELA'"
    }
  }
}
```

**Czynność ręczna:** W Firebase Console wklej powyższą treść, zastępując `TWÓJ_ADRES_EMAIL_WŁAŚCICIELA` prawdziwym adresem e-mail właściciela.

#### Monopoly GO – Karty (projekt `monopoly-go-c374f`, ścieżka `marvel_album`)
Plik: `marcin-apps/MONOPOLY-GO---KARTY/database.rules.json` (już w kodzie)

```json
{
  "rules": {
    "marvel_album": {
      ".read": "auth != null",
      ".write": "auth != null",
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    }
  }
}
```

**Czynność ręczna:** W Firebase Console dla projektu `monopoly-go-c374f` wklej powyższe reguły.

#### Kalkulator Emerytalny (projekt `marcin-dom` lub własny, ścieżka `kalkulator_emerytalny_warianty`)
Plik: `marcin-apps/KALKULATOR-EMERYTALNY/database.rules.json` (już w kodzie)

```json
{
  "rules": {
    "kalkulator_emerytalny_warianty": {
      ".read": "auth != null",
      ".write": "auth != null",
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid"
      }
    }
  }
}
```

**Czynność ręczna:** W Firebase Console dla odpowiedniego projektu wklej powyższe reguły.

#### Market Status (dane lokalne – pliki JSON, brak Firebase RTDB)
Aplikacja Market Status przechowuje dane w plikach JSON serwowanych przez GitHub Pages. Nie wymaga reguł Firebase RTDB. Uwierzytelnienie odbywa się przez Firebase Auth (wspólne SSO), ale dane rynkowe są publicznie dostępne (brak danych użytkownika w bazie).

---

## 3. GitHub Pages – wdrożenie aplikacji

### Usługa: GitHub Pages

Każda aplikacja jest wdrażana jako osobne GitHub Pages.

| Repozytorium | Gałąź | URL GitHub Pages | Katalog źródłowy |
|--------------|-------|-----------------|------------------|
| `marcin-platform` | `main` | https://marcink0408-hue.github.io/marcin-platform/ | `portal/` |
| `market-status` | `v3` | https://marcink0408-hue.github.io/market-status/ | `frontend-react/dist/` |
| `notatnik-mamy` | `main` | https://marcink0408-hue.github.io/notatnik-mamy/ | katalog główny |
| `MONOPOLY-GO---KARTY` | `main` | https://marcink0408-hue.github.io/MONOPOLY-GO---KARTY/ | katalog główny |
| `KALKULATOR-EMERYTALNY` | `main` | https://marcink0408-hue.github.io/KALKULATOR-EMERYTALNY/ | katalog główny |

**Czynności ręczne:**

1. W każdym repozytorium: Settings → Pages → Build and deployment → Source: „Deploy from a branch”
2. Wybierz gałąź i katalog (patrz tabela powyżej)
3. Kliknij Save
4. Poczekaj na wdrożenie (zazwyczaj 1-2 minuty)

**Ważne:** Adresy URL w `marcin-platform/portal/src/js/app-registry.js` już wskazują na powyższe adresy GitHub Pages. Jeśli GitHub Pages nie jest jeszcze włączone dla jakiejś aplikacji, link w rejestrze prowadzi do strony „nie znaleziono” finché nie zostanie włączone Pages.

---

## 4. Google Cloud – Konsent ekranu OAuth

### Usługa: Google Cloud Console → API i usługi → Ekran zgody OAuth

| Pole | Wartość |
|------|---------|
| Nazwa aplikacji | MARCIN PLATFORM |
| Adres e-mail wsparcia | Twój adres e-mail |
| Adres e-mail kontaktowy | Twój adres e-mail |
| Domeny autoryzowane | `marcink0408-hue.github.io` |

**Czynność ręczna:** W Google Cloud Console skonfiguruj ekran zgody OAuth (wymagane dla Google Sign-In w trybie producción). W trybie testowym można dodać tylko konkretne adresy e-mail użytkowników testowych.

---

## 5. Zmienne środowiskowe w repozytoriach

### notatnik-mamy (Vite + .env)
Plik `.env` nie jest commitowany. Skopiuj `.env.example` na `.env` i uzupełnij:

```
VITE_FIREBASE_API_KEY=rzeczywisty_klucz
VITE_FIREBASE_AUTH_DOMAIN=marcin-dom.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://marcin-dom-default-rtdb.europe-west1.firebasedatabase.app
VITE_FIREBASE_PROJECT_ID=marcin-dom
VITE_FIREBASE_STORAGE_BUCKET=marcin-dom.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=1:...:web:...
VITE_OWNER_EMAIL=twój-adres@gmail.com
```

### market-status (Vite + .env)
Skopiuj `frontend-react/.env.example` na `frontend-react/.env` i uzupełnij zmienne `VITE_FIREBASE_*`.

### MONOPOLY-GO---KARTY i KALKULATOR-EMERYTALNY (czysty HTML/JS)
Pliki HTML zawierają placeholdery `__FIREBASE_API_KEY__` itp. Należy je zastąpić prawdziwymi wartościami przed wdrożeniem (lub wdrożyć osobny plik konfiguracyjny).

---

## 6. Kolejność wykonania czynności

1. **Utwórz/wybierz projekt Firebase** (`marcin-dom` lub nowy) w Firebase Console
2. **Włącz Google Authentication** w tym projekcie
3. **Dodaj autoryzowane domeny** (`marcink0408-hue.github.io`, `localhost`)
4. **Skonfiguruj ekran zgody OAuth** w Google Cloud Console
5. **Wdróż reguły bezpieczeństwa** dla każdej bazy danych (patrz sekcja 2)
6. **Skonfiguruj GitHub Pages** dla każdego repozytorium (patrz sekcja 3)
7. **Ustaw zmienne środowiskowe / GitHub Secrets** w każdym repozytorium (patrz sekcja 1 i 5)
8. **Wdróż kod** (git push do każdego repozytorium)
9. **Przetestuj logowanie SSO** na portalu i w każdej aplikacji

---

## 7. Sposób rozpoznania, że konfiguracja została wykonana poprawnie

| Element | Jak zweryfikować |
|---------|-----------------|
| Firebase Auth | Na portalu po kliknięciu „Zaloguj przez Google” otwiera się wyskakujące okno Google i po zalogowaniu użytkownik widzi swoją nazwę w topbarze |
| SSO między aplikacjami | Po zalogowaniu na portalu, otwarcie innej aplikacji w nowej karcie pokazuje użytkownika jako zalogowanego (po odświeżeniu) |
| Reguły bazy | W Firebase Console → Reguły baza danych widzisz wklejone reguły (nie `.read: true`) |
| GitHub Pages | Każda aplikacja dostępna pod swoim URL-em GitHub Pages |
| Konfiguracja | Brak komunikatu „Brak konfiguracji Firebase” na ekranach logowania |

---

## 8. Elementy już zaimplementowane w kodzie

- Centralny design system w `marcin-platform/design-system/css/` (warianty: light, market-status, monopoly, kalkulator)
- Mechanizm synchronizacji design systemu (`marcin-platform/design-system/sync.js`)
- Wersjonowanie (`VERSION`, `package.json`)
- Portal z rejestrem aplikacji i pierścieniem 3D (`marcin-platform/portal/`)
- Wspólne SSO (Firebase Auth, Google provider) – kod gotowy, wymaga konfiguracji zmiennych
- Reguły bezpieczeństwa Firebase dla wszystkich aplikacji (pliki `database.rules.json`)
- Ekrany logowania i wylogowania w każdej aplikacji
- Pliki `.env.example` dla każdej aplikacji

## 9. Elementy wymagające ręcznej konfiguracji

- Projekt Firebase i włączenie Google Auth
- Autoryzowane domeny w Firebase Auth
- Ekran zgody OAuth w Google Cloud Console
- Reguły bezpieczeństwa Firebase Realtime Database (wklejenie do Firebase Console)
- GitHub Pages dla każdego repozytorium
- Zmienne środowiskowe / GitHub Secrets w każdym repozytorium
- Prawdziwy adres e-mail właściciela w regułach notatnik-mamy

## 10. Elementy NIE JESZCZE GOTOWE

- Prawdziwe współdzielenie sesji między domenami (wymaga obsługi iframe/postMessage lub wspólnej domeny – obecnie każda aplikacja wymaga osobnego logowania Google, choć używa tego samego projektu Firebase)
- Automatyczne wylogowanie z całego ekosystemu po wylogowaniu z portalu (wymaga centralnego endpointu lub mechanizmu broadcast)
- Backend do wymiany tokenów (GitHub Pages nie obsługuje backendu)