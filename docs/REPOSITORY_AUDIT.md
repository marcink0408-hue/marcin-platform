# REPOSITORY_AUDIT – AUDYT ISTNIEJĄCYCH APLIKACJI

Niniejszy dokument zawiera wyniki audytu kodu wszystkich czterech istniejących aplikacji.  
Źródłem prawdy jest kod w repozytoriach na pulpicie użytkownika. Dokumentacja oddziela **fakty potwierdzone w kodzie** od **rekomendacji**.

---

## 1. MARKET STATUS

### 1.1 Technologie i struktura

**Fakty (potwierdzone w kodzie):**
- Język: Python 3.12 (silnik analityczny).
- Backend/silnik: `app.py`, `run_daily.py`, katalog `analysis/`, `config.py`, `data/fetcher.py`, katalog `lite/` (silnik lekki sygnałów swing D1).
- Zależności (requirements.txt): `yfinance>=0.2.40`, `pandas>=2.0.0`, `numpy>=1.24.0`, `matplotlib>=3.7.0`.
- Frontend istniejący: `frontend/index.html` (HTML + JavaScript, Lightweight Charts).
- Frontend docelowy w budowie: `frontend-react/` – React 18 + Vite + Tailwind CSS + `lightweight-charts@^4.2.2`.
- Generowanie danych: GitHub Actions (`.github/workflows/daily.yml`, `commit_log.yml`, `deploy.yml`) – codzienne generowanie plików JSON do katalogu `output/`.
- Dane wyjściowe: `output/status.json`, `output/ohlc.json`, `output/ohlc_history.json`, `output/candle_partials.json`, `output/candle_patterns.json`.
- `lite/config.py` – 5 aktywnych instrumentów: `us500`, `uk100`, `eurusd`, `usdjpy`, `gold`; filtr trendu D1 (EMA50/EMA200) + filtr W1; strefy S/R; triggery świecowe.
- `config.py` (główny) – 12 symbolów, wagi kontekstu, gotowość (readiness), formacje klasyczne i harmoniczne.

**Nierozstrzygnięte:**
- Czy istnieje działająca instancja `app.py` (Streamlit) w produkcji – kod jest obecny, ale nie wdrożono.

### 1.2 Frontend i backend

- Backend: skrypty Python uruchamiane przez GitHub Actions, nie ma widocznego serwera API REST w kodzie.
- Frontend React: `src/App.jsx`, `src/main.jsx`, `src/index.css`, komponenty w `src/components/`, hooki w `src/hooks/`.
- Frontend pobiera dane z `output/` przez Vite middleware (`outputJsonPlugin` serwuje pliki JSON z katalogu `output`).
- Brak uwierzytelniania w samym Market Status.

### 1.3 Sposób pobierania i przetwarzania danych

- `data/fetcher.py` pobiera dane przez `yfinance` (Yahoo Finance).
- `run_daily.py` uruchamia `analyze_all()`, zapisuje `status.json` i `ohlc.json`.
- `lite/run.py` ocenia sygnały swing D1 z snapshotów CSV, zapisuje `lite_out/swing.json`.
- Dane zapisywane atomowo (plik `.tmp` + `os.replace`).

### 1.4 Silnik analizy i generowania sygnałów

- Silnik analizy: katalog `analysis/` (nienaruszalny per AGENTS.md).
- Silnik lekki: `lite/` – `config.py`, `data.py`, `qualify.py`, `registry.py`, `run.py`, `snapshot.py`, `swing.py`, `trend.py`, `zones.py`, `replay.py`.
- Gotowość (readiness): wagi – kontekst 1D (15), struktura 4H (25), S/R (20), trigger 1H (30), RR (10). Progi: 0-29 brak kierunku, 30-54 obserwuj, 55-79 przygotowanie, 80-100 kandydat do wejścia.
- Minimalne RR = 1.5; minimalna różnica LONG/SHORT = 5 pkt.
- Formacje klasyczne: Gartley, Bat, Crab, Deep Crab, Butterfly, Cypher (harmoniczne); prostokąt, flaga, kanał (klasyczne).

### 1.5 Wykresy i biblioteki wizualizacyjne

