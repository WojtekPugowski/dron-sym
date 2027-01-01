// Ekran lotu (P12, część 1) – logika bez DOM: formatowanie liczb, kompas i kierunek do H, skala mapy placu, teksty
// stanu, czas lotu z kroków symulacji, panele (start, rozbicie, pierwsze uruchomienie), profil domyślny. Poza SIM_PATHS.
import { PROFILES, resolveProfile } from '../profiles.js';
import { TRAINING_AREA_ID } from '../training/cwiczenia.js';

/** Znak przed liczbą ujemną: minus U+2212 (decyzja z 31.12.2026, P12 część 2). */
export const MINUS = '−';

/** Liczba z jednym miejscem po przecinku, przecinek dziesiętny; bliska zeru – „0,0” (bez „–0,0”). */
export function formatNumber(v) {
  if (Math.abs(v) < 0.05) return '0,0';
  return v.toFixed(1).replace('.', ',').replace('-', MINUS);
}

/** Kąt w pełnych stopniach, np. „−10°”. */
export function formatDegrees(v) {
  const r = Math.round(v) || 0; // Math.round(−0,4) = −0
  return `${String(r).replace('-', MINUS)}°`;
}

/** Krotność z przecinkiem dziesiętnym, np. „2,0×”. */
export const formatZoom = (f) => `${f.toFixed(1).replace('.', ',')}×`;

/** Kurs trzycyfrowy, np. „007”; 359,6° → „000”. */
export const formatHeading = (deg) => String(((Math.round(deg) % 360) + 360) % 360).padStart(3, '0');

/** Czas lotu „m:ss” z liczby kroków symulacji (nie z zegara). */
export function formatFlightTime(ticks, hz) {
  const s = Math.floor(ticks / hz);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Czas lotu w krokach z dziennika: suma odcinków od `lot.start` do przyziemienia albo rozbicia (i trwający). */
export class FlightTimer {
  constructor() {
    this._reset(null);
  }

  _reset(log) {
    this.log = log;
    this.next = 0; // pierwsze nieprzeczytane zdarzenie
    this.start = null;
    this.done = 0;
  }

  /** @returns {number} kroki w powietrzu od początku sesji; nowy dziennik (nowa sesja) – od zera */
  ticks(log, tick) {
    if (log !== this.log) this._reset(log);
    for (; this.next < log.events.length; this.next++) {
      const e = log.events[this.next];
      if (e.type === 'lot.start') this.start = e.t;
      else if ((e.type === 'lot.przyziemienie' || e.type === 'lot.rozbicie') && this.start !== null) {
        this.done += e.t - this.start;
        this.start = null;
      }
    }
    return this.done + (this.start === null ? 0 : tick - this.start);
  }
}

/** Największe wychylenie znacznika „H” od środka kompasu (jednostki SVG) i jednostki na metr – ILUSTRACYJNE. */
export const HOME_MARKER = Object.freeze({ maxR: 26, perMeter: 1.1, hideBelowM: 1 });

/**
 * Znacznik punktu startu na kompasie. Środek kompasu = dron, góra = kierunek dziobu.
 * @param {number} x, z – położenie drona względem punktu startu (x – wschód, z – południe) [m]
 * @param {number} heading – kurs drona [°], 0 = północ
 * @returns {{ visible: boolean, bearing: number, x: number, y: number }} bearing – kierunek do H względem dziobu
 *   [0, 360); x, y – przesunięcie w SVG (y w dół)
 */
export function homeMarker(x, z, heading) {
  const d = Math.sqrt(x * x + z * z);
  const bearing = (((Math.atan2(-x, z) * 180) / Math.PI - heading) % 360 + 360) % 360;
  const r = Math.min(HOME_MARKER.maxR, d * HOME_MARKER.perMeter);
  const a = (bearing * Math.PI) / 180;
  return { visible: d >= HOME_MARKER.hideBelowM, bearing, x: Math.sin(a) * r, y: -Math.cos(a) * r };
}

/** Położenie znacznika na pasku [% od góry]: środek 50 %, `perUnit` procent na jednostkę, przycięte do paska. */
export const barTop = (value, perUnit) => Math.min(100, Math.max(0, 50 + value * perUnit));
/** Pasek pochylenia drona: nos w górę (+) – znacznik niżej (jak w szkicu). ILUSTRACYJNE. */
export const TILT_BAR_PER_DEG = 1.8;
/** Pasek prędkości pionowej: wznoszenie – znacznik wyżej. ILUSTRACYJNE. */
export const VSPEED_BAR_PER_MS = -20;

/** Wychylenie drążka (−1…1) → położenie kropki w podglądzie [%]; `up` – oś pionowa (w górę = mniejsze %). */
export const stickPercent = (v, up = false) => 50 + (up ? -1 : 1) * Math.max(-1, Math.min(1, v || 0)) * 35;

/**
 * Skala i przesunięcie mapy placu: wszystkie punkty mieszczą się w płótnie w×h z marginesem, ta sama skala w obu
 * osiach, północ u góry (z rośnie w dół).
 * @returns {{ k: number, X: (x: number) => number, Z: (z: number) => number }}
 */
export function mapTransform(points, w, h, margin) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z);
    maxZ = Math.max(maxZ, p.z);
  }
  const k = Math.min(w / (maxX - minX + 2 * margin), h / (maxZ - minZ + 2 * margin));
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  return { k, X: (x) => w / 2 + (x - cx) * k, Z: (z) => h / 2 + (z - cz) * k };
}

