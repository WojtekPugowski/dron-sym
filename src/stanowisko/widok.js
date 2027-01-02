// Widok strony „Sprawdź stanowisko”: zdarzenia, pilot USB, dźwięk i pomiar → logika (stanowisko.js, kontroler.js) → DOM.
import { Calibration, MODE2 } from '../input/calibration.js';
import { RCN1WebSerial } from '../input/rcn1-webserial.js';
import { portHint, releasePort } from '../input/source.js';
import { DroneSound, soundLoad, DEFAULT_VOLUME } from '../sim/sound.js';
import { KROKI, stanPolaczenia } from './kontroler.js';
import { PROGI } from './progi.js';
import { NAZWY_KROKOW, NAZWY_OSI, POZYCJE, PRZYCZYNY, STANY, SYSTEMY, TEKSTY, wstaw } from './teksty.js';

const $ = (id) => document.getElementById(id);
const liczba = (x) => x.toFixed(1).replace('.', ',');

/** Zmiana tylko przy innym tekście – czytnik ekranu nie powtarza komunikatów. */
function tekst(el, t) {
  if (el.textContent !== t) el.textContent = t;
}
function stan(el, s, opis = STANY[s]) {
  el.dataset.stan = s;
  tekst(el, opis);
}
function lista(el, teksty) {
  if (el.dataset.klucz === teksty.join('|')) return;
  el.dataset.klucz = teksty.join('|');
  el.replaceChildren(...teksty.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
}

export class Widok {
  /** @param {import('./stanowisko.js').Stanowisko} s */
  constructor(s) {
    this.s = s;
    this.rc = new RCN1WebSerial({ calibration: new Calibration({ storage: null }) }); // zawsze wartości domyślne
    this.dzwiek = new DroneSound();
    this.infoDzwieku = '';
    this.infoPomiaru = '';
    this.komunikat = null; // jednorazowy komunikat o połączeniu zamiast zwykłego stanu
    this.zaplanowane = false;
    $('port').textContent = portHint(navigator.userAgentData?.platform ?? navigator.platform);
    $('sterownik').hidden = s.a.srodowisko.system !== 'windows';
    this.pozycjeKrokow = KROKI.map(({ id }) => {
      const li = document.createElement('li');
      const znak = document.createElement('span');
      li.append(NAZWY_KROKOW[id], znak);
      $('kroki').append(li);
      return znak;
    });
    this.#czescA();
    this.#czescB();
    this.#konto();
    this.rysuj();
  }

  async #konto() {
    try {
      const res = await fetch('/konto');
      if (res.ok) $('konto').textContent = (await res.json()).nazwa;
    } catch {
      /* brak nazwy nie przeszkadza w sprawdzaniu */
    }
  }

  // ---------- część A ----------
  #czescA() {
    const { a } = this.s;
    const szerokosc = () => {
      a.szerokoscPx = innerWidth;
      this.rysuj();
    };
    addEventListener('resize', szerokosc);
    a.szerokoscPx = innerWidth;

    $('dzwiek-start').addEventListener('click', () => this.#graj());
    for (const [id, odpowiedz] of [['dzwiek-tak', 'slysze'], ['dzwiek-nie', 'nie-slysze']]) {
      $(id).addEventListener('click', () => {
        a.dzwiek = odpowiedz;
        this.infoDzwieku = odpowiedz === 'slysze' ? TEKSTY.dzwiekSlychac : PRZYCZYNY['brak-dzwieku'];
        $('dzwiek-start').focus(); // przyciski odpowiedzi znikają
        $('dzwiek-tak').hidden = $('dzwiek-nie').hidden = true;
        this.rysuj();
      });
    }

    $('pomiar-start').addEventListener('click', () => this.#zmierz());
    for (const r of document.querySelectorAll('input[name="sterownik"]')) {
      r.addEventListener('change', () => {
        a.sterownik = r.value;
        this.rysuj();
      });
    }
  }

  #graj() {
    const { a } = this.s;
    const d = this.dzwiek;
    d.unlock();
    if (d.failed || !d.graph) {
      a.dzwiek = 'niedostepny';
      this.infoDzwieku = PRZYCZYNY['dzwiek-niedostepny'];
      this.rysuj();
      return;
    }
    a.dzwiek = null;
    this.infoDzwieku = TEKSTY.dzwiekGra;
    $('dzwiek-start').disabled = true;
    $('dzwiek-tak').hidden = $('dzwiek-nie').hidden = true;
    d.update({ rpm: 1, load: soundLoad({ airborne: true }), volume: DEFAULT_VOLUME });
    setTimeout(() => {
      d.update({ rpm: 0, load: 0, volume: 0 });
      this.infoDzwieku = TEKSTY.dzwiekPytanie;
      $('dzwiek-start').disabled = false;
      $('dzwiek-tak').hidden = $('dzwiek-nie').hidden = false;
      if (document.activeElement === document.body) $('dzwiek-tak').focus(); // wyłączony przycisk zgubił fokus
      this.rysuj();
    }, PROGI.dzwiekMs);
    this.rysuj();
  }

  async #zmierz() {
    const { a } = this.s;
    const main = $('stanowisko');
    a.plynnosc = null;
    this.infoPomiaru = TEKSTY.pomiarLadowanie;
    $('pomiar-start').disabled = true;
    this.rysuj();

    const klawisz = (e) => e.code === 'Escape' && $('pomiar-przerwij').click();
    const koniec = (w) => {
      removeEventListener('keydown', klawisz);
      $('pomiar').hidden = true;
      main.inert = false;
      document.body.classList.remove('w-pomiarze');
      $('pomiar-start').disabled = false;
      $('pomiar-start').focus();
      if (w.klS !== undefined) {
        a.plynnosc = w;
        this.infoPomiaru = `${wstaw(TEKSTY.pomiarWynik, { KLS: liczba(w.klS), MS: liczba(w.p95Ms) })}${w.stan === 'do-poprawy' ? ` ${PRZYCZYNY['malo-klatek']}` : ''}`;
      } else if (w.blad === 'brak-webgl') {
        a.plynnosc = w;
        this.infoPomiaru = PRZYCZYNY['brak-webgl'];
      } else {
        this.infoPomiaru = { tlo: TEKSTY.pomiarTlo, przerwany: TEKSTY.pomiarPrzerwany, scena: TEKSTY.pomiarBlad }[w.blad];
      }
      this.rysuj();
    };

    let uruchomPomiar;
    try {
      ({ uruchomPomiar } = await import('./scena.js'));
    } catch {
      koniec({ blad: 'scena' });
      return;
    }
    $('pomiar-tekst').textContent = TEKSTY.pomiarTrwa;
    $('pomiar').hidden = false;
    document.body.classList.add('w-pomiarze');
    main.inert = true;
    $('pomiar-przerwij').focus();
    const przerwij = uruchomPomiar($('pomiar'), koniec);
    $('pomiar-przerwij').onclick = przerwij;
    if (!$('pomiar').hidden) addEventListener('keydown', klawisz);
  }

  // ---------- część B ----------
  #czescB() {
    const { b } = this.s;
    const { rc } = this;
    rc.addEventListener('state', () => {
      b.ustawPolaczenie(stanPolaczenia(rc));
      if (rc.state === 'connecting' || rc.connected) this.komunikat = null;
      this.zaplanuj();
    });
    rc.addEventListener('sticks', (e) => {
      b.ustawPolaczenie(stanPolaczenia(rc));
      b.probka(e.detail.raw, performance.now());
      this.zaplanuj();
    });
    setInterval(() => {
      if (document.hidden) return;
      b.tik(performance.now());
      this.zaplanuj();
    }, 500);
    document.addEventListener('visibilitychange', () => !document.hidden && b.wznow(performance.now()));

    $('polacz').addEventListener('click', async () => {
      this.komunikat = null;
      try {
        await rc.requestAndConnect();
      } catch (e) {
        // nieudane otwarcie portu ma własny stan ('error'); anulowane okno nie zmienia połączenia
        if (e?.name === 'NotFoundError') this.komunikat = TEKSTY.anulowany;
        else if (rc.state !== 'error') this.komunikat = TEKSTY.blad;
      }
      this.rysuj();
    });
    $('inny').addEventListener('click', async () => {
      this.s.innyKontroler();
      this.#odznaczOdpowiedz();
      await releasePort(rc);
      b.ustawPolaczenie(stanPolaczenia(rc));
      this.komunikat = TEKSTY.innyKontroler;
      $('polacz').focus();
      this.rysuj();
    });
    const przycisk = (id, akcja) => $(id).addEventListener('click', () => {
      akcja();
      this.rysuj();
      if ($(id).hidden) ($('nie-dziala').hidden ? $('od-nowa') : $('nie-dziala')).focus();
    });
    przycisk('nie-dziala', () => b.nieDziala());
    przycisk('dokoncz', () => b.dokoncz());
    przycisk('od-nowa', () => {
      b.zacznijOdNowa();
      this.#odznaczOdpowiedz();
    });
    for (const r of document.querySelectorAll('input[name="opoznienie"]')) {
      r.addEventListener('change', () => {
        b.odpowiedz(r.value);
        this.rysuj();
      });
    }

    // wyjście ze strony: najpierw zwolniony port, żeby symulator mógł go otworzyć
    $('powrot').addEventListener('click', async (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // nowa karta – ta strona zostaje
      e.preventDefault();
      await releasePort(rc);
      location.assign('/');
    });
    addEventListener('pagehide', () => releasePort(rc));
  }

  #odznaczOdpowiedz() {
    for (const r of document.querySelectorAll('input[name="opoznienie"]')) r.checked = false;
  }

  /** Najwyżej jedno rysowanie na klatkę (ramki drążków przychodzą ok. 19 razy na sekundę). */
  zaplanuj() {
    if (this.zaplanowane) return;
    this.zaplanowane = true;
    requestAnimationFrame(() => {
      this.zaplanowane = false;
      this.rysuj();
    });
  }

  rysuj() {
    const oceny = this.s.ocen();
    this.#rysujA(oceny.a);
    this.#rysujB(oceny.b);
  }

  #rysujA(ocena) {
    const { a } = this.s;
    const { pozycje, srodowisko } = a;
    stan($('a-stan'), ocena.stan);
    tekst($('a-zostalo'), ocena.brakuje.length ? wstaw(TEKSTY.doSprawdzenia, { LISTA: ocena.brakuje.map((id) => POZYCJE[id]).join(', ') }) : '');
    lista($('a-przyczyny'), ocena.przyczyny.map((p) => PRZYCZYNY[p]));
    for (const [id, p] of Object.entries(pozycje)) stan($(`stan-${id}`), p.stan);
    const nazwa = srodowisko.przegladarka === 'inna' ? TEKSTY.przegladarkaInna : srodowisko.przegladarka;
    const opis = wstaw(TEKSTY.przegladarka, { SYSTEM: SYSTEMY[srodowisko.system], PRZEGLADARKA: `${nazwa}${srodowisko.wersja === null ? '' : ` ${srodowisko.wersja}`}` });
    tekst($('przegladarka-opis'), `${opis}. ${PRZYCZYNY[pozycje.przegladarka.przyczyna] ?? ''}`.trim());
    tekst($('okno-opis'), wstaw(TEKSTY.okno, { N: a.szerokoscPx, MIN: PROGI.oknoMinPx }));
    tekst($('dzwiek-info'), this.infoDzwieku);
    tekst($('pomiar-info'), this.infoPomiaru);
    tekst($('sterownik-info'), a.sterownikPotwierdzony ? TEKSTY.sterownikPotwierdzony : '');
  }

  #rysujB(ocena) {
    const { b } = this.s;
    const { rc } = this;
    stan($('b-stan'), ocena.stan);
    const wToku = b.nr > 0 || b.polaczenie === 'ok';
    tekst($('b-zostalo'), !wToku ? '' : !b.koniec ? TEKSTY.doZrobieniaB : b.opoznienie ? '' : TEKSTY.doOdpowiedzi);
    lista($('b-przyczyny'), ocena.przyczyny.map((p) => PRZYCZYNY[p]));

    $('polacz').disabled = !RCN1WebSerial.supported || (rc.state === 'connecting' && !rc.auto);
    $('inny').disabled = !RCN1WebSerial.supported;
    tekst($('polaczenie-info'), RCN1WebSerial.supported ? this.komunikat ?? TEKSTY[b.polaczenie] : PRZYCZYNY['brak-web-serial']);

    tekst($('krok'), this.#instrukcja());
    tekst($('uwaga'), this.#uwaga());
    $('nie-dziala').hidden = !b.trwa;
    $('dokoncz').hidden = !(b.wstrzymany && b.polaczenie === 'ok');
    $('od-nowa').hidden = b.nr === 0;
    $('opoznienie').disabled = b.polaczenie !== 'ok' && !b.koniec;
    KROKI.forEach(({ id }, i) => {
      const k = b.kroki[id];
      const teraz = i === b.nr && b.trwa;
      stan(this.pozycjeKrokow[i], k?.stan ?? (teraz ? 'teraz' : 'nie-sprawdzono'), k ? STANY[k.stan] : teraz ? TEKSTY.krokTeraz : '—');
    });

    const v = b.polozenie;
    $('podglad').classList.toggle('bez-danych', v === null);
    const punkt = (id, x, y) => {
      $(id).style.setProperty('--x', x);
      $(id).style.setProperty('--y', y);
    };
    punkt('punkt-lewy', v?.[MODE2.yaw] ?? 0, v?.[MODE2.throttle] ?? 0);
    punkt('punkt-prawy', v?.[MODE2.roll] ?? 0, v?.[MODE2.pitch] ?? 0);
    punkt('punkt-kolko', 0, v?.[MODE2.gimbal] ?? 0);
  }

  #instrukcja() {
    const { b } = this.s;
    if (b.koniec) return TEKSTY.krokKoniec;
    if (b.wstrzymany) return TEKSTY.krokWstrzymany;
    if (!b.trwa) return TEKSTY.krokCzeka;
    if (b.powrot) return TEKSTY.krokPowrot;
    if (b.krok.id === 'srodek') return TEKSTY.krokSrodek;
    if (b.krok.id === 'kolko') return b.konce.min || b.konce.max ? TEKSTY.krokKolkoPol : TEKSTY.krokKolko;
    return wstaw(TEKSTY.krokKierunek, { KROK: NAZWY_KROKOW[b.krok.id] });
  }

  #uwaga() {
    const { b } = this.s;
    if (!b.trwa || !b.wykryto.length) return '';
    if (b.krok.id === 'srodek') return wstaw(TEKSTY.pozaSrodkiem, { LISTA: b.wykryto.map((os) => NAZWY_OSI[os]).join(', ') });
    return wstaw(TEKSTY.wykryto, { WYKRYTO: NAZWY_KROKOW[b.wykryto[0]] });
  }
}
