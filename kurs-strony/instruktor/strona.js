// Strona instruktora: lista kursantów z informacją o ważnej sesji i wylogowanie. Teksty robocze – docs/wiedza/komunikaty.md.
const ODSWIEZANIE_MS = 15000; // wartość przyjęta
const $ = (id) => document.getElementById(id);

async function odswiez() {
  try {
    const res = await fetch('/instruktor/dane');
    if (res.status === 401 || res.status === 403) {
      location.replace('/logowanie'); // sesja wygasła albo w tej przeglądarce zalogował się kursant
      return;
    }
    if (!res.ok) throw new Error(String(res.status));
    const { kursanci } = await res.json();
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
