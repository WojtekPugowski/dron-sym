// Konta, kody, sesje, zajęcia i wyniki lotów (node:sqlite). W bazie tylko skróty: kody i hasła – scrypt z osobną solą, tokeny sesji – SHA-256
// (token ma 256 bitów losowych, więc powolny skrót nie jest potrzebny). Bez danych osobowych (decyzja z 01.01.2027).
import { closeSync, mkdirSync, openSync } from 'node:fs';
import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { DatabaseSync } from 'node:sqlite';
import { WARTOSCI } from './konfiguracja.js';

const scryptAsync = promisify(scrypt);

export const KONTA = Object.freeze([
  ...[1, 2, 3, 4, 5].map((n) => Object.freeze({ id: `kursant-${n}`, nazwa: `Kursant ${n}`, rola: 'kursant' })),
  Object.freeze({ id: 'instruktor', nazwa: 'Instruktor', rola: 'instruktor' }),
]);
export const KURSANCI = KONTA.filter((k) => k.rola === 'kursant');
const kontoOf = (id) => KONTA.find((k) => k.id === id) ?? null;

/** Znaki kodu: cyfry i wielkie litery bez 0/O, 1/I/L. */
export const ZNAKI_KODU = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const nowyKod = () => Array.from({ length: WARTOSCI.kodZnakow }, () => ZNAKI_KODU[randomInt(ZNAKI_KODU.length)]).join('');

/** Kod kursanta: bez rozróżniania wielkości liter, odstępy i łączniki pomijane. Hasło instruktora – dosłownie (NFC). */
export function normalizuj(rola, sekret) {
  return rola === 'kursant' ? sekret.toUpperCase().replace(/[\s-]/g, '') : sekret.normalize('NFC');
}

const parametry = ({ N, r, p }) => ({ N, r, p, maxmem: 128 * N * r * 2 });

export async function skrotSekretu(rola, sekret, { N, r, p } = WARTOSCI.scrypt) {
  const sol = randomBytes(16);
  const h = await scryptAsync(normalizuj(rola, sekret), sol, 32, parametry({ N, r, p }));
  return ['scrypt', N, r, p, sol.toString('base64url'), h.toString('base64url')].join('$');
}

async function zgodnySekret(rola, sekret, zapis) {
  const [, N, r, p, sol, oczekiwany] = zapis.split('$');
  const wzor = Buffer.from(oczekiwany, 'base64url');
  const h = await scryptAsync(normalizuj(rola, sekret), Buffer.from(sol, 'base64url'), wzor.length, parametry({ N: +N, r: +r, p: +p }));
  return timingSafeEqual(h, wzor);
}

const skrotTokenu = (token) => createHash('sha256').update(token).digest('hex');

/** Tryby zajęć (decyzja z 01.01.2027): „Szkolenie z wynikami” i „Trenażer”. */
export const TRYBY = Object.freeze(['wyniki', 'trenazer']);

/**
 * Migracje schematu: pozycja n przenosi bazę z wersji n do n + 1 (PRAGMA user_version). Wersja 0 to nowa baza albo baza
 * sprzed numerowania: 76b2af3 (konta, sesje) i 72bf659 (także jednowierszowa tabela `zajecia`).
 */
