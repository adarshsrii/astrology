"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Ephemeris = void 0;
const index_1 = require("../utils/index");
const planetary_1 = require("./planetary");
const astro_1 = require("./astro");
const ayanamsa_1 = require("./ayanamsa");
const ascendant_1 = require("./ascendant");
const moonrise_1 = require("../timings/moonrise");
const MOON_SEARCH_HOURS = 48;
const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;
const SIGN_DEG = 30;
const HOUSES = 12;
/** Standard rise/set altitude of the Sun's centre: semi-diameter plus refraction. */
const SUN_RISE_ALTITUDE_DEG = -0.833;
const SIDEREAL_DEG_PER_DAY = 360.9856;
const RISE_SET_ITERATIONS = 4;
const KETU_OFFSET_DEG = 180;
/** Engine body names → astro.ts bodies. Ketu is Rahu + 180°. */
const BODIES = {
    Sun: 'Sun', Moon: 'Moon', Mercury: 'Mercury', Venus: 'Venus', Mars: 'Mars',
    Jupiter: 'Jupiter', Saturn: 'Saturn', Rahu: 'MeanNode', Ketu: 'MeanNode',
};
/** The ayanamsas 3.0.0 computes, by the numeric ids 2.x used, for callers that pass one. */
const AYANAMSAS = [
    { id: 1, system: 'lahiri', name: 'Lahiri', description: 'Lahiri (Chitrapaksha) - Official Indian Government' },
    { id: 5, system: 'kp', name: 'Krishnamurti', description: 'Krishnamurti ayanamsa (KP System)' },
];
function bodyOf(name) {
    const body = BODIES[name];
    if (!body)
        throw new RangeError(`unknown body "${name}"; 3.0.0 computes ${Object.keys(BODIES).join(', ')}`);
    return body;
}
/** Ketu is the point opposite Rahu: 180° on, latitude mirrored. */
const asKetu = (body, p) => body === 'Ketu' ? { longitude: (0, index_1.normalizeAngle)(p.longitude + KETU_OFFSET_DEG), latitude: -p.latitude } : { longitude: p.longitude, latitude: p.latitude };
class Ephemeris {
    constructor(options = {}) {
        this.moonBody = options.preciseMoon ? 'MoonPrecise' : 'Moon';
    }
    /** Apparent tropical longitude and latitude; no speed, which would triple the work. */
    calculatePosition(date, body) {
        return asKetu(body, (0, astro_1.ecliptic)((0, astro_1.julianDayUT)(date), this.astroBody(body)));
    }
    /** Apparent tropical longitude, latitude and speed (degrees/day); Ketu moves with Rahu. */
    calculatePositionWithSpeed(date, body) {
        const p = (0, astro_1.tropicalPosition)((0, astro_1.julianDayUT)(date), this.astroBody(body));
        return { ...asKetu(body, p), speed: p.speed };
    }
    astroBody(body) {
        return body === 'Moon' ? this.moonBody : bodyOf(body);
    }
    calculateSiderealPosition(date, body, ayanamsa) {
        const current = ayanamsa || this.calculate_lahiri_ayanamsa(date);
        const tropical = this.calculatePosition(date, body);
        return { longitude: (0, index_1.normalizeAngle)(tropical.longitude - current), latitude: tropical.latitude };
    }
    calculate_lahiri_ayanamsa(date) {
        return (0, ayanamsa_1.ayanamsaDeg)((0, astro_1.julianDayUT)(date), 'lahiri');
    }
    /** Lahiri and KP: 3.0.0 dropped the other 2.x ayanamsas, which no app used. */
    getAyanamsa(date) {
        const jd = (0, astro_1.julianDayUT)(date);
        return AYANAMSAS
            .map(({ id, system, name, description }) => ({ id, name, description, degree: (0, ayanamsa_1.ayanamsaDeg)(jd, system) }))
            .sort((a, b) => a.degree - b.degree);
    }
    /** By SE_SIDM id, exact name, or part of a name; null when unknown. */
    getSpecificAyanamsa(date, ayanamsa_id) {
        const all = this.getAyanamsa(date);
        if (typeof ayanamsa_id === 'number')
            return all.find(a => a.id === ayanamsa_id) || null;
        const wanted = ayanamsa_id.toLowerCase();
        return all.find(a => a.name.toLowerCase() === wanted)
            || all.find(a => a.name.toLowerCase().includes(wanted))
            || null;
    }
    /**
     * Sunrise / sunset: the Sun's centre at -0.833°, iterated because the Sun
     * moves during the day. Null for polar day or night.
     */
    solarEvent(date, location, which) {
        const jd0 = Math.floor((0, astro_1.julianDayUT)(date) - 0.5) + 0.5; // 0h UT of the date
        const gst0 = (0, astro_1.apparentSiderealTimeDeg)(jd0);
        const sign = which === 'rise' ? -1 : 1;
        // Number(): callers pass form strings too, and '+' would concatenate them.
        const [lat, lon] = [Number(location.latitude), Number(location.longitude)];
        let t = jd0 + 0.5;
        for (let i = 0; i < RISE_SET_ITERATIONS; i++) {
            const sun = (0, astro_1.equatorial)(t, 'Sun');
            const cosH = (Math.sin(SUN_RISE_ALTITUDE_DEG * RAD) - Math.sin(lat * RAD) * Math.sin(sun.dec))
                / (Math.cos(lat * RAD) * Math.cos(sun.dec));
            if (Math.abs(cosH) > 1)
                return null;
            const lst = sun.ra * DEG + sign * Math.acos(cosH) * DEG;
            t = jd0 + (0, index_1.normalizeAngle)(lst - (gst0 + lon)) / SIDEREAL_DEG_PER_DAY;
        }
        return (0, astro_1.dateFromJulianDayUT)(t);
    }
    calculateSunrise(date, location) {
        return this.solarEvent(date, location, 'rise');
    }
    calculateSunset(date, location) {
        return this.solarEvent(date, location, 'set');
    }
    /**
     * The next moonrise / moonset after `date` (within two days, as before),
     * topocentric, from timings/moonrise.ts. Until 3.0.0 this was a coarse
     * geocentric scan that could be hours off (Delhi 2026-01-01: 16:41Z for a 09:44Z rise).
     */
    moonEvent(date, location, which) {
        const site = { lat: location.latitude, lon: location.longitude, altitudeM: location.altitude ?? 0 };
        return (0, moonrise_1.moonRiseSet)(date, site, MOON_SEARCH_HOURS)[which];
    }
    calculateMoonrise(date, location) {
        return this.moonEvent(date, location, 'rise');
    }
    calculateMoonset(date, location) {
        return this.moonEvent(date, location, 'set');
    }
    calculateNakshatra(longitude) {
        const nakshatraNames = [
            'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
            'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
            'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
            'Moola', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha',
            'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
        ];
        const oneNakshatra = 360 / 27; // 13°20'
        const onePada = oneNakshatra / 4; // 3°20'
        const normalizedLon = (0, index_1.normalizeAngle)(longitude);
        const nakshatraNum = Math.floor(normalizedLon / oneNakshatra) + 1;
        const padaNum = Math.floor((normalizedLon % oneNakshatra) / onePada) + 1;
        return { nakshatra: nakshatraNum, pada: padaNum, name: nakshatraNames[nakshatraNum - 1] || 'Unknown' };
    }
    getCurrentPlanets(date = new Date(), ayanamsaId = 1) {
        const planetary = new planetary_1.Planetary();
        const info = this.getSpecificAyanamsa(date, ayanamsaId);
        if (!info)
            throw new RangeError(`unknown ayanamsa id ${ayanamsaId}; 3.0.0 supports 1 (Lahiri) and 5 (KP)`);
        return ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].map(planet => {
            const position = this.calculatePosition(date, planet);
            const longitude = (0, index_1.normalizeAngle)(position.longitude - info.degree);
            return {
                planet, longitude, latitude: position.latitude,
                rashi: planetary.calculateRashi(longitude),
                nakshatra: planetary.calculateNakshatra(longitude),
            };
        });
    }
    /**
     * Tropical ascendant, MC and cusps[1..12] (index 0 unused). Whole sign starts
     * house 1 at the ascendant's sign; equal starts it at the ascendant itself.
     */
    calculateHouseCusps(date, latitude, longitude, houseSystem) {
        if (houseSystem !== 'whole_sign' && houseSystem !== 'equal') {
            throw new RangeError(`house system "${houseSystem}" is not supported; 3.0.0 has whole_sign and equal (placidus was removed)`);
        }
        const { ascendant, mc } = (0, ascendant_1.ascendantAndMC)((0, astro_1.julianDayUT)(date), { lat: latitude, lon: longitude });
        const first = houseSystem === 'equal' ? ascendant : Math.floor(ascendant / SIGN_DEG) * SIGN_DEG;
        const cusps = [0, ...Array.from({ length: HOUSES }, (_, i) => (0, index_1.normalizeAngle)(first + i * SIGN_DEG))];
        return { ascendant, mc, cusps };
    }
    /** Nothing to release: kept so 2.x callers that call it still work. */
    cleanup() { }
}
exports.Ephemeris = Ephemeris;
