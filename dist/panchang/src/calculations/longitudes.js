"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.panchangAyanamsa = exports.lahiriAyanamsa = exports.computeLongitudes = void 0;
const index_1 = require("../utils/index");
const astro_1 = require("./astro");
const ayanamsa_1 = require("./ayanamsa");
/** Sidereal Sun and Moon longitudes at `dt` for ayanamsa `ayan`. */
function computeLongitudes(dt, ayan) {
    const jd = (0, astro_1.julianDayUT)(dt);
    return {
        sunLon: (0, index_1.normalizeAngle)((0, astro_1.tropicalLongitude)(jd, 'Sun') - ayan),
        moonLon: (0, index_1.normalizeAngle)((0, astro_1.tropicalLongitude)(jd, 'Moon') - ayan),
    };
}
exports.computeLongitudes = computeLongitudes;
/** Lahiri ayanamsa at `dt`. */
function lahiriAyanamsa(dt) {
    return (0, ayanamsa_1.ayanamsaDeg)((0, astro_1.julianDayUT)(dt), 'lahiri');
}
exports.lahiriAyanamsa = lahiriAyanamsa;
/**
 * Drik Panchang's Lahiri, for the daily panchang: 24.29" above ours (and
 * 2.3.13's), on all 15 of Drik's dated pages for 2026-27 to within 0.02", and
 * the same definition drifts under 0.05" from 1900 to 2100. With it nakshatra
 * and yoga times match Drik's pages (drik.check.js); charts, dasha and gochar
 * keep plain Lahiri so dasha dates stay within a day of 2.3.13 (owner,
 * 2026-12-22). Vrat Sankranti keeps its own fit to Drik's moments (vratDays.ts).
 */
const DRIK_LAHIRI_OFFSET_DEG = 24.29 / 3600;
function panchangAyanamsa(dt) {
    return lahiriAyanamsa(dt) + DRIK_LAHIRI_OFFSET_DEG;
}
exports.panchangAyanamsa = panchangAyanamsa;
