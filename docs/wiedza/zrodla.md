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
| Specyfikacja Matrice 4T | producent | [bsp-4t.md](bsp-4t.md) | 20.11.2026 | dane podane przez właściciela; link do uzupełnienia |
| Aplikacja DJI Pilot 2 | producent | [bsp-4t.md](bsp-4t.md) – zakres gimbala | | do sprawdzenia (sprzeczne źródła 35° vs 70°) |
| Instrukcje obsługi „4T” i „Mini4” | producent | [tryby-lotu.md](tryby-lotu.md), [komunikaty.md](komunikaty.md) | | do uzupełnienia |

## Źródła wtórne

| Źródło | Rodzaj | Do czego | Licencja | Stan na |
|---|---|---|---|---|
| [IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL](https://github.com/IvanYaky/DJI_RC-N1_SIMULATOR_FLY_DCL) (`main.py`) – fork [Matsemann/mDjiController](https://github.com/Matsemann/mDjiController) | źródło wtórne | [pilot-rcn1.md](pilot-rcn1.md): pakiety 06/24 i 06/01, bajty nadawcy/odbiorcy/typu, offsety drążków, zakres 364/1024/1684, ziarna CRC | Apache 2.0 (atrybucja wymagana przy redystrybucji) | 20.11.2026 |
| [o-gs/dji-firmware-tools](https://github.com/o-gs/dji-firmware-tools) (`comm_dat2pcap.py`, `comm_mkdupc.py`) | źródło wtórne | [pilot-rcn1.md](pilot-rcn1.md): parametry CRC, ziarna 0x77/0x3692, układ nagłówka DUML v1 | GPL v3 (copyleft, atrybucja wymagana) | 20.11.2026 |
| Katalog wartości kontrolnych CRC (CRC-16/KERMIT, CRC-8/MAXIM) | źródło wtórne | testy CRC | | do uzupełnienia |

Z obu repozytoriów wzięto wyłącznie informacje o protokole i parametry; kod jest własny. Szczegóły licencji: README, sekcja „Licencje źródeł”.

## Obserwacje własne

| Obserwacja | Do czego | Data |
|---|---|---|
| Zrzut ramek z pilota (06/01, 06/1e, 06/24, 06/26) narzędziem `tools/rcn1_probe.py --raw` | [pilot-rcn1.md](pilot-rcn1.md) | 20.11.2026 |
