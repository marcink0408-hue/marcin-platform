# WINDOWS_AND_NAVIGATION – ZASADY OKIEN, NAWIGACJI I OBSŁUGI

## 1. Cel

Jeden wspólny mechanizm okien szczegółowych i jednolita nawigacja dla całego ekosystemu. Użytkownik nie widzi przeładowanych ekranów, na których wszystkie szczegóły są wyświetlane jednocześnie. Szczegóły elementu otwierane są w oknie, pod którym zachowuje się kontekst ekranu źródłowego.

Przykład: w Market Status kliknięcie instrumentu otwiera duże okno z wykresem i szczegółami. Po zamknięciu użytkownik wraca do listy instrumentów w tym samym miejscu.

## 2. Okno szczegółów – obowiązkowe zachowanie

Każde okno szczegółów w każdej aplikacji musi obsługiwać:

| Funkcja | Zachowanie |
|---------|------------|
| Otwarcie | Po kliknięciu elementu (np. wiersz tabeli, karta, instrument). |
| Zamknięcie | Przycisk `X` w rogu oknia, klawisz `ESC`, kliknięcie poza oknem (opcjonalnie, zgodnie z typem okna). |
| Powiększanie | Przycisk rozwiń / przywróć; okno zapamiętuje poprzedni rozmiar. |
| Przenoszenie | Przeciąganie za pasek tytułu, jeśli ma to sens dla danego widoku. |
| Przewijanie | Zawartość okna przewijana wewnątrz okna, nie całej strony. |
| Kontekst pod oknem | Ekran źródłowy pozostaje widoczny i niezmieniony pod otwartym oknem. |
| Klawiatura | `Tab` porusza między interaktywnymi elementami, strzałki nawigują, `ESC` zamyka, focus wracający po zamknięciu na element, który otworzył okno. |
| Małe ekrany | Na urządzeniach mobilnych okno może przyjąć postać panelu dolnego lub widoku pełnoekranowego, zachowując ten sam standard wizualny. |

## 3. Rodzaje widoków szczegółów

- **Okno szczegółów (domyślne)** – pływające okno na ekranie źródłowym, przeciągane, zmienialne rozmiary, przewijalne. Używane, gdy użytkownik ma wrócić do listy po zapoznaniu się ze szczegółami.
- **Widok pełnoekranowy** – używany tam, gdzie okno byłoby zbyt ograniczające (np. rozbudowany wykres, edytor dokumentu). Nie jest to okno modalne blokujące, ale osobny widok z powrotem do listy.
- **Panel boczny / szuflada** – na dużych ekranach szczegóły mogą się otwierać w panelu po prawej, zachowując listę po lewej.

Nie wolno wymuszać okien modalnych tam, gdzie lepszy będzie pełnoekranowy widok szczegółowy. Wszystkie widoki muszą zachowywać wspólny standard wizualny i obsługę z `docs/DESIGN_SYSTEM.md`.

## 4. Nawigacja – wspólne zasady

### Górny pasek (topbar)
- Identyczny we wszystkich widokach i aplikacjach.
- Zawiera: logo MARCIN PLATFORM, globalną wyszukiwarkę, ikonę powiadomień, avatar/profil użytkownika, selektor aplikacji.

### Boczne menu (sidebar)
- Identyczne boczne menu z możliwością zwijania.
- Zawiera nawigację po portalu oraz linki/kafelki do podłączonych aplikacji.
- Na małych ekranach: zwijane do ikon lub ukrywane pod przyciskiem hamburgera / nakładką.

### Przechodzenie między aplikacjami
- Identyczny sposób przechodzenia pomiędzy aplikacjami (kafelek w portalu, link w bocznym menu, selektor w topbarze).
- Przejście nie resetuje stanu sesji ani uprawnień.

### Powrót
- Zamknięcie okna szczegółów przywraca użytkownika do listy w tym samym miejscu (pozycja przewinięcia, zaznaczenie, filtry).
- Przejście między aplikacjami zachowuje możliwość powrotu do portalu (nawigacja wstecz, logo portalu w topbarze).

## 5. Wyszukiwarka – identyczne zachowanie

- Jedno pole wyszukiwania w topbarze (globalna wyszukiwarka).
- Ikona lupy, pole tekstowe, przyczyszczanie (X), reakcja na klawisz `Enter`.
- Wyniki wyświetlane w jednolitym formacie, niezależnie z której aplikacji pochodzą.
- Zachowanie wyszukiwarki identyczne w portalu i w każdej podłączonej aplikacji.

## 6. Komunikaty, powiadomienia i potwierdzenia

- Identyczne komunikaty (sukces, ostrzeżenie, błąd, informacja) w każdej aplikacji.
- Powiadomienia typu toast: auto-znikanie po ustalonym czasie, opcja zamknięcia ręcznego.
- Potwierdzenia destrukcyjnych akcji (usuwanie) w oknie modalnym z dwoma przyciskami (anuluj / potwierdź).

## 7. Okna modalne

- Jednolity sposób otwierania i zamykania okien modalnych.
- Tło (backfade) przyciemniane, okno na wierzchu, zamknięcie przez `X`, `ESC` lub kliknięcie poza oknem.
- Focus przenoszony do okna modalnego, po zamknięciu wracający do elementu otwierającego.
- Obsługa klawiatury: `Tab` obiega elementy wewnątrz modalu.

## 8. Responsywność nawigacji i okien

- Desktop: boczne menu rozwijane, okna pływające, tabele pełnej szerokości.
- Tablet: boczne menu zwijane do ikon, okna dostosowane do szerokości.
- Telefon: boczne menu jako nakładka/hamburger, okna szczegółów jako panel dolny lub pełnoekranowy widok, przyciski i linki co najmniej 44×44 px.

## 9. Decyzje architektoniczne (okna i nawigacja)

1. Wszystkie aplikacje używają jednego wspólnego mechanizmu okien szczegółów – nie tworzymy osobnych rozwiązań per aplikacja.
2. Okno szczegółów zachowuje kontekst ekranu źródłowego (powrót w to samo miejsce).
3. Nie ma przeładowanych ekranów z wszystkimi szczegółami naraz.
4. Pełnoekranowy widok szczegółowy dopuszczalny tam, gdzie okno byłoby zbyt ograniczające.
5. Standard wizualny i obsługi jest identyczny w portalu i każdej aplikacji (patrz `docs/DESIGN_SYSTEM.md`).
