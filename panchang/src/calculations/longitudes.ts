import { normalizeAngle } from '../utils/index';
import { julianDayUT, tropicalLongitude } from './astro';
import { ayanamsaDeg } from './ayanamsa';

export interface Longitudes { sunLon: number; moonLon: number }

/** Sidereal Sun and Moon longitudes at `dt` for ayanamsa `ayan`. */
export function computeLongitudes(dt: Date, ayan: number): Longitudes {
  const jd = julianDayUT(dt);
  return {
    sunLon: normalizeAngle(tropicalLongitude(jd, 'Sun') - ayan),
    moonLon: normalizeAngle(tropicalLongitude(jd, 'Moon') - ayan),
  };
}

/** Lahiri ayanamsa at `dt`. */
export function lahiriAyanamsa(dt: Date): number {
  return ayanamsaDeg(julianDayUT(dt), 'lahiri');
}

/**
 * Drik Panchang's Lahiri, for the daily panchang: 24.29" above ours (and
 * 2.3.13's), on all 15 of Drik's dated pages for 2026-27 to within 0.02", and
 * the same definition drifts under 0.05" from 1900 to 2100. With it nakshatra
 * and yoga times match Drik's pages (drik.check.js); charts, dasha and gochar
 * keep plain Lahiri so dasha dates stay within a day of 2.3.13 (owner,
 * 2026-12-22). Vrat Sankranti keeps its own fit to Drik's moments (vratDays.ts).
 */
const DRIK_LAHIRI_OFFSET_DEG = 24.29 / 3600;

export function panchangAyanamsa(dt: Date): number {
  return lahiriAyanamsa(dt) + DRIK_LAHIRI_OFFSET_DEG;
}
