// P17 etap 3: dane ćwiczeń i zgodność tekstów z docs/wiedza/, wybór ćwiczenia i wariantu, ocena z uwagami instruktora
// (reset, rozbicie, zmiana ćwiczenia, zamknięcie karty), zapis → odtworzenie, schemat trasy ćw. 9.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PROFILES } from '../src/profiles.js';
import { FlightSession, sessionStartOptions } from '../src/sim/session.js';
import { replay } from '../src/sim/core/loop.js';
import { importLog, exportLog } from '../src/sim/core/flightLog.js';
import { areaCollisionWorld } from '../src/sim/areaSelect.js';
import { OBJECT_FILES } from '../src/areas/loader.js';
import { handleSimKey } from '../src/sim/keys.js';
import { SIM_PATHS } from '../tools/model-revision.mjs';
import { CWICZENIA, cwiczeniaSha256, exerciseOptions, resolveExercise } from '../src/training/cwiczenia.js';
import { ExerciseSession } from '../src/training/sesja.js';
import { routeSchema, routeSvg } from '../src/training/schemat.js';

const read = (f) => readFileSync(f, 'utf8');
const sts = read('docs/wiedza/cwiczenia-sts01.md');
const kom = read('docs/wiedza/komunikaty.md');
const SHA = await cwiczeniaSha256();
const section = (md, head) => md.split(`\n### ${head}\n`)[1].split(/\n##+ /)[0];
const quote = (head) => section(sts, head).split('\n').filter((l) => l.startsWith('>')).map((l) => l.slice(1).trim()).filter(Boolean);
const SUBS = section(kom, 'Zamiana terminów w tekstach z docx – odmiana (05.12.2026, etap 3; tłumaczenie robocze)')
  .split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| Tekst dosłowny')).map((l) => l.split('|').slice(1, 3).map((s) => s.trim()));
const sub = (s) => SUBS.reduce((t, [a, b]) => t.replaceAll(a, b), s);

describe('dane ćwiczeń', () => {
  it('10 ćwiczeń; suma z tego samego tekstu co plik; poza SIM_PATHS; eol=lf', () => {
    expect(CWICZENIA.cwiczenia.map((c) => c.id)).toEqual(Array.from({ length: 10 }, (_, i) => `cw${i + 1}`));
    expect(SHA).toBe(createHash('sha256').update(readFileSync('src/training/cwiczenia.json')).digest('hex'));
    expect(SIM_PATHS.some((p) => p.startsWith('src/training'))).toBe(false);
    expect(read('.gitattributes')).toContain('src/training/*.json text eol=lf');
  });

  it('tytuły, opisy, „pozwala na opanowanie” i kryteria – dosłownie z cwiczenia-sts01.md po zamianie terminów', () => {
    expect(SUBS.length).toBe(7);
    for (const c of CWICZENIA.cwiczenia) {
      const q = quote(`Ćwiczenie ${c.numer}`);
      const i = q.indexOf('Ćwiczenie pozwala na opanowanie przez kursanta:');
      expect(c.tytul, c.id).toBe(sub(q[0].slice(2)));
      expect(c.opis, c.id).toBe(sub(q.slice(1, i).join(' ')) || null);
      expect(c.pozwalaOpanowac, c.id).toEqual(q.slice(i + 1).filter((l) => l.startsWith('- ')).map((l) => sub(l.slice(2))));
    }
    expect(CWICZENIA.kryteria).toEqual(quote('Kryteria oceny').filter((l) => /^\d\. /.test(l)).map((l) => sub(l.slice(3))));
    expect(CWICZENIA.cwiczenia[8].opis).toBeNull();
    expect(JSON.stringify(CWICZENIA)).not.toMatch(/headingu|wg\. mapy/);
  });

  it('instrukcje, nazwy na liście, warianty i przebiegi – z komunikaty.md', () => {
    for (const c of CWICZENIA.cwiczenia) {
      expect(c.instrukcja, c.id).toEqual(section(kom, `Instrukcja – ćwiczenie ${c.numer}`).split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2)));
      expect(c.instrukcja.length).toBeLessThanOrEqual(5);
      for (const t of [...c.warianty.map((w) => w.etykieta), ...c.przebiegi]) expect(kom, t).toContain(`„${t}”`);
    }
    const opts = exerciseOptions();
    expect(opts).toHaveLength(11);
    for (const o of opts) expect(kom, o.text).toContain(`„${o.text}”`);
    expect(opts.filter((o) => o.disabled).map((o) => o.text)).toEqual(['10. ATTI – wymaga P8']);
  });

  it('teksty stałe panelu (index.html) są w katalogu komunikatów', () => {
    const html = read('index.html');
    for (const t of ['Ustawienia', 'Ćwiczenie', 'Panel ćwiczenia', 'Wariant', 'Instrukcja', 'Schemat trasy (widok z góry)', 'Uwagi/spostrzeżenia instruktora', 'Opis', 'Ćwiczenie pozwala na opanowanie przez kursanta:', 'Kryteria oceny', 'Wskazówki', 'Pokaż przelot wzorcowy']) {
      expect(html, t).toContain(t);
      expect(kom, t).toContain(`„${t}”`);
    }
    expect(html).toMatch(/id="exercise-overlay" checked/); // etap 6 – czynny, domyślnie włączony
    expect(html).toMatch(/id="btn-demo"[^>]*disabled/);
    // Reset poza obiema zakładkami
    expect(html.indexOf('id="btn-reset"')).toBeGreaterThan(html.indexOf('id="btn-demo"'));
  });

  it('wysokości, progi, kolejność pachołków i „wymaga”', () => {
    const [c1, , c3, c4] = CWICZENIA.cwiczenia;
    expect(c1.wysokosc).toEqual({ stalaM: 2 });
    expect(c3.wysokosc).toEqual({ naPacholkachM: { K1: 2, K2: 4, K3: 2, K4: 4 } });
    expect(c4.warianty.map((w) => w.wysokosc)).toEqual([c1.wysokosc, c3.wysokosc]);
    expect(c1.progi).toMatchObject({ wysokoscM: 1, torM: 1, kursDeg: 10, status: 'ilustracyjne' });
    expect(c1.kolejnoscPacholkow).toEqual(['K1', 'K4', 'K3', 'K2', 'K1']);
    expect(CWICZENIA.cwiczenia.filter((c) => c.wymaga).map((c) => [c.id, c.wymaga])).toEqual([['cw10', 'P8']]);
  });
});

