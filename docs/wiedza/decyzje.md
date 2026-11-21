# Dziennik decyzji

**Cel pliku:** decyzje projektowe – data, decyzja, uzasadnienie. Nowe decyzje dopisuj na końcu.

**Stan na 21.11.2026.**

| Data | Decyzja | Uzasadnienie | Źródło |
|---|---|---|---|
| 20.11.2026 | Wersja wyjściowa 1.0.0, „wersja robocza”. Numery wersji nadaje wyłącznie właściciel. | Pierwsza wersja z modułem wejścia, modelem lotu v1, sceną, kamerami, HUD i profilami. Numeracja należy do właściciela. | CHANGELOG, README, `CLAUDE.md` |
| 20.11.2026 | Interfejs bez nazw producenta: profile „Mini4” i „4T”, źródło wejścia „Pilot USB (Web Serial)”, źródło danych „specyfikacja producenta”. Nazwy producenta tylko w dokumentacji i komentarzach. | Nazwy producenta w interfejsie nie są potrzebne; w dokumentacji opisują zgodność i pochodzenie danych. | CHANGELOG, README |
| 20.11.2026 | Reset na punkt startu tymczasowo tylko przyciskiem na ekranie. | Klawisz R jest zajęty w module klawiatury (gimbal w górę, R/F). | README |
| 20.11.2026 | Gimbal domyślnie w trybie „prędkość”; tryb „kąt” jako opcja. | Kółko kamery jest samopowrotne (spoczynek 1024) – położenie kółka steruje prędkością, kąt całkowany w czasie i przycinany do zakresu z profilu. | CHANGELOG, `src/config.js` |
| do uzupełnienia | Dwa ekrany telemetrii. | Do uzupełnienia – brak zapisu w README i CHANGELOG. | polecenie właściciela, 21.11.2026 |
| 20.11.2026 | Własna implementacja CRC8/CRC16 – tablice generowane z wielomianów, bez kopiowania kodu ani tablic. | Funkcje CRC w źródle wtórnym (`main.py`, Apache 2.0) wyglądają na pochodzące z kodu na GPL v3 (dji-firmware-tools); własna implementacja unika kopiowania cudzego kodu. | CHANGELOG, README („Licencje źródeł”) |

## Źródła

- [CHANGELOG.md](../../CHANGELOG.md), [README.md](../../README.md), [CLAUDE.md](../../CLAUDE.md)
