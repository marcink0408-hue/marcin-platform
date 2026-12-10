# WIZJA I CELE EKOSYSTEMU MARCIN PLATFORM

## 1. Wizja

Budujemy jeden ekosystem aplikacji pod wspólną marką **MARCIN PLATFORM**. Użytkownik ma odczuwać, że korzysta z jednego programu, nawet gdy przechodzi pomiędzy różnymi aplikacjami (np. z listy instrumentów Market Status do notatek MARCIN DOM, a stamtąd do kalkulatora emerytalnego). Wszystkie aplikacje dzielą wspólny portal, wspólny system logowania, wspólny wygląd i wspólne komponenty.

Każda aplikacja pozostaje niezależna technicznie (własne repozytorium, własna baza danych, własne wdrażanie), ale spójna wizualnie i obsługowo.

## 2. Cele biznesowe i produktowe

| Cel | Opis | Jak mierzyć |
|-----|------|-------------|
| Jednolity wygląd i obsługa | Identyczny pasek górny, boczne menu, przyciski, ikony, karty, tabele, typografia, powiadomienia, okna modalne w każdej aplikacji. | Audyt wizualny portalu + każdej podłączonej aplikacji. |
| Jedno logowanie | Użytkownik loguje się raz i ma dostęp do wszystkich uprawnionych aplikacji bez ponownego logowania (docelowo SSO). | Liczba ekranów logowania = 1. |
| Pojedynczy portal wejścia | Portal główny z pulpitem, kafelkami aplikacji, globalną wyszukiwarką, asystentem AI i ustawieniami użytkownika. | Jedna strona startowa dla wszystkich aplikacji. |
| Niezależne aplikacje | Każda aplikacja ma własne repozytorium i bazę; zmiana w jednej nie wymaga przebudowy pozostałych. | Wdrożenie aplikacji X bez dotykania kodu aplikacji Y. |
| Rozwijalność | Możliwość dodawania nowych aplikacji w przyszłości bez zmieniania fundamentu portalu. | Nowa aplikacja podłączona w mniej niż X dni roboczych. |
| Kontrola dostępu | Asystent AI i portal uzyskują dostęp do danych aplikacji tylko za zgodą i w zakresie uprawnień użytkownika. | Brak nieautoryzowanego dostępu do baz aplikacji. |
| Niski koszt 유지 | Preferencja darmowych i otwartych rozwiązań. Brak płatnych usług bez zgody. | Koszt infrastruktury = 0 zł / miesiąc (docelowo). |

## 3. Zasady kierunkowe

1. **Jeden ekosystem, nie kolejna aplikacja** – nie tworzymy izolowanych aplikacji bez powiązania z portalem.
2. **Nie przebudowuj tego, co działa** – istniejące aplikacje (`market-status`, `notatnik-mamy`, `KALKULATOR-EMERYTALNY`, `MONOPOLY-GO---KARTY`) pozostają nienaruszone. Ich kod, struktura, bazy danych i mechanizmy logowania nie są zmieniane.
3. **Wspólny wygląd jest obowiązkowy** – każda aplikacja podłączana do portalu musi używać design systemu z `docs/DESIGN_SYSTEM.md`.
4. **Wspólne okna szczegółów** – szczegóły elementów otwierane są w jednolitym mechanizmie okien, nie jako przeładowane ekrany (`docs/WINDOWS_AND_NAVIGATION.md`).
5. **Brak atrap** – nie deklarujemy jako działającego tego, co jest tylko opisane w dokumentacji.
6. **Brak nieuzasadnionych kosztów** – brak płatnych usług bez zgody użytkownika; brak niepotrzebnych mikrousług.

## 4. Docelowy obraz ekosystemu

Użytkownik wchodzi na portal główny. Widzi pulpit z kafelkami swoich aplikacji. Loguje się raz. Może:
- otworzyć dowolną aplikację z poziomu kafelka lub bocznego menu;
- przeszukać wszystkie podłączone aplikacje jednocześnie (globalna wyszukiwarka);
- zapytać centralnego asystenta AI o dane z różnych aplikacji;
- przechodzić między aplikacjami bez utraty kontekstu i stylu;
- korzystać z jednolitych okien szczegółowych w każdej aplikacji.

Każda aplikacja może być rozwijana i wdrażana niezależnie.

## 5. Co nie jest celem na tym etapie

- Nie przenosimy danych z istniejących aplikacji.
- Nie zmieniamy baz danych ani mechanizmów logowania istniejących aplikacji.
- Nie tworzymy integracji produkcyjnych między aplikacjami.
- Nie wdrażamy płatnych usług AI ani mikrousług.
- Nie tworzymy atrap udających działające funkcje.

## 6. Metryki sukcesu (docelowe)

- Portal główny działa jako samodzielny punkt wejścia.
- Każda z 4 obecnych aplikacji może zostać podłączona do portalu bez przebudowy kodu źródłowego.
- Wszystkie podłączone aplikacje używają tych samych zmiennych stylistycznych i komponentów.
- Użytkownik loguje się raz (jedno okno logowania).
- Brak wydatków na płatne usługi bez wyraźnej zgody.
