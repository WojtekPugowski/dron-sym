// P17 etap 4 – automatyzacja testu ręcznego P17-5 (loty ćwiczeń 1 i 7) w Node, bez przeglądarki (08.12.2026).
// Skryptowy „pilot” (test/helpers/pilot-tor.js) leci w symulacji tak, jak kursant w teście ręcznym: obszar szkoleniowy,
// profil „4T”, F·T (klawisze 1 i T), kontroler „klawiatura”, stałe ziarno; test sprawdza wynik oceny (stan toru, zatrzymania,
// rozbicie) i zgodność z odtworzeniem dziennika tą samą drogą co `test/replay-file.test.js`
// (test/helpers/odtworzenie-dziennika.js: tekst pliku → importLog → replay + onStep). Wartości liczbowe miar są
// ILUSTRACYJNE (progi z cwiczenia.json) – asercje tylko na stan toru, zatrzymania w promieniu 1 m, rozbicie i zgodność, nie na metry.
// Determinizm: ziarno stałe, bez zegara i losowości w teście i pilocie.
import { describe, it, expect } from 'vitest';
import { nowaSesja, K5 } from './helpers/pilot-tor.js';
import { odtworzDziennik } from './helpers/odtworzenie-dziennika.js';

const HZ = 120;
const SEED = 4;
const K1 = { x: -10, z: -5 }, K4 = { x: 10, z: -5 }, K3 = { x: 10, z: -25 }, K2 = { x: -10, z: -25 };
const json = (o) => JSON.parse(JSON.stringify(o)); // jak w pliku dziennika (bez −0 i undefined)

/** Ćw. 1 jak w teście ręcznym: K1 (zawis 2 s) → K4 → K3 → K2 (zatrzymania po 2 s) → powrót do K1 z lekkim przelotem. */
function lotCw1(p, { poK1 = () => {} } = {}) {
  p.start(0, 2, 0).doPunktu(K1.x, 2, K1.z, { holdS: 2 });
  poK1(p);
  p.doPunktu(K4.x, 2, K4.z, { holdS: 2 }).doPunktu(K3.x, 2, K3.z, { holdS: 2 }).doPunktu(K2.x, 2, K2.z, { holdS: 2 });
  return p.doPunktu(K1.x, 2, K1.z + 1.5, { vmax: 1 }); // „lekko za K1 (na południe)” – przelot, bez zatrzymania
}

/** Ćw. 7 jak w teście ręcznym: zawis 2 s w punkcie 4 m przed K5, okrąg przeciwnie, zatrzymanie 2 s, okrąg zgodnie. */
function lotCw7(p) {
  const start = { x: K5.x, z: K5.z + 4 }; // 6 m na północ od H
  const za = 0.15; // rad – „lekko za punkt startu” (ok. 0,6 m)
  p.start(0, 2, 0).doPunktu(start.x, 2, start.z, { heading: 0, holdS: 2 });
  p.okrag({ a0: 0, a1: 2 * Math.PI + za }); // przeciwnie do ruchu wskazówek zegara
  p.doPunktu(start.x, 2, start.z, { heading: 0, holdS: 2 });
  p.okrag({ a0: 0, a1: -(2 * Math.PI + za) }); // zgodnie z ruchem wskazówek zegara
  return p;
}

/**
 * Zakończenie sesji (Reset), zapis dziennika jak do pliku i odtworzenie tą samą drogą co replay-file.test.js.
 * Sprawdza zgodność: skróty próbek i skrót końcowy, przyczyna końca, miary z odtworzenia = zapisane w dzienniku = z sesji.
 */
