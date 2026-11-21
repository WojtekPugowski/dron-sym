# BSP „4T” (Matrice 4T) – dane modelu

**Cel pliku:** dane techniczne modelu „4T” używane w symulatorze (`src/profiles.js`, profil `m4t`): osiągi, czujniki, bateria, gimbal, kamery.

**Stan na 21.11.2026.** Wartości ze specyfikacji – stan na 20.11.2026.

> Wartości oznaczone „specyfikacja producenta” zostały podane przez właściciela projektu jako dane ze specyfikacji producenta (w kodzie: komentarz „DJI specs, stan 20.11.2026”). Nie były niezależnie sprawdzane w dokumencie producenta – link do uzupełnienia.

## Osiągi

| Parametr | C | N | S | Jednostka | Źródło | `verified` | Stan na |
|---|---|---|---|---|---|---|---|
| Prędkość wznoszenia | do uzupełnienia | do uzupełnienia | 10 | m/s | specyfikacja producenta (podano tylko max) | true | 20.11.2026 |
| Prędkość opadania | do uzupełnienia | do uzupełnienia | 8 | m/s | specyfikacja producenta (podano tylko max) | true | 20.11.2026 |
| Prędkość pozioma – przód | do uzupełnienia | do uzupełnienia | 21 | m/s | specyfikacja producenta (tylko max) | true | 20.11.2026 |
| Prędkość pozioma – tył | do uzupełnienia | do uzupełnienia | 18 | m/s | specyfikacja producenta (tylko max) | true | 20.11.2026 |
| Prędkość pozioma – bok | do uzupełnienia | do uzupełnienia | 19 | m/s | specyfikacja producenta (tylko max) | true | 20.11.2026 |
| Wznoszenie z akcesoriami | 6 | | | m/s | specyfikacja producenta (flaga „z akcesoriami” w UI) | true | 20.11.2026 |
| Opadanie z akcesoriami | 6 | | | m/s | specyfikacja producenta (flaga „z akcesoriami” w UI) | true | 20.11.2026 |
| Maks. pochylenie | 35 | | | ° | specyfikacja producenta | true | 20.11.2026 |
| Maks. prędkość wiatru | 12 | | | m/s | specyfikacja producenta | true | 20.11.2026 |

Wiersze „z akcesoriami” nie zależą od trybu (jedna wartość).

**Luka w danych:** tryby C i N – brak danych o prędkościach (w kodzie `null`). Model lotu używa wtedy wartości z trybu S (max) i pokazuje to w HUD.

## Gimbal

| Parametr | Wartość | Źródło | `verified` | Stan na |
|---|---|---|---|---|
| Zakres pochylenia | −90 … +70° | specyfikacja producenta | **false** | 20.11.2026 |
| Prędkość obrotu | 100 °/s | specyfikacja producenta | true | 20.11.2026 |

**Uwaga:** sprzeczne źródła (35° vs 70°) – sprawdź w aplikacji producenta (DJI Pilot 2).

## Kamery

| Parametr | Wartość | Źródło | `verified` | Stan na |
|---|---|---|---|---|
| FOV (kamera szeroka) | 82° | specyfikacja producenta | true | 20.11.2026 |
| Pozostałe kamery (zoom, termowizja) | do uzupełnienia | | | |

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
| `visualScale` | 1,6 | skala modelu 3D – tylko wizualnie |

## Źródła

- Specyfikacja producenta – Matrice 4T: link do uzupełnienia (dane podane przez właściciela, stan na 20.11.2026).
- Aplikacja producenta DJI Pilot 2 – do sprawdzenia zakresu gimbala.
- Kod: [`src/profiles.js`](../../src/profiles.js) (profil `m4t`).
- Pełna lista: [zrodla.md](zrodla.md).
