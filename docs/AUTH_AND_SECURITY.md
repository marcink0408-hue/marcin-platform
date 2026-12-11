# Bezpieczeństwo i uwierzytelnianie – MARCIN PLATFORM

## Zasady wspólne (wszystkie bazy)

- Domyślna odmowa dostępu – brak reguły `.read: true` ani `.write: true`.
- Ochrona odczytu i zapisu po stronie źródła danych (reguły Firebase Realtime Database).
- Brak możliwości obejścia zabezpieczeń przez bezpośrednie wywołanie API.
- Brak sekretów w kodzie frontendowym (prawdziwe klucze Firebase zastąpione placeholderami).
- Uprawnienia weryfikowane po stronie bazy, nie wyłącznie w JavaScript frontendu.
- Stały identyfikator właściciela (adres e-mail w tokenach Firebase Auth) w regułach baz.
- Każda aplikacja sprawdza po stronie klienta: `email === 'marcink0408@gmail.com'` oraz `email_verified === true` przed udostępnieniem interfejsu i danych.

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

## Architektura SSO (stan w kodzie)

1. Centralne logowanie Google we wszystkich aplikacjach przez Firebase Auth w projekcie `marcin-dom`. Wszystkie aplikacje są na tym samym originie (`marcink0408-hue.github.io`, różne ścieżki), więc sesja Firebase Auth (IndexedDB/localStorage) jest współdzielona między aplikacjami bez ciasteczek third-party.
2. Każda aplikacja przy wejściu przywraca sesję przez `onAuthStateChanged` (wspólny IndexedDB tego samego originu i projektu `marcin-dom`). Brak ponownego wyświetlania okna Google.
3. Każda aplikacja sprawdza po stronie klienta: `email === 'marcink0408@gmail.com'` oraz `email_verified === true`. Niezalogowany lub nieuprawniony użytkownik widzi tylko ekran logowania.
4. Backend SSO (`marcin-platform/sso-backend`) służy do globalnego wylogowania: po zalogowaniu aplikacja wysyła Firebase ID token do `POST /api/session/login` (ustawia ciasteczko sesji `marcin_session`); wylogowanie wywołuje `POST /api/session/global-logout`, które odwołuje odświeżanie tokenów (`revokeRefreshTokens`) we WSZYSTKIE skonfigurowane projekty Firebase (`marcin-dom` oraz `monopoly-go-c374f`).
5. Dostęp do baz w projekcie `monopoly-go-c374f` (Monopoly GO, Kalkulator Emerytalny): po zalogowaniu w `marcin-dom` aplikacja wymienia ID token na Firebase Custom Token dla `monopoly-go-c374f` (`POST /api/session/custom-token`) i wywołuje `signInWithCustomToken` w osobnej instancji Auth tego projektu, dzięki czemu reguły RTDB (`auth != null`) działają.
6. Tokeny nie są przekazywane w URL, nie są zapisywane w `localStorage`, nie są udostępniane przez niezabezpieczone `postMessage`. Komunikacja z backendem przez nagłówek `Authorization: Bearer <idToken>`.

## Ograniczenia i czynności ręczne
Wszystkie aplikacje działają na tej samej domenie (`marcink0408-hue.github.io`, różne ścieżki), więc sesja Firebase Auth (IndexedDB) jest współdzielona bez ciasteczek third-party. Backend SSO (custom tokeny, globalne wylogowanie) wymaga wdrożenia na hoście HTTPS i ustawienia `VITE_SSO_BACKEND_URL` w każdej aplikacji. Do momentu wdrożenia backendu aplikacje działają z własnym logowaniem Google (Firebase Auth), bez centralnego zarządzania sesją i bez globalnego wylogowania.

Pełne SSO z globalnym wylogowaniem wymaga:
- wdrożenia backendu SSO na hoście HTTPS (np. Render/Railway),
- ustawienia `VITE_SSO_BACKEND_URL` w każdym repozytorium aplikacji (GitHub Secrets / .env),
- skonfigurowania CORS (`CORS_ORIGIN`) i opcjonalnie domeny ciasteczka (`COOKIE_DOMAIN`),
- dodania `marcink0408-hue.github.io` do autoryzowanych domen w Firebase Console (oba projekty),
- certyfikatów kont usługi Firebase Admin (service account) dla projektów `marcin-dom` i `monopoly-go-c374f` jako zmienna `FIREBASE_SERVICE_ACCOUNTS` w backendu.

Bez tych kroków aplikacje wymagają osobnego logowania Google w każdej aplikacji.

## Wdrożenie reguł
Zawartość plików `database.rules.json` z każdego repozytorium należy wgrać do Firebase Console → Realtime Database → Rules (lub `firebase deploy`). Więcej w `docs/MANUAL_CONFIGURATION.md`.