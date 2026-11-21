# Przepisy – wartości prawne w symulatorze

**Cel pliku:** każda wartość prawna używana w symulatorze z podstawą prawną (akt, artykuł/punkt) i datą stanu prawnego. Zakres szkoleniowy symulatora: A1, A2, A3, STS-01 (STS-02 – przyszły moduł, decyzja z 21.11.2026).

**Stan na 21.11.2026.** Szkielet – wyłącznie odwołania; wartości i podstawy do uzupełnienia z tekstu przepisów (nie z pamięci).

## Wartości używane w symulatorze

| Wartość | Gdzie w kodzie | Podstawa prawna (akt, przepis) | Stan prawny na |
|---|---|---|---|
| 120 m nad punktem startu – półprzezroczysta płaszczyzna i ostrzeżenie w HUD | `ALT_LIMIT` w `src/sim/scene.js`, `src/sim/hud.js` | do uzupełnienia | do uzupełnienia |

## Wartości producenta związane z przepisami – do zbadania

Nie są wartościami prawnymi; podstawa prawna do ustalenia z tekstu przepisów.

| Wartość producenta | Źródło | Podstawa prawna | Stan prawny na |
|---|---|---|---|
| „4T” w UE: pozycja F (T-mode) = tryb niskiej prędkości, maks. 2,8 m/s poziomo | instrukcja Matrice 4, v1.0 2025.01, s. 25 ([tryby-lotu.md](tryby-lotu.md)) | do uzupełnienia | do uzupełnienia |
| „4T”: klasa UAS **C2**; MTOM 1430 g (deklaracja C2) | instrukcja, s. 101 ([bsp-4t.md](bsp-4t.md)) | do uzupełnienia (wymagania klasy C2) | do uzupełnienia |
| „4T + zestaw C5”: spadochron (FTS), +185 g, klasa C5 | źródło wtórne: oferta megadron.pl, przekazana przez właściciela 21.11.2026 ([bsp-4t.md](bsp-4t.md)) | C5 – rozporządzenie delegowane (UE) 2019/945, część 16 – **do sprawdzenia w EUR-Lex** | do uzupełnienia |
| „4T”: bezpośredni zdalny identyfikator (Direct Remote ID) przez Wi-Fi Beacon; numer rejestracyjny operatora wgrywany w aplikacji | instrukcja, s. 103 | do uzupełnienia | do uzupełnienia |
| „4T”: dane stref geograficznych UE (UGZ) aktualizowane przez pilota; dron nie obsługuje wysokości AGL ani AMSL – wysokość H od punktu startu jako przybliżenie | instrukcja, s. 103–104 | do uzupełnienia | do uzupełnienia |

## Do potwierdzenia w tekście przepisów

Odwołania przekazane przez właściciela 21.11.2026 – brzmienia nie wpisano (nie z pamięci); do potwierdzenia w EUR-Lex.

| Temat | Odwołanie | Stan |
|---|---|---|
| System zakończenia lotu (FTS) – klasa C6 | 2019/945, załącznik, część 17, pkt 5 | do potwierdzenia w EUR-Lex |
| Wymagania klasy C5 | 2019/945, załącznik, część 16 | do sprawdzenia w EUR-Lex |

Profil „4T + zestaw C5” – w symulatorze dostępny tylko w kategorii szczególnej (decyzja z 21.11.2026) – **do potwierdzenia** w tekście przepisów.

Strefy geograficzne: PAŻP nie publikuje stref do pobrania (ED-269) – dane z dronemap.pansa.pl nie są pobierane automatycznie; strefy w symulatorze to „dane szkoleniowe, nie do planowania lotów” (uzupełniane ręcznie przez właściciela).

Zakres symulatora: A1, A2, A3, STS-01; STS-02 – przyszły moduł.

Zasada symulatora (decyzja z 21.11.2026): dron **nie wymusza przepisów**; kategoria lotu (otwarta / szczególna) wybierana przy rozpoczęciu ćwiczenia służy tylko do doboru sytuacji awaryjnych i nie jest widoczna w telemetrii.

## Kategorie i podkategorie (zakres kursu)

| Kategoria / scenariusz | Wymagania istotne dla symulatora | Podstawa prawna | Stan prawny na |
|---|---|---|---|
| A1 | do uzupełnienia | do uzupełnienia | |
| A2 | do uzupełnienia | do uzupełnienia | |
| A3 | do uzupełnienia | do uzupełnienia | |
| STS-01 | do uzupełnienia | do uzupełnienia | |
| STS-02 | poza zakresem (przyszły moduł) | | |

## Akty prawne do przeanalizowania

Odwołania – treść nie była jeszcze analizowana pod kątem wartości dla symulatora. Tytuły stron EUR-Lex sprawdzone 21.11.2026.

- Rozporządzenie wykonawcze Komisji (UE) 2019/947 w sprawie przepisów i procedur dotyczących eksploatacji bezzałogowych statków powietrznych – <https://eur-lex.europa.eu/eli/reg_impl/2019/947/oj>
- Rozporządzenie delegowane Komisji (UE) 2019/945 w sprawie bezzałogowych systemów powietrznych oraz operatorów bezzałogowych systemów powietrznych z państw trzecich – <https://eur-lex.europa.eu/eli/reg_del/2019/945/oj>
- Zmiany tych aktów, AMC/GM EASA, przepisy krajowe (Dz.U., Dz. Urz. ULC), wytyczne ULC/PAŻP – do uzupełnienia.

## Źródła

Jak wyżej. Pełna lista: [zrodla.md](zrodla.md).