const MIGRACJE = [
  (db) => {
    db.exec(`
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
      ) STRICT;
      -- jeden wiersz: wybór instruktora, niezależny od otwarcia zajęć
      CREATE TABLE ustawienia (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        tryb TEXT NOT NULL DEFAULT 'wyniki' CHECK (tryb IN ('wyniki', 'trenazer')),
        blokada_wskazowek INTEGER NOT NULL DEFAULT 0
      ) STRICT;
      INSERT INTO ustawienia (id) VALUES (1);
      -- zamkniete_o: zamknięcie ręczne; NULL – zajęcia trwają do zamkniecie_o albo zamknęły się wtedy same
      CREATE TABLE lista_zajec (
        id TEXT PRIMARY KEY,
        tryb TEXT NOT NULL CHECK (tryb IN ('wyniki', 'trenazer')),
        otwarte_od INTEGER NOT NULL,
        zamkniecie_o INTEGER NOT NULL,
        zamkniete_o INTEGER
      ) STRICT;
      -- dane: cały sprawdzony wpis (JSON); kolumny – to, po czym serwer szuka i co chroni
      CREATE TABLE loty (
        id TEXT PRIMARY KEY,
        konto TEXT NOT NULL REFERENCES konta(id),
        zajecia TEXT NOT NULL REFERENCES lista_zajec(id),
        start INTEGER NOT NULL,
        zmiana INTEGER NOT NULL,
        dane TEXT NOT NULL
      ) STRICT;
      CREATE INDEX loty_zajecia ON loty (zajecia, konto, start);
      CREATE INDEX loty_konto ON loty (konto);
    `);
    if (!db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'zajecia'").get()) return;
    const z = db.prepare('SELECT otwarte_od, zamkniecie_o, blokada_wskazowek FROM zajecia WHERE id = 1').get();
    if (z) {
      db.prepare('UPDATE ustawienia SET blokada_wskazowek = ?').run(z.blokada_wskazowek);
      // zamkniecie_o = 0 – zamknięte ręcznie, bez zapisanych godzin
      if (z.zamkniecie_o > 0) db.prepare("INSERT INTO lista_zajec (id, tryb, otwarte_od, zamkniecie_o) VALUES (?, 'wyniki', ?, ?)").run(randomUUID(), z.otwarte_od, z.zamkniecie_o);
    }
    db.exec('DROP TABLE zajecia');
  },
];
export const WERSJA_SCHEMATU = MIGRACJE.length;

export class Baza {
  /** @param {string} katalog @param {{ teraz?: () => number, koszt?: object }} [o] – zegar i koszt scrypt podmieniane w testach */
  constructor(katalog, { teraz = Date.now, koszt = WARTOSCI.scrypt } = {}) {
    this.teraz = teraz;
    this.koszt = koszt;
    mkdirSync(katalog, { recursive: true, mode: 0o700 });
    const plik = join(katalog, 'kurs.sqlite');
    closeSync(openSync(plik, 'a', 0o600)); // prawa tylko dla właściciela; pliki -wal i -shm przejmują je z tego pliku
    this.db = new DatabaseSync(plik);
    try {
      // busy_timeout: narzędzie kont i serwer mogą działać jednocześnie
      this.db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
      this.#migruj();
    } catch (e) {
      this.db.close();
      throw e;
    }
  }

  get wersjaSchematu() {
    return this.db.prepare('PRAGMA user_version').get().user_version;
  }

  /** Wszystkie brakujące migracje w jednej transakcji – po błędzie baza zostaje bez zmian. */
  #migruj() {
    if (this.wersjaSchematu === WERSJA_SCHEMATU) return;
    this.#transakcja(() => {
      const wersja = this.wersjaSchematu; // ponownie, już z blokadą zapisu – drugi proces mógł skończyć przed nami
      if (wersja > WERSJA_SCHEMATU) throw new Error(`Baza danych jest z nowszej wersji programu (schemat ${wersja}, obsługiwany ${WERSJA_SCHEMATU}).`);
      for (const m of MIGRACJE.slice(wersja)) m(this.db);
      this.db.exec(`PRAGMA user_version = ${WERSJA_SCHEMATU}`);
    });
  }

  zamknij() {
    if (this.db.isOpen) this.db.close();
  }

  #transakcja(f) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const w = f();
      this.db.exec('COMMIT');
      return w;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  saKonta() {
    return this.db.prepare('SELECT count(*) AS n FROM konta').get().n > 0;
  }

  /** Nowe skróty kont (wszystkie albo żaden); kończy sesje tych kont i zdejmuje blokadę. */
  ustawSkroty(wpisy) {
    this.#transakcja(() => {
      for (const [id, skrot] of wpisy) {
        const r = this.db.prepare('UPDATE konta SET skrot = ?, proby = 0, blokada_do = 0 WHERE id = ?').run(skrot, id);
        if (r.changes !== 1) throw new Error(`Brak konta „${id}” w bazie.`);
        this.db.prepare('DELETE FROM sesje WHERE konto = ?').run(id);
      }
    });
  }

  /** Nowe kody podanych kursantów; zwraca [{ nazwa, kod }] – jedyne miejsce, w którym kod jest jawny. */
  async nowyKodDla(konta) {
    const kody = konta.map((k) => ({ ...k, kod: nowyKod() }));
    const wpisy = await Promise.all(kody.map(async (k) => [k.id, await skrotSekretu(k.rola, k.kod, this.koszt)]));
    this.ustawSkroty(wpisy);
    return kody.map(({ nazwa, kod }) => ({ nazwa, kod }));
  }

  /** Tworzy komplet kont; kody kursantów od razu, instruktor bez hasła (nie zaloguje się do jego ustawienia). */
  async utworzKonta() {
    this.#transakcja(() => {
      if (this.saKonta()) throw new Error('Konta już istnieją. Nowe kody: „nowe-kody” albo „nowy-kod NUMER”.');
      for (const k of KONTA) this.db.prepare('INSERT INTO konta (id) VALUES (?)').run(k.id);
    });
    return this.nowyKodDla(KURSANCI);
  }

  async ustawHaslo(haslo) {
    if (!this.saKonta()) throw new Error('Najpierw utwórz konta (polecenie „utworz”).');
    const dlugosc = [...haslo.normalize('NFC')].length;
    if (dlugosc < WARTOSCI.hasloMinZnakow) throw new Error(`Hasło musi mieć co najmniej ${WARTOSCI.hasloMinZnakow} znaków.`);
    if (haslo.length > WARTOSCI.sekretMaxZnakow) throw new Error(`Hasło może mieć najwyżej ${WARTOSCI.sekretMaxZnakow} znaków.`);
    this.ustawSkroty([['instruktor', await skrotSekretu('instruktor', haslo, this.koszt)]]);
  }

  /**
   * Logowanie. Próba jest liczona PRZED obliczeniem skrótu, więc równoległe żądania nie omijają limitu.
   * @returns {Promise<{ token: string, konto: object }|null>} – null: każda przyczyna odmowy (jeden ogólny komunikat)
   */
  async zaloguj(id, sekret, poprzedniToken = null) {
    const konto = kontoOf(id);
    const w = konto && this.db.prepare('SELECT skrot, proby, blokada_do FROM konta WHERE id = ?').get(id);
    if (!w?.skrot || this.teraz() < w.blokada_do) return null;
    const proby = (w.blokada_do > 0 ? 0 : w.proby) + 1; // po końcu blokady liczenie od nowa
    const blokada = proby >= WARTOSCI.prob ? this.teraz() + WARTOSCI.blokadaMs : 0;
    this.db.prepare('UPDATE konta SET proby = ?, blokada_do = ? WHERE id = ?').run(proby, blokada, id);
    if (!(await zgodnySekret(konto.rola, sekret, w.skrot))) return null;

    const token = randomBytes(32).toString('base64url');
    const ok = this.#transakcja(() => {
      // kod zmieniony w trakcie obliczeń – logowanie starym kodem nieważne
      const r = this.db.prepare('UPDATE konta SET proby = 0, blokada_do = 0 WHERE id = ? AND skrot = ?').run(id, w.skrot);
      if (r.changes !== 1) return false;
      this.db.prepare('DELETE FROM sesje WHERE wygasa <= ?').run(this.teraz());
      if (konto.rola === 'kursant') this.db.prepare('DELETE FROM sesje WHERE konto = ?').run(id);
      if (poprzedniToken) this.wyloguj(poprzedniToken); // to samo okno przeglądarki – stara sesja zastąpiona
      this.db.prepare('INSERT INTO sesje (token_skrot, konto, wygasa) VALUES (?, ?, ?)').run(skrotTokenu(token), id, this.teraz() + WARTOSCI.sesjaMs);
      return true;
    });
    return ok ? { token, konto } : null;
  }

  /** Konto ważnej sesji albo null. */
  sesja(token) {
    if (!token) return null;
    const w = this.db.prepare('SELECT konto FROM sesje WHERE token_skrot = ? AND wygasa > ?').get(skrotTokenu(token), this.teraz());
    return w ? kontoOf(w.konto) : null;
  }

  wyloguj(token) {
    this.db.prepare('DELETE FROM sesje WHERE token_skrot = ?').run(skrotTokenu(token));
  }

  #trwajace() {
    return this.db.prepare('SELECT id, tryb, otwarte_od, zamkniecie_o FROM lista_zajec WHERE zamkniete_o IS NULL AND zamkniecie_o > ?').get(this.teraz()) ?? null;
  }

  /**
   * Stan zajęć całej grupy. Samoczynne zamknięcie liczone przy odczycie (bez zegara w tle). `tryb` – trwających zajęć,
   * a przy zamkniętych: wybrany na następne.
   * @returns {{ otwarte: boolean, id: string|null, tryb: string, otwarteOd: number|null, zamkniecieO: number|null, wskazowkiZablokowane: boolean }}
   */
  zajecia() {
    const u = this.db.prepare('SELECT tryb, blokada_wskazowek FROM ustawienia').get();
    const z = this.#trwajace();
    return {
      otwarte: z !== null,
      id: z?.id ?? null,
      tryb: z?.tryb ?? u.tryb,
      otwarteOd: z?.otwarte_od ?? null,
      zamkniecieO: z?.zamkniecie_o ?? null,
      wskazowkiZablokowane: u.blokada_wskazowek === 1,
    };
  }

  /** Tryb następnych zajęć, zapamiętany. false – zajęcia są otwarte w innym trybie (bez zmiany). */
  ustawTryb(tryb) {
    return this.#transakcja(() => {
      const z = this.#trwajace();
      if (z) return z.tryb === tryb;
      this.db.prepare('UPDATE ustawienia SET tryb = ?').run(tryb);
      return true;
    });
  }

  /**
   * Otwarcie w trybie `tryb` (domyślnie ostatnio wybranym). Przy otwartych zajęciach bez zmian (godziny zostają);
   * false – są otwarte w innym trybie niż żądany.
   */
  otworzZajecia(tryb = null) {
    return this.#transakcja(() => {
      const z = this.#trwajace();
      if (z) return tryb === null || z.tryb === tryb;
      if (tryb !== null) this.db.prepare('UPDATE ustawienia SET tryb = ?').run(tryb);
      const t = this.teraz();
      this.db.prepare('INSERT INTO lista_zajec (id, tryb, otwarte_od, zamkniecie_o) SELECT ?, tryb, ?, ? FROM ustawienia').run(randomUUID(), t, t + WARTOSCI.zajeciaMs);
      return true;
    });
  }

  zamknijZajecia() {
    const t = this.teraz();
    this.db.prepare('UPDATE lista_zajec SET zamkniete_o = ? WHERE zamkniete_o IS NULL AND zamkniecie_o > ?').run(t, t);
  }

  /** Blokada wskazówek – niezależna od otwarcia zajęć, zostaje do zmiany. */
  ustawBlokadeWskazowek(zablokowane) {
    this.db.prepare('UPDATE ustawienia SET blokada_wskazowek = ?').run(zablokowane ? 1 : 0);
  }

  /** Lista kursantów dla instruktora: nazwa i czy konto ma ważną sesję. */
  stanKursantow() {
    const z = new Set(this.db.prepare('SELECT DISTINCT konto FROM sesje WHERE wygasa > ?').all(this.teraz()).map((w) => w.konto));
    return KURSANCI.map((k) => ({ id: k.id, nazwa: k.nazwa, sesja: z.has(k.id) }));
  }

  /**
   * Zapis sprawdzonego wpisu (server/wpis.js) na konto z sesji. Powtórzona albo starsza zmiana nic nie zmienia.
   * @returns {{ stan: 'zapisany', zmiana: number } | { stan: 'odrzucony' | 'limit' }} – `zmiana`: numer, który jest w bazie;
   *   „odrzucony”: nieznane zajęcia, trenażer, cudzy wpis albo przeniesienie wpisu do innych zajęć
   */
  zapiszLot(konto, wpis) {
    return this.#transakcja(() => {
      const byl = this.db.prepare('SELECT konto, zajecia, zmiana FROM loty WHERE id = ?').get(wpis.id);
      if (byl && (byl.konto !== konto || byl.zajecia !== wpis.zajecia)) return { stan: 'odrzucony' };
      if (byl && byl.zmiana >= wpis.zmiana) return { stan: 'zapisany', zmiana: byl.zmiana };
      const dane = JSON.stringify(wpis);
      if (byl) {
        this.db.prepare('UPDATE loty SET start = ?, zmiana = ?, dane = ? WHERE id = ?').run(wpis.start, wpis.zmiana, dane, wpis.id);
      } else {
        if (this.db.prepare('SELECT tryb FROM lista_zajec WHERE id = ?').get(wpis.zajecia)?.tryb !== 'wyniki') return { stan: 'odrzucony' };
        if (this.db.prepare('SELECT count(*) AS n FROM loty WHERE konto = ?').get(konto).n >= WARTOSCI.lotowNaKonto) return { stan: 'limit' };
        this.db.prepare('INSERT INTO loty (id, konto, zajecia, start, zmiana, dane) VALUES (?, ?, ?, ?, ?, ?)').run(wpis.id, konto, wpis.zajecia, wpis.start, wpis.zmiana, dane);
      }
      return { stan: 'zapisany', zmiana: wpis.zmiana };
    });
  }

  /**
   * Podsumowanie dla instruktora: zajęcia z wynikami od najnowszych i kursanci wybranych zajęć (null – najnowsze).
   * @returns {object|null} null – nie ma takich zajęć z wynikami
   */
  wyniki(idZajec = null) {
    const zajecia = this.db.prepare(`SELECT id, otwarte_od AS otwarteOd, coalesce(zamkniete_o, zamkniecie_o) AS zamkniete
      FROM lista_zajec WHERE tryb = 'wyniki' ORDER BY otwarte_od DESC, rowid DESC`).all();
    const wybrane = idZajec ?? zajecia[0]?.id ?? null;
    if (wybrane !== null && !zajecia.some((z) => z.id === wybrane)) return null;
    const loty = new Map(this.db.prepare('SELECT konto, count(*) AS n, max(start) AS ostatni FROM loty WHERE zajecia = ? GROUP BY konto').all(wybrane).map((w) => [w.konto, w]));
    return {
      zajecia: zajecia.map((z) => ({ ...z })),
      wybrane,
      kursanci: KURSANCI.map((k) => ({ id: k.id, nazwa: k.nazwa, loty: loty.get(k.id)?.n ?? 0, ostatni: loty.get(k.id)?.ostatni ?? null })),
    };
  }

  /** Loty kursanta w zajęciach od najnowszego – tylko pola listy. */
  lotyKursanta(idZajec, konto) {
    return this.db.prepare('SELECT dane FROM loty WHERE zajecia = ? AND konto = ? ORDER BY start DESC, rowid DESC').all(idZajec, konto).map(({ dane }) => {
      const { id, zmiana, start, cwiczenie, wariant, miary, rozbicie, wskazowki, kontroler } = JSON.parse(dane);
      return { id, zmiana, start, cwiczenie, wariant, tor: miary?.tor ?? null, rozbicie: rozbicie !== null, wskazowki, kontroler };
    });
  }

  /** Cały wpis z kontem albo null. */
  lot(id) {
    const w = this.db.prepare('SELECT konto, dane FROM loty WHERE id = ?').get(id);
    return w ? { konto: w.konto, ...JSON.parse(w.dane) } : null;
  }
}
