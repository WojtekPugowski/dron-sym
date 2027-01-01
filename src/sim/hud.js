// Ekran lotu (P12, część 1) – układ według szkicu docs/szkice/ekran-lotu-4t.html: pasek stanu, kafelki boczne,
// telemetria z kompasem na dole i podgląd drążków w panelu dolnym. Znaczniki są w index.html (data-k); tu tylko
// aktualizacja. Tekst i atrybuty zmieniane wyłącznie przy zmianie wartości.
import { ALT_LIMIT } from './scene.js';
import { PROFILES, modeDisplay } from '../profiles.js';
import { LENS_LABELS } from './optics.js';
import {
  formatNumber, formatDegrees, formatZoom, formatHeading, formatFlightTime, homeMarker, barTop, TILT_BAR_PER_DEG,
  VSPEED_BAR_PER_MS, stickPercent, stateMessage, zoomCaption, pilotHint,
} from './screenLogic.js';

/** Linia kompasu z ciemnym obrysem (ciemna, szersza pod spodem) – widoczna na jasnym tle. */
const outlined = (attrs, color, width) => `<line ${attrs} stroke="#000" stroke-width="${width + 2}"/><line ${attrs} stroke="${color}" stroke-width="${width}"/>`;
const TEXT_OUTLINE = 'stroke="#000" stroke-width="2.5" paint-order="stroke"';

/**
 * Pierścień kompasu: podziałka co 10° (dłuższe kreski co 30°) i same litery N, E, S, W. Bez liczb kursu / 10 – decyzja
 * Wojtka z 01.01.2027, świadoma różnica wobec ekranu producenta (docs/wiedza/telemetria-4t.md). Tło tarczy
 * półprzezroczyste (krycie 35 % – wartość przyjęta, do kolejnych prób); podziałka, litery, strzałka i H w pełni kryjące.
 * Litery i H dobrane tak, by przy oknie 1280×650 miały co najmniej 11 px.
 */
function compassSvg() {
  let ring = '';
  for (let i = 0; i < 36; i++) {
    const major = i % 3 === 0;
    ring += `<g transform="rotate(${i * 10})">${outlined(`y1="-50" y2="${major ? -43 : -46}"`, '#fff', 1.2)}</g>`;
    if (i % 9 !== 0) continue;
    ring += `<text transform="rotate(${i * 10}) translate(0 -33)" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" ${TEXT_OUTLINE}>${'NESW'[i / 9]}</text>`;
  }
  return `<circle r="51" fill="#0b0d0e" fill-opacity="0.35" stroke="#000" stroke-width="3"/><circle r="51" fill="none" stroke="#c9d1cc"/><g data-ring>${ring}</g><circle r="17" fill="none" stroke="#ffffff30"/>`
    + `<g data-home><circle r="8" fill="#ffd84a" stroke="#000" stroke-width="1.5"/><text y="3.9" text-anchor="middle" font-size="11" font-weight="700" fill="#1a1206">H</text></g>`
    + '<path d="M0-10 7 8 0 4-7 8Z" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke"/>'
    + outlined('y1="-59" y2="-50"', '#7ff08c', 2.5);
}

export class Hud {
  /** @param {ParentNode} root – element z polami [data-k] (ekran i panel dolny) */
  constructor(root) {
    this.el = {};
    for (const n of root.querySelectorAll('[data-k]')) this.el[n.dataset.k] = n;
    this.el.compass.innerHTML = compassSvg();
    this.ring = this.el.compass.querySelector('[data-ring]');
    this.home = this.el.compass.querySelector('[data-home]');
    this.el.warn.textContent = `WYSOKOŚĆ > ${ALT_LIMIT} m NAD STARTEM`;
    this.last = new Map();
  }

  /** Czy wartość pod kluczem się zmieniła (i zapamiętuje ją). */
  _changed(key, value) {
    if (this.last.get(key) === value) return false;
    this.last.set(key, value);
    return true;
  }

  _text(key, text) {
    if (this._changed(key, text)) this.el[key].textContent = text;
  }

  /** Liczba z dokładnością 0,1 – napis budowany tylko przy zmianie. */
  _number(key, v, format = formatNumber) {
    if (this._changed(key, Math.round(v * 10))) this.el[key].textContent = format(Math.round(v * 10) / 10);
  }

