// Serwer kursowy (server/): konta, logowanie, sesje, role, nagłówki, pliki. Dane tylko w katalogu tymczasowym.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { PassThrough } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { Baza, KURSANCI, WERSJA_SCHEMATU, ZNAKI_KODU, nowyKod, skrotSekretu } from '../server/baza.js';
import { konfiguracja, WARTOSCI } from '../server/konfiguracja.js';
import { wykonaj, zapytajUkrycie } from '../server/konta.js';
import { utworzSerwer, wczytajPaczke, zamknijSerwer } from '../server/serwer.js';
import { slownikWynikow } from '../src/sim/slownikWynikow.js';
import { CWICZENIA } from '../src/training/cwiczenia.js';

const ADRES = 'http://kurs.test';
const HASLO = 'bardzo długie hasło żółw';
const tymczasowy = mkdtempSync(join(tmpdir(), 'dron-sym-serwer-'));
const paczka = join(tymczasowy, 'paczka');
let pliki;

beforeAll(() => {
  const zapisz = (nazwa, tresc) => {
    mkdirSync(dirname(join(paczka, nazwa)), { recursive: true });
    writeFileSync(join(paczka, nazwa), tresc);
  };
  for (const s of ['index', 'stanowisko', 'logowanie', 'instruktor']) zapisz(`${s}.html`, `<!doctype html><title>${s}</title>`);
  zapisz('assets/sim.js', 'symulator');
  zapisz('strony/strony.css', 'css');
  zapisz('strony/logowanie.js', 'logowanie');
  zapisz('instruktor/strona.js', 'instruktor');
  zapisz('instruktor/slownik.json', JSON.stringify(slownikWynikow(CWICZENIA)));
  writeFileSync(join(tymczasowy, 'tajne.txt'), 'TAJNE');
  symlinkSync(join(tymczasowy, 'tajne.txt'), join(paczka, 'dowiazanie.txt'));
  pliki = wczytajPaczke(paczka);
});
afterAll(() => rmSync(tymczasowy, { recursive: true, force: true }));

let nr = 0;
let katalog;
let czas;
let baza;
let kody;
let serwer;
let dziennik;

async function uruchom(adresPubliczny = ADRES) {
  serwer = utworzSerwer({ baza, adresPubliczny, pliki, dziennik: (t) => dziennik.push(t) });
  await new Promise((r) => serwer.listen(0, '127.0.0.1', r));
}

beforeEach(async () => {
  katalog = join(tymczasowy, `dane-${++nr}`);
  czas = 1_800_000_000_000;
  dziennik = [];
  baza = new Baza(katalog, { teraz: () => czas, koszt: { N: 1024, r: 8, p: 1 } }) /* mały koszt – szybkie testy */;
  kody = Object.fromEntries((await baza.utworzKonta()).map((k) => [k.nazwa, k.kod]));
  await baza.ustawHaslo(HASLO);
  await uruchom();
});
afterEach(async () => {
  await zamknijSerwer(serwer);
  baza.zamknij();
});

/** Żądanie przez node:http – ścieżka bez normalizacji, dowolne nagłówki. */
function zadanie(metoda, path, { ciastko, origin = ADRES, tresc, naglowki = {} } = {}) {
  return new Promise((resolve, reject) => {
    const headers = { ...naglowki };
    if (ciastko) headers.Cookie = ciastko;
    if (metoda === 'POST' && origin) headers.Origin = origin;
    const req = request({ host: '127.0.0.1', port: serwer.address().port, method: metoda, path, headers, agent: false }, (res) => {
      let t = '';
      res.setEncoding('utf8').on('data', (c) => (t += c)).on('end', () => resolve({ status: res.statusCode, h: res.headers, t }));
    });
    req.on('error', reject);
    req.end(tresc);
  });
}
const get = (path, ciastko) => zadanie('GET', path, { ciastko });
const zaloguj = (konto, sekret, o = {}) => zadanie('POST', '/logowanie', { tresc: JSON.stringify({ konto, sekret }), ...o });
const ciastkoZ = (r) => r.h['set-cookie'][0].split(';')[0];
const sesja = async (konto, sekret) => ciastkoZ(await zaloguj(konto, sekret));
const k1 = () => kody['Kursant 1'];

describe('logowanie', () => {
  it('poprawny kod – sesja i cel; zapis małymi literami i z łącznikiem też działa', async () => {
    const r = await zaloguj('kursant-1', k1());
    expect(r.status).toBe(200);
    expect(JSON.parse(r.t)).toEqual({ cel: '/' });
    expect(r.h['set-cookie'][0]).toMatch(/^sesja=[\w-]{43}; HttpOnly; SameSite=Strict; Path=\/; Max-Age=43200$/);
    expect((await get('/', ciastkoZ(r))).t).toContain('index');
    expect(JSON.parse((await get('/konto', ciastkoZ(r))).t)).toEqual({ nazwa: 'Kursant 1', rola: 'kursant' });
    expect((await zaloguj('kursant-1', ` ${k1().slice(0, 4)}-${k1().slice(4)}`.toLowerCase())).status).toBe(200);
  });
  it('instruktor → /instruktor; lista z ważnymi sesjami', async () => {
    const r = await zaloguj('instruktor', HASLO);
    expect(JSON.parse(r.t)).toEqual({ cel: '/instruktor' });
    await sesja('kursant-2', kody['Kursant 2']);
    const d = JSON.parse((await get('/instruktor/dane', ciastkoZ(r))).t);
    expect(d.kursanci).toEqual(KURSANCI.map((k) => ({ id: k.id, nazwa: k.nazwa, sesja: k.id === 'kursant-2' })));
  });
  it('błędny kod, cudzy kod, nieznane konto – ta sama odpowiedź bez ciasteczka', async () => {
    const odp = [await zaloguj('kursant-1', 'ZLYKOD22'), await zaloguj('kursant-1', kody['Kursant 2']), await zaloguj('nieznane', k1()), await zaloguj('instruktor', k1())];
    for (const r of odp) expect([r.status, r.t, r.h['set-cookie']]).toEqual([401, odp[0].t, undefined]);
  });
  it('https – Secure i przedrostek __Host-', async () => {
    await zamknijSerwer(serwer);
    await uruchom('https://kurs.test');
    const r = await zaloguj('kursant-1', k1(), { origin: 'https://kurs.test' });
    expect(r.h['set-cookie'][0]).toMatch(/^__Host-sesja=.*; Path=\/; .*; Secure$/);
    expect((await get('/', ciastkoZ(r))).status).toBe(200);
  });
  it('zalogowany na stronie logowania → własna strona startowa', async () => {
    expect((await get('/logowanie', await sesja('kursant-1', k1()))).h.location).toBe('/');
    expect((await get('/logowanie', await sesja('instruktor', HASLO))).h.location).toBe('/instruktor');
  });
});

