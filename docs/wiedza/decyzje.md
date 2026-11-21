# Dziennik decyzji

**Cel pliku:** decyzje projektowe – data, decyzja, uzasadnienie. Nowe decyzje dopisuj na końcu.

**Stan na 21.11.2026.**

| Data | Decyzja | Uzasadnienie | Źródło |
|---|---|---|---|
| 20.11.2026 | Wersja wyjściowa 1.0.0, „wersja robocza”. Numery wersji nadaje wyłącznie właściciel. | Pierwsza wersja z modułem wejścia, modelem lotu v1, sceną, kamerami, HUD i profilami. Numeracja należy do właściciela. | CHANGELOG, README, `CLAUDE.md` |
| 20.11.2026 | Interfejs bez nazw producenta: profile „Mini4” i „4T”, źródło wejścia „Pilot USB (Web Serial)”, źródło danych „specyfikacja producenta”. Nazwy producenta tylko w dokumentacji i komentarzach. | Nazwy producenta w interfejsie nie są potrzebne; w dokumentacji opisują zgodność i pochodzenie danych. | CHANGELOG, README |
| 20.11.2026 | Reset na punkt startu tymczasowo tylko przyciskiem na ekranie. | Klawisz R jest zajęty w module klawiatury (gimbal w górę, R/F). | README |
| 20.11.2026 | Gimbal domyślnie w trybie „prędkość”; tryb „kąt” jako opcja. | Kółko kamery jest samopowrotne (spoczynek 1024) – położenie kółka steruje prędkością, kąt całkowany w czasie i przycinany do zakresu z profilu. | CHANGELOG, `src/config.js` |
| 20.11.2026 | Własna implementacja CRC8/CRC16 – tablice generowane z wielomianów, bez kopiowania kodu ani tablic. | Funkcje CRC w źródle wtórnym (`main.py`, Apache 2.0) wyglądają na pochodzące z kodu na GPL v3 (dji-firmware-tools); własna implementacja unika kopiowania cudzego kodu. | CHANGELOG, README („Licencje źródeł”) |
| 21.11.2026 | Fizyczny pilot USB obsługuje wyłącznie drążki (Mode 2), gimbal i zoom (sposób sterowania zoomem – do ustalenia). Pozostałe elementy docelowego kontrolera „4T” (przełącznik F/N/S, RTH, pauza lotu, nagrywanie, migawka, ustawienia, komunikaty) są symulowane na ekranie. Odwzorowanie funkcjonalne, własny wygląd, bez nazw i grafiki producenta. | Pilot USB nie ma wszystkich elementów kontrolera „4T”; liczy się funkcja, nie wygląd. | polecenie właściciela, 21.11.2026 |
| 21.11.2026 | Tryby „4T”: F / N / S jak w instrukcji producenta. Pozycja F do wyboru w ustawieniach symulatora: T (niska prędkość) albo A (ATTI); **domyślnie A**. Zastępuje tryby C / N / S z wersji 1.0.0 (kod jeszcze niezmieniony). | Zgodność z instrukcją ([tryby-lotu.md](tryby-lotu.md)); ATTI jako ćwiczenie. Domyślne A to decyzja dla symulatora – ustawienie domyślne w dronie nie jest znane (brak w instrukcji). | polecenie właściciela, 21.11.2026 |
| 21.11.2026 | Ekran telemetrii zależny od **modelu** drona, nie od kategorii lotu – pilot sam musi wiedzieć, w jakiej kategorii lata. Na razie prace wyłącznie nad ekranem „4T”; w przyszłości dwa lub więcej ekranów. Zastępuje wpis z 21.11.2026 o ekranach telemetrii. | Każdy model ma własny ekran; wiedza o kategorii należy do pilota, nie do interfejsu. | polecenie właściciela, 21.11.2026 |
| 21.11.2026 | Zakres etapu „fizyka 4T”: wiatr (stały + podmuchy); unikanie przeszkód w N; pełne lądowanie (kombinacja drążków, efekt przypowierzchniowy, ochrona przy lądowaniu, twarde lądowanie / rozbicie); bateria (progi ustawialne, temperatura); RTH; akcje przy niskiej baterii i utracie sygnału (RTH / zawis / lądowanie); przycisk „wymiana baterii” dostępny tylko po wylądowaniu z rozładowaną baterią. | Zakres kolejnego etapu. Wartości i zachowania – wyłącznie ze źródeł w docs/wiedza/; czego brak, oznaczone „do uzupełnienia” albo `ilustracyjne`. | polecenie właściciela, 21.11.2026 |
| 21.11.2026 | Komunikaty w interfejsie symulatora po polsku. | Interfejs po polsku; oryginalne brzmienie (EN) tylko w [komunikaty.md](komunikaty.md) jako źródło. | polecenie właściciela, 21.11.2026 |
| 21.11.2026 | Panel instruktora (wywoływanie awarii) – nowa funkcjonalność systemu. Symulator przyjmuje awarie jako zdarzenia zewnętrzne. | Rozdzielenie symulatora od sterowania scenariuszem szkoleniowym. | polecenie właściciela, 21.11.2026 |

## Otwarte kwestie

| Data | Kwestia | Gdzie | Stan |
|---|---|---|---|
| 21.11.2026 | Kombinacje drążków (uruchomienie i zatrzymanie silników): opis na podstawie rysunków w instrukcji (s. 22), nie tekstu – do weryfikacji na zestawie 4T. | [start-ladowanie.md](start-ladowanie.md) | otwarte |
| 21.11.2026 | Polskie treści komunikatów: tłumaczenia robocze (Claude Code) do zatwierdzenia przez właściciela. | [komunikaty.md](komunikaty.md) | otwarte |

## Źródła

- [CHANGELOG.md](../../CHANGELOG.md), [README.md](../../README.md), [CLAUDE.md](../../CLAUDE.md)