describe('wybór ćwiczenia i wariantu', () => {
  const r = (exerciseId, warianty, areaId = 'szkoleniowy') => resolveExercise({ areaId, exerciseId, warianty });
  it('domyślne warianty, zapamiętane, null w pozostałych; poza obszarem i dla cw10 – lot swobodny', () => {
    expect(r('cw4')).toEqual({ exerciseId: 'cw4', wariant: 'stala' });
    expect(r('cw4', { cw4: 'zmiana' }).wariant).toBe('zmiana');
    expect(r('cw5', { cw5: 'x' }).wariant).toBe('I');
    expect(r('cw5', { cw5: 'II' }).wariant).toBe('II');
    expect(r('cw1', { cw1: 'I' })).toEqual({ exerciseId: 'cw1', wariant: null });
    const free = { exerciseId: null, wariant: null };
    for (const x of [r('cw10'), r('cw99'), r(null), r('cw1', {}, 'test-1x1'), r('cw1', {}, 'przybyslawice')]) expect(x).toEqual(free);
  });
});

// ---------- sesja ----------
const options = (seed = 3) => sessionStartOptions({
  profileId: 'm4t', flightCategory: 'otwarta', seed, areaId: 'szkoleniowy', world: areaCollisionWorld('szkoleniowy'),
});
const make = () => {
  const session = new FlightSession({ profiles: PROFILES });
  return { session, ex: new ExerciseSession({ session, cwiczeniaSha256: SHA }) };
};
const cw = (n, wariant = null) => ({ exerciseId: `cw${n}`, wariant });
const fly = (session, n = 200) => { for (let i = 0; i < n; i++) session.stepTick({ throttle: 1 }); };
/** Niski lot na północ w pachołek K5 – rozbicie (jak flyNorth w teście etapu 1). */
function crash(session) {
  fly(session, 6);
  for (let i = 0; i < 3000 && session.running; i++) session.stepTick({ pitch: 1 });
}
// od etapu 4: wersja miar (od poprawki etapu 4 – 2) z miarami i oceną instruktora (test/szkolenie-etap4.test.js); tu – uwagi
const ocena = (uwagiInstruktora) => expect.objectContaining({ wersja: 3, cwiczeniaSha256: SHA, uwagiInstruktora });

