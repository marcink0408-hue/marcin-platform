# AI_ASSISTANT – ARCHITEKTURA CENTRALNEGO ASYSTENTA AI

## 1. Cel

Jeden asystent AI dostępny z portalu głównego i z podłączonych aplikacji. Asystent rozumie, z której aplikacji pochodzą dane, i potrafi odpowiadać na pytania obejmujące kilka aplikacji jednocześnie.

Przykłady pytań obsługiwanych przez asystenta:
- "Wyszukaj kartę X we wszystkich kontach Monopoly GO."
- "Odczytaj aktualne sygnały Market Status."
- "Sprawdź dane finansowe MARCIN DOM."
- "Przeanalizuj scenariusz emerytalny z kalkulatora."

## 2. Implementacja (stan obecny)

Plik: `marcin-platform/portal/src/js/ai-assistant.js`

Asystent został zaimplementowany jako moduł `MARCIN_AI_ASSISTANT` z następującymi componentami:

### Interfejs rozmowy (UI)
- Panel boczny otwierany z każdego miejsca portalu (przycisk FAB w prawym dolnym rogu oraz ikona w topbarze)
- Historia rozmowy z wiadomościami użytkownika i asystenta
- Pole wpisywania wiadomości z obsługą Enter (wysyłanie) i Shift+Enter (nowa linia)
- Automatyczne przewijanie do najnowszej wiadomości
- Stan oczekiwania na odpowiedź (przycisk "Wyślij" zablokowany)
- Komunikaty o błędach
- Przycisk "Nowa rozmowa" (czyszczenie historii)
- Przycisk zamknięcia panelu

### Zarządzanie kontekstem
- `setAppContext(appContext)` – ustawia kontekst bieżącej aplikacji (id, tytuł, URL)
- `clearAppContext()` – czyści kontekst
- Kontekst jest przekazywany do dostawcy modelu i adapterów aplikacji

### Historia rozmów
- Wiadomości przechowywane w pamięci sesji (tablica w stanie modułu)
- `startNewConversation()` – resetuje historię i identyfikator rozmowy
- Wiadomości są renderowane z sygnaturą czasową

### Dostawca modelu AI (abstrakcja)
Klasa `AIModelProvider` definiuje interfejs:
- `generateResponse(messages, context)` – zwraca odpowiedź modelu
- `isAvailable()` – sprawdza czy dostawca jest skonfigurowany

Domyślnie używany jest `DemoProvider` – szkielet architektoniczny informujący o konieczności konfiguracji prawdziwego dostawcy. Nie wykonuje żadnych operacji AI.

Aby podłączyć prawdziwy model:
1. Zaimplementować klasę dziedziczącą po `AIModelProvider`
2. Zarejestrować przez `MARCIN_AI_ASSISTANT.setProvider(mójProvider)`

### Integracje z aplikacjami (adaptery)
Klasa `AppAdapter` definiuje interfejs:
- `search(query)` – wyszukiwanie w aplikacji (dla globalnej wyszukiwarki)
- `fetchContext(query, context)` – pobieranie kontekstu dla asystenta AI
- `fetchNotifications()` – pobieranie powiadomień
- `isAvailable()` – sprawdzenie czy adapter jest aktywny

Adaptery rejestruje się przez `MARCIN_AI_ASSISTANT.registerAdapter(adapter)`.

MARCIN DOM (`notatnik-mamy`) jest pierwszą aplikacją z zaimplementowanym i aktywnym adapterem asystenta AI (`aiIntegration: true` w rejestrze).

Market Status (`market-status`) jest drugą aplikacją z zaimplementowanym i aktywnym adapterem asystenta AI (`aiIntegration: true` w rejestrze).

Monopoly GO – Karty (`monopoly-go-karty`) jest trzecią aplikacją z zaimplementowanym i aktywnym adapterem asystenta AI (`aiIntegration: true` w rejestrze).

Adapter MARCIN DOM udostępnia asystentowi:
- liczbę rekordów w każdej kolekcji (notatki, paragony, dokumenty, media, przychody, wydatki),
- ostatnią aktywność z linkami do modułów,
- dane filtrowane po zapytaniu użytkownika (zasada minimalnego zakresu).

