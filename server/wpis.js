// Ścisłe sprawdzanie wpisu z lotu (POST /loty, decyzje z 01.01.2027). Wpis ma dokładnie pola z tego pliku: brakujące,
// nieznane albo spoza zakresu – odrzucenie całości. Dozwolone ćwiczenia, warianty, profile itd. – ze słownika paczki
// (instruktor/slownik.json, src/sim/slownikWynikow.js), czyli z tego samego źródła co symulator.
// Zakresy liczb są szerokie: chronią bazę i widok przed danymi bez sensu, nie oceniają lotu (wartości przyjęte).

const liczba = (min, max) => (v) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max; // bez NaN i Infinity (1e999)
const calkowita = (min, max) => (v) => Number.isSafeInteger(v) && v >= min && v <= max;
const logiczna = (v) => typeof v === 'boolean';
const tekst = (wzor) => (v) => typeof v === 'string' && wzor.test(v);
const jeden = (wartosci) => (v) => typeof v === 'string' && wartosci.includes(v);
const lubNull = (f) => (v) => v === null || f(v);
const lista = (f, min, max) => (v) => Array.isArray(v) && v.length >= min && v.length <= max && v.every((x) => f(x));
/** Zwykły obiekt dokładnie z polami `pola` (kolejność dowolna). */
const obiekt = (pola) => {
  const nazwy = Object.keys(pola);
  return (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === nazwy.length
    && nazwy.every((k) => Object.hasOwn(v, k) && pola[k](v[k]));
};

export const WZOR_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Nazwa pachołka albo obiektu: litery, cyfry, odstęp i _ . : - (bez znaczników HTML). */
const nazwa = tekst(/^[\p{L}\p{N} _.:-]{1,40}$/u);

const miara = liczba(0, 1e6); // metry, sekundy, m/s – nieujemne
const procent = liczba(0, 100.001); // zapas na zaokrąglenia
const CZAS_MIN = Date.UTC(2026, 0, 1);
const CZAS_MAX = Date.UTC(2100, 0, 1);
const czas = calkowita(CZAS_MIN, CZAS_MAX); // ms; zegar stanowiska może się różnić od zegara serwera

const prog = obiekt({ prog: miara, maks: lubNull(miara), srednia: lubNull(miara), procentWProgu: lubNull(procent) });
const wspolne = {
  czasS: miara,
  wysokosc: prog,
  tor: prog,
  kurs: prog,
  stabilnosc: obiekt({ drazkiRms: lubNull(miara), przyspieszenieRms: lubNull(miara) }),
};

/** Wpis zgodny ze słownikiem paczki? Kształt miar – `OcenaCwiczenia.wynik()` (src/training/ocena.js). */
export function sprawdzanieWpisu(slownik) {
  const klucze = (o) => jeden(Object.keys(o));
  const rozbicie = lubNull(obiekt({ przyczyna: klucze(slownik.rozbicie), obiekt: lubNull(nazwa) }));
  const miary = obiekt({
    tor: jeden(['ukonczony', 'niepelny']),
    koniec: lubNull(jeden(['przyziemienie', 'rozbicie'])),
    kursOdniesieniaDeg: lubNull(liczba(-360, 360)),
    przebiegi: lista(obiekt({
      ...wspolne,
      nr: calkowita(1, 10),
      ukonczony: logiczna,
      zatrzymania: lubNull(lista(obiekt({ punkt: nazwa, zatrzymano: logiczna, odlegloscM: lubNull(miara) }), 0, 10)),
    }), 1, 10),
    calosc: obiekt({ ...wspolne, zatrzymania: lubNull(obiekt({ wymagane: calkowita(0, 100), brak: calkowita(0, 100) })) }),
    bezpieczenstwo: obiekt({
      rozbicie,
      obrys: obiekt({ margines: miara, czasPozaS: miara, maksOdlegloscM: miara }),
      predkosc: lubNull(obiekt({ prog: miara, maksMs: miara, czasPowyzejS: miara })),
      odlegloscOdZiemi: obiekt({ prog: miara, maksM: miara, czasPowyzejS: miara }),
    }),
  });
  const wpis = obiekt({
    id: tekst(WZOR_ID),
    zmiana: calkowita(1, 1e6),
    zajecia: tekst(WZOR_ID),
    start: czas,
    koniec: czas,
    czasLotuS: miara,
    starty: calkowita(1, 1e5),
    cwiczenie: lubNull(klucze(slownik.cwiczenia)),
    wariant: lubNull((v) => typeof v === 'string' && v.length <= 40),
    kategoria: klucze(slownik.kategorie),
    profil: klucze(slownik.profile),
    kontroler: klucze(slownik.kontrolery),
    wskazowki: lubNull(logiczna),
    miary: lubNull(miary),
    wersjaMiar: lubNull(calkowita(0, 1000)),
    cwiczeniaSha256: lubNull(tekst(/^[0-9a-f]{64}$/)),
    rozbicie,
    przyczynaKonca: lubNull(klucze(slownik.przyczynyKonca)),
    rewizjaModelu: tekst(/^([0-9a-f]{7,40}(-dirty)?|nieznana)$/),
  });
  return (w) => {
    if (!wpis(w) || w.koniec < w.start) return false;
    if (w.cwiczenie === null) { // lot swobodny – bez oceny
      return [w.wariant, w.wskazowki, w.miary, w.wersjaMiar, w.cwiczeniaSha256].every((v) => v === null);
    }
    const { warianty } = slownik.cwiczenia[w.cwiczenie];
    const wariantOk = Object.keys(warianty).length ? w.wariant !== null && Object.hasOwn(warianty, w.wariant) : w.wariant === null;
    return wariantOk && w.wersjaMiar !== null && w.cwiczeniaSha256 !== null;
  };
}
