// Strona instruktora: stan zajęć (otwarcie, zamknięcie, blokada wskazówek), lista kursantów z informacją o ważnej sesji
// i wylogowanie. Pokazywany jest tylko stan z odpowiedzi serwera. Teksty robocze – docs/wiedza/komunikaty.md.
const ODSWIEZANIE_MS = 15000; // wartość przyjęta
const NIEUDANA_ZMIANA = 'Nie udało się zmienić stanu zajęć. Spróbuj ponownie.';
const $ = (id) => document.getElementById(id);

const CZAS = new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

let zajecia = null; // ostatni stan z serwera
let wyslane = 0; // numer żądania; starsza odpowiedź nie nadpisuje nowszej
let pokazane = 0;
let trwaZmiana = false;

function pokazZajecia(nr, z) {
  if (nr < pokazane) return;
  pokazane = nr;
  zajecia = z;
  $('zajecia-stan').textContent = z.otwarte ? 'Zajęcia otwarte' : 'Zajęcia zamknięte';
  $('zajecia-stan').className = z.otwarte ? 'ok' : 'muted';
  $('zajecia-godziny').textContent = z.otwarte
    ? `od ${CZAS.format(z.otwarteOd)}, zamkną się same ${CZAS.format(z.zamkniecieO)}`
    : '';
  $('zajecia-przycisk').textContent = z.otwarte ? 'Zamknij zajęcia' : 'Otwórz zajęcia';
  $('wskazowki-stan').textContent = z.wskazowkiZablokowane ? 'Wskazówki: zablokowane' : 'Wskazówki: dozwolone';
  $('wskazowki-przycisk').textContent = z.wskazowkiZablokowane ? 'Dozwól wskazówki' : 'Zablokuj wskazówki';
  $('zajecia').hidden = false;
}

/** true – sesja wygasła albo w tej przeglądarce zalogował się kursant (strona przechodzi do logowania). */
function bezDostepu(res) {
  if (res.status !== 401 && res.status !== 403) return false;
  location.replace('/logowanie');
  return true;
}

async function odswiez() {
  const nr = ++wyslane;
  try {
    const res = await fetch('/instruktor/dane');
    if (bezDostepu(res)) return;
    if (!res.ok) throw new Error(String(res.status));
    const { kursanci, zajecia: z } = await res.json();
    pokazZajecia(nr, z);
    $('kursanci').replaceChildren(...kursanci.map(({ nazwa, sesja }) => {
      const li = document.createElement('li');
      const stan = document.createElement('span');
      stan.textContent = sesja ? 'zalogowany' : 'niezalogowany';
      stan.className = sesja ? 'ok' : 'muted';
      li.append(nazwa, stan);
      return li;
    }));
    $('blad').textContent = '';
  } catch {
    $('blad').textContent = 'Brak połączenia z serwerem – lista może być nieaktualna.';
  }
}

async function zmien(akcja) {
  if (trwaZmiana) return; // przycisku nie wyłączamy – fokus klawiatury zostaje na nim
  trwaZmiana = true;
  $('blad-zajec').textContent = '';
  const nr = ++wyslane;
  try {
    const res = await fetch('/instruktor/zajecia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ akcja }),
    });
    if (bezDostepu(res)) return;
    if (!res.ok) throw new Error(String(res.status));
    pokazZajecia(nr, (await res.json()).zajecia);
  } catch {
    $('blad-zajec').textContent = NIEUDANA_ZMIANA;
  } finally {
    trwaZmiana = false;
  }
}

$('zajecia-przycisk').addEventListener('click', () => zmien(zajecia.otwarte ? 'zamknij' : 'otworz'));
$('wskazowki-przycisk').addEventListener('click', () => zmien(zajecia.wskazowkiZablokowane ? 'odblokuj-wskazowki' : 'zablokuj-wskazowki'));

$('wyloguj').addEventListener('click', async () => {
  try {
    const res = await fetch('/wyloguj', { method: 'POST' });
    if (!res.ok) throw new Error(String(res.status));
    location.replace('/logowanie');
  } catch {
    $('blad').textContent = 'Nie udało się wylogować. Spróbuj ponownie.';
  }
});

odswiez();
setInterval(odswiez, ODSWIEZANIE_MS);
