// Strona logowania paczki kursowej. Teksty robocze – docs/wiedza/komunikaty.md, „Logowanie i paczka kursowa”.
const $ = (id) => document.getElementById(id);
const ODMOWA = 'Nie udało się zalogować. Sprawdź konto i kod lub hasło. Po kilku błędnych próbach odczekaj minutę.';
const BRAK_SERWERA = 'Serwer nie przyjął żądania. Sprawdź adres strony i połączenie, potem spróbuj ponownie.';

$('logowanie').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('blad').textContent = '';
  $('zaloguj').disabled = true;
  try {
    const res = await fetch('/logowanie', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ konto: $('konto').value, sekret: $('sekret').value }),
    });
    if (res.ok) {
      location.replace((await res.json()).cel);
      return;
    }
    $('blad').textContent = res.status === 401 ? ODMOWA : BRAK_SERWERA;
  } catch {
    $('blad').textContent = BRAK_SERWERA;
  }
  $('zaloguj').disabled = false;
  $('sekret').value = '';
  $('sekret').focus();
});
