// P17 etap 6 – nakładka prowadząca „Wskazówki”: podpowiedzi w fazach ćw. 1 i 7, zmiana przebiegu, przełącznik w locie
// i oznaczenie wyniku, ćw. 9, zgodność geometrii nakładki z torem oceny, zgodność odtworzenia. Loty – skryptowym pilotem
// (test/helpers/pilot-tor.js), jak w szkolenie-etap4-loty.test.js; stan czytany po każdym kroku z obiektu oceny sesji.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { nowaSesja, K5 } from './helpers/pilot-tor.js';
import { odtworzDziennik } from './helpers/odtworzenie-dziennika.js';
import {
  TEKSTY, HintsSwitch, HintThrottle, PODPOWIEDZ_CO_MS, tekstPodpowiedzi, przebiegNakladki, geometriaNakladki, opisWskazowek,
  podpowiedzUkryta,
} from '../src/sim/hints.js';
import { rzut } from '../src/training/tor.js';
import { utworzOcene } from '../src/training/ocena.js';
import { OBJECT_FILES } from '../src/areas/loader.js';

const read = (f) => readFileSync(f, 'utf8');
const json = (o) => JSON.parse(JSON.stringify(o));
const K1 = { x: -10, z: -5 }, K4 = { x: 10, z: -5 }, K3 = { x: 10, z: -25 }, K2 = { x: -10, z: -25 };
const START7 = { x: K5.x, z: K5.z + 4 };

/** Zapisuje kolejne różne teksty podpowiedzi po krokach pilota (odległość zastąpiona „{X}”). */
function nagrywaj(p) {
  const teksty = [];
  const krok = p.krok.bind(p);
  p.krok = (frame) => {
    const ok = krok(frame);
    const t = tekstPodpowiedzi(p.ex.ocena, p.m, p.ex.wskazowki).replace(/– [\d,]+ m$/, '– {X} m');
    if (teksty[teksty.length - 1] !== t) teksty.push(t);
    return ok;
  };
  return teksty;
}

/** Kolejne fazy w tej kolejności (dodatkowe teksty między nimi dozwolone). */
function wKolejnosci(teksty, oczekiwane) {
  let i = 0;
  for (const t of teksty) if (t === oczekiwane[i]) i++;
  expect(oczekiwane.slice(i), `teksty: ${JSON.stringify(teksty)}`).toEqual([]);
}

function lotCw1(p) {
  p.doPunktu(K4.x, 2, K4.z, { holdS: 2 }).doPunktu(K3.x, 2, K3.z, { holdS: 2 }).doPunktu(K2.x, 2, K2.z, { holdS: 2 });
  return p.doPunktu(K1.x, 2, K1.z + 1.5, { vmax: 1 });
}

const za = 0.15;
const okragPrzeciwnie = (p) => p.okrag({ a0: 0, a1: 2 * Math.PI + za });
const okragZgodnie = (p) => p.okrag({ a0: 0, a1: -(2 * Math.PI + za) });
const doStartu7 = (p) => p.doPunktu(START7.x, 2, START7.z, { heading: 0, holdS: 2 });

const WROC = TEKSTY.powrot.replace('{N}', '1');

describe('podpowiedzi – ćw. 1', () => {
  it('na ziemi, dolot z odległością, wysokość, zatrzymanie, tor z kolejnością pachołków, koniec, po przyziemieniu nic', () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: 4 });
    expect(tekstPodpowiedzi(p.ex.ocena, p.m, p.ex.wskazowki)).toBe('Wystartuj i leć do punktu początkowego');
    const teksty = nagrywaj(p);
    p.start(0, 2, 0);
    expect(tekstPodpowiedzi(p.ex.ocena, p.m, p.ex.wskazowki)).toMatch(/^Leć do punktu początkowego – 11,\d m$/);
    p.doPunktu(K1.x, 4, K1.z, { holdS: 1 }); // w punkcie, za wysoko
    p.doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    lotCw1(p).laduj(0, 0);
    wKolejnosci(teksty, [
      TEKSTY.doPunktu, 'Ustaw wysokość 2 m', 'Zatrzymaj się na 1 s', 'Leć po torze: K1→K4→K3→K2→K1', 'Tor ukończony – wyląduj', '',
    ]);
    expect(tekstPodpowiedzi(p.ex.ocena, p.m, p.ex.wskazowki)).toBe('');
    expect(przebiegNakladki(p.ex.ocena, p.ex.wskazowki)).toBeNull(); // tor ukończony – bez linii
  });
});

