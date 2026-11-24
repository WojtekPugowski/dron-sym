// HUD nad canvasem (własny układ, nie wzorowany na interfejsie DJI).
import { ALT_LIMIT } from './scene.js';
import { PROFILES, modeDisplay } from '../profiles.js';
import { LENS_LABELS } from './optics.js';

/** Krotność z przecinkiem dziesiętnym, np. „2,0×”. */
export const formatZoom = (f) => `${f.toFixed(1).replace('.', ',')}×`;

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const compass = (deg) => COMPASS[Math.round(deg / 45) % 8];

export class Hud {
  constructor(root) {
    this.root = root;
    root.innerHTML = `
      <div class="hud-warn" data-k="warn" hidden>WYSOKOŚĆ &gt; ${ALT_LIMIT} m NAD STARTEM</div>
      <div class="hud-panel hud-left">
        <div class="hud-row big"><span>ALT</span><b data-k="alt">0.0</b><i>m</i></div>
        <div class="hud-row"><span>DIST</span><b data-k="dist">0</b><i>m</i></div>
        <div class="hud-row"><span>H.SPD</span><b data-k="hs">0.0</b><i>m/s</i></div>
        <div class="hud-row"><span>V.SPD</span><b data-k="vs">0.0</b><i>m/s</i></div>
      </div>
      <div class="hud-panel hud-top">
        <div class="hud-heading"><b data-k="hdg">000°</b> <span data-k="hdgc">N</span></div>
      </div>
      <div class="hud-panel hud-right">
        <div class="hud-row"><span>GIMBAL</span><b data-k="gim">0.0</b><i>°</i></div>
        <div class="hud-row wide-label"><span>Powiększenie</span><b data-k="zoom">1,0×</b><i data-k="lens">—</i></div>
        <div class="hud-row"><span>TRYB</span><b data-k="mode">N</b><i data-k="modeName">normalny</i></div>
        <div class="hud-row"><span>PROFIL</span><b data-k="prof" class="small">—</b></div>
        <div class="hud-row"><span>KAMERA</span><b data-k="cam" class="small">—</b></div>
        <div class="hud-row"><span>STAN</span><b data-k="state" class="small">—</b></div>
        <div class="hud-note" data-k="fallback" hidden></div>
      </div>`;
    this.el = {};
    for (const n of root.querySelectorAll('[data-k]')) this.el[n.dataset.k] = n;
  }

  update({ telemetry: t, gimbalPitch, gimbalError, zoom, profileId, profileLabel, cameraLabel, inputLabel }) {
    const e = this.el;
    e.alt.textContent = t.altitude.toFixed(1);
    e.dist.textContent = t.distance.toFixed(0);
    e.hs.textContent = t.hSpeed.toFixed(1);
    e.vs.textContent = (t.vSpeed >= 0 ? '+' : '') + t.vSpeed.toFixed(1);
    e.hdg.textContent = `${String(Math.round(t.heading) % 360).padStart(3, '0')}°`;
    e.hdgc.textContent = compass(t.heading);
    e.gim.textContent = gimbalError ? '—' : gimbalPitch.toFixed(1);
    // Powiększenie kamery gimbala (P4 etap 3): krotność i obiektyw; profil bez danych zoomu („Mini4”) – stałe 1×
    e.zoom.textContent = formatZoom(zoom?.factor ?? 1);
    e.lens.textContent = zoom?.enabled ? (LENS_LABELS[zoom.lensId] ?? '—') : 'do uzupełnienia';
    const md = modeDisplay(PROFILES[profileId], t.mode);
    e.mode.textContent = md.code;
    e.modeName.textContent = md.name;
    e.prof.textContent = profileLabel;
    e.cam.textContent = cameraLabel;
    e.state.textContent = `${t.landed ? 'na ziemi' : 'w locie'} · ${inputLabel}`;
    const over = t.altitude > ALT_LIMIT;
    e.warn.hidden = !over;
    this.root.classList.toggle('over-limit', over);
    if (t.fallback.length) {
      e.fallback.hidden = false;
      e.fallback.textContent = `Brak danych trybu ${t.mode} (${t.fallback.join(', ')}) – użyto wartości S (max)`;
    } else e.fallback.hidden = true;
  }
}
