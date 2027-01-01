// Strona instruktora: tryb i stan zajęć, blokada wskazówek, kursanci oraz – w trybie „Szkolenie z wynikami” – wyniki lotów
// (zajęcia → kursant → lot → tabela miar). Pokazywany jest tylko stan z odpowiedzi serwera. Dane od kursantów wyłącznie
// przez textContent. Nazwy i tabela – z tego samego źródła co symulator (pliki dokładane w buildzie, vite.kurs.config.js).
// Teksty robocze – docs/wiedza/komunikaty.md.
import { WYNIK_TEKSTY, resultStatus, resultTable, fmt } from './wynik-tabela.js';

const ODSWIEZANIE_MS = 15000; // wartość przyjęta
const NIEUDANA_ZMIANA = 'Nie udało się zmienić stanu zajęć. Spróbuj ponownie.';
const BRAK_WYNIKOW = 'Brak połączenia z serwerem – wyniki mogą być nieaktualne.';
const OPISY_TRYBU = {
  wyniki: 'Loty kursantów są zapisywane i widoczne tutaj.',
  trenazer: 'Kursanci latają bez zapisywania wyników.',
};
const BRAK = '—';
const $ = (id) => document.getElementById(id);
const el = (tag, text = '', props = {}) => Object.assign(document.createElement(tag), { textContent: text, ...props });
const takNie = (v) => (v === null ? BRAK : v ? WYNIK_TEKSTY.tak : WYNIK_TEKSTY.nie);

const CZAS = new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

let zajecia = null; // ostatni stan z serwera
let wyslane = 0; // numer żądania; starsza odpowiedź nie nadpisuje nowszej
let pokazane = 0;
let trwaZmiana = false;
let sesje = []; // kursanci: [{ id, nazwa, sesja }]

let slownik = null;
let wybraneZajecia = null; // null – najnowsze
let wyniki = null; // ostatnie podsumowanie
let kursant = null; // wybrany kursant (identyfikator)
let lot = null; // wybrany lot (identyfikator)
let wyslaneWyniki = 0;

const nazwa = (dzial, id) => (Object.hasOwn(slownik[dzial], id) ? slownik[dzial][id] : id);
function nazwaCwiczenia({ cwiczenie, wariant }) {
  if (cwiczenie === null) return slownik.lotSwobodny;
  const c = nazwa('cwiczenia', cwiczenie);
  return c === cwiczenie ? cwiczenie : [c.nazwa, wariant === null ? null : c.warianty[wariant] ?? wariant].filter(Boolean).join(' – ');
}

/** Nowe wiersze zamiast starych; fokus klawiatury zostaje na elemencie z tym samym data-id. */
function podmien(rodzic, dzieci) {
  const id = rodzic.contains(document.activeElement) ? document.activeElement.dataset.id : undefined;
  rodzic.replaceChildren(...dzieci);
  if (id !== undefined) [...rodzic.querySelectorAll('[data-id]')].find((x) => x.dataset.id === id)?.focus();
}

// ---------- zajęcia i tryb ----------
function pokazZajecia(nr, z) {
  if (nr < pokazane) return;
  pokazane = nr;
  const innyTryb = zajecia?.tryb !== z.tryb;
  const noweZajecia = zajecia !== null && z.id !== null && zajecia.id !== z.id;
  zajecia = z;
  for (const r of document.getElementsByName('tryb')) r.checked = r.value === z.tryb;
  $('tryb').disabled = z.otwarte;
  $('tryb-opis').textContent = z.otwarte ? `${OPISY_TRYBU[z.tryb]} Tryb można zmienić po zamknięciu zajęć.` : OPISY_TRYBU[z.tryb];
  $('zajecia-stan').textContent = z.otwarte ? 'Zajęcia otwarte' : 'Zajęcia zamknięte';
  $('zajecia-stan').className = z.otwarte ? 'ok' : 'muted';
  $('zajecia-godziny').textContent = z.otwarte
    ? `od ${CZAS.format(z.otwarteOd)}, zamkną się same ${CZAS.format(z.zamkniecieO)}`
    : '';
  $('zajecia-przycisk').textContent = z.otwarte ? 'Zamknij zajęcia' : 'Otwórz zajęcia';
  $('wskazowki-stan').textContent = z.wskazowkiZablokowane ? 'Wskazówki: zablokowane' : 'Wskazówki: dozwolone';
  $('wskazowki-przycisk').textContent = z.wskazowkiZablokowane ? 'Dozwól wskazówki' : 'Zablokuj wskazówki';
  $('zajecia').hidden = false;
  $('wyniki').hidden = z.tryb !== 'wyniki';
  if (innyTryb) pokazKursantow();
  if (innyTryb || noweZajecia) {
    wybraneZajecia = null; // po otwarciu nowych zajęć – znowu najnowsze
    odswiezWyniki();
  }
}

/** true – sesja wygasła albo w tej przeglądarce zalogował się kursant (strona przechodzi do logowania). */
function bezDostepu(res) {
  if (res.status !== 401 && res.status !== 403) return false;
  location.replace('/logowanie');
  return true;
}

