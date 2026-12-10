# ARCHITEKTURA TECHNICZNA

## 1. Przegląd componentów

Ekosystem składa się z czterech warstw:

```
+---------------------------------------------------------------+
|                   WARSTWA PREZENTACJI (UI)                    |
|  Portal główny (HTML/JS/CSS)  |  Aplikacje niezależne (dowolna technologia) |
+---------------------------------------------------------------+
|                    WARSTWA DESIGN SYSTEMU                     |
|         Wspólne CSS (zmienne, komponenty, układ, responsyw)   |
+---------------------------------------------------------------+
|                    WARSTWA DOSTĘPU (API / ADAPTERY)           |
|  Centralny serwis auth  |  API aplikacji  |  Adaptery danych  |
+---------------------------------------------------------------+
|                    WARSTWA DANYCH (per aplikacja)             |
|  Baza portalu (użytkownicy, uprawnienia) | Baza aplikacji A | Baza aplikacji B ... |
+---------------------------------------------------------------+
```

### Warstwa prezentacji
- **Portal główny** – jednowarstwowa aplikacja frontendu (HTML/CSS/JS bez frameworka, lub lekki framework), hostowana niezależnie. Punkt wejścia, nawigacja, wyszukiwarka, asystent AI, ustawienia, kafelki aplikacji.
- **Aplikacje niezależne** – każda z obecnych aplikacji zachowuje własną technologię i sposób budowy. Portal ładuje je w iframe, w nowej karcie lub poprzez łącze zależnie od decyzji per aplikacja (patrz `docs/APP_INTEGRATION.md`).

### Warstwa design systemu
- Pojedynczy zestaw plików CSS (zmienne stylistyczne, komponenty, układ, responsywność), udostępniany portalowi i aplikacjom. Szczegóły w `docs/DESIGN_SYSTEM.md`.

### Warstwa dostępu (API / adaptery)
- **Centralny serwis auth** – rejestracja, logowanie, sesje, tokeny, uprawnienia per użytkownik i per aplikacja.
- **API aplikacji** – każda aplikacja udostępnia własne API (REST) do odczytu/zapisu danych, chronione tokenem dostępu.
- **Adaptery danych** – tłumaczą formaty danych aplikacji na wspólny format używany przez portal, wyszukiwarkę i asystenta AI.

### Warstwa danych
- **Baza portalu** – użytkownicy, role, uprawnienia, preferencje, aktywne sesje, konfiguracja aplikacji.
- **Bazy aplikacji** – każda aplikacja ma własną bazę (nie zakładamy jednej wspólnej bazy dla wszystkich). Portal nie wymaga dostępu bezpośredniego do baz aplikacji; dane pobiera przez API/adaptery.

## 2. Niezależność repozytoriów

Każda aplikacja to osobne repozytorium Git:

| Aplikacja | Repozytorium | Technologia (przykładowo) | Baza |
|-----------|-------------|---------------------------|------|
| Portal główny | `marcin-platform` (to repo) | HTML/CSS/JS | SQLite / pliki JSON |
| market-status | własne repo | (nieznana / lokalna) | własna |
| notatnik-mamy | własne repo | (nieznana / lokalna) | Firebase (nie ruszamy) |
| KALKULATOR-EMERYTALNY | własne repo | (nieznana / lokalna) | własna |
| MONOPOLY-GO---KARTY | własne repo | (nieznana / lokalna) | własna |

Zasada: **nie ruszamy istniejących repozytoriów**. Portal komunikuje się z aplikacjami przez ich publiczne API lub adaptery, nie przez bezpośredni dostęp do ich kodu lub baz.

## 3. Centralne uwierzytelnianie i SSO

- Portal prowadzi własną bazę użytkowników i sesji.
- Logowanie odbywa się raz, w portalu. Po zalogowaniu użytkownik otrzymuje token dostępu (np. JWT).
- Token jest przekazywany do aplikacji i asystenta AI w celu uzyskania dostępu do danych w zakresie uprawnień.
- Docelowo: SSO (Single Sign-On) – jednokrotne logowanie daje dostęp do wszystkich uprawnionych aplikacji.
- Na tym etapie nie wdrażamy zewnętrznych dostawców tożsamości (Google, Microsoft itp.) bez zgody użytkownika.

## 4. Komunikacja aplikacji z portalem

- Aplikacja ↔ Portal: przez API aplikacji (REST)chronione tokenem.
- Portal ↔ aplikacja: wywołania API aplikacji z serwera portalu lub przeglądarki (CORS skonfigurowany per aplikacja).
- Klucze API i sekrety **nigdy nie są przechowywane w kodzie frontendowym**. Przechowywane są po stronie serwera portalu lub w bezpiecznym magazynie zmiennych środowiskowych.

## 5. Globalna wyszukiwarka

- Wyszukiwarka w portalu wysyła zapytanie do adapterów danych poszczególnych aplikacji.
- Każdy adapter zwraca wyniki we wspólnym formacie (tytuł, opis, aplikacja, URL do otwarcia, data).
- Wyniki scalane i sortowane w portalu.
- Dostęp do danych przez wyszukiwarkę podlega tym samym uprawnieniom co API aplikacji.

## 6. Centralny asystent AI

- Jedna usługa AI dostępna z portalu i aplikacji.
- Asystent otrzymuje kontekst: z której aplikacji pochodzi pytanie, jakie dane użytkownik może oglądać.
- Asystent wywołuje API aplikacji tylko w zakresie uprawnień użytkownika.
- Asystent nie ma automatycznego dostępu do wszystkich baz tylko dlatego, że działa w jednym portalu.
- Na tym etapie: **tylko architektura**, bez wdrażania kosztownych integracji AI. Szczegóły w `docs/AI_ASSISTANT.md`.

## 7. Wdrażanie i koszty

- Każda aplikacja wdrażana niezależnie.
- Preferencja darmowych hostingu i otwartych bibliotek.
- Brak mikrousług bez uzasadnienia.
- Brak płatnych usług bez zgody użytkownika.

## 8. Granice odpowiedzialności portalu

Portal nie jest właścicielem danych aplikacji. Portal:
- przechowuje tylko dane użytkownika, uprawnienia i sesje;
- nie przechowuje kopii danych instrumentów, notatek, kart ani obliczeń emerytalnych;
- nie modyfikuje baz danych istniejących aplikacji.
