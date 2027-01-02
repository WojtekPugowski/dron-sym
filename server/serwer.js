// Serwer HTTP paczki kursowej (tylko moduły wbudowane Node). HTTPS zapewnia pośrednik; nagłówki X-Forwarded-* są
// ignorowane. Dzienniki: bez kodów, haseł, tokenów, adresów IP i treści wyników.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import { KURSANCI, TRYBY } from './baza.js';
import { WARTOSCI } from './konfiguracja.js';
import { WZOR_ID, sprawdzanieWpisu } from './wpis.js';

const TYPY = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const NAGLOWKI = Object.freeze({
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'serial=(self), gamepad=(self), camera=(), microphone=(), geolocation=()',
});

/** Strony HTML: adres → plik paczki. */
const STRONY = { '/': 'index.html', '/stanowisko': 'stanowisko.html', '/instruktor': 'instruktor.html', '/logowanie': 'logowanie.html' };
/** Dozwolone wartości wpisów i nazwy dla panelu instruktora – powstaje w buildzie (src/sim/slownikWynikow.js). */
const SLOWNIK = '/instruktor/slownik.json';
const ADRESY_POST = new Set(['/logowanie', '/wyloguj', '/loty', '/instruktor/zajecia']);
/** Dostępne bez logowania (poza /zdrowie i POST /logowanie). */
const PUBLICZNE = new Set(['/logowanie', '/strony/strony.css', '/strony/logowanie.js']);
const tylkoInstruktor = (sciezka) => sciezka === '/instruktor' || sciezka.startsWith('/instruktor/');
const startowa = (konto) => (konto.rola === 'instruktor' ? '/instruktor' : '/');

/**
 * Cała paczka w pamięci (ok. 1 MB): adres → plik. Serwer nie buduje ścieżek z adresu żądania, więc wyjście poza katalog
 * nie jest możliwe; dowiązania symboliczne pomijane. Po nowym buildzie serwer trzeba uruchomić ponownie.
 */
export function wczytajPaczke(katalog) {
  const pliki = new Map();
  let wpisy;
  try {
    wpisy = readdirSync(katalog, { recursive: true, withFileTypes: true });
  } catch {
    throw new Error('Brak paczki kursowej dist-kurs/ – najpierw: npm run build:kurs');
  }
  for (const w of wpisy) {
    if (!w.isFile()) continue;
    const plik = join(w.parentPath, w.name);
    const tresc = readFileSync(plik);
    pliki.set(`/${relative(katalog, plik).split(sep).join('/')}`, {
      tresc,
      typ: TYPY[extname(w.name).toLowerCase()] ?? 'application/octet-stream',
      etag: `"${createHash('sha256').update(tresc).digest('base64url')}"`,
    });
  }
  for (const [adres, nazwa] of Object.entries(STRONY)) {
    const p = pliki.get(`/${nazwa}`);
    if (!p) throw new Error(`Paczka kursowa jest niepełna (brak ${nazwa}) – uruchom ponownie: npm run build:kurs`);
    pliki.delete(`/${nazwa}`); // strony tylko pod adresami z listy, z kontrolą roli
    pliki.set(adres, p);
  }
  if (!pliki.has(SLOWNIK)) throw new Error('Paczka kursowa jest niepełna (brak słownika wyników) – uruchom ponownie: npm run build:kurs');
  return pliki;
}

class BladZadania extends Error {
  constructor(status, tekst) {
    super(tekst);
    this.status = status;
  }
}

/** Treść żądania do limitu; większa – 413 (bez czekania na resztę). */
function czytajTresc(req, limit) {
  return new Promise((resolve, reject) => {
    const zaDuza = () => reject(new BladZadania(413, 'Za duża treść żądania.'));
    if (Number(req.headers['content-length']) > limit) {
      zaDuza();
      return;
    }
    const czesci = [];
    let n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > limit) {
        czesci.length = 0;
        zaDuza();
      } else czesci.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(czesci).toString('utf8')));
    req.on('error', () => reject(new BladZadania(400, 'Przerwane żądanie.')));
  });
}

