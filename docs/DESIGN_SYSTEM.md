# Design System – MARCIN PLATFORM

## Centralne źródło

`marcin-platform/design-system/` jest jedynym źródłem prawdy dla wspólnego wyglądu ekosystemu.

| Plik | Przeznaczenie |
|---|---|
| `VERSION` | Wersja systemu (obecnie `1.0.0`). |
| `package.json` | Metadane, wersja i mapa wersji używanych przez aplikacje (`apps`). |
| `css/variables.css` | Zmienne CSS: kolory, typografia, odstępy, z-index, przejścia, motywy. |
| `css/components.css` | Komponenty: przyciski, karty, tabele, formularze (pola, checkbox, radio), modale, powiadomienia (toast/alert), wyszukiwarka, wykres, badge, avatary, listy, breadcrumb, tabs, rozdzielanie stron, szkiełka ładowania, puste stany, stany przycisków (loading). |
| `css/layout.css` | Układ: szkielet portalu, topbar, sidebar, główna treść, okna, responsywność. |
| `css/ring3d.css` | Interaktywny pierścień 3D (nawigacja między aplikacjami) z widokiem fallback (kafełki). |
| `sync.js` | Skrypt synchronizacji CSS do aplikacji. |

## Motywy (zachowane odrębnie)

- MARCIN PLATFORM – jasny, elegancki.
- MARCIN DOM (notatnik-mamy) – jasny (`ms-theme-light`).
- Market Status – ciemny, paleta `#0e0d0d`, `#e32619`, `#45e18c`, `#ff5147`, `#ffd474`, `#388eff` (`ms-theme-market-status`).
- Monopoly GO – Karty – ciemny, złoto/czerwień (`ms-theme-monopoly`).
- Kalkulator Emerytalny – profesjonalny finansowy (`ms-theme-kalkulator`).

## Synchronizacja do aplikacji

Każda aplikacja korzysta z lokalnej kopii w `vendor/design-system/css/` – działanie nie zależy od zewnętrznego CDN ani portalu.

`node sync.js` (uruchamiane z `marcin-platform/design-system/`) kopiuje `variables.css`, `components.css`, `layout.css`, `ring3d.css` oraz `VERSION` do każdego katalogu docelowego (obsługuje wiele katalogów na aplikację, np. `market-status` ma katalog główny i `frontend-react`). Skrypt nie usuwa i nie modyfikuje żadnych innych plików aplikacji (zarządza wyłącznie plikami z `MANAGED_FILES`).

Wersja w każdej aplikacji: `vendor/design-system/css/VERSION` = `1.0.0`.

## Zastosowanie

Każda aplikacja importuje CSS design systemu we własnym pliku wejściowym (`index.html` / `index.css`) i stosuje klasy oraz zmienne `--ms-*`. Logika obliczeń, generatory sygnałów i logika aplikacji nie zostały zmienione – zmieniono wyłącznie warstwę wizualną.

## Dostępność i responsywność

Zmienne dla odstępów, promieni, cieni i przejść; media queries; `prefers-reduced-motion`; stany ładowania, błędów i pustych danych (`notification`, `card`, `.table-empty`, `btn-loading`).