# MARCIN PLATFORM

Fundament ekosystemu aplikacji MARCIN PLATFORM – nadrzędny projekt, w ramach którego rozwijane i integrowane są wszystkie obecne i przyszłe aplikacje użytkownika.

## Czym jest MARCIN PLATFORM

MARCIN PLATFORM to pojedynczy ekosystem, który ma sprawiać wrażenie jednego programu, nawet gdy użytkownik przechodzi między różnymi aplikacjami. Składa się z:

- **jednego portalu głównego** – pulpit z kafelkami aplikacji, globalną wyszukiwarką, dostępem do asystenta AI i ustawieniami użytkownika;
- **jednego wspólnego systemu logowania** – centralne uwierzytelnianie z docelowym SSO;
- **jednego standardu wyglądu i obsługi** – wspólny design system (kolory, typografia, przyciski, karty, tabele, okna, powiadomienia, wyszukiwarka);
- **wspólnego systemu komponentów interfejsu** – reuseowalne między aplikacjami niezależnie od ich technologii;
- **centralnego asystenta AI** – dostępnego z portalu i aplikacji, rozumiącego kontekst aplikacji źródłowej;
- **globalnej wyszukiwarki** – przeszukującej dane z podłączonych aplikacji;
- **niezależnych aplikacji podłączanych do portalu** – każda aplikacja zachowuje własne repozytorium, własną bazę danych i własny cykl wydawania.

## Filary architektury

| Filar | Zasada |
|-------|--------|
| Niezależność repozytoriów | Każda aplikacja (`market-status`, `notatnik-mamy`, `KALKULATOR-EMERYTALNY`, `MONOPOLY-GO---KARTY`) zachowuje własne repozytorium. Nie przenosimy ich kodu ani nie modyfikujemy. |
| Wspólny portal | Jedna aplikacja portalowa – punkt wejścia, nawigacja, wyszukiwarka, asystent AI, ustawienia. |
| Wspólny design system | Jeden zestaw zmiennych stylistycznych i komponentów używanych przez portal i wszystkie podłączone aplikacje. |
| Centralne uwierzytelnianie | Jeden system logowania, docelowo SSO. Aplikacje nie przejmują własnego logowania. |
| Bezpieczna komunikacja | API/adaptery udostępniające dane aplikacji portalowi i asystentowi. Kontrola dostępu per aplikacja. |
| Niezależne wdrażanie | Każda aplikacja wdrażana osobno, bez mikrousług, bez nieuzasadnionych kosztów. |

## Dokumentacja

Wszystkie decyzje architektoniczne znajdują się w katalogu `docs/`:

- `VISION.md` – wizja i cele ekosystemu
- `ARCHITECTURE.md` – architektura techniczna
- `DESIGN_SYSTEM.md` – wspólny wygląd i komponenty
- `WINDOWS_AND_NAVIGATION.md` – zasady okien, nawigacji i obsługi
- `AUTH_AND_SECURITY.md` – logowanie, uprawnienia i bezpieczeństwo
- `AI_ASSISTANT.md` – architektura centralnego asystenta AI
- `APP_INTEGRATION.md` – sposób podłączania istniejących aplikacji
- `APPLICATIONS.md` – opis obecnych aplikacji i ich kierunki rozwoju
- `ROADMAP.md` – logiczna kolejność dalszego rozwoju
- `DECISIONS.md` – przyjęte decyzje architektoniczne i zasady niedo zmiany

## Obecne aplikacje (źródła informacji, nie modyfikowane)

- `market-status` – lista instrumentów i sygnałów, szczegóły w dużym oknie, wykres.
- `notatnik-mamy` – aplikacja MARCIN DOM (OCR, dokumenty, notatki, dyktowanie).
- `KALKULATOR-EMERYTALNY` – kalkulator emerytalny, scenariusze, wykresy.
- `MONOPOLY-GO---KARTY` – kolekcja kart Monopoly GO, wyszukiwanie i filtrowanie.

## Stan repozytorium

To repozytorium zawiera **wyłącznie fundament**: dokumentację, design system i szkielet portalu. Nie zawiera kopii ani atrap istniejących aplikacji. Nie wykonano jeszcze integracji produkcyjnych między aplikacjami.

## Jak rozwijać projekt (kolejny model AI / Cline)

1. Przeczytaj `docs/DECISIONS.md` – zasady, których nie wolno samowolnie zmieniać.
2. Przeczytaj `docs/ARCHITECTURE.md` i `docs/DESIGN_SYSTEM.md` przed każdą zmianą interfejsu.
3. Każda nowa aplikacja podłączana do portalu musi używać wspólnego design systemu i wspólnego systemu okien (`docs/WINDOWS_AND_NAVIGATION.md`).
4. Nie modyfikuj istniejących repozytoriów aplikacji (`market-status`, `notatnik-mamy`, `KALKULATOR-EMERYTALNY`, `MONOPOLY-GO---KARTY`).
5. Nie dodawaj płatnych usług bez zgody użytkownika.

## Licencja

Wewnętrzny projekt użytkownika. Brak licencji open source na tym etapie.
