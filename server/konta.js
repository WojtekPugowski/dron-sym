// Narzędzie kont (uruchamia Wojtek w terminalu): npm run konta -- POLECENIE
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { Baza, KURSANCI } from './baza.js';
import { konfiguracja } from './konfiguracja.js';

const POMOC = `Użycie: npm run konta -- POLECENIE
  utworz              tworzy konta „Kursant 1”…„Kursant 5” i „Instruktor”, wyświetla kody kursantów
  haslo-instruktora   ustawia hasło instruktora (wpisywane bez wyświetlania, dwa razy)
  nowe-kody           nowe kody wszystkich kursantów
  nowy-kod NUMER      nowy kod jednego kursanta (1–5)
Kod jest wyświetlany tylko raz. Zmiana kodu lub hasła kończy sesje tego konta.`;

/** Pyta bez wyświetlania wpisywanych znaków; zwraca odpowiedzi w kolejności pytań. */
export async function zapytajUkrycie(pytania, { wejscie = process.stdin, wyjscie = process.stdout } = {}) {
  if (!wejscie.isTTY) throw new Error('Hasło można wpisać tylko w terminalu.');
  const cisza = new Writable({ write: (_c, _k, gotowe) => gotowe() }); // readline wypisuje znaki tutaj, czyli nigdzie
  const rl = createInterface({ input: wejscie, output: cisza, terminal: true, historySize: 0 });
  try {
    const odpowiedzi = [];
    for (const pytanie of pytania) {
      wyjscie.write(pytanie);
      odpowiedzi.push(await new Promise((resolve, reject) => {
        rl.once('close', () => reject(new Error('Przerwano – hasło bez zmian.'))); // Ctrl+C, Ctrl+D
        rl.question('', resolve);
      }));
      wyjscie.write('\n');
    }
    return odpowiedzi;
  } finally {
    rl.close();
  }
}

/** @param {string[]} argumenty @param {{ baza: Baza, pisz?: Function, zapytaj?: Function }} o */
export async function wykonaj(argumenty, { baza, pisz = console.log, zapytaj = zapytajUkrycie }) {
  const [polecenie, numer, ...reszta] = argumenty;
  const pokazKody = (kody) => {
    pisz('Kody kursantów – zapisz teraz, nie będą pokazane ponownie:');
    for (const { nazwa, kod } of kody) pisz(`  ${nazwa}: ${kod.slice(0, 4)}-${kod.slice(4)}`);
  };
  if (reszta.length || (numer !== undefined && polecenie !== 'nowy-kod')) throw new Error(POMOC);
  if (['nowe-kody', 'nowy-kod', 'haslo-instruktora'].includes(polecenie) && !baza.saKonta()) {
    throw new Error('Najpierw utwórz konta: npm run konta -- utworz');
  }
  switch (polecenie) {
    case 'utworz':
      pokazKody(await baza.utworzKonta());
      pisz('Teraz ustaw hasło instruktora: npm run konta -- haslo-instruktora');
      return;
    case 'nowe-kody':
      pokazKody(await baza.nowyKodDla(KURSANCI));
      return;
    case 'nowy-kod': {
      const k = KURSANCI.find((x) => x.id === `kursant-${numer}`);
      if (!k) throw new Error('Podaj numer kursanta od 1 do 5, np.: npm run konta -- nowy-kod 3');
      pokazKody(await baza.nowyKodDla([k]));
      return;
    }
    case 'haslo-instruktora': {
      const [a, b] = await zapytaj(['Nowe hasło instruktora (co najmniej 12 znaków): ', 'Powtórz hasło: ']);
      if (a !== b) throw new Error('Hasła są różne – hasło bez zmian.');
      await baza.ustawHaslo(a);
      pisz('Hasło instruktora ustawione.');
      return;
    }
    default:
      throw new Error(POMOC);
  }
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  let baza;
  try {
    const argumenty = process.argv.slice(2);
    if (!argumenty.length) throw new Error(POMOC); // sama pomoc nie tworzy katalogu danych
    baza = new Baza(konfiguracja().katalogDanych);
    await wykonaj(argumenty, { baza });
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  } finally {
    baza?.zamknij();
  }
}
