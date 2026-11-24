# BSP „Mini4” (Mini 4 Pro) – dane modelu

**Cel pliku:** dane techniczne modelu „Mini4” używane w symulatorze (`src/profiles.js`, profil `mini4pro`): osiągi, czujniki, bateria, gimbal, kamery.

**Stan na 24.11.2026.** Wartości ze specyfikacji – stan na 20.11.2026; zoom – „do uzupełnienia” (24.11.2026).

> Wartości oznaczone „specyfikacja producenta” zostały podane przez właściciela projektu jako dane ze specyfikacji producenta (w kodzie: komentarz „DJI specs, stan 20.11.2026”). Nie były niezależnie sprawdzane w dokumencie producenta – link do uzupełnienia.

## Osiągi

| Parametr | C | N | S | Jednostka | Źródło | `verified` | Stan na |
|---|---|---|---|---|---|---|---|
| Prędkość wznoszenia | 3 | 5 | 5 | m/s | specyfikacja producenta | true | 20.11.2026 |
| Prędkość opadania | 3 | 5 | 5 | m/s | specyfikacja producenta | true | 20.11.2026 |
| Prędkość pozioma | 12 | 12 | 16 | m/s | specyfikacja producenta (bez podziału na kierunki) | true | 20.11.2026 |
| Maks. pochylenie | 35 | | | ° | specyfikacja producenta | true | 20.11.2026 |
| Maks. prędkość wiatru | 10,7 | | | m/s | specyfikacja producenta | true | 20.11.2026 |

Wiersze „Maks. pochylenie” i „Maks. prędkość wiatru” nie zależą od trybu (jedna wartość).

**Decyzja z 21.11.2026:** w symulatorze tryb ATTI całkowicie zastępuje C. Kolumna C zostaje jako dane źródłowe – symulator jej nie używa. Prędkości ATTI w „Mini4” = górny limit z trybu N (wznoszenie 5, opadanie 5, poziomo 12 m/s) – **ILUSTRACYJNE** (ATTI to dodatek symulatora, nie funkcja opisana w źródle).

**Decyzja z 22.11.2026:** profil „Mini4” dostępny **tylko w kategorii otwartej** (`DroneProfile.allowedCategories = ['otwarta']`; w kategorii szczególnej wyszarzony z przyczyną). Zakres szkolenia na „Mini4” – decyzja właściciela, nie wartość przepisu ([decyzje.md](decyzje.md), [../architektura-fizyki.md](../architektura-fizyki.md) – sekcja 4.2).

## Gimbal

| Parametr | Wartość | Źródło | `verified` | Stan na |
|---|---|---|---|---|
| Zakres pochylenia | −90 … +60° | specyfikacja producenta | true | 20.11.2026 |
| Prędkość obrotu | 100 °/s | specyfikacja producenta | true | 20.11.2026 |

## Kamery

| Parametr | Wartość | Źródło | `verified` | Stan na |
|---|---|---|---|---|
| FOV | 82,1° | specyfikacja producenta | true | 20.11.2026 |
| Zoom (zakres, obiektywy, sposób przełączania) | do uzupełnienia – w symulatorze zoom wyłączony, stałe 1× (decyzja z 24.11.2026) | | | 24.11.2026 |
| Pozostałe parametry kamery | do uzupełnienia | | | |

Założenie w kodzie (`ilustracyjne`): FOV traktowany jako kąt po przekątnej kadru – do potwierdzenia w specyfikacji.

## Czujniki

Do uzupełnienia.

## Bateria

Do uzupełnienia.

## Parametry ilustracyjne w symulatorze (`verified: false`)

Nie pochodzą ze specyfikacji; edytowalne w panelu symulatora.

| Parametr | Wartość | Opis |
|---|---|---|
| `yawRateDeg` | 90 °/s | prędkość obrotu przy pełnym wychyleniu |
| `tauAccel` | 0,8 s | stała czasowa rozpędzania |
| `tauBrake` | 0,5 s | stała czasowa hamowania |
| `tauYaw` | 0,15 s | stała czasowa obrotu |
| `tauTilt` | 0,12 s | wygładzanie pochylenia wizualnego |
| `visualScale` | 1 | skala modelu 3D – tylko wizualnie |

## Źródła

- Specyfikacja producenta – Mini 4 Pro: link do uzupełnienia (dane podane przez właściciela, stan na 20.11.2026).
- Kod: [`src/profiles.js`](../../src/profiles.js) (profil `mini4pro`).
- Pełna lista: [zrodla.md](zrodla.md).
