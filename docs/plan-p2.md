# Plan P2 – makieta interfejsu

Plan jest gotowy; żadnych plików nie zmieniałem i nie robiłem commita. Najważniejsze znalezisko: osobne ekrany telemetrii dla kategorii otwartej i szczególnej są sprzeczne z dwiema decyzjami z 21.11.2026 (pytanie 1). W planie uwzględniłem też panel instruktora, który §9 zalicza do P2, choć polecenie go nie wymienia.

## a) Obecny interfejs

| Element | Plik / funkcja | Co zostaje / co się zmienia |
|---|---|---|
| Scena 3D (canvas `#view`) | `index.html:11`, `src/sim/app.js` (`createWorld`, `frame`) | zostaje; w makiecie tylko zaślepka |
| HUD: ALT, DIST, H.SPD, V.SPD, kurs, GIMBAL, TRYB (Cine/Normal/Sport), PROFIL, KAMERA, STAN, ostrzeżenie „> 120 m nad startem”, informacja o braku danych trybu | `src/sim/hud.js` (`Hud.update`) | w P2 bez zmian; w makiecie zastępuje go ekran telemetrii 4T (podłączenie w P3/P12) |
| Panel boczny: źródło wejścia, Połącz/Ponownie/Rozłącz | `index.html:19–33`, `app.js` (`renderInput`) | zostaje; w makiecie wybór kontrolera na ekranie ćwiczenia |
| Profil, „z akcesoriami”, tabela danych technicznych | `index.html:35–41`, `app.js` (`setProfile`, `renderSpec`) | zastąpi go wybór profilu filtrowany kategorią (P3) |
| Tryb C/N/S (przyciski i klawisze 1/2/3) | `index.html:43–49`, `app.js:189, 285` | zmienia się na F/N/S w P3 |
| Kamera (przycisk, klawisz C) | `app.js` (`nextCamera`) | zostaje |
| Gimbal „prędkość”/„kąt” | `app.js` (`setGimbalMode`) | zostaje (ustawienie symulatora) |
| Parametry ilustracyjne | `app.js` (`renderParams`) | zostaje jako panel deweloperski |
| Reset na punkt startu | `app.js:263` | zostaje |
| Podpowiedzi „throttle/yaw/pitch/roll” | `app.js:105` (`HINTS`) | narusza zasadę „polski termin pierwszy” – poprawka przy P3 (pyt. 11) |

## b) Ekrany i przejścia

```
[1 Wybór ćwiczenia] → [2 Strefy przed lotem] → [3 Lot] → [4 Omówienie]
                           (Start dopiero po „Sprawdziłem strefy”)
[5 Panel instruktora] – osobna karta, równolegle z ekranem 3
```

**1 – Wybór ćwiczenia**
```
┌───────────────────────────────────────────────┐
│ Nowe ćwiczenie                                │
│ Kategoria lotu:  (•) otwarta  ( ) szczególna  │
│ Profil:  [4T ▾]  – niedostępne wyszarzone     │
│          z przyczyną („tylko kat. otwarta”)   │
│ Obszar:  [Obszar 1 – Przybysławice ▾]         │
│          [Obszar testowy 1×1 km]              │
│ Kontroler: [klawiatura ▾]                     │
│ [ ] Samokształcenie (sytuacja w ukrytym       │
│     momencie)                                 │
│                                  [Dalej →]    │
└───────────────────────────────────────────────┘
```

**2 – Strefy przed lotem**
```
┌───────────────────────────────┬───────────────────────────┐
│  MAPA (atrapa)                │ Strefy w obszarze 1       │
│  kwadrat 2,5 × 2,5 km,        │ • CTR EPKK                │
│  punkt odniesienia,           │ • KK RPA52 (granice do    │
│  „granice stref do            │   uzupełnienia) → szczegóły│
│   uzupełnienia”               │ • EPKKRMZ (RMZ)           │
│                               │ • NAVIGATION WARNING …    │
│                               │ Procedura KK RPA52        │
│                               │ Warunki dla Twojej kat.   │
├───────────────────────────────┴───────────────────────────┤
│ DANE SZKOLENIOWE, NIE DO PLANOWANIA LOTÓW · stan na …     │
│ Pytania przed lotem (atrapa)  [ ] Sprawdziłem strefy      │
│                             [← Wstecz]  [Start lotu →]    │
│ Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa …   │
└───────────────────────────────────────────────────────────┘
```

