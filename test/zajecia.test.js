// Zajęcia i blokada wskazówek w symulatorze (decyzje z 01.01.2027): odczyt stanu (src/sim/zajecia.js), blokada startu dla
// klawiatury i kontrolera (silniki), blokada wskazówek (HintsSwitch) i jej zapis w dzienniku. Serwer – test/serwer.test.js.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Zajecia, KOMUNIKATY_ZAJEC, ZAJECIA_CO_MS } from '../src/sim/zajecia.js';
import { HintsSwitch, TEKSTY, tekstPodpowiedzi, przebiegNakladki } from '../src/sim/hints.js';
import { EngineGate } from '../src/input/engines.js';
import { nowaSesja } from './helpers/pilot-tor.js';

const read = (f) => readFileSync(f, 'utf8');
const K1 = { x: -10, z: -5 };

/** Serwer zastępczy: `odp` – bieżąca odpowiedź (obiekt, 401, 500 albo Error). */
function serwer(odp = ZAMKNIETE) {
  const s = { odp, zadania: [] };
  s.zajecia = new Zajecia({
    fetchFn: async (url, o) => {
      s.zadania.push(url);
      expect(o.signal).toBeInstanceOf(AbortSignal);
      if (s.odp instanceof Error) throw s.odp;
      if (typeof s.odp === 'number') return { ok: false, status: s.odp };
      const dane = s.odp;
      return { ok: true, status: 200, json: async () => dane };
    },
  });
  /** Klatka i czekanie na odpowiedź. */
  s.klatka = async (t, naZiemi = true) => {
    s.zajecia.tick(t, naZiemi);
    await s.zajecia.pending;
    return s.zajecia;
  };
  return s;
}
const OTWARTE = { otwarte: true, id: 'z1', tryb: 'wyniki', wskazowkiZablokowane: false, rola: 'kursant', konto: 'kursant-1' };
const ZAMKNIETE = { ...OTWARTE, otwarte: false, id: null };

