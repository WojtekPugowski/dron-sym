// Konta, kody, sesje i stan zajęć (node:sqlite). W bazie tylko skróty: kody i hasła – scrypt z osobną solą, tokeny sesji – SHA-256
// (token ma 256 bitów losowych, więc powolny skrót nie jest potrzebny). Bez danych osobowych (decyzja z 01.01.2027).
import { closeSync, mkdirSync, openSync } from 'node:fs';
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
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

export class Baza {
  /** @param {string} katalog @param {{ teraz?: () => number, koszt?: object }} [o] – zegar i koszt scrypt podmieniane w testach */
  constructor(katalog, { teraz = Date.now, koszt = WARTOSCI.scrypt } = {}) {
    this.teraz = teraz;
    this.koszt = koszt;
    mkdirSync(katalog, { recursive: true, mode: 0o700 });
    const plik = join(katalog, 'kurs.sqlite');
    closeSync(openSync(plik, 'a', 0o600)); // prawa tylko dla właściciela; pliki -wal i -shm przejmują je z tego pliku
    this.db = new DatabaseSync(plik);
    // busy_timeout: narzędzie kont i serwer mogą działać jednocześnie
    this.db.exec(`
      PRAGMA busy_timeout = 5000;
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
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
      -- jeden wiersz; zamkniecie_o = 0 – zajęcia zamknięte ręcznie. Dodawane także do starszej bazy (konta bez zmian).
      CREATE TABLE IF NOT EXISTS zajecia (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        otwarte_od INTEGER NOT NULL DEFAULT 0,
        zamkniecie_o INTEGER NOT NULL DEFAULT 0,
        blokada_wskazowek INTEGER NOT NULL DEFAULT 0
      ) STRICT;
      INSERT OR IGNORE INTO zajecia (id) VALUES (1);
    `);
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

  /**
   * Stan zajęć całej grupy. Samoczynne zamknięcie liczone przy odczycie (bez zegara w tle).
   * @returns {{ otwarte: boolean, otwarteOd: number|null, zamkniecieO: number|null, wskazowkiZablokowane: boolean }}
   */
  zajecia() {
    const w = this.db.prepare('SELECT otwarte_od, zamkniecie_o, blokada_wskazowek FROM zajecia WHERE id = 1').get();
    const otwarte = this.teraz() < w.zamkniecie_o;
    return {
      otwarte,
      otwarteOd: otwarte ? w.otwarte_od : null,
      zamkniecieO: otwarte ? w.zamkniecie_o : null,
      wskazowkiZablokowane: w.blokada_wskazowek === 1,
    };
  }

  /** Otwarcie; przy otwartych zajęciach bez zmian (godziny zostają). */
  otworzZajecia() {
    const t = this.teraz();
    this.db.prepare('UPDATE zajecia SET otwarte_od = ?, zamkniecie_o = ? WHERE id = 1 AND zamkniecie_o <= ?').run(t, t + WARTOSCI.zajeciaMs, t);
  }

  zamknijZajecia() {
    this.db.prepare('UPDATE zajecia SET otwarte_od = 0, zamkniecie_o = 0 WHERE id = 1').run();
  }

  /** Blokada wskazówek – niezależna od otwarcia zajęć, zostaje do zmiany. */
  ustawBlokadeWskazowek(zablokowane) {
    this.db.prepare('UPDATE zajecia SET blokada_wskazowek = ? WHERE id = 1').run(zablokowane ? 1 : 0);
  }

  /** Lista kursantów dla instruktora: nazwa i czy konto ma ważną sesję. */
  stanKursantow() {
    const z = new Set(this.db.prepare('SELECT DISTINCT konto FROM sesje WHERE wygasa > ?').all(this.teraz()).map((w) => w.konto));
    return KURSANCI.map((k) => ({ nazwa: k.nazwa, sesja: z.has(k.id) }));
  }
}
