# Bezpieczeństwo i uwierzytelnianie – MARCIN PLATFORM

## Zasady wspólne (wszystkie bazy)

- Domyślna odmowa dostępu – brak reguły `.read: true` ani `.write: true`.
- Ochrona odczytu i zapisu po stronie źródła danych (reguły Firebase Realtime Database).
- Brak możliwości obejścia zabezpieczeń przez bezpośrednie wywołanie API.
- Brak sekretów w kodzie frontendowym (prawdziwe klucze Firebase zastąpione placeholderami).
- Uprawnienia weryfikowane po stronie bazy, nie wyłącznie w JavaScript frontendu.
- Stały identyfikator właściciela (adres e-mail w tokenach Firebase Auth) w regułach baz.

## Reguły baz (wdrożone w plikach `database.rules.json`)

### notatnik-mamy (MARCIN DOM)
Projekt Firebase: `marcin-dom`; URL RTDB: `https://marcin-dom-default-rtdb.europe-west1.firebasedatabase.app`; ścieżka: `notatnik_mamy`.
Wszystkie dane (notatki, budżet, paragony, dokumenty, media, ustawienia, czat, pliki) znajdują się pod jednym węzłem `notatnik_mamy`, więc reguła właściciela na tym węźle pokrywa wszystkie kolekcje:
```json
{
  "rules": {
    "notatnik_mamy": {
      ".read": "auth != null && auth.token.email === 'marcink0408@gmail.com'",
      ".write": "auth != null && auth.token.email === 'marcink0408@gmail.com'"
    }
  }
}
```
Zachowano istniejący mechanizm (sprawdzanie e-maila właściciela w regułach). Placeholder `'TWÓJ_ADRES_EMAIL_WŁAŚCICIELA'` zastąpiony prawdziwym adresem właściciela.

### Monopoly GO – Karty
Projekt `monopoly-go-c374f`, ścieżka `marvel_album`.
Naprawiona luka: wcześniej `.read: auth != null` i `.write: auth != null` na węźle `marvel_album` przyznawały dostęp KAŻDEMU zalogowanemu użytkownikowi; reguła `$uid` była nieskuteczna, ponieważ reguły Firebase kaskadują w dół i rodzica nie można cofnąć w dziecku. Dane nie posiadają pola `uid` (tylko `account`), więc zabezpieczenie oparte jest na e-mailu właściciela:
```json
{
  "rules": {
    "marvel_album": {
      ".read": "auth != null && auth.token.email === 'marcink0408@gmail.com'",
      ".write": "auth != null && auth.token.email === 'marcink0408@gmail.com'"
    }
  }
}
```

### Kalkulator Emerytalny
Projekt `monopoly-go-c374f`, ścieżka `kalkulator_emerytalny_warianty`.
Analogiczna naprawa. Dane posiadają pole `user` (nazwa), nie `uid`, więc reguła oparta na e-mailu właściciela:
```json
{
  "rules": {
    "kalkulator_emerytalny_warianty": {
      ".read": "auth != null && auth.token.email === 'marcink0408@gmail.com'",
      ".write": "auth != null && auth.token.email === 'marcink0408@gmail.com'"
    }
  }
}
```

### Market Status
Dane rynkowe (pliki JSON w `output/` / `data/`) są publiczne i mogą być pobierane bezpośrednio – nie zawierają danych prywatnych. Prywatne ustawienia użytkownika (kapitał, ryzyko) przechowywane są wyłącznie w `localStorage` przeglądarki i nie są publikowane. Aplikacja nie używa Firebase Realtime Database do danych użytkownika.

## Sekrety
Prawdziwe klucze Firebase (`apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`) zostały usunięte z publicznych plików `index.html` (MONOPOLY, KALKULATOR) i zastąpione pustymi placeholderami. Konfiguracja musi zostać uzupełniona ręcznie (patrz `docs/MANUAL_CONFIGURATION.md`).

## Architektura SSO (stan wdrożony w kodzie)

Wszystkie aplikacje korzystają z JEDNEGO centralnego projektu Firebase `marcin-dom` do uwierzytelniania. Firebase Auth przechowuje sesję w IndexedDB na tym samym originie (`marcink0408-hue.github.io`), więc sesja jest automatycznie współdzielona między wszystkimi aplikacjami bez ciasteczek cross-origin.

1. Centralne logowanie Google w dowolnej aplikacji lub portalu (Firebase Auth, projekt `marcin-dom`). Tylko `marcink0408@gmail.com` ma dostęp.
2. Po zalogowaniu aplikacja wysyła Firebase ID token do backendu SSO (`POST /api/session/login`, nagłówek `Authorization: Bearer <idToken>`). Backend weryfikuje token i rejestruje sesję użytkownika — wyłącznie do celów globalnego wylogowania.
3. Przy wejściu do każdej aplikacji `onAuthStateChanged` przywraca sesję z IndexedDB — brak ponownego logowania, brak ekranu logowania dla już zalogowanego użytkownika.
4. Globalne wylogowanie: `POST /api/session/global-logout` z `Authorization: Bearer <idToken>` → backend wywołuje `revokeRefreshTokens(uid)` we wszystkich skonfigurowanych projektach Firebase (`marcin-dom`, `monopoly-go-c374f`).
5. Brak tokenów w URL, brak długotrwałych tokenów w `localStorage`/`sessionStorage`, brak ciasteczek `SameSite=None` (third-party cookies).

## Ograniczenia i czynności ręczne

Backend SSO jest opcjonalny i służy wyłącznie do globalnego wylogowania. Aby włączyć globalne wylogowanie:
- wdrożyć backend SSO na hoście HTTPS (np. darmowy Render),
- ustawić `VITE_SSO_BACKEND_URL` w każdej aplikacji (GitHub Secrets / .env),
- skonfigurować `CORS_ORIGIN` w backendu na originy aplikacji,
- dodać certyfikat usługi Firebase (service account) jako zmienną `FIREBASE_SERVICE_ACCOUNTS` w backendu (projekty: `marcin-dom`, `monopoly-go-c374f`).

Bez backendu SSO aplikacje działają z własnym logowaniem Google (jedna domena, jeden projekt) — logowanie raz, dostęp we wszystkich aplikacjach, ale brak scentralizowanego odwoływania refresh tokenów. Szczegóły w `docs/MANUAL_CONFIGURATION.md`.

## Wdrożenie reguł
Zawartość plików `database.rules.json` z każdego repozytorium należy wgrać do Firebase Console → Realtime Database → Rules (lub `firebase deploy`). Więcej w `docs/MANUAL_CONFIGURATION.md`.