async function sprawdzZgodnoscZOdtworzeniem(p) {
  const { log, text } = p.zapis();
  const naZywo = p.ex.ocena ? json(p.ex.ocena.wynik()) : null; // miary z obiektu oceny sesji (na żywo)
  const res = await odtworzDziennik(text);
  expect(res.r.mismatches).toEqual([]);
  expect(res.end.hash).toBe(log.end.hash);
  expect(res.r.finalHash).toBe(res.end.hash); // skrót końcowy zgodny
  expect(res.r.loop.log.end.przyczyna).toBe(log.end.przyczyna);
  expect(res.r.loop.log.samples.length).toBe(log.samples.length);
  const zapisane = json(log.meta.exercise.ocena?.miary ?? null);
  expect(zapisane).toEqual(naZywo); // dziennik = ocena sesji
  expect(json(res.miary)).toEqual(naZywo); // odtworzenie = ocena na żywo
  expect(json(res.r.loop.log.meta.exercise.ocena?.miary ?? null)).toEqual(naZywo); // …także w dzienniku odtworzonej pętli
  return { ...res, naZywo };
}

describe('ćw. 1 – lot skryptowym pilotem (kategoria otwarta, 4T, F·T)', () => {
  it('pełny lot: K1, K4, K3, K2 z zatrzymaniami, powrót do K1 z przelotem, lądowanie na H – tor ukończony, przyziemienie, bez rozbicia; na żywo = z odtworzenia', async () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: SEED });
    expect(p.session.loop.targetSwitchPos).toBe('F'); // F·T jak w teście ręcznym
    expect(p.session.loop.targetFPosition).toBe('T');
    lotCw1(p);
    // w locie, przed końcem toru po minięciu K1 – wynik jeszcze niegotowy; tu tor już ukończony (minięty K1), dron w powietrzu
    expect(p.ex.ocena.gotowy).toBe(true);
    expect(p.ex.ocena.wynik()).toMatchObject({ tor: 'ukonczony', koniec: null });
    p.laduj(0, 0);
    expect(p.m.landed).toBe(true);
    const w = p.ex.ocena.wynik();
    expect(w).toMatchObject({ tor: 'ukonczony', koniec: 'przyziemienie' });
    expect(w.przebiegi).toHaveLength(1);
    expect(w.przebiegi[0].ukonczony).toBe(true);
    expect(w.przebiegi[0].zatrzymania.map((z) => z.punkt)).toEqual(['K4', 'K3', 'K2']);
    for (const z of w.przebiegi[0].zatrzymania) {
      expect(z.zatrzymano, z.punkt).toBe(true);
      expect(z.odlegloscM, z.punkt).toBeLessThanOrEqual(1); // zatrzymanie w promieniu 1 m
    }
    expect(w.calosc.zatrzymania).toEqual({ wymagane: 3, brak: 0 });
    expect(w.bezpieczenstwo.rozbicie).toBeNull();
    expect(w.bezpieczenstwo.predkosc).toBeNull(); // kategoria otwarta – bez miary prędkości
    expect(p.m.crash).toBeNull();
    const r = await sprawdzZgodnoscZOdtworzeniem(p);
    expect(r.log.end.przyczyna).toBe('reset');
    expect(r.meta.exercise).toMatchObject({ exerciseId: 'cw1', profileId: 'm4t', flightCategory: 'otwarta', areaId: 'szkoleniowy' });
    expect(r.meta.seed).toBe(SEED);
  });

  it('lot jest deterministyczny: ten sam skrypt i ziarno → ten sam skrót końcowy i miary', async () => {
    const lot = async () => {
      const p = nowaSesja({ exerciseId: 'cw1', seed: SEED });
      lotCw1(p).laduj(0, 0);
      return { hash: p.session.loop.hash(), kroki: p.kroki, miary: json(p.ex.ocena.wynik()) };
    };
    expect(await lot()).toEqual(await lot());
  });

  it('lądowanie w połowie boku: tor niepełny, przyziemienie; drugi start nie zmienia wyniku (jedna próba na sesję)', async () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: SEED });
    p.start(0, 2, 0).doPunktu(K1.x, 2, K1.z, { holdS: 2 }).doPunktu(0, 2, K1.z); // w stronę K4 – połowa boku K1–K4
    p.laduj(0, K1.z);
    expect(p.m.landed).toBe(true);
    const po1 = json(p.ex.ocena.wynik());
    expect(po1).toMatchObject({ tor: 'niepelny', koniec: 'przyziemienie' });
    expect(po1.przebiegi[0].ukonczony).toBe(false);
    // drugi start (sesja trwa) i lot dalej po całym torze
    expect(p.running).toBe(true);
    p.start(0, 2, K1.z).doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    lotCw1(p).laduj(0, 0);
    expect(p.m.landed).toBe(true);
    expect(json(p.ex.ocena.wynik())).toEqual(po1); // wynik bez zmian
    expect(p.ex.ocena.wynik().tor).toBe('niepelny');
    await sprawdzZgodnoscZOdtworzeniem(p);
  });
});