/** Silniki na ziemi przy padzie i pilocie USB (bez numeru ćwiczenia – nie mieści się na pasku; jest w kafelku). */
const ENGINE_MESSAGES = Object.freeze({
  off: Object.freeze({ kind: 'ziemia', text: 'Silniki wyłączone' }),
  arming: Object.freeze({ kind: 'rozruch', text: 'Trzymaj drążki…' }),
  on: Object.freeze({ kind: 'silniki', text: 'Silniki włączone – gaz w górę' }),
});

/**
 * Komunikat stanu na pasku u góry (tłumaczenie robocze, komunikaty.md „P12 – ekran lotu”).
 * @param {{ landed: boolean, crashed: boolean, exerciseNumber: number|null, engine?: 'off'|'arming'|'on'|null }} o –
 *   `engine`: stan silników przy padzie i pilocie USB; null (klawiatura, scenariusz) – bez komunikatów o silnikach
 * @returns {{ text: string, kind: 'ziemia'|'rozruch'|'silniki'|'lot'|'rozbicie' }}
 */
export function stateMessage({ landed, crashed, exerciseNumber, engine = null }) {
  if (landed && !crashed && engine) return { ...ENGINE_MESSAGES[engine] };
  const kind = crashed ? 'rozbicie' : landed ? 'ziemia' : 'lot';
  const head = { ziemia: 'Na ziemi', lot: 'W locie', rozbicie: 'Rozbicie' }[kind];
  return { kind, text: exerciseNumber === null ? head : `${head} – ćwiczenie ${exerciseNumber}` };
}

/** Podpowiedź nad obrazem na ziemi (pad, pilot USB) – teksty robocze, komunikaty.md. */
export const ENGINE_HINT = 'Rozruch: oba drążki w dół i do środka, przytrzymaj';
export const PILOT_HINT = 'Podłącz pilota USB: Ustawienia → Połącz';
export const PORT_NO_DATA_HINT = 'Brak danych z drążków: Ustawienia → Zmień port';

/** Która podpowiedź: pilot niepołączony → zły port (połączony bez danych z drążków) → rozruch. */
export const pilotHint = ({ needsPilot, needsPort }) => (needsPilot ? PILOT_HINT : needsPort ? PORT_NO_DATA_HINT : ENGINE_HINT);

/** Polskie nazwy pól limitów prędkości (flightModel.resolveLimits). */
export const FALLBACK_NAMES = Object.freeze({ horizontal: 'pozioma', ascent: 'wznoszenie', descent: 'opadanie' });

/** „Brak danych trybu …” albo pusty tekst (tekst własny symulatora, komunikaty.md). */
export function fallbackText(mode, fields) {
  if (!fields.length) return '';
  return `Brak danych trybu ${mode} (${fields.map((f) => FALLBACK_NAMES[f] ?? f).join(', ')}) – użyto wartości S (max)`;
}

/** Podpis kafelka zoomu: obiektyw albo „do uzupełnienia” (profil bez danych zoomu – „Mini4”). */
export const zoomCaption = (enabled, lensName) => `zoom · ${enabled ? lensName : 'do uzupełnienia'}`;

/**
 * Panel dolny zamyka się sam przy każdym starcie (przejście z ziemi do lotu), po lądowaniu zostaje zamknięty;
 * rozbicie go otwiera (przycisk Reset).
 */
export const panelClosedAfter = (closed, wasLanded, landed, crashedNow = false) => !crashedNow && (closed || (wasLanded && !landed));

/** Panel boczny przy starcie strony: bez zapisanego wyboru – zwinięty. */
export const sideCollapsedAtStart = (stored) => stored !== false;

/**
 * Ustawienia z localStorage: symulator zawsze używa gimbala w trybie „rate” (P12, część 4) – zapisany „angle” jest
 * nadpisywany. Zwraca true, gdy coś zmieniono (trzeba zapisać).
 */
export function migrateSettings(settings) {
  if (settings.gimbalMode === undefined || settings.gimbalMode === 'rate') return false;
  settings.gimbalMode = 'rate';
  return true;
}

/** Komunikat o rozłączeniu w locie zależny od źródła (komunikaty.md, „P12 – ekran lotu”). */
export const linkLostText = (source) => (source === 'rc'
  ? 'Kontroler rozłączony – dron w zawisie. Podłącz kabel, wyłącz i włącz kontroler, ustaw drążki na środku'
  : 'Kontroler rozłączony – dron w zawisie. Podłącz kontroler i ustaw drążki na środku');

/**
 * Czy przy otwartym panelu bocznym telemetria zachodziłaby na mapę placu (wtedy mapa jest ukrywana). `hudWidth` –
 * zmierzona szerokość .hud [px] (skala w sim.css: --hud-k). Pozostałe liczby jak w sim.css: --u = min(1 % szerokości,
 * 1,6 % wysokości); środek .hud min(50 %, szerokość − panel − (połowa bloku + 0,5 u)); #yard-map – od 1,2 u,
 * szerokość 19 u.
 */
export function mapCoveredByHud({ width, height, side, hudWidth }) {
  if (!side) return false;
  const u = Math.min(width / 100, height * 0.016);
  const center = Math.min(width / 2, width - side - hudWidth / 2 - 0.5 * u);
  return center - hudWidth / 2 < 20.2 * u;
}

/**
 * Profil: zapisany wybór, a bez niego „4T” w obszarze szkoleniowym i „Mini4” w pozostałych; profil niedostępny
 * w kategorii → pierwszy dostępny (resolveProfile).
 */
export function profileFor({ stored, areaId, category }) {
  const wanted = PROFILES[stored] ? stored : areaId === TRAINING_AREA_ID ? 'm4t' : 'mini4pro';
  return resolveProfile(wanted, category);
}
