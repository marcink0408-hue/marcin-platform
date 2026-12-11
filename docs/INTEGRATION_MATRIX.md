# INTEGRATION_MATRIX – MACIERZ INTEGRACJI APLIKACJI

Czytelna tabela pokazująca dla każdej aplikacji kluczowe parametry integracyjne.  
Źródło: audyt kodu w `docs/REPOSITORY_AUDIT.md`.

---

## Tabela integracyjna

| Aplikacja | Technologia | Sposób wdrażania | Mechanizm logowania | Baza danych | Możliwości udostępniania danych | Gotowość do integracji | Wymagane prace adaptacyjne |
|-----------|-------------|------------------|---------------------|-------------|---------------------------------|------------------------|---------------------------|
| **Market Status** | Python 3.12, React 18 + Vite + Tailwind, lightweight-charts, yfinance, pandas, numpy, matplotlib | GitHub Actions (codzienna generacja JSON), Vite dev server, brak serwera produkcyjnego | Brak własnego logowania (dziedziczy z portalu) | Pliki JSON w `output/` (`state.json`, `chart/*.json`) + `history/signals.json` | Adapter postMessage (iframe), wystawiający dane przez `MARKET_STATUS_INTEGRATION_REQUEST/RESPONSE` | Wysoka – adapter zaimplementowany i aktywny | Adapter postMessage z weryfikacją origin/source, rejestracja w portalu (AI, wyszukiwarka, powiadomienia) |
| **notatnik-mamy (MARCIN DOM)** | React 18.3.1 + Vite + Tailwind + TypeScript, Firebase 11 (Auth + RTDB), tesseract.js OCR, chart.js/recharts | Firebase Hosting (`dist`), GitHub Pages | Firebase Authentication (email/hasło), reguły ograniczają do jednego e-maila właściciela | Firebase Realtime Database (ścieżka `notatnik_mamy`) | Adapter postMessage (iframe), odczyt przez Firebase SDK z poziomu aplikacji | Wysoka – adapter zaimplementowany i aktywny | Adapter postMessage z weryfikacją origin/source, rejestracja w portalu (AI, wyszukiwarka, powiadomienia) |
| **KALKULATOR-EMERYTALNY** | HTML + czysty JavaScript (brak frameworka), Chart.js 4.4.0 CDN, Firebase SDK 10.12.0 CDN | Pojedynczy plik HTML, brak procesu budowania | Brak własnego logowania (dziedziczy z portalu) | Firebase Realtime Database (`kalkulator_emerytalny_warianty`, projekt `monopoly-go-c374f`) | Adapter postMessage (iframe), wystawiający dane przez `KALKULATOR_EMERYTALNY_INTEGRATION_REQUEST/RESPONSE` | Wysoka – adapter zaimplementowany i aktywny | Adapter postMessage z weryfikacją origin/source, rejestracja w portalu (AI, wyszukiwarka, powiadomienia) |
| **MONOPOLY-GO---KARTY** | HTML + czysty JavaScript + jQuery, Firebase SDK, Tesseract.js OCR, HTML5 Canvas | Pojedynczy plik HTML, brak procesu budowania | Brak własnego logowania (dziedziczy z portalu) | Firebase Realtime Database (projekt `monopoly-go-c374f`) | Adapter postMessage (iframe), wystawiający dane przez `MONOPOLY_GO_KARTY_INTEGRATION_REQUEST/RESPONSE` | Wysoka – adapter zaimplementowany i aktywny | Adapter postMessage z weryfikacją origin/source, rejestracja w portalu (AI, wyszukiwarka, powiadomienia) |

---

## Legendy i uwagi

### Mechanizm logowania
- **Brak własnego logowania** – aplikacja nie ma swojego systemu uwierzytelniania; uprawnienia dziedziczone z portalu MARCIN PLATFORM (centralne uwierzytelnianie, JWT).
- **Firebase Authentication** – notatnik-mamy ma własny Auth (email/hasło); wymaga adaptera lub współdzielenia sesji z portalem.

### Gotowość do integracji
- **Wysoka** – aplikacja gotowa do podłączenia bez większych prac.
- **Średnia** – wymaga prac adaptacyjnych (proxy, zmiana reguł, adapter).
- **Niska** – wymaga znaczących prac (ukrycie sekretów, dodanie uwierzytelniania).

### Wymagane prace adaptacyjne (podsumowanie)
1. **Adapter postMessage dla Market Status** – zaimplementowany i aktywny (komunikacja przez ukryty iframe, weryfikacja origin/source).
2. **Zmiana reguł Firebase dla notatnik-mamy** – usunięcie ograniczenia jednego e-maila właściciela.
3. **Proxy dla klucza API Firebase** – Kalkulator Emerytalny i Monopoly GO mają klucz widoczny w kodzie frontendowym.
4. **Adaptery danych** – każda aplikacja potrzebuje adaptera tłumaczącego dane na wspólny format portalu.

### Wspólne elementy integracyjne
- Wspólny format wyników wyszukiwania (JSON: aplikacja, id, tytul, opis, url, dataAktualizacji, uprawnienia).
- Centralny system logowania (portal, JWT, uprawnienia per użytkownik i per aplikacja).
- Asystent AI uzyskuje dostęp do danych tylko przez adaptery i tylko w zakresie uprawnień.
- Żadna aplikacja nie jest modyfikowana; integracja wyłącznie przez adaptery z zewnątrz.