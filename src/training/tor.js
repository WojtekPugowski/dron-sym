// Tor zadany ćwiczeń 1–9 (P17 etap 4; plan §e, §f; decyzje z 05.12.2026). Bez DOM, poza SIM_PATHS.
//
// - Tor to ciąg elementów (odcinek, łuk) z parametrem długości s [m]; przebiegi (oba kierunki w ćw. 6–8, dwa przeloty
//   w ćw. 9) to osobne tory jednego ćwiczenia. Położenia pachołków – conePositions (jedna funkcja dla kolizji, sceny,
//   schematu i oceny); kształt toru i liczby – z cwiczenia.json (ILUSTRACYJNE), w kodzie brak liczb merytorycznych.
// - Układ: x – wschód, z – południe (północ = −z). Kurs / namiar: 0° = północ, 90° = wschód (jak flightModel.js).
//   Łuk opisuje środek, promień, namiar punktu początkowego (od środka) i kąt zakreślenia: + zgodnie z ruchem wskazówek
//   zegara (patrząc z góry), − przeciwnie. Pełny okrąg – cztery ćwiartki (rzut jednoznaczny przy punkcie startu).
// - Rzut położenia (`rzut`) na jeden element: punkt najbliższy, parametr wzdłuż elementu bez przycięcia (`u`, do wykrycia
//   minięcia końca) i z przycięciem (`t`), odległość pozioma, kurs styczny. Wybór elementu (bieżący albo następny) –
//   w ocena.js.
// - Arytmetyka jak w scenariuszach: + − × ÷, Math.sqrt/abs/floor/min/max i dmath (Chrome = Node). Bez `%` i bez **.
import { sin, cos, atan2 } from '../sim/core/dmath.js';
import { conePositions } from '../sim/terrain.js';

const PI = Math.PI;
const RAD = PI / 180;
const DEG = 180 / PI;

/** Kąt [°] w przedziale [0, 360). */
export const wrap360 = (d) => d - 360 * Math.floor(d / 360);
/** Różnica kątów a − b [°] w przedziale [−180, 180). */
export const diffDeg = (a, b) => wrap360(a - b + 180) - 180;
/** Namiar [°] wektora (dx – na wschód, dz – na południe). */
export const bearingDeg = (dx, dz) => wrap360(atan2(dx, 0 - dz) * DEG);
const bearingRad = (dx, dz) => atan2(dx, 0 - dz);
const hyp = (a, b) => Math.sqrt(a * a + b * b);

// ---------- elementy ----------

function odcinek(ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const L = hyp(dx, dz);
  if (!(L > 0)) throw new Error('Tor: odcinek o zerowej długości');
  return { typ: 'odcinek', ax, az, bx, bz, ux: dx / L, uz: dz / L, L, kurs: bearingDeg(dx, dz) };
}

/** Łuk: środek (cx, cz), promień r, namiar początku th0 [rad], kąt zakreślenia sweep [rad] (+ zgodnie z zegarem). */
function luk(cx, cz, r, th0, sweep, extra = {}) {
  if (!(r > 0) || sweep === 0) throw new Error('Tor: łuk o zerowym promieniu albo kącie');
  const dir = sweep > 0 ? 1 : -1;
  const S = Math.abs(sweep);
  return { typ: 'luk', cx, cz, r, th0, dir, S, L: S * r, ...extra };
}

const lukPunkt = (e, t) => {
  const th = e.th0 + e.dir * (t / e.r);
  return { x: e.cx + e.r * sin(th), z: e.cz - e.r * cos(th), th };
};

/** Punkt elementu w odległości t [m] od jego początku (0 ≤ t ≤ L). */
export function punktElementu(e, t) {
  if (e.typ === 'odcinek') return { x: e.ax + e.ux * t, z: e.az + e.uz * t };
  const p = lukPunkt(e, t);
  return { x: p.x, z: p.z };
}

/**
 * Rzut położenia (x, z) na element: { u – parametr bez przycięcia [m] (u > L: za końcem), t – przycięty do [0, L],
 * x, z – punkt rzutu, d – odległość pozioma [m], kurs – kurs styczny w punkcie rzutu [°] }.
 */