/** Odczyt JSON; undefined – strona przechodzi do logowania. Inna odpowiedź niż 200 – wyjątek. */
async function odczyt(adres) {
  const res = await fetch(adres);
  if (bezDostepu(res)) return undefined;
  if (!res.ok) throw Object.assign(new Error(String(res.status)), { status: res.status });
  return res.json();
}

async function odswiez() {
  const nr = ++wyslane;
  try {
    const dane = await odczyt('/instruktor/dane');
    if (!dane) return;
    sesje = dane.kursanci;
    pokazZajecia(nr, dane.zajecia);
    pokazKursantow();
    $('blad').textContent = '';
  } catch {
    $('blad').textContent = 'Brak połączenia z serwerem – lista może być nieaktualna.';
  }
}

async function zmien(akcja, tryb) {
  if (trwaZmiana) return; // przycisku nie wyłączamy – fokus klawiatury zostaje na nim
  trwaZmiana = true;
  $('blad-zajec').textContent = '';
  const nr = ++wyslane;
  try {
    const res = await fetch('/instruktor/zajecia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ akcja, tryb }),
    });
    if (bezDostepu(res)) return;
    if (!res.ok) throw new Error(String(res.status));
    pokazZajecia(nr, (await res.json()).zajecia);
  } catch {
    $('blad-zajec').textContent = NIEUDANA_ZMIANA;
    odswiez(); // np. zajęcia otwarte w innej karcie
  } finally {
    trwaZmiana = false;
  }
}

// ---------- kursanci ----------
function pokazKursantow() {
  const zWynikami = zajecia?.tryb === 'wyniki';
  podmien($('kursanci'), sesje.map(({ id, nazwa: n, sesja }) => {
    const stan = el('span', sesja ? 'zalogowany' : 'niezalogowany', { className: sesja ? 'ok' : 'muted' });
    const wiersz = el(zWynikami ? 'button' : 'div', '', { className: 'wiersz' });
    wiersz.append(el('span', n), stan);
    if (zWynikami) {
      const p = wyniki?.kursanci.find((k) => k.id === id);
      const loty = !p ? BRAK : p.loty === 0 ? 'Brak lotów' : `Loty: ${p.loty}, ostatni ${CZAS.format(p.ostatni)}`;
      wiersz.append(el('span', loty, { className: 'loty muted' }));
      wiersz.type = 'button';
      wiersz.dataset.id = id;
      wiersz.setAttribute('aria-pressed', String(id === kursant));
      wiersz.classList.toggle('wybrany', id === kursant);
      wiersz.addEventListener('click', () => {
        kursant = id;
        lot = null;
        pokazKursantow();
        odswiezWyniki();
      });
    }
    const li = el('li');
    li.append(wiersz);
    return li;
  }));
}

// ---------- wyniki ----------
function pokazListeZajec() {
  const lista = $('lista-zajec');
  const opcje = wyniki.zajecia.map((z) => `${z.id}|${z.zamkniete}`).join();
  if (lista.dataset.opcje !== opcje) { // bez przebudowy rozwiniętej listy co 15 s
    lista.dataset.opcje = opcje;
    lista.replaceChildren(...wyniki.zajecia.map((z) => new Option(z.id === zajecia?.id ? `${CZAS.format(z.otwarteOd)} (trwają)` : CZAS.formatRange(z.otwarteOd, z.zamkniete), z.id)));
  }
  lista.value = wyniki.wybrane ?? '';
  $('wybor-zajec').hidden = wyniki.zajecia.length === 0;
}

function pokazLoty(loty) {
  const k = wyniki.kursanci.find((x) => x.id === kursant);
  $('wyniki-info').textContent = wyniki.zajecia.length === 0 ? 'Nie było jeszcze zajęć z wynikami.'
    : !k ? 'Wybierz kursanta, aby zobaczyć jego loty.'
      : loty.length === 0 ? `${k.nazwa} – brak lotów w tych zajęciach.` : '';
  $('loty-ramka').hidden = loty.length === 0;
  if (loty.length === 0) return;
  $('loty-tytul').textContent = `${k.nazwa} – loty od najnowszego`;
  podmien($('loty-lista'), loty.map((l) => {
    const tr = el('tr');
    const wybor = el('button', CZAS.format(l.start), { type: 'button' });
    wybor.dataset.id = l.id;
    wybor.setAttribute('aria-pressed', String(l.id === lot));
    const td = el('td');
    td.append(wybor);
    tr.append(
      td,
      el('td', nazwaCwiczenia(l)),
      el('td', l.tor === null ? BRAK : l.tor === 'ukonczony' ? 'ukończony' : 'niepełny'),
      el('td', takNie(l.rozbicie)),
      el('td', takNie(l.wskazowki)),
      el('td', nazwa('kontrolery', l.kontroler)),
    );
    tr.classList.toggle('wybrany', l.id === lot);
    tr.addEventListener('click', () => { // także Enter i spacja na przycisku
      lot = l.id;
      odswiezWyniki();
    });
    return tr;
  }));
}