- `lightweight-charts` (frontend React).
- `matplotlib` (Python, wykresy statyczne).
- Chart.js nie jest używany w Market Status.

### 1.6 Historia i przechowywanie sygnałów

- `output/status.json` – bieżący status instrumentów.
- `output/ohlc_history.json` – archiwum świec OHLC (schema_version 1, timeframe 4H).
- `output/candle_patterns.json` – wykryte wzorce świecowe (33 rodziny).
- `lite/registry.py` – `SignalRegistry`, plik `state/signals_history.json`.
- `DECISIONS_LOG_MAX = 200`, `DECISIONS_SCHEMA_VERSION = 1`.

### 1.7 Konfiguracja i wdrażanie

- GitHub Actions: `daily.yml` (codzienna analiza), `deploy.yml`, `commit_log.yml`.
- `lite_out/` i `output/` są gitignored (generowane lokalnie / przez CI).
- Brak serwera produkcyjnego dla frontendu React w kodzie (tylko Vite dev server).

### 1.8 Dostępne funkcje użytkownika

- Lista instrumentów z sygnałami (LONG/SHORT/BRAK).
- Szczegóły instrumentu z wykresem (Lightweight Charts).
- Poziomy: entry, stop, target, RR.
- Strefy wsparcia/oporu.
- Formacje świecowe i klasyczne.
- Licznik gotowości (readiness) 0-100.

### 1.9 Układ interfejsu i kolorystyka (potwierdzone w `frontend-react/src/index.css` i `tailwind.config.js`)

**Kolory (rzeczywiste, z kodu):**
- `--bg-dark`: `#0e0d0d` (tło główne)
- `--bg-surface`: `#181414` (powierzchnie/paneli)
- `--brand-red`: `#e32619` (kolor marki, czerwień)
- `--brand-red-hover`: `#ff3324`
- `--text-main`: `#ffffff`
- `--text-muted`: `#b8b2b2`
- Zielony (long/sukces): `#45e18c`
- Czerwony (short/błąd): `#ff5147`
- Bursztyn (ostrzeżenie): `#ffd474`
- Niebieski (akcent/odświeżanie): `#388eff`

**Układ:**
- Górny pasek (sticky) z logo, statusem, przyciskiem odświeżania.
- Siatka kafelków instrumentów (5 w desktop, 3 / 2 / 1 w mobile).
- Duże okno sygnału głównego z kierunkiem, poziomami, powodami.
- Karta wykresu z zakładkami interwałów (1H / 4H / 1D).
- Ekran powitalny (welcome screen).

### 1.10 Wyszukiwanie i nawigacja

- Brak widocznej wyszukiwarki globalnej w kodzie frontendu.
- Nawigacja poprzez wybór instrumentu z siatki kafelków.
- Zakładki interwału czasu na wykresie.

### 1.11 Możliwości integracji z portalem nadrzędnym

- Eksponuje dane przez pliki JSON w `output/` (można udostępnić przez adapter).
- Brak API REST – wymaga adaptera odczytującego pliki JSON lub wystawiającego je przez HTTP.
- Można podłączyć jako kafelek / iframe / osobna zakładka w portalu.
- Sygnały i instrumenty nadają się do globalnej wyszukiwarki i asystenta AI.

### 1.12 Ograniczenia

- Brak uwierzytelniania we własnej aplikacji.
- Brak API REST (tylko pliki JSON).
- Frontend React w budowie (nieukończony w stosunku do HTML).
- Kod silnika (`analysis/`, `config.py`, `app.py`) jest nienaruszalny.

### 1.13 Elementy do zachowania

- Silnik analityczny i logika sygnałów – bez zmian.
- Kolorystyka ciemna z akcentem czerwonym (źródło kolorów dla design systemu).
- Wykresy Lightweight Charts.
- Format plików JSON wyjściowych.

### 1.14 Rekomendacje rozwoju

- Uzupełnić `design-system/css/variables.css` rzeczywistymi kolorami z Market Status (patrz sekcja 1.9).
- Stworzyć adapter danych odczytujący `output/*.json` dla globalnej wyszukiwarki.
- Udostępnić frontend React przez portal (iframe lub link).
- Nie modyfikować `analysis/`, `config.py`, `app.py`, `.github/workflows/`.

