// Kamery: (a) z drona przez gimbal, (b) pilot z ziemi przy punkcie startu, (c) pościgowa.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { verticalFovFromDiagonal } from './optics.js';

const DEG = Math.PI / 180;
export const CAMERA_MODES = ['chase', 'fpv', 'pilot'];
export const CAMERA_LABELS = { fpv: 'Gimbal (z drona)', pilot: 'Pilot (z ziemi)', chase: 'Pościgowa', observer: 'Obserwator (mysz)' };

/** Domyślna pozycja kamery „Pilot (z ziemi)” i domyślny widok kamery obserwatora (obszar z danych). */
export const DEFAULT_PILOT_POS = Object.freeze({ x: 0, y: 1.7, z: 6 });
export const DEFAULT_OBSERVER = Object.freeze({
  target: Object.freeze({ x: 0, y: 1, z: 0 }),
  position: Object.freeze({ x: 22, y: 10, z: 22 }),
});

/**
 * Obszary płaskie (testowy, szkoleniowy): najmniejsza wysokość kamery nad ziemią, powyżej lądowiska – bez tego kamera
 * „Gimbal (z drona)” stojącego drona jest pod powierzchnią. ILUSTRACYJNE, tylko obraz.
 */
export const FLAT_CLEARANCE_M = 0.15;
const flatClearance = () => FLAT_CLEARANCE_M;

/**
 * Kamery wg obszaru – wywoływane przy starcie i po każdej zmianie obszaru; ustawia WSZYSTKO, co zależy od obszaru,
 * więc nic nie zostaje z poprzedniego. Tylko obraz.
 * @param {CameraRig} rig
 * @param {object} o
 * @param {object|null} o.view – world.area ze sceny (obszar z danych) albo null
 * @param {object} [o.kamery] – `kamery` z opisu obszaru (src/areas/*.json): `pilot` {x, y, z}, `obserwator`
 *   {pozycja, cel}; brak – wartości domyślne
 * @param {HTMLElement} o.domElement
 */
export function configureCameras(rig, { view = null, kamery = undefined, domElement }) {
  rig.setPilotPos(kamery?.pilot ?? DEFAULT_PILOT_POS);
  const obs = kamery?.obserwator;
  const far = view ? view.cameraFar : 3000;
  rig.setFar(far); // obszar z danych: 4000 m (ILUSTRACYJNE, decyzja z 25.11.2026)
  rig.setClearance(view ? view.clearanceAt : flatClearance); // kamery nigdy pod powierzchnią terenu i przeszkód (tylko obraz)
  if (view || obs) rig.enableObserver(domElement, { target: obs?.cel, position: obs?.pozycja, far }); // mysz; klawisz C / przycisk
  else rig.disableObserver();
}

export class CameraRig {
  constructor({ aspect = 16 / 9, pilotPos = new THREE.Vector3().copy(DEFAULT_PILOT_POS) } = {}) {
    this.aspect = aspect;
    this.mode = 'chase';
    this.modes = [...CAMERA_MODES]; // „observer” dochodzi po enableObserver (podgląd obszaru z danych)
    this._pilotY = pilotPos.y;
    this.clearance = null; // (x, z) → minimalna wysokość kamery (układ sceny) albo null – tylko obraz
    this.observer = null;
    this.controls = null;
    this.fovDiag = 82;
    this.fpv = new THREE.PerspectiveCamera(60, aspect, 0.03, 3000);
    this.fpv.rotation.order = 'YXZ';
    this.pilot = new THREE.PerspectiveCamera(50, aspect, 0.1, 3000);
    this.pilot.position.copy(pilotPos);
    this.chase = new THREE.PerspectiveCamera(60, aspect, 0.1, 3000);
    // małe okno (P12): osobne kamery o własnych proporcjach, kopie pozycji kamer „pilot” i „gimbal”
    this.insetAspect = 1.5;
    this.insetPilot = new THREE.PerspectiveCamera(50, this.insetAspect, 0.1, 3000);
    this.insetGimbal = new THREE.PerspectiveCamera(60, this.insetAspect, 0.03, 3000);
    this._want = new THREE.Vector3();
    this._chasePos = null;
    this._tmp = new THREE.Vector3();
    this._look = new THREE.Vector3();
  }

