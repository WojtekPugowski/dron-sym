import { describe, it, expect } from 'vitest';
import {
  PROFILES, ACCESSORIES, FLIGHT_CATEGORIES, REGULATOR_MODES, F_POSITIONS, DEFAULT_F_POSITION, DEFAULT_SWITCH,
  FALLBACK_CHAIN, effectiveMode, regulatorModes, profileAvailability, composeProfile, gimbalProfiles, profileOptions, resolveProfile,
} from '../src/profiles.js';
import * as makieta from '../src/makieta/data.js';

describe('profile – tryby (P3)', () => {
  it('pozycje przełącznika: 4T – F / N / S, Mini4 – A / N / S; tryby regulatora', () => {
    expect(PROFILES.m4t.modes).toEqual(['F', 'N', 'S']);
    expect(PROFILES['m4t-c5'].modes).toEqual(['F', 'N', 'S']);
    expect(PROFILES.mini4pro.modes).toEqual(['A', 'N', 'S']);
    expect(regulatorModes(PROFILES.m4t)).toEqual(['T', 'A', 'N', 'S']);
    expect(regulatorModes(PROFILES.mini4pro)).toEqual(['A', 'N', 'S']);
    expect(REGULATOR_MODES).toEqual(['T', 'A', 'N', 'S']);
    expect(F_POSITIONS).toEqual(['T', 'A']);
  });

  it('wartości domyślne: pozycja F = A (decyzja 21.11.2026), przełącznik N (instr. s. 21)', () => {
    expect(DEFAULT_F_POSITION).toBe('A');
    expect(DEFAULT_SWITCH).toBe('N');
  });

  it('dane każdego trybu regulatora istnieją jako klucz (wartość albo null); brak trybu C w kodzie', () => {
    for (const p of Object.values(PROFILES)) {
      for (const f of ['ascent', 'descent', 'horizontal']) {
        expect(Object.keys(p[f]).sort(), `${p.id}.${f}`).toEqual([...regulatorModes(p)].sort());
        expect(p[f]).not.toHaveProperty('C');
      }
      for (const f of ['ascent', 'descent', 'horizontal']) expect(p[f].S, `${p.id}.${f}.S`).not.toBeNull(); // koniec łańcucha zastępczego
    }
  });

  it('effectiveMode: F → pozycja F; N, S bez zmian; Mini4 A; błędy po polsku', () => {
    expect(effectiveMode(PROFILES.m4t, 'F', 'A')).toBe('A');
    expect(effectiveMode(PROFILES.m4t, 'F', 'T')).toBe('T');
    expect(effectiveMode(PROFILES.m4t, 'F')).toBe('A');
    expect(effectiveMode(PROFILES.m4t, 'N', 'T')).toBe('N');
    expect(effectiveMode(PROFILES.mini4pro, 'A')).toBe('A');
    expect(() => effectiveMode(PROFILES.mini4pro, 'F')).toThrow(/nie istnieje w profilu „Mini4”/);
    expect(() => effectiveMode(PROFILES.m4t, 'C')).toThrow(/nie istnieje/);
    expect(() => effectiveMode(PROFILES.m4t, 'F', 'X')).toThrow(/„T” albo „A”/);
  });

  it('4T: T = 2,8 m/s (instr. s. 25); N i A bez danych (do uzupełnienia); T pion wg N', () => {
    const p = PROFILES.m4t;
    expect(p.horizontal.T).toBe(2.8);
    expect([p.horizontal.N, p.ascent.N, p.descent.N, p.horizontal.A, p.ascent.A, p.descent.A, p.ascent.T, p.descent.T]).toEqual(Array(8).fill(null));
    expect(FALLBACK_CHAIN.T).toEqual(['N', 'S']);
  });

  it('Mini4: A = górny limit N, oznaczone jako ilustracyjne', () => {
    const p = PROFILES.mini4pro;
    expect([p.horizontal.A, p.ascent.A, p.descent.A]).toEqual([p.horizontal.N, p.ascent.N, p.descent.N]);
    expect(p.verified.modeA).toBe(false);
    expect(p.notes.modeA).toMatch(/ilustracyjne/);
  });
});

