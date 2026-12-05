# Przepisy – wartości prawne w symulatorze

**Cel pliku:** każda wartość prawna używana w symulatorze z podstawą prawną (akt, artykuł/punkt) i datą stanu prawnego. Zakres szkoleniowy symulatora: A1, A2, A3, STS-01 (STS-02 – przyszły moduł, decyzja z 21.11.2026).

**Stan na 05.12.2026** (STS-01: dwie wartości i wyjątek – sprawdzone w tekście przepisu, EUR-Lex, wersja skonsolidowana 01.05.2025; reszta – stan z 22.11.2026). Szkielet – wyłącznie odwołania; wartości i podstawy do uzupełnienia z tekstu przepisów (nie z pamięci).

## Wartości używane w symulatorze

| Wartość | Gdzie w kodzie | Podstawa prawna (akt, przepis) | Stan prawny na |
|---|---|---|---|
| 120 m nad punktem startu – półprzezroczysta płaszczyzna i ostrzeżenie w HUD | `ALT_LIMIT` w `src/sim/scene.js`, `src/sim/hud.js` | wartość 120 m: rozp. wyk. (UE) 2019/947 art. 4 ust. 1 lit. e oraz załącznik część A UAS.OPEN.010 pkt 2–3 (zm. 2020/639) – **do potwierdzenia w EUR-Lex (wersja PL)**; sposób pomiaru w kodzie (wysokość nad punktem startu) **nie odpowiada** przepisowi (odległość od najbliższego punktu powierzchni Ziemi) – niżej | do potwierdzenia |

## Kategoria otwarta – limit 120 m

Zapis przekazany przez właściciela 22.11.2026. **Status: potwierdzone w kopiach tekstu; EUR-Lex PL – do potwierdzenia.** Brzmienia niżej – z kopii tekstu (odczyt w czacie projektu 22.11.2026 (Claude w claude.ai, nie w sesji Claude Code), fragmenty wyników wyszukiwania), nie z EUR-Lex.

| Element | Treść | Podstawa |
|---|---|---|
| Limit | lot w kategorii otwartej w odległości **do 120 m od najbliższego punktu powierzchni Ziemi** | rozp. wyk. (UE) 2019/947 art. 4 ust. 1 lit. e oraz załącznik część A UAS.OPEN.010 pkt 2–3 (zm. 2020/639) |
| Sposób pomiaru | **odległość geometryczna** do najbliższego punktu powierzchni Ziemi – nie wysokość pionowa nad punktem startu ani pod dronem (istotne na zboczach). GM1 (kopia UK CAA, odczyt 22.11.2026): „not a 'vertical height', but a geometric distance” | jw.; GM1 UAS.OPEN.010 |
| Wyjątek – przepis | przeszkoda sztuczna wyższa niż 105 m – lot do 15 m ponad nią, w odległości poziomej do 50 m od niej. UAS.OPEN.010 pkt 3 (wg właściciela): „at the request of the entity responsible for the obstacle” (**na wniosek** podmiotu odpowiedzialnego) | UAS.OPEN.010 pkt 3; polskie brzmienie – do potwierdzenia w EUR-Lex |
| Brzmienie – art. 4 ust. 1 lit. e (kopia UK, EN) | „during flight, the unmanned aircraft is maintained within 120 metres from the closest point of the surface of the earth, except when overflying an obstacle, as specified in Part A of the Annex” | kopia UK (legislation.gov.uk); ULC powołuje art. 4 ust. 1 lit. e; status: potwierdzone w kopiach tekstu; EUR-Lex PL – do potwierdzenia |
| Brzmienie – UAS.OPEN.010 pkt 3 (polska kopia załącznika) | „w odległości 50 metrów w poziomie od sztucznej przeszkody o wysokości przekraczającej 105 metrów maksymalną wysokość operacji (...) można zwiększyć o maksymalnie 15 metrów powyżej wysokości przeszkody na wniosek podmiotu odpowiedzialnego za przeszkodę” | polska kopia załącznika (źródło wtórne); EN: „taller than 105 metres”, „at the request” (Transportstyrelsen, kopia UK); status: potwierdzone w kopiach tekstu; EUR-Lex PL – do potwierdzenia |
| Wyjątek – GM | podmiot odpowiedzialny za przeszkodę musi **wyraźnie udzielić zgody** operatorowi na lot w pobliżu przeszkody (odczyt GM1 w kopii UK CAA, 22.11.2026) | GM1 UAS.OPEN.010 |