Adapter Market Status udostępnia asystentowi:
- aktualnie dostępne sygnały (kierunek, wejście, SL, TP, status, evidence status),
- instrumenty obserwowane przez aplikację,
- statusy sygnałów (PENDING, OPEN, TP, SL, TIME_EXIT, EXPIRED),
- poziomy wejścia, SL i TP,
- aktualny stan realizacji sygnałów,
- historię zamkniętych sygnałów z wynikami w R,
- dostępne strategie i setupy,
- aktualność danych (data ostatniej świecy),
- ograniczenia i ostrzeżenia dotyczące danych.

Adapter Monopoly GO – Karty udostępnia asystentowi:
- liczbę posiadanych kart, brakujących kart i duplikatów (łącznie oraz sztuki),
- postęp albumów/zestawów (posiadane z całkowitej liczby, procent ukończenia, ukończone i w toku),
- karty potrzebne do ukończenia zestawów (brakujące w niekompletnych albumach),
- karty dostępne do wymiany (duplikaty z liczbą sztuk),
- historię wymian (partner, typ, data, status),
- statystyki kolekcji (łącznie kart, posiadane, brakujące, duplikaty, albumy, wymiany),
- karty pasujące do zapytania użytkownika (filtrowane po nazwie, typie, rzadkości).

Komunikacja obu aplikacji odbywa się przez `postMessage` z ukrytego iframa w portalu do aplikacji, z weryfikacją `origin` i `source`. Żadne tokeny ani klucze API nie są przekazywane.

## 3. Model dostępu do danych (kluczowe)

- Asystent AI **nie ma automatycznego dostępu do wszystkich baz** tylko dlatego, że działa w jednym portalu.
- Każde zapytanie asystenta jest filtrowane przez:
  1. Uprawnienia zalogowanego użytkownika (patrz `docs/AUTH_AND_SECURITY.md`);
  2. Zakres dostępu danej aplikacji (adapter danych aplikacji);
  3. Kontekst aplikacji, z której użytkownik zadaje pytanie (jeśli pytanie zadane z poziomu konkretnej aplikacji).
- Asystent wywołuje API aplikacji (przez adaptery danych) tylko w zakresie, w jakim użytkownik ma prawo do tych danych.
- Brak dostępu asystenta do baz aplikacji poza ich publicznym/chronionym API.

## 4. Przepływ zapytania

1. Użytkownik wpisuje pytanie w panelu asystenta w portalu.
2. Asystent przygotowuje kontekst (bieżąca aplikacja, dane użytkownika, lista dostępnych aplikacji).
3. Adaptery aplikacji z włączoną integracją AI są zapytane o kontekstowe dane.
4. Dane z adapterów są dołączane do zapytania wysyłanego do dostawcy modelu.
5. Dostawca modelu generuje odpowiedź.
6. Odpowiedź jest wyświetlana w interfejsie czatu.

## 5. Stan na tym etapie

- **Zaimplementowany szkielet architektoniczny** – interfejs, kontekst, historia, abstrakcja dostawcy modelu i adaptery aplikacji.
- Brak rzeczywistego dostawcy modelu AI (używany jest `DemoProvider`). Asystent działa jako szkielet architektoniczny – interfejs, kontekst, historia i adaptery są gotowe, ale brak rzeczywistego dostawcy modelu.
- Aktywne adaptery aplikacji w rejestrze:
  - **MARCIN DOM** (`marcin-dom`) – `aiIntegration: true`, `searchAdapter: true`, `notificationAdapter: true`
  - **Market Status** (`market-status`) – `aiIntegration: true`, `searchAdapter: true`, `notificationAdapter: true`
  - **Monopoly GO – Karty** (`monopoly-go-karty`) – `aiIntegration: true`, `searchAdapter: true`, `notificationAdapter: true`
- Nie wdrażamy płatnych modeli AI ani usług chmurowych AI bez zgody użytkownika.
- Brak kluczy API w kodzie frontendowym.

## 6. Decyzje architektoniczne (asystent AI)

1. Jeden asystent dla całego ekosystemu, dostępny z portalu i aplikacji.
2. Asystent rozumie kontekst aplikacji źródłowej i może łączyć dane z wielu aplikacji.
3. Dostęp do danych kontrolowany przez uprawnienia użytkownika i aplikacji – brak automatycznego dostępu do wszystkich baz.
4. Dostawca modelu jest wymienny bez zmiany UI i integracji.
5. Brak kluczy API w kodzie frontendowym.
6. Brak płatnych usług bez zgody użytkownika.
