# AUTH_AND_SECURITY – LOGOWANIE, UPRAWNIENIA I BEZPIECZEŃSTWO

## 1. Model uwierzytelniania

- **Jedno logowanie dla całego ekosystemu** – użytkownik loguje się raz w portalu głównym i otrzymuje dostęp do wszystkich uprawnionych aplikacji bez ponownego logowania (docelowo SSO).
- Portal prowadzi własną bazę użytkowników, haseł (haszowanych), sesji i tokenów.
- Po zalogowaniu użytkownik otrzymuje token dostępu (np. JWT), przekazywany do aplikacji i asystenta AI w zakresie przyznanych uprawnień.
- Na tym etapie nie wdrażamy zewnętrznych dostawców tożsamości (Google, Microsoft, itp.) bez zgody użytkownika.

## 2. Uprawnienia i kontrola dostępu

- Uprawnienia nadawane są **per użytkownik i per aplikacja**.
- Użytkownik może mieć dostęp do niektórych aplikacji, a do innych nie.
- Każda aplikacja definiuje własne zasoby i operacje (np. Market Status: odczyt instrumentów; MARCIN DOM: odczyt notatek; MONOPOLY GO: odczyt kart).
- Portal i asystent AI uzyskują dostęp do danych aplikacji tylko za pośrednictwem API aplikacji i tylko w zakresie uprawnień użytkownika.
- **Asystent AI nie ma automatycznego dostępu do wszystkich baz tylko dlatego, że działa w jednym portalu.** Każde zapytanie asystenta jest filtrowane przez uprawnienia użytkownika i aplikacji źródłowej.

## 3. Bezpieczna komunikacja aplikacji z portalem

- Komunikacja aplikacji z portalem odbywa się przez API aplikacji (REST) chronione tokenem dostępu.
- Token jest wysyłane w nagłówku `Authorization: Bearer <token>`.
- Aplikacje weryfikują token z portalu (np. przez wspólny klucz publiczny lub endpoint weryfikacji portalu).
- **Klucze API, hasła i sekrety nigdy nie są umieszczane w kodzie frontendowym.** Przechowywane są po stronie serwera portalu lub w bezpiecznym magazynie zmiennych środowiskowych.
- CORS skonfigurowany per aplikacja, tylko dla zaufanych originów portalu.

## 4. Co nie wolno robić (bezpieczeństwo)

| Zasada | Opis |
|--------|------|
| Brak sekretów w frontendzie | Klucze API, hasła, tokeny serwerowe nie trafiają do kodu JavaScript / HTML dostępnego po stronie klienta. |
| Nie osłabiamy zabezpieczeń | Nie zmieniamy istniejących mechanizmów logowania ani baz danych aplikacji (`market-status`, `notatnik-mamy`, `KALKULATOR-EMERYTALNY`, `MONOPOLY-GO---KARTY`). |
| Nie przejmujemy baz aplikacji | Portal nie ma bezpośredniego zapisu do baz danych istniejących aplikacji. Dane pobierane są przez API/adaptery. |
| Brak nieuzasadnionego dostępu AI | Asystent AI uzyskuje dostęp do danych tylko w zakresie uprawnień użytkownika i aplikacji. |
| Brak płatnych usług bez zgody | Nie wprowadzamy płatnych usług uwierzytelniania ani bezpieczeństwa bez zgody użytkownika. |

## 5. Sesje i wylogowanie

- Sesja utrzymywana w portalu (cookie lub localStorage, zależnie od wdrożenia).
- Wylogowanie z portalu unieważnia token i sesję we wszystkich podłączonych aplikacjach.
- Timeout sesji konfigurowalny; po upływie czasu bez aktywności użytkownik jest wylogowywany i musi zalogować się ponownie.

## 6. Audyt i logi

- Portal rejestruje zdarzenia logowania, wylogowania i odrzucenia dostępu (brak szczegółowych danych osobowych poza niezbędnymi do audytu).
- Każda aplikacja może prowadzić własne logi dostępu do swoich danych przez API.

## 7. Decyzje architektoniczne (auth i bezpieczeństwo)

1. Centralne uwierzytelnianie w portalu, jedno okno logowania, docelowo SSO.
2. Token dostępu przekazywany do aplikacji i asystenta AI w zakresie uprawnień.
3. Uprawnienia per użytkownik i per aplikacja; asystent AI nie ma blanketowego dostępu do wszystkich baz.
4. Sekrety poza kodem frontendowym.
5. Nie modyfikujemy istniejących repozytoriów, baz danych ani mechanizmów logowania aplikacji źródłowych.