  get active() {
    return this[this.mode];
  }

  /**
   * Kamera małego okna: widok pilota z ziemi, a gdy kamerą główną jest „Pilot (z ziemi)” – widok z gimbala.
   * Wywoływane po `update` (kopiuje położenie i kierunek kamery źródłowej).
   */
  insetCamera() {
    const [cam, from] = this.mode === 'pilot' ? [this.insetGimbal, this.fpv] : [this.insetPilot, this.pilot];
    cam.position.copy(from.position);
    cam.quaternion.copy(from.quaternion);
    return cam;
  }

  setInsetAspect(aspect) {
    this.insetAspect = aspect;
    for (const c of [this.insetPilot, this.insetGimbal]) {
      c.aspect = aspect;
      c.updateProjectionMatrix();
    }
    this._applyFov();
  }

  next() {
    this.mode = this.modes[(this.modes.indexOf(this.mode) + 1) % this.modes.length];
    return this.mode;
  }

  /** Pozycja kamery „Pilot (z ziemi)” – wg obszaru; kąt widzenia bez zmian. */
  setPilotPos({ x, y, z }) {
    this._pilotY = y;
    this.pilot.position.set(x, y, z);
  }

  /**
   * Minimalna wysokość kamery nad powierzchnią (teren i przeszkody) – funkcja (x, z) → y albo null (brak ograniczenia).
   * Tylko obraz: żadna kamera nie schodzi pod powierzchnię (decyzja z 26.11.2026).
   */
  setClearance(fn) {
    this.clearance = fn;
  }

  /**
   * Kamera obserwatora (mysz): obrót (lewy przycisk), przybliżenie (kółko), przesuwanie (prawy przycisk) wokół punktu
   * `target`. OrbitControls z pakietu three („three/addons”) – bez nowej zależności. Tylko obraz; do ponownego użycia
   * jako widok instruktora. Włączana w kolejności klawisza C / przycisku „następna” po pozostałych kamerach.
   * Ponowne wywołanie ustawia pozycję, cel i zasięg od nowa (bez zmiany trybu kamery).
   */
  enableObserver(domElement, { target = DEFAULT_OBSERVER.target, position = DEFAULT_OBSERVER.position, far = 3000 } = {}) {
    if (!this.observer) {
      this.observer = new THREE.PerspectiveCamera(60, this.aspect, 0.1, far);
      this.controls = new OrbitControls(this.observer, domElement);
      this.controls.minDistance = 1.5;
      this.controls.maxDistance = 3000;
      this.controls.maxPolarAngle = Math.PI * 0.495; // nie pod horyzont punktu obserwacji
      this.controls.screenSpacePanning = true;
      this.controls.enabled = false;
      this.modes.push('observer');
    }
    // także dla istniejącego obserwatora: pozycja, cel i zasięg nowego obszaru
    this.observer.far = far;
    this.observer.updateProjectionMatrix();
    this.observer.position.copy(position);
    this.controls.target.copy(target);
    this.controls.update();
  }

  /** Wyłącza kamerę obserwatora (zmiana obszaru na obszar bez podglądu); aktywna kamera obserwatora → pościgowa. */
  disableObserver() {
    if (!this.observer) return;
    this.controls.dispose();
    this.controls = null;
    this.observer = null;
    this.modes = this.modes.filter((m) => m !== 'observer');
    if (this.mode === 'observer') this.mode = 'chase';
  }

