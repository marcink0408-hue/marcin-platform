# Wdrożenie GitHub Pages – MARCIN PLATFORM

## 1. Adresy aplikacji

| Aplikacja | Repozitorium | Gałąź wdrożeniowa | Adres GitHub Pages |
|-----------|-------------|-------------------|-------------------|
| Portal MARCIN PLATFORM | `marcin-platform` | `main` | `https://marcink0408-hue.github.io/marcin-platform/` |
| MARCIN DOM (Notatnik Mamy) | `notatnik-mamy` | `main` | `https://marcink0408-hue.github.io/notatnik-mamy/` |
| Market Status | `market-status` | `v3` | `https://marcink0408-hue.github.io/market-status/` |
| Monopoly GO – Karty | `MONOPOLY-GO---KARTY` | `main` | `https://marcink0408-hue.github.io/MONOPOLY-GO---KARTY/` |
| Kalkulator Emerytalny | `KALKULATOR-EMERYTALNY` | `main` | `https://marcink0408-hue.github.io/KALKULATOR-EMERYTALNY/` |

Wszystkie aplikacje są prywatne i dostępne wyłącznie dla właściciela (`marcink0408@gmail.com`). Nie ma publicznej rejestracji.

## 2. Gałęzie wdrożeniowe

| Repozitorium | Gałąź źródłowa | Uwagi |
|-------------|---------------|-------|
| `marcin-platform` | `main` | Statyczny portal HTML, bez kroku budowania |
| `notatnik-mamy` | `main` | React + Vite, buduje katalog `dist` |
| `market-status` | `v3` | React + Vite w podkatalogu `frontend-react/`, buduje `frontend-react/dist` |
| `MONOPOLY-GO---KARTY` | `main` | React + Vite, buduje katalog `dist` |
| `KALKULATOR-EMERYTALNY` | `main` | React + Vite, buduje katalog `dist` |

## 3. Sposób działania GitHub Actions

Każde repozytorium aplikacji oraz portal posiada plik `.github/workflows/deploy.yml` z dwoma jobami:

1. **build** – wykonuje się na GitHub Actions (ubuntu-latest):
   - Pobiera kod przez `actions/checkout@v4`
   - Instaluje Node.js (wersja odpowiednia dla projektu, zazwyczaj 20) przez `actions/setup-node@v4`
   - Instaluje zależności z lockfile (`npm ci`)
   - Dla `notatnik-mamy`: waliduje obecność wymaganych sekretów Firebase przed budowaniem
   - Buduje aplikację (`npm run build`) z wstrzykniętymi zmiennymi środowiskowymi z GitHub Secrets
   - Publikuje artefakt przez `actions/upload-pages-artifact@v3` z katalogu `dist` (lub `frontend-react/dist` dla market-status)
   - Błędy instalacji lub budowania nie są ignorowane

2. **deploy** – wykonuje się po pomyślnym buildzie:
   - Używa środowiska `github-pages`
   - Wdraża przez `actions/deploy-pages@v4`
   - Uprawnienia: `contents: read`, `pages: write`, `id-token: write`

Workflow uruchamia się przy każdym `push` na odpowiednią gałąź oraz ręcznie przez `workflow_dispatch`.

## 4. Wymagane ustawienia GitHub Pages

Dla każdego repozytorium (wykonane ręcznie w GitHub → Settings → Pages):

1. **Source:** "Deploy from a branch" lub "GitHub Actions"
2. Portal `marcin-platform` jest statyczny – workflow uploaduje całą zawartość katalogu głównego (`.`) jako artefakt Pages.
3. Aplikacje Vite budują do katalogu `dist`, który jest publikowany przez `upload-pages-artifact`.

## 5. Ścieżka bazowa (base) w Vite

