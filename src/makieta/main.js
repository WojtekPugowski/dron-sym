// Makieta P2 – ekrany (atrapa). Bez podłączenia do rdzenia src/sim/core ani do fizyki.
import {
  AREAS, CATEGORIES, CATEGORY_LATER, CONTROLLERS, CONTROLLER_BUTTONS, DEBRIEF_BLOCKS, FLIGHT_BAR,
  GUGIK_NOTICE, INSTRUCTOR_BLOCKS, KK_RPA52_CONDITIONS, KK_RPA52_PROCEDURE, MESSAGES, MOCKUP_BADGE,
  OVERLAY, PROFILES, PROFILE_BASIS_NOTE, SETTINGS, SETTINGS_REF, STAN_NA,
  COMPASS, TELEMETRY, TELEMETRY_NOTE, TELEMETRY_OTHER, tileLabel, tileTitle, UI, ZONES_AREA1, ZONES_DISCLAIMER, profileAvailability,
} from './data.js';

const state = {
  screen: 'exercise',
  category: 'open',
  profile: '4t',
  area: 'area1',
  controller: 'keyboard',
  selfStudy: false,
  zonesChecked: false,
  settingsOpen: false,
  overlayEnabled: OVERLAY.defaultEnabled,
};

const root = document.getElementById('app');

function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) { if (typeof v === 'function') el.addEventListener(k.slice(2), v); }
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

const badge = (step) => h('span', { class: 'mock' }, MOCKUP_BADGE(step));
const area = () => AREAS.find((a) => a.id === state.area);

function sourceNotice() {
  const a = area();
  return h('div', { class: 'source', id: 'gugik-notice' },
    a.notice, a.noticeNote ? h('span', { class: 'mock' }, a.noticeNote) : null);
}

function fixProfileForCategory() {
  if (!profileAvailability(state.profile, state.category).available) {
    const first = PROFILES.find((p) => profileAvailability(p.id, state.category).available);
    state.profile = first ? first.id : '';
  }
}

// ---------- 1 – wybór ćwiczenia ----------
function screenExercise() {
  const e = UI.exercise;
  return h('section', { class: 'screen' },
    h('h2', null, e.heading),
    h('fieldset', null,
      h('legend', null, e.category, ' ', badge('P3')),
      CATEGORIES.map((c) => h('label', { class: 'row' },
        h('input', {
          type: 'radio', name: 'cat', checked: state.category === c.id,
          onchange: () => { state.category = c.id; fixProfileForCategory(); render(); },
        }), c.label)),
      h('label', { class: 'row disabled' },
        h('input', { type: 'radio', disabled: true }),
        `${CATEGORY_LATER.label} – ${CATEGORY_LATER.reason}`)),
    h('fieldset', null,
      h('legend', null, e.profile, ' ', badge('P3')),
      PROFILES.map((p) => {
        const av = profileAvailability(p.id, state.category);
        return h('label', { class: av.available ? 'row' : 'row disabled' },
          h('input', {
            type: 'radio', name: 'profile', disabled: !av.available, checked: state.profile === p.id,
            onchange: () => { state.profile = p.id; render(); },
          }),
          p.label, av.available ? '' : h('span', { class: 'reason' }, ` – ${av.reason}`));
      }),
      h('p', { class: 'muted small' }, PROFILE_BASIS_NOTE)),
    h('fieldset', null,
      h('legend', null, e.area, ' ', badge('P5')),
      AREAS.map((a) => h('label', { class: 'row' },
        h('input', {
          type: 'radio', name: 'area', checked: state.area === a.id,
          onchange: () => { state.area = a.id; render(); },
        }), `${a.label} (${a.size})`))),
    h('fieldset', null,
      h('legend', null, e.controller, ' ', badge('P4')),
      h('select', { onchange: (ev) => { state.controller = ev.target.value; } },
        CONTROLLERS.map((c) => h('option', { value: c.id, selected: state.controller === c.id }, c.label)))),
    h('label', { class: 'row' },
      h('input', {
        type: 'checkbox', checked: state.selfStudy,
        onchange: (ev) => { state.selfStudy = ev.target.checked; },
      }), e.selfStudy, ' ', badge('P14')),
    h('div', { class: 'actions' },
      h('button', { class: 'primary', onclick: () => go('zones') }, e.next)));
}