describe('ograniczenie prób', () => {
  it('po 5 błędach blokada 60 s (także dla dobrego kodu), potem liczenie od nowa; inne konto działa', async () => {
    for (let i = 0; i < 5; i++) expect((await zaloguj('kursant-1', 'ZLYKOD22')).status).toBe(401);
    expect((await zaloguj('kursant-1', k1())).status).toBe(401);
    expect((await zaloguj('kursant-2', kody['Kursant 2'])).status).toBe(200);
    czas += 59_999;
    expect((await zaloguj('kursant-1', k1())).status).toBe(401);
    czas += 1;
    expect((await zaloguj('kursant-1', 'ZLYKOD22')).status).toBe(401); // pierwsza próba po blokadzie, nie szósta
    expect((await zaloguj('kursant-1', k1())).status).toBe(200);
  });
  it('4 błędy i poprawny kod – licznik wyzerowany', async () => {
    for (let n = 0; n < 2; n++) {
      for (let i = 0; i < 4; i++) await zaloguj('kursant-1', 'ZLYKOD22');
      expect((await zaloguj('kursant-1', k1())).status).toBe(200);
    }
  });
  it('równoległe próby nie omijają limitu', async () => {
    await Promise.all(Array.from({ length: 12 }, () => zaloguj('kursant-1', 'ZLYKOD22')));
    expect(baza.db.prepare("SELECT proby FROM konta WHERE id = 'kursant-1'").get().proby).toBe(5);
    expect((await zaloguj('kursant-1', k1())).status).toBe(401);
  });
});