---

## 2. MARCIN DOM (notatnik-mamy)

### 2.1 Technologie i struktura

**Fakty (potwierdzone w kodzie):**
- React 18.3.1 + Vite 5.4.10, TypeScript, ES modules.
- Tailwind CSS 3.4.17 (konfiguracja w `tailwind.config.js`).
- Firebase 11.0.1 (Realtime Database + Auth, konfiguracja w `src/services/firebase/`).
- `chart.js` ^4.4.1, `react-chartjs-2` ^5.2.0, `recharts` ^2.13.0.
- `tesseract.js` ^5.1.1 (OCR, pliki WASM kopiowane do `public/tesseract` w `postinstall`).
- `lucide-react` ^0.468.0 (ikony).
- `react-router-dom` ^6.27.0 (HashRouter).
- Wdrażanie: Firebase Hosting (`public: dist`, rewrite na `/index.html`), GitHub Pages (`base: '/notatnik-mamy/'` w `vite.config.ts`).
- Czcionki: Nunito (nagłówki), Quicksand (tekst) z Google Fonts.

**Struktura `src/`:**
- `app/App.tsx` – główny komponent, HashRouter, Firebase Auth, migracja danych.
- `pages/` – 14 stron: Dashboard, Notes, Receipts, Documents, Media, Income, Summary, Budget, Analysis, Savings, Calendar, Settings, Login, Analysis.
- `components/layout/` – Header, SyncIndicator.
- `components/ui/` – komponenty UI.
- `data/DataContext.tsx` – kontekst danych (React Context).
- `hooks/useAuth.ts`, `useDebounce.ts`, `useRealtime.ts`, `useSyncStatus.ts`.
- `services/firebase/` – konfiguracja Firebase.
- `services/database/` – warstwa bazy danych.
- `services/ai/` – usługi AI/asystent.
- `features/assistant/` – funkcje asystenta AI.
- `utils/migration.ts` – migracja danych dziedzicznych.
- `utils/format.ts`, `defaultCategories.ts`, `cn.ts`.

### 2.2 Ekrany i moduły

| Moduł | Ścieżka | Opis |
|-------|---------|------|
| Dashboard | `/` | Strona główna |
| Notatnik | `/notatnik` | Notatki |
| Paragony | `/paragony` | OCR paragonów |
| Dokumenty | `/dokumenty` | Przechowywanie dokumentów |
| Media | `/media` | Pliki multimedia |
| Przychody | `/przychody` | Budżet – przychody |
| Budżet | `/budzet` | Budżet |
| Analiza | `/analiza` | Analiza finansowa |
| Oszczędności | `/oszczednosci` | Oszczędności |
| Kalendarz | `/kalendarz` | Kalendarz |
| Podsumowanie | `/podsumowanie` | Podsumowanie |
| Ustawienia | `/ustawienia` | Ustawienia + wylogowanie |
| Login | (ekran logowania) | Firebase Auth |

### 2.3 Logowanie i autoryzacja

- Firebase Authentication (email/hasło).
- `useAuth.ts` obsługuje `onAuthStateChanged`.
- Aplikacja nie pokazuje danych przed potwierdzeniem tożsamości.
- Reguły Firebase (`database.rules.json`): dostęp tylko dla właściciela (adres e-mail `TWÓJ_ADRES_EMAIL_WŁAŚCICIELA`), `.read` i `.write` wymagają `auth != null`.

### 2.4 Firebase i przechowywanie danych

- Firebase Realtime Database.
- Ścieżka bazy: `notatnik_mamy`.
- Realtime synchronization (useRealtime, useSyncStatus).
- SyncIndicator w interfejsie (status synchronizacji).
- `DataContext.tsx` udostępnia dane wszystkim komponentom.
- Migracja danych dziedzicznych (`utils/migration.ts`, `hasLegacyData()`, `runMigration()`).
- `ensureDefaultCategories()` – domyślne kategorie po inicjalizacji.

### 2.5 Obsługa plików, dokumentów i załączników