**3 – Lot (ekran kontrolera 4T + telemetria)**
```
┌──────────────────────────────────────────────────────────────┐
│ [pasek stanu: tryb · GNSS · sygnał · bateria % · ostrzeżenia]│
│ ┌──────────────────────────────────────────┐ ┌────────────┐ │
│ │          WIDOK KAMERY (zaślepka)         │ │ F  N  S    │ │
│ │                    [komunikaty PL]       │ │ [RTH]      │ │
│ │                                          │ │ [Pauza]    │ │
│ │  wskaźnik przeszkód (atrapa)             │ │ zoom ▭▭▭   │ │
│ └──────────────────────────────────────────┘ │ ● nagr.    │ │
│ H … m   D … m   prędk. poz. / pion.   kurs   │ ◎ migawka  │ │
│ bateria … % · … V · pozostało … min          │ [Ustawienia]│ │
│ Źródło danych: GUGiK, … (obszar 1)           └────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

**4 – Omówienie (miejsce, P14)**
```
┌────────────────────────────────────────────┐
│ Oś czasu (zdarzenia, polecenia, komunikaty)│
│ Ślad lotu: wysokość · prędkość · bateria   │
│ Sytuacje: czas do reakcji pilota           │
│ Zachowania ILUSTRACYJNE w tym locie        │
│ (atrapa – logika w P14)                    │
└────────────────────────────────────────────┘
```

**5 – Panel instruktora (atrapa, P13)**
```
┌──────────────────┬─────────────────────────┐
│ Kategoria, profil│ Katalog sytuacji        │
│ Stan drona,      │ (niedostępne wyszarzone │
│ czujniki, bateria│  z przyczyną)           │
│ Komunikaty       │ Polecenia pojedyncze    │
│ Dziennik         │                         │
└──────────────────┴─────────────────────────┘
```

## c) Elementy – źródło danych, atrapa, krok P

Każdy element w P2 jest atrapą.

| Element | Co pokazuje | Skąd dane | Logika w kroku |
|---|---|---|---|
| Kategoria lotu | otwarta / szczególna (sama grupa) | decyzje.md 21.11 | P3 (bramka profili), P14 (sytuacje) |
| Filtr profili | „Mini4” – tylko otwarta; „4T + zestaw C5” – tylko szczególna; „4T” – obie | decyzje.md, §2.3 | P3 |
| Przełącznik F/N/S | pozycje trybów; F = T albo A | tryby-lotu.md (instr. s. 25) | P3, P8 |
| RTH, pauza lotu | przyciski | tryby-lotu.md (s. 10, 39) | P11 |
| Zoom | suwak (oś) | decyzje.md (zoom to oś) | P4 |
| Nagrywanie, migawka | przyciski | bsp-4t.md (s. 10–11) | brak w planie |
| Telemetria H, D, prędkości, kurs | H względem punktu startu | instr. s. 103–104 (przepisy.md) | P3 / P12 |
| Bateria %, V, pozostały czas | wskaźniki | bsp-4t.md (s. 59); progi ILUSTRACYJNE | P10 |
| GNSS 0–5, sygnał łącza | ikony | skala 0–5 ILUSTRACYJNE (decyzje.md) | P6 / P7 |
| Wskaźnik przeszkód | atrapa (ostrzeganie / hamowanie) | tryby-lotu.md (s. 60) | P11 |
| Pasek ostrzeżeń | nowe ostrzeżenie miga, aż pilot je otworzy | komunikaty.md (s. 58) | P12 |

**Ekran kontrolera 4T.** Odwzorowuje funkcje kontrolera, ma własny układ i nie używa nazw, logotypów ani grafiki producenta. W interfejsie pojawiają się tylko profile „4T” i „Mini4”. Nazwy ustawień zapisuję po polsku, a angielskie podaję w nawiasie, np. „Akcja omijania przeszkód (Obstacle Avoidance Action)”.

**Telemetria w dwóch wariantach (otwarta / szczególna) jest sprzeczna z dwiema decyzjami:**
- z 21.11: „ekran telemetrii zależny od modelu, nie od kategorii – pilot sam musi wiedzieć, w jakiej kategorii lata”,
- „kategoria lotu niewidoczna w telemetrii”.

Do tego STS-02 jest poza zakresem symulatora. Szczegóły w pytaniu 1.

**Panel ustawień:**

| Ustawienie | Zakres | Domyślnie | Źródło |
|---|---|---|---|
| Pozycja F | T / A | A | decyzje.md (domyślne w dronie – brak w instrukcji) |
| Wiele trybów lotu (Multiple Flight Modes) | wł. / wył. | ILUSTRACYJNE | s. 25–26 |
| Próg niski / krytyczny baterii | ILUSTRACYJNE | ILUSTRACYJNE | bsp-4t.md – brak w źródłach, do sprawdzenia w aplikacji |
| Akcja po utracie sygnału | RTH / Zawis / Lądowanie | pyt. 5 | RTH – s. 40; Zawis i Lądowanie – decyzja, ILUSTRACYJNE |
| Wysokość RTH | zakres – brak w instrukcji | 100 m | s. 37 |
| Rodzaj RTH | Optymalny / Zadany; „Lądowanie bezpośrednie” (Direct Landing) | pyt. 5 | s. 42–43 |
| Maks. wysokość i odległość | ILUSTRACYJNE | ILUSTRACYJNE | tryby-lotu.md – brak domyślnych |
| Akcja omijania przeszkód | omijanie / hamowanie / wył. | ILUSTRACYJNE | s. 45 |

Każde pole bez źródła dostaje znacznik „ILUSTRACYJNE – do sprawdzenia w aplikacji”. Uwaga: **listy „Do sprawdzenia w aplikacji na zestawie 4T” nie ma w dokumentacji** – są tylko rozproszone wpisy (pyt. 3).

**Mapa stref (obszar 1).** Tylko atrapa: kwadrat 2,5 × 2,5 km i punkt odniesienia, bez pobierania danych GUGiK. Lista stref i warunki KK RPA52 pochodzą ze strefy-szkoleniowe.md. Napis „dane szkoleniowe, nie do planowania lotów” jest widoczny zawsze, a przy każdej strefie widnieje „granice do uzupełnienia”.

**Napis GUGiK.** Na ekranach 2 i 3 dla obszaru 1, w dokładnym brzmieniu z decyzji. Lata i data pobrania pozostają jako „RRRR” / „DD.MM.RRRR” ze znacznikiem „atrapa”, bo danych jeszcze nie pobrano (pyt. 4).

**Komunikaty.** Treści wyłącznie z komunikaty.md (np. „Osiągnięto maksymalną wysokość lotu.”, „Niski poziom baterii – powrót”), ze statusem „tłumaczenie robocze”. Brakujące komunikaty (np. o utracie sygnału) są oznaczone „do uzupełnienia”.

## d) Forma makiety

| | Wariant A: osobna strona `makieta-p2.html` (+ `src/makieta/`) | Wariant B: tryb w obecnej aplikacji (`?makieta=1`) |
|---|---|---|
| Zalety | zero ryzyka dla `app.js` i działającego symulatora; łatwo pokazać i odrzucić; czyste przejście do P3 | widać prawdziwą scenę 3D pod telemetrią |
| Wady | widok kamery to zaślepka; w P3 ekrany trzeba przenieść | zmiany w `app.js` i `index.html` przed P3; miesza atrapy z działającym interfejsem; ryzyko regresji, której ręczny test nie wyłapie |

Rekomendacja: **wariant A**. Strona dostaje wpis w `vite.config.js` i korzysta ze zmiennych kolorów z `sim.css`. Rdzeń `src/sim/core/` ani fizyka nie są podłączane.

## e) Styl i słownik skrótów

Obowiązują polskie cudzysłowy „…”, półpauza –, daty DD.MM.RRRR i polski termin pierwszy. Skróty, które pojawią się w interfejsie (do słownika):
- tryby i funkcje: RTH, GNSS, ATTI (A), F/N/S/T,
- wysokości i strefy: AGL, AMSL, CTR, RMZ, RPA, DRA-RH,
- loty i przepisy: VLOS, BVLOS, MTOM, A1/A2/A3, STS-01, FTS, UAS, C2/C5,
- nazwy własne: FIR EPWW, EPKK,
- polskie: NMT, NMPT, GUGiK, PAŻP.

Obecne etykiety HUD (ALT, DIST, H.SPD, V.SPD, GIMBAL) proponuję w makiecie zastąpić polskimi (pyt. 8).

## f) Testy automatyczne

Bez nowych zależności, tylko tekst plików i czyste moduły danych, więc obecne 97/97 zostaje zielone. Nowy `test/makieta.test.js` sprawdzi:
1. **Napis GUGiK:** obecny w dokładnym brzmieniu.
2. **Brak nazw producenta w interfejsie:** w `makieta-p2.html`, `index.html` i tekstach UI w `src/makieta/` nie ma DJI, Matrice, Mavic, „Mini 4 Pro”, „Pilot 2”, „RC Plus”, „RC-N1” ani „Enterprise”; komentarze w kodzie są pomijane.
3. **Komunikaty tylko z katalogu:** każda polska treść komunikatu w makiecie występuje w komunikaty.md.
4. **Napis o strefach:** „dane szkoleniowe, nie do planowania lotów” obecny na ekranie stref.
5. **Dostępność profili:** macierz zgodna z decyzjami (czysta funkcja).
6. **Pola bez źródła:** każde ma znacznik ILUSTRACYJNE.
7. **Typografia:** brak prostych cudzysłowów w tekstach UI.

## g) docs/test-reczny.md po P2

Nowa sekcja „Makieta P2” (adres `/makieta-p2.html`) z krokami:
1. **Wybór ćwiczenia:** zmiana kategorii wyszarza profile z przyczyną.
2. **Strefy:** napis o danych szkoleniowych i napis GUGiK są widoczne; „Start” odblokowuje się dopiero po „Sprawdziłem strefy”.
3. **Lot:** wszystkie przyciski kontrolera są widoczne i każdy pokazuje „atrapa – logika w Pn”.
4. **Ustawienia:** wartości domyślne i znaczniki ILUSTRACYJNE.
5. **Komunikaty:** pokazane ze statusem.
6. **Omówienie i panel instruktora:** zaślepki.
7. **Nazwy producenta:** nigdzie ich nie ma.

Doda też wiersz P2 w tabeli „Nowe do sprawdzenia po krokach P”.

## h) Czego P2 nie robi

- fizyki ani rdzenia P1,
- trybów F/N/S w modelu lotu,
- danych GUGiK i prawdziwej mapy,
- granic stref,
- transportu do panelu instruktora,
- zmian w `app.js` (przy wariancie A), w `src/input/` i Web Serial,
- logiki sytuacji awaryjnych i oceny,
- STS-02,
- zmiany numeru wersji.

## i) Pytania (z rekomendacjami)

1. **Telemetria wg kategorii** jest sprzeczna z decyzjami z 21.11 („ekran zależny od modelu”, „kategoria niewidoczna w telemetrii”), a STS-02 jest poza zakresem. Rekomendacja: jeden ekran telemetrii „4T”; kategoria tylko na ekranie wyboru ćwiczenia i w panelu instruktora. Jeśli różnice mają jednak być – jakie konkretnie?
2. **Panel instruktora w P2** – §9 go obejmuje, polecenie nie wymienia. Rekomendacja: tak, prosta atrapa w makiecie.
3. **Lista „Do sprawdzenia w aplikacji na zestawie 4T” nie istnieje.** Rekomendacja: utworzyć ją w P2 jako sekcję w bsp-4t.md, zbierając rozproszone wpisy: progi baterii, limity, tryb T, zakres gimbala, zakres wysokości RTH, odległości przeszkód, opcje akcji po utracie sygnału, ścieżki w menu.
4. **Napis GUGiK na obszarze testowym 1×1 km**, który nie ma danych GUGiK – decyzja mówi „zawsze”. Rekomendacja: na obszarze testowym napis „Obszar testowy – bez danych GUGiK”; na obszarze 1 pełny napis z „RRRR” jako atrapa.
5. **Domyślne ustawienia bez źródła.** Rekomendacja: akcja po utracie sygnału = RTH (jedyna opisana w instrukcji); rodzaj RTH = Zadany (zachowanie w pełni opisane tabelami) – oba oznaczone ILUSTRACYJNE.
6. **Forma makiety.** Rekomendacja: wariant A (osobna strona).
7. **Odległość od najbliższego punktu terenu** (§7) na ekranie pilota? Rekomendacja: nie – dron pokazuje H względem startu (s. 103–104); odległość od terenu tylko w omówieniu i panelu instruktora.
8. **Etykiety telemetrii.** Rekomendacja: polskie nazwy w pierwszej kolejności, a skróty H i D jak w aplikacji, z objaśnieniem.
9. **Ekran „Mini4”** – według decyzji na razie powstaje tylko ekran „4T”. Rekomendacja: w makiecie tylko „4T”; „Mini4” zostaje przy obecnym HUD.
10. **Komunikaty robocze w makiecie.** Rekomendacja: pokazywać ze statusem „tłumaczenie robocze” widocznym na makiecie, żeby łatwiej je zatwierdzać.
11. **Angielskie podpowiedzi w panelu** (`app.js:105`). Rekomendacja: poprawić przy P3, nie w P2 (bez zmian w `app.js`).