  /**
   * @param {object} s – stan z app.js (jeden obiekt używany w każdej klatce): model, gimbalPitch, gimbalError,
   *   zoomFactor, zoomEnabled, lensId, profileId, cameraMode, exerciseNumber, flightTicks,
   *   hz, sticks ({ roll, pitch, yaw, throttle } – prawdziwe położenie drążków), engine ('off' | 'arming' | 'on' |
   *   null), engineProgress (0…1), needsPilot (pilot USB niepołączony), needsPort (połączony bez danych z drążków), lessonClosed (zajęcia zamknięte – bez
   *   podpowiedzi rozruchu; wskazówki o połączeniu pilota zostają)
   */
  update(s) {
    const { model: m, sticks } = s;
    const x = m.pos.x - m.home.x, z = m.pos.z - m.home.z;
    const alt = m.pos.y - m.home.y;

    this._number('spd', Math.sqrt(m.vel.x * m.vel.x + m.vel.z * m.vel.z));
    this._number('dist', Math.sqrt(x * x + z * z));
    this._number('vs', m.vel.y);
    this._number('alt', alt);
    if (this._changed('vsBar', Math.round(m.vel.y * 20))) this.el.vsBar.style.top = `${barTop(m.vel.y, VSPEED_BAR_PER_MS)}%`;
    if (this._changed('tiltBar', Math.round(m.tilt.pitch * 10))) {
      this.el.tiltBar.style.top = `${barTop(m.tilt.pitch, TILT_BAR_PER_DEG)}%`;
    }
    if (this._changed('tilt', Math.round(m.tilt.pitch) || 0)) this.el.tilt.textContent = formatDegrees(m.tilt.pitch);

    const hdg = Math.round(m.heading * 10);
    const turned = this._changed('hdgRing', hdg);
    if (turned) {
      this.ring.setAttribute('transform', `rotate(${-hdg / 10})`);
      this._text('hdg', formatHeading(m.heading));
    }
    const movedX = this._changed('homeX', Math.round(x * 10));
    const movedZ = this._changed('homeZ', Math.round(z * 10));
    if (turned || movedX || movedZ) {
      const h = homeMarker(x, z, m.heading);
      this.home.setAttribute('transform', `translate(${h.x.toFixed(2)} ${h.y.toFixed(2)})`);
      this.home.style.display = h.visible ? '' : 'none';
    }

    const crashed = m.crash !== null;
    const landedChanged = this._changed('landed', m.landed);
    const crashedChanged = this._changed('crashed', crashed);
    const exerciseChanged = this._changed('exerciseNumber', s.exerciseNumber);
    const engineChanged = this._changed('engine', s.engine);
    // małe opisy telemetrii tylko na ziemi (sim.css: .hud.w-locie small)
    if (landedChanged) this.el.hud.classList.toggle('w-locie', !m.landed);
    // podpowiedź rozruchu: pad i pilot USB, na ziemi, silniki wyłączone; w tym samym miejscu – pilot USB niepołączony
    // albo połączony przez zły port (zły port: także przy włączonych silnikach)
    const hintChanged = this._changed('hint', pilotHint(s));
    if (hintChanged) this.el.engineHint.textContent = pilotHint(s);
    const portChanged = this._changed('needsPort', !!s.needsPort);
    const closed = !!s.lessonClosed && !s.needsPilot && !s.needsPort; // tylko podpowiedź rozruchu
    const closedChanged = this._changed('lessonClosed', closed);
    if (landedChanged || crashedChanged || engineChanged || portChanged || closedChanged) {
      this.el.engineHint.hidden = closed || !(m.landed && !crashed && (s.needsPort || s.engine === 'off' || s.engine === 'arming'));
    }
    const percent = Math.round((s.engineProgress ?? 0) * 100);
    if (this._changed('engineProgress', percent)) this.el.state.style.setProperty('--p', `${percent}%`);
    if (landedChanged || crashedChanged || exerciseChanged || engineChanged) {
      const msg = stateMessage({ landed: m.landed, crashed, exerciseNumber: s.exerciseNumber, engine: s.engine });
      this.el.state.textContent = msg.text;
      this.el.state.dataset.kind = msg.kind;
      this._text('exerciseTile', s.exerciseNumber === null ? '—' : `Ćw. ${s.exerciseNumber}`);
    }
    const modeChanged = this._changed('mode', m.mode);
    const profileChanged = this._changed('profileId', s.profileId);
    if (modeChanged || profileChanged) {
      const md = modeDisplay(PROFILES[s.profileId], m.mode);
      this.el.modeBar.textContent = `Tryb ${md.code} – ${md.name}`;
      this.el.modeTile.textContent = md.code;
      this.el.profile.textContent = PROFILES[s.profileId].label;
    }
    if (this._changed('over', alt > ALT_LIMIT)) {
      const over = alt > ALT_LIMIT;
      this.el.warn.hidden = !over;
      this.el.alt.classList.toggle('over', over);
    }

    // Powiększenie kamery gimbala: krotność i obiektyw; profil bez danych zoomu („Mini4”) – stałe 1×
    const zoomChanged = this._changed('zoomKey', Math.round(s.zoomFactor * 10));
    const lensChanged = this._changed('lensId', s.lensId);
    if (zoomChanged || lensChanged || profileChanged) {
      const lens = LENS_LABELS[s.lensId] ?? '—';
      const factor = formatZoom(s.zoomFactor);
      this.el.zoom.textContent = factor;
      this.el.zoomLens.textContent = zoomCaption(s.zoomEnabled, lens);
      this.el.tag.textContent = `${lens.toUpperCase()} ${factor}`;
    }
    const gimbalKey = s.gimbalError ? 'błąd' : Math.round(s.gimbalPitch);
    if (this._changed('gimbalKey', gimbalKey)) {
      this.el.gimbal.textContent = s.gimbalError ? '—' : formatDegrees(s.gimbalPitch);
      this.el.gimbalNote.textContent = s.gimbalError ? 'gimbal – błąd' : 'gimbal';
    }
    if (this._changed('second', Math.floor(s.flightTicks / s.hz))) this.el.time.textContent = formatFlightTime(s.flightTicks, s.hz);
    // celownik i etykieta obiektywu – tylko w kamerze „Gimbal (z drona)”
    if (this._changed('cameraMode', s.cameraMode)) this.el.reticle.hidden = this.el.tag.hidden = s.cameraMode !== 'fpv';

    this._stick('stickL', sticks.yaw, sticks.throttle);
    this._stick('stickR', sticks.roll, sticks.pitch);
  }

  _stick(key, h, v) {
    const left = stickPercent(h), top = stickPercent(v, true);
    const moved = this._changed(`${key}x`, Math.round(left));
    if (this._changed(`${key}y`, Math.round(top)) || moved) {
      this.el[key].style.left = `${left}%`;
      this.el[key].style.top = `${top}%`;
    }
  }
}
