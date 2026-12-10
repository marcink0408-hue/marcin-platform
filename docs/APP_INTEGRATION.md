# APP_INTEGRATION – SPOSÓB PODŁĄCZANIA ISTNIEJĄCYCH APLIKACJI

## 1. Zasada

Istniejące aplikacje pozostają niezależnymi repozytoriami. Nie przenosimy ich kodu, nie zmieniamy struktury, nie modyfikujemy baz danych i nie ingerujemy w działające funkcje. Portal łączy się z nimi przez ich API lub adaptery danych.

## 2. Sposoby podłączenia aplikacji (do wyboru per aplikacja)

| Sposób | Opis | Kiedy stosować |
|--------|------|----------------|
| Kafelek w portalu | Link w bocznym menu / kafelek na pulpicie otwierający aplikację w nowej karcie lub iframe. | Aplikacja ma własny interfejs i nie wymaga głębokiej integracji z portalem. |
| Globalna wyszukiwarka | Adapter danych aplikacji zwraca wyniki wyszukiwania w wspólnym formacie. | Aplikacja udostępnia API do odczytu danych. |
| Asystent AI | Adapter danych umożliwia asystentowi odpytywanie aplikacji o dane w zakresie uprawnień. | Aplikacja ma API dostępne dla asystenta. |
| Okna szczegółów | Szczegóły elementów aplikacji otwierane w wspólnym oknie portalu. | Aplikacja udostępnia dane szczegółowe przez API. |

## 3. Adapter danych aplikacji

Każda podłączona aplikacja może mieć adapter, który:
- wystawia endpointy wyszukiwania (globalna wyszukiwarka),
- wystawia endpointy pobierania szczegółów elementu (okna szczegółów),
- tłumaczy format danych aplikacji na wspólny format portalu (tytuł, opis, aplikacja, URL, data),
- respektuje uprawnienia użytkownika (token dostępu).

## 4. Kontrakt danych (wspólny format wyników)

Adapter zwraca wyniki w formacie JSON, przykład:

```json
{
  "aplikacja": "MONOPOLY-GO---KARTY",
  "id": "karta-123",
  "tytul": "Karta X",
  "opis": "Karta z kolekcji Y, konto Z",
  "url": "https://aplikacja-monopoly-go/karta/123",
  "dataAktualizacji": "2026-01-01T00:00:00Z",
  "uprawnienia": ["odczyt"]
}
```

## 5. Co nie robimy przy integracji

- Nie tworzymy kopii ani atrap udających działające funkcje istniejących aplikacji.
- Nie przebudowujemy istniejących aplikacji.
- Nie przenosimy danych ani nie zmieniamy baz danych.
- Nie tworzymy integracji produkcyjnych między aplikacjami na tym etapie (tylko przygotowujemy architekturę i adaptery).

## 6. Adaptery danych per aplikacja (szczegóły z audytu)

| Aplikacja | Źródło danych | Mechanizm adaptera | Uwagi |
|-----------|--------------|-------------------|-------|
| Market Status | Pliki JSON w `output/` (`status.json`, `ohlc.json`, `candle_patterns.json`) | Adapter odczytuje pliki JSON, wystawia je przez HTTP (proxy serwerowe) | Brak API REST; serwer proxy wymagany |
| notatnik-mamy | Firebase Realtime Database (`notatnik_mamy`) | Adapter Firebase z tokenem portalu, odczyt przez Firebase SDK | Reguły Firebase ograniczają do jednego e-maila właściciela; wymaga zmiany reguł dla多人 użytkowników |
| KALKULATOR-EMERYTALNY | Firebase Realtime Database (`kalkulator_emerytalny_warianty`) | Proxy serwerowe (ukrycie klucza API widocznego w kodzie frontendowym) + adapter | Brak Auth w aplikacji; klucz API w kodzie |
| MONOPOLY-GO---KARTY | Firebase Realtime Database (konta, albumy, karty) | Adapter Firebase + indeksator kart dla globalnej wyszukiwarki | Ten sam projekt Firebase co Kalkulator Emerytalny |

## 7. Kolejność podłączania aplikacji