describe('ćw. 7 – lot skryptowym pilotem (kategoria szczególna, 4T, F·T)', () => {
  it('okrąg przeciwnie, zatrzymanie, okrąg zgodnie, lądowanie na H – tor ukończony, przyziemienie, bez rozbicia; na żywo = z odtworzenia', async () => {
    const p = nowaSesja({ exerciseId: 'cw7', flightCategory: 'szczegolna', seed: SEED });
    lotCw7(p);
    expect(p.ex.ocena.wynik()).toMatchObject({ tor: 'ukonczony', koniec: null });
    p.laduj(0, 0);
    expect(p.m.landed).toBe(true);
    const w = p.ex.ocena.wynik();
    expect(w).toMatchObject({ tor: 'ukonczony', koniec: 'przyziemienie' });
    expect(w.przebiegi.map((x) => x.ukonczony)).toEqual([true, true]);
    expect(w.bezpieczenstwo.rozbicie).toBeNull();
    expect(w.bezpieczenstwo.predkosc).not.toBeNull(); // kategoria szczególna – jest miara prędkości
    expect(w.calosc.zatrzymania).toBeNull(); // ćw. 7 – bez wymaganych zatrzymań w narożnikach
    expect(p.m.crash).toBeNull();
    const r = await sprawdzZgodnoscZOdtworzeniem(p);
    expect(r.meta.exercise).toMatchObject({ exerciseId: 'cw7', flightCategory: 'szczegolna' });
  });

  it('uderzenie w K5: rozbicie (K5), tor niepełny, koniec sesji; na żywo = z odtworzenia', async () => {
    const p = nowaSesja({ exerciseId: 'cw7', flightCategory: 'szczegolna', seed: SEED });
    p.start(0, 2, 0).doPunktu(K5.x, 2, K5.z + 4, { heading: 0, holdS: 2 });
    p.doPunktu(K5.x, 0.2, K5.z, { heading: 0, vmax: 1 }); // w pachołek K5
    expect(p.running).toBe(false);
    expect(p.m.crash).not.toBeNull();
    const w = p.ex.ocena.wynik();
    expect(w).toMatchObject({ tor: 'niepelny', koniec: 'rozbicie' });
    expect(w.bezpieczenstwo.rozbicie).toEqual({ przyczyna: 'obiekt', obiekt: 'K5' });
    const r = await sprawdzZgodnoscZOdtworzeniem(p);
    expect(r.log.end.przyczyna).toBe('rozbicie');
    expect(r.log.events.find((e) => e.type === 'lot.rozbicie').data.obiekt).toBe('K5');
    expect(r.r.loop.log.events.find((e) => e.type === 'lot.rozbicie').data).toEqual(r.log.events.find((e) => e.type === 'lot.rozbicie').data);
  });
});

describe('lot swobodny', () => {
  it('start, lądowanie, Reset: bez wyniku oceny (ocena null), odtworzenie zgodne', async () => {
    const p = nowaSesja({ exerciseId: null, seed: SEED });
    expect(p.ex.ocena).toBeNull();
    p.start(0, 2, 0).zawis(1).laduj(0, 0);
    expect(p.m.landed).toBe(true);
    const { log, text } = p.zapis();
    expect(log.meta.exercise).toMatchObject({ exerciseId: null, wariant: null, ocena: null });
    const res = await odtworzDziennik(text);
    expect(res.ocena).toBeNull();
    expect(res.miary).toBeNull();
    expect(res.r.mismatches).toEqual([]);
    expect(res.r.finalHash).toBe(res.end.hash);
    expect(res.r.loop.log.meta.exercise.ocena).toBeNull();
  });
});