- Strona `/dokumenty` – przechowywanie dokumentów.
- Strona `/media` – pliki multimedia.
- Strona `/paragony` – OCR paragonów przez tesseract.js.
- Pliki WASM tesseract.js kopiowane do `public/tesseract`.

### 2.6 OCR i funkcje AI

- `tesseract.js` – OCR obrazów (paragony, dokumenty).
- `services/ai/` i `features/assistant/` – usługi AI/asystent (szczegóły nie wyczytane w pełni z kodu).
- `useDebounce.ts` – optymalizacja zapytań.

### 2.7 Mechanizmy synchronizacji

- Firebase Realtime Database z nasłuchiwaniem w czasie rzeczywistym (`onValue`).
- `SyncIndicator` komponent pokazujący status synchronizacji.
- `useSyncStatus.ts` hook do śledzenia statusu sync.

### 2.8 Wygląd i nawigacja

- Kolorystyka: jasna, fioletowa/koralowa (Tailwind: `bg: #FFF5E4`, `text-main: #5B2C8E`, akcenty koralowe, pomarańczowe, żółte, miętowe, błękitne, różowe, fioletowe).
- HashRouter (nawigacja bez przeładowania, URL z `#`).
- PWA: `manifest.json`, `sw.js` (service worker), `apple-touch-icon`, `theme-color: #7B1FA2`.
- Responsywność (Tailwind).
- Header z wylogowaniem.

### 2.9 Możliwości integracji z portalem nadrzędnym

- Eksponuje dane przez Firebase Realtime Database (wymaga adaptera z tokenem).
- Firebase Auth – wymaga adaptera uwierzytelniania lub współdzielenia sesji.
- Każda strona może być kafelem w portalu.
- Dane: notatki, budżet, paragony, dokumenty, media, przychody, oszczędności.

### 2.10 Ograniczenia

- Reguły Firebase ograniczają dostęp do jednego adresu e-mail właściciela (nieelastyczne dla多人 użytkowników).
- Brak widocznego API REST – tylko Firebase SDK.
- OCR po stronie klienta (tesseract.js WASM) – obciążenie przeglądarki.

### 2.11 Elementy do zachowania

- Wszystkie moduły w jednym repozytorium (nie dzielić na osobne repos).
- Firebase Realtime Database i Auth – bez zmian.
- Logika OCR i AI – bez zmian.

### 2.12 Rekomendacje rozwoju

- Adapter danych dla Firebase (odczyt przez API portalu z tokenem).
- Wspólny design system (kolory notatnik-mamy różnią się od Market Status – wymaga mapowania).
- Nie rozdzielać modułów na osobne repozytoria.

---

## 3. KALKULATOR EMERYTALNY

### 3.1 Technologie i struktura

**Fakty (potwierdzone w kodzie):**
- Pojedynczy plik `index.html` (HTML + CSS + JavaScript, moduł ES).
- Chart.js 4.4.0 z CDN.
- Firebase JavaScript SDK 10.12.0 z CDN (`firebase-app.js`, `firebase-database.js`).
- `firebaseConfig` – projekt `monopoly-go-c374f`, Realtime Database, ścieżka `kalkulator_emerytalny_warianty`.
- Brak frameworka frontendu, czysty JavaScript.
- Brak `package.json`, `npm`, `vite`, `webpack`.

### 3.2 Dostępne funkcje

- Obliczanie kapitału emerytalnego (nominalnie i realnie).
- Warianty: PPK, IKE, IKZE, OKI (akcje i obligacje/ETF), skarbiec, konto oszczędnościowe, złoto, gotówka.
- Symulacja miesięczna od roku obecnego do roku emerytalnego.
- Porównanie wielu wariantów (wykres słupkowy + liniowy).
- Licznik odliczający do planowanej daty emerytury.
- Obliczanie zwrotu PIT z IKZE (limit 12 039,60 zł, stawka PIT domyślnie 12%).
- Zapisywanie wariantów do chmury Firebase.
- Wczytywanie i usuwanie zapisanych wariantów z chmury.

### 3.3 Sposób wykonywania obliczeń