Patrz `docs/ROADMAP.md`. Portal przygotowany do późniejszego podłączenia istniejących aplikacji bez przebudowy ich kodu.

## 8. Decyzje architektoniczne (integracja)

1. Każda aplikacja zachowuje własne repozytorium i własną technologię.
2. Portal komunikuje się z aplikacjami przez API/adaptery, nie przez bezpośredni dostęp do kodu lub baz.
3. Nie przepisujemy aplikacji na jedną technologię.
4. Adaptery respektują uprawnienia użytkownika i aplikacji.
5. Klucze API i sekrety nigdy nie są w kodzie frontendowym portalu.

## 9. Integracja wizualna aplikacji (design system)

Każda aplikacja dodana do ekosystemu MARCIN PLATFORM musi stosować wspólny system wizualny zdefiniowany w repozytorium `marcin-platform` (katalog `design-system/`). Dzięki temu użytkownik odczuwa spójność między aplikacjami, niezależnie od ich technologii frontendowej.

### 9.1 Co należy zaimportować

Aplikacja powinna zaimportować pliki CSS design systemu (dostępne w repozytorium portalu, udostępniane np. przez CDN, pakiet lub bezpośrednie linkowanie):

| Plik | Przeznaczenie |
|------|-------------|
| `design-system/css/variables.css` | Zmienne stylistyczne (kolory, typografia, odstępy, z-index, przejścia) |
| `design-system/css/layout.css` | Układ: topbar, sidebar, main, okna, responsywność |
| `design-system/css/components.css` | Komponenty: przyciski, karty, tabele, formularze, powiadomienia, wyszukiwarka, menu kontekstowe, ikony |
| `design-system/css/ring3d.css` | Styl pierścienia 3D (tylko jeśli aplikacja implementuje własny pulpit z pierścieniem) |

Wszystkie zmienne używają prefiksu `--ms-` (Marcin System) i mogą być nadpisane przez aplikację dla własnego motywu (np. jasny/ciemny).

### 9.2 Paleta kolorów

- **Market Status** zachowuje własną paletę: `#0e0d0d`, `#e32619`, `#45e18c`, `#ff5147`, `#ffd474`, `#388eff`.
- Pozostałe aplikacje używają kolorów semantycznych z `variables.css`: `--ms-success`, `--ms-warning`, `--ms-error`, `--ms-info`, `--ms-color-primary`, `--ms-color-accent`.
- Nie wprowadzać przypadkowych, niezwiązanych ze sobą schematów kolorystycznych.

### 9.3 Rejestr aplikacji i pierścień 3D

Portal posiada centralny rejestr aplikacji (`portal/src/js/app-registry.js`) oraz interaktywny pierścień 3D (`portal/src/js/ring3d.js`, `design-system/css/ring3d.css`).

Aby dodać nową aplikację do pierścienia:

1. Zarejestruj aplikację w `MARCIN_REGISTRY.register(id, opts)` z polami: `id`, `title`, `desc`, `url`, `icon`, `color`, `group`, `visible`.
2. Liczba segmentów pierścienia jest dynamiczna – każda nowa rejestracja automatycznie rozszerza mechanizm bez przebudowy kodu.
3. `url` musi wskazywać na rzeczywisty plik/index.html aplikacji w jej własnym repozytorium (nie tworzyć atrap ani fikcyjnych adresów).
4. Market Status zachowuje kolor `#e32619` (paleta Marketa). Pozostałe aplikacje używają kolorów systemu.

### 9.4 Dostępność i fallback

Pierścień 3D posiada fallback do siatki kafelków (`<div class="ring-fallback">`) gdy renderowanie 3D jest niedostępne lub użytkownik ma włączone `prefers-reduced-motion`. Siatka kafelków zawsze zapewnia czytelny dostęp do aplikacji bez konieczności korzystania z animacji.

### 9.5 Co nie robimy przy integracji wizualnej

- Nie tworzymy kopii Cron ani żadnej innej istniejącej platformy.
- Nie tworzymy atrap udających działające funkcje.
- Nie modyfikujemy kodu istniejących aplikacji – ich repozytoria restent nienaruszone.
- Nie tworzymy konkurencyjnych systemów designu.