/** Treść jako JSON albo null (treści nie zapisujemy w dzienniku – może zawierać kod). */
function zJson(tekst) {
  try {
    return JSON.parse(tekst);
  } catch {
    return null;
  }
}

/**
 * Polecenia instruktora (POST /instruktor/zajecia, pole „akcja”): nazwa → [działanie, wpis w dzienniku]. Działanie dostaje
 * tryb z żądania (albo null); false – zajęcia są otwarte w innym trybie.
 */
const AKCJE = new Map([
  ['otworz', [(baza, tryb) => baza.otworzZajecia(tryb), 'otwarcie']],
  ['zamknij', [(baza) => baza.zamknijZajecia(), 'zamknięcie']],
  ['tryb', [(baza, tryb) => baza.ustawTryb(tryb), 'wybór trybu']],
  ['zablokuj-wskazowki', [(baza) => baza.ustawBlokadeWskazowek(true), 'wskazówki zablokowane']],
  ['odblokuj-wskazowki', [(baza) => baza.ustawBlokadeWskazowek(false), 'wskazówki dozwolone']],
]);

function daneLogowania(tekst) {
  const d = zJson(tekst);
  const ok = (v) => typeof v === 'string' && v.length <= WARTOSCI.sekretMaxZnakow;
  if (!d || !ok(d.konto) || !ok(d.sekret)) throw new BladZadania(400, 'Nieprawidłowe żądanie.');
  return d;
}

/**
 * @param {object} o
 * @param {import('./baza.js').Baza} o.baza
 * @param {string} o.adresPubliczny – sam adres (origin), np. https://symulator.example
 * @param {Map<string, object>} o.pliki – wynik wczytajPaczke
 * @param {(tekst: string) => void} [o.dziennik]
 */
