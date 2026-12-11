# APPLICATIONS – OPIS OBECNYCH APLIKACJI I KIERUNKI ROZWOJU

Cztery istniejące aplikacje pozostają niezależnymi repozytoriami. Nie przenosimy ich kodu, nie modyfikujemy baz danych, nie zmieniamy mechanizmów logowania. Poniżej zapisano wymagania docelowe dotyczące ich podłączenia do ekosystemu MARCIN PLATFORM.

## 1. Market Status

**Obecnie (potwierdzone w kodzie):**
- Silnik analityczny Python 3.12: `app.py`, `run_daily.py`, `analysis/`, `config.py`, `data/fetcher.py`, `lite/` (silnik lekki sygnałów swing D1).
- Zależności: `yfinance`, `pandas`, `numpy`, `matplotlib`.
- Frontend istniejący: `frontend/index.html` (HTML + JS, Lightweight Charts).
- Frontend w budowie: `frontend-react/` (React 18 + Vite + Tailwind + lightweight-charts).
- Generowanie danych: GitHub Actions (`daily.yml`) do plików JSON w `output/`.
- 12 symbolów (główny config), 5 aktywnych w lite (`us500`, `uk100`, `eurusd`, `usdjpy`, `gold`).
- Gotowość (readiness) 0-100, minimalne RR 1.5.
- Kolory ciemne: tło `#0e0d0d`, czerwieć `#e32619`, zielony `#45e18c`, czerwony `#ff5147`, bursztyn `#ffd474`, niebieski `#388eff`.

**Kierunki rozwoju w ekosystemie:**
- Zachowanie obecnego silnika i logiki transakcyjnej bez zmian.
- Wspólny wygląd zgodnie z `docs/DESIGN_SYSTEM.md` i `docs/WINDOWS_AND_NAVIGATION.md`.
- Szczegóły instrumentu otwierane w dużym oknie szczegółów (wspólny mechanizm okien).
- Profesjonalny wykres z powiększaniem i przesuwaniem (Lightweight Charts).
- Wszystkie istotne informacje o sygnale w jednym widoku szczegółowym.
- Globalne wyszukiwanie instrumentów i sygnałów z poziomu portalu (adapter odczytujący `output/*.json`).
- Dostęp asystenta AI do aktualnych sygnałów (w zakresie uprawnień).

## 2. MARCIN DOM (notatnik-mamy)

**Obecnie (potwierdzone w kodzie):**
- React 18.3.1 + Vite 5.4.10 + TypeScript, Tailwind CSS 3.4.17.
- Firebase 11.0.1 (Realtime Database + Auth).
- `chart.js`, `react-chartjs-2`, `recharts`, `tesseract.js` (OCR), `lucide-react`, `react-router-dom` (HashRouter).
- 14 stron: Dashboard, Notatnik, Paragony, Dokumenty, Media, Przychody, Budżet, Analiza, Oszczędności, Kalendarz, Podsumowanie, Ustawienia, Login.
- Reguły Firebase: dostęp tylko dla właściciela (jeden e-mail).
- PWA: manifest.json, sw.js, theme-color `#7B1FA2`.
- Kolory jasne: `#FFF5E4`, `#5B2C8E`, akcenty koralowe/pomarańczowe/żółte.

**Kierunki rozwoju w ekosystemie:**
- Zachowanie obecnych modułów i danych bez zmian.
- Wspólny wygląd i nawigacja zgodnie z design systemem (wymaga mapowania kolorów z ciemnego na jasny).
- Uporządkowanie pulpitu (kafelek w portalu).
- Rozwijanie OCR, dokumentów, notatek w ramach jednej aplikacji.
- **Nie dzielić** jednej aplikacji na osobne repozytoria.
- Firebase MARCIN DOM nie jest przenoszony ani modyfikowany.

## 3. MONOPOLY GO – KARTY

