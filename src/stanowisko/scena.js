// Pomiar płynności na prawdziwej scenie placu z pachołkami. Ładowany dopiero po kliknięciu (osobny plik z three.js).
// Renderer, pixel ratio i drugi mały widok – jak w src/sim/app.js (zgodność ustawień sprawdza test/stanowisko.test.js).
import * as THREE from 'three';
import { AREAS, OBJECT_FILES } from '../areas/loader.js';
import { PROFILES } from '../profiles.js';
import { CameraRig, configureCameras } from '../sim/cameras.js';
import { createWorld } from '../sim/scene.js';
import { PomiarPlynnosci, TOR_GIMBAL_DEG, polozenieNaTorze } from './plynnosc.js';

const OBSZAR = AREAS.szkoleniowy;
const PROFIL = PROFILES.m4t; // domyślny profil obszaru szkoleniowego (profileFor)

/**
 * @param {HTMLElement} kontener – element na całe okno
 * @param {(wynik: object) => void} naKoniec – wynik PomiarPlynnosci albo { blad: 'brak-webgl' | 'scena' | 'tlo' | 'przerwany' }; raz
 * @returns {() => void} przerwanie pomiaru
 */
export function uruchomPomiar(kontener, naKoniec) {
  const canvas = document.createElement('canvas');
  kontener.prepend(canvas);
  const pomiar = new PomiarPlynnosci();
  const sluchacze = new AbortController();
  let renderer = null, world = null, rig = null, klatka = 0, skonczone = false;

  function zakoncz(wynik) {
    if (skonczone) return;
    skonczone = true;
    cancelAnimationFrame(klatka);
    sluchacze.abort();
    rig?.disableObserver();
    world?.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss(); // pamięć karty graficznej od razu, nie dopiero po odśmiecaniu
    canvas.remove();
    naKoniec(wynik);
  }

  const okno = { w: 1, h: 1 };
  const maly = { x: 0, y: 0, w: 1, h: 1 };
  function rozmiar() {
    okno.w = Math.max(1, kontener.clientWidth);
    okno.h = Math.max(1, kontener.clientHeight);
    renderer.setSize(okno.w, okno.h, false);
    rig.setAspect(okno.w / okno.h);
    // wymiary małego okna jak w sim.css (.okno, #pilot-window): jednostka u = min(1cqw, 1.6cqh)
    const u = Math.min(okno.w / 100, (1.6 * okno.h) / 100);
    Object.assign(maly, { w: 19 * u, h: 12.4 * u, x: okno.w - 20.2 * u, y: 2.6 * u });
    rig.setInsetAspect(maly.w / maly.h);
  }

  function rysuj() {
    renderer.render(world.scene, rig.active);
    world.setConeLabels(false);
    renderer.shadowMap.autoUpdate = false;
    renderer.setScissorTest(true);
    renderer.setViewport(maly.x, maly.y, maly.w, maly.h);
    renderer.setScissor(maly.x, maly.y, maly.w, maly.h);
    renderer.render(world.scene, rig.insetCamera());
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, okno.w, okno.h);
    renderer.shadowMap.autoUpdate = true;
    world.setConeLabels(true);
  }

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    zakoncz({ blad: 'brak-webgl' });
    return () => {};
  }
  try {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    world = createWorld(renderer, null, OBJECT_FILES[OBSZAR.id].data);
    rig = new CameraRig();
    configureCameras(rig, { view: world.area, kamery: OBSZAR.kamery, domElement: canvas });
    rig.mode = 'fpv'; // kamera główna przy pierwszym wejściu do symulatora; w małym oknie – pilot z ziemi
    rig.setFov(PROFIL.fovDeg);
    rozmiar();
  } catch (e) {
    console.error(e);
    zakoncz({ blad: 'scena' });
    return () => {};
  }

  const o = { signal: sluchacze.signal };
  addEventListener('resize', rozmiar, o);
  document.addEventListener('visibilitychange', () => document.hidden && zakoncz({ blad: 'tlo' }), o);
  canvas.addEventListener('webglcontextlost', () => zakoncz({ blad: 'brak-webgl' }), o);

  let start = null, poprzednia = 0;
  function krok(t) {
    start ??= t;
    const dt = Math.min((t - (poprzednia || t)) / 1000, 0.25);
    poprzednia = t;
    if (pomiar.klatka(t)) {
      zakoncz(pomiar.wynik());
      return;
    }
    const dron = polozenieNaTorze(t - start);
    world.updateDrone(dron, PROFIL.visualScale, dt);
    rig.update(dron, TOR_GIMBAL_DEG, PROFIL.visualScale, world.drone.cameraOffset, dt);
    rysuj();
    klatka = requestAnimationFrame(krok);
  }
  if (document.hidden) zakoncz({ blad: 'tlo' });
  else klatka = requestAnimationFrame(krok);
  return () => zakoncz({ blad: 'przerwany' });
}
