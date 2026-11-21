# dron-sym – symulator lotu BSP

Symulator w przeglądarce (HTTPS) do nauki latania i sprawdzania wiedzy kursanta: A1, A2, A3, STS-01, STS-02. Wprowadzany etapami. Najpierw model 4T, potem Mini4 jako wersja uproszczona.

## Zasady merytoryczne (obowiązkowe)
- Nie wymyślaj liczb, progów, przepisów ani zachowań BSP. Każda wartość ma źródło w docs/wiedza/ albo jest oznaczona w kodzie jako `ilustracyjne` lub `do uzupełnienia`.
- Hierarchia źródeł: tekst przepisu (EUR-Lex, EASA, Dz.U., Dz. Urz. ULC) → ULC/PAŻP → instrukcja i specyfikacja producenta → źródła wtórne (oznaczaj jako wtórne).
- Każda wartość prawna i techniczna ma datę („stan na DD.MM.RRRR”).
- Gdy czegoś nie da się potwierdzić – zatrzymaj się i zapytaj, zamiast zgadywać.
- Nową wiedzę zdobytą podczas pracy dopisz do właściwego pliku docs/wiedza/ ze źródłem; nowe decyzje – do docs/wiedza/decyzje.md.

## Zasady projektu
- Wersja wyjściowa 1.0.0. Numeru wersji NIE zmieniaj samodzielnie – tylko na polecenie właściciela.
- Interfejs bez nazw producenta (profile „Mini4”, „4T”, „pilot USB”). W kodzie i dokumentacji nazwy dozwolone jako opis źródła.
- Interfejs i dokumentacja po polsku; polski termin pierwszy, obcy w nawiasie. Polskie cudzysłowy „…”, półpauza –, daty DD.MM.RRRR.
- Polskie treści komunikatów w interfejsie pochodzą wyłącznie z docs/wiedza/komunikaty.md. Tłumaczenia robocze są dozwolone w kodzie, ale muszą być oznaczone w katalogu (komunikaty.md) jako robocze.
- Nie kopiuj cudzego kodu ani tablic – implementuj samodzielnie, źródło podaj w docs/wiedza/zrodla.md.
- Repo prywatne; bez publikacji, GitHub Pages i wdrożeń bez polecenia.
- Przed commitem: npm test musi przechodzić.

## Architektura
- src/input/ – wejście: pilot USB (Web Serial, protokół DUML), gamepad, klawiatura; kalibracja; gimbal. Wspólny interfejs getState() → {roll, pitch, yaw, throttle, gimbal}, Mode 2.
- src/sim/ – model lotu (stały krok 120 Hz), scena three.js, kamery, HUD, app.js.
- src/profiles.js – profile BSP (dane z docs/wiedza/bsp-*.md).
- tools/rcn1_probe.py – narzędzie diagnostyczne pilota (pyserial).
- Strony: index.html (symulator), input-test.html (test wejścia).

## Polecenia
- npm run dev – serwer deweloperski (localhost = bezpieczny kontekst dla Web Serial; tylko Chrome/Edge)
- npm test – testy (vitest)
- npm run build – build produkcyjny
- python3 tools/rcn1_probe.py [--raw|--selftest] – diagnostyka pilota

## Baza wiedzy – czytaj przed zmianą danego obszaru
- docs/wiedza/bsp-4t.md, bsp-mini4.md – dane modeli
- docs/wiedza/tryby-lotu.md – tryby A/N/S i czujniki
- docs/wiedza/komunikaty.md – komunikaty kontrolera
- docs/wiedza/start-ladowanie.md – start, lądowanie, kombinacje drążków
- docs/wiedza/przepisy.md – wartości prawne
- docs/wiedza/pilot-rcn1.md – protokół i kalibracja pilota
- docs/wiedza/decyzje.md – dziennik decyzji
- docs/wiedza/zrodla.md – źródła

## Komunikacja z właścicielem
- Raport po zadaniu: co zrobione, co sprawdzone (i jak), co niesprawdzone, założenia oznaczone jako ilustracyjne, pytania.
- Polecenia do wykonania przez właściciela podawaj w blokach kodu z kontekstem: [Claude Code], [MacBook-terminal], [WebSSH].