// ---------- 2 – strefy przed lotem ----------
function zoneMap() {
  const a = area();
  const svg = `<svg viewBox="0 0 240 240" role="img" aria-label="${UI.zones.map}">
    <rect x="20" y="20" width="200" height="200" class="map-area"/>
    <circle cx="120" cy="120" r="5" class="map-ref"/>
    <text x="128" y="116" class="map-text">punkt odniesienia</text>
    <text x="24" y="36" class="map-text">${a.label}</text>
    <text x="24" y="214" class="map-text">${a.size}</text>
  </svg>`;
  const wrap = h('div', { class: 'map' });
  wrap.innerHTML = svg;
  wrap.append(h('p', { class: 'muted small' }, UI.zones.mapNote, ' ', badge('P5')));
  return wrap;
}

function zoneConditions() {
  const z = UI.zones;
  const rows = KK_RPA52_CONDITIONS[state.category];
  return h('table', null,
    h('thead', null, h('tr', null, [z.colRange, z.colPlan, z.colCheckIn, z.colWait, z.colOther].map((t) => h('th', null, t)))),
    h('tbody', null, rows.map((r) => h('tr', null,
      [r.range, r.plan, r.checkIn, r.wait, r.other].map((t) => h('td', null, t))))));
}

function screenZones() {
  const z = UI.zones;
  const isArea1 = state.area === 'area1';
  return h('section', { class: 'screen' },
    h('h2', null, z.heading),
    h('div', { class: 'two-col' },
      zoneMap(),
      h('div', { class: 'prose' },
        h('h3', null, z.zonesHeading, ' ', badge('P16')),
        isArea1
          ? h('ul', null, ZONES_AREA1.map((s) => h('li', null, h('b', null, s.name), ` – ${s.type}; `, h('em', null, s.note))))
          : h('p', null, z.noZones),
        isArea1 ? h('h3', null, z.procedure) : null,
        isArea1 ? h('ol', null, KK_RPA52_PROCEDURE.map((s) => h('li', null, s))) : null,
        isArea1 ? h('h3', null, z.conditions) : null,
        isArea1 ? zoneConditions() : null)),
    h('div', { class: 'disclaimer' }, `${ZONES_DISCLAIMER} · stan na ${STAN_NA}`),
    h('h3', null, z.questions),
    h('label', { class: 'row' },
      h('input', {
        type: 'checkbox', checked: state.zonesChecked,
        onchange: (ev) => { state.zonesChecked = ev.target.checked; render(); },
      }), z.checked),
    h('div', { class: 'actions' },
      h('button', { onclick: () => go('exercise') }, z.back),
      h('button', { class: 'primary', disabled: !state.zonesChecked, onclick: () => go('flight') }, z.start)),
    sourceNotice());
}

// ---------- nakładka szkoleniowa ----------
function overlayBlock(categoryId, { preview } = {}) {
  const v = OVERLAY.variants[categoryId];
  return h('div', { class: 'overlay' },
    h('h4', null, `${OVERLAY.title} – ${v.title}`, preview ? ' (podgląd)' : ''),
    v.rows.map((r) => h('div', { class: 'ov-row' },
      h('span', null, r.label), ' ', h('b', null, r.value),
      r.limit ? h('span', { class: 'muted' }, ` · ${r.limit}`) : null,
      ' ', h('span', { class: 'mock' }, r.note))),
    badge(categoryId === 'open' ? OVERLAY.logikaTerrain : OVERLAY.logika),
    h('p', { class: 'muted small' }, OVERLAY.note));
}

// ---------- kompas (wskaźnik położenia) ----------
// Ikona drona rysowana od zera: sylwetka X, cztery kółka (śmigła), przód – grot strzałki w kolorze akcentu.
// Ikona jest stała (grot zawsze w górę); obraca się pierścień kompasu.
function droneIcon() {
  return `<g class="c-drone-icon">
    <line x1="82" y1="118" x2="118" y2="82" class="c-arm"/><line x1="118" y1="118" x2="82" y2="82" class="c-arm"/>
    <circle cx="80" cy="120" r="9" class="c-prop"/><circle cx="120" cy="120" r="9" class="c-prop"/>
    <circle cx="80" cy="80" r="9" class="c-prop front"/><circle cx="120" cy="80" r="9" class="c-prop front"/>
    <rect x="92" y="92" width="16" height="16" rx="4" class="c-body"/>
    <polygon points="100,56 110,76 100,70 90,76" class="c-arrow"/>
  </g>`;
}

