import { normalizeAngle } from '../utils/index';

export interface Longitudes { sunLon: number; moonLon: number }

const UNIX_EPOCH_JD = 2440587.5;
const J2000_JD = 2451545.0;
const DAY_MS = 86400000;
const DAYS_PER_CENTURY = 36525;
const RAD = Math.PI / 180;
// Lahiri for 2026, when even the ayanamsa needs the missing Swiss Ephemeris.
const DEFAULT_AYANAMSA = 24.17;

/** Tropical longitudes from the Swiss Ephemeris; throws where swisseph is missing. */
function swissLongitudes(dt: Date): Longitudes {
  const { Ephemeris } = require('./ephemeris');
  const eph = new Ephemeris();
  return { sunLon: eph.calculatePosition(dt, 'Sun').longitude, moonLon: eph.calculatePosition(dt, 'Moon').longitude };
}

/** Tropical longitudes, Jean Meeus low precision. */
function meeusLongitudes(dt: Date): Longitudes {
  const T = (dt.getTime() / DAY_MS + UNIX_EPOCH_JD - J2000_JD) / DAYS_PER_CENTURY;
  const L0 = normalizeAngle(280.46646 + 36000.76983 * T);
  const Mrad = normalizeAngle(357.52911 + 35999.05029 * T) * RAD;
  const C = (1.914602 - 0.004817 * T) * Math.sin(Mrad) + 0.019993 * Math.sin(2 * Mrad) + 0.000289 * Math.sin(3 * Mrad);
  const Lm = normalizeAngle(218.3165 + 481267.8813 * T);
  const MmRad = normalizeAngle(134.9634 + 477198.8676 * T) * RAD;
  const FRad = normalizeAngle(93.2721 + 483202.0175 * T) * RAD;
  const moonCorr = 6.289 * Math.sin(MmRad)
                 - 1.274 * Math.sin(MmRad - 2 * FRad)
                 + 0.658 * Math.sin(2 * FRad)
                 - 0.186 * Math.sin(Mrad)
                 - 0.114 * Math.sin(2 * FRad)
                 + 0.059 * Math.sin(2 * MmRad)
                 - 0.057 * Math.sin(MmRad - 2 * FRad + Mrad)
                 + 0.053 * Math.sin(MmRad + 2 * FRad)
                 + 0.046 * Math.sin(2 * FRad - Mrad)
                 + 0.041 * Math.sin(MmRad - Mrad);
  return { sunLon: normalizeAngle(L0 + C), moonLon: normalizeAngle(Lm + moonCorr) };
}

/**
 * Sidereal Sun and Moon longitudes at `dt` for ayanamsa `ayan`. Falls back to
 * Meeus where the Swiss Ephemeris cannot load (a React Native build without the
 * bridge), so a panchang still renders there, a little less precisely.
 */
export function computeLongitudes(dt: Date, ayan: number): Longitudes {
  let tropical: Longitudes;
  try {
    tropical = swissLongitudes(dt);
  } catch {
    tropical = meeusLongitudes(dt);
  }
  return { sunLon: normalizeAngle(tropical.sunLon - ayan), moonLon: normalizeAngle(tropical.moonLon - ayan) };
}

/** Lahiri ayanamsa at `dt`, or the 2026 value where the Swiss Ephemeris cannot load. */
export function lahiriAyanamsa(dt: Date): number {
  try {
    const { Ephemeris } = require('./ephemeris');
    return new Ephemeris().calculate_lahiri_ayanamsa(dt);
  } catch {
    return DEFAULT_AYANAMSA;
  }
}
