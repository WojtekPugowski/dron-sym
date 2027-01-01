// Uruchomienie serwera kursowego: npm run serwer (zmienne środowiskowe – server/konfiguracja.js, README.md).
import { Baza } from './baza.js';
import { konfiguracja } from './konfiguracja.js';
import { utworzSerwer, wczytajPaczke, zamknijSerwer } from './serwer.js';

let baza;
try {
  const k = konfiguracja();
  const pliki = wczytajPaczke(k.katalogPaczki); // najpierw paczka: bez niej nie powstaje katalog danych
  baza = new Baza(k.katalogDanych);
  const serwer = utworzSerwer({ baza, adresPubliczny: k.adresPubliczny, pliki });
  if (!baza.saKonta()) console.warn('Brak kont – utwórz je poleceniem: npm run konta -- utworz');
  const { protocol, hostname } = new URL(k.adresPubliczny);
  if (protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
    console.warn('Uwaga: adres publiczny bez HTTPS – kody i hasła idą przez sieć jawnie, a pilot USB nie zadziała.');
  }
  serwer.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? `Port ${k.port} jest zajęty – zmień DRONSYM_PORT.` : `Nie udało się uruchomić serwera (${e.code}).`);
    baza.zamknij();
    process.exit(1);
  });
  serwer.listen(k.port, k.nasluch, () => console.log(`Serwer działa: ${k.adresPubliczny} (nasłuch: ${k.nasluch}, port ${k.port}). Zatrzymanie: Ctrl+C`));

  let zamykanie = false;
  const koniec = async () => {
    if (zamykanie) return;
    zamykanie = true;
    await zamknijSerwer(serwer);
    baza.zamknij();
    console.log('Serwer zatrzymany.');
    process.exit(0);
  };
  process.on('SIGTERM', koniec);
  process.on('SIGINT', koniec);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
