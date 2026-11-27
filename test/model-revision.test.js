// Rewizja modelu = ostatni commit zmieniający pliki symulacji (tools/model-revision.mjs, zamknięcie P3 23.11.2026).
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { modelRevision, SIM_PATHS, UNKNOWN } from '../tools/model-revision.mjs';
import { MODEL_REVISION } from '../src/sim/core/modelRevision.js';

describe('rewizja modelu', () => {
  it('liczona z plików symulacji, nie z HEAD; „-dirty” tylko przy zmianach w tych plikach', () => {
    const calls = [];
    const git = (out) => (args) => {
      calls.push(args);
      return args[0] === 'log' ? 'abc1234' : out;
    };
    expect(modelRevision({ git: git('') })).toBe('abc1234');
    expect(calls[0]).toEqual(['log', '-1', '--format=%h', '--', ...SIM_PATHS]);
    expect(calls[1]).toEqual(['status', '--porcelain', '--', ...SIM_PATHS]);
    expect(modelRevision({ git: git(' M src/sim/flightModel.js') })).toBe('abc1234-dirty');
  });

  it('bez gita albo bez historii – „nieznana”', () => {
    expect(modelRevision({ git: () => { throw new Error('brak gita'); } })).toBe(UNKNOWN);
    expect(modelRevision({ git: () => '' })).toBe(UNKNOWN);
  });

  it('pliki symulacji: rdzeń, model lotu, sesja, powiększenie, profile, gimbal i jego konfiguracja, teren i przeszkody obszaru testowego', () => {
    expect(SIM_PATHS).toEqual(['src/sim/core', 'src/sim/flightModel.js', 'src/sim/session.js', 'src/sim/zoom.js', 'src/profiles.js', 'src/input/gimbal.js', 'src/config.js',
      'src/sim/terrain.js', 'src/areas/test-1x1-przeszkody.json']);
    // każdy import lokalny z tych plików prowadzi do pliku z listy (albo package.json – tylko numer wersji w nagłówku)
    const files = ['src/sim/flightModel.js', 'src/sim/session.js', 'src/sim/zoom.js', 'src/profiles.js', 'src/input/gimbal.js', 'src/config.js', 'src/sim/terrain.js',
      ...execFileSync('git', ['ls-files', 'src/sim/core']).toString().trim().split('\n')];
    for (const f of files) {
      for (const [, spec] of readFileSync(f, 'utf8').matchAll(/from '(\.[^']+)'/g)) {
        const target = new URL(spec, `file:///${f}`).pathname.slice(1);
        const ok = target === 'package.json' || SIM_PATHS.some((p) => target === p || target.startsWith(`${p}/`));
        expect(ok, `${f} → ${target}`).toBe(true);
      }
    }
  });

  it('wartość w Vitest (define) = wynik modelRevision() w repozytorium', () => {
    expect(MODEL_REVISION).toBe(modelRevision());
  });
});