**Obecnie (potwierdzone w kodzie):**
- Pojedynczy plik `index.html`, czysty JavaScript + jQuery.
- Firebase SDK (projekt `monopoly-go-c374f`, ten sam co Kalkulator Emerytalny).
- Tesseract.js OCR (Web Worker) do rozpoznawania kart ze screenshotów.
- HTML5 Canvas do przetwarzania obrazów.
- Motyw ciemny: czerwień `#e62429`, złoto `#f0c419`, niebieski `#1a3a6b`, tło `#0a0a0f`.
- Konta wybierane przez pasek kont (jedno konto na raz).
- Brak globalnej wyszukiwarki wszystkich kont jednocześnie.

**Kierunki rozwoju w ekosystemie:**
- Zachowanie obecnej aplikacji i jej danych bez zmian.
- Globalne wyszukiwanie kart ze wszystkich kont (z poziomu portalu i asystenta AI) – przez adapter Firebase, bez zmieniania kodu aplikacji.
- Wyszukiwanie po nazwie, numerze i kolekcji.
- Informacja, na którym koncie znajduje się karta.
- Filtrowanie kart: posiadane, brakujące, dostępne do wymiany.
- Nie przebudowujemy aplikacji na tym etapie.

## 4. KALKULATOR EMERYTALNY

**Obecnie (potwierdzone w kodzie):**
- Pojedynczy plik `index.html`, czysty JavaScript (brak frameworka).
- Chart.js 4.4.0 z CDN, Firebase SDK 10.12.0 z CDN.
- Firebase projekt `monopoly-go-c374f`, ścieżka `kalkulator_emerytalny_warianty`.
- Klucz API Firebase widoczny w kodzie frontendowym.
- Warianty: PPK, IKE, IKZE, OKI, skarbiec, oszczędności, złoto, gotówka.
- Symulacja miesięczna, porównanie wariantów, licznik do emerytury, zwrot PIT z IKZE.
- Zapisywanie wariantów do Firebase (brak Auth w aplikacji).

**Kierunki rozwoju w ekosystemie:**
- Zachowanie obecnego kalkulatora i jego obliczeń bez analizy zmieniania logiki na tym etapie.
- Rozwój w kierunku symulatora emerytalnego.
- Porównywanie scenariuszy (częściowo zaimplementowane).
- Uwzględnianie inflacji (zaimplementowane).
- Symulowanie dodatkowych wpłat.
- Wykres prognozowanego kapitału (do dodania).
- Przejrzyste przedstawianie wyników (karty porównawcze już istnieją).
- Nie zmieniamy obliczeń bez analizy istniejącego kodu.

## 5. Tabela podsumowująca

| Aplikacja | Repozytorium | Baza | Modyfikacje na tym etapie |
|-----------|-------------|------|---------------------------|
| MARCIN PLATFORM (portal) | marcin-platform | — | Pulpit, pierścień 3D, logowanie, design system |
| Market Status | własne repo (v3) | Pliki JSON (`output/`) | Redesign UI (design system tokens), nagłówek, sidebar, kafelki instrumentów |
| notatnik-mamy (MARCIN DOM) | własne repo | Firebase Realtime Database (projekt `marcin-dom`) | Redesign UI (Dashboard, Notatnik, Budżet, Dokumenty, Ustawienia, Logowanie) |
| KALKULATOR-EMERYTALNY | własne repo | Firebase Realtime Database (projekt `monopoly-go-c374f`) | Redesign UI (CSS na zmiennych design systemu) |
| MONOPOLY-GO---KARTY | własne repo | Firebase Realtime Database (projekt `monopoly-go-c374f`) | Redesign UI (CSS na zmiennych design systemu, blitze, karty, albumy) |

## 6. Decyzje architektoniczne (aplikacje)

1. Żadna z obecnych aplikacji nie jest przenoszona ani łączona z innym repozytorium.
2. Każda aplikacja zachowuje własne repozytorium, technologię, bazę danych i cykl wdrożeniowy.
3. Logika biznesowa, strategie, obliczenia i dane aplikacji pozostały niezmienione.
4. Redesign objął wyłącznie warstwę wizualną (CSS, komponenty, układ) zgodnie z centralnym design systemem.
5. MARCIN DOM pozostaje jednym repozytorium (brak podziału na funkcje).
6. Uwierzytelnianie: wszystkie aplikacje używają jednego projektu Firebase `marcin-dom` do Auth; dane pozostają w własnych bazach RTDB.