| Repozitorium | Plik konfiguracyjny | Wartość `base` |
|-------------|---------------------|----------------|
| `notatnik-mamy` | `vite.config.ts` | `/notatnik-mamy/` |
| `market-status` | `frontend-react/vite.config.js` | `/market-status/` |
| `MONOPOLY-GO---KARTY` | `vite.config.ts` | `/MONOPOLY-GO---KARTY/` |
| `KALKULATOR-EMERYTALNY` | `vite.config.ts` | `/KALKULATOR-EMERYTALNY/` |

Dzięki temu wszystkie zasoby (JS, CSS, ikony, obrazy) ładują się poprawnie spod adresu z podkatalogiem repozytorium.

## 6. Obsługa tras SPA (odświeżanie stron)

GitHub Pages serwuje pliki statyczne i nie obsługuje tras aplikacji jednostronicowych (SPA). Przy bezpośrednim wejściu na adres typu `https://marcink0408-hue.github.io/notatnik-mamy/some-route` serwer zwróci 404.

**Obejście:** w każdej aplikacji dodano plik `404.html`, który przekierowuje na `index.html`, zachowując oryginalną ścieżkę w hashu URL. Dzięki temu odświeżenie strony na głębokim trasie nie powoduje błędu 404.

## 7. Wymagane domeny Firebase i OAuth

### Firebase Authentication → Authorized domains

Dla obu projektów Firebase należy dodać domenę:
- `marcink0408-hue.github.io`

oraz lokalnie do developmentu:
- `localhost`

Projekty:
1. `marcin-dom` – Firebase Auth dla wszystkich aplikacji
2. `monopoly-go-c374f` – Realtime Database dla Monopoly GO i Kalkulatora Emerytalnego

### Google Cloud – ekran zgody OAuth

- Nazwa aplikacji: „MARCIN PLATFORM”
- Domeny autoryzowane: `marcink0408-hue.github.io`
- Użytkownicy testowi: `marcink0408@gmail.com` (w trybie testowym)

## 8. Sekrety GitHub Actions

Wymagane sekretów per repozytorium (Settings → Secrets and variables → Actions):

### `notatnik-mamy` (8 sekretów, już istnieją)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_DATABASE_URL`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_OWNER_EMAIL` (= `marcink0408@gmail.com`)

### `market-status` (2 sekretów Telegram, już istnieją)
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

### `MONOPOLY-GO---KARTY` – brak wymaganych sekretów (kod nie używa `import.meta.env.VITE_*`)

### `KALKULATOR-EMERYTALNY` – brak wymaganych sekretów (kod nie używa `import.meta.env.VITE_*`)

### `marcin-platform` – brak sekretów (statyczny portal, brak zależności od zmiennych env)

**Nie dodawaj kluczy service account ani innych sekretów administracyjnych do frontendów.** Backend SSO pozostaje na Render i nie jest wdrażany przez GitHub Pages.

## 9. Ręczne czynności (nie można wykonać z poziomu repozytorium)

Poniższe czynności musi wykonać właściciel ręcznie, ponieważ wymagają dostępu do zewnętrznych konsol:

### Firebase Console
1. **Projekt `marcin-dom`:**
   - Włącz Authentication → Metoda logowania: Google
   - Dodaj `marcink0408-hue.github.io` i `localhost` do Autoryzowanych domen
   - Utwórz aplikację webową, skopiuj konfigurację (apiKey, authDomain, projectId, appId)
   - Wdróż reguły z `notatnik-mamy/database.rules.json` do Realtime Database

2. **Projekt `monopoly-go-c374f`:**
   - Włącz Authentication → Metoda logowania: Google
   - Dodaj `marcink0408-hue.github.io` i `localhost` do Autoryzowanych domen
   - Wdróż reguły z `MONOPOLY-GO---KARTY/database.rules.json` oraz `KALKULATOR-EMERYTALNY/database.rules.json` do Realtime Database

### Google Cloud Console
3. **Ekran zgody OAuth:**
   - Domeny autoryzowane: `marcink0408-hue.github.io`
   - Użytkownicy testowi: `marcink0408@gmail.com`

