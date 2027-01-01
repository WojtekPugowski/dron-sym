// Zapis lotów w symulatorze (src/sim/wyniki.js, decyzje z 01.01.2027): wpis po przyziemieniu, rozbiciu i końcu sesji, kolejka
// w localStorage, wysyłka tylko na ziemi, dwa konta na jednym komputerze. Serwer – prawdziwa Baza i sprawdzanie wpisu.
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Baza } from '../server/baza.js';
import { WARTOSCI } from '../server/konfiguracja.js';
import { sprawdzanieWpisu } from '../server/wpis.js';
import { slownikWynikow, KONTROLERY, PRZYCZYNY_KONCA, LOT_SWOBODNY } from '../src/sim/slownikWynikow.js';
import { KolejkaWynikow, ZapisLotu, LIMIT_KOLEJKI, PRZEDROSTEK, TEKSTY_WYNIKOW, WYSYLKA_CO_MS, WYLOGOWANIE_LIMIT_MS } from '../src/sim/wyniki.js';
import { resultRows, resultTable } from '../src/sim/wynikTabela.js';
import { resultTableHtml } from '../src/sim/exercisePanel.js';
import { MINUS } from '../src/sim/screenLogic.js';
import { CONTROLLERS, END_REASONS } from '../src/sim/core/flightLog.js';
import { CWICZENIA, LABEL_FREE_FLIGHT, cwiczeniaSha256 } from '../src/training/cwiczenia.js';
import { nowaSesja, HZ } from './helpers/pilot-tor.js';

const poprawny = sprawdzanieWpisu(slownikWynikow(CWICZENIA));
const katalogi = mkdtempSync(join(tmpdir(), 'dron-sym-wyniki-'));
const bazy = [];
afterAll(() => {
  for (const b of bazy) b.zamknij();
  rmSync(katalogi, { recursive: true, force: true });
});

/** localStorage zastępczy; `pelny` – setItem rzuca jak przy braku miejsca. */
class Magazyn {
  constructor() {
    this.m = new Map();
    this.pelny = false;
  }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.get(k) ?? null; }
  setItem(k, v) {
    if (this.pelny) throw new Error('QuotaExceededError');
    this.m.set(k, v);
  }
  removeItem(k) { this.m.delete(k); }
}

