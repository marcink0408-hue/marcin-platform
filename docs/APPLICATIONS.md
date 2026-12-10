# APPLICATIONS – OPIS OBECNYCH APLIKACJI I KIERUNKI ROZWOJU

Cztery istniejące aplikacje pozostają niezależnymi repozytoriami. Nie przenosimy ich kodu, nie modyfikujemy baz danych, nie zmieniamy mechanizmów logowania. Poniżej zapisano wymagania docelowe dotyczące ich podłączenia do ekosystemu MARCIN PLATFORM.

## 1. Market Status

**Obecnie:** przejrzysty ekran z listą instrumentów i sygnałów; szczegóły instrumentu otwierane w dużym oknie z wykresem; silnik i logika transakcyjna.

**Kierunki rozwoju w ekosystemie:**
- Zachowanie obecnego silnika i logiki transakcyjnej bez zmian.
- Wspólny wygląd i na zgodnie z `docs/DESIGN_SYSTEM.md` i `docs/WINDOWS_AND_NAVIGATION.md`.
- Szczegóły instrumentu otwierane w dużym oknie szczegółów (wspólny mechanizm okien).
- Profesjonalny wykres z powiększaniem i przesuwaniem.
- Wszystkie istotne informacje o sygnale w jednym widoku szczegółowym.
- Globalne wyszukiwanie instrumentów i sygnałów z poziomu portalu.
- Dostęp asystenta AI do aktualnych sygnałów (w zakresie uprawnień).

## 2. MARCIN DOM (notatnik-mamy)

**Obecnie:** aplikacja MARCIN DOM z modułami OCR, dokumentów, notatek i dyktowania.

**Kierunki rozwoju w ekosystemie:**
- Zachowanie obecnych modułów i danych bez zmian.
- Wspólny wygląd i nawigacja zgodnie z design systemem.
- Uporządkowanie pulpitu (kafelek w portalu).
- Możliwość dalszego rozwijania OCR, dokumentów, notatek i dyktowania w ramach jednej aplikacji.
- **Nie dzielić** jednej aplikacji na osobne repozytoria dla każdej funkcji (OCR, dokumenty, notatki, dyktowanie pozostają w jednym repozytorium).
- Firebase MARCIN DOM nie jest przenoszony ani modyfikowany.

## 3. MONOPOLY GO – KARTY

**Obecnie:** aplikacja do zarządzania kolekcją kart Monopoly GO.

**Kierunki rozwoju w ekosystemie:**
- Zachowanie obecnej aplikacji i jej danych bez zmian.
- Globalne wyszukiwanie kart ze wszystkich kont (z poziomu portalu i asystenta AI).
- Wyszukiwanie po nazwie, numerze i kolekcji.
- Informacja, na którym koncie znajduje się karta.
- Filtrowanie kart: posiadane, brakujące, dostępne do wymiany.
- W przyszłości dodamy wyszukiwarkę, zachowując istniejące dane i funkcje.
- Nie przebudowujemy aplikacji na tym etapie.

## 4. KALKULATOR EMERYTALNY

**Obecnie:** kalkulator emerytalny z obliczeniami i wynikami.

**Kierunki rozwoju w ekosystemie:**
- Zachowanie obecnego kalkulatora i jego obliczeń bez analizy zmieniania logiki na tym etapie.
- Rozwój w kierunku symulatora emerytalnego.
- Porównywanie scenariuszy.
- Uwzględnianie inflacji.
- Symulowanie dodatkowych wpłat.
- Wykres prognozowanego kapitału.
- Przejrzyste przedstawianie wyników.
- Nie zmieniamy obliczeń bez analizy istniejącego kodu.

## 5. Tabela podsumowująca

| Aplikacja | Repozytorium | Baza | Modyfikacje na tym etapie |
|-----------|-------------|------|---------------------------|
| Market Status | własne repo | własna | Brak kodu; tylko przygotowanie do podłączenia |
| notatnik-mamy (MARCIN DOM) | własne repo | Firebase (nie ruszamy) | Brak kodu; tylko przygotowanie do podłączenia |
| KALKULATOR-EMERYTALNY | własne repo | własna | Brak kodu; tylko przygotowanie do podłączenia |
| MONOPOLY-GO---KARTY | własne repo | własna | Brak kodu; tylko przygotowanie do podłączenia |

## 6. Decyzje architektoniczne (aplikacje)

1. Żadna z obecnych aplikacji nie jest przebudowywana ani przenoszona.
2. Każda aplikacja zachowuje własne repozytorium, technologię i bazę danych.
3. Podłączenie do portalu odbywa się przez API/adaptery, bez ingerencji w kod źródłowy.
4. MARCIN DOM pozostaje jednym repozytorium (brak podziału na funkcje).