describe('podpowiedzi i przebiegi – ćw. 7', () => {
  it('okrąg przeciwnie, powrót po przebiegu 1, okrąg zgodnie; linia pokazuje tylko bieżący przebieg', async () => {
    const p = nowaSesja({ exerciseId: 'cw7', flightCategory: 'szczegolna', seed: 4 });
    const teksty = nagrywaj(p);
    p.start(0, 2, 0);
    doStartu7(p);
    expect(przebiegNakladki(p.ex.ocena, p.ex.wskazowki)).toBe(0);
    okragPrzeciwnie(p);
    expect(przebiegNakladki(p.ex.ocena, p.ex.wskazowki)).toBe(1);
    expect(tekstPodpowiedzi(p.ex.ocena, p.m, p.ex.wskazowki)).toBe(WROC);
    doStartu7(p);
    okragZgodnie(p);
    p.laduj(0, 0);
    wKolejnosci(teksty, [
      TEKSTY.doPunktu, TEKSTY.zatrzymaj.replace('{T}', '1'),
      'Leć po okręgu przeciwnie do ruchu wskazówek zegara, przodem do K5', WROC,
      'Leć po okręgu zgodnie z ruchem wskazówek zegara, przodem do K5', TEKSTY.koniec, '',
    ]);
    expect(p.ex.ocena.wynik().tor).toBe('ukonczony');
    expect(p.session.loop.log.meta.exercise.ocena).toBeNull(); // sesja trwa – ocena dopisywana przy końcu
    const { log, text } = p.zapis();
    expect(log.meta.exercise.ocena.wskazowki).toBe(true);
    const res = await odtworzDziennik(text);
    expect(res.r.mismatches).toEqual([]);
    expect(res.r.finalHash).toBe(log.end.hash);
    expect(json(res.miary)).toEqual(json(log.meta.exercise.ocena.miary));
    expect(log.meta.exercise.ocena.miary.wskazowki).toBeUndefined(); // obok miar, nie w środku
  });
});

describe('przyziemienie przed końcem toru', () => {
  it('„Koniec oceny – naciśnij Reset” i brak linii, tylko przy włączonych wskazówkach', () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: 4 });
    p.start(0, 2, 0).doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    p.laduj(0, 0); // punkt startu – z dala od pachołków
    const { ocena, wskazowki: sw } = p.ex;
    expect(ocena.zamknieta).toBe('przyziemienie');
    expect(tekstPodpowiedzi(ocena, p.m, sw)).toBe('Koniec oceny – naciśnij Reset');
    expect(przebiegNakladki(ocena, sw)).toBeNull();
    p.zawis(0.5); // tekst zostaje do resetu
    expect(tekstPodpowiedzi(ocena, p.m, sw)).toBe(TEKSTY.koniecOceny);
    sw.toggle(ocena);
    expect(tekstPodpowiedzi(ocena, p.m, sw)).toBe('');
  });

  it('pierwszeństwo: rozłączenie zasłania, rozruch silników tego tekstu nie zasłania', () => {
    const spokoj = { rozlaczenie: false, rozruch: false };
    expect(podpowiedzUkryta(TEKSTY.koniecOceny, { ...spokoj, rozruch: true })).toBe(false);
    expect(podpowiedzUkryta(TEKSTY.koniecOceny, { ...spokoj, rozlaczenie: true })).toBe(true);
    expect(podpowiedzUkryta(TEKSTY.start, { ...spokoj, rozruch: true })).toBe(true);
    expect(podpowiedzUkryta(TEKSTY.start, spokoj)).toBe(false);
    expect(podpowiedzUkryta('', spokoj)).toBe(true);
  });
});

