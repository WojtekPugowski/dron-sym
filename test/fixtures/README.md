# Dane wzorcowe testów

- `dziennik-chrome.json` – dziennik lotu (format 2) nagrany w Chrome na macOS, do testu `test/chrome-log.test.js`
  (kontrola „Chrome = Node” w każdym `npm test`). Dostarcza właściciel po poprawce z 23.11.2026
  (deterministyczna matematyka, `src/sim/core/dmath.js`). Dopóki pliku nie ma, test jest pomijany.
  Nagranie: lot jak w kroku 14 docs/test-reczny.md, potem w konsoli `copy(__sim.logJson(0))` i
  `pbpaste > test/fixtures/dziennik-chrome.json`.
