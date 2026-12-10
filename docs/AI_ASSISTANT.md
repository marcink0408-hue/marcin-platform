# AI_ASSISTANT – ARCHITEKTURA CENTRALNEGO ASYSTENTA AI

## 1. Cel

Jeden asystent AI dostępny z portalu głównego i z podłączonych aplikacji. Asystent rozumie, z której aplikacji pochodzą dane, i potrafi odpowiadać na pytania obejmujące kilka aplikacji jednocześnie.

Przykłady pytań obsługiwanych przez asystenta:
- "Wyszukaj kartę X we wszystkich kontach Monopoly GO."
- "Odczytaj aktualne sygnały Market Status."
- "Sprawdź dane finansowe MARCIN DOM."
- "Przeanalizuj scenariusz emerytalny z kalkulatora."

## 2. Model dostępu do danych (kluczowe)

- Asystent AI **nie ma automatycznego dostępu do wszystkich baz** tylko dlatego, że działa w jednym portalu.
- Każde zapytanie asystenta jest filtrowane przez:
  1. Uprawnienia zalogowanego użytkownika (patrz `docs/AUTH_AND_SECURITY.md`);
  2. Zakres dostępu danej aplikacji (adapter danych aplikacji);
  3. Kontekst aplikacji, z której użytkownik zadaje pytanie (jeśli pytanie zadane z poziomu konkretnej aplikacji).
- Asystent wywołuje API aplikacji (przez adaptery danych) tylko w zakresie, w jakim użytkownik ma prawo do tych danych.
- Brak dostępu asystenta do baz aplikacji poza ich publicznym/chronionym API.

## 3. Komponenty architektury asystenta

| Komponent | Odpowiedzialność |
|-----------|------------------|
| Interfejs czatu (portal + aplikacje) | Pole wpisania pytania, historia rozmowy, wyświetlanie odpowiedzi. |
| Centralny serwis AI | Otrzymuje pytanie, identyfikuje intencję, wybiera aplikacje źródłowe, koordynuje odpowiedź. |
| Adaptery danych aplikacji | Tłumaczą zapytanie asystenta na wywołanie API danej aplikacji i przetwarzają odpowiedź na wspólny format. |
| Warstwa uprawnień | Sprawdza, czy użytkownik może odczytać żądane dane z danej aplikacji. |
| Warstwa kontekstu | Pamięta, z której aplikacji pochodzi użytkownik i jakie dane już zostały pokazane w tej sesji. |

## 4. Przepływ zapytania

1. Użytkownik wpisuje pytanie w portalu lub aplikacji (np. "gdzie jest karta X?").
2. Serwis AI identyfikuje intencję i wymagane aplikacje (np. MONOPOLY GO).
3. Warstwa uprawnień weryfikuje dostęp użytkownika do danych Monopoly GO.
4. Adapter danych Monopoly GO wywołuje API aplikacji MONOPOLY GO z tokenem użytkownika.
5. Wynik zwracany do serwisu AI, który formułuje odpowiedź po polsku.
6. Odpowiedź wyświetlana w interfejsie czatu z linkiem do otwarcia odpowiedniej aplikacji/karty.

## 5. Stan na tym etapie

- **Tylko architektura** – nie implementujemy jeszcze kosztownych integracji AI.
- Nie wdrażamy płatnych modeli AI ani usług chmurowych AI bez zgody użytkownika.
- Adaptery danych i warstwa uprawnień przygotowane do późniejszego podłączenia serwisu AI.

## 6. Decyzje architektoniczne (asystent AI)

1. Jeden asystent dla całego ekosystemu, dostępny z portalu i aplikacji.
2. Asystent rozumie kontekst aplikacji źródłowej i może łączyć dane z wielu aplikacji.
3. Dostęp do danych kontrolowany przez uprawnienia użytkownika i aplikacji – brak automatycznego dostępu do wszystkich baz.
4. Na tym etapie brak wdrożenia kosztownych integracji AI; dokumentacja przygotowuje fundament pod przyszłą implementację.