describe('profile – model + akcesoria', () => {
  it('„4T + zestaw C5” (m4t-c5): +185 g, klasa C5, wyposażenie FTS – źródło wtórne, verified: false', () => {
    const c5 = PROFILES['m4t-c5'];
    expect(c5).toMatchObject({ id: 'm4t-c5', label: '4T + zestaw C5', model: 'm4t', accessories: ['zestaw-c5'], massG: 1219 + 185, uasClass: 'C5', equipment: ['FTS'] });
    expect(ACCESSORIES['zestaw-c5']).toMatchObject({ massDeltaG: 185, uasClass: 'C5', verified: false });
    expect(ACCESSORIES['zestaw-c5'].source).toMatch(/wtórne/);
    expect(Object.values(ACCESSORIES['zestaw-c5'].params)).toEqual([null, null, null, null]); // do uzupełnienia
    // FTS – niezweryfikowane (przykład z architektury §2.3, do potwierdzenia w 2019/945 część 16)
    expect(ACCESSORIES['zestaw-c5'].equipmentVerified).toBe(false);
    expect(ACCESSORIES['zestaw-c5'].equipmentSource).toMatch(/architektury §2\.3.*2019\/945 część 16/);
    expect(c5.verified.equipment).toBe(false);
  });

  it('zestaw C5 nie zmienia osiągów; limity „z akcesoriami” 6/6 – osobne pole (decyzja 23.11.2026)', () => {
    const c5 = PROFILES['m4t-c5'];
    for (const f of ['ascent', 'descent', 'horizontal', 'accessoryLimits', 'params', 'gimbalTilt']) expect(c5[f]).toEqual(PROFILES.m4t[f]);
    expect(PROFILES.m4t.uasClass).toBe('C2');
    expect(PROFILES.m4t.accessories).toEqual([]);
  });

  it('composeProfile nie zmienia modelu bazowego; nieznane akcesorium – błąd', () => {
    const before = structuredClone(PROFILES.m4t);
    composeProfile(PROFILES.m4t, { id: 'x', label: 'x', accessoryIds: ['zestaw-c5'], allowedCategories: ['szczegolna'] });
    expect(PROFILES.m4t).toEqual(before);
    expect(() => composeProfile(PROFILES.m4t, { id: 'x', label: 'x', accessoryIds: ['nie-ma'], allowedCategories: [] })).toThrow(/Nieznane akcesorium/);
  });

  it('gimbalProfiles obejmuje m4t-c5 z zakresem 4T', () => {
    expect({ ...gimbalProfiles()['m4t-c5'], label: '4T' }).toEqual(gimbalProfiles().m4t);
  });
});

describe('profile × kategoria lotu (decyzja 22.11.2026)', () => {
  it('macierz: Mini4 – otwarta; 4T – obie; 4T + zestaw C5 – szczególna; brak profilu C6', () => {
    expect(FLIGHT_CATEGORIES).toEqual(['otwarta', 'szczegolna']);
    expect(Object.keys(PROFILES).sort()).toEqual(['m4t', 'm4t-c5', 'mini4pro']);
    expect(profileAvailability('mini4pro', 'otwarta')).toEqual({ available: true, reason: '' });
    expect(profileAvailability('mini4pro', 'szczegolna')).toEqual({ available: false, reason: 'tylko kategoria otwarta' });
    expect(profileAvailability('m4t', 'otwarta').available).toBe(true);
    expect(profileAvailability('m4t', 'szczegolna').available).toBe(true);
    expect(profileAvailability('m4t-c5', 'otwarta')).toEqual({ available: false, reason: 'tylko kategoria szczególna (STS-01)' });
    expect(profileAvailability('m4t-c5', 'szczegolna').available).toBe(true);
    expect(profileAvailability('c6', 'szczegolna')).toEqual({ available: false, reason: 'nieznany profil' });
    expect(profileAvailability('m4t', 'A3').available).toBe(false);
    for (const p of Object.values(PROFILES)) expect(p.uasClass).not.toBe('C6');
  });

  it('zgodność z macierzą makiety P2 (identyfikatory ujednolicone w etapie 6)', () => {
    const ids = { mini4: 'mini4pro', '4t': 'm4t', '4t-c5': 'm4t-c5' };
    const cats = { open: 'otwarta', special: 'szczegolna' };
    for (const mp of makieta.PROFILES.filter((p) => !p.later)) {
      const id = ids[mp.id];
      expect(id, mp.id).toBeDefined();
      expect(PROFILES[id].label).toBe(mp.label);
      expect([...PROFILES[id].allowedCategories].sort()).toEqual(mp.categories.map((c) => cats[c]).sort());
      for (const c of Object.keys(cats)) {
        const a = makieta.profileAvailability(mp.id, c);
        const b = profileAvailability(id, cats[c]);
        expect(b.available, `${id}/${c}`).toBe(a.available);
        expect(b.reason).toBe(a.reason);
      }
    }
    expect(makieta.PROFILES.filter((p) => p.later).map((p) => p.id)).toEqual(['c6']);
  });
});

describe('filtr profili według kategorii (interfejs)', () => {
  it('profileOptions: niedostępne z przyczyną w etykiecie, dostępne bez', () => {
    const open = profileOptions('otwarta');
    expect(open.map((o) => [o.id, o.available])).toEqual([['mini4pro', true], ['m4t', true], ['m4t-c5', false]]);
    expect(open.find((o) => o.id === 'm4t-c5').text).toBe('4T + zestaw C5 – tylko kategoria szczególna (STS-01)');
    expect(open.find((o) => o.id === 'm4t').text).toBe('4T');
    const special = profileOptions('szczegolna');
    expect(special.map((o) => [o.id, o.available])).toEqual([['mini4pro', false], ['m4t', true], ['m4t-c5', true]]);
    expect(special[0].text).toBe('Mini4 – tylko kategoria otwarta');
    expect(profileOptions('otwarta').some((o) => /C6/.test(o.label))).toBe(false);
  });

  it('resolveProfile: ten sam profil, gdy dostępny; inaczej pierwszy dostępny', () => {
    expect(resolveProfile('m4t', 'otwarta')).toBe('m4t');
    expect(resolveProfile('m4t', 'szczegolna')).toBe('m4t');
    expect(resolveProfile('mini4pro', 'szczegolna')).toBe('m4t'); // Mini4 niedostępny w szczególnej
    expect(resolveProfile('m4t-c5', 'otwarta')).toBe('mini4pro'); // C5 niedostępny w otwartej
    expect(resolveProfile('nie-ma', 'otwarta')).toBe('mini4pro');
  });
});
