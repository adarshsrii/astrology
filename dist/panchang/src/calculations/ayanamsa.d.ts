/**
 * Mean ayanamsa (no nutation), as 2.x returned it: the value at J2000 plus the
 * IAU 2006 general precession in longitude since then. ayanamsa.check.js holds
 * it to the values recorded from 2.3.13, 1900-2100: Lahiri 0.000″, KP 0.001″
 * worst. (IAU 1976 precession leaves 0.3″.)
 */
export type AyanamsaSystem = 'lahiri' | 'kp';
/** Mean ayanamsa in degrees at a Julian Day (UT; the UT/TT difference is < 0.001″ here). */
export declare function ayanamsaDeg(jdUT: number, system: AyanamsaSystem): number;