describe('przełącznik i oznaczenie wyniku', () => {
  const lot = (przelacz) => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: 4 });
    przelacz.przed?.(p);
    p.start(0, 2, 0);
    przelacz.wLocie?.(p);
    p.doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    p.laduj(K1.x, K1.z);
    przelacz.po?.(p);
    return p.zapis().log.meta.exercise.ocena;
  };
  const przelacz = (p) => p.ex.wskazowki.toggle(p.ex.ocena);

  it('domyślnie włączone → „ze wskazówkami”; wyłączone przed startem → „bez”; włączone w locie → „ze”', () => {
    expect(lot({}).wskazowki).toBe(true);
    expect(lot({ przed: przelacz }).wskazowki).toBe(false);
    expect(lot({ przed: przelacz, wLocie: przelacz }).wskazowki).toBe(true);
    // włączone dopiero po końcu oceny (po przyziemieniu) – nadal „bez”
    expect(lot({ przed: przelacz, po: (p) => { przelacz(p); p.zawis(0.5); } }).wskazowki).toBe(false);
  });

  it('wyłączenie w locie ukrywa podpowiedź i linię, stan lotu bez zmian', () => {
    const p = nowaSesja({ exerciseId: 'cw1', seed: 4 });
    p.start(0, 2, 0);
    const hash = p.session.loop.hash();
    przelacz(p);
    expect(tekstPodpowiedzi(p.ex.ocena, p.m, p.ex.wskazowki)).toBe('');
    expect(przebiegNakladki(p.ex.ocena, p.ex.wskazowki)).toBeNull();
    expect(p.session.loop.hash()).toBe(hash);
    expect(p.running).toBe(true);
  });

  it('nowa sesja: wybór zostaje, oznaczenie użycia od nowa', () => {
    const sw = new HintsSwitch(true);
    sw.used = true;
    sw.nowaSesja();
    expect(sw).toMatchObject({ pref: true, used: false });
  });

  it('rozbicie: oznaczenie w dzienniku zamkniętym rozbiciem', () => {
    const p = nowaSesja({ exerciseId: 'cw7', flightCategory: 'szczegolna', seed: 4 });
    p.start(0, 2, 0).doPunktu(K5.x, 0.2, K5.z, { heading: 0, vmax: 1 });
    expect(p.running).toBe(false);
    expect(p.session.logs[0].meta.exercise.ocena.wskazowki).toBe(true);
  });

  it('opis w wyniku; dziennik sprzed etapu 6 – „brak danych o wskazówkach”', () => {
    expect(opisWskazowek({ wskazowki: true })).toBe('Lot ze wskazówkami');
    expect(opisWskazowek({ wskazowki: false })).toBe('Lot bez wskazówek');
    expect(opisWskazowek({ wersja: 3, miary: {} })).toBe('brak danych o wskazówkach');
    expect(opisWskazowek(null)).toBe('brak danych o wskazówkach');
  });
});

describe('ćw. 9', () => {
  const ids = ['K1', 'K5', 'K2', 'K3', 'K6', 'K4'];
  const pos = { K1, K2, K3, K4, K5, K6: { x: 0, z: -20 } };
  const przelot = (p) => {
    p.doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    for (const id of ids.slice(1, -1)) p.doPunktu(pos[id].x, 2, pos[id].z, { holdS: 0 });
    p.doPunktu(K4.x + 1, 2, K4.z + 1.5, { vmax: 1 });
  };
  const doPolowy = () => {
    const p = nowaSesja({ exerciseId: 'cw9', seed: 4 });
    p.start(0, 2, 0);
    przelot(p);
    expect(p.ex.ocena.przebiegi[0].ukonczony).toBe(true);
    return p;
  };

  it('po przelocie 1 linia znika, przełącznik „wyłączone”, zostaje sam tekst o powrocie do startu przelotu 2', () => {
    const p = doPolowy();
    const sw = p.ex.wskazowki;
    expect(sw.wlaczone(p.ex.ocena)).toBe(false);
    expect(przebiegNakladki(p.ex.ocena, sw)).toBeNull();
    expect(tekstPodpowiedzi(p.ex.ocena, p.m, sw)).toBe(WROC);
    p.doPunktu(K1.x, 2, K1.z, { holdS: 2 });
    expect(p.ex.ocena.faza).toBe('zawis');
    expect(tekstPodpowiedzi(p.ex.ocena, p.m, sw)).toBe(TEKSTY.tor);
    p.doPunktu(K5.x, 2, K5.z);
    expect(p.ex.ocena.faza).toBe('lot');
    expect(tekstPodpowiedzi(p.ex.ocena, p.m, sw)).toBe('');
    const { log } = p.zapis();
    expect(log.meta.exercise.ocena).toMatchObject({ wskazowki: true, nakladkaPrzelot2: false });
  });

  it('włączenie w przelocie 2 pokazuje linię przelotu 2 i zapisuje użycie; wybór kursanta bez zmian', async () => {
    const p = doPolowy();
    const sw = p.ex.wskazowki;
    sw.toggle(p.ex.ocena);
    expect(przebiegNakladki(p.ex.ocena, sw)).toBe(1);
    expect(sw.pref).toBe(true);
    p.zawis(0.5);
    const { log, text } = p.zapis();
    expect(log.meta.exercise.ocena.nakladkaPrzelot2).toBe(true);
    const res = await odtworzDziennik(text);
    expect(res.r.mismatches).toEqual([]);
    expect(json(res.miary)).toEqual(json(log.meta.exercise.ocena.miary));
  });

  it('przelot 1 nieukończony – nakladkaPrzelot2 null', () => {
    const p = nowaSesja({ exerciseId: 'cw9', seed: 4 });
    p.start(0, 2, 0);
    expect(p.zapis().log.meta.exercise.ocena.nakladkaPrzelot2).toBeNull();
  });
});