/** Stanowisko: przeglądarka (magazyn), zalogowane konto i serwer z prawdziwą bazą. `wejdz()` = wejście na stronę. */
async function stanowisko({ tryb = 'wyniki' } = {}) {
  const baza = new Baza(mkdtempSync(join(katalogi, 'b-')), { koszt: { N: 1024, r: 8, p: 1 } });
  bazy.push(baza);
  await baza.utworzKonta();
  baza.otworzZajecia(tryb);
  const s = { baza, magazyn: new Magazyn(), ciasteczko: 'kursant-1', siec: true, status: null, zadania: [], naZiemi: true, czas: 1_800_000_000_000 };
  const fetchFn = async (url, { headers, body, signal }) => {
    expect(s.naZiemi, 'żądanie w locie').toBe(true);
    const wpis = JSON.parse(body);
    s.zadania.push({ url, konto: headers['X-Dronsym-Konto'], wpis });
    if (s.wolno) await new Promise((r, odrzuc) => signal.addEventListener('abort', () => odrzuc(signal.reason)));
    if (!s.siec) throw new TypeError('Failed to fetch');
    const status = s.status?.(wpis) ?? null;
    if (status) return { ok: false, status };
    if (headers['X-Dronsym-Konto'] !== s.ciasteczko) return { ok: false, status: 412 };
    if (!poprawny(wpis)) return { ok: false, status: 400 };
    const w = baza.zapiszLot(s.ciasteczko, wpis);
    return w.stan === 'zapisany' ? { ok: true, status: 200, json: async () => ({ zmiana: w.zmiana }) } : { ok: false, status: 409 };
  };
  s.odczytZajec = () => {
    const { id, tryb: t } = baza.zajecia();
    return Object.assign(s.zajecia, { id, tryb: t, konto: s.ciasteczko, rola: s.ciasteczko.startsWith('kursant') ? 'kursant' : 'instruktor' });
  };
  s.wejdz = () => {
    s.zajecia = {};
    s.odczytZajec();
    s.kolejka = new KolejkaWynikow({ storage: s.magazyn, fetchFn, naZiemi: () => s.naZiemi });
    s.t = 0;
  };
  /** Klatka pętli: zapis, wysyłka i czekanie na odpowiedź. */
  s.klatka = async (p = s.p, dt = WYSYLKA_CO_MS) => {
    s.t += dt;
    s.naZiemi = p ? p.session.canChangeExercise() : true;
    if (p) s.zapis.tick(p.session.loop);
    s.kolejka.tick(s.t, s.zajecia.rola === 'kursant' ? s.zajecia.konto : null);
    await s.kolejka.trwa;
  };
  s.sesja = (o) => {
    s.p = nowaSesja({ seed: 4, ...o });
    s.zapis = new ZapisLotu({ kolejka: s.kolejka, zajecia: s.zajecia, cwiczenia: s.p.ex, teraz: () => (s.czas += 1000) });
    return s.p;
  };
  s.wKolejce = () => [...s.magazyn.m.values()].map((v) => JSON.parse(v));
  s.wBazie = () => baza.db.prepare('SELECT konto, dane FROM loty ORDER BY rowid').all().map((w) => ({ konto: w.konto, ...JSON.parse(w.dane) }));
  s.wejdz();
  return s;
}
/** Krótki lot nad punktem startu: start, zawis, lądowanie. */
const hop = (p) => {
  p.start(0, 1, 0);
  p.laduj(0, 0);
};
const rozbij = (p) => { // szybki lot w pachołek K1 na małej wysokości
  p.start(0, 0.4, 0);
  p.session.loop.setSwitch('S');
  for (let n = 0; n < 30 * HZ && p.session.running; n++) p.doPunktu(-10, 0.3, -5, { vmax: 3, maxS: 0.05 });
  expect(p.m.crash).not.toBeNull();
};

let s;
beforeEach(async () => {
  s = await stanowisko();
});

