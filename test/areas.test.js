// Pliki opisu obszarów ćwiczeń (P5 etap 1; docs/plan-p5.md): src/areas/*.json.
// Testy NIE czytają pobranych danych (public/obszary/ – poza gitem): sprawdzają wyłącznie spójność opisu.
// Test przeliczenia PROJ – pomijany z ostrzeżeniem, gdy brak cs2cs (GDAL / PROJ z Homebrew, decyzja 6a).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = (id) => JSON.parse(readFileSync(`src/areas/${id}.json`, 'utf8'));
const area = read('przybyslawice');
const test1x1 = read('test-1x1');
const HEX64 = /^[0-9a-f]{64}$/;
const DATE = /^\d{2}\.\d{2}\.\d{4}$/;

const hasCs2cs = (() => {
  try {
    execFileSync('cs2cs', [], { stdio: 'ignore' });
    return true;
  } catch (e) {
    return e.code !== 'ENOENT';
  }
})();

/** Wszystkie klucze obiektu wraz ze ścieżką (do kontroli, gdzie są wartości EPSG:2180). */
function keysWithPath(o, path = []) {
  if (!o || typeof o !== 'object') return [];
  return Object.entries(o).flatMap(([k, v]) => [[...path, k], ...keysWithPath(v, [...path, k])]);
}