describe('geometria nakładki = tor oceny', () => {
  const coneData = OBJECT_FILES.szkoleniowy.data;
  for (const [id, wariant] of [['cw1'], ['cw2'], ['cw3'], ['cw4', 'stala'], ['cw5', 'I'], ['cw6'], ['cw7'], ['cw8'], ['cw9']]) {
    it(`${id}: każdy punkt linii i strzałki leży na torze, punkt początkowy = start przebiegu`, () => {
      const ocena = utworzOcene({ exerciseId: id, wariant: wariant ?? null, coneData, flightCategory: 'otwarta' });
      ocena.tor.przebiegi.forEach((t, iP) => {
        const g = geometriaNakladki(ocena, iP);
        const naTorze = (q) => Math.min(...t.elementy.map((e) => rzut(e, q.x, q.z).d));
        for (const q of [...g.linia.flat(), ...g.strzalki]) expect(naTorze(q)).toBeLessThan(1e-9);
        expect(g.linia).toHaveLength(t.elementy.length);
        expect(g.start).toEqual({ x: t.start.x, z: t.start.z, r: ocena.p.punkt.promienM });
        expect(g.zatrzymania.map(({ x, z }) => [x, z])).toEqual(ocena.tor.zatrzymania ? t.narozniki.map((n) => [n.x, n.z]) : []);
        for (const s of g.strzalki) expect(Math.hypot(s.ux, s.uz)).toBeCloseTo(1, 9);
      });
    });
  }
  it('narożniki wymaganych zatrzymań tylko w ćw. 1–3', () => {
    const z = (id) => geometriaNakladki(utworzOcene({ exerciseId: id, coneData, flightCategory: 'otwarta' }), 0).zatrzymania.length;
    expect([z('cw1'), z('cw2'), z('cw3'), z('cw9')]).toEqual([3, 3, 3, 0]);
  });
});

describe('bez migotania i teksty', () => {
  it('tekst zmienia się nie częściej niż co 0,3 s; reset – od razu', () => {
    const t = new HintThrottle();
    expect(t.update('a', 1000)).toBe('a');
    expect(t.update('b', 1000 + PODPOWIEDZ_CO_MS - 1)).toBe('a');
    expect(t.update('b', 1000 + PODPOWIEDZ_CO_MS)).toBe('b');
    t.reset();
    expect(t.update('c', 1000 + PODPOWIEDZ_CO_MS + 1)).toBe('c');
  });

  it('wszystkie teksty w komunikaty.md; przycisk, pole i klawisz N w interfejsie', () => {
    const kom = read('docs/wiedza/komunikaty.md');
    for (const t of Object.values(TEKSTY)) expect(kom, t).toContain(`„${t}”`);
    const html = read('index.html');
    const dock = html.slice(html.indexOf('id="dock-exercise"'), html.indexOf('id="dock-sticks"'));
    expect(dock).toContain('id="btn-hints"');
    expect(html).toContain('id="exercise-overlay" checked /> Wskazówki');
    expect(html).not.toContain('Nakładka prowadząca');
    expect(read('src/sim/app.js')).toContain('KeyN: toggleHints');
  });
});