describe('zapis lotu', () => {
  it('po przyziemieniu bez Resetu – od razu w kolejce i na serwerze; drugi lot i Reset uzupełniają ten sam wpis', async () => {
    const p = s.sesja({ exerciseId: 'cw1' });
    await s.klatka();
    expect(s.zadania).toEqual([]);
    p.start(0, 2, 0);
    await s.klatka(); // w locie: bez wpisu i bez żądań
    expect([s.zadania, s.wKolejce()]).toEqual([[], []]);
    p.laduj(0, 0);
    await s.klatka();
    expect(s.wKolejce()).toEqual([]); // potwierdzony – zniknął
    const [a] = s.wBazie();
    expect(a).toMatchObject({
      konto: 'kursant-1', zmiana: 1, zajecia: s.baza.zajecia().id, starty: 1, cwiczenie: 'cw1', wariant: null, kategoria: 'otwarta', profil: 'm4t', kontroler: 'klawiatura',
      wskazowki: true, wersjaMiar: 3, cwiczeniaSha256: await cwiczeniaSha256(), rozbicie: null, przyczynaKonca: null,
    });
    expect(a.miary).toEqual(JSON.parse(JSON.stringify(p.ex.ocena.wynik())));
    expect(a.czasLotuS).toBeGreaterThan(1);
    expect(a.koniec).toBeGreaterThan(a.start);

    hop(p);
    await s.klatka();
    s.zapis.koniecSesji(p.session.loop, 'reset');
    await s.klatka();
    const po = s.wBazie();
    expect(po).toHaveLength(1);
    expect(po[0]).toMatchObject({ id: a.id, zmiana: 3, starty: 2, przyczynaKonca: 'reset' });
    expect(po[0].czasLotuS).toBeGreaterThan(a.czasLotuS);
    expect(po[0].koniec).toBeGreaterThan(a.koniec);
  });
  it('bez nowej treści nie ma nowej zmiany; sesja bez startu nie zostawia wpisu', async () => {
    const p = s.sesja({ exerciseId: null });
    s.zapis.koniecSesji(p.session.loop, 'reset');
    hop(p);
    await s.klatka();
    for (let i = 0; i < 5; i++) await s.klatka();
    for (let i = 0; i < 2; i++) s.zapis.koniecSesji(p.session.loop, 'zamkniecie-karty'); // wylogowanie, potem pagehide
    await s.klatka();
    expect(s.wBazie()).toHaveLength(1);
    expect(s.zadania.map((z) => z.wpis.zmiana)).toEqual([1, 2]);
  });
  it('lot swobodny – bez oceny i wskazówek', async () => {
    hop(s.sesja({ exerciseId: null }));
    await s.klatka();
    expect(s.wBazie()[0]).toMatchObject({ cwiczenie: null, miary: null, wersjaMiar: null, wskazowki: null, cwiczeniaSha256: null });
  });
  it('rozbicie: wpis od razu z obiektem i przyczyną; Reset po rozbiciu nic nie zmienia', async () => {
    const p = s.sesja({ exerciseId: 'cw1' });
    rozbij(p);
    await s.klatka();
    s.zapis.koniecSesji(p.session.loop, 'reset');
    await s.klatka();
    const [w, ...reszta] = s.wBazie();
    expect(reszta).toEqual([]);
    expect(w).toMatchObject({ zmiana: 1, przyczynaKonca: 'rozbicie', rozbicie: { przyczyna: 'obiekt', obiekt: 'K1' } });
    expect(w.miary.bezpieczenstwo.rozbicie).toEqual(w.rozbicie);
  });
  it('zamknięcie karty w locie: synchronicznie w localStorage, wysyłka po powrocie na stronę', async () => {
    const p = s.sesja({ exerciseId: 'cw1' });
    p.start(0, 2, 0);
    await s.klatka();
    s.zapis.koniecSesji(p.session.loop, 'zamkniecie-karty'); // pagehide, bez klatki po nim
    expect(s.wKolejce()).toHaveLength(1);
    expect(s.zadania).toEqual([]);
    s.wejdz();
    await s.klatka(null);
    expect(s.wBazie()[0]).toMatchObject({ przyczynaKonca: 'zamkniecie-karty', starty: 1, miary: { tor: 'niepelny', koniec: null } });
    expect(s.wKolejce()).toEqual([]);
  });
  it('zajęcia zamknięte w trakcie lotu, potem otwarty trenażer: wpis trafia do zajęć z pierwszego startu', async () => {
    const { id } = s.baza.zajecia();
    const p = s.sesja({ exerciseId: 'cw1' });
    p.start(0, 2, 0);
    await s.klatka();
    s.baza.zamknijZajecia();
    s.baza.otworzZajecia('trenazer');
    s.odczytZajec();
    p.laduj(0, 0);
    await s.klatka();
    expect(s.zapis.tryb).toBe('wyniki');
    expect(s.wBazie()).toMatchObject([{ zajecia: id }]);
    hop(s.sesja({ exerciseId: 'cw1' })); // następna sesja – już trenażer
    await s.klatka();
    expect([s.zapis.tryb, s.wBazie().length]).toEqual(['trenazer', 1]);
  });
  it('trenażer: brak wpisów w kolejce, żądań i danych w bazie – także po rozbiciu i zamknięciu karty', async () => {
    s = await stanowisko({ tryb: 'trenazer' });
    const p = s.sesja({ exerciseId: 'cw1' });
    hop(p);
    await s.klatka();
    s.zapis.koniecSesji(p.session.loop, 'reset');
    const q = s.sesja({ exerciseId: 'cw1' });
    rozbij(q);
    await s.klatka();
    s.zapis.koniecSesji(q.session.loop, 'zamkniecie-karty');
    await s.klatka();
    expect([s.magazyn.length, s.kolejka.pamiec.size, s.zadania, s.wBazie()]).toEqual([0, 0, [], []]);
  });
  it('instruktor lata bez zapisu', async () => {
    s.ciasteczko = 'instruktor';
    s.odczytZajec();
    hop(s.sesja({ exerciseId: 'cw1' }));
    await s.klatka();
    expect([s.magazyn.length, s.zadania]).toEqual([0, []]);
  });
  it('wpis każdego ćwiczenia i wariantu przechodzi sprawdzanie serwera, z zapasem do limitu wielkości', async () => {
    let najwiekszy = 0;
    for (const c of CWICZENIA.cwiczenia.filter((x) => x.tor)) {
      for (const wariant of c.warianty.length ? c.warianty.map((w) => w.id) : [null]) {
        for (const flightCategory of ['otwarta', 'szczegolna']) {
          hop(s.sesja({ exerciseId: c.id, wariant, flightCategory }));
          await s.klatka();
          expect(s.wKolejce(), `${c.id} ${wariant}`).toEqual([]);
          const ostatni = s.zadania.at(-1).wpis;
          // pełne liczby zamiast null – największy możliwy rozmiar
          najwiekszy = Math.max(najwiekszy, JSON.stringify(ostatni).replaceAll('null', '12.345678901234567').length);
        }
      }
    }
    expect(najwiekszy * 3).toBeLessThan(WARTOSCI.wpisMaxB);
  });
});