Wyjaśnienie właściciela (22.11.2026) – sposób stosowania limitu, przykłady dydaktyczne (nie brzmienie przepisu):
1. **Odległość od najbliższego punktu powierzchni Ziemi.** W każdym momencie lotu dron nie może być dalej niż 120 m w linii prostej od terenu bezpośrednio pod nim albo najbliżej niego (np. przy zboczu).
2. **Lot pod górę.** Po starcie u podnóża wzgórza można wznosić się razem z terenem, jeśli w każdym punkcie odległość od gruntu pod dronem wynosi najwyżej 120 m.
3. **Lot nad doliną lub ze szczytu.** Po starcie ze szczytu i przelocie nad doliną trzeba obniżyć lot, aby odległość od dna doliny nie przekroczyła 120 m. Wysokość względem punktu startu na kontrolerze jest wtedy ujemna.
4. **Przelot nad przeszkodą (wyjątek).** W odległości poziomej do 50 m od sztucznej przeszkody wyższej niż 105 m (np. maszt) można wznieść się do 15 m ponad wysokość przeszkody. Dwa dokumenty, oba poprawne: przepis – „na wniosek” podmiotu odpowiedzialnego; GM1 – podmiot musi wyraźnie udzielić zgody operatorowi (tabela wyżej).

Terminologia (decyzja z 22.11.2026): **AGL** w całej dokumentacji = wysokość w pionie nad terenem pod dronem. Limit 120 m to **odległość od najbliższego punktu powierzchni Ziemi** – nie AGL.

Źródła (stan – [zrodla.md](zrodla.md)):
- EASA – FAQ: <https://www.easa.europa.eu/en/faq/116465> – fragmenty odczytane przez Claude 22.11.2026 (streszczenie strony, nie dosłownie); pełny tekst do potwierdzenia w EUR-Lex (wersja PL). W streszczeniu: przy zboczu liczy się najbliższy punkt terenu, więc nad doliną można być wyżej niż 120 m nad jej dnem, jeśli zbocze jest bliżej; próg 120 m dla przeszkody w streszczeniu to **uproszczenie strony FAQ, nie brzmienie przepisu** (przepis: 105 m – kopie tekstu niżej).
- GM1 UAS.OPEN.010 (kopia UK CAA) – odczytane przez Claude 22.11.2026 (pełna strona); pełny tekst do potwierdzenia w EUR-Lex (wersja PL). Strona nie podaje progu 105 m ani odległości 50 m (odsyła do UAS.OPEN.010 pkt 3): <https://regulatorylibrary.caa.co.uk/2019-947/Content/AMC-GM/GM1%20UAS%20OPEN%20010%20General%20Provisions.htm>

Kopie tekstu przepisu – odczyt w czacie projektu 22.11.2026 (Claude w claude.ai, nie w sesji Claude Code), fragmenty wyników wyszukiwania (nie odczyt w sesji Claude Code):
- Art. 4 ust. 1 lit. e – kopia UK: <https://legislation.gov.uk/eur/2019/947/article/4/data.pdf>
- ULC – dokument powołujący art. 4 ust. 1 lit. e: <https://ulc.gov.pl/_download/Drony/STS/Loty_AGRO_odst%C4%99pstwo.pdf>
- UAS.OPEN.010 pkt 3 – polska kopia załącznika (źródło wtórne): <https://motorola-global-portal-de.geoforum.pl/upload/files/pliki/ke-uav-zalacznik.pdf>
- UAS.OPEN.010 pkt 3 – Transportstyrelsen (urząd lotnictwa Szwecji): <https://transportstyrelsen.se/en/aviation/aircraft/drones-unmanned-aircraft/guide-to-uas-operations-in-sweden/close-to-or-above-obstacle>
- Załącznik część A – kopia UK (wersja z 24.05.2019): <https://legislation.gov.uk/eur/2019/947/annex/part/A/2019-05-24/data.pdf>

Rozbieżność z kodem 1.0.0: stała `ALT_LIMIT` (120 m) jest porównywana z wysokością nad punktem startu. Wartości w kodzie nie zmieniano. Wymaganie liczenia odległości do najbliższego punktu terenu – [../architektura-fizyki.md](../architektura-fizyki.md), sekcja 7.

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
| STS-01 | prędkość względem ziemi **< 5 m/s** dla BSP bez uwięzi; **maks. 120 m** od najbliższego punktu powierzchni Ziemi – sekcja „STS-01” niżej; pozostałe wymagania – do uzupełnienia | rozp. wyk. (UE) 2019/947, dodatek 1: UAS.STS-01.020 pkt 1 lit. d, UAS.STS-01.010 pkt 1 | 01.05.2025 (wersja skonsolidowana; odczyt 05.12.2026) |
| STS-02 | poza zakresem (przyszły moduł) | | |

