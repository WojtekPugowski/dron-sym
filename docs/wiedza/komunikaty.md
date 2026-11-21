# Komunikaty kontrolera i aplikacji

**Cel pliku:** katalog komunikatów, które symulator ma odtwarzać: brzmienie oryginalne, tłumaczenie, warunek wyzwolenia.

**Stan na 21.11.2026.** Szkielet – treść do uzupełnienia ze źródeł.

## Komunikaty kontrolera / aplikacji producenta

| Oryginał | Tłumaczenie | Warunek wyzwolenia | Model | Źródło | Stan na |
|---|---|---|---|---|---|
| do uzupełnienia | | | | | |

## Komunikaty obecne w symulatorze (wersja 1.0.0)

Własne komunikaty symulatora – **nie** są odwzorowaniem komunikatów producenta.

| Treść w HUD | Warunek wyzwolenia | Gdzie w kodzie |
|---|---|---|
| „WYSOKOŚĆ > 120 m NAD STARTEM” | wysokość nad punktem startu > 120 m | `src/sim/hud.js`, stała `ALT_LIMIT` w `src/sim/scene.js` |
| „Brak danych trybu … – użyto wartości S (max)” | wybrany tryb nie ma danych w profilu (`null`) | `src/sim/hud.js` |

Podstawa prawna wartości 120 m – patrz [przepisy.md](przepisy.md) (do uzupełnienia).

## Źródła

Do uzupełnienia. Pełna lista: [zrodla.md](zrodla.md).