describe('kolejka', () => {
  const lot = (i, o = {}) => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, zmiana: 1, start: i, ...o });

  it('przerwa w sieci: ponawianie co 15 s i po odświeżeniu strony, nic nie ginie', async () => {
    s.siec = false;
    hop(s.sesja({ exerciseId: null }));
    await s.klatka();
    await s.klatka(s.p, 1000);
    expect(s.zadania).toHaveLength(1); // przed upływem 15 s bez ponawiania
    await s.klatka();
    expect([s.zadania.length, s.wKolejce().length, s.kolejka.stan.czeka]).toEqual([2, 1, 1]);
    s.wejdz();
    s.siec = true;
    await s.klatka(null);
    expect([s.wBazie().length, s.wKolejce(), s.kolejka.stan.czeka]).toEqual([1, [], 0]);
  });
  it('w locie żadnych żądań, także gdy coś czeka', async () => {
    s.siec = false;
    const p = s.sesja({ exerciseId: null });
    hop(p);
    await s.klatka();
    const n = s.zadania.length;
    p.start(0, 2, 0);
    for (let i = 0; i < 10; i++) await s.klatka();
    expect(s.zadania).toHaveLength(n);
  });
  it('start w czasie rundy – następne wpisy czekają na lądowanie', async () => {
    for (const i of [1, 2, 3]) s.kolejka.zapisz('kursant-1', lot(i));
    s.status = () => { s.naZiemi = false; return 503; };
    await s.klatka(null);
    expect(s.zadania).toHaveLength(1);
  });
  it('nowsza zmiana w czasie wysyłki zostaje w kolejce', async () => {
    s.status = (w) => { if (w.zmiana === 1) s.kolejka.zapisz('kursant-1', { ...w, zmiana: 2, starty: 2 }); return null; };
    const p = s.sesja({ exerciseId: null });
    hop(p);
    await s.klatka();
    expect(s.wKolejce()).toMatchObject([{ wpis: { zmiana: 2 } }]);
    await s.klatka(p, 1); // od razu, bez czekania 15 s
    expect([s.wKolejce(), s.wBazie()[0].zmiana]).toEqual([[], 2]);
  });
  it('dwa konta: cudze wpisy czekają na swoje konto i nie wychodzą pod bieżącym', async () => {
    s.siec = false;
    hop(s.sesja({ exerciseId: null }));
    await s.klatka();
    s.siec = true;
    s.ciasteczko = 'kursant-2';
    s.wejdz();
    hop(s.sesja({ exerciseId: 'cw1' }));
    const przed = s.zadania.length;
    await s.klatka();
    expect(s.zadania.slice(przed).map((z) => z.konto)).toEqual(['kursant-2']);
    expect(s.wKolejce()).toMatchObject([{ konto: 'kursant-1' }]);
    expect(s.kolejka.stan.czeka).toBe(0); // licznik tylko bieżącego konta
    s.ciasteczko = 'kursant-1';
    s.wejdz();
    await s.klatka(null);
    expect(s.wBazie().map((w) => [w.konto, w.cwiczenie])).toEqual([['kursant-2', 'cw1'], ['kursant-1', null]]);
    expect(s.wKolejce()).toEqual([]);
  });
  it('inne konto zalogowane w drugiej karcie: serwer odmawia (412), wpis zostaje i nie jest odrzucony', async () => {
    hop(s.sesja({ exerciseId: null }));
    s.ciasteczko = 'kursant-2'; // ta karta jeszcze o tym nie wie
    await s.klatka();
    expect(s.wBazie()).toEqual([]);
    expect(s.wKolejce()).toMatchObject([{ konto: 'kursant-1' }]);
    expect(s.kolejka.stan).toEqual({ czeka: 1, odrzucone: 0, niezapisane: 0 });
  });
  it('odrzucony wpis nie blokuje pozostałych, nie jest kasowany ani wysyłany co 15 s; 401 kończy rundę', async () => {
    const ostrzezenie = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const i of [1, 2, 3]) s.kolejka.zapisz('kursant-1', lot(i));
    s.status = (w) => (w.start === 1 ? 400 : 401);
    await s.klatka(null);
    expect(s.zadania.map((z) => z.wpis.start)).toEqual([1, 2]);
    s.status = (w) => (w.start === 2 ? 503 : 401);
    await s.klatka(null);
    expect(s.zadania.map((z) => z.wpis.start)).toEqual([1, 2, 2, 3]); // 503 – dalej
    expect(s.kolejka.stan).toEqual({ czeka: 2, odrzucone: 1, niezapisane: 0 });
    expect(s.wKolejce()).toHaveLength(3);
    s.wejdz();
    await s.klatka(null);
    expect(s.zadania.at(-1).wpis.start).toBe(1); // jedna próba po ponownym wejściu
    ostrzezenie.mockRestore();
  });
  it('limit kolejki i brak miejsca: nic nie znika, nowy wpis tylko w pamięci karty, ale wysyłany', async () => {
    for (let i = 1; i <= LIMIT_KOLEJKI; i++) s.kolejka.zapisz('kursant-2', lot(i));
    hop(s.sesja({ exerciseId: null }));
    s.siec = false;
    await s.klatka();
    expect(s.magazyn.length).toBe(LIMIT_KOLEJKI);
    expect(s.kolejka.stan).toEqual({ czeka: 1, odrzucone: 0, niezapisane: 1 });
    s.kolejka.zapisz('kursant-2', lot(5, { zmiana: 2 })); // uzupełnienie istniejącego wpisu – dozwolone
    expect(s.kolejka.stan.niezapisane).toBe(1);
    s.siec = true;
    await s.klatka();
    expect([s.wBazie().length, s.kolejka.stan.niezapisane]).toEqual([1, 0]);
    s.magazyn.pelny = true;
    s.kolejka.zapisz('kursant-1', lot(900));
    expect(s.kolejka.stan.niezapisane).toBe(1);
  });
  it('uszkodzone i obce klucze pomijane, nie kasowane; bez localStorage działa z pamięci', async () => {
    s.magazyn.setItem(`${PRZEDROSTEK}x`, '{');
    s.magazyn.setItem('dron-sym.sim.v1', '{}');
    await s.klatka(null);
    expect([s.zadania, s.magazyn.length]).toEqual([[], 2]);
    const k = new KolejkaWynikow({ storage: null, naZiemi: () => false });
    k.zapisz('kursant-1', lot(1));
    k.tick(0, 'kursant-1');
    expect(k.stan).toEqual({ czeka: 1, odrzucone: 0, niezapisane: 1 });
  });
  it('wylogowanie: wysyłka tylko bieżącego konta; bez sieci zwraca liczbę; najwyżej 3 s', async () => {
    s.kolejka.zapisz('kursant-2', lot(1));
    hop(s.sesja({ exerciseId: null }));
    s.siec = false;
    await s.klatka();
    expect(await s.kolejka.wyslijPrzedWylogowaniem()).toBe(1);
    s.siec = true;
    expect(await s.kolejka.wyslijPrzedWylogowaniem()).toBe(0);
    expect(s.wKolejce()).toMatchObject([{ konto: 'kursant-2' }]);
    // serwer nie odpowiada, a poprzednia wysyłka jeszcze trwa
    s.wolno = true;
    s.kolejka.zapisz('kursant-1', lot(3));
    s.kolejka.tick(s.t += WYSYLKA_CO_MS, 'kursant-1');
    const t0 = performance.now();
    expect(await s.kolejka.wyslijPrzedWylogowaniem()).toBe(1);
    expect(performance.now() - t0).toBeLessThan(WYLOGOWANIE_LIMIT_MS + 500);
  });
});