export function rzut(e, x, z) {
  if (e.typ === 'odcinek') {
    const u = (x - e.ax) * e.ux + (z - e.az) * e.uz;
    const t = Math.min(Math.max(u, 0), e.L);
    const px = e.ax + e.ux * t, pz = e.az + e.uz * t;
    return { u, t, x: px, z: pz, d: hyp(x - px, z - pz), kurs: e.kurs };
  }
  // łuk: kąt od początku w kierunku ruchu, sprowadzony tak, by punkty poza łukiem trafiały do bliższego końca
  const b = bearingRad(x - e.cx, z - e.cz);
  const lo = 0 - (2 * PI - e.S) / 2;
  let rel = e.dir * (b - e.th0);
  rel -= 2 * PI * Math.floor((rel - lo) / (2 * PI));
  const u = rel * e.r;
  const t = Math.min(Math.max(u, 0), e.L);
  const p = lukPunkt(e, t);
  return { u, t, x: p.x, z: p.z, d: hyp(x - p.x, z - p.z), kurs: wrap360(p.th * DEG + e.dir * 90) };
}

// ---------- budowa torów ----------

function polozenia(coneData) {
  const m = new Map(conePositions(coneData).map((p) => [p.id, p]));
  return (id) => {
    const p = m.get(id);
    if (!p) throw new Error(`Tor: brak pachołka ${id}`);
    return p;
  };
}

const kierunekZnak = (k) => {
  if (k === 'zgodnie') return 1;
  if (k === 'przeciwnie') return -1;
  throw new Error(`Tor: nieznany kierunek „${k}” (zgodnie / przeciwnie)`);
};

/** Pełny okrąg wokół (cx, cz) od namiaru th0, w kierunku dir – cztery ćwiartki. */
function okrag(cx, cz, r, th0, dir, extra) {
  const q = (PI / 2) * dir;
  return [0, 1, 2, 3].map((i) => luk(cx, cz, r, th0 + q * i, q, extra));
}

/** Tor z elementów: długości narastające s0 i długość całkowita. */
function zlozTor(elementy, inne) {
  let s = 0;
  const s0 = elementy.map((e) => {
    const v = s;
    s += e.L;
    return v;
  });
  const koniec = punktElementu(elementy[elementy.length - 1], elementy[elementy.length - 1].L);
  return { elementy, s0, dlugosc: s, start: punktElementu(elementy[0], 0), koniec, ...inne };
}

/** Łamana przez pachołki: narożniki wewnętrzne z położeniem s; punkty wysokości w pachołkach. */
function lamana(ids, P) {
  const pts = ids.map(P);
  const el = pts.slice(1).map((b, i) => odcinek(pts[i].x, pts[i].z, b.x, b.z));
  const s = [0];
  for (const e of el) s.push(s[s.length - 1] + e.L);
  const naroznikiS = s.slice(1, -1);
  return zlozTor(el, {
    punktyWysokosci: ids.map((id, i) => ({ id, s: s[i] })),
    narozniki: ids.slice(1, -1).map((id, i) => ({ id, x: pts[i + 1].x, z: pts[i + 1].z, s: naroznikiS[i] })),
  });
}

/**
 * Wielobok zamknięty z łukami wewnętrznymi o promieniu r w każdym narożniku (ćw. 4): początek i koniec w środku łuku
 * pierwszego narożnika; punkty wysokości w środkach łuków („narożnik” = środek łuku, pyt. 19).
 */