describe('ćw. 1 – zawis z korektami położenia (kiedy startuje ocena toru)', () => {
  /** Cztery krótkie dotknięcia drążka (naprzemiennie przód / tył) co ok. 0,5 s, w zawisie nad K1. */
  const korekty = (stick, krokow) => (p) => {
    for (let i = 0; i < 4; i++) {
      p.dotkniecie({ pitch: i % 2 ? -stick : stick }, krokow, 2, 0);
      p.zawis(0.5, { x: K1.x, y: 2, z: K1.z, heading: 0 });
    }
  };
  const odK1 = (p) => Math.sqrt((p.m.pos.x - K1.x) ** 2 + (p.m.pos.z - K1.z) ** 2);

  it('łagodne korekty (prędkość < 0,3 m/s): ocena nie startuje w zawisie; potem lot po torze – tor ukończony, zgodny z odtworzeniem', async () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: SEED });
    p.start(0, 2, 0).doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    korekty(0.3, 12)(p); // 0,1 s wychylenia 0,3 – prędkość szczytowa ok. 0,1 m/s
    expect(odK1(p)).toBeLessThan(0.5);
    const w0 = p.ex.ocena.wynik();
    expect(w0.calosc.czasS).toBe(0); // żadna miara jeszcze nie liczona
    expect(w0.kursOdniesieniaDeg).toBeNull(); // kurs odniesienia ustalany dopiero przy starcie lotu
    // dalszy lot (zawis nad K1 był przed korektami, jest następny po nich) – bez ponownego ustawiania punktu
    p.doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    p.doPunktu(K4.x, 2, K4.z, { holdS: 2 }).doPunktu(K3.x, 2, K3.z, { holdS: 2 }).doPunktu(K2.x, 2, K2.z, { holdS: 2 });
    p.doPunktu(K1.x, 2, K1.z + 1.5, { vmax: 1 }).laduj(0, 0);
    expect(p.ex.ocena.wynik()).toMatchObject({ tor: 'ukonczony', koniec: 'przyziemienie' });
    await sprawdzZgodnoscZOdtworzeniem(p);
  });

  // Dawny ZNANY PROBLEM (it.fails do 08.12.2026): krótkie, ostre dotknięcie drążka (0,1 s pełnego wychylenia, ok. 0,34 m/s,
  // przesunięcie ok. 0,1 m) uruchamiało ocenę. Od wersji miar 3 (decyzja Wojtka z 08.12.2026, wariant A) wylot = prędkość
  // ≥ 0,3 m/s przez ≥ 1 s albo odległość > 1 m od punktu startu – korekty w zawisie oceny nie startują.
  it('ostre korekty w zawisie (≥ 0,3 m/s przez 0,1 s, dron nadal nad K1) nie uruchamiają oceny toru; potem lot po torze – zgodny z odtworzeniem', async () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: SEED });
    p.start(0, 2, 0).doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    korekty(1, 12)(p);
    expect(odK1(p)).toBeLessThan(0.5); // dron nie opuścił punktu startu
    const w = p.ex.ocena.wynik();
    expect(w.calosc.czasS).toBe(0);
    expect(w.kursOdniesieniaDeg).toBeNull();
    p.doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    p.doPunktu(K4.x, 2, K4.z, { holdS: 2 }).doPunktu(K3.x, 2, K3.z, { holdS: 2 }).doPunktu(K2.x, 2, K2.z, { holdS: 2 });
    p.doPunktu(K1.x, 2, K1.z + 1.5, { vmax: 1 }).laduj(0, 0);
    expect(p.ex.ocena.wynik()).toMatchObject({ tor: 'ukonczony', koniec: 'przyziemienie' });
    await sprawdzZgodnoscZOdtworzeniem(p);
  });
});
