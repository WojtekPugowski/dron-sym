#!/usr/bin/env node
// Przygotowanie danych obszaru ćwiczeń z arkuszy GUGiK (P5 etap 1; docs/plan-p5.md, decyzje z 24.11.2026).
//
// Odtwarza krok po kroku przygotowanie plików wynikowych z pobranych arkuszy:
//   1. kontrola arkuszy (rozmiar, SHA-256) wobec src/areas/<id>.json („zrodla.arkusze”);
//   2. kontrola przeliczeń PROJ (punkt odniesienia WGS84 → EPSG:2180, zbieżność południków, kwadrat
//      dopasowany do siatki arkuszy) wobec wartości w opisie obszaru;
//   3. VRT z przypisanym EPSG:2180 dla arkuszy ASC (pliki ASC nie mają układu – przypisanie wyłącznie na
//      podstawie skorowidza: uklad_xy = PL-1992);
//   4. arkusze NMPT 0,5 m → 1 m metodą maksimum (-r max), na siatkę arkuszy 1 m (narożniki …,5);
//   5. mozaiki (gdalbuildvrt) i przycięcie do kwadratu (gdal_translate -projwin – siatki wyrównane, bez
//      przepróbkowania), kontrola narożników i braku pikseli „brak danych”;
//   6. NMPT − NMT z obcięciem wartości ujemnych do 0 (liczba ujemnych i minimum przed obcięciem);
//   7. siatka obrazu terenu 5 m (średnia) i ortofotomapa 4000 × 4000 px (0,625 m, średnia) w JPEG;
//   8. kontrola w punkcie odniesienia i w promieniu 10 m, statystyki; sumy SHA-256 plików wynikowych;
//   9. z --zapisz-opis: zapis warstw (pliki, wymiary, sumy) i kontroli do src/areas/<id>.json.
//
// Wymaga GDAL i PROJ z Homebrew (tylko do przygotowania danych, nie w aplikacji – decyzja 6a). Bez pakietów npm.
// Dane rastrowe nigdy nie trafiają do gita: wynik w public/obszary/<id>/ (w .gitignore), pliki robocze poza repozytorium.
//
// Użycie (MacBook):
//   node tools/prepare-area.mjs [--arkusze DIR] [--robocze DIR] [--wyjscie DIR] [--zapisz-opis]
// Domyślnie: arkusze ~/dev/sym_temp/gugik-dane/arkusze, robocze ~/dev/sym_temp/gugik-dane/robocze-<id>,
// wyjście public/obszary/<id>/ w repozytorium.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, statSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { join, resolve, basename, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const AREA_ID = 'przybyslawice';
const NODATA = -9999;

// ---------- parametry przygotowania (wartości ILUSTRACYJNE oznaczone; reszta – decyzje z 24.11.2026) ----------
const PARAMS = {
  nmtResolutionM: 1, // NMT do obliczeń – 1 m (decyzja 7)
  renderGridM: 5, // siatka obrazu terenu – 5 m, ILUSTRACYJNE (decyzja 7); komórki 5 × 5 m, średnia
  orthoPx: 4000, // ortofotomapa 4000 × 4000 px = 0,625 m, ILUSTRACYJNE (decyzja 7)
  jpegQuality: 90, // jakość JPEG – ILUSTRACYJNE (decyzja 7 z 24.11.2026, pyt. 7)
  controlRadiusM: 10, // promień kontroli przeszkód wokół punktu startu (ryzyko R6)
  obstacleReportThresholdM: 2, // próg do raportu kontroli NMPT − NMT – ILUSTRACYJNE (nie próg przeszkody w aplikacji)
};

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const SHEETS = resolve(opt('--arkusze', join(homedir(), 'dev/sym_temp/gugik-dane/arkusze')));
const WORK = resolve(opt('--robocze', join(homedir(), `dev/sym_temp/gugik-dane/robocze-${AREA_ID}`)));
const OUT = resolve(opt('--wyjscie', join(REPO, 'public/obszary', AREA_ID)));
const WRITE_DESC = args.includes('--zapisz-opis');
const DESC_PATH = join(REPO, 'src/areas', `${AREA_ID}.json`);

