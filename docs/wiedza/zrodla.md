# Źródła

**Cel pliku:** lista źródeł wiedzy używanych w projekcie, z rodzajem źródła. Hierarchia (z `CLAUDE.md`): przepis → ULC/PAŻP → producent → źródło wtórne.

**Stan na 21.11.2026.**

Rodzaje: **przepis** – tekst aktu prawnego; **producent** – instrukcja, specyfikacja, aplikacja producenta; **źródło wtórne** – opracowania i projekty osób trzecich.

## Przepisy

| Źródło | Rodzaj | Do czego | Stan na | Uwagi |
|---|---|---|---|---|
| [Rozporządzenie wykonawcze Komisji (UE) 2019/947](https://eur-lex.europa.eu/eli/reg_impl/2019/947/oj) | przepis | [przepisy.md](przepisy.md) | 21.11.2026 (sprawdzony tytuł strony) | treść do przeanalizowania |
| [Rozporządzenie delegowane Komisji (UE) 2019/945](https://eur-lex.europa.eu/eli/reg_del/2019/945/oj) | przepis | [przepisy.md](przepisy.md) | 21.11.2026 (sprawdzony tytuł strony) | treść do przeanalizowania |
| Przepisy krajowe, ULC, PAŻP, AMC/GM EASA | przepis / ULC/PAŻP | [przepisy.md](przepisy.md) | | do uzupełnienia |

## Producent

| Źródło | Rodzaj | Do czego | Stan na | Uwagi |
|---|---|---|---|---|
| Specyfikacja Mini 4 Pro | producent | [bsp-mini4.md](bsp-mini4.md) | 20.11.2026 | dane podane przez właściciela; link do uzupełnienia |
| Specyfikacja Matrice 4T | producent | [bsp-4t.md](bsp-4t.md) | 20.11.2026 | dane podane przez właściciela; 21.11.2026 porównane ze stroną danych technicznych (niżej) – zgodne |
| Aplikacja DJI Pilot 2 | producent | [bsp-4t.md](bsp-4t.md) – zakres gimbala | | do sprawdzenia (strona danych technicznych: zakres sterowalny +70°, limit programowy +35°) |
| [DJI Matrice 4 Series User Manual, v1.0 2025.01](https://dl.djicdn.com/downloads/DJI_Matrice_4_Series/DJI_Matrice_4_Series_User_Manual-en.pdf) (PDF, 109 s., zmieniony 09.01.2025) | producent | [tryby-lotu.md](tryby-lotu.md), [komunikaty.md](komunikaty.md), [start-ladowanie.md](start-ladowanie.md), [bsp-4t.md](bsp-4t.md) – bateria, czujniki, gimbal, masa, [przepisy.md](przepisy.md) – klasa C2 | 21.11.2026 (odczyt) | nie zawiera danych technicznych – odsyła do strony specyfikacji (s. 93); nazwy modelu kontrolera w tekście brak; kombinacje drążków tylko na rysunkach (s. 22) |
| [Matrice 4 Series – dane techniczne](https://enterprise.dji.com/matrice-4-series/specs) | producent | [bsp-4t.md](bsp-4t.md) – osiągi, masa, gimbal, kamery, bateria, czujniki, kontroler | 21.11.2026 (odczyt) | wskazana w instrukcji (s. 93); brak prędkości wg trybów; wymienia kontroler DJI RC Plus 2 Enterprise |
| Instrukcja obsługi „Mini4” | producent | [tryby-lotu.md](tryby-lotu.md), [komunikaty.md](komunikaty.md) | | do uzupełnienia |

## Źródła wtórne

| Źródło | Rodzaj | Do czego | Licencja | Stan na |
|---|---|---|---|---|
| [IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL](https://github.com/IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL) (`main.py`) – fork [Matsemann/mDjiController](https://github.com/Matsemann/mDjiController) | źródło wtórne | [pilot-rcn1.md](pilot-rcn1.md): pakiety 06/24 i 06/01, bajty nadawcy/odbiorcy/typu, offsety drążków, zakres 364/1024/1684, ziarna CRC | Apache 2.0 (atrybucja wymagana przy redystrybucji) | 20.11.2026 |
| [o-gs/dji-firmware-tools](https://github.com/o-gs/dji-firmware-tools) (`comm_dat2pcap.py`, `comm_mkdupc.py`) | źródło wtórne | [pilot-rcn1.md](pilot-rcn1.md): parametry CRC, ziarna 0x77/0x3692, układ nagłówka DUML v1 | GPL v3 (copyleft, atrybucja wymagana) | 20.11.2026 |
| Katalog wartości kontrolnych CRC (CRC-16/KERMIT, CRC-8/MAXIM) | źródło wtórne | testy CRC | | do uzupełnienia |

Z obu repozytoriów wzięto wyłącznie informacje o protokole i parametry; kod jest własny. Szczegóły licencji: README, sekcja „Licencje źródeł”.

### Zgłoszone, niewykorzystane

Źródła wymienione w opracowaniu o trybie ATTI przekazanym przez właściciela 21.11.2026 (odpowiedź wyszukiwarki). Twierdzenia sprawdzono w instrukcji producenta; poniższych źródeł nie czytano i nie są podstawą żadnej wartości.

| Źródło | Rodzaj | Uwagi |
|---|---|---|
| <https://www.youtube.com/watch?v=thKFnN_LlhQ&t=732> | źródło wtórne | film |
| <https://enterprise.innpro.pl/product-pol-49864-DJI-Matrice-4T.html> | źródło wtórne | sklep |
| <https://dji-tpi.com.pl/aktualnosci/jakie-sa-kluczowe-funkcje-serii-dji-matrice-4/> | źródło wtórne | dystrybutor |
| <https://flystore.pl/pl/p/file/8239aadfab1d82c1f173e13f95f7917e/Instrukcja-bezpieczenstwa-DJI-Matrice-4TD.pdf> | producent (kopia u sprzedawcy) | dotyczy **Matrice 4TD** – inny model |
| Oferta megadron.pl – zestaw C5 do Matrice 4 (spadochron Flying Eye, +185 g, klasa C5) | źródło wtórne | dane przekazane przez właściciela 21.11.2026; strony nie czytano; link do uzupełnienia; potrzebna dokumentacja producenta spadochronu |

## Dane przestrzenne

| Źródło | Rodzaj | Do czego | Stan na | Uwagi |
|---|---|---|---|---|
| Geoportal GUGiK – ortofotomapa | dane urzędowe | tekstura terenu ([../architektura-fizyki.md](../architektura-fizyki.md)) | | adres usługi, licencja i warunki zapisu – do sprawdzenia |
| Geoportal GUGiK – NMT (numeryczny model terenu) | dane urzędowe | wysokości terenu | | jw. |
| Geoportal GUGiK – NMPT (numeryczny model pokrycia terenu) | dane urzędowe | przeszkody = NMPT − NMT | | dostępność dla obszarów ćwiczeń – do sprawdzenia |
| Układ PUWG 1992 (EPSG:2180) | definicja układu | georeferencja sceny | | parametry odwzorowania – ze źródła, nie z pamięci |

## Obserwacje własne

| Obserwacja | Do czego | Data |
|---|---|---|
| Zrzut ramek z pilota (06/01, 06/1e, 06/24, 06/26) narzędziem `tools/rcn1_probe.py --raw` | [pilot-rcn1.md](pilot-rcn1.md) | 20.11.2026 |
