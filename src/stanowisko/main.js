// Strona „Sprawdź stanowisko” (paczka kursowa, adres /stanowisko). Etap 1a: wynik tylko na stronie, bez wysyłania.
import { rozpoznajSrodowisko } from './srodowisko.js';
import { Stanowisko } from './stanowisko.js';
import { Widok } from './widok.js';

const stanowisko = new Stanowisko(rozpoznajSrodowisko({
  userAgentData: navigator.userAgentData,
  userAgent: navigator.userAgent,
  platform: navigator.platform,
  maxTouchPoints: navigator.maxTouchPoints,
  serial: 'serial' in navigator,
  bezpieczny: isSecureContext,
}));
new Widok(stanowisko);

// podgląd wyniku w konsoli – ten sam obiekt wyśle etap 1b
window.__stanowisko = { wynik: () => stanowisko.wynik(Date.now()) };