/** Czas lotu „M:SS” jak na ekranie lotu. */
const minuty = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function pokazLot(l) {
  $('lot').hidden = l === null;
  if (l === null) return;
  const k = wyniki.kursanci.find((x) => x.id === l.konto);
  $('lot-tytul').textContent = `${k?.nazwa ?? l.konto} – ${nazwaCwiczenia(l)}`;
  const rozbicie = l.rozbicie === null ? WYNIK_TEKSTY.nie : `${WYNIK_TEKSTY.tak} (${l.rozbicie.obiekt ?? nazwa('rozbicie', l.rozbicie.przyczyna)})`;
  $('lot-dane').replaceChildren(...[
    ['Początek i koniec', CZAS.formatRange(l.start, l.koniec)],
    ['Czas lotu', minuty(l.czasLotuS)],
    ['Liczba startów', String(l.starty)],
    ['Kategoria', nazwa('kategorie', l.kategoria)],
    ['Profil', nazwa('profile', l.profil)],
    ['Kontroler', nazwa('kontrolery', l.kontroler)],
    ['Wskazówki', takNie(l.wskazowki)],
    ['Rozbicie', rozbicie],
    ['Koniec sesji', l.przyczynaKonca === null ? BRAK : nazwa('przyczynyKonca', l.przyczynaKonca)],
  ].map(([t, d]) => {
    const div = el('div');
    div.append(el('dt', t), el('dd', d));
    return div;
  }));
  const { miary } = l;
  $('lot-uwaga').textContent = l.cwiczenie === null ? 'Lot swobodny – bez oceny.' : WYNIK_TEKSTY.wskazowka;
  $('lot-stan').textContent = l.cwiczenie === null ? '' : miary === null ? 'Miary niedostępne.' : `${resultStatus(miary)} Wersja miar: ${fmt(l.wersjaMiar, 0)}.`;
  $('lot-miary').replaceChildren(...(miary === null ? [] : [resultTable(miary)]));
}

/** Podsumowanie, lista lotów i wybrany lot – jednym przebiegiem; nowszy przebieg unieważnia starszy. */
async function odswiezWyniki() {
  const nr = ++wyslaneWyniki;
  if (zajecia?.tryb !== 'wyniki') {
    kursant = lot = wyniki = null;
    for (const id of ['loty-lista', 'lot-dane', 'lot-miary', 'lista-zajec']) $(id).replaceChildren();
    delete $('lista-zajec').dataset.opcje;
    for (const id of ['lot', 'loty-ramka']) $(id).hidden = true;
    $('blad-wynikow').textContent = '';
    return;
  }
  try {
    slownik ??= await odczyt('/instruktor/slownik.json');
    const w = await odczyt(`/instruktor/wyniki${wybraneZajecia ? `?zajecia=${encodeURIComponent(wybraneZajecia)}` : ''}`);
    if (!w || nr !== wyslaneWyniki) return;
    const loty = w.wybrane && kursant ? (await odczyt(`/instruktor/loty?zajecia=${encodeURIComponent(w.wybrane)}&konto=${encodeURIComponent(kursant)}`))?.loty : [];
    if (!loty || nr !== wyslaneWyniki) return;
    if (!loty.some((l) => l.id === lot)) lot = null; // inne zajęcia albo inny kursant
    const szczegoly = lot === null ? null : (await odczyt(`/instruktor/lot?id=${encodeURIComponent(lot)}`))?.lot;
    if (szczegoly === undefined || nr !== wyslaneWyniki) return;
    wyniki = w;
    pokazListeZajec();
    pokazKursantow();
    pokazLoty(loty);
    pokazLot(szczegoly);
    $('blad-wynikow').textContent = '';
  } catch {
    if (nr === wyslaneWyniki) $('blad-wynikow').textContent = BRAK_WYNIKOW;
  }
}

for (const r of document.getElementsByName('tryb')) {
  r.addEventListener('change', async () => {
    await zmien('tryb', r.value);
    for (const x of document.getElementsByName('tryb')) x.checked = x.value === zajecia.tryb; // odmowa albo zmiana w toku – stan serwera
  });
}
// otwarcie z trybem, który widać na ekranie – także gdy w innej karcie wybrano inny
$('zajecia-przycisk').addEventListener('click', () => (zajecia.otwarte ? zmien('zamknij') : zmien('otworz', zajecia.tryb)));
$('wskazowki-przycisk').addEventListener('click', () => zmien(zajecia.wskazowkiZablokowane ? 'odblokuj-wskazowki' : 'zablokuj-wskazowki'));
$('lista-zajec').addEventListener('change', (e) => {
  // najnowsze = bez przypięcia, żeby po otwarciu kolejnych zajęć lista przeszła na nie sama
  wybraneZajecia = e.target.value === wyniki?.zajecia[0]?.id ? null : e.target.value;
  odswiezWyniki();
});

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
setInterval(() => {
  odswiez();
  odswiezWyniki();
}, ODSWIEZANIE_MS);