describe('sesje', () => {
  it('wygasa po 12 h', async () => {
    const c = await sesja('kursant-1', k1());
    czas += WARTOSCI.sesjaMs - 1;
    expect((await get('/', c)).status).toBe(200);
    czas += 1;
    expect((await get('/', c)).h.location).toBe('/logowanie');
    expect((await get('/assets/sim.js', c)).status).toBe(401);
  });
  it('nowe logowanie kursanta kończy poprzednią sesję; instruktor może mieć kilka', async () => {
    const a = await sesja('kursant-1', k1());
    const b = await sesja('kursant-1', k1());
    expect((await get('/konto', a)).status).toBe(401);
    expect((await get('/konto', b)).status).toBe(200);
    const i = await sesja('instruktor', HASLO);
    await sesja('instruktor', HASLO);
    expect((await get('/instruktor', i)).status).toBe(200);
  });
  it('zmiana kodu i hasła kończy sesje konta, stary kod nie działa; inne konta bez zmian', async () => {
    const a = await sesja('kursant-1', k1());
    const b = await sesja('kursant-2', kody['Kursant 2']);
    const i = await sesja('instruktor', HASLO);
    const [{ kod }] = await baza.nowyKodDla([KURSANCI[0]]);
    expect((await get('/konto', a)).status).toBe(401);
    expect((await get('/konto', b)).status).toBe(200);
    expect((await zaloguj('kursant-1', k1())).status).toBe(401);
    expect((await zaloguj('kursant-1', kod)).status).toBe(200);
    await baza.ustawHaslo('zupełnie inne hasło');
    expect((await get('/instruktor', i)).h.location).toBe('/logowanie');
  });
  it('kod zmieniony w trakcie logowania – stary nie tworzy sesji', async () => {
    const proba = baza.zaloguj('kursant-1', k1());
    baza.ustawSkroty([['kursant-1', baza.db.prepare("SELECT skrot FROM konta WHERE id = 'kursant-2'").get().skrot]]);
    expect(await proba).toBeNull();
    expect(baza.db.prepare('SELECT count(*) AS n FROM sesje').get().n).toBe(0);
  });
  it('wylogowanie kończy sesję i kasuje ciasteczko; bez sesji też 204', async () => {
    const c = await sesja('kursant-1', k1());
    const r = await zadanie('POST', '/wyloguj', { ciastko: c });
    expect(r.status).toBe(204);
    expect(r.h['set-cookie'][0]).toContain('sesja=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
    expect((await get('/konto', c)).status).toBe(401);
    expect((await zadanie('POST', '/wyloguj')).status).toBe(204);
  });
});

describe('dostęp', () => {
  it('bez sesji: tylko logowanie z plikami i /zdrowie', async () => {
    for (const p of ['/logowanie', '/strony/strony.css', '/strony/logowanie.js', '/zdrowie']) expect((await get(p)).status, p).toBe(200);
    expect((await get('/zdrowie')).t).toBe('{"dziala":true}');
    for (const p of ['/', '/stanowisko', '/instruktor']) expect((await get(p)).h.location, p).toBe('/logowanie');
    for (const p of ['/assets/sim.js', '/index.html', '/stanowisko.html', '/instruktor.html', '/instruktor/strona.js', '/instruktor/dane', '/instruktor/slownik.json', '/instruktor/wyniki', '/instruktor/loty', '/instruktor/lot', '/loty', '/konto', '/nieznane']) {
      expect((await get(p)).status, p).toBe(401);
      expect((await get(p, 'sesja=zmyslony')).status, p).toBe(401);
    }
  });
  it('/stanowisko dla obu ról, przy zamkniętych i otwartych zajęciach; te same nagłówki co inne strony', async () => {
    const i = await sesja('instruktor', HASLO);
    const k = await sesja('kursant-1', k1());
    expect(baza.zajecia().otwarte).toBe(false);
    for (const c of [k, i]) {
      const r = await get('/stanowisko', c);
      expect([r.status, r.t.includes('<title>stanowisko'), r.h['cache-control']]).toEqual([200, true, 'no-store']);
      expect(r.h['content-security-policy']).toBe((await get('/', c)).h['content-security-policy']);
      expect((await get('/stanowisko.html', c)).status).toBe(404);
    }
    baza.otworzZajecia(null);
    expect((await get('/stanowisko', k)).status).toBe(200);
    expect((await zadanie('POST', '/stanowisko', { ciastko: k, tresc: '{}' })).status).toBe(404); // etap 1a: bez zapisu
  });
  it('kursant na stronie i danych instruktora → 403', async () => {
    const c = await sesja('kursant-1', k1());
    for (const p of ['/instruktor', '/instruktor?a=1', '/instruktor/', '/instruktor/dane', '/instruktor/strona.js', '/instruktor/slownik.json', '/instruktor/wyniki', '/instruktor/loty?konto=kursant-1', '/instruktor/lot?id=x']) expect((await get(p, c)).status, p).toBe(403);
    expect((await get('/instruktor.html', c)).status).toBe(404);
  });
  it('próby wyjścia poza katalog i dowiązanie – brak treści', async () => {
    const c = await sesja('kursant-1', k1());
    for (const p of ['/../tajne.txt', '/assets/../../tajne.txt', '/%2e%2e/tajne.txt', '/..%2ftajne.txt', '/..\\tajne.txt', '//tajne.txt', '/dowiazanie.txt', '/assets', '/%00']) {
      const r = await get(p, c);
      expect(r.status, p).toBe(404);
      expect(r.t).not.toContain('TAJNE');
    }
  });
});

describe('żądania POST', () => {
  it('zły, pusty albo brakujący Origin → 403, bez liczenia próby', async () => {
    for (const origin of ['http://zly.test', 'null', null, `${ADRES}.zly.test`]) {
      expect((await zaloguj('kursant-1', k1(), { origin })).status).toBe(403);
      expect((await zadanie('POST', '/wyloguj', { origin })).status).toBe(403);
    }
    expect(baza.db.prepare("SELECT proby FROM konta WHERE id = 'kursant-1'").get().proby).toBe(0);
  });
  it('nagłówki X-Forwarded-* nie zmieniają sprawdzenia Origin', async () => {
    const r = await zaloguj('kursant-1', k1(), { origin: 'http://zly.test', naglowki: { 'X-Forwarded-Host': 'zly.test' } });
    expect(r.status).toBe(403);
  });
  it('za duża treść → 413, z długością i bez niej (chunked)', async () => {
    const tresc = 'x'.repeat(WARTOSCI.trescMaxB + 1);
    expect((await zaloguj('', '', { tresc })).status).toBe(413);
    expect((await zaloguj('', '', { tresc, naglowki: { 'Transfer-Encoding': 'chunked' } })).status).toBe(413);
  });
  it('treść niebędąca poprawnym żądaniem → 400; GET nie loguje; inna metoda → 405', async () => {
    for (const tresc of ['', '{', 'null', '{"konto":1,"sekret":"a"}', JSON.stringify({ konto: 'kursant-1', sekret: 'x'.repeat(201) })]) {
      expect((await zaloguj('', '', { tresc })).status).toBe(400);
    }
    expect((await get('/wyloguj', await sesja('kursant-1', k1()))).status).toBe(404);
    expect((await zadanie('DELETE', '/')).status).toBe(405);
  });
});

describe('nagłówki', () => {
  it('bezpieczeństwo na każdej odpowiedzi; HTML bez zapisu, pliki z typem i ETag', async () => {
    const c = await sesja('kursant-1', k1());
    for (const r of [await get('/logowanie'), await get('/', c), await get('/brak', c), await get('/brak'), await get('/zdrowie'), await get('/assets/sim.js', c)]) {
      expect(r.h['content-security-policy']).toContain("default-src 'none'; script-src 'self'");
      expect(r.h['content-security-policy']).toContain("frame-ancestors 'none'");
      expect(r.h['x-frame-options']).toBe('DENY');
      expect(r.h['x-content-type-options']).toBe('nosniff');
      expect(r.h['referrer-policy']).toBe('no-referrer');
      expect(r.h['permissions-policy']).toContain('serial=(self), gamepad=(self)');
    }
    expect((await get('/', c)).h).toMatchObject({ 'cache-control': 'no-store', 'content-type': 'text/html; charset=utf-8' });
    const js = await get('/assets/sim.js', c);
    expect(js.h).toMatchObject({ 'cache-control': 'private, no-cache', 'content-type': 'text/javascript; charset=utf-8' });
    const naglowki = { 'If-None-Match': js.h.etag };
    expect((await zadanie('GET', '/assets/sim.js', { ciastko: c, naglowki })).status).toBe(304);
    expect((await zadanie('GET', '/assets/sim.js', { naglowki })).status).toBe(401);
    const head = await zadanie('HEAD', '/assets/sim.js', { ciastko: c });
    expect([head.status, head.t, head.h['content-length']]).toEqual([200, '', '9']);
  });
});

describe('dane na dysku i dzienniki', () => {
  it('baza bez jawnych kodów, haseł i tokenów; prawa tylko dla właściciela; dziennik bez sekretów', async () => {
    const c = await sesja('kursant-1', k1());
    await sesja('instruktor', HASLO);
    await zaloguj('kursant-2', 'ZLYKOD22');
    const surowe = Buffer.concat(readdirSync(katalog).map((f) => readFileSync(join(katalog, f))));
    for (const t of [...Object.values(kody), HASLO, c.split('=')[1]]) expect(surowe.includes(t)).toBe(false);
    expect(surowe.includes('scrypt$')).toBe(true);
    expect(new Set(baza.db.prepare('SELECT skrot FROM konta').all().map((w) => w.skrot.split('$')[4])).size).toBe(6); // osobna sól
    for (const f of readdirSync(katalog)) expect(statSync(join(katalog, f)).mode & 0o077, f).toBe(0);
    expect(statSync(katalog).mode & 0o077).toBe(0);
    expect(dziennik).toEqual(['Logowanie: Kursant 1', 'Logowanie: Instruktor', 'Logowanie: odmowa']);
  });
  it('błąd wewnętrzny → 500 bez szczegółów', async () => {
    const c = await sesja('kursant-1', k1());
    const dawna = baza.sesja;
    baza.sesja = () => { throw new Error('SEKRET'); };
    const r = await get('/', c);
    baza.sesja = dawna;
    expect([r.status, r.t]).toEqual([500, 'Błąd serwera.']);
    expect(dziennik.join()).not.toContain('SEKRET');
  });
  it('zamknięcie kończy się mimo otwartego połączenia', async () => {
    const s = connect(serwer.address().port, '127.0.0.1');
    await new Promise((r) => s.once('connect', r));
    s.on('error', () => {});
    await zamknijSerwer(serwer);
    expect(serwer.listening).toBe(false);
    s.destroy();
    await uruchom(); // dla afterEach
  });
});

describe('koszt scrypt', () => {
  it('domyślnie pełny (WARTOSCI.scrypt), logowanie z nim działa', async () => {
    const skrot = await skrotSekretu('kursant', k1());
    expect(skrot).toMatch(/^scrypt\$32768\$8\$3\$/);
    const domyslna = new Baza(join(tymczasowy, 'domyslny'));
    expect(domyslna.koszt).toBe(WARTOSCI.scrypt);
    domyslna.zamknij();
    baza.ustawSkroty([['kursant-1', skrot]]);
    expect((await zaloguj('kursant-1', k1())).status).toBe(200);
    expect((await zaloguj('kursant-1', 'ZLYKOD22')).status).toBe(401);
  });
});

describe('narzędzie kont', () => {
  const uruchomKonta = async (argumenty, odpowiedzi) => {
    const linie = [];
    await wykonaj(argumenty, { baza, pisz: (t) => linie.push(t), zapytaj: async () => odpowiedzi });
    return linie.join('\n');
  };
  it('kod: 8 znaków z dozwolonego zestawu, bez 0/O i 1/I/L', () => {
    expect(ZNAKI_KODU).not.toMatch(/[0O1IL]/);
    for (let i = 0; i < 200; i++) expect(nowyKod()).toMatch(new RegExp(`^[${ZNAKI_KODU}]{8}$`));
  });
  it('utworz tylko raz; nowe-kody i nowy-kod pokazują działające kody', async () => {
    await expect(uruchomKonta(['utworz'])).rejects.toThrow('Konta już istnieją');
    const wszystkie = await uruchomKonta(['nowe-kody']);
    expect(wszystkie.match(/Kursant \d: [0-9A-Z]{4}-[0-9A-Z]{4}/g)).toHaveLength(5);
    const jeden = await uruchomKonta(['nowy-kod', '3']);
    expect(jeden.match(/Kursant \d/g)).toEqual(['Kursant 3']);
    expect((await zaloguj('kursant-3', jeden.match(/: (\S+-\S+)$/)[1])).status).toBe(200);
    for (const zle of [['nowy-kod'], ['nowy-kod', '6'], ['nieznane'], ['utworz', 'x'], []]) await expect(uruchomKonta(zle)).rejects.toThrow();
  });
  it('hasło: dwa razy to samo, co najmniej 12 znaków', async () => {
    await expect(uruchomKonta(['haslo-instruktora'], ['a'.repeat(12), 'b'.repeat(12)])).rejects.toThrow('różne');
    await expect(uruchomKonta(['haslo-instruktora'], ['a'.repeat(11), 'a'.repeat(11)])).rejects.toThrow('12 znaków');
    expect((await zaloguj('instruktor', HASLO)).status).toBe(200); // bez zmian
    await uruchomKonta(['haslo-instruktora'], ['a'.repeat(12), 'a'.repeat(12)]);
    expect((await zaloguj('instruktor', 'a'.repeat(12))).status).toBe(200);
  });
  it('wpisywane znaki nie są wyświetlane; bez terminala – odmowa', async () => {
    const wejscie = Object.assign(new PassThrough(), { isTTY: true, setRawMode() {} });
    const wyjscie = new PassThrough();
    const p = zapytajUkrycie(['Hasło: ', 'Powtórz: '], { wejscie, wyjscie });
    wejscie.write('tajneX\x7f\r'); // X usunięty klawiszem Backspace
    await new Promise((r) => setTimeout(r, 50));
    wejscie.write('drugie\r');
    expect(await p).toEqual(['tajne', 'drugie']);
    expect(wyjscie.read().toString()).toBe('Hasło: \nPowtórz: \n');
    await expect(zapytajUkrycie(['x'], { wejscie: new PassThrough() })).rejects.toThrow('terminalu');
  });
});

describe('konfiguracja', () => {
  it('wartości domyślne: localhost, 8787, server-dane/', () => {
    const k = konfiguracja({});
    expect(k).toMatchObject({ nasluch: 'localhost', port: 8787, adresPubliczny: 'http://localhost:8787' });
    expect(k.katalogDanych).toMatch(/server-dane$/);
  });
  it('zmienne środowiskowe i odrzucenie błędnych', () => {
    expect(konfiguracja({ DRONSYM_NASLUCH: '::', DRONSYM_PORT: '9000', DRONSYM_ADRES: 'https://kurs.test/', DRONSYM_DANE: '/x' }))
      .toMatchObject({ nasluch: '::', port: 9000, adresPubliczny: 'https://kurs.test', katalogDanych: '/x' });
    for (const e of [{ DRONSYM_PORT: '0' }, { DRONSYM_PORT: 'abc' }, { DRONSYM_ADRES: 'kurs' }, { DRONSYM_ADRES: 'ftp://a' }, { DRONSYM_ADRES: 'https://a/b' }]) {
      expect(() => konfiguracja(e)).toThrow('DRONSYM_');
    }
  });
});

describe('zajęcia', () => {
  const stan = async (c) => JSON.parse((await get('/zajecia', c)).t);
  const polecenie = (c, akcja, o = {}) => zadanie('POST', '/instruktor/zajecia', { ciastko: c, tresc: JSON.stringify({ akcja }), ...o });
  const instruktor = () => sesja('instruktor', HASLO);

  it('domyślnie zamknięte, wskazówki dozwolone; kursant dostaje tylko stan grupy i swoją rolę', async () => {
    const k = await sesja('kursant-1', k1());
    expect(await stan(k)).toEqual({ otwarte: false, id: null, tryb: 'wyniki', wskazowkiZablokowane: false, rola: 'kursant', konto: 'kursant-1' });
    expect((await stan(await instruktor())).rola).toBe('instruktor');
    expect((await get('/zajecia')).status).toBe(401);
  });

  it('otwarcie i zamknięcie; ponowne „Otwórz” bez zmian; odpowiedź z godzinami tylko dla instruktora', async () => {
    const i = await instruktor();
    const k = await sesja('kursant-1', k1());
    const t = czas;
    const r = await polecenie(i, 'otworz');
    expect(JSON.parse(r.t)).toEqual({ zajecia: { otwarte: true, id: expect.stringMatching(/^[0-9a-f-]{36}$/), tryb: 'wyniki', otwarteOd: t, zamkniecieO: t + 12 * 3600_000, wskazowkiZablokowane: false } });
    czas += 3600_000;
    expect(JSON.parse((await polecenie(i, 'otworz')).t).zajecia).toMatchObject({ otwarteOd: t, zamkniecieO: t + WARTOSCI.zajeciaMs });
    expect((await stan(k)).otwarte).toBe(true);
    expect(JSON.parse((await get('/instruktor/dane', i)).t).zajecia.otwarteOd).toBe(t);
    await polecenie(i, 'zamknij');
    expect((await stan(k)).otwarte).toBe(false);
    expect(JSON.parse((await get('/instruktor/dane', i)).t).zajecia).toMatchObject({ otwarte: false, otwarteOd: null, zamkniecieO: null });
  });

  it('samoczynne zamknięcie po 12 h (bez zegara w tle); potem można otworzyć od nowa', async () => {
    baza.otworzZajecia();
    czas += WARTOSCI.zajeciaMs - 1;
    expect(baza.zajecia().otwarte).toBe(true);
    czas += 1;
    expect(baza.zajecia()).toMatchObject({ otwarte: false, otwarteOd: null });
    baza.otworzZajecia();
    expect(baza.zajecia()).toMatchObject({ otwarte: true, otwarteOd: czas });
  });

  it('blokada wskazówek niezależna od otwarcia, zostaje po zamknięciu i po 12 h', async () => {
    const i = await instruktor();
    await polecenie(i, 'zablokuj-wskazowki');
    expect(baza.zajecia()).toMatchObject({ otwarte: false, wskazowkiZablokowane: true });
    await polecenie(i, 'otworz');
    await polecenie(i, 'zamknij');
    czas += 2 * WARTOSCI.zajeciaMs;
    expect(baza.zajecia().wskazowkiZablokowane).toBe(true);
    const j = await instruktor(); // poprzednia sesja wygasła
    expect(JSON.parse((await polecenie(j, 'odblokuj-wskazowki')).t).zajecia.wskazowkiZablokowane).toBe(false);
  });

  it('role, sesja, Origin, limit treści i nieznane polecenie – bez zmiany stanu', async () => {
    const i = await instruktor();
    const k = await sesja('kursant-1', k1());
    for (const akcja of ['otworz', 'zamknij', 'zablokuj-wskazowki', 'odblokuj-wskazowki']) expect((await polecenie(k, akcja)).status).toBe(403);
    expect((await polecenie(undefined, 'otworz')).status).toBe(401);
    for (const origin of ['http://zly.test', null]) expect((await polecenie(i, 'otworz', { origin })).status).toBe(403);
    expect((await polecenie(i, 'otworz', { tresc: 'x'.repeat(WARTOSCI.trescMaxB + 1) })).status).toBe(413);
    for (const tresc of ['', '{', 'null', '{"akcja":"toString"}', '{"akcja":1}']) expect((await polecenie(i, '', { tresc })).status, tresc).toBe(400);
    expect((await get('/instruktor/zajecia', k)).status).toBe(403);
    expect((await get('/instruktor/zajecia', i)).status).toBe(404);
    expect(baza.zajecia()).toMatchObject({ otwarte: false, wskazowkiZablokowane: false });
    expect(dziennik.filter((t) => t.startsWith('Zajęcia'))).toEqual([]);
  });

  it('stan przetrwa ponowne uruchomienie (nowe otwarcie bazy)', () => {
    baza.otworzZajecia();
    baza.ustawBlokadeWskazowek(true);
    const przed = baza.zajecia();
    baza.zamknij();
    baza = new Baza(katalog, { teraz: () => czas, koszt: { N: 1024, r: 8, p: 1 } });
    expect(baza.zajecia()).toEqual(przed);
  });
});

// ---------- tryby zajęć, wyniki lotów, migracja (01.01.2027) ----------
const SHA = 'a'.repeat(64);
const prog = { prog: 1, maks: 0.5, srednia: 0.25, procentWProgu: 100 };
const zestaw = { czasS: 30.5, wysokosc: prog, tor: prog, kurs: { ...prog, maks: null, srednia: null, procentWProgu: null }, stabilnosc: { drazkiRms: 0.2, przyspieszenieRms: null } };
const MIARY = {
  tor: 'ukonczony', koniec: 'przyziemienie', kursOdniesieniaDeg: 359.5,
  przebiegi: [{ nr: 1, ukonczony: true, ...zestaw, zatrzymania: [{ punkt: 'K4', zatrzymano: true, odlegloscM: 0.3 }, { punkt: 'K3', zatrzymano: false, odlegloscM: null }] }],
  calosc: { ...zestaw, zatrzymania: { wymagane: 2, brak: 1 } },
  bezpieczenstwo: {
    rozbicie: null, obrys: { margines: 1, czasPozaS: 0, maksOdlegloscM: 0 }, predkosc: null, odlegloscOdZiemi: { prog: 120, maksM: 2.5, czasPowyzejS: 0 },
  },
};
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const wpis = (o = {}) => ({
  id: uuid(1), zmiana: 1, zajecia: uuid(99), start: 1_800_000_000_000, koniec: 1_800_000_060_000, czasLotuS: 58.25, starty: 1,
  cwiczenie: 'cw1', wariant: null, kategoria: 'otwarta', profil: 'm4t', kontroler: 'pilot-usb', wskazowki: true,
  miary: MIARY, wersjaMiar: 3, cwiczeniaSha256: SHA, rozbicie: null, przyczynaKonca: null, rewizjaModelu: '6b8c16b', ...o,
});
const SWOBODNY = { cwiczenie: null, wariant: null, wskazowki: null, miary: null, wersjaMiar: null, cwiczeniaSha256: null };
const wyslij = (c, w, { konto = 'kursant-1', ...o } = {}) => zadanie('POST', '/loty', { ciastko: c, tresc: typeof w === 'string' ? w : JSON.stringify(w), naglowki: konto ? { 'X-Dronsym-Konto': konto } : {}, ...o });
const ileLotow = () => baza.db.prepare('SELECT count(*) AS n FROM loty').get().n;
const jsonZ = async (path, c) => JSON.parse((await get(path, c)).t);
const KOSZT = { N: 1024, r: 8, p: 1 };

describe('tryb zajęć', () => {
  const polecenie = (c, tresc) => zadanie('POST', '/instruktor/zajecia', { ciastko: c, tresc: JSON.stringify(tresc) });
  it('na początku z wynikami; wybór zapamiętany (także po zamknięciu i nowym otwarciu bazy); zajęcia mają swój tryb', async () => {
    const i = await sesja('instruktor', HASLO);
    expect(baza.zajecia().tryb).toBe('wyniki');
    expect(JSON.parse((await polecenie(i, { akcja: 'tryb', tryb: 'trenazer' })).t).zajecia).toMatchObject({ otwarte: false, tryb: 'trenazer' });
    await polecenie(i, { akcja: 'otworz' });
    expect(await jsonZ('/zajecia', await sesja('kursant-1', k1()))).toMatchObject({ otwarte: true, tryb: 'trenazer', id: baza.zajecia().id });
    await polecenie(i, { akcja: 'zamknij' });
    baza.zamknij();
    baza = new Baza(katalog, { teraz: () => czas, koszt: KOSZT });
    expect(baza.zajecia()).toMatchObject({ otwarte: false, id: null, tryb: 'trenazer' });
  });
  it('przy otwartych zajęciach zmiana odrzucona (409), także przez „otworz” z innym trybem; po samoczynnym zamknięciu działa', async () => {
    const i = await sesja('instruktor', HASLO);
    await polecenie(i, { akcja: 'otworz', tryb: 'wyniki' });
    const przed = baza.zajecia();
    for (const akcja of ['tryb', 'otworz']) expect((await polecenie(i, { akcja, tryb: 'trenazer' })).status, akcja).toBe(409);
    expect((await polecenie(i, { akcja: 'otworz', tryb: 'wyniki' })).status).toBe(200);
    expect(baza.zajecia()).toEqual(przed);
    czas += WARTOSCI.zajeciaMs;
    expect(baza.ustawTryb('trenazer')).toBe(true);
    baza.otworzZajecia();
    expect(baza.zajecia()).toMatchObject({ otwarte: true, tryb: 'trenazer' });
    expect(baza.zajecia().id).not.toBe(przed.id);
  });
  it('nieznany tryb → 400', async () => {
    const i = await sesja('instruktor', HASLO);
    for (const t of [{ akcja: 'tryb' }, { akcja: 'tryb', tryb: 'x' }, { akcja: 'otworz', tryb: 1 }, { akcja: 'tryb', tryb: ['wyniki'] }]) expect((await polecenie(i, t)).status).toBe(400);
  });
  it('lista zajęć: zamknięcie ręczne i samoczynne', () => {
    baza.otworzZajecia();
    czas += 1000;
    baza.zamknijZajecia();
    baza.otworzZajecia();
    czas += 2 * WARTOSCI.zajeciaMs;
    baza.zamknijZajecia(); // już zamknięte same – bez zmiany godziny
    const t0 = czas - 2 * WARTOSCI.zajeciaMs;
    expect(baza.wyniki().zajecia.map((z) => z.zamkniete)).toEqual([t0 + WARTOSCI.zajeciaMs, t0]);
  });
});

describe('zapis wyników', () => {
  let c;
  let z;
  beforeEach(async () => {
    c = await sesja('kursant-1', k1());
    baza.otworzZajecia('wyniki');
    z = baza.zajecia().id;
  });

  it('nowy wpis, nowsza zmiana, powtórzona i starsza – w bazie zawsze najnowsza', async () => {
    expect(JSON.parse((await wyslij(c, wpis({ zajecia: z }))).t)).toEqual({ zmiana: 1 });
    expect(JSON.parse((await wyslij(c, wpis({ zajecia: z, zmiana: 3, starty: 3 }))).t)).toEqual({ zmiana: 3 });
    for (const zmiana of [3, 2, 1]) expect(JSON.parse((await wyslij(c, wpis({ zajecia: z, zmiana, starty: 9 }))).t)).toEqual({ zmiana: 3 });
    expect(ileLotow()).toBe(1);
    expect(baza.lot(uuid(1))).toEqual({ konto: 'kursant-1', ...wpis({ zajecia: z, zmiana: 3, starty: 3 }) });
  });
  it('konto tylko z sesji: pole konta w treści → 400, nagłówek innego konta albo jego brak → 412, instruktor → 403, bez sesji → 401', async () => {
    expect((await wyslij(c, { ...wpis({ zajecia: z }), konto: 'kursant-2' })).status).toBe(400);
    for (const konto of ['kursant-2', null]) expect((await wyslij(c, wpis({ zajecia: z }), { konto })).status).toBe(412);
    expect((await wyslij(await sesja('instruktor', HASLO), wpis({ zajecia: z }), { konto: 'instruktor' })).status).toBe(403);
    expect((await wyslij(undefined, wpis({ zajecia: z }))).status).toBe(401);
    for (const origin of ['http://zly.test', 'null', null]) expect((await wyslij(c, wpis({ zajecia: z }), { origin })).status).toBe(403);
    expect((await get('/loty', c)).status).toBe(404);
    expect(ileLotow()).toBe(0);
  });
  it('cudzego wpisu o tym samym identyfikatorze nie da się nadpisać', async () => {
    await wyslij(c, wpis({ zajecia: z }));
    const c2 = await sesja('kursant-2', kody['Kursant 2']);
    expect((await wyslij(c2, wpis({ zajecia: z, zmiana: 9, starty: 7 }), { konto: 'kursant-2' })).status).toBe(409);
    expect(baza.lot(uuid(1))).toMatchObject({ konto: 'kursant-1', zmiana: 1, starty: 1 });
  });
  it('tylko istniejące zajęcia z wynikami, także po zamknięciu i przy trwającym trenażerze; przeniesienie wpisu odrzucone', async () => {
    baza.zamknijZajecia();
    baza.otworzZajecia('trenazer');
    const trenazer = baza.zajecia().id;
    expect((await wyslij(c, wpis({ zajecia: z }))).status).toBe(200); // spóźniona wysyłka
    expect((await wyslij(c, wpis({ id: uuid(2), zajecia: trenazer }))).status).toBe(409);
    expect((await wyslij(c, wpis({ id: uuid(3), zajecia: uuid(77) }))).status).toBe(409);
    expect((await wyslij(c, wpis({ zmiana: 2, zajecia: trenazer }))).status).toBe(409);
    expect(ileLotow()).toBe(1);
  });
  it('lot swobodny, rozbicie, zmierzone miary null i każda dozwolona wartość słownika', async () => {
    const s = slownikWynikow(CWICZENIA);
    const dobre = [
      SWOBODNY,
      { ...SWOBODNY, rozbicie: { przyczyna: 'teren', obiekt: null }, przyczynaKonca: 'rozbicie' },
      { rozbicie: { przyczyna: 'obiekt', obiekt: 'K1' } },
      { miary: null, wskazowki: null },
      { rewizjaModelu: '6b8c16b-dirty' },
      ...Object.keys(s.kontrolery).map((kontroler) => ({ kontroler })),
      ...Object.keys(s.profile).map((profil) => ({ profil })),
      ...Object.keys(s.przyczynyKonca).map((przyczynaKonca) => ({ przyczynaKonca })),
      ...Object.entries(s.cwiczenia).flatMap(([cwiczenie, { warianty }]) => (Object.keys(warianty).length ? Object.keys(warianty) : [null]).map((wariant) => ({ cwiczenie, wariant }))),
    ];
    let n = 100;
    for (const o of dobre) expect((await wyslij(c, wpis({ id: uuid(n++), zajecia: z, ...o }))).status, JSON.stringify(o)).toBe(200);
  });
  it('złe dane → 400, nic w bazie', async () => {
    const zMiarami = (f) => { const m = structuredClone(MIARY); f(m); return { miary: m }; };
    const zle = [
      { id: 'x' }, { id: uuid(1).toUpperCase().replace('0', 'A') + 'x' }, { zmiana: 0 }, { zmiana: 1.5 }, { zmiana: '1' }, { zajecia: null },
      { start: -1 }, { start: 1.8e12 + 0.5 }, { koniec: 1_799_999_999_999 }, { koniec: 1e15 }, { czasLotuS: -1 }, { czasLotuS: null }, { czasLotuS: '5' }, { starty: 0 },
      { cwiczenie: 'cw99' }, { cwiczenie: 'toString' }, { cwiczenie: '<b>cw1</b>' }, { wariant: 'I' }, { cwiczenie: 'cw5', wariant: null }, { cwiczenie: 'cw5', wariant: 'x'.repeat(41) },
      { cwiczenie: 'cw5', wariant: '__proto__' }, { kategoria: 'inna' }, { profil: 'x' }, { kontroler: 'constructor' }, { wskazowki: 'tak' },
      { ...SWOBODNY, miary: MIARY }, { ...SWOBODNY, wskazowki: false }, { wersjaMiar: null }, { cwiczeniaSha256: 'A'.repeat(64) },
      { rozbicie: { przyczyna: 'obiekt', obiekt: '<img src=x onerror=alert(1)>' } }, { rozbicie: { przyczyna: 'obiekt', obiekt: 'K'.repeat(41) } }, { rozbicie: { przyczyna: 'obiekt' } }, { rozbicie: {} },
      { przyczynaKonca: 'inna' }, { rewizjaModelu: 'x<script>' }, { rewizjaModelu: 'a'.repeat(200) }, { nieznane: 1 }, { miary: [] }, { miary: {} },
      zMiarami((m) => { m.dodatkowe = 1; }), zMiarami((m) => { delete m.koniec; }), zMiarami((m) => { m.przebiegi = []; }), zMiarami((m) => { m.przebiegi = Array(11).fill(m.przebiegi[0]); }),
      zMiarami((m) => { m.przebiegi[0].zatrzymania[0].punkt = '<b>'; }), zMiarami((m) => { m.calosc.tor.maks = -1; }), zMiarami((m) => { m.calosc.tor.procentWProgu = 101; }),
      zMiarami((m) => { m.bezpieczenstwo.rozbicie = { przyczyna: 'obiekt', obiekt: '"><script>' }; }), zMiarami((m) => { m.tor = 'zaliczony'; }),
    ];
    for (const o of zle) expect((await wyslij(c, wpis({ zajecia: z, ...o }))).status, JSON.stringify(o)).toBe(400);
    const tekst = JSON.stringify(wpis({ zajecia: z }));
    const surowe = ['', 'null', '[]', '1', '{', tekst.replace('58.25', 'NaN'), tekst.replace('58.25', 'Infinity'), tekst.replace('58.25', '1e999'), tekst.replace('"srednia":0.25', '"srednia":-1e999'), tekst.replace('{', '{"__proto__":{},')];
    for (const t of surowe) expect((await wyslij(c, t)).status, t.slice(0, 40)).toBe(400);
    expect(ileLotow()).toBe(0);
  });
  it('limit wielkości: wpis ponad 4 kB (zwykły limit) przechodzi, ponad 16 kB → 413', async () => {
    const duzy = { ...MIARY, przebiegi: Array(10).fill({ ...MIARY.przebiegi[0], czasS: 123.45678901234567 }) };
    expect(JSON.stringify(wpis({ miary: duzy })).length).toBeGreaterThan(WARTOSCI.trescMaxB);
    expect((await wyslij(c, wpis({ zajecia: z, miary: duzy }))).status).toBe(200);
    expect((await wyslij(c, JSON.stringify(wpis({ zajecia: z })) + ' '.repeat(WARTOSCI.wpisMaxB))).status).toBe(413);
  });
  it('limit liczby wpisów na konto → 507; istniejący wpis nadal można uzupełnić, inne konto bez zmian', async () => {
    await wyslij(c, wpis({ zajecia: z }));
    baza.db.prepare(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?)
      INSERT INTO loty SELECT 'x' || i, 'kursant-1', ?, 0, 1, '{}' FROM n`).run(WARTOSCI.lotowNaKonto - 1, z);
    expect((await wyslij(c, wpis({ id: uuid(2), zajecia: z }))).status).toBe(507);
    expect((await wyslij(c, wpis({ zmiana: 2, zajecia: z }))).status).toBe(200);
    const c2 = await sesja('kursant-2', kody['Kursant 2']);
    expect((await wyslij(c2, wpis({ id: uuid(3), zajecia: z }), { konto: 'kursant-2' })).status).toBe(200);
  });
  it('dziennik serwera bez treści wpisów, tokenów i adresów', async () => {
    await wyslij(c, wpis({ zajecia: z }));
    await wyslij(c, wpis({ zajecia: z, rozbicie: { przyczyna: 'x', obiekt: 'TAJNE' } }));
    expect(dziennik.slice(-2)).toEqual(['Wynik lotu: Kursant 1, zapisany', 'Wynik lotu: Kursant 1, nieprawidłowy']);
    expect(dziennik.join()).not.toMatch(/TAJNE|cw1|127\.0\.0\.1|00000000-/);
    expect(dziennik.join()).not.toContain(c.split('=')[1]);
  });
});

describe('wyniki dla instruktora', () => {
  it('podsumowanie, lista od najnowszego i szczegóły; domyślnie ostatnie zajęcia z wynikami, trenażer pominięty', async () => {
    const i = await sesja('instruktor', HASLO);
    expect(await jsonZ('/instruktor/wyniki', i)).toMatchObject({ zajecia: [], wybrane: null });
    const c = await sesja('kursant-1', k1());
    baza.otworzZajecia('wyniki');
    const a = baza.zajecia().id;
    await wyslij(c, wpis({ zajecia: a }));
    await wyslij(c, wpis({ id: uuid(2), zajecia: a, start: 1_800_000_030_000, rozbicie: { przyczyna: 'obiekt', obiekt: 'K2' } }));
    await wyslij(c, wpis({ id: uuid(3), zajecia: a, start: 1_800_000_010_000, ...SWOBODNY }));
    baza.zamknijZajecia();
    czas += 1000;
    baza.otworzZajecia('wyniki');
    const b = baza.zajecia().id;
    baza.zamknijZajecia();
    czas += 1000;
    baza.otworzZajecia('trenazer');

    const ostatnie = await jsonZ('/instruktor/wyniki', i);
    expect(ostatnie.zajecia.map((x) => x.id)).toEqual([b, a]);
    expect(ostatnie.wybrane).toBe(b);
    expect(ostatnie.kursanci.every((k) => k.loty === 0 && k.ostatni === null)).toBe(true);
    const w = await jsonZ(`/instruktor/wyniki?zajecia=${a}`, i);
    expect(w.kursanci[0]).toEqual({ id: 'kursant-1', nazwa: 'Kursant 1', loty: 3, ostatni: 1_800_000_030_000 });
    const { loty } = await jsonZ(`/instruktor/loty?zajecia=${a}&konto=kursant-1`, i);
    expect(loty.map((l) => l.id)).toEqual([uuid(2), uuid(3), uuid(1)]);
    expect(loty[0]).toEqual({ id: uuid(2), zmiana: 1, start: 1_800_000_030_000, cwiczenie: 'cw1', wariant: null, tor: 'ukonczony', rozbicie: true, wskazowki: true, kontroler: 'pilot-usb' });
    expect(loty[1]).toMatchObject({ cwiczenie: null, tor: null, wskazowki: null });
    expect((await jsonZ(`/instruktor/lot?id=${uuid(1)}`, i)).lot).toEqual({ konto: 'kursant-1', ...wpis({ zajecia: a }) });
    expect((await jsonZ(`/instruktor/loty?zajecia=${a}&konto=kursant-2`, i)).loty).toEqual([]);

    for (const [p, s] of [[`/instruktor/wyniki?zajecia=${uuid(5)}`, 404], [`/instruktor/wyniki?zajecia=${baza.zajecia().id}`, 404], ['/instruktor/wyniki?zajecia=x', 400], ['/instruktor/loty', 400],
      [`/instruktor/loty?zajecia=${a}&konto=instruktor`, 400], ['/instruktor/lot', 404], [`/instruktor/lot?id=${uuid(9)}`, 404], ['/instruktor/lot?id=%00', 400]]) expect((await get(p, i)).status, p).toBe(s);
    for (const p of ['/instruktor/wyniki', `/instruktor/loty?zajecia=${a}&konto=kursant-1`, `/instruktor/lot?id=${uuid(1)}`]) {
      expect((await get(p, c)).status, p).toBe(403);
      expect((await get(p)).status, p).toBe(401);
      expect((await zadanie('POST', p, { ciastko: i })).status, p).toBe(404);
    }
  });
});

describe('migracja bazy', () => {
  // schematy dosłownie z server/baza.js w commitach 76b2af3 i 72bf659
  const SCHEMAT_76B2AF3 = `
      CREATE TABLE IF NOT EXISTS konta (
        id TEXT PRIMARY KEY,
        skrot TEXT,
        proby INTEGER NOT NULL DEFAULT 0,
        blokada_do INTEGER NOT NULL DEFAULT 0
      ) STRICT;
      CREATE TABLE IF NOT EXISTS sesje (
        token_skrot TEXT PRIMARY KEY,
        konto TEXT NOT NULL REFERENCES konta(id),
        wygasa INTEGER NOT NULL
      ) STRICT;`;
  const SCHEMAT_72BF659 = `${SCHEMAT_76B2AF3}
      CREATE TABLE IF NOT EXISTS zajecia (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        otwarte_od INTEGER NOT NULL DEFAULT 0,
        zamkniecie_o INTEGER NOT NULL DEFAULT 0,
        blokada_wskazowek INTEGER NOT NULL DEFAULT 0
      ) STRICT;
      INSERT OR IGNORE INTO zajecia (id) VALUES (1);`;

  /** Stara baza z kontami i sesjami z bieżącej, otwarta nowym kodem w działającym serwerze. */
  async function zeStarej(schemat, sql = '') {
    const konta = baza.db.prepare('SELECT * FROM konta').all();
    const sesje = baza.db.prepare('SELECT * FROM sesje').all();
    baza.zamknij();
    await zamknijSerwer(serwer);
    katalog = join(tymczasowy, `stara-${++nr}`);
    mkdirSync(katalog);
    const db = new DatabaseSync(join(katalog, 'kurs.sqlite'));
    db.exec(`PRAGMA journal_mode = WAL; ${schemat} ${sql}`);
    for (const k of konta) db.prepare('INSERT INTO konta VALUES (?, ?, ?, ?)').run(k.id, k.skrot, k.proby, k.blokada_do);
    for (const s of sesje) db.prepare('INSERT INTO sesje VALUES (?, ?, ?)').run(s.token_skrot, s.konto, s.wygasa);
    db.close();
    baza = new Baza(katalog, { teraz: () => czas, koszt: KOSZT });
    await uruchom();
  }

  it('z 76b2af3: konta, kody i sesje działają; zajęcia zamknięte, tryb z wynikami', async () => {
    const k = await sesja('kursant-1', k1());
    await zeStarej(SCHEMAT_76B2AF3);
    expect(baza.wersjaSchematu).toBe(WERSJA_SCHEMATU);
    expect(await jsonZ('/zajecia', k)).toMatchObject({ otwarte: false, tryb: 'wyniki', wskazowkiZablokowane: false });
    expect((await zaloguj('kursant-2', kody['Kursant 2'])).status).toBe(200);
    baza.otworzZajecia();
    expect((await wyslij(k, wpis({ zajecia: baza.zajecia().id }))).status).toBe(200);
  });
  it('z 72bf659 z otwartymi zajęciami i blokadą wskazówek: trwają z tymi samymi godzinami, przyjmują wyniki', async () => {
    const k = await sesja('kursant-1', k1());
    const od = czas - 3600_000;
    await zeStarej(SCHEMAT_72BF659, `UPDATE zajecia SET otwarte_od = ${od}, zamkniecie_o = ${od + WARTOSCI.zajeciaMs}, blokada_wskazowek = 1;`);
    const z = baza.zajecia();
    expect(z).toEqual({ otwarte: true, id: expect.any(String), tryb: 'wyniki', otwarteOd: od, zamkniecieO: od + WARTOSCI.zajeciaMs, wskazowkiZablokowane: true });
    expect((await wyslij(k, wpis({ zajecia: z.id }))).status).toBe(200);
    expect(baza.db.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'zajecia'").get()).toBeUndefined();
    baza.zamknij(); // drugie otwarcie – bez ponownej migracji
    baza = new Baza(katalog, { teraz: () => czas, koszt: KOSZT });
    expect(baza.zajecia()).toEqual(z);
  });
  it('z 72bf659 z zajęciami zamkniętymi ręcznie: pusta lista, blokada zostaje', async () => {
    await zeStarej(SCHEMAT_72BF659, 'UPDATE zajecia SET blokada_wskazowek = 1;');
    expect(baza.zajecia()).toMatchObject({ otwarte: false, wskazowkiZablokowane: true });
    expect(baza.wyniki().zajecia).toEqual([]);
  });
  it('błąd w trakcie – baza bez zmian; nowsza wersja schematu – odmowa', async () => {
    const plik = join(tymczasowy, 'zla');
    mkdirSync(plik);
    const db = new DatabaseSync(join(plik, 'kurs.sqlite'));
    db.exec(`${SCHEMAT_72BF659} UPDATE zajecia SET zamkniecie_o = 5; CREATE TABLE loty (x);`); // kolizja nazwy
    const stan = () => JSON.stringify([db.prepare('SELECT name, sql FROM sqlite_schema ORDER BY name').all(), db.prepare('SELECT * FROM zajecia').all(), db.prepare('PRAGMA user_version').get()]);
    const przed = stan();
    expect(() => new Baza(plik)).toThrow('loty');
    expect(stan()).toBe(przed);
    db.exec(`DROP TABLE loty; PRAGMA user_version = ${WERSJA_SCHEMATU + 1}`);
    expect(() => new Baza(plik)).toThrow('nowszej wersji');
    db.close();
  });
});