  /**
   * FOV kamery „Gimbal (z drona)” (zakładamy przekątną kadru) → pionowy FOV three.js. Wywoływane co klatkę
   * z FOV wynikającym z powiększenia (zoomOptics – P4 etap 3); kamery pościgowa i pilota bez zmian.
   */
  setFov(diagDeg) {
    if (diagDeg === this.fovDiag) return;
    this.fovDiag = diagDeg;
    this._applyFov();
  }

  /** Zasięg widzenia kamer [m] – obszar z danych: 4000 m (ILUSTRACYJNE, decyzja z 25.11.2026); domyślnie 3000 m. */
  setFar(far) {
    for (const c of [this.fpv, this.pilot, this.chase, this.observer, this.insetPilot, this.insetGimbal]) {
      if (!c) continue;
      c.far = far;
      c.updateProjectionMatrix();
    }
  }

  setAspect(aspect) {
    this.aspect = aspect;
    for (const c of [this.fpv, this.pilot, this.chase, this.observer]) {
      if (!c) continue;
      c.aspect = aspect;
      c.updateProjectionMatrix();
    }
    this._applyFov();
  }

  _applyFov() {
    this.fpv.fov = verticalFovFromDiagonal(this.fovDiag, this.aspect);
    this.fpv.updateProjectionMatrix();
    this.insetGimbal.fov = verticalFovFromDiagonal(this.fovDiag, this.insetAspect);
    this.insetGimbal.updateProjectionMatrix();
  }

  snap() {
    this._chasePos = null;
  }

  /**
   * @param model  FlightModel (pos, heading)
   * @param gimbalPitchDeg  pochylenie gimbala z modułu gimbala (+ w górę)
   * @param scale  skala wizualna drona
   * @param offset Vector3 – położenie kamery względem środka drona (osie drona, przed skalą)
   */
  update(model, gimbalPitchDeg, scale, offset, dt) {
    const { pos, heading } = model;
    const psi = heading * DEG;
    const fx = Math.sin(psi);
    const fz = -Math.cos(psi);
    const dronePos = this._look.set(pos.x, pos.y + 0.035 * scale, pos.z);

    // (a) gimbal: stabilizowany – tylko kurs drona + pochylenie gimbala, bez przechyłów korpusu
    const o = this._tmp.copy(offset).multiplyScalar(scale).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -psi);
    this.fpv.position.copy(dronePos).add(o);
    this.fpv.rotation.set(gimbalPitchDeg * DEG, -psi, 0);
    this._lift(this.fpv);

    // (b) pilot: stoi przy H i patrzy na drona
    this.pilot.position.y = this._pilotY;
    this._lift(this.pilot);
    this.pilot.lookAt(dronePos);

    // (c) pościgowa: za dronem i nad nim, wygładzona
    const dist = 3.5 * scale + 1.5;
    const up = 1.2 * scale + 0.6;
    const want = this._want.set(dronePos.x - fx * dist, Math.max(0.4, dronePos.y + up), dronePos.z - fz * dist);
    if (!this._chasePos) this._chasePos = want.clone();
    else this._chasePos.lerp(want, 1 - Math.exp(-dt / 0.25));
    this._chasePos.y = Math.max(0.3, this._chasePos.y);
    if (this.clearance) this._chasePos.y = Math.max(this._chasePos.y, this.clearance(this._chasePos.x, this._chasePos.z));
    this.chase.position.copy(this._chasePos);
    this.chase.lookAt(dronePos.x + fx * 2, dronePos.y, dronePos.z + fz * 2);

    // (d) obserwator: sterowanie myszą tylko w tym trybie; po przeliczeniu podniesiony nad powierzchnię
    if (this.controls) {
      this.controls.enabled = this.mode === 'observer';
      this.controls.update();
      this._lift(this.observer);
    }
  }

  /** Podnosi kamerę nad powierzchnię terenu i przeszkód (jeśli ustawiono ograniczenie). */
  _lift(cam) {
    if (!this.clearance) return;
    const min = this.clearance(cam.position.x, cam.position.z);
    if (cam.position.y < min) cam.position.y = min;
  }
}