describe('odczyt stanu zajęć', () => {
  it('przed pierwszą odpowiedzią start zablokowany; potem odczyt co 5 s, komunikat znika sam po otwarciu', async () => {
    const s = serwer();
    expect(s.zajecia).toMatchObject({ wolnoStartowac: false, komunikat: 'Sprawdzam, czy zajęcia są otwarte…' });
    await s.klatka(0);
    expect(s.zajecia).toMatchObject({ wolnoStartowac: false, komunikat: 'Zajęcia zamknięte – poczekaj na instruktora' });
    s.odp = OTWARTE;
    await s.klatka(ZAJECIA_CO_MS - 1);
    expect(s.zadania).toHaveLength(1);
    await s.klatka(ZAJECIA_CO_MS);
    expect(s.zajecia).toMatchObject({ wolnoStartowac: true, komunikat: null });
    expect(s.zadania).toEqual(['/zajecia', '/zajecia']);
  });

  it('w locie żadnych żądań; po lądowaniu od razu odczyt', async () => {
    const s = serwer(OTWARTE);
    await s.klatka(0);
    s.odp = ZAMKNIETE;
    for (let t = 100; t < 60_000; t += 100) await s.klatka(t, false);
    expect(s.zadania).toHaveLength(1);
    expect(s.zajecia.wolnoStartowac).toBe(true); // zamknięcie w locie jeszcze nieznane
    await s.klatka(60_000);
    expect(s.zadania).toHaveLength(2);
    expect(s.zajecia.wolnoStartowac).toBe(false); // następny start zablokowany
    // krótki lot: lądowanie przed upływem 5 s też daje odczyt od razu
    await s.klatka(60_100, false);
    await s.klatka(60_200);
    expect(s.zadania).toHaveLength(3);
  });

  it('trwający odczyt – bez drugiego żądania', async () => {
    let n = 0;
    const z = new Zajecia({ fetchFn: () => { n++; return new Promise(() => {}); } });
    z.tick(0, true);
    z.tick(ZAJECIA_CO_MS * 3, true);
    expect(n).toBe(1);
  });

  it('pierwszy odczyt nieudany: „Brak połączenia z serwerem”, kolejne próby co 5 s', async () => {
    for (const zle of [new Error('sieć'), 500, { cos: 1 }, { ...OTWARTE, id: null }, { ...OTWARTE, tryb: 'inny' }]) {
      const s = serwer(zle);
      await s.klatka(0);
      expect(s.zajecia).toMatchObject({ wolnoStartowac: false, komunikat: 'Brak połączenia z serwerem' });
      await s.klatka(ZAJECIA_CO_MS);
      expect(s.zadania).toHaveLength(2);
      s.odp = OTWARTE;
      await s.klatka(2 * ZAJECIA_CO_MS);
      expect(s.zajecia.wolnoStartowac).toBe(true);
    }
  });

  it('późniejsza przerwa w sieci nie zmienia ostatniego znanego stanu', async () => {
    for (const [odp, wolno] of [[OTWARTE, true], [ZAMKNIETE, false], [401, false]]) {
      const s = serwer(odp);
      await s.klatka(0);
      const { stan } = s.zajecia;
      s.odp = new Error('sieć');
      await s.klatka(ZAJECIA_CO_MS);
      s.odp = 500;
      await s.klatka(2 * ZAJECIA_CO_MS);
      expect(s.zajecia).toMatchObject({ stan, wolnoStartowac: wolno });
    }
  });

  it('401 – „Sesja wygasła”, start zablokowany', async () => {
    const s = serwer(OTWARTE);
    await s.klatka(0);
    s.odp = 401;
    await s.klatka(ZAJECIA_CO_MS);
    expect(s.zajecia).toMatchObject({ wolnoStartowac: false, komunikat: 'Sesja wygasła – wyloguj się i zaloguj ponownie' });
  });

  it('konto instruktora: lata przy zamkniętych zajęciach i bez blokady wskazówek', async () => {
    const s = serwer({ ...ZAMKNIETE, wskazowkiZablokowane: true, rola: 'instruktor', konto: 'instruktor' });
    await s.klatka(0);
    expect(s.zajecia).toMatchObject({ wolnoStartowac: true, komunikat: null, blokadaWskazowek: false });
  });

  it('blokada wskazówek kursanta niezależna od otwarcia', async () => {
    const s = serwer({ ...OTWARTE, wskazowkiZablokowane: true });
    await s.klatka(0);
    expect(s.zajecia).toMatchObject({ wolnoStartowac: true, blokadaWskazowek: true });
  });

  it('identyfikator, tryb i konto z ostatniej udanej odpowiedzi', async () => {
    const s = serwer({ ...OTWARTE, tryb: 'trenazer' });
    await s.klatka(0);
    expect(s.zajecia).toMatchObject({ id: 'z1', tryb: 'trenazer', konto: 'kursant-1', rola: 'kursant' });
    s.odp = new Error('sieć');
    await s.klatka(ZAJECIA_CO_MS);
    expect(s.zajecia).toMatchObject({ id: 'z1', tryb: 'trenazer' });
    s.odp = ZAMKNIETE;
    await s.klatka(2 * ZAJECIA_CO_MS);
    expect(s.zajecia).toMatchObject({ id: null, tryb: 'wyniki' });
  });

  it('komunikaty i napis na przycisku są w komunikaty.md', () => {
    const katalog = read('docs/wiedza/komunikaty.md');
    for (const t of [...Object.values(KOMUNIKATY_ZAJEC), TEKSTY.zablokowane, TEKSTY.zablokowaneKrotko]) expect(katalog, t).toContain(`„${t}”`);
  });
});

