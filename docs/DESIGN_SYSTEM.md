# DESIGN SYSTEM – WSPÓLNY WYGLĄD I KOMPONENTY

## 1. Źródła wzorców

- **Układ i funkcjonalność** – szablon Matrix Admin (https://templateswebsite.dawidolko.pl/matrix-free-bootstrap-admin-template/): układ górnego paska, boczne menu zwijane, karty, tabele, wyszukiwarka, elementy panelu administracyjnego, organizacja treści.
- **Kolorystyka i charakter wizualny** – aplikacja **Market Status**.

## 2. Kolory – UWAGA DOTYCZĄCA MARKET STATUS

Kolory czerpane z aplikacji Market Status (potwierdzone w kodzie `frontend-react/src/index.css` i `frontend-react/tailwind.config.js`).

**Kolory rzeczywiste (z kodu Market Status):**

| Zmienna | Wartość | Opis |
|---------|---------|------|
| `--ms-color-primary` | `#e32619` | Kolor marki, czerwień |
| `--ms-color-primary-hover` | `#ff3324` | Hover koloru marki |
| `--ms-color-accent` | `#388eff` | Akcent, niebieski (odświeżanie) |
| `--ms-bg-body` | `#0e0d0d` | Tło główne |
| `--ms-bg-card` | `#181414` | Powierzchnie, karty, panele |
| `--ms-text-primary` | `#ffffff` | Tekst główny |
| `--ms-text-muted` | `#b8b2b2` | Tekst wyciszony |
| `--ms-success` | `#45e18c` | Sukces, kierunek LONG (zielony) |
| `--ms-warning` | `#ffd474` | Ostrzeżenie, status OBSERWUJ (bursztyn) |
| `--ms-error` | `#ff5147` | Błąd, kierunek SHORT (czerwony) |
| `--ms-info` | `#388eff` | Informacja (niebieski) |

**Uwaga:** Market Status używa motywu ciemnego (dark mode). Dla aplikacji o jasnym motywie (np. notatnik-mamy: `#FFF5E4`, `#5B2C8E`) należy przygotować wariant jasny zmiennych CSS.

## 3. Zmienne stylistyczne (CSS)

Plik: `design-system/css/variables.css`

Zmienne obejmują: kolory marki (primarny, sekundarny, akcent), kolory tła (aplikacja, karty, inputy, panele boczne), kolory tekstu (główny, wtórny, wyciszony, odwrócony), kolory statusów (sukces, ostrzeżenie, błąd, informacja), typografia (rodzina czcionek, rozmiary, wagi, interlinia), odstępy (spacing), promienie zaokrągleń (border-radius), cienie (box-shadow), przejścia (transition), z-index dla warstw (okna, menu, modale, powiadomienia).

Przykładowa struktura zmiennych (wartości do uzupełnienia z Market Status):

```css
:root {
  /* Kolory marki – TODO: pobrane z Market Status */
  --ms-color-primary: #000000;
  --ms-color-primary-hover: #000000;
  --ms-color-accent: #000000;
  /* Tło */
  --ms-bg-body: #ffffff;
  --ms-bg-card: #ffffff;
  --ms-bg-sidebar: #ffffff;
  --ms-bg-topbar: #ffffff;
  --ms-bg-input: #ffffff;
  /* Tekst */
  --ms-text-primary: #000000;
  --ms-text-secondary: #000000;
  --ms-text-muted: #000000;
  --ms-text-inverse: #ffffff;
  /* Statusy */
  --ms-success: #000000;
  --ms-warning: #000000;
  --ms-error: #000000;
  --ms-info: #000000;
  /* Typografia */
  --ms-font-family: system-ui, -apple-system, sans-serif;
  --ms-font-size-base: 1rem;
  --ms-font-size-sm: 0.875rem;
  --ms-font-size-lg: 1.125rem;
  --ms-font-weight-normal: 400;
  --ms-font-weight-medium: 500;
  --ms-font-weight-bold: 700;
  --ms-line-height-base: 1.5;
  /* Layout */
  --ms-spacing-xs: 0.25rem;
  --ms-spacing-sm: 0.5rem;
  --ms-spacing-md: 1rem;
  --ms-spacing-lg: 1.5rem;
  --ms-spacing-xl: 2rem;
  --ms-border-radius: 0.375rem;
  --ms-shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --ms-shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  /* Z-index */
  --ms-z-dropdown: 1000;
  --ms-z-sticky: 1020;
  --ms-z-fixed: 1030;
  --ms-z-modal-backdrop: 1040;
  --ms-z-modal: 1050;
  --ms-z-popover: 1060;
  --ms-z-tooltip: 1070;
  --ms-z-window: 1100;
}
```

## 4. Typografia

- Jedna rodzina czcionek dla całego ekosystemu (system UI, fallback sans-serif).
- Skala rozmiarów: xs, sm, base, lg, xl, xxl.
- Wagi: normal (400), medium (500), bold (700).
- Hierarchia: nagłówek strony (h1), sekcja (h2), podsekcja (h3), etykieta, tekst pomocniczy, tekst wyciszony.
- Identyczna hiérarchia informacji w portalu i każdej aplikacji.

## 5. Komponenty interfejsu (obowiązkowe)

Każdy komponent ma jeden wspólny styl używany przez portal i wszystkie aplikacje.

| Komponent | Opis | Plik CSS |
|-----------|------|----------|
| Przycisk | Primary, secondary, outline, ghost, danger; stany: default, hover, active, disabled, loading | `components.css` |
| Pole formularza | Input, select, textarea; etykieta, placeholder, stan błędu, sukces, pomoceń tekst | `components.css` |
| Karta | Kontener z cieniem, obramowaniem, nagłówkiem i treścią; warianty: domyślna, podświetlana | `components.css` |
| Tabela | Nagłówek, wiersze, pasek przewijania, sortowanie, stan pusty, wiersz wybrany | `components.css` |
| Menu boczne | Zwijane/rozwijane, aktywny element, podmenu, ikony, etykiety | `layout.css` |
| Nagłówek górny | Logo, wyszukiwarka, powiadomienia, profil, selektor aplikacji | `layout.css` |
| Okno modalne | Nakładka, tło, przyciski zatwierdzenia/anulacji, ESC zamyka | `components.css` |
| Powiadomienie | Toast: sukces, ostrzeżenie, błąd, informacja; auto-znikanie, zamykanie ręczne | `components.css` |
| Wyszukiwarka | Pole z lupą, podpowiedzi, czyszczenie, Enter, identyczne zachowanie wszędzie | `components.css` |
| Wykres | Kontener na wykres (np. Chart.js), responsywny, powiększanie, przesuwanie | `components.css` |
| Nawigacja | Linki między aplikacjami, breadcrumb, aktywny stan | `layout.css` |
| Elementy responsywne | Desktop, tablet, telefon; boczne menu zwijane na małych ekranach | `layout.css` |


## 6. Układ portalu (layout)

- **Górny pasek (topbar)** – stały na górze, zawiera logo MARCIN PLATFORM, globalną wyszukiwarkę, ikonę powiadomień, avatar/profil użytkownika, selektor aplikacji. Identyczny we wszystkich widokach.
- **Boczne menu (sidebar)** – po lewej, zwijane/rozwijane, zawiera nawigację po portalu i linki do aplikacji. Na małych ekranach ukrywane pod hamburgerem / nakładką.
- **Główna treść (main)** – obszar między topbarem a sidebarem, zawiera pulpit lub widok aplikacji.
- **Obszar okien szczegółów** – miejsce, w którym pojawiają się otwarte okna szczegółów zachowując kontekst ekranu pod spodem.

## 7. Responsywność

- Breakpointy: sm (≥640px), md (≥768px), lg (≥1024px), xl (≥1280px).
- Na ekranach poniżej lg: boczne menu zwijane do ikon lub nakładki, tabele z poziomym przewijaniem, karty układane w jedną kolumnę.
- Wszystkie komponenty muszą działać na dotyku (minimalny rozmiar dotykowy 44×44 px dla przycisków i linków).

## 8. Okna szczegółów (wspólny mechanizm)

Szczegóły elementów (np. instrument w Market Status) otwierane są w wspólnym oknie, nie na osobnym przeładowanym ekranie. Okno obsługuje:
- otwarcie po kliknięciu elementu;
- zamknięcie (przycisk X, ESC, kliknięcie poza oknem);
- powiększenie i przywrócenie poprzedniego rozmiaru;
- przemieszczanie po ekranie (gdy ma to sens dla widoku);
- przewijanie zawartości;
- zachowanie kontekstu ekranu znajdującego się pod oknem;
- obsługę klawiatury (Tab, strzałki, ESC);
- dopasowanie do małych ekranów (na telefonie okno może przybrać postać panelu dolnego lub pełnoekranowego widoku).

Szczegóły w `docs/WINDOWS_AND_NAVIGATION.md`.

## 9. Wdrożenie design systemu

- Pliki CSS dostępne pod ścieżką `design-system/css/`.
- Portal importuje `variables.css`, `layout.css`, `components.css`.
- Aplikacje niezależne mogą importować ten sam zestaw CSS (np. przez link lub CDN), niezależnie od swojej technologii.
- Nie przepisujemy istniejących aplikacji na jedną technologię tylko po to, by pasowały do portalu.
