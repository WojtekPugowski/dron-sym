// Rozpoznanie systemu i przeglądarki (bez DOM). Zwraca tylko rodzinę systemu, nazwę przeglądarki z krótkiej listy i wersję
// główną – pełny user agent nie wychodzi poza tę funkcję.

/** Przeglądarki na silniku Chrome, które nie są Chrome ani Edge (nazwa z userAgentData albo znacznik w user agent). */
const INNE_MARKI = /opera|brave|vivaldi|yandex|samsung|duckduckgo/i;
const INNE_UA = /OPR\/|Opera|Vivaldi|YaBrowser|SamsungBrowser|Brave|DuckDuckGo|Electron/;

const wersja = (v) => {
  const n = Number.parseInt(v, 10);
  return Number.isInteger(n) ? n : null;
};

function systemZNazwy(nazwa) {
  if (/^win/i.test(nazwa)) return 'windows';
  if (/^mac/i.test(nazwa)) return 'macos';
  if (/^android/i.test(nazwa)) return 'android';
  if (/^(chrome|chromium) ?os/i.test(nazwa)) return 'chromeos';
  if (/^linux/i.test(nazwa)) return 'linux';
  return 'inny';
}

/** Odczyt zastępczy. iPad podaje się za Maca – Mac nie ma ekranu dotykowego, więc punkty dotyku oznaczają tablet. */
function systemZUa(ua, platform, maxTouchPoints) {
  if (/iPhone|iPad|iPod/.test(ua) || (/^Mac/i.test(platform) && maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/CrOS/.test(ua)) return 'chromeos';
  if (/Windows/.test(ua)) return 'windows';
  if (/Macintosh|Mac OS X/.test(ua)) return 'macos';
  if (/Linux/.test(ua)) return 'linux';
  return 'inny';
}

function przegladarkaZMarek(marki) {
  const marka = (nazwa) => marki.find((m) => m.brand === nazwa);
  const edge = marka('Microsoft Edge');
  if (edge) return ['Edge', wersja(edge.version)];
  const chrome = marka('Google Chrome');
  const inna = marki.find((m) => INNE_MARKI.test(m.brand));
  if (chrome && !inna) return ['Chrome', wersja(chrome.version)];
  return ['inna', inna ? wersja(inna.version) : null];
}

function przegladarkaZUa(ua) {
  const nr = (wzor) => wersja(ua.match(wzor)?.[1]);
  if (INNE_UA.test(ua)) return ['inna', null];
  if (/Edg(A|iOS)?\//.test(ua)) return ['Edge', nr(/Edg(?:A|iOS)?\/(\d+)/)];
  if (/Firefox\/|FxiOS\//.test(ua)) return ['Firefox', nr(/(?:Firefox|FxiOS)\/(\d+)/)];
  if (/Chrome\/|CriOS\//.test(ua)) return ['Chrome', nr(/(?:Chrome|CriOS)\/(\d+)/)];
  if (/Safari\//.test(ua)) return ['Safari', nr(/Version\/(\d+)/)];
  return ['inna', null];
}

/**
 * @param {{ userAgentData?: { brands?: {brand: string, version: string}[], mobile?: boolean, platform?: string },
 *   userAgent?: string, platform?: string, maxTouchPoints?: number, serial?: boolean, bezpieczny?: boolean }} o
 * @returns {{ system: string, przegladarka: string, wersja: number|null, mobilne: boolean, webSerial: boolean, bezpieczny: boolean }}
 */
export function rozpoznajSrodowisko({ userAgentData, userAgent = '', platform = '', maxTouchPoints = 0, serial = false, bezpieczny = false }) {
  const dane = userAgentData?.brands?.length ? userAgentData : null;
  const system = dane?.platform ? systemZNazwy(dane.platform) : systemZUa(userAgent, platform, maxTouchPoints);
  const [przegladarka, nr] = dane ? przegladarkaZMarek(dane.brands) : przegladarkaZUa(userAgent);
  const mobilne = dane?.mobile === true || system === 'android' || system === 'ios';
  return { system, przegladarka, wersja: nr, mobilne, webSerial: serial, bezpieczny };
}

/** Ocena: { stan: 'dobrze' | 'niesprawdzona' | 'do-poprawy', przyczyna: string|null } – od najważniejszej przyczyny. */
export function ocenSrodowisko(s) {
  const zle = (przyczyna) => ({ stan: 'do-poprawy', przyczyna });
  if (s.mobilne) return zle('telefon-tablet');
  if (!s.bezpieczny) return zle('brak-https');
  if (!s.webSerial) return zle('brak-web-serial');
  if (s.przegladarka !== 'Chrome' && s.przegladarka !== 'Edge') return { stan: 'niesprawdzona', przyczyna: 'przegladarka-niesprawdzona' };
  return { stan: 'dobrze', przyczyna: null };
}