describe('wspólne źródła i podłączenie', () => {
  it('słownik zgodny z symulatorem', () => {
    expect(Object.keys(KONTROLERY)).toEqual([...CONTROLLERS]);
    expect(Object.keys(PRZYCZYNY_KONCA).sort()).toEqual([...END_REASONS].sort());
    expect(LOT_SWOBODNY).toBe(LABEL_FREE_FLIGHT);
    expect(readFileSync('src/sim/wynikTabela.js', 'utf8')).toContain(`const MINUS = '${MINUS}'`);
  });
  it('tabela panelu ma te same treści co tabela kursanta, wstawiane tylko jako tekst', async () => {
    rozbij(s.sesja({ exerciseId: 'cw1' }));
    await s.klatka();
    const { miary } = s.wBazie()[0];
    miary.bezpieczenstwo.rozbicie.obiekt = '<img src=x>';
    const teksty = [];
    const doc = { createElement: (tag) => ({ tag, append() {}, set textContent(t) { if (t) teksty.push(t); }, set innerHTML(_) { throw new Error('innerHTML'); } }) };
    resultTable(miary, doc);
    expect(teksty).toContain('tak (<img src=x>)');
    const { rows } = resultRows(miary);
    miary.bezpieczenstwo.rozbicie.obiekt = 'K1';
    const html = resultTableHtml(miary);
    for (const r of rows.filter((x) => x.cells)) for (const t of [r.label, ...r.cells]) expect([teksty.includes(t), html.includes(t)], t).toEqual([true, true]);
  });
  it('app.js: wpis przed zamknięciem sesji w startSession i pagehide, po krokach w klatce', () => {
    const app = readFileSync('src/sim/app.js', 'utf8');
    const przed = (kod, a, b) => {
      expect(kod.indexOf(a), a).toBeGreaterThan(-1);
      expect(kod.indexOf(a), `${a} < ${b}`).toBeLessThan(kod.indexOf(b));
    };
    przed(app.slice(app.indexOf('function startSession')), 'results?.koniecSesji(', 'exercises.start(');
    przed(app.slice(app.indexOf("addEventListener('pagehide'")), 'results?.koniecSesji(', 'session.finish(');
    przed(app.slice(app.indexOf('function frame(t)')), 'session.advance(', 'results?.tick(');
  });
  it('teksty w komunikaty.md', () => {
    const katalog = readFileSync('docs/wiedza/komunikaty.md', 'utf8');
    for (const t of [...Object.values(TEKSTY_WYNIKOW), ...Object.values(KONTROLERY), ...Object.values(PRZYCZYNY_KONCA)]) expect(katalog, t).toContain(`„${t}”`);
  });
});
