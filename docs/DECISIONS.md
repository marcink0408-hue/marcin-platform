# DECISIONS – PRZYJĘTE DECYZJE ARCHITEKTURALNE I ZASADY

Niniejszy dokument rejestruje decyzje, których kolejny model AI pracujący w Cline **nie wolno samowolnie zmieniać**. Każda zmiana wymaga zgody użytkownika i odnotowania w tym pliku.

## 1. Architektura i niezależność

1. **Jeden ekosystem, nie kolejna izolowana aplikacja.** Wszystkie aplikacje podłączane do portalu MARCIN PLATFORM; nie tworzymy niezależnych aplikacji bez powiązania z architekturą.
2. **Niezależne repozytoria.** Każda aplikacja (`market-status`, `notatnik-mamy`, `KALKULATOR-EMERYTALNY`, `MONOPOLY-GO---KARTY`) zachowuje własne repozytorium Git. To repozytorium (`marcin-platform`) zawiera wyłącznie portal, design system i dokumentację.
3. **Brak przenoszenia kodu ani danych.** Nie przenosimy kodu, struktur, baz danych ani mechanizmów logowania istniejących aplikacji. Nie modyfikujemy ich działania.
4. **Brak jednej wspólnej bazy danych.** Nie zakładamy, że wszystkie aplikacje korzystają z tej samej bazy. Każda aplikacja ma własną bazę.
5. **Komunikacja przez API/adaptery.** Portal komunikuje się z aplikacjami przez ich API lub adaptery danych, nie przez bezpośredni dostęp do ich kodu lub baz.
6. **Brak mikrousług bez uzasadnienia.** Nie tworzymy niepotrzebnych mikrousług.
7. **Brak płatnych usług bez zgody.** Nie wprowadzamy płatnych usług (hosting, AI, uwierzytelnianie) bez wyraźnej zgody użytkownika.

## 2. Wygląd i obsługa (obowiązkowy standard)

8. **Jeden design system.** Wszystkie aplikacje i portal używają tych samych zmiennych stylistycznych i komponentów (`docs/DESIGN_SYSTEM.md`, `design-system/css/`).
9. **Identyczny układ górnego paska** we wszystkich widokach.
10. **Identyczne boczne menu z możliwością zwijania.**
11. **Identyczny sposób przechodzenia między aplikacjami** (kafelek, boczne menu, selektor w topbarze).
12. **Identyczne przyciski, ikony, karty, tabele, typografia, komunikaty, powiadomienia, wyszukiwarka, okna modalne, responsywność.**
13. **Wspólny mechanizm okien szczegółów** (`docs/WINDOWS_AND_NAVIGATION.md`): otwarcie po kliknięciu, zamknięcie (X/ESC), powiększanie/przywracanie, przesuwanie, przewijanie, zachowanie kontekstu pod oknem, obsługa klawiatury, dopasowanie do małych ekranów.
14. **Nie wymuszamy okien modalnych tam, gdzie lepszy jest pełnoekranowy widok szczegółowy**, ale wszystkie widoki zachowują wspólny standard wizualny i obsługę.
15. **Nie ma przeładowanych ekranów** z wszystkimi szczegółami naraz.

## 3. Źródła wzorców i kolory

16. **Układ i funkcjonalność** wzorowane na szablonie Matrix Admin (https://templateswebsite.dawidolko.pl/matrix-free-bootstrap-admin-template/).
17. **Kolorystyka i charakter wizualny** czerpane z aplikacji Market Status (potwierdzone w kodzie `frontend-react/src/index.css` i `frontend-react/tailwind.config.js`).
18. **Kolory Market Status zostały pobrane z kodu i zapisane w `docs/DESIGN_SYSTEM.md` (sekcja 2).** Ciemny motyw: tło `#0e0d0d`, czerwieć marki `#e32619`, zielony `#45e18c`, czerwony `#ff5147`, bursztyn `#ffd474`, niebieski `#388eff`, tekst `#ffffff`.
19. Dla aplikacji o jasnym motywie (np. notatnik-mamy) należy przygotować wariant jasny zmiennych CSS.

## 4. Portal główny

19. Portal zawiera: pulpit główny, kafelki aplikacji, wspólną nawigację, globalną wyszukiwarkę, dostęp do centralnego asystenta AI, ustawienia użytkownika, miejsce na przyszłe aplikacje.
20. Portal przygotowany do późniejszego podłączenia istniejących aplikacji. **Nie budujemy teraz kopii ani atrap** udających działające funkcje istniejących aplikacji.

## 5. Uwierzytelnianie i bezpieczeństwo

21. **Jedno logowanie** dla całego ekosystemu (centralne uwierzytelnianie, docelowo SSO).
22. **Token dostępu** przekazywany do aplikacji i asystenta AI w zakresie uprawnień użytkownika.
23. **Uprawnienia per użytkownik i per aplikacja.** Asystent AI nie ma automatycznego dostępu do wszystkich baz.
24. **Sekrety poza kodem frontendowym.** Klucze API, hasła i tokeny serwerowe nigdy nie są umieszczane w kodzie frontendowym.
25. **Nie osłabiamy istniejących zabezpieczeń.** Nie zmieniamy istniejących mechanizmów logowania ani baz danych aplikacji.

## 6. Centralny asystent AI

26. Jeden asystent dostępny z portalu i aplikacji; rozumie kontekst aplikacji źródłowej.
27. **Na tym etapie tylko architektura** – nie implementujemy kosztownych integracji AI.
28. Dostęp do danych kontrolowany przez uprawnienia; brak blanketowego dostępu do wszystkich baz.

## 7. Działania zabronione na tym etapie

29. Nie przebudowuj Market Status.
30. Nie przebudowuj MARCIN DOM (notatnik-mamy).
31. Nie przebudowuj Monopoly GO.
32. Nie przebudowuj Kalkulatora Emerytalnego.
33. Nie przenoś danych.
34. Nie zmieniaj baz danych.
35. Nie zmieniaj istniejących mechanizmów logowania.
36. Nie twórz integracji produkcyjnych między aplikacjami.
37. Nie usuwaj istniejących funkcji.
38. Nie twórz niepotrzebnych mikrousług.
39. Nie dodawaj płatnych usług.
40. Nie wykonuj testów ani buildów na tym etapie.
41. Nie modyfikuj żadnego istniejącego repozytorium.
42. Nie twórz pustych atrap funkcjonalności; nie deklaruj jako działającego tego, co jest tylko opisane w dokumentacji.

## 8. Jak pracować z tym repozytorium (kolejny model AI / Cline)

43. Przed każdą zmianą przeczytać `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`.
44. Każda nowa aplikacja musi używać wspólnego design systemu i wspólnego systemu okien.
45. Każda decyzja architektoniczna musi być odnotowana w tym pliku przed wdrożeniem.
46. Nie wprowadzać zmian w istniejących repozytoriach aplikacji.
