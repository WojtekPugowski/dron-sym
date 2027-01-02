// Wszystkie progi i czasy strony „Sprawdź stanowisko” w jednym miejscu. Oprócz szerokości okna (docs/test-reczny.md)
// wartości są ILUSTRACYJNE (polecenie Wojtka z 02.01.2027 albo wartość przyjęta) – nie są wymaganiami producenta.
export const PROGI = Object.freeze({
  oknoMinPx: 1100, // docs/test-reczny.md: najwęższe sprawdzane okno symulatora
  dzwiekMs: 3000, // polecenie: ok. 3 s
  plynnosc: Object.freeze({
    czasMs: 10_000, // polecenie: cały pomiar…
    rozgrzewkaMs: 2000, // …z pominiętym początkiem
    dobrzeKlS: 50, // polecenie: od tej wartości „dobrze”
    wystarczyKlS: 30, // polecenie: od tej wartości „wystarczająco”, poniżej „do poprawy”
  }),
  kontroler: Object.freeze({
    srodek: 0.03, // polecenie: część połowy zakresu, przed strefą martwą
    srodekMs: 1000, // wartość przyjęta: okno czasu, w którym każda ramka musi mieścić się w tolerancji
    srodekRamek: 10, // wartość przyjęta: najmniej ramek w oknie (RC-N1 wysyła ok. 19 na sekundę)
    pelne: 0.95, // polecenie: pełne wychylenie
    powrot: 0.1, // wartość przyjęta: drążki „puszczone” przed następnym krokiem (szerzej niż srodek – bez zacięcia testu)
    brakRamekMs: 1500, // wartość przyjęta: połączony, ale bez danych (jak PROBE_MS w rcn1-webserial.js)
  }),
});