function lamanaLuki(ids, r, P) {
  if (ids[0] !== ids[ids.length - 1]) throw new Error('Tor z łukami: wielobok musi być zamknięty');
  const v = ids.slice(0, -1).map(P);
  const n = v.length;
  const arcs = v.map((p, i) => {
    const a = v[i > 0 ? i - 1 : n - 1], b = v[i + 1 < n ? i + 1 : 0];
    const lin = hyp(p.x - a.x, p.z - a.z), lout = hyp(b.x - p.x, b.z - p.z);
    const ux = (p.x - a.x) / lin, uz = (p.z - a.z) / lin, vx = (b.x - p.x) / lout, vz = (b.z - p.z) / lout;
    const turn = diffDeg(bearingDeg(vx, vz), bearingDeg(ux, uz)); // + skręt w prawo (zgodnie z zegarem)
    const phi = Math.abs(turn) * RAD;
    const d = (r * sin(phi / 2)) / cos(phi / 2); // odległość punktu styczności od narożnika
    if (d * 2 > Math.min(lin, lout)) throw new Error(`Tor z łukami: promień ${r} m za duży przy ${ids[i]}`);
    const tinX = p.x - ux * d, tinZ = p.z - uz * d;
    const dir = turn > 0 ? 1 : -1;
    // normalna do kierunku wejścia w stronę skrętu: w prawo (dir +1) – (−uz, ux), w lewo – (uz, −ux)
    const cx = tinX + dir * (0 - uz) * r, cz = tinZ + dir * ux * r;
    return { id: ids[i], cx, cz, th0: bearingRad(tinX - cx, tinZ - cz), sweep: dir * phi };
  });
  const el = [];
  const half = (a, first) => luk(a.cx, a.cz, r, first ? a.th0 + a.sweep / 2 : a.th0, a.sweep / 2);
  const lukStart = (a) => lukPunkt({ ...a, r, dir: 1 }, 0); // punkt styczności wejściowej
  const lukEnd = (a) => {
    const th = a.th0 + a.sweep;
    return { x: a.cx + r * sin(th), z: a.cz - r * cos(th) };
  };
  el.push(half(arcs[0], true));
  const mids = [{ id: arcs[0].id, i: 0 }];
  for (let i = 1; i <= n; i++) {
    const prev = arcs[i - 1], cur = arcs[i < n ? i : 0];
    const a = lukEnd(prev), b = lukStart(cur);
    el.push(odcinek(a.x, a.z, b.x, b.z));
    if (i < n) {
      mids.push({ id: cur.id, i: el.length });
      el.push(luk(cur.cx, cur.cz, r, cur.th0, cur.sweep));
    } else {
      el.push(half(cur, false));
    }
  }
  const tor = zlozTor(el, { narozniki: [] });
  tor.punktyWysokosci = [
    { id: arcs[0].id, s: 0 },
    ...mids.slice(1).map((m) => ({ id: m.id, s: tor.s0[m.i] + el[m.i].L / 2 })),
    { id: arcs[0].id, s: tor.dlugosc },
  ];
  return tor;
}

/** Dwa okręgi styczne wokół pachołków a i b (ósemka, ćw. 5; dwa okręgi, ćw. 8): start w punkcie styczności. */
function dwaOkregi(a, b, r, dirA, dirB) {
  const dist = hyp(b.x - a.x, b.z - a.z);
  if (Math.abs(dist - 2 * r) > 1e-9 * Math.max(1, dist)) {
    throw new Error(`Tor: okręgi wokół ${a.id} i ${b.id} (promień ${r} m) nie są styczne – odległość pachołków ${dist} m`);
  }
  const ea = okrag(a.x, a.z, r, bearingRad(b.x - a.x, b.z - a.z), dirA, { pacholek: a.id });
  const eb = okrag(b.x, b.z, r, bearingRad(a.x - b.x, a.z - b.z), dirB, { pacholek: b.id });
  const tor = zlozTor([...ea, ...eb], { narozniki: [] });
  tor.przejscieS = ea.reduce((s, e) => s + e.L, 0);
  return tor;
}

/** Wysokość zadana (stała albo w pachołkach) z danych ćwiczenia i wariantu. */
export function wysokoscZadana(cwiczenie, wariant) {
  const w = cwiczenie.warianty.find((x) => x.id === wariant);
  const h = w?.wysokosc ?? cwiczenie.wysokosc;
  if (!h) throw new Error(`Ćwiczenie ${cwiczenie.id}: brak wysokości zadanej`);
  return h;
}

/** Profil wysokości toru: punkty (s, h) – stała wysokość albo liniowo między pachołkami z wysokością (decyzja 4). */
function profilWysokosci(tor, h) {
  if (typeof h.stalaM === 'number') return [{ s: 0, h: h.stalaM }, { s: tor.dlugosc, h: h.stalaM }];
  const pts = (tor.punktyWysokosci ?? []).filter((p) => typeof h.naPacholkachM?.[p.id] === 'number').map((p) => ({ s: p.s, h: h.naPacholkachM[p.id] }));
  if (pts.length < 2) throw new Error('Tor: za mało punktów z wysokością zadaną');
  return pts;
}

/** Wysokość zadana w punkcie s toru (liniowo między punktami; poza nimi – wartość skrajna). */
export function wysokoscW(profil, s) {
  if (s <= profil[0].s) return profil[0].h;
  for (let i = 1; i < profil.length; i++) {
    const a = profil[i - 1], b = profil[i];
    if (s <= b.s) return b.s > a.s ? a.h + ((b.h - a.h) * (s - a.s)) / (b.s - a.s) : b.h;
  }
  return profil[profil.length - 1].h;
}