function compass() {
  const c = COMPASS;
  const R = 74;
  const pt = (deg, r) => {
    const a = ((deg - c.heading) * Math.PI) / 180; // pierścień obraca się o kurs; znaczniki razem z nim
    return [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
  };
  let g = '';
  for (let d = 0; d < 360; d += c.tickEvery) {
    const [x1, y1] = pt(d, R);
    const [x2, y2] = pt(d, d % c.numberEvery === 0 ? R - 8 : R - 4);
    g += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="c-tick"/>`;
    if (d % 90 === 0) {
      const [tx, ty] = pt(d, R + 11);
      g += `<text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" class="c-card">${c.cardinals[d / 90]}</text>`;
    }
  }
  const [hx, hy] = pt(c.home.bearing, R - 14);
  const [px, py] = pt(c.pilot.bearing, R - 14);
  g += `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="7" class="c-home"/>`;
  g += `<text x="${hx.toFixed(1)}" y="${(hy + 3.5).toFixed(1)}" class="c-home-t">${c.home.symbol}</text>`;
  g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" class="c-pilot"/>`;
  const svg = `<svg viewBox="0 0 200 200" role="img" aria-label="${c.title}">
    <circle cx="100" cy="100" r="${R + 20}" class="c-bg"/>
    <circle cx="100" cy="100" r="${R}" class="c-ring"/>${g}${droneIcon()}
    <polygon points="100,24 95,15 105,15" class="c-top"/>
  </svg>`;
  const holder = h('div');
  holder.innerHTML = svg;
  return h('div', { class: 'compass' },
    h('div', { class: 'c-head' }, String(c.heading).padStart(3, '0'), h('span', { class: 'muted small' }, ` ${c.headingLabel}`)),
    holder);
}

// Podpis kompasu i uwagi do etykiet – pod ekranem kamery (poza pasem telemetrii).
function telemetryNotes() {
  const c = COMPASS;
  return h('div', { class: 'small muted tnotes' },
    h('div', null, c.title, ' ', badge(c.logika), ' ', h('span', { class: 'illus' }, 'ILUSTRACYJNE'), ' ', c.note),
    h('ul', null, c.legend.map((l) => h('li', null, l))),
    h('ul', null, [...TELEMETRY, ...TELEMETRY_OTHER].filter((t) => t.hint).map((t) => h('li', null, `${t.label}: ${t.hint}`))));
}

function tiles(side) {
  return [...TELEMETRY, ...TELEMETRY_OTHER].filter((t) => t.side === side).map((t) => h('div', { class: 'tile', title: tileTitle(t) },
    h('span', { class: 'tl' }, tileLabel(t)), h('b', null, t.value), h('span', { class: 'ta' }, `(${t.abbr})`)));
}

