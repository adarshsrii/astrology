"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ascendantAndMC = void 0;
/**
 * Tropical ascendant and midheaven from apparent sidereal time and the true
 * obliquity (Meeus ch. 13; the ascendant is the ecliptic point rising due east).
 * ascendant.check.js holds both to 2.3.13's answers, Singapore to Tromsø.
 */
const astro_1 = require("./astro");
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const HALF_CIRCLE = 180;
const normalize = (deg) => ((deg % 360) + 360) % 360;
function ascendantAndMC(jdUT, site) {
    // Number(): callers pass form strings too, and '+' would concatenate them.
    const ramc = ((0, astro_1.apparentSiderealTimeDeg)(jdUT) + Number(site.lon)) * RAD;
    const eps = (0, astro_1.trueObliquityDeg)(jdUT) * RAD;
    const mc = Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps));
    const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(site.lat * RAD) * Math.sin(eps)));
    // Inside the polar circles atan2 can return the setting point (Tromsø, 17% of
    // hours); the rising point is always 0-180° ahead of the MC.
    const ascDeg = normalize(asc * DEG);
    const mcDeg = normalize(mc * DEG);
    const rising = normalize(ascDeg - mcDeg) > HALF_CIRCLE ? normalize(ascDeg + HALF_CIRCLE) : ascDeg;
    return { ascendant: rising, mc: mcDeg };
}
exports.ascendantAndMC = ascendantAndMC;