export function utworzSerwer({ baza, adresPubliczny, pliki, dziennik = console.log }) {
  const poprawnyWpis = sprawdzanieWpisu(JSON.parse(pliki.get(SLOWNIK).tresc));
  const https = adresPubliczny.startsWith('https:');
  // przedrostek __Host- : ciasteczka nie podmieni inna strona w tej samej domenie dostawcy (wymaga Secure)
  const nazwaCiasteczka = https ? '__Host-sesja' : 'sesja';
  const ciasteczko = (wartosc, sekundy) =>
    `${nazwaCiasteczka}=${wartosc}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sekundy}${https ? '; Secure' : ''}`;

  function tokenZ(req) {
    for (const c of (req.headers.cookie ?? '').split(';')) {
      const i = c.indexOf('=');
      if (i > 0 && c.slice(0, i).trim() === nazwaCiasteczka) return c.slice(i + 1).trim();
    }
    return null;
  }

  function odpowiedz(req, res, status, tresc = '', naglowki = {}) {
    res.writeHead(status, {
      ...NAGLOWKI,
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(status === 204 || status === 304 ? {} : { 'Content-Length': Buffer.byteLength(tresc) }),
      ...naglowki,
    });
    res.end(req.method === 'HEAD' ? undefined : tresc);
  }
  const json = (req, res, dane, naglowki) => odpowiedz(req, res, 200, JSON.stringify(dane), { 'Content-Type': TYPY['.json'], ...naglowki });

  async function post(req, res, sciezka) {
    if (!ADRESY_POST.has(sciezka)) throw new BladZadania(404, 'Nie ma takiej strony.');
    if (req.headers.origin !== adresPubliczny) throw new BladZadania(403, 'Żądanie z innego adresu niż adres serwera.');
    const tresc = await czytajTresc(req, sciezka === '/loty' ? WARTOSCI.wpisMaxB : WARTOSCI.trescMaxB);
    const token = tokenZ(req);
    if (sciezka === '/wyloguj') {
      if (token) baza.wyloguj(token);
      odpowiedz(req, res, 204, '', { 'Set-Cookie': ciasteczko('', 0) }); // także po wygaśnięciu sesji
      return;
    }
    if (sciezka === '/instruktor/zajecia') {
      const konto = baza.sesja(token);
      if (!konto) throw new BladZadania(401, 'Wymagane logowanie.');
      if (konto.rola !== 'instruktor') throw new BladZadania(403, 'Brak dostępu.');
      const { akcja: nazwa, tryb = null } = zJson(tresc) ?? {};
      const akcja = AKCJE.get(nazwa);
      if (!akcja || (tryb === null ? nazwa === 'tryb' : !TRYBY.includes(tryb))) throw new BladZadania(400, 'Nieprawidłowe żądanie.');
      const [wykonaj, opis] = akcja;
      if (wykonaj(baza, tryb) === false) throw new BladZadania(409, 'Trybu nie można zmienić przy otwartych zajęciach.');
      dziennik(`Zajęcia: ${opis}`);
      json(req, res, { zajecia: baza.zajecia() });
      return;
    }
    if (sciezka === '/loty') return zapiszLot(req, res, baza.sesja(token), tresc);
    const { konto, sekret } = daneLogowania(tresc);
    const w = await baza.zaloguj(konto, sekret, token);
    if (!w) {
      dziennik('Logowanie: odmowa');
      throw new BladZadania(401, 'Nie udało się zalogować.');
    }
    dziennik(`Logowanie: ${w.konto.nazwa}`);
    json(req, res, { cel: startowa(w.konto) }, { 'Set-Cookie': ciasteczko(w.token, WARTOSCI.sesjaMs / 1000) });
  }

  /** Wynik lotu kursanta. Konto wyłącznie z sesji; nagłówek z kontem strony służy tylko do odmowy (inne konto w tej przeglądarce). */
  function zapiszLot(req, res, konto, tresc) {
    if (!konto) throw new BladZadania(401, 'Wymagane logowanie.');
    if (konto.rola !== 'kursant') throw new BladZadania(403, 'Brak dostępu.');
    if (req.headers['x-dronsym-konto'] !== konto.id) throw new BladZadania(412, 'Zalogowane jest inne konto.');
    const wpis = zJson(tresc);
    const w = poprawnyWpis(wpis) ? baza.zapiszLot(konto.id, wpis) : { stan: 'nieprawidłowy' };
    dziennik(`Wynik lotu: ${konto.nazwa}, ${w.stan}`);
    if (w.stan === 'nieprawidłowy') throw new BladZadania(400, 'Nieprawidłowe żądanie.');
    if (w.stan === 'odrzucony') throw new BladZadania(409, 'Wynik nie pasuje do zajęć.');
    if (w.stan === 'limit') throw new BladZadania(507, 'Za dużo wyników na tym koncie.');
    json(req, res, { zmiana: w.zmiana });
  }

  /** Wyniki dla instruktora (rola sprawdzona wcześniej – przedrostek /instruktor/); null – to nie jest adres wyników. */
  function wynikiDla(sciezka, parametry) {
    const id = (nazwa) => {
      const v = parametry.get(nazwa);
      if (v !== null && !WZOR_ID.test(v)) throw new BladZadania(400, 'Nieprawidłowe żądanie.');
      return v;
    };
    const jest = (dane) => {
      if (dane === null) throw new BladZadania(404, 'Nie ma takich wyników.');
      return dane;
    };
    if (sciezka === '/instruktor/wyniki') return jest(baza.wyniki(id('zajecia')));
    if (sciezka === '/instruktor/loty') {
      const zajecia = id('zajecia');
      const konto = parametry.get('konto');
      if (zajecia === null || !KURSANCI.some((k) => k.id === konto)) throw new BladZadania(400, 'Nieprawidłowe żądanie.');
      return { loty: baza.lotyKursanta(zajecia, konto) };
    }
    if (sciezka === '/instruktor/lot') return { lot: jest(baza.lot(id('id') ?? '')) };
    return null;
  }

  function get(req, res, sciezka, parametry) {
    if (sciezka === '/zdrowie') return json(req, res, { dziala: true });
    const konto = baza.sesja(tokenZ(req));
    const przekieruj = (cel) => odpowiedz(req, res, 303, '', { Location: cel });
    if (!PUBLICZNE.has(sciezka)) {
      if (!konto) {
        if (sciezka in STRONY) return przekieruj('/logowanie');
        throw new BladZadania(401, 'Wymagane logowanie.');
      }
      if (tylkoInstruktor(sciezka) && konto.rola !== 'instruktor') throw new BladZadania(403, 'Brak dostępu.');
    } else if (sciezka === '/logowanie' && konto) return przekieruj(startowa(konto));
    if (sciezka === '/konto') return json(req, res, { nazwa: konto.nazwa, rola: konto.rola });
    // dla każdego zalogowanego: stan grupy oraz identyfikator i rola własnego konta (instruktora blokady nie dotyczą)
    if (sciezka === '/zajecia') {
      const { otwarte, id, tryb, wskazowkiZablokowane } = baza.zajecia();
      return json(req, res, { otwarte, id, tryb, wskazowkiZablokowane, rola: konto.rola, konto: konto.id });
    }
    if (sciezka === '/instruktor/dane') return json(req, res, { kursanci: baza.stanKursantow(), zajecia: baza.zajecia() });
    const wyniki = wynikiDla(sciezka, parametry);
    if (wyniki) return json(req, res, wyniki);

    const p = pliki.get(sciezka);
    if (!p) throw new BladZadania(404, 'Nie ma takiej strony.');
    // HTML bez zapisu; pozostałe pliki – zapis tylko z ponownym sprawdzeniem na serwerze (wymaga sesji)
    const html = p.typ.startsWith('text/html');
    const naglowki = { 'Content-Type': p.typ, ...(html ? {} : { 'Cache-Control': 'private, no-cache', ETag: p.etag }) };
    if (!html && req.headers['if-none-match'] === p.etag) return odpowiedz(req, res, 304, '', naglowki);
    return odpowiedz(req, res, 200, p.tresc, naglowki);
  }

  const serwer = createServer({ requestTimeout: WARTOSCI.zadanieMs, headersTimeout: WARTOSCI.zadanieMs }, async (req, res) => {
    try {
      const [sciezka] = req.url.split('?', 1);
      if (req.method === 'POST') await post(req, res, sciezka);
      else if (req.method === 'GET' || req.method === 'HEAD') get(req, res, sciezka, new URLSearchParams(req.url.slice(sciezka.length)));
      else throw new BladZadania(405, 'Niedozwolona metoda.');
    } catch (e) {
      const znany = e instanceof BladZadania;
      if (!znany) dziennik(`Błąd serwera: ${e?.name ?? 'nieznany'} ${e?.code ?? ''}`.trim()); // bez treści komunikatu i adresu
      if (res.headersSent) {
        res.destroy();
        return;
      }
      const dodatkowe = znany && e.status === 405 ? { Allow: 'GET, HEAD, POST' } : {};
      if (req.method === 'POST' && !req.complete) dodatkowe.Connection = 'close'; // nieodebrana reszta treści
      odpowiedz(req, res, znany ? e.status : 500, znany ? e.message : 'Błąd serwera.', dodatkowe);
      req.resume();
    }
  });
  return serwer;
}

/** Zamknięcie: bez nowych połączeń, chwila na dokończenie odpowiedzi, potem rozłączenie pozostałych. */
export function zamknijSerwer(serwer) {
  return new Promise((resolve) => {
    const t = setTimeout(() => serwer.closeAllConnections(), WARTOSCI.zamkniecieMs);
    serwer.close(() => {
      clearTimeout(t);
      resolve();
    });
    serwer.closeIdleConnections();
  });
}