const ENV = { ...process.env, GDAL_PAM_ENABLED: 'NO', GTIFF_SRS_SOURCE: 'EPSG' }; // bez .aux.xml obok wyników; układ GeoTIFF jawnie z rejestru EPSG (nie z kluczy GeoTIFF)
const run = (cmd, a, o = {}) => execFileSync(cmd, a, { encoding: 'utf8', env: ENV, maxBuffer: 1 << 28, ...o });
const log = (...m) => console.log(...m);
const fail = (m) => {
  console.error(`BŁĄD: ${m}`);
  process.exit(1);
};
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const info = (path) => JSON.parse(run('gdalinfo', ['-json', '-stats', path]));
const near = (a, b, eps) => Math.abs(a - b) <= eps;

// ---------- 0. narzędzia ----------
for (const t of ['gdalinfo', 'gdal_translate', 'gdalwarp', 'gdalbuildvrt', 'gdallocationinfo', 'gdal', 'cs2cs', 'proj']) {
  try {
    run('which', [t]);
  } catch {
    fail(`brak narzędzia ${t} w PATH (GDAL i PROJ z Homebrew – decyzja 6a)`);
  }
}
const gdalVersion = run('gdalinfo', ['--version']).trim();
const projVersion = (() => {
  // projinfo bez argumentów kończy się kodem błędu, ale wypisuje „Rel. X.Y.Z, …”
  try {
    run('projinfo', [], { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    const m = /Rel\.[^\n]*/.exec(`${e.stdout ?? ''}${e.stderr ?? ''}`);
    if (m) return `PROJ ${m[0].trim()}`;
  }
  return 'PROJ (wersja nieustalona)';
})();
log(`# ${gdalVersion}`);

const desc = JSON.parse(readFileSync(DESC_PATH, 'utf8'));
if (desc.id !== AREA_ID) fail(`opis obszaru ${DESC_PATH}: id ${desc.id} ≠ ${AREA_ID}`);
const sq = desc.pochodneEpsg2180.kwadrat;

// ---------- 1. kontrola arkuszy ----------
log('# 1. arkusze – rozmiar i SHA-256 wobec opisu obszaru');
for (const a of desc.zrodla.arkusze) {
  const p = join(SHEETS, a.warstwa, a.plik);
  if (!existsSync(p)) fail(`brak arkusza ${p}`);
  const size = statSync(p).size;
  if (size !== a.rozmiarB) fail(`arkusz ${a.plik}: rozmiar ${size} ≠ ${a.rozmiarB}`);
  const h = sha256(p);
  if (h !== a.sha256) fail(`arkusz ${a.plik}: SHA-256 ${h} ≠ ${a.sha256}`);
  if (a.godlo.startsWith('7.127.')) fail(`arkusz miejski ${a.godlo} – wykluczony (decyzja 5 z 24.11.2026)`);
  log(`   OK ${a.warstwa} ${a.godlo} ${a.akt_rok} ${a.rozdzielczoscM} m`);
}

// ---------- 2. kontrola PROJ ----------
log('# 2. PROJ – punkt odniesienia, zbieżność, kwadrat');
const { lat, lon } = desc.anchor.wgs84;
const [n0, e0] = run('cs2cs', ['-d', '6', 'EPSG:4326', 'EPSG:2180'], { input: `${lat} ${lon}\n` }).trim().split(/\s+/).map(Number);
const pa = desc.pochodneEpsg2180.anchor;
if (!near(n0, pa.northing, 1e-3) || !near(e0, pa.easting, 1e-3)) fail(`punkt odniesienia: PROJ ${n0}, ${e0} ≠ opis ${pa.northing}, ${pa.easting}`);
const conv = Number(/Convergence\s*:.*\[\s*([-0-9.]+)\s*\]/.exec(
  run('proj', ['-V', '+proj=tmerc', '+lat_0=0', '+lon_0=19', '+k=0.9993', '+x_0=500000', '+y_0=-5300000', '+ellps=GRS80', '+units=m'], { input: `${lon} ${lat}\n` }),
)?.[1]);
if (!near(conv, desc.zbieznoscPoludnikowDeg, 1e-6)) fail(`zbieżność ${conv} ≠ opis ${desc.zbieznoscPoludnikowDeg}`);
// kwadrat ±1250 m dopasowany do siatki arkuszy (narożniki pikseli …,5) – zaokrąglenie do najbliższej wartości k + 0,5
const snap = (v) => Math.round(v - 0.5) + 0.5;
const half = desc.sizeM.x / 2;
const exp = { eastingMin: snap(e0 - half), eastingMax: snap(e0 - half) + desc.sizeM.x, northingMin: snap(n0 - half), northingMax: snap(n0 - half) + desc.sizeM.z };
for (const k of Object.keys(exp)) if (exp[k] !== sq[k]) fail(`kwadrat ${k}: ${exp[k]} ≠ opis ${sq[k]}`);
const shiftE = (sq.eastingMin + sq.eastingMax) / 2 - e0;
const shiftN = (sq.northingMin + sq.northingMax) / 2 - n0;
log(`   punkt odniesienia northing ${n0.toFixed(4)}, easting ${e0.toFixed(4)}; zbieżność ${conv}°; przesunięcie środka kwadratu: easting ${shiftE.toFixed(4)} m, northing ${shiftN.toFixed(4)} m`);

// ---------- 3–4. VRT i przeskalowanie NMPT 0,5 m ----------
mkdirSync(join(WORK, 'vrt'), { recursive: true });
mkdirSync(OUT, { recursive: true });
log('# 3. VRT z EPSG:2180 (ASC bez układu – przypisanie wg skorowidza) i 4. NMPT 0,5 m → 1 m (-r max)');
const layerInputs = { nmt: [], nmpt: [], orto: [] };
for (const a of desc.zrodla.arkusze) {
  const src = join(SHEETS, a.warstwa, a.plik);
  if (a.warstwa.startsWith('orto')) {
    layerInputs.orto.push(src);
    continue;
  }
  if (a.uklad_xy !== 'PL-1992') fail(`arkusz ${a.plik}: uklad_xy ${a.uklad_xy} – oczekiwano PL-1992`);
  const kind = a.warstwa.startsWith('nmpt') ? 'nmpt' : 'nmt';
  const vrt = join(WORK, 'vrt', `${kind}-${a.godlo}.vrt`);
  // -colorinterp gray: ta sama interpretacja pasma co wynik gdalwarp (inaczej gdalbuildvrt pomija arkusz)
  run('gdal_translate', ['-q', '-of', 'VRT', '-a_srs', 'EPSG:2180', '-a_nodata', String(NODATA), '-colorinterp', 'gray', src, vrt]);
  if (a.rozdzielczoscM === 1) {
    layerInputs[kind].push(vrt);
  } else {
    const gi = info(vrt);
    const [x0, , , y0, , dy] = gi.geoTransform;
    const [w, h] = gi.size;
    const dx = gi.geoTransform[1];
    const te = [Math.floor(x0 - 0.5) + 0.5, Math.floor(y0 + h * dy - 0.5) + 0.5, Math.ceil(x0 + w * dx - 0.5) + 0.5, Math.ceil(y0 - 0.5) + 0.5];
    const out = join(WORK, `${kind}-${a.godlo}-1m-max.tif`);
    run('gdalwarp', ['-q', '-overwrite', '-r', 'max', '-tr', '1', '1', '-te', ...te.map(String), '-srcnodata', String(NODATA), '-dstnodata', String(NODATA), '-ot', 'Float32', vrt, out]);
    log(`   ${a.godlo}: ${dx} m → 1 m (-r max), zasięg ${te.join(', ')} (siatka źródłowa przesunięta o ${(((x0 % 1) + 1) % 1 - 0.5).toFixed(2)} m względem narożników …,5)`);
    // przeskalowane arkusze NA POCZĄTKU listy: w gdalbuildvrt późniejsze źródło przykrywa wcześniejsze, więc na styku
    // arkuszy (brzegowe piksele po -r max) pierwszeństwo mają arkusze natywne 1 m – wybór „do potwierdzenia”
    layerInputs[kind].unshift(out);
  }
}

// ---------- 5. mozaiki i przycięcie ----------
log('# 5. mozaiki i przycięcie do kwadratu (bez przepróbkowania)');
const projwin = [sq.eastingMin, sq.northingMax, sq.eastingMax, sq.northingMin].map(String);
const mosaic = (kind) => {
  const vrt = join(WORK, `mozaika-${kind}.vrt`);
  const extra = kind === 'orto' ? [] : ['-srcnodata', String(NODATA), '-vrtnodata', String(NODATA)];
  run('gdalbuildvrt', ['-q', '-overwrite', ...extra, vrt, ...layerInputs[kind]]);
  return vrt;
};
const checkGrid = (path, w, h, res) => {
  const gi = info(path);
  const gt = gi.geoTransform;
  const ok = gi.size[0] === w && gi.size[1] === h && near(gt[0], sq.eastingMin, 1e-6) && near(gt[3], sq.northingMax, 1e-6) && near(gt[1], res, 1e-9) && near(gt[5], -res, 1e-9);
  if (!ok) fail(`${basename(path)}: siatka ${gi.size} ${gt} ≠ oczekiwana ${w}×${h}, narożnik ${sq.eastingMin}, ${sq.northingMax}, piksel ${res}`);
  return gi;
};
const W = Math.round((sq.eastingMax - sq.eastingMin) / PARAMS.nmtResolutionM);
const H = Math.round((sq.northingMax - sq.northingMin) / PARAMS.nmtResolutionM);
const clip = {};
const mosaics = {};
for (const kind of ['nmt', 'nmpt']) {
  mosaics[kind] = mosaic(kind);
  const mg = info(mosaics[kind]);
  const out = join(WORK, `${kind}-1m.tif`);
  run('gdal_translate', ['-q', '-projwin', ...projwin, mosaics[kind], out]);
  const gi = checkGrid(out, W, H, 1);
  const b = gi.bands[0];
  const valid = Number(b.metadata?.['']?.STATISTICS_VALID_PERCENT ?? NaN);
  if (valid !== 100) fail(`${kind}: piksele z danymi ${valid}% w kwadracie – oczekiwano 100% (brak danych w kwadracie)`);
  clip[kind] = { path: out, mosaic: { size: mg.size, geoTransform: mg.geoTransform }, stats: { min: b.minimum, max: b.maximum, mean: b.mean } };
  log(`   ${kind}: mozaika ${mg.size.join('×')}, przycięcie ${W}×${H}, min ${b.minimum}, max ${b.maximum}, średnia ${b.mean.toFixed(3)}`);
}

// ---------- 6. NMPT − NMT ----------
// Liczone w Node na surowych Float32 (GDAL z Homebrew bez muparser – `gdal raster calc` z wyrażeniem niedostępne).
// Siatki NMT i NMPT po przycięciu są identyczne (checkGrid), więc różnica piksel po pikselu.
log('# 6. NMPT − NMT, obcięcie wartości ujemnych do 0');
const readF32 = (src, name) => {
  const out = join(WORK, name);
  run('gdal_translate', ['-q', '-of', 'ENVI', '-ot', 'Float32', src, out]);
  if (!/byte order\s*=\s*0/.test(readFileSync(out.replace(/\.f32$/, '.hdr'), 'utf8'))) fail(`${name}: kolejność bajtów inna niż little-endian`);
  const b = readFileSync(out);
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
};
const aNmt = readF32(clip.nmt.path, 'nmt-1m-surowe.f32');
const aNmpt = readF32(clip.nmpt.path, 'nmpt-1m-surowe.f32');
if (aNmt.length !== W * H || aNmpt.length !== W * H) fail('NMT / NMPT: liczba pikseli ≠ W × H');
const aDiff = new Float32Array(W * H);
let dMinRaw = Infinity, dMaxRaw = -Infinity, nNeg = 0, dSum = 0, dMax = -Infinity;
for (let i = 0; i < aDiff.length; i++) {
  if (aNmt[i] === NODATA || aNmpt[i] === NODATA) fail('NMT / NMPT: piksel „brak danych” w kwadracie');
  const v = Math.fround(aNmpt[i] - aNmt[i]);
  if (v < dMinRaw) dMinRaw = v;
  if (v > dMaxRaw) dMaxRaw = v;
  if (v < 0) nNeg++;
  const c = v < 0 ? 0 : v;
  aDiff[i] = c;
  dSum += c;
  if (c > dMax) dMax = c;
}
const dRaw = { minimum: dMinRaw, maximum: dMaxRaw };
const dGi = { minimum: 0, maximum: dMax, mean: dSum / aDiff.length };
log(`   przed obcięciem: min ${dRaw.minimum}, max ${dRaw.maximum}; ujemnych pikseli ${nNeg}; po obcięciu: min ${dGi.minimum}, max ${dGi.maximum}, średnia ${dGi.mean.toFixed(4)}`);

// ---------- 7. siatka 5 m i ortofotomapa ----------
log('# 7. siatka obrazu 5 m (średnia) i ortofotomapa 4000 px (średnia, JPEG)');
const te = [sq.eastingMin, sq.northingMin, sq.eastingMax, sq.northingMax].map(String);
const nmt5 = join(WORK, 'nmt-5m.tif');
run('gdalwarp', ['-q', '-overwrite', '-r', 'average', '-tr', String(PARAMS.renderGridM), String(PARAMS.renderGridM), '-te', ...te, clip.nmt.path, nmt5]);
const W5 = W / PARAMS.renderGridM;
checkGrid(nmt5, W5, H / PARAMS.renderGridM, PARAMS.renderGridM);
const orthoMosaic = mosaic('orto');
const ortho = join(WORK, 'orto-0625m.tif');
run('gdalwarp', ['-q', '-overwrite', '-r', 'average', '-ts', String(PARAMS.orthoPx), String(PARAMS.orthoPx), '-te', ...te, orthoMosaic, ortho]);
const orthoRes = (sq.eastingMax - sq.eastingMin) / PARAMS.orthoPx;
checkGrid(ortho, PARAMS.orthoPx, PARAMS.orthoPx, orthoRes);

// ---------- pliki wynikowe ----------
// Siatki: surowe Float32 little-endian, wiersze od północy, kolumny od zachodu (sterownik ENVI, bez nagłówka).
const rawOut = (src, name, w, h) => {
  const out = join(OUT, name);
  run('gdal_translate', ['-q', '-of', 'ENVI', '-ot', 'Float32', src, out]);
  const hdr = readFileSync(out.replace(/\.f32$/, '.hdr'), 'utf8');
  if (!/byte order\s*=\s*0/.test(hdr)) fail(`${name}: kolejność bajtów inna niż little-endian`);
  for (const f of readdirSync(OUT)) if (f.startsWith(name.replace(/\.f32$/, '')) && f !== name) rmSync(join(OUT, f));
  if (statSync(out).size !== w * h * 4) fail(`${name}: rozmiar ${statSync(out).size} ≠ ${w * h * 4}`);
  return out;
};
const files = {
  nmt1: rawOut(clip.nmt.path, 'nmt-1m.f32', W, H),
  nmt5: rawOut(nmt5, 'nmt-5m.f32', W5, W5),
};
files.diff = join(OUT, 'nmpt-minus-nmt-1m.f32');
writeFileSync(files.diff, Buffer.from(aDiff.buffer)); // Float32 little-endian (platforma: little-endian – sprawdzone nagłówkami ENVI)
if (statSync(files.diff).size !== W * H * 4) fail('nmpt-minus-nmt-1m.f32: zły rozmiar');
files.ortho = join(OUT, 'orto-0625m.jpg');
run('gdal_translate', ['-q', '-of', 'JPEG', '-co', `QUALITY=${PARAMS.jpegQuality}`, '-co', 'WORLDFILE=NO', ortho, files.ortho]);
for (const f of readdirSync(OUT)) if (f.endsWith('.aux.xml')) rmSync(join(OUT, f));

// ---------- 8. kontrola ----------
log('# 8. kontrola w punkcie odniesienia i w promieniu 10 m');
const at = (path) => Number(run('gdallocationinfo', ['-valonly', '-geoloc', path, String(e0), String(n0)]).trim());
const nmtAt = at(clip.nmt.path);
const idx = (c, r0) => r0 * W + c;
const col = Math.floor(e0 - sq.eastingMin);
const row = Math.floor(sq.northingMax - n0);
const diffAt = aDiff[idx(col, row)];
if (aNmt[idx(col, row)] !== nmtAt) fail(`kontrola: NMT z gdallocationinfo ${nmtAt} ≠ z tablicy ${aNmt[idx(col, row)]}`);
const r = PARAMS.controlRadiusM;
let best = { v: -Infinity }, over = 0, count = 0;
for (let i = row - r; i <= row + r; i++) for (let j = col - r; j <= col + r; j++) {
  const xc = sq.eastingMin + j + 0.5, yc = sq.northingMax - i - 0.5;
  const d = Math.hypot(xc - e0, yc - n0);
  if (d > r) continue;
  const v = aDiff[idx(j, i)];
  count++;
  if (v > PARAMS.obstacleReportThresholdM) over++;
  // położenie w układzie lokalnym obszaru (x – wschód, z – południe, początek w punkcie odniesienia) – bez EPSG:2180 poza sekcją pochodną
  if (v > best.v) best = { v, d, x: Number((xc - e0).toFixed(4)), z: Number((-(yc - n0)).toFixed(4)) };
}
const control = {
  data: new Date().toISOString().slice(0, 10),
  punktOdniesienia: { nmtM: nmtAt, nmptMinusNmtM: diffAt, punktKontrolnyPazpM: 306, roznicaM: Number((nmtAt - 306).toFixed(2)) },
  promien10m: { pikseli: count, maksNmptMinusNmtM: Number(best.v.toFixed(2)), odlegloscM: Number(best.d.toFixed(1)), x: best.x, z: best.z, pikseliPowyzejProguRaportu: over, progRaportuM: PARAMS.obstacleReportThresholdM },
  nmt: { min: clip.nmt.stats.min, max: clip.nmt.stats.max, srednia: Number(clip.nmt.stats.mean.toFixed(3)) },
  nmptMinusNmt: { minPrzedObcieciem: dRaw.minimum, liczbaUjemnych: nNeg, min: dGi.minimum, max: dGi.maximum, srednia: Number(dGi.mean.toFixed(4)) },
  przesuniecieSrodkaKwadratu: { xM: Number(shiftE.toFixed(4)), zM: Number((-shiftN).toFixed(4)), opis: "układ lokalny: x – wschód, z – południe" },
};
log(JSON.stringify(control, null, 1));

// ---------- 9. warstwy i zapis opisu ----------
const bounds = desc.bounds;
const layer = (kind, rola, path, w, h, res, format, acquiredYears) => ({
  kind, rola, file: `obszary/${AREA_ID}/${basename(path)}`, format, width: w, height: h, resolutionM: res, bounds,
  source: `GUGiK, geoportal.gov.pl – arkusze M-34-64-D-b-1-1…4 (zrodla.arkusze); ${kind === 'ortofoto' ? 'EPSG:2180' : 'EPSG:2180, PL-EVRF2007-NH'}`,
  acquiredYears, downloadedAt: desc.downloadedAt, license: null, rozmiarB: statSync(path).size, sha256: sha256(path),
});
const F32 = 'Float32 little-endian, wiersze od północy, kolumny od zachodu, bez nagłówka (do potwierdzenia)';
const layers = [
  layer('nmt', 'obliczenia (wysokość terenu, AGL, odległość od terenu)', files.nmt1, W, H, 1, F32, '2023'),
  layer('nmt', 'obraz terenu (siatka trójkątów; komórki 5 × 5 m – średnia; ILUSTRACYJNE)', files.nmt5, W5, W5, PARAMS.renderGridM, F32, '2023'),
  layer('nmpt', 'przeszkody: NMPT − NMT [m nad terenem], wartości ujemne obcięte do 0', files.diff, W, H, 1, F32, '2023'),
  layer('ortofoto', `tekstura terenu (JPEG, jakość ${PARAMS.jpegQuality} – ILUSTRACYJNE; RGB)`, files.ortho, PARAMS.orthoPx, PARAMS.orthoPx, orthoRes, 'JPEG RGB, wiersze od północy', '2024'),
];
const result = { narzedzia: { gdal: gdalVersion, proj: projVersion.split('\n')[0] }, parametry: PARAMS, warstwy: layers, kontrola: control };
writeFileSync(join(WORK, 'wynik.json'), JSON.stringify(result, null, 2) + '\n');
for (const l of layers) log(`   ${l.file} ${l.width}×${l.height} ${l.resolutionM} m ${l.rozmiarB} B ${l.sha256}`);
if (WRITE_DESC) {
  desc.layers = layers;
  desc.kontrolaPrzygotowania = control;
  desc.przygotowanie = { narzedzie: 'tools/prepare-area.mjs', gdal: gdalVersion, proj: projVersion, parametry: PARAMS };
  writeFileSync(DESC_PATH, JSON.stringify(desc, null, 2) + '\n');
  log(`# zapisano ${DESC_PATH}`);
}
log('# gotowe');
