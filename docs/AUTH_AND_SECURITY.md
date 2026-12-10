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

## Architektura SSO

1. Centralne logowanie Google w portalu MARCIN PLATFORM (Firebase Auth).
2. Portal ustanawia sesję przez niezależny backend SSO (`marcin-platform/sso-backend`): weryfikuje token ID Firebase, wystawia ciasteczko sesji `marcin_session` (`HttpOnly`, `Secure`, `SameSite=None`).
3. Aplikacje przy wejściu weryfikują sesję przez `GET /api/session/verify` (z ciasteczkiem, `credentials: include`). Jeśli sesja aktywna, pomijają ekran logowania i logują się w lokalnym Firebase Auth przez niestandardowy token (`POST /api/session/custom-token` → `signInWithCustomToken`), dzięki czemu reguły baz (`auth != null`) działają bez ponownego wyświetlania okna Google.
4. Globalne wylogowanie: wylogowanie z portalu wywołuje `POST /api/session/global-logout`, czyści ciasteczka sesji we wszystkich originach i odwołuje odświeżanie Firebase (`admin.auth().revokeRefreshTokens`).
5. Tokeny nie są przekazywane w URL, nie są zapisywane w `localStorage`, nie są udostępniane przez niezabezpieczone `postMessage`.

## Ograniczenia i czynności ręczne
Pełne SSO między różnymi originami wymaga:
- wspólnej domeny (lub wspólnej domeny ciasteczka) dla portalu i aplikacji,
- wdrożenia backendu SSO (darmowy tiers, np. Render/Railway),
- skonfigurowania CORS (`CORS_ORIGIN`), domeny ciasteczka (`COOKIE_DOMAIN`),
- dodania autoryzowanych domen w Firebase Console,
- certyfikatu usługi Firebase (service account) jako zmiennej `FIREBASE_SERVICE_ACCOUNT` w backendu.

Bez tych kroków aplikacje wymagają osobnego logowania. Szczegóły w `docs/MANUAL_CONFIGURATION.md`.

## Wdrożenie reguł
Zawartość plików `database.rules.json` z każdego repozytorium należy wgrać do Firebase Console → Realtime Database → Rules (lub `firebase deploy`). Więcej w `docs/MANUAL_CONFIGURATION.md`.