// Rewizja modelu do nagłówka dziennika (format 2; decyzja z 23.11.2026, doprecyzowana przy zamknięciu P3):
// skrót OSTATNIEGO COMMITA ZMIENIAJĄCEGO PLIKI SYMULACJI (SIM_PATHS), a nie HEAD – commity z samą dokumentacją
// albo testami nie unieważniają dziennika wzorcowego. Dopisek „-dirty”, gdy w tych plikach są niezatwierdzone
// zmiany (także nowe pliki). Bez gita – „nieznana”. Używa tylko git z wiersza poleceń (bez pakietów).
import { execFileSync } from 'node:child_process';

/** Pliki, od których zależy stan symulacji lub porównywany kąt gimbala i powiększenie (importy rdzenia i modelu). */
export const SIM_PATHS = [
  'src/sim/core',
  'src/sim/flightModel.js',
  'src/sim/session.js',
  'src/sim/zoom.js',
  'src/profiles.js',
  'src/input/gimbal.js',
  'src/config.js',
  // P5 etap 4A (decyzje z 27.11.2026): moduł terenu (powierzchnia kolizji) i przeszkody obszaru testowego
  'src/sim/terrain.js',
  'src/areas/test-1x1-przeszkody.json',
];

export const UNKNOWN = 'nieznana';

const gitRunner = (cwd) => (args) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();

/**
 * @param {object} [o]
 * @param {string} [o.cwd] – katalog repozytorium
 * @param {(args: string[]) => string} [o.git] – uruchamianie git (w testach – zastępnik)
 */
export function modelRevision({ cwd = process.cwd(), git = gitRunner(cwd) } = {}) {
  try {
    const hash = git(['log', '-1', '--format=%h', '--', ...SIM_PATHS]);
    if (!hash) return UNKNOWN;
    const dirty = git(['status', '--porcelain', '--', ...SIM_PATHS]) !== '';
    return hash + (dirty ? '-dirty' : '');
  } catch {
    return UNKNOWN;
  }
}
