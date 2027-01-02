// „Sprawdź stanowisko” (decyzje z 02.01.2027): logika bez DOM, teksty, zgodność ustawień obrazu z app.js.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Calibration, DEFAULT_CALIBRATION, STORAGE_KEY } from '../src/input/calibration.js';
import { MSG_NO_PORT, MSG_NO_STICKS } from '../src/input/rcn1-webserial.js';
import { releasePort } from '../src/input/source.js';
import { CzescB, KROKI, przelicz, stanPolaczenia } from '../src/stanowisko/kontroler.js';
import { PomiarPlynnosci, ocenPlynnosc, percentyl95, polozenieNaTorze } from '../src/stanowisko/plynnosc.js';
import { ocenSrodowisko, rozpoznajSrodowisko } from '../src/stanowisko/srodowisko.js';
import { CzescA, Stanowisko } from '../src/stanowisko/stanowisko.js';
import * as teksty from '../src/stanowisko/teksty.js';

const read = (p) => readFileSync(p, 'utf8');

// ---------- system i przeglądarka ----------
const marki = (...m) => m.map(([brand, version]) => ({ brand, version }));
const CHROME = marki(['Chromium', '150'], ['Google Chrome', '150'], ['Not;A=Brand', '8']);
const UA = {
  chromeWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36',
  edgeWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 Edg/149.0.0.0',
  operaWin: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 OPR/130.0.0.0',
  safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15',
  firefox: 'Mozilla/5.0 (X11; Linux x86_64; rv:150.0) Gecko/20100101 Firefox/150.0',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/150.0.0.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36',
};
const OK = { serial: true, bezpieczny: true };

describe('system i przeglądarka', () => {
  it('userAgentData: Chrome, Edge, inne na tym samym silniku', () => {
    const r = (brands, platform = 'Windows', o = {}) => rozpoznajSrodowisko({ userAgentData: { brands, platform, mobile: false }, ...OK, ...o });
    expect(r(CHROME)).toEqual({ system: 'windows', przegladarka: 'Chrome', wersja: 150, mobilne: false, webSerial: true, bezpieczny: true });
    expect(r(marki(['Chromium', '150'], ['Microsoft Edge', '149']), 'macOS')).toMatchObject({ system: 'macos', przegladarka: 'Edge', wersja: 149 });
    for (const b of [marki(['Chromium', '150'], ['Opera', '130']), marki(['Brave', '150'], ['Chromium', '150']), marki(['Chromium', '150'])]) {
      expect(ocenSrodowisko(r(b))).toEqual({ stan: 'niesprawdzona', przyczyna: 'przegladarka-niesprawdzona' });
    }
    expect(ocenSrodowisko(r(CHROME))).toEqual({ stan: 'dobrze', przyczyna: null });
    expect(ocenSrodowisko(r(CHROME, 'Android')).przyczyna).toBe('telefon-tablet');
    expect(r(CHROME, 'Chrome OS').system).toBe('chromeos');
    // ekran dotykowy w laptopie z Windows to nie tablet
    expect(r(CHROME, 'Windows', { maxTouchPoints: 10 }).mobilne).toBe(false);
  });
  it('odczyt zastępczy z user agent', () => {
    const r = (userAgent, o = {}) => { const s = rozpoznajSrodowisko({ userAgent, ...OK, ...o }); return [s.system, s.przegladarka, s.wersja, s.mobilne]; };
    expect(r(UA.chromeWin)).toEqual(['windows', 'Chrome', 150, false]);
    expect(r(UA.edgeWin)).toEqual(['windows', 'Edge', 149, false]);
    expect(r(UA.operaWin)).toEqual(['windows', 'inna', null, false]);
    expect(r(UA.safari, { platform: 'MacIntel' })).toEqual(['macos', 'Safari', 26, false]);
    expect(r(UA.safari, { platform: 'MacIntel', maxTouchPoints: 5 })).toEqual(['ios', 'Safari', 26, true]); // iPad jako Mac
    expect(r(UA.firefox)).toEqual(['linux', 'Firefox', 150, false]);
    expect(r(UA.iphone)).toEqual(['ios', 'Chrome', 150, true]);
    expect(r(UA.android)).toEqual(['android', 'Chrome', 150, true]);
    expect(r('')).toEqual(['inny', 'inna', null, false]);
  });
  it('kolejność przyczyn: telefon, brak HTTPS, brak Web Serial, niesprawdzona', () => {
    const o = (x) => ocenSrodowisko({ przegladarka: 'Chrome', mobilne: false, webSerial: true, bezpieczny: true, ...x }).przyczyna;
    expect(o({ mobilne: true, bezpieczny: false, webSerial: false })).toBe('telefon-tablet');
    expect(o({ bezpieczny: false, webSerial: false })).toBe('brak-https');
    expect(o({ webSerial: false, przegladarka: 'Firefox' })).toBe('brak-web-serial');
    expect(o({ przegladarka: 'Firefox' })).toBe('przegladarka-niesprawdzona');
  });
});