- Pętla miesięczna dla każdego roku (od roku obecnego do roku emerytalnego).
- Każdy instrument ma swoją stopę miesięczną: `Math.pow(1+roczna, 1/12) - 1`.
- Inflacja 적용owana do wpłat (`infFactor`).
- Obligacje Skarbu Państwa: Belka 19% na zysk.
- IKZE: zwrot PIT doliczany natychmiast do kapitału, limit roczny IKZE (2027).
- OKI 25: specjalne traktowanie (limit 25 000 zł, podatek 15% po 25 latach).
- Złoto: spread 4% jako koszt.
- Gotówka: zysk z różnicy kursowej walutowej.
- Podatki i opłaty sumowane (`totalTaxesAndFees`).
- Wynik netto: `netProfit`.

### 3.4 Przyjmowane dane wejściowe

- Rok obecny, wiek, wiek emerytalny, miesiąc emerytalny, data urodzenia.
- Miesięczne wpłaty dla każdego instrumentu.
- Stopy zwrotu roczne dla każdego instrumentu.
- Inflacja, kurs walut (dla IKE), PIT dla IKZE (domyślnie 12%).

### 3.5 Prezentowanie wyników

- Tabela symulacji miesięczna (`simTable`).
- Wykres porównawczy Chart.js: kapitał nominalnie, realnie, emerytura łącznie.
- Karty porównawcze: kapitał, emerytura, składka prywatna, suma wpłat, podatki, zwrot PIT IKZE, zysk netto.
- Licznik odliczający do emerytury.
- Lista zapisanych wariantów z chmury.

### 3.6 Wykresy i wizualizacje

- Chart.js (wykres słupkowy + liniowy w zakładce porównawczej).
- Brak wykresu prognozy kapitału w widoku głównym (tylko w porównaniu).

### 3.7 Ograniczenia obecnego rozwiązania

- Wszystko w jednym pliku HTML (trudna rozbudowa).
- Brak walidacji formularzy poza `parseFloat || 0`.
- Brak uwierzytelniania użytkowników (Firebase Realtime Database bez Auth).
- Firebase config z kluczem API jawnym w kodzie frontendowym.
- Ten sam projekt Firebase co Monopoly GO (`monopoly-go-c374f`).
- Nie można potwierdzić poprawności wzorów wyłącznie z kodu (brak testów).

### 3.8 Możliwości rozwoju w kierunku symulatora emerytalnego

- Porównywanie scenariuszy (częściowo zaimplementowane).
- Uwzględnianie inflacji (zaimplementowane).
- Symulowanie dodatkowych wpłat (możliwe przez edycję wpłat).
- Wykres prognozowanego kapitału (do dodania w widoku głównym).
- Przejrzyste przedstawianie wyników (karty porównawcze już istnieją).

### 3.9 Możliwości integracji z portalem nadrzędnym

- Firebase Realtime Database – adapter odczytujący warianty.
- Wymaga uwierzytelnienia (obecnie brak Auth w kalkulatorze).
- Klucz API Firebase widoczny w kodzie – nie nadaje się do bezpośredniego użycia przez portal bez proxy.

### 3.10 Nie zmieniamy

- Wzorów i obliczeń – bez analizy kodu nie można potwierdzić ich poprawności.
- Logiki obliczeniowej – nienaruszalna na tym etapie.

### 3.11 Wątpliwości (nierozstrzygnięte)

- Czy wzory obliczeniowe są poprawne – nie można potwierdzić bez testów.
- Czy dane w Firebase są bezpieczne (brak reguł widocznych w kodzie HTML).
- Czy kalkulator używa tego samego projektu Firebase co Monopoly GO celowo czy przez pomyłkę.

---

## 4. MONOPOLY GO – KARTY

### 4.1 Technologie i struktura

**Fakty (potwierdzone w kodzie):**
- Pojedynczy plik `index.html` (HTML + CSS + JavaScript).
- Czysty JavaScript, jQuery (`$()`), brak frameworka frontendu.
- Firebase JavaScript SDK (ten sam projekt `monopoly-go-c374f` co Kalkulator Emerytalny).
- Tesseract.js OCR (pracownik w Web Worker) do rozpoznawania kart ze screenshotów.
- HTML5 Canvas do przetwarzania obrazów (binaryzacja, detekcja stref).
- Motyw ciemny: czerwień `#e62429`, złoto `#f0c419`, niebieski `#1a3a6b`, tło `#0a0a0f`.

