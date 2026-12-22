/**
 * Mean ayanamsa (no nutation), as 2.x returned it: the value at J2000 plus the
 * IAU 2006 general precession in longitude since then. ayanamsa.check.js holds
 * it to the values recorded from 2.3.13, 1900-2100: Lahiri 0.000″, KP 0.001″
 * worst. (IAU 1976 precession leaves 0.3″.)
 */
export type AyanamsaSystem = 'lahiri' | 'kp';

const J2000_JD = 2451545;
const DAYS_PER_CENTURY = 36525;
const ARCSEC_PER_DEG = 3600;

/** Ayanamsa at J2000, degrees: Lahiri (Chitrapaksha) and Krishnamurti (KP). */
const AT_J2000: Record<AyanamsaSystem, number> = {
  lahiri: 23.85709236277,
  kp: 23.76024003873,
};

/** IAU 2006 (Capitaine et al. 2003) general precession in longitude p_A, arcseconds. */
const P_A = [5028.796195, 1.1054348, 0.00007964, -0.000023857];

function precessionArcsec(T: number): number {
  return P_A.reduce((sum, c, i) => sum + c * T ** (i + 1), 0);
}

/** Mean ayanamsa in degrees at a Julian Day (UT; the UT/TT difference is < 0.001″ here). */
export function ayanamsaDeg(jdUT: number, system: AyanamsaSystem): number {
  const base = AT_J2000[system];
  if (base === undefined) throw new RangeError(`unknown ayanamsa "${system}"; 3.0.0 supports lahiri and kp`);
  return base + precessionArcsec((jdUT - J2000_JD) / DAYS_PER_CENTURY) / ARCSEC_PER_DEG;
}