// ---------- płynność ----------
describe('płynność', () => {
  it('progi na granicach', () => {
    expect([50, 49.9, 30, 29.9].map(ocenPlynnosc)).toEqual(['dobrze', 'wystarczajaco', 'wystarczajaco', 'do-poprawy']);
  });
  it('percentyl 95 – najbliższa ranga', () => {
    expect(percentyl95(Array.from({ length: 100 }, (_, i) => 100 - i))).toBe(95);
    expect(percentyl95([7])).toBe(7);
  });
  it('pierwsze 2 s pominięte, koniec po 10 s, średnia z czasu klatek', () => {
    const p = new PomiarPlynnosci();
    let t = 5000;
    let koniec = p.klatka(t);
    while (!koniec) koniec = p.klatka((t += t < 7000 ? 200 : 20)); // start bardzo wolny, potem 50 kl./s
    expect(t - 5000).toBe(10_000);
    expect(p.wynik()).toEqual({ stan: 'dobrze', klS: 50, p95Ms: 20 });
  });
  it('rzadkie długie klatki widać w percentylu', () => {
    const p = new PomiarPlynnosci();
    let t = 0;
    for (let i = 0; !p.klatka(t); i++) t += i % 10 === 0 ? 100 : 10;
    expect(p.wynik().p95Ms).toBe(100);
  });
  it('zawieszony pomiar (jedna klatka) kończy się z wynikiem', () => {
    const p = new PomiarPlynnosci();
    expect([p.klatka(0), p.klatka(11_000), p.klatka(12_000)]).toEqual([false, false, true]);
    expect(p.wynik()).toEqual({ stan: 'do-poprawy', klS: 1, p95Ms: 1000 });
  });
  it('tor kamery stały i zwrócony do środka placu', () => {
    const p = polozenieNaTorze(0);
    expect([p.pos.x, p.pos.z, p.heading]).toEqual([0, 1, expect.closeTo(0, 9)]); // na południe od placu, kurs na północ
    expect(polozenieNaTorze(5000).heading).toBeCloseTo(-90, 9); // na wschód od placu, kurs na zachód
    expect(polozenieNaTorze(1234)).toEqual(polozenieNaTorze(1234));
  });
  it('renderer i drugi widok z tymi samymi ustawieniami co app.js', () => {
    const [app, scena] = [read('src/sim/app.js'), read('src/stanowisko/scena.js')];
    for (const w of [
      'renderer = new THREE.WebGLRenderer({ canvas, antialias: true });', 'renderer.setPixelRatio(Math.min(devicePixelRatio, 2));',
      'renderer.outputColorSpace = THREE.SRGBColorSpace;', 'renderer.render(world.scene, rig.active);', 'renderer.render(world.scene, rig.insetCamera());',
      'renderer.shadowMap.autoUpdate = false;', 'world.setConeLabels(false);', 'renderer.setScissorTest(true);',
    ]) for (const [nazwa, kod] of [['app', app], ['scena', scena]]) expect(kod, `${nazwa}: ${w}`).toContain(w);
    // nowe ustawienie renderera w symulatorze = decyzja, czy pomiar też ma je mieć
    const ustawienia = (kod) => [...new Set([...kod.matchAll(/renderer\.((?:set\w+|outputColorSpace|toneMapping\w*|shadowMap\.\w+))/g)].map((m) => m[1]))].sort();
    expect(ustawienia(scena)).toEqual(ustawienia(app));
    expect(read('src/sim/sim.css')).toMatch(/\.okno \{ bottom: calc\(var\(--u\) \* 2\.6 [^}]*width: calc\(var\(--u\) \* 19\); height: calc\(var\(--u\) \* 12\.4\)/);
  });
});

// ---------- część A ----------
const srodowisko = (system = 'macos', o = {}) => ({ system, przegladarka: 'Chrome', wersja: 150, mobilne: false, webSerial: true, bezpieczny: true, ...o });
function dobraA(system) {
  const a = new CzescA(srodowisko(system));
  Object.assign(a, { szerokoscPx: 1100, dzwiek: 'slysze', plynnosc: { stan: 'dobrze', klS: 60, p95Ms: 17 } });
  return a;
}

describe('część A', () => {
  it('nie sprawdzono → gotowe', () => {
    const a = new CzescA(srodowisko());
    expect(a.ocena).toEqual({ stan: 'nie-sprawdzono', przyczyny: [], brakuje: ['okno', 'dzwiek', 'plynnosc'] });
    expect(dobraA('macos').ocena).toEqual({ stan: 'gotowe', przyczyny: [], brakuje: [] });
  });
  it('okno: 1100 dobrze, 1099 do poprawy, po powiększeniu znowu dobrze', () => {
    const a = dobraA('macos');
    a.szerokoscPx = 1099;
    expect(a.ocena).toMatchObject({ stan: 'do-poprawy', przyczyny: ['waskie-okno'] });
    a.szerokoscPx = 1100;
    expect(a.ocena.stan).toBe('gotowe');
  });
  it('dźwięk i płynność: przyczyny; „wystarczająco” jest dopuszczone', () => {
    const a = dobraA('macos');
    a.plynnosc = { stan: 'wystarczajaco', klS: 30, p95Ms: 40 };
    expect(a.ocena.stan).toBe('gotowe');
    a.plynnosc = { stan: 'do-poprawy', klS: 29.9, p95Ms: 50 };
    a.dzwiek = 'nie-slysze';
    expect(a.ocena).toMatchObject({ stan: 'do-poprawy', przyczyny: ['brak-dzwieku', 'malo-klatek'] });
    Object.assign(a, { dzwiek: 'niedostepny', plynnosc: { blad: 'brak-webgl' } });
    expect(a.ocena.przyczyny).toEqual(['dzwiek-niedostepny', 'brak-webgl']);
  });
  it('niesprawdzona przeglądarka nigdy nie daje „gotowe”', () => {
    const a = dobraA('macos');
    a.srodowisko = srodowisko('macos', { przegladarka: 'inna' });
    expect(a.ocena).toEqual({ stan: 'nie-sprawdzono', przyczyny: [], brakuje: ['przegladarka'] });
  });
  it('sterownik tylko w Windows; „Jeszcze nie” → do poprawy', () => {
    expect(dobraA('macos').pozycje.sterownik).toBeUndefined();
    const a = dobraA('windows');
    expect(a.ocena.brakuje).toEqual(['sterownik']);
    a.sterownik = 'jeszcze-nie';
    expect(a.ocena.przyczyny).toEqual(['brak-sterownika']);
    a.sterownik = 'zainstalowany';
    expect(a.ocena.stan).toBe('gotowe');
  });
});

// ---------- część B ----------
const SRODEK = { RX: 1024, RY: 1024, LX: 1024, LY: 1024, CAM: 1024 };
/** Wartość surowa dla −1…1 (kółko ma inny koniec zakresu). */
const surowa = (os, v) => {
  const c = DEFAULT_CALIBRATION[os];
  return c.center + v * (v >= 0 ? c.max - c.center : c.center - c.min);
};
const ramka = (osie = {}) => ({ ...SRODEK, ...Object.fromEntries(Object.entries(osie).map(([os, v]) => [os, surowa(os, v)])) });

class Tester {
  constructor(b = new CzescB()) {
    this.b = b;
    this.t = 1000;
    b.ustawPolaczenie('ok');
  }
  /** n ramek co 50 ms. */
  daj(osie = {}, n = 1) {
    for (let i = 0; i < n; i++) this.b.probka(ramka(osie), (this.t += 50));
    return this;
  }
  srodek() { return this.daj({}, 21); }
  /** Cały krok: wychylenie i powrót. */
  krok(osie) { return this.daj(osie).daj(); }
  wszystkieKierunki() {
    for (const k of KROKI.slice(1, -1)) this.krok({ [k.os]: k.znak });
    return this;
  }
  kolko() { return this.daj({ CAM: 1 }).daj({ CAM: -1 }); }
  calosc() { return this.srodek().wszystkieKierunki().kolko(); }
}

describe('część B – kroki', () => {
  it('kroki i znaki: Mode 2, obecne mapowanie', () => {
    expect(KROKI.map((k) => [k.id, k.os, k.znak])).toEqual([
      ['srodek', undefined, undefined], ['lewy-gora', 'LY', 1], ['lewy-dol', 'LY', -1], ['lewy-lewo', 'LX', -1], ['lewy-prawo', 'LX', 1],
      ['prawy-gora', 'RY', 1], ['prawy-dol', 'RY', -1], ['prawy-lewo', 'RX', -1], ['prawy-prawo', 'RX', 1], ['kolko', undefined, undefined],
    ]);
  });
  it('całość: „gotowe” dopiero po odpowiedzi, a odpowiedź nie zmienia stanu', () => {
    for (const o of ['od-razu', 'lekkie', 'wyrazne']) {
      const { b } = new Tester().calosc();
      expect([b.koniec, b.ocena.stan]).toEqual([true, 'nie-sprawdzono']);
      b.odpowiedz('inna');
      expect(b.ocena.stan).toBe('nie-sprawdzono');
      b.odpowiedz(o);
      expect(b.ocena).toEqual({ stan: 'gotowe', przyczyny: [] });
      expect(b.wynik().opoznienie).toBe(o);
    }
  });
  it('wartości z testu na sprzęcie 02.01.2027 (364–1684, kółko do 1676) – zaliczone', () => {
    const { b } = new Tester().calosc();
    expect(Object.values(b.kroki).every((k) => k.stan === 'dobrze')).toBe(true);
    expect(przelicz({ ...SRODEK, CAM: 1676 }).CAM).toBe(1);
  });
  it('środek: liczy się okno czasu, nie jedna ramka', () => {
    const x = new Tester().daj({}, 20);
    expect(x.b.krok.id).toBe('srodek'); // 0,95 s
    expect(x.daj().b.krok.id).toBe('lewy-gora');
    const rzadko = new Tester();
    for (const t of [0, 400, 800, 1200]) rzadko.b.probka(SRODEK, t); // za mało ramek
    expect(rzadko.b.krok.id).toBe('srodek');
  });
  it('środek: 3% dobrze, więcej – nie, choć strefa martwa kółka (3%) i drążków nic by nie pokazała; nazwane osie', () => {
    expect(new Tester().daj({ LY: 0.029, CAM: -0.03 }, 21).b.krok.id).toBe('lewy-gora');
    const x = new Tester().daj({ RX: -0.031 }, 21);
    expect([x.b.krok.id, x.b.wykryto]).toEqual(['srodek', ['RX']]);
    // jedna ramka poza środkiem przesuwa zaliczenie, ale go nie odbiera
    expect(x.srodek().daj({}, 2).b.krok.id).toBe('lewy-gora');
  });
  it('zakres: 95% zaliczone, mniej – nie', () => {
    const x = new Tester().srodek().daj({ LY: 0.949 });
    expect(x.b.krok.id).toBe('lewy-gora');
    expect(x.daj({ LY: 0.951 }).b.krok.id).toBe('lewy-dol');
  });
  it('zły kierunek i zła oś: komunikat z tym, co wykryto; potem właściwe wychylenie zalicza krok', () => {
    const x = new Tester().srodek().daj({ LY: -1 });
    expect([x.b.krok.id, x.b.wykryto]).toEqual(['lewy-gora', ['lewy-dol']]);
    expect(x.daj({ RY: 1 }).b.wykryto).toEqual(['prawy-gora']);
    expect(x.daj({ CAM: 1 }).b.wykryto).toEqual(['kolko']);
    expect(x.daj({ LX: 0.9 }).b.wykryto).toEqual(['kolko']); // niepełne wychylenie innej osi – bez uwagi
    x.daj({ LY: 1 });
    expect(x.b.kroki['lewy-gora']).toEqual({ stan: 'dobrze', wykryto: [] });
    expect(x.b.wykryto).toEqual([]);
  });
  it('następny krok dopiero po powrocie do środka', () => {
    const x = new Tester().srodek().daj({ LY: 1 });
    expect(x.b.powrot).toBe(true);
    x.daj({ LY: -1 });
    expect([x.b.krok.id, x.b.powrot, x.b.wykryto]).toEqual(['lewy-dol', true, []]);
    expect(x.daj({ LY: 0.1 }).b.powrot).toBe(false);
    expect(x.daj({ LY: -1 }).b.krok.id).toBe('lewy-lewo');
  });
  it('kółko: oba końce w dowolnej kolejności', () => {
    for (const konce of [[1, -1], [-1, 1]]) {
      const x = new Tester().srodek().wszystkieKierunki();
      expect(x.daj({ CAM: konce[0] }, 3).b.koniec).toBe(false);
      expect(x.daj({ CAM: konce[1] }).b.koniec).toBe(true);
    }
  });
  it('„Nie działa”: krok niezaliczony, test idzie dalej, stan „do poprawy” z przyczyną i z tym, co wykryto', () => {
    const x = new Tester().srodek().daj({ RY: 1 }).daj();
    x.b.nieDziala();
    expect([x.b.krok.id, x.b.ocena]).toEqual(['lewy-dol', { stan: 'do-poprawy', przyczyny: ['krok-lewy-gora'] }]);
    expect(x.b.wynik().kroki['lewy-gora']).toEqual({ stan: 'nie-dziala', wykryto: ['prawy-gora'] });
    for (const k of KROKI.slice(2, -1)) x.daj().krok({ [k.os]: k.znak });
    x.kolko().b.odpowiedz('od-razu');
    expect([x.b.koniec, x.b.ocena.stan]).toEqual([true, 'do-poprawy']);
  });
  it('drążek nie wraca: „Nie działa” oznacza środek jako niezaliczony i nie zacina testu', () => {
    const x = new Tester().srodek().daj({ LY: 1 }).daj({ LY: 0.3 }, 50);
    expect(x.b.powrot).toBe(true);
    x.b.nieDziala();
    expect([x.b.krok.id, x.b.powrot, x.b.kroki.srodek]).toEqual(['lewy-dol', false, { stan: 'nie-dziala', wykryto: ['LY'] }]);
    for (const k of KROKI.slice(2, -1)) x.daj({ LY: 0.3, [k.os]: k.znak });
    expect(x.daj({ LY: 0.3, CAM: 1 }).daj({ LY: 0.3, CAM: -1 }).b.koniec).toBe(true);
  });
});

describe('część B – niezaliczony środek', () => {
  it('drążek stale wychylony: kierunki bez czekania na powrót', () => {
    const x = new Tester().daj({ RX: 0.5 }, 25);
    x.b.nieDziala();
    expect([x.b.bezPowrotu, x.b.kroki.srodek]).toEqual([true, { stan: 'nie-dziala', wykryto: ['RX'] }]);
    expect(x.daj({ RX: 0.5, LY: 1 }).daj({ RX: 0.5, LY: -1 }).b.krok.id).toBe('lewy-lewo');
  });
  it('małe odchylenie (5%): powrót nadal wymagany i osiągalny', () => {
    const x = new Tester().daj({ RX: 0.05 }, 25);
    x.b.nieDziala();
    expect([x.b.bezPowrotu, x.daj({ RX: 0.05, LY: 1 }).b.powrot, x.daj({ RX: 0.05 }).b.powrot]).toEqual([false, true, false]);
  });
});

describe('część B – połączenie', () => {
  it('stan z pól RCN1WebSerial', () => {
    const s = (state, o = {}) => stanPolaczenia({ state, noData: false, raw: null, error: null, ...o });
    expect([s('idle'), s('connecting'), s('connected'), s('connected', { raw: SRODEK }), s('connected', { noData: true }), s('error', { error: 'x' })])
      .toEqual(['brak', 'laczenie', 'laczenie', 'ok', 'brak-danych', 'zajety']);
    expect([s('disconnected', { error: MSG_NO_STICKS }), s('disconnected', { error: MSG_NO_PORT }), s('disconnected')]).toEqual(['brak-danych', 'odlaczony', 'odlaczony']);
  });
  it('odłączenie w trakcie: test stoi, po połączeniu „Dokończ” albo „Zacznij od nowa”', () => {
    const x = new Tester().srodek().krok({ LY: 1 });
    x.b.ustawPolaczenie('odlaczony');
    expect([x.b.trwa, x.b.polozenie, x.b.ocena]).toEqual([false, null, { stan: 'do-poprawy', przyczyny: ['polaczenie-odlaczony'] }]);
    x.daj({ LY: -1 });
    x.b.nieDziala();
    x.b.dokoncz(); // bez połączenia – bez skutku
    expect([x.b.krok.id, x.b.wstrzymany]).toEqual(['lewy-dol', true]);
    x.b.ustawPolaczenie('laczenie');
    x.b.ustawPolaczenie('ok');
    x.daj({ LY: -1 });
    expect([x.b.krok.id, x.b.ocena.stan]).toEqual(['lewy-dol', 'nie-sprawdzono']);
    x.b.dokoncz();
    expect(x.daj({ LY: -1 }).b.krok.id).toBe('lewy-dol'); // najpierw środek
    expect(x.daj().daj({ LY: -1 }).b.krok.id).toBe('lewy-lewo');
    expect(x.b.kroki['lewy-gora'].stan).toBe('dobrze');
    x.b.zacznijOdNowa();
    expect([x.b.nr, x.b.kroki, x.b.trwa]).toEqual([0, {}, true]);
  });
  it('odłączenie w pierwszym kroku i po skończonym teście niczego nie wstrzymuje', () => {
    const x = new Tester().daj({}, 15);
    x.b.ustawPolaczenie('odlaczony');
    x.b.ustawPolaczenie('ok');
    expect(x.daj({}, 20).b.krok.id).toBe('srodek'); // okno liczone od nowa
    x.daj().wszystkieKierunki().kolko();
    x.b.odpowiedz('od-razu');
    x.b.ustawPolaczenie('odlaczony');
    expect(x.b.ocena.stan).toBe('gotowe');
  });
  it('zajęty port i zły port → „do poprawy”, po połączeniu przyczyna znika', () => {
    const b = new CzescB();
    for (const p of ['zajety', 'brak-danych']) {
      b.ustawPolaczenie(p);
      expect(b.ocena).toEqual({ stan: 'do-poprawy', przyczyny: [`polaczenie-${p}`] });
    }
    b.ustawPolaczenie('ok');
    expect(b.ocena.stan).toBe('nie-sprawdzono');
  });
  it('ramki przestają przychodzić mimo połączenia; powrót z karty w tle liczy czas od nowa', () => {
    const x = new Tester().srodek();
    x.b.tik(x.t + 1500);
    expect(x.b.polaczenie).toBe('ok');
    x.b.wznow(x.t + 60_000);
    x.b.tik(x.t + 61_000);
    expect(x.b.polaczenie).toBe('ok');
    x.b.tik(x.t + 61_501);
    expect([x.b.polaczenie, x.b.wstrzymany]).toEqual(['brak-danych', true]);
    const nowy = new CzescB();
    nowy.ustawPolaczenie('ok');
    nowy.tik(1e6); // pierwsza ramka jeszcze nie doszła
    expect(nowy.polaczenie).toBe('ok');
  });
  it('zwolnienie portu nie czeka w nieskończoność i nie zgłasza błędu', async () => {
    await releasePort({ disconnect: () => new Promise(() => {}) }, 5);
    await releasePort({ disconnect: async () => { throw new Error('x'); } }, 5);
  });
});

// ---------- całość i wynik ----------
describe('wynik', () => {
  const zaliczoneB = (s) => { new Tester(s.b).calosc(); s.b.odpowiedz('lekkie'); };
  it('„Inny kontroler” czyści część B; część A i potwierdzony sterownik zostają', () => {
    const s = new Stanowisko(srodowisko('windows'));
    Object.assign(s.a, { szerokoscPx: 1400, dzwiek: 'slysze', plynnosc: { stan: 'dobrze', klS: 60, p95Ms: 17 }, sterownik: 'jeszcze-nie' });
    expect(s.ocen().a.stan).toBe('do-poprawy');
    zaliczoneB(s);
    s.innyKontroler();
    expect(s.b.wynik()).toMatchObject({ stan: 'nie-sprawdzono', opoznienie: null });
    expect(s.ocen().a.stan).toBe('gotowe');
  });
  it('niezaliczona część B nie potwierdza sterownika', () => {
    const s = new Stanowisko(srodowisko('windows'));
    const x = new Tester(s.b);
    x.b.nieDziala();
    x.daj().wszystkieKierunki().kolko();
    s.b.odpowiedz('od-razu');
    expect([s.ocen().b.stan, s.a.sterownikPotwierdzony]).toEqual(['do-poprawy', false]);
  });
  it('jeden zwykły obiekt: wersja 1, tylko dozwolone dane', () => {
    const s = new Stanowisko(rozpoznajSrodowisko({ userAgent: UA.chromeWin, platform: 'Win32', ...OK }));
    Object.assign(s.a, { szerokoscPx: 1400, dzwiek: 'slysze', plynnosc: { stan: 'dobrze', klS: 59.9, p95Ms: 17.1 } });
    zaliczoneB(s);
    const w = s.wynik(1_800_000_000_000);
    expect(JSON.parse(JSON.stringify(w))).toEqual(w);
    expect(w).toEqual({
      wersja: 1, czasMs: 1_800_000_000_000, system: 'windows', przegladarka: { nazwa: 'Chrome', wersja: 150 },
      czescA: {
        stan: 'gotowe', przyczyny: [], pomiar: { klS: 59.9, p95Ms: 17.1 },
        pozycje: { przegladarka: 'dobrze', okno: 'dobrze', dzwiek: 'dobrze', plynnosc: 'dobrze', sterownik: 'dobrze' },
      },
      czescB: { stan: 'gotowe', przyczyny: [], opoznienie: 'lekkie', kroki: Object.fromEntries(KROKI.map((k) => [k.id, { stan: 'dobrze', wykryto: [] }])) },
    });
    expect(JSON.stringify(w)).not.toMatch(/Mozilla|AppleWebKit|Win32|usbmodem|COM\d|serial/i);
  });
});

// ---------- kalibracja, teksty ----------
describe('kalibracja w paczce kursowej', () => {
  it('zapis w localStorage nie ma wpływu; zwykły build nadal go czyta', () => {
    const zapis = { [STORAGE_KEY]: JSON.stringify({ LY: { min: 1, max: 2, invert: true } }) };
    globalThis.localStorage = { getItem: (k) => zapis[k] ?? null, setItem() { throw new Error('zapis'); }, removeItem() {} };
    try {
      expect(new Calibration({ storage: null }).axes).toEqual(DEFAULT_CALIBRATION);
      expect(new Calibration({}).axes.LY).toMatchObject({ min: 1, max: 2, invert: true });
    } finally {
      delete globalThis.localStorage;
    }
    expect(read('src/sim/app.js')).toContain('new Calibration(KURS ? { storage: null } : {})');
    expect(read('src/stanowisko/widok.js')).toContain('new Calibration({ storage: null })');
    expect(read('src/main.js')).toContain('new Calibration()');
  });
});

describe('teksty', () => {
  const katalog = read('docs/wiedza/komunikaty.md');
  it('wszystkie teksty skryptu i strony są w komunikaty.md', () => {
    for (const grupa of [teksty.STANY, teksty.POZYCJE, teksty.SYSTEMY, teksty.PRZYCZYNY, teksty.NAZWY_KROKOW, teksty.NAZWY_OSI, teksty.TEKSTY]) {
      for (const t of Object.values(grupa)) expect(katalog, t).toContain(t);
    }
    const html = read('stanowisko.html').replace(/<!--[^]*?-->|<head>[^]*?<\/head>/g, '');
    const widoczne = [...html.matchAll(/>([^<]+)</g)].map((m) => m[1].trim()).concat([...html.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]));
    for (const t of widoczne.filter((x) => /\p{L}{2}/u.test(x))) expect(katalog, t).toContain(t);
  });
  it('każda przyczyna i każdy krok mają tekst', () => {
    for (const { id } of KROKI) expect([teksty.NAZWY_KROKOW[id], teksty.PRZYCZYNY[`krok-${id}`]].every(Boolean), id).toBe(true);
    for (const p of ['brak', 'laczenie', 'ok', 'zajety', 'brak-danych', 'odlaczony']) expect(teksty.TEKSTY[p], p).toBeTruthy();
    for (const p of ['zajety', 'brak-danych', 'odlaczony']) expect(teksty.PRZYCZYNY[`polaczenie-${p}`], p).toBeTruthy();
  });
});