### 4.2 Przechowywanie informacji o kontach

- Konta wybierane przez pasek kont (`account-bar`, zakładki `.account-tab`).
- Każde konto ma własną kolekcję kart.
- Dane zapisywane w Firebase Realtime Database (konto, albumId, karta).
- Struktura wpisu: `account`, `albumId`, `card`, `owned`, `dup`, `date`, `entryId`.

### 4.3 Struktura kolekcji i kart

- `ALL_SETS` – lista zestawów (albumów) z kartami.
- Każdy zestaw ma ID i listę kart z nazwami.
- Karty w komórkach siatki 3x3 (zrzut ekranu).
- `getSet(sid)` – pobiera definicję zestawu po ID.

### 4.4 Sposób identyfikowania kart

- OCR (Tesseract worker) odczytuje nazwy kart ze zrzutów ekranu.
- `detectSetIdFromGrid` – wykrywa numer zestawu z tekstu OCR.
- `resolveSetId` – weryfikuje zestaw przez napis "Zestaw: X/22", zawartość kart, osobny odczyt podpisu.
- `assignCardsToCells` – przypisuje nazw kart do komórek siatki.
- Detekcja posiadania: `isCellOwned`, `hasDupBadge` (znaczek duplikatu).
- `detectSetIdFromCaption` – osobny odczyt podpisu pod siatką.

### 4.5 Mechanizmy wyszukiwania

- Wybór konta przez pasek kont (pojedyncze konto na raz).
- Siatka zestawów (`.sets-grid`) z kartami.
- Filtrowanie: posiadane, brakujące, do wymiany (dup).
- Brak globalnej wyszukiwarki wszystkich kont jednocześnie.

### 4.6 Prezentowanie posiadanych i brakujących kart

- `.set-card` – kafelek zestawu z postępem.
- `.set-card.complete` – ukończony zestaw (złota obramówka).
- Blitzy (nadwyżka kart) pokazane na okładce zestawu.
- Karty posiadane / brakujące / duplikaty.

### 4.7 Ograniczenia obecnej aplikacji

- Brak możliwości jednoczesnego przeszukiwania wielu kont (trzeba ręcznie otwierać każde konto).
- Brak globalnej wyszukiwarki kart.
- Jeden plik HTML (trudna rozbudowa).
- Firebase config widoczny w kodzie (sekret).
- OCR wymaga połączenia z chmurą (`online` flag).

### 4.8 Propozycja globalnej wyszukiwarki kart

**Rekomendacja (bez zmieniania kodu aplikacji):**
- Stworzyć adapter w portalu MARCIN PLATFORM, który odczytuje dane z Firebase Realtime Database Monopoly GO.
- Adapter indeksuje karty ze wszystkich kont (account + albumId + card + owned + dup).
- Globalna wyszukiwarka w portalu przeszukuje indeks: nazwa karty, numer zestawu, konto.
- Wynik wskazuje, na którym koncie znajduje się karta i czy jest posiadana/brakująca/duplikat.
- Dane pobierane przez Firebase z tokenem użytkownika portalu (uprawnienia per użytkownik).

### 4.9 Nie zmieniamy

- Nie przebudowujemy aplikacji.
- Nie zmieniamy danych.
- Nie modyfikujemy struktury kolekcji ani kart.

### 4.10 Możliwości integracji z portalem nadrzędnym

- Adapter danych odczytujący Firebase Realtime Database.
- Globalna wyszukiwarka kart we wszystkich kontach.
- Asystent AI może odpowiadać: "na którym koncie jest karta X?".

---

## 5. ANALIZA WSPÓLNYCH ELEMENTÓW

### 5.1 Wspólne technologie