/**
 * Tor zadany ćwiczenia: { przebiegi: [tor…], kurs: { regula, deg? }, zatrzymania, obrys: [{x, z}] K1–K4 }.
 * Tor przebiegu: elementy, s0, dlugosc, start, koniec, narozniki [{ id, x, z, s }], profil wysokości,
 * wylaczeniaKursu [[s0, s1]] – przedziały s bez oceny kursu.
 * @param {object} cwiczenie – wpis z cwiczenia.json
 * @param {string|null} wariant
 * @param {object} coneData – plik pachołków (OBJECT_FILES.szkoleniowy.data)
 */
export function budujTor(cwiczenie, wariant, coneData) {
  const d = cwiczenie.tor;
  if (!d) throw new Error(`Ćwiczenie ${cwiczenie.id}: brak toru zadanego`);
  const P = polozenia(coneData);
  const progi = cwiczenie.progi;
  let przebiegi;
  if (d.ksztalt === 'lamana') {
    przebiegi = Array.from({ length: d.przebiegi ?? 1 }, () => lamana(cwiczenie.kolejnoscPacholkow, P));
  } else if (d.ksztalt === 'lamana-luki') {
    przebiegi = [lamanaLuki(cwiczenie.kolejnoscPacholkow, d.promienLukuM, P)];
  } else if (d.ksztalt === 'okrag') {
    const c = P(d.pacholek);
    if (d.start !== 'najblizszy-pilotowi') throw new Error(`Tor: nieznany punkt startu „${d.start}”`);
    const th0 = bearingRad(0 - c.x, 0 - c.z); // H = (0, 0) – punkt startu, przy nim pilot
    przebiegi = d.kierunki.map((k) => zlozTor(okrag(c.x, c.z, d.promienM, th0, kierunekZnak(k), { pacholek: c.id }), { narozniki: [] }));
  } else if (d.ksztalt === 'dwa-okregi') {
    const [a, b] = d.pacholki.map(P);
    przebiegi = d.kierunki.map(([ka, kb]) => dwaOkregi(a, b, d.promienM, kierunekZnak(ka), kierunekZnak(kb)));
  } else {
    throw new Error(`Tor: nieznany kształt „${d.ksztalt}”`);
  }
  const h = wysokoscZadana(cwiczenie, wariant);
  const w = cwiczenie.warianty.find((x) => x.id === wariant);
  const kurs = { regula: d.kurs.regula, deg: w?.kursDeg ?? d.kurs.deg ?? null };
  if (kurs.regula === 'staly' && typeof kurs.deg !== 'number') throw new Error(`Ćwiczenie ${cwiczenie.id}: brak kursu stałego`);
  for (const t of przebiegi) {
    t.profil = profilWysokosci(t, h);
    t.wylaczeniaKursu = [];
    if (typeof progi.kursBezOcenyNaroznikM === 'number') {
      for (const n of t.narozniki) t.wylaczeniaKursu.push([n.s - progi.kursBezOcenyNaroznikM, n.s + progi.kursBezOcenyNaroznikM]);
    }
    if (typeof t.przejscieS === 'number' && typeof progi.kursBezOcenyM === 'number') {
      t.wylaczeniaKursu.push([t.przejscieS - progi.kursBezOcenyM, t.przejscieS + progi.kursBezOcenyM]);
    }
  }
  const obrys = ['K1', 'K2', 'K3', 'K4'].map(P).map((p) => ({ x: p.x, z: p.z }));
  return { przebiegi, kurs, zatrzymania: !!d.zatrzymaniaWNaroznikach, obrys };
}

/**
 * Odległość pozioma punktu od wielokąta wypukłego (obrys K1–K4): 0 wewnątrz i na brzegu, poza nim – do najbliższego boku.
 */
export function odlegloscPozaObrysem(obrys, x, z) {
  const n = obrys.length;
  let pos = 0, neg = 0, best = Infinity;
  for (let i = 0; i < n; i++) {
    const a = obrys[i], b = obrys[i + 1 < n ? i + 1 : 0];
    const ex = b.x - a.x, ez = b.z - a.z;
    const cr = ex * (z - a.z) - ez * (x - a.x);
    if (cr > 0) pos++;
    else if (cr < 0) neg++;
    const L2 = ex * ex + ez * ez;
    const t = Math.min(Math.max(((x - a.x) * ex + (z - a.z) * ez) / L2, 0), 1);
    best = Math.min(best, hyp(x - (a.x + ex * t), z - (a.z + ez * t)));
  }
  return pos === 0 || neg === 0 ? 0 : best;
}