## STS-01 – wartości używane w P17

| Wartość | Podstawa | Użycie w symulatorze | Stan prawny na |
|---|---|---|---|
| prędkość względem ziemi **mniejsza niż 5 m/s** w przypadku wolnych (bez uwięzi) BSP | rozp. wyk. (UE) 2019/947, dodatek 1, UAS.STS-01.020 pkt 1 lit. d | ocena P17, kryterium 6, tylko w kategorii szczególnej (tylko pomiar) | 01.05.2025 (odczyt 05.12.2026) |
| BSP w czasie lotu w odległości **120 m od najbliższego punktu powierzchni Ziemi** (pomiar dostosowuje się do cech terenu) | jw., UAS.STS-01.010 pkt 1 | ocena P17, kryterium 6 (tylko pomiar) | 01.05.2025 (odczyt 05.12.2026) |
| wyjątek: przy przeszkodzie wyższej niż **105 m** (w odległości **50 m** w poziomie od niej), na wniosek podmiotu odpowiedzialnego za przeszkodę – do **15 m ponad nią** | jw., UAS.STS-01.010 pkt 2 | **nieużywane w kodzie** (informacja; obszary ćwiczeń symulatora nie mają takich przeszkód) | 01.05.2025 (odczyt 05.12.2026) |

**Status odczytu: sprawdzone w tekście przepisu (05.12.2026).** Odczyt w czacie projektu 05.12.2026 (we wbudowanej przeglądarce, nie w sesji Claude Code): rozp. wyk. (UE) 2019/947, wersja skonsolidowana 01.05.2025, polska, EUR-Lex – <https://eur-lex.europa.eu/eli/reg_impl/2019/947/2025-05-01/pol>; brzmienie w tabeli – streszczenie odczytu (UAS.STS-01.010 pkt 1 i 2, UAS.STS-01.020 pkt 1 lit. d), nie cytat. Zamyka ryzyko R6 planu P17 i otwartą kwestię z 05.12.2026 ([decyzje.md](decyzje.md)). Pozostałych wymagań STS-01 nie wpisano.

Poprzedni status (05.12.2026, przed sprawdzeniem): „z czatu projektu, nie zweryfikowany dosłownie” – odczyt asystenta w czacie projektu 05.12.2026, ze źródła: EASA Easy Access Rules for Unmanned Aircraft Systems, <https://www.easa.europa.eu/en/document-library/easy-access-rules/online-publications/easy-access-rules-unmanned-aircraft-systems?page=8>. Próba weryfikacji w sesji Claude Code 05.12.2026: strona (nagłówek „Revision from June 2026”) zawiera spis treści STS-01; strony punktów dały tylko streszczenie narzędzia, nie dosłowny tekst (streszczenie zgodne z obiema wartościami; limit prędkości wskazuje w lit. d punktu UAS.STS-01.020(1)); EUR-Lex – pusta odpowiedź (HTTP 202). Do potwierdzenia w EUR-Lex. Pozostałych wymagań STS-01 nie wpisano.

## Akty prawne do przeanalizowania

Odwołania – treść nie była jeszcze analizowana pod kątem wartości dla symulatora. Tytuły stron EUR-Lex sprawdzone 21.11.2026.

- Rozporządzenie wykonawcze Komisji (UE) 2019/947 w sprawie przepisów i procedur dotyczących eksploatacji bezzałogowych statków powietrznych – <https://eur-lex.europa.eu/eli/reg_impl/2019/947/oj>
- Rozporządzenie delegowane Komisji (UE) 2019/945 w sprawie bezzałogowych systemów powietrznych oraz operatorów bezzałogowych systemów powietrznych z państw trzecich – <https://eur-lex.europa.eu/eli/reg_del/2019/945/oj>
- Zmiany tych aktów, AMC/GM EASA, przepisy krajowe (Dz.U., Dz. Urz. ULC), wytyczne ULC/PAŻP – do uzupełnienia.

## Źródła

Jak wyżej. Pełna lista: [zrodla.md](zrodla.md).