describe('blokada startu – klawiatura i kontroler', () => {
  const dol = { roll: -1, pitch: -1, yaw: 1, throttle: -1 }; // kombinacja rozruchu
  const ziemia = { landed: true, connected: true };

  it('pad / pilot USB: zablokowane – rozruch nie włącza silników; po odblokowaniu działa', () => {
    const g = new EngineGate();
    for (let i = 0; i < 30; i++) g.update(dol, 0.1, { ...ziemia, locked: true });
    expect([g.running, g.progress]).toEqual([false, 0]);
    expect(g.update({ ...dol, throttle: 1 }, 0.1, { ...ziemia, locked: true }).throttle).toBe(0);
    for (let i = 0; i < 11; i++) g.update(dol, 0.1, ziemia);
    expect(g.running).toBe(true);
  });

  it('silniki pracujące na ziemi wyłączają się; w locie blokada bez wpływu', () => {
    const g = new EngineGate();
    const gaz = { roll: 0, pitch: 0, yaw: 0, throttle: 1 };
    expect(g.update(gaz, 0.1, { landed: false, locked: true })).toBe(gaz); // lot trwa
    expect(g.running).toBe(true);
    expect(g.update(gaz, 0.1, { ...ziemia, locked: true }).throttle).toBe(0); // po przyziemieniu
    expect(g.running).toBe(false);
  });

  it('app.js: klawiatura – gaz ≤ 0 na ziemi przez flightBlocked(); żądania i blokada wskazówek przed krokami symulacji', () => {
    const app = read('src/sim/app.js');
    const frame = app.slice(app.indexOf('function frame(t)'));
    expect(frame).toContain('flightBlocked() && model().landed ?');
    expect(frame).toContain('locked: lessonClosed() }');
    expect(frame.indexOf('lessons?.tick(t, session.canChangeExercise());')).toBeLessThan(frame.indexOf('session.advance('));
    expect(frame.indexOf('syncHintLock();')).toBeLessThan(frame.indexOf('session.advance('));
    // wybór ćwiczenia i ustawienia nie zależą od zajęć
    expect(app).not.toMatch(/disabled = .*(flightBlocked|lessonClosed)/);
  });

  it('w locie jedyne żądania symulatora to /zajecia i konto – oba tylko na ziemi', () => {
    expect(read('src/sim/zajecia.js')).toContain('if (!naZiemi) return;');
    expect(read('src/sim/app.js')).not.toMatch(/\bfetch\(/);
  });
});

describe('blokada wskazówek (HintsSwitch)', () => {
  const blokuj = (p, v) => p.ex.wskazowki.ustawBlokade(v, p.m.landed && !p.session.loop.log.events.some((e) => e.type === 'lot.start'));

  it('przed startem: od razu, bez linii i podpowiedzi, przełącznik nie działa; lot w dzienniku wskazowki = false', () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: 4 });
    const sw = p.ex.wskazowki;
    blokuj(p, true);
    expect([sw.wlaczone(p.ex.ocena), tekstPodpowiedzi(p.ex.ocena, p.m, sw), przebiegNakladki(p.ex.ocena, sw)]).toEqual([false, '', null]);
    sw.toggle(p.ex.ocena);
    expect([sw.wlaczone(p.ex.ocena), sw.pref]).toEqual([false, true]);
    p.start(0, 2, 0).doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    p.laduj(K1.x, K1.z);
    expect(p.zapis().log.meta.exercise.ocena.wskazowki).toBe(false);
  });

  it('po starcie: dopiero od następnej sesji – także po lądowaniu w tej samej', () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: 4 });
    const sw = p.ex.wskazowki;
    p.start(0, 2, 0);
    blokuj(p, true);
    expect([sw.blokada, sw.wlaczone(p.ex.ocena)]).toEqual([false, true]);
    p.laduj(0, 0);
    blokuj(p, true);
    expect(sw.blokada).toBe(false);
    sw.nowaSesja(); // Reset, zmiana ćwiczenia
    expect([sw.blokada, sw.wlaczone(p.ex.ocena)]).toEqual([true, false]);
  });

  it('po Resecie (ExerciseSession) obowiązuje; zdjęcie – według tej samej zasady; własny wybór wraca', () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: 4 });
    const sw = p.ex.wskazowki;
    sw.toggle(p.ex.ocena); // kursant wyłączył
    blokuj(p, true);
    sw.nowaSesja();
    blokuj(p, false);
    expect([sw.blokada, sw.pref, sw.wlaczone(p.ex.ocena)]).toEqual([false, false, false]);
    sw.toggle(p.ex.ocena); // włączył
    blokuj(p, true);
    sw.nowaSesja();
    p.start(0, 2, 0);
    blokuj(p, false); // w sesji po starcie – zostaje zablokowane
    expect(sw.wlaczone(p.ex.ocena)).toBe(false);
    p.laduj(0, 0);
    sw.nowaSesja();
    expect(sw.wlaczone(p.ex.ocena)).toBe(true);
    expect(sw.pref).toBe(true);
  });

  it('ćw. 9, przelot 2: bez linii, tekstu o powrocie i przełącznika; nakladkaPrzelot2 false', () => {
    const p = nowaSesja({ exerciseId: 'cw9', seed: 4 });
    const sw = p.ex.wskazowki;
    blokuj(p, true);
    const pos = { K5: { x: 0, z: -5 }, K2: { x: -10, z: -25 }, K3: { x: 10, z: -25 }, K6: { x: 0, z: -20 }, K4: { x: 10, z: -5 } };
    p.start(0, 2, 0).doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    for (const id of ['K5', 'K2', 'K3', 'K6']) p.doPunktu(pos[id].x, 2, pos[id].z, { holdS: 0 });
    p.doPunktu(pos.K4.x + 1, 2, pos.K4.z + 1.5, { vmax: 1 });
    expect(p.ex.ocena.przebiegi[0].ukonczony).toBe(true);
    expect([tekstPodpowiedzi(p.ex.ocena, p.m, sw), przebiegNakladki(p.ex.ocena, sw)]).toEqual(['', null]);
    sw.toggle(p.ex.ocena);
    expect([sw.wlaczone(p.ex.ocena), sw.pref2, sw.zmieniony2]).toEqual([false, false, false]);
    p.zawis(0.5);
    expect(p.zapis().log.meta.exercise.ocena).toMatchObject({ wskazowki: false, nakladkaPrzelot2: false });
  });

  it('bez paczki kursowej blokady nie ma (domyślnie wyłączona)', () => {
    const sw = new HintsSwitch(true);
    expect([sw.blokada, sw.zadana]).toEqual([false, false]);
  });
});