### Klucze kont usługi Firebase Admin (dla backendu SSO)
4. Dla obu projektów (`marcin-dom`, `monopoly-go-c374f`):
   - Firebase Console → Ustawienia projektu → Konta usługi → Generuj nowy klucz prywatny
   - Wklej zawartość JSON jako `FIREBASE_SERVICE_ACCOUNTS` w zmiennych backendu SSO

### Backend SSO (Render)
5. Backend SSO jest już wdrożony na `https://marcin-platform-sso.onrender.com` (status Live). Nie wymaga dodatkowych działań.

### GitHub Pages
6. Włącz GitHub Pages dla każdego repozytorium (Settings → Pages) po utworzeniu workflow.

### GitHub Secrets
7. Upewnij się, że wymagane sekrety (sekcja 8) są dodane w każdym repozytorium przed pierwszym uruchomieniem workflow.

## 10. Sprawdzanie statusu wdrożenia

1. W GitHub przejdź do repozytorium → **Actions** → wybierz workflow „Deploy to GitHub Pages”
2. Sprawdź czy ostatnie uruchomienie zakończone jest statusem „✅ Success”
3. Przejdź do **Settings → Pages** – powinien widnieć adres publikacji i status strony
4. Wejdź na adres aplikacji w przeglądarce i zweryfikuj poprawne ładowanie zasobów (JS, CSS, ikony)

## 11. Ograniczenia

### GitHub Pages
- Hosting statyczny – nie może przechowywać sekretów ani realizować serwerowej ochrony
- Brak obsługi tras SPA po stronie serwera – zastosowano obejście przez `404.html`
- Limit 1 GB przestrzeni na repozytorium, miesięczny transfer 100 GB
- Własne domeny niestandardowe wymagają dodatkowej konfiguracji DNS

### Render Free (backend SSO)
- Backend SSO na Render Free może usypiać się po okresie braku aktywności
- Pierwsze żądanie po usypianiu może zająć kilka sekund (zimny start)
- Limit 750 godzin na miesiąc (dostateczne dla jednego serwisu)

## 12. Struktura plików wdrożeniowych

```
marcin-platform/
├── .github/workflows/deploy.yml      (nowy – statyczny portal)
├── index.html                         (portal – istnieje)
├── design-system/                     (CSS portalu – istnieje)
├── docs/
│   ├── GITHUB_PAGES_DEPLOYMENT.md    (nowy – ten dokument)
│   └── GITHUB_SECRETS_AUDIT.md       (istnieje – niezmieniony)

notatnik-mamy/
├── .github/workflows/deploy.yml       (istnieje – bez zmian)
├── 404.html                           (nowy – fallback SPA)
├── vite.config.ts                     (base: /notatnik-mamy/ – istnieje)
└── dist/                              (wynik budowania – nie commitowany)

market-status/
├── .github/workflows/deploy.yml       (zaktualizowany – push na v3)
├── frontend-react/
│   ├── 404.html                       (nowy – fallback SPA)
│   ├── vite.config.js                 (base: /market-status/ – istnieje)
│   └── dist/                          (wynik budowania – nie commitowany)
└── ...

MONOPOLY-GO---KARTY/
├── .github/workflows/deploy.yml       (istnieje – bez zmian)
├── 404.html                           (nowy – fallback SPA)
├── vite.config.ts                     (base: /MONOPOLY-GO---KARTY/ – istnieje)
└── dist/                              (wynik budowania – nie commitowany)

KALKULATOR-EMERYTALNY/
├── .github/workflows/deploy.yml       (istnieje – bez zmian)
├── 404.html                           (nowy – fallback SPA)
├── vite.config.ts                     (base: /KALKULATOR-EMERYTALNY/ – istnieje)
└── dist/                              (wynik budowania – nie commitowany)
```

---

**Uwaga:** Samo przygotowanie workflow nie oznacza zakończonego wdrożenia. Aplikacje będą dostępne produkcyjnie dopiero po pomyślnym zakończeniu GitHub Actions i opublikowaniu stron przez GitHub Pages.