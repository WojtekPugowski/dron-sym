// Tabela wyniku oceny: teksty, zaokrąglenia i wiersze – jedno źródło dla symulatora (exercisePanel.js) i panelu instruktora.
// BEZ IMPORTÓW: vite.kurs.config.js kopiuje ten plik do paczki kursowej jako instruktor/wynik-tabela.js. Poza SIM_PATHS.
// Teksty – komunikaty.md, „P17 – wynik oceny (etap 4)” (tłumaczenie robocze). Liczby z miar (src/training/ocena.js);
// tu tylko zaokrąglenie do wyświetlenia.
export const WYNIK_TEKSTY = Object.freeze({
  wskazowka: 'Ocena automatyczna to wskazówka – decyduje instruktor.',
  ukonczony: 'Tor ukończony.',
  niepelny: 'Tor niepełny.',
  przyziemienie: 'Koniec oceny: przyziemienie.',
  rozbicie: 'Koniec oceny: rozbicie.',
  miara: 'Miara',
  calosc: 'Całość',
  przebieg: 'Przebieg',
  czas: 'Czas oceny [s]',
  kursOdniesienia: 'Kurs odniesienia [°]',
  wysokosc: 'Wysokość: odchyłka największa / średnia [m], w progu [%]',
  tor: 'Tor: odchyłka największa / średnia [m], w progu [%]',
  kurs: 'Kurs: odchyłka największa / średnia [°], w progu [%]',
  drazki: 'Drążki: zmiana na sekundę, średnia kwadratowa [1/s]',
  przyspieszenie: 'Przyspieszenie poziome, średnia kwadratowa [m/s²]',
  zatrzymania: 'Zatrzymania w narożnikach',
  brak: 'brak',
  bezpieczenstwo: 'Bezpieczeństwo',
  rozbicieWiersz: 'Rozbicie',
  tak: 'tak',
  nie: 'nie',
  obrys: 'Poza obrysem K1–K4 (ponad margines): czas [s], największa odległość [m]',
  predkosc: 'Prędkość względem ziemi: największa [m/s], czas od 5 m/s [s]',
  odlegloscOdZiemi: 'Odległość od ziemi: największa [m], czas ponad 120 m [s]',
  bladMiar: 'Miary niedostępne:',
  ocenaInstruktora: 'Ocena instruktora',
  'nie-oceniono': 'nie oceniono',
  zaliczone: 'zaliczone',
  'do-poprawy': 'do poprawy',
});
const T = WYNIK_TEKSTY;
const NO_DATA = '—';
const MINUS = '−'; // jak w screenLogic.js (test/wyniki.test.js)

/** Liczba do wyświetlenia: `d` miejsc po przecinku, przecinek dziesiętny; null – kreska. */
export const fmt = (v, d = 2) => (v === null || v === undefined ? NO_DATA : v.toFixed(d).replace('.', ',').replace('-', MINUS));
const progCell = (m, d) => (m.maks === null ? NO_DATA : `${fmt(m.maks, d)} / ${fmt(m.srednia, d)} / ${fmt(m.procentWProgu, 0)} %`);
const stopsCell = (z) => (z === null ? NO_DATA : z.map((s) => `${s.punkt} ${s.zatrzymano ? `${fmt(s.odlegloscM)} m` : T.brak}`).join('; '));

/** „Tor ukończony.” / „Tor niepełny.” i przyczyna końca oceny. */
export const resultStatus = (m) => [m.tor === 'ukonczony' ? T.ukonczony : T.niepelny, m.koniec ? T[m.koniec] : ''].filter(Boolean).join(' ');

/**
 * Zawartość tabeli jako zwykły tekst: { head, rows }; wiersz – { label, cells } albo { label, value } (jedna wartość na
 * wszystkie kolumny), albo { section } (nagłówek części).
 */
export function resultRows(miary) {
  const many = miary.przebiegi.length > 1;
  const cols = [miary.calosc, ...(many ? miary.przebiegi : [])];
  const head = [T.miara, T.calosc, ...(many ? miary.przebiegi.map((p) => `${T.przebieg} ${p.nr}`) : [])];
  const row = (label, f) => ({ label, cells: cols.map(f) });
  const rows = [
    row(T.czas, (c) => fmt(c.czasS, 1)),
    row(T.wysokosc, (c) => progCell(c.wysokosc, 2)),
    row(T.tor, (c) => progCell(c.tor, 2)),
    row(T.kurs, (c) => progCell(c.kurs, 1)),
    row(T.drazki, (c) => fmt(c.stabilnosc.drazkiRms, 2)),
    row(T.przyspieszenie, (c) => fmt(c.stabilnosc.przyspieszenieRms, 2)),
  ];
  if (miary.calosc.zatrzymania) {
    // całość = lista z jedynego przebiegu (ćw. 1–3 mają jeden przebieg); przy kilku przebiegach – w ich kolumnach
    rows.push(row(T.zatrzymania, (c) => stopsCell(c === miary.calosc ? (many ? null : miary.przebiegi[0].zatrzymania) : c.zatrzymania)));
  }
  if (miary.kursOdniesieniaDeg !== null) rows.push(row(T.kursOdniesienia, (c) => (c === cols[0] ? fmt(miary.kursOdniesieniaDeg, 1) : NO_DATA)));
  const b = miary.bezpieczenstwo;
  rows.push(
    { section: T.bezpieczenstwo },
    { label: T.rozbicieWiersz, value: b.rozbicie ? `${T.tak}${b.rozbicie.obiekt ? ` (${b.rozbicie.obiekt})` : ''}` : T.nie },
    { label: T.obrys, value: `${fmt(b.obrys.czasPozaS, 1)} / ${fmt(b.obrys.maksOdlegloscM)}` },
    ...(b.predkosc ? [{ label: T.predkosc, value: `${fmt(b.predkosc.maksMs)} / ${fmt(b.predkosc.czasPowyzejS, 1)}` }] : []),
    { label: T.odlegloscOdZiemi, value: `${fmt(b.odlegloscOdZiemi.maksM, 1)} / ${fmt(b.odlegloscOdZiemi.czasPowyzejS, 1)}` },
  );
  return { head, rows };
}

/** Tabela jako element – wszystkie treści przez textContent (w panelu instruktora dane pochodzą od kursantów). */
export function resultTable(miary, doc = document) {
  const { head, rows } = resultRows(miary);
  const cell = (tag, text, props = {}) => Object.assign(doc.createElement(tag), { textContent: text, ...props });
  const tr = (...cells) => {
    const r = doc.createElement('tr');
    r.append(...cells);
    return r;
  };
  const thead = doc.createElement('thead');
  thead.append(tr(...head.map((t) => cell('th', t, { scope: 'col' }))));
  const tbody = doc.createElement('tbody');
  tbody.append(...rows.map((r) => {
    if (r.section !== undefined) return tr(cell('th', r.section, { colSpan: head.length, scope: 'colgroup' }));
    const label = cell('th', r.label, { scope: 'row' });
    return r.cells ? tr(label, ...r.cells.map((t) => cell('td', t))) : tr(label, cell('td', r.value, { colSpan: head.length - 1 }));
  }));
  const table = cell('table', '', { className: 'result' });
  table.append(thead, tbody);
  return table;
}
