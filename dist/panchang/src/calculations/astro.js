"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.moonTopocentric = exports.equatorial = exports.tropicalLongitude = exports.tropicalPosition = exports.ecliptic = exports.apparentSiderealTimeDeg = exports.trueObliquityDeg = exports.deltaTSeconds = exports.dateFromJulianDayUT = exports.julianDayUT = void 0;
/**
 * Sun, Moon, planet and lunar-node positions from astronomia (MIT), the only
 * file that imports it. astro.check.js holds every body to arcseconds of the
 * positions recorded from 2.3.13, 1900-2100.
 *
 * Moon: Meeus ch. 47 (moonposition), ≤ 18″ from 2.3.13 and fast, for the
 * panchang's many calls. Birth charts ask for MoonPrecise, the ELP/MPP02
 * series (≤ 2″), because Vimshottari dates move ~3.5 h per arcsecond.
 * Sun and planets: VSOP87B. All positions are apparent, geocentric, ecliptic of
 * date, as 2.x gave them.
 */
const astronomia_1 = require("astronomia");
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const UNIX_EPOCH_JD = 2440587.5;
const J2000_JD = 2451545;
const DAY_MS = 86400000;
const DAYS_PER_YEAR = 365.25;
const DAYS_PER_CENTURY = 36525;
const SECONDS_PER_DAY = 86400;
const SIDEREAL_SECONDS_TO_DEG = 15 / 3600;
const AU_KM = 149597870.7;
const SPEED_STEP_DAYS = 1 / 24;
/** Meeus 47.7, the mean ascending node, in degrees of T (Julian centuries TT from J2000). */
const NODE = { c0: 125.0445479, c1: -1934.1362891, c2: 0.0020754, d3: 467441, d4: -60616000 };
const VSOP87B = {
    Earth: () => require('astronomia/data/vsop87Bearth'),
    Mercury: () => require('astronomia/data/vsop87Bmercury'),
    Venus: () => require('astronomia/data/vsop87Bvenus'),
    Mars: () => require('astronomia/data/vsop87Bmars'),
    Jupiter: () => require('astronomia/data/vsop87Bjupiter'),
    Saturn: () => require('astronomia/data/vsop87Bsaturn'),
};
const planets = new Map();
let elpMoon;
/** The ELP/MPP02 series loads on the first chart, not with the panchang. */
function preciseMoon() {
    if (!elpMoon)
        elpMoon = new astronomia_1.elp.Moon(require('astronomia/data/elpMppDe').default);
    return elpMoon;
}
/** VSOP87 series load on first use, so panchang-only callers load only the Earth. */
// VSOP87's smallest terms are below what 2.3.13 resolved: dropping terms under
// 1e-8 rad (Earth: the Sun, so tithi and Sankranti) moves nothing by 0.05″, and
// under 1e-7 rad (planets) by 0.4″, for 2x and 5x less work (Sade Sati asks for
// ~600 Saturn positions). astro.check.js holds every body to 2.3.13 after it.
const EARTH_MIN_TERM = 1e-8;
const PLANET_MIN_TERM = 1e-7;
function truncated(data, minTerm) {
    const series = data;
    const out = { ...series };
    for (const key of ['L', 'B', 'R']) {
        out[key] = Object.fromEntries(Object.entries(series[key]).map(([power, terms]) => [power, terms.filter(([a]) => Math.abs(a) >= minTerm)]));
    }
    return out;
}
function planet(name) {
    let p = planets.get(name);
    if (!p) {
        p = new astronomia_1.planetposition.Planet(truncated(VSOP87B[name]().default, name === 'Earth' ? EARTH_MIN_TERM : PLANET_MIN_TERM));
        planets.set(name, p);
    }
    return p;
}
const normalize = (deg) => ((deg % 360) + 360) % 360;
const julianDayUT = (date) => date.getTime() / DAY_MS + UNIX_EPOCH_JD;
exports.julianDayUT = julianDayUT;
/** Rounded to the millisecond: an exact minute must not come back as hh:mm:59.9999 and print a minute early. */
const dateFromJulianDayUT = (jdUT) => new Date(Math.round((jdUT - UNIX_EPOCH_JD) * DAY_MS));
exports.dateFromJulianDayUT = dateFromJulianDayUT;
const LIGHT_KM_PER_DAY = 299792.458 * 86400;
// ΔT as 2.3.13 had it, so dates and dasha boundaries keep 2.3.13's answers:
// astronomia's observed values to 2021; then the prediction 2.3.13 carried,
// 70.0 s at 2022 rising 0.5 s a year to 73.0 s at 2028; then Stephenson,
// Morrison & Hohenkerk (2016, astro.ukho.gov.uk/nao/lvm), joined linearly
// over a century. astronomia's own Espenak–Meeus 2006 curve runs 110 s ahead
// by 2100. ponytail: the 2022-2028 prediction sits ~2 s above what has since
// been observed; keep it while matching 2.3.13 matters more than that second.
const OBSERVED_TO = 2021;
const PREDICTED = { from: 2022, to: 2028, start: 70, perYear: 0.5 };
const PREDICTED_END = PREDICTED.start + PREDICTED.perYear * (PREDICTED.to - PREDICTED.from);
const SMH_BLEND_YEARS = 100;
const smh2016 = (year) => {
    const b = year - 2000;
    return 64 + (b * 521) / 3000 + (b * b) / 1250 + (b * b * b * 121) / 30000000;
};
/** ΔT in seconds for a decimal year. */
function deltaTSeconds(year) {
    if (year < OBSERVED_TO)
        return astronomia_1.deltat.deltaT(year);
    if (year < PREDICTED.from) {
        const observed = astronomia_1.deltat.deltaT(OBSERVED_TO);
        return observed + (PREDICTED.start - observed) * (year - OBSERVED_TO) / (PREDICTED.from - OBSERVED_TO);
    }
    if (year <= PREDICTED.to)
        return PREDICTED.start + PREDICTED.perYear * (year - PREDICTED.from);
    const blendEnd = PREDICTED.to + SMH_BLEND_YEARS;
    const join = smh2016(PREDICTED.to) - PREDICTED_END;
    return smh2016(year) - (year < blendEnd ? join * (blendEnd - year) / SMH_BLEND_YEARS : 0);
}
exports.deltaTSeconds = deltaTSeconds;
/** Julian Ephemeris Day: UT plus ΔT, the Earth's slowing rotation. */
function jde(jdUT) {
    return jdUT + deltaTSeconds(2000 + (jdUT - J2000_JD) / DAYS_PER_YEAR) / SECONDS_PER_DAY;
}
/** True obliquity of the ecliptic, radians, at a JDE. */
function obliquity(jdeValue) {
    return astronomia_1.nutation.meanObliquity(jdeValue) + astronomia_1.nutation.nutation(jdeValue)[1];
}
const trueObliquityDeg = (jdUT) => obliquity(jde(jdUT)) * DEG;
exports.trueObliquityDeg = trueObliquityDeg;
/** Apparent sidereal time at Greenwich, degrees. */
const apparentSiderealTimeDeg = (jdUT) => astronomia_1.sidereal.apparent(jdUT) * SIDEREAL_SECONDS_TO_DEG;
exports.apparentSiderealTimeDeg = apparentSiderealTimeDeg;
function meanNodeDeg(jdeValue) {
    const T = (jdeValue - J2000_JD) / DAYS_PER_CENTURY;
    return NODE.c0 + NODE.c1 * T + NODE.c2 * T * T + T ** 3 / NODE.d3 + T ** 4 / NODE.d4;
}
/** Apparent ecliptic longitude and latitude, degrees, without speed. */
/** Apparent tropical longitude and latitude (degrees), without the two extra evaluations speed costs. */
function ecliptic(jdUT, body) {
    const t = jde(jdUT);
    const dpsi = astronomia_1.nutation.nutation(t)[0];
    if (body === 'MeanNode')
        return { longitude: normalize(meanNodeDeg(t) + dpsi * DEG), latitude: 0 };
    if (body === 'Moon') {
        // Meeus's truncated series: adding light-time measured worse (rms 2.91″ vs 2.75″ from 2.3.13).
        const m = astronomia_1.moonposition.position(t);
        return { longitude: normalize((m.lon + dpsi) * DEG), latitude: m.lat * DEG };
    }
    if (body === 'MoonPrecise') {
        // ELP is the geometric Moon; we see where it was ~1.3 s ago (light-time, ~0.7″),
        // which takes a fifth of 2.3.13's dasha dates back to its day.
        const elpMoon = preciseMoon();
        const m = elpMoon.position(t - elpMoon.position(t).range / LIGHT_KM_PER_DAY);
        return { longitude: normalize((m.lon + dpsi) * DEG), latitude: m.lat * DEG };
    }
    if (body === 'Sun') {
        const s = astronomia_1.solar.apparentVSOP87(planet('Earth'), t);
        return { longitude: normalize(s.lon * DEG), latitude: s.lat * DEG };
    }
    const eq = astronomia_1.elliptic.position(planet(body), planet('Earth'), t);
    const ec = new astronomia_1.coord.Equatorial(eq.ra, eq.dec).toEcliptic(obliquity(t));
    return { longitude: normalize(ec.lon * DEG), latitude: ec.lat * DEG };
}
exports.ecliptic = ecliptic;
/** Degrees per day, a central difference over two hours. Negative = retrograde. */
function speed(jdUT, body) {
    const before = ecliptic(jdUT - SPEED_STEP_DAYS, body).longitude;
    const after = ecliptic(jdUT + SPEED_STEP_DAYS, body).longitude;
    const delta = ((after - before + 540) % 360) - 180;
    return delta / (2 * SPEED_STEP_DAYS);
}
/** Apparent geocentric tropical longitude, latitude (degrees) and speed (degrees/day). */
function tropicalPosition(jdUT, body) {
    return { ...ecliptic(jdUT, body), speed: speed(jdUT, body) };
}
exports.tropicalPosition = tropicalPosition;
/** Apparent tropical longitude only: a third of the work of tropicalPosition. */
const tropicalLongitude = (jdUT, body) => ecliptic(jdUT, body).longitude;
exports.tropicalLongitude = tropicalLongitude;
/** Apparent geocentric right ascension and declination (radians) and distance. */
function equatorial(jdUT, body) {
    const t = jde(jdUT);
    if (body === 'Sun') {
        const s = astronomia_1.solar.apparentVSOP87(planet('Earth'), t);
        const eq = new astronomia_1.coord.Ecliptic(s.lon, s.lat).toEquatorial(obliquity(t));
        return { ra: eq.ra, dec: eq.dec, distanceAU: s.range };
    }
    const m = astronomia_1.moonposition.position(t);
    const eq = new astronomia_1.coord.Ecliptic(m.lon + astronomia_1.nutation.nutation(t)[0], m.lat).toEquatorial(obliquity(t));
    return { ra: eq.ra, dec: eq.dec, distanceAU: m.range / AU_KM };
}
exports.equatorial = equatorial;
/**
 * The Moon as seen from a place on the surface (parallax shifts it by up to
 * ~1°). parallax.topocentric reads sidereal time from its last argument, which
 * Meeus defines in UT, so it gets jdUT, not the JDE.
 */
function moonTopocentric(jdUT, site) {
    const geo = equatorial(jdUT, 'Moon');
    const [rhoSinPhi, rhoCosPhi] = astronomia_1.globe.Earth76.parallaxConstants(site.lat * RAD, site.altitudeM);
    const c = new astronomia_1.base.Coord(geo.ra, geo.dec, geo.distanceAU);
    // astronomia measures longitude positive WEST.
    const topo = astronomia_1.parallax.topocentric(c, rhoSinPhi, rhoCosPhi, -site.lon * RAD, jdUT);
    return { ra: topo.ra, dec: topo.dec, distanceKm: geo.distanceAU * AU_KM };
}
exports.moonTopocentric = moonTopocentric;
