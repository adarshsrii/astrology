"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ayanamsaDeg = void 0;
const J2000_JD = 2451545;
const DAYS_PER_CENTURY = 36525;
const ARCSEC_PER_DEG = 3600;
/** Ayanamsa at J2000, degrees: Lahiri (Chitrapaksha) and Krishnamurti (KP). */
const AT_J2000 = {
    lahiri: 23.85709236277,
    kp: 23.76024003873,
};
/** IAU 2006 (Capitaine et al. 2003) general precession in longitude p_A, arcseconds. */
const P_A = [5028.796195, 1.1054348, 0.00007964, -0.000023857];
function precessionArcsec(T) {
    return P_A.reduce((sum, c, i) => sum + c * T ** (i + 1), 0);
}
/** Mean ayanamsa in degrees at a Julian Day (UT; the UT/TT difference is < 0.001″ here). */
function ayanamsaDeg(jdUT, system) {
    const base = AT_J2000[system];
    if (base === undefined)
        throw new RangeError(`unknown ayanamsa "${system}"; 3.0.0 supports lahiri and kp`);
    return base + precessionArcsec((jdUT - J2000_JD) / DAYS_PER_CENTURY) / ARCSEC_PER_DEG;
}
exports.ayanamsaDeg = ayanamsaDeg;