describe('obszar 1 – przybyslawice.json', () => {
  it('identyfikator, punkt odniesienia (WGS84) i wielkość wg decyzji', () => {
    expect(area.id).toBe('przybyslawice');
    expect(area.anchor.wgs84).toEqual({ lat: 50.155191755, lon: 19.907535648 });
    expect(area.sizeM).toEqual({ x: 2500, z: 2500 });
    expect(area.heightDatum).toBe('PL-EVRF2007-NH');
    expect(area.zbieznoscPoludnikowDeg).toBe(0.69681428);
  });

  it('wartości EPSG:2180 tylko w sekcji pochodnej (zapis źródłowy – WGS84)', () => {
    const bad = keysWithPath(area).filter((p) => /northing|easting|epsg2180|2180/i.test(p[p.length - 1]) && p[0] !== 'pochodneEpsg2180');
    expect(bad).toEqual([]);
    expect(area.pochodneEpsg2180.uwaga).toMatch(/NIE zapis źródłowy/);
    expect(area.pochodneEpsg2180.uwaga).toMatch(/northing, easting/);
  });

  it('kwadrat dopasowany do siatki arkuszy (…,5), 2500 m, środek ≤ 0,5 m od punktu odniesienia', () => {
    const { kwadrat: k, anchor: a } = area.pochodneEpsg2180;
    for (const v of [k.eastingMin, k.eastingMax, k.northingMin, k.northingMax]) expect(v % 1).toBe(0.5);
    expect(k.eastingMax - k.eastingMin).toBe(2500);
    expect(k.northingMax - k.northingMin).toBe(2500);
    expect(Math.abs((k.eastingMin + k.eastingMax) / 2 - a.easting)).toBeLessThanOrEqual(0.5);
    expect(Math.abs((k.northingMin + k.northingMax) / 2 - a.northing)).toBeLessThanOrEqual(0.5);
  });

  it('zasięg w układzie lokalnym zgodny z kwadratem (x – wschód, z – południe, początek w punkcie odniesienia)', () => {
    const { kwadrat: k, anchor: a } = area.pochodneEpsg2180;
    const b = area.bounds;
    expect(b.minX).toBeCloseTo(k.eastingMin - a.easting, 4);
    expect(b.maxX).toBeCloseTo(k.eastingMax - a.easting, 4);
    expect(b.minZ).toBeCloseTo(-(k.northingMax - a.northing), 4);
    expect(b.maxZ).toBeCloseTo(-(k.northingMin - a.northing), 4);
  });

  it('napis źródła: rok każdej warstwy i data pobrania (decyzja z 22.11.2026)', () => {
    expect(area.downloadedAt).toMatch(DATE);
    expect(area.napisZrodla).toBe(`Źródło danych: GUGiK, geoportal.gov.pl – ortofotomapa 2024, NMT 2023, NMPT 2023, pobrano ${area.downloadedAt}`);
    const year = (kind) => [...new Set(area.layers.filter((l) => l.kind === kind).map((l) => l.acquiredYears))];
    expect(year('ortofoto')).toEqual(['2024']);
    expect(year('nmt')).toEqual(['2023']);
    expect(year('nmpt')).toEqual(['2023']);
  });

  it('warstwy: pliki w obszary/przybyslawice/, wymiary × rozdzielczość = 2500 m, rozmiary i SHA-256', () => {
    expect(area.layers.map((l) => l.file).sort()).toEqual([
      'obszary/przybyslawice/nmpt-minus-nmt-1m.f32',
      'obszary/przybyslawice/nmt-1m.f32',
      'obszary/przybyslawice/nmt-5m.f32',
      'obszary/przybyslawice/orto-0625m.jpg',
    ]);
    for (const l of area.layers) {
      expect(l.width * l.resolutionM).toBe(2500);
      expect(l.height * l.resolutionM).toBe(2500);
      expect(l.sha256).toMatch(HEX64);
      expect(l.downloadedAt).toBe(area.downloadedAt);
      expect(l.bounds).toEqual(area.bounds);
      if (l.file.endsWith('.f32')) expect(l.rozmiarB).toBe(l.width * l.height * 4);
    }
    const ortho = area.layers.find((l) => l.kind === 'ortofoto');
    expect([ortho.width, ortho.height, ortho.resolutionM]).toEqual([4000, 4000, 0.625]);
  });

  it('źródła: 12 arkuszy M-34-64-D-b-1-1…4 (bez arkuszy miejskich 7.127.*), roczniki i adresy GUGiK', () => {
    const s = area.zrodla.arkusze;
    expect(s).toHaveLength(12);
    const sheets = ['M-34-64-D-b-1-1', 'M-34-64-D-b-1-2', 'M-34-64-D-b-1-3', 'M-34-64-D-b-1-4'];
    for (const [layer, year] of [['nmt-2023', 2023], ['nmpt-2023', 2023], ['orto-standard-rgb-2024', 2024]]) {
      const l = s.filter((a) => a.warstwa === layer);
      expect(l.map((a) => a.godlo).sort()).toEqual(sheets);
      for (const a of l) expect(a.akt_rok).toBe(year);
    }
    for (const a of s) {
      expect(a.godlo.startsWith('7.127.')).toBe(false);
      expect(a.sha256).toMatch(HEX64);
      expect(a.url_do_pobrania.startsWith('https://opendata.geoportal.gov.pl/')).toBe(true);
      expect(a.url_do_pobrania.endsWith(a.plik)).toBe(true);
    }
    expect(s.filter((a) => a.warstwa.startsWith('orto')).every((a) => a.kolor === 'RGB' && a.rozdzielczoscM === 0.25)).toBe(true);
    expect(s.find((a) => a.warstwa === 'nmpt-2023' && a.godlo.endsWith('b-1-3')).rozdzielczoscM).toBe(0.5);
  });

  it('punkt startu w punkcie odniesienia, „do potwierdzenia” (decyzja 4 z 24.11.2026)', () => {
    expect(area.takeoffPoints).toHaveLength(1);
    expect(area.takeoffPoints[0].pos).toEqual({ x: 0, z: 0 });
    expect(area.takeoffPoints[0].status).toBe('do potwierdzenia');
  });

  it('dane obszaru poza gitem: public/obszary/ w .gitignore (decyzja 5b)', () => {
    expect(readFileSync('.gitignore', 'utf8').split('\n')).toContain('public/obszary/');
  });

  it.skipIf(!hasCs2cs)('PROJ: punkt odniesienia WGS84 → EPSG:2180 zgodny z sekcją pochodną (punkty kontrolne ze źródła urzędowego – do uzupełnienia)', () => {
    const { lat, lon } = area.anchor.wgs84;
    const [n, e] = execFileSync('cs2cs', ['-d', '6', 'EPSG:4326', 'EPSG:2180'], { input: `${lat} ${lon}\n`, encoding: 'utf8' }).trim().split(/\s+/).map(Number);
    expect(Math.abs(n - area.pochodneEpsg2180.anchor.northing)).toBeLessThan(1e-3);
    expect(Math.abs(e - area.pochodneEpsg2180.anchor.easting)).toBeLessThan(1e-3);
  });
});

describe('obszar testowy – test-1x1.json', () => {
  it('bez georeferencji i danych GUGiK, napis wg decyzji z 22.11.2026', () => {
    expect(test1x1.id).toBe('test-1x1');
    expect(test1x1.anchor).toBeNull();
    expect(test1x1.sizeM).toEqual({ x: 1000, z: 1000 });
    expect(test1x1.napisZrodla).toBe('Obszar testowy – bez danych GUGiK');
    expect(test1x1.layers).toEqual([]);
  });

  it('identyfikator zgodny z domyślnym obszarem rdzenia', async () => {
    const { DEFAULT_AREA } = await import('../src/sim/session.js');
    expect(DEFAULT_AREA).toBe(test1x1.id);
  });
});