describe('ocena i uwagi instruktora', () => {
  it('nagłówek: exerciseId i wariant; ocena przy resecie; pole wyczyszczone po locie', () => {
    const { session, ex } = make();
    ex.start(options(), {}, cw(4, 'zmiana'));
    expect(session.loop.log.meta.exercise).toMatchObject({ exerciseId: 'cw4', wariant: 'zmiana', ocena: null });
    ex.setNotes('uwaga A');
    fly(session);
    ex.start(options(), { przyczyna: 'reset' }, cw(4, 'zmiana'));
    expect(session.logs[0].meta.exercise.ocena).toEqual(ocena('uwaga A'));
    expect(ex.notes).toBe('');
  });

  it('zmiana ćwiczenia: stary dziennik ma stare dane; uwagi nowej sesji go nie zmieniają', () => {
    const { session, ex } = make();
    ex.start(options(), {}, cw(1));
    fly(session);
    ex.setNotes('o jedynce');
    ex.start(options(), { przyczyna: 'zmiana-ustawien' }, cw(2));
    ex.setNotes('o dwójce');
    expect(session.logs[0].meta.exercise).toMatchObject({ exerciseId: 'cw1', ocena: ocena('o jedynce') });
    expect(session.logs[0].end.przyczyna).toBe('zmiana-ustawien');
    expect(session.loop.log.meta.exercise.exerciseId).toBe('cw2');
  });

  it('bez startu – brak dziennika, tekst zostaje', () => {
    const { session, ex } = make();
    ex.start(options(), {}, cw(1));
    ex.setNotes('przed lotem');
    ex.start(options(), {}, cw(2));
    expect(session.logs).toHaveLength(0);
    expect(ex.notes).toBe('przed lotem');
  });

  it('rozbicie: ocena od razu, dopiski po rozbiciu aż do nowej sesji', () => {
    const { session, ex } = make();
    ex.start(options(), {}, cw(1));
    ex.setNotes('przed');
    crash(session);
    expect(session.running).toBe(false);
    const log = session.logs[0];
    expect(log.end.przyczyna).toBe('rozbicie');
    expect(log.meta.exercise.ocena).toEqual(ocena('przed'));
    ex.setNotes('przed i po');
    expect(JSON.parse(session.logJson(0)).meta.exercise.ocena).toEqual(ocena('przed i po'));
    ex.start(options(), {}, cw(1));
    expect(ex.notes).toBe('');
    ex.setNotes('nowa');
    expect(log.meta.exercise.ocena).toEqual(ocena('przed i po'));
  });

  it('zamknięcie karty (finish jak w pagehide) – ocena z uwagami', () => {
    const { session, ex } = make();
    ex.start(options(), {}, cw(7));
    fly(session);
    ex.setNotes('karta');
    const log = session.finish({ przyczyna: 'zamkniecie-karty' });
    expect(log.meta.exercise.ocena).toEqual(ocena('karta'));
  });

  it('lot swobodny – ocena null, także po rozbiciu i dopisku', () => {
    const { session, ex } = make();
    ex.start(options(), {});
    crash(session);
    ex.setNotes('x');
    expect(session.logs[0].meta.exercise).toMatchObject({ exerciseId: null, wariant: null, ocena: null });
  });

  it('ocena nie zmienia skrótów; zapis → import → odtworzenie z wybranym ćwiczeniem', () => {
    const a = make(), b = make();
    a.ex.start(options(), {}, cw(5, 'II'));
    a.ex.setNotes('cokolwiek');
    b.ex.start(options(), {});
    fly(a.session, 600);
    fly(b.session, 600);
    const la = a.session.finish(), lb = b.session.finish();
    expect(la.end).toEqual(lb.end);
    expect(la.samples).toEqual(lb.samples);
    expect(la.events).toEqual(lb.events);
    const log = importLog(exportLog(la));
    const { loop, mismatches } = replay(log, { profiles: PROFILES, world: areaCollisionWorld('szkoleniowy') });
    expect(mismatches).toEqual([]);
    expect(loop.log.end).toEqual(log.end);
    expect(loop.log.samples).toEqual(log.samples);
    expect(loop.log.meta.exercise).toMatchObject({ exerciseId: 'cw5', wariant: 'II' });
  });
});

describe('klawisze i schemat', () => {
  it('pole tekstowe: skróty symulatora ignorowane i nieblokowane; fokus oddawany przez Esc i kliknięcie w scenę', () => {
    let calls = 0;
    const e = { code: 'KeyC', preventDefault: () => calls++, stopPropagation: () => calls++ };
    expect(handleSimKey(e, { KeyC: () => calls++ }, true)).toBe(false);
    expect(calls).toBe(0);
    const app = read('src/sim/app.js');
    expect(app).toMatch(/el\.tagName === 'TEXTAREA'/);
    expect(app).toMatch(/e\.code === 'Escape'\) e\.target\.blur\(\)/);
    expect(app).toMatch(/\$\('view'\)\.addEventListener\('pointerdown'/);
  });

  it('schemat ćw. 9: trasa po położeniach pachołków, H poniżej (południe)', () => {
    const s = routeSchema(OBJECT_FILES.szkoleniowy.data, CWICZENIA.cwiczenia[8].kolejnoscPacholkow);
    expect(s.route.map((p) => p.id)).toEqual(['K1', 'K5', 'K2', 'K3', 'K6', 'K4']);
    expect(s.route[0]).toEqual({ id: 'K1', x: -10, z: -5 });
    const svg = routeSvg(s, 't');
    expect(svg).toContain('points="-10,-5 0,-10 -10,-25 10,-25 0,-20 10,-5"');
    for (const id of ['H', 'K1', 'K6']) expect(svg).toContain(`>${id}</text>`);
  });
});