// ---------- 3 – lot ----------
function screenFlight() {
  const f = UI.flight;
  const msgs = h('ul', { class: 'msgs' }, MESSAGES.map((m) => h('li', { class: m.todo ? 'todo' : '' },
    h('b', null, m.pl), ' ', h('span', { class: 'status' }, m.status), ' ', m.note ? h('span', { class: 'muted' }, m.note) : null,
    ' ', badge(m.logika))));
  const settings = h('div', { class: 'settings' },
    h('h3', null, f.settingsHeading),
    h('p', { class: 'muted small' }, `${f.illustrative}: ${SETTINGS_REF}.`),
    h('table', null,
      h('thead', null, h('tr', null, [f.colSetting, f.colOptions, f.colDefault, f.colSource].map((t) => h('th', null, t)))),
      h('tbody', null, SETTINGS.map((s) => h('tr', null,
        h('td', null, s.label, ' ', badge(s.logika)),
        h('td', null, s.options.join(' / ')),
        h('td', null, s.def, s.ilustracyjne ? h('span', { class: 'illus' }, ' ILUSTRACYJNE') : null),
        h('td', { class: 'small' }, s.source))))),
    h('button', { onclick: () => { state.settingsOpen = false; render(); } }, f.settingsClose));
  return h('section', { class: 'screen' },
    h('h2', null, f.heading),
    h('div', { class: 'statusbar' }, FLIGHT_BAR.map((b) => h('span', { class: 'chip' },
      `${b.label}: ${b.value}`, b.ilustracyjne ? h('span', { class: 'illus' }, ' ILUSTRACYJNE') : null, ' ', badge(b.logika)))),
    h('div', { class: 'flight' },
      h('div', { class: 'camera' },
        h('div', { class: 'muted' }, f.camera, ' ', badge('P15')),
        state.overlayEnabled ? overlayBlock(state.category) : null,
        h('div', { class: 'band' },
          h('div', { class: 'trow' }, tiles('left')),
          compass(),
          h('div', { class: 'trow' }, tiles('right')))),
      h('div', { class: 'buttons' },
        CONTROLLER_BUTTONS.map((b) => h('button', {
          onclick: b.id === 'settings' ? () => { state.settingsOpen = !state.settingsOpen; render(); } : null,
        }, b.label, h('span', { class: 'mock' }, MOCKUP_BADGE(b.logika)))))),
    telemetryNotes(),
    h('p', { class: 'muted small' }, TELEMETRY_NOTE),
    state.settingsOpen ? settings : null,
    h('h3', null, f.messages), msgs,
    h('div', { class: 'actions' }, h('button', { class: 'primary', onclick: () => go('debrief') }, f.end)),
    sourceNotice());
}

// ---------- 4 – omówienie ----------
function screenDebrief() {
  return h('section', { class: 'screen' },
    h('h2', null, UI.debrief.heading, ' ', badge('P14')),
    h('ul', null, DEBRIEF_BLOCKS.map((b) => h('li', null, b, ' ', badge('P14')))),
    h('div', { class: 'actions' }, h('button', { onclick: () => go('exercise') }, UI.debrief.back)));
}

// ---------- 5 – panel instruktora ----------
function instructorBlock(b) {
  return h('div', { class: b.disabledReason ? 'block disabled' : 'block' },
    h('b', null, b.label), b.value ? ` ${b.value}` : '', ' ', b.note ? h('span', { class: 'muted' }, b.note) : null,
    b.disabledReason ? h('div', { class: 'reason' }, b.disabledReason) : null, ' ', badge(b.logika),
    b.actions ? h('div', { class: 'actions' }, b.actions.map((a) => h('button', { title: `${a.label} · ${MOCKUP_BADGE(a.logika)}` },
      a.label, h('span', { class: 'mock' }, MOCKUP_BADGE(a.logika))))) : null);
}

// Jedna kolumna, wyśrodkowana (max ok. 1200 px): nakładka szkoleniowa → zapis lotu → pozostałe pozycje.
function screenInstructor() {
  const i = UI.instructor;
  return h('section', { class: 'screen' },
    h('h2', null, i.heading, ' ', badge('P13')),
    h('div', { class: 'single' },
      h('h3', null, i.overlayHeading),
      h('label', { class: 'row' },
        h('input', {
          type: 'checkbox', id: 'overlay-toggle', checked: state.overlayEnabled,
          onchange: (ev) => { state.overlayEnabled = ev.target.checked; render(); },
        }), OVERLAY.toggleLabel, ' ', badge(OVERLAY.logikaToggle)),
      h('h3', null, i.previewHeading),
      overlayBlock('open', { preview: true }),
      overlayBlock('special', { preview: true }),
      h('h3', null, i.blocksHeading),
      INSTRUCTOR_BLOCKS.map(instructorBlock)));
}

const SCREENS = { exercise: screenExercise, zones: screenZones, flight: screenFlight, debrief: screenDebrief, instructor: screenInstructor };

function go(id) { state.screen = id; render(); }

function render() {
  root.className = `screen-${state.screen}`;
  root.replaceChildren(
    h('header', null,
      h('h1', null, UI.title),
      h('p', { class: 'banner' }, UI.banner),
      h('nav', null, UI.screens.map((s) => h('button', {
        class: s.id === state.screen ? 'tab active' : 'tab', onclick: () => go(s.id),
      }, s.label)))),
    SCREENS[state.screen]());
}

render();
