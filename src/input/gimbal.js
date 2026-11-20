// Gimbal: tryb "prędkość" (domyślny) i "kąt".
//   rate:  gimbalRate = gimbal (-1..1), gimbalPitch += gimbalRate * maxRate * dt, przycięte do [pitchMin, pitchMax]
//   angle: gimbal -1..1 liniowo → [pitchMin, pitchMax]
import { GIMBAL } from '../config.js';

export const isProfileComplete = (p) =>
  !!p && [p.pitchMin, p.pitchMax, p.maxRate].every(Number.isFinite) && p.pitchMax > p.pitchMin;

export class GimbalController {
  constructor({ mode = GIMBAL.defaultMode, profile = GIMBAL.defaultProfile, profiles = GIMBAL.profiles, maxDt = GIMBAL.maxDt } = {}) {
    this.profiles = profiles;
    this.maxDt = maxDt;
    this.mode = mode;
    this.rate = 0;
    this.pitch = 0;
    this.error = null;
    this.setProfile(profile);
  }

  setMode(mode) {
    if (mode !== 'rate' && mode !== 'angle') throw new Error(`Nieznany tryb gimbala: ${mode}`);
    this.mode = mode;
  }

  setProfile(name) {
    this.profileName = name;
    this.profile = this.profiles[name];
    if (!isProfileComplete(this.profile)) {
      this.error = `Profil "${name}" niekompletny – uzupełnij pitchMin/pitchMax/maxRate w src/config.js`;
      return false;
    }
    this.error = null;
    this.pitch = Math.min(this.profile.pitchMax, Math.max(this.profile.pitchMin, this.pitch));
    return true;
  }

  /** input: znormalizowane CAM (-1..1, po deadzone), dt w sekundach. Zwraca gimbalPitch. */
  update(input, dt) {
    this.rate = input;
    if (this.error) return this.pitch;
    const { pitchMin, pitchMax, maxRate } = this.profile;
    if (this.mode === 'rate') {
      const step = Math.min(Math.max(dt, 0), this.maxDt);
      this.pitch += input * maxRate * step;
    } else {
      this.pitch = pitchMin + ((input + 1) / 2) * (pitchMax - pitchMin);
    }
    this.pitch = Math.min(pitchMax, Math.max(pitchMin, this.pitch));
    return this.pitch;
  }
}