| Technologia | Market Status | notatnik-mamy | Kalkulator Emerytalny | Monopoly GO |
|-------------|--------------|---------------|----------------------|-------------|
| JavaScript / HTML | Tak (React, HTML) | Tak (React) | Tak (vanilla JS) | Tak (vanilla JS, jQuery) |
| Python | Tak (silnik) | Nie | Nie | Nie |
| React | Tak (frontend-react) | Tak | Nie | Nie |
| Vite | Tak | Tak | Nie | Nie |
| Tailwind CSS | Tak | Tak | Nie | Nie |
| Firebase | Nie | Tak (Auth + RTDB) | Tak (RTDB) | Tak (RTDB) |
| Chart.js | Nie | Tak | Tak (CDN) | Nie |
| lightweight-charts | Tak | Nie | Nie | Nie |
| Tesseract.js OCR | Nie | Tak | Nie | Tak |
| GitHub Actions | Tak | Nie | Nie | Nie |

**Wspólne:** JavaScript, HTML, Firebase (RTDB), Tailwind CSS (dwie aplikacje), OCR/Tesseract (dwie aplikacje).

### 5.2 Rozwiązania które można współdzielić

- **Design system CSS** – zmienne stylistyczne, komponenty, układ, responsywność. Można zaimportować w każdej aplikacji niezależnie od technologii (link do CSS lub CDN).
- **Globalna wyszukiwarka** – adaptery per aplikacja zwracające wyniki w wspólnym formacie JSON.
- **Centralny asystent AI** – jeden serwis, adaptery per aplikacja, warstwa uprawnień.
- **Powiadomienia (toast)** – jednolity komponent.
- **Okna szczegółów** – wspólny mechanizm otwierania/zamykania.
- **Nawigacja** – górny pasek i boczne menu identyczne we wszystkich aplikacjach.

### 5.3 Aplikacje z własnymi mechanizmami wymagającymi adapterów

| Aplikacja | Mechanizm własny | Wymagany adapter |
|-----------|-----------------|------------------|
| Market Status | Pliki JSON w `output/`, brak API REST | Adapter odczytujący JSON, wystawiający przez HTTP |
| notatnik-mamy | Firebase Realtime Database + Auth | Adapter Firebase z tokenem portalu |
| Kalkulator Emerytalny | Firebase RTDB (brak Auth), klucz API w kodzie | Proxy serwerowe (ukrycie klucza API), adapter |
| Monopoly GO | Firebase RTDB, OCR po stronie klienta | Adapter Firebase, indeksator kart dla wyszukiwarki |

### 5.4 Wspólny system logowania

- Portal prowadzi własną bazę użytkowników i sesji (JWT).
- Logowanie raz w portalu, token przekazywane do adapterów aplikacji.
- Firebase Auth w notatnik-mamy wymaga osobnego podejścia (współdzielenie sesji lub adapter_auth).
- Kalkulator Emerytalny i Monopoly GO nie mają własnego logowania – dziedziczą uprawnienia z portalu.

### 5.5 Bezpieczne udostępnianie danych centralnemu asystentowi AI

- Asystent wywołuje API aplikacji przez adaptery, tylko w zakresie uprawnień użytkownika.
- Brak bezpośredniego dostępu asystenta do baz aplikacji.
- Klucze API i sekrety przechowywane po stronie serwera portalu (nie w frontendzie).
- Warstwa uprawnień filtruje każde zapytanie.

### 5.6 Ograniczenia techniczne integracji

- Market Status nie ma API REST – wymaga serwera proxy wystawiającego pliki JSON.
- notatnik-mamy ma reguły Firebase ogranczone do jednego e-maila właściciela – wymaga zmiany reguł dla多人 użytkowników.
- Kalkulator Emerytalny ma klucz API Firebase w kodzie frontendowym – wymaga proxy.
- Cztery różne technologie – nie ma wymuszonej jednej technologii.

### 5.7 Elementy do pozostawienia niezależne

- Silnik analityczny Market Status (`analysis/`, `config.py`, `app.py`) – nienaruszalny.
- Firebase i dane notatnik-mamy – bez zmian.
- Wzory obliczeniowe Kalkulatora Emerytalnego – nienaruszalne.
- Dane i struktura Monopoly GO – nienaruszalne.
- Każda aplikacja własne repozytorium, własne wdrażanie.

