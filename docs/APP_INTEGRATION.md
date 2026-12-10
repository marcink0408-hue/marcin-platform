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
