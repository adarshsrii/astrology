import { Position, Location } from '../types/panchang';
import { normalizeAngle } from '../utils/index';
import { PlanetaryPosition, Planetary } from './planetary';
import { Body, dateFromJulianDayUT, ecliptic, equatorial, julianDayUT, tropicalPosition, apparentSiderealTimeDeg } from './astro';
import { AyanamsaSystem, ayanamsaDeg } from './ayanamsa';
import { ascendantAndMC } from './ascendant';
import { moonRiseSet } from '../timings/moonrise';

const MOON_SEARCH_HOURS = 48;

export interface AyanamsaInfo {
    name: string;
    id: number;
    degree: number;
    description: string;
}

export interface CelestialPosition extends Position {
    distance: number;
    longitudeSpeed: number;
    latitudeSpeed: number;
    distanceSpeed: number;
}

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
const BODIES: Record<string, Body> = {
    Sun: 'Sun', Moon: 'Moon', Mercury: 'Mercury', Venus: 'Venus', Mars: 'Mars',
    Jupiter: 'Jupiter', Saturn: 'Saturn', Rahu: 'MeanNode', Ketu: 'MeanNode',
};

/** The ayanamsas 3.0.0 computes, by the numeric ids 2.x used, for callers that pass one. */
const AYANAMSAS: ReadonlyArray<{ id: number; system: AyanamsaSystem; name: string; description: string }> = [
    { id: 1, system: 'lahiri', name: 'Lahiri', description: 'Lahiri (Chitrapaksha) - Official Indian Government' },
    { id: 5, system: 'kp', name: 'Krishnamurti', description: 'Krishnamurti ayanamsa (KP System)' },
];

function bodyOf(name: string): Body {
    const body = BODIES[name];
    if (!body) throw new RangeError(`unknown body "${name}"; 3.0.0 computes ${Object.keys(BODIES).join(', ')}`);
    return body;
}

export interface EphemerisOptions {
    /** ELP/MPP02 Moon (≤ 2″ of 2.3.13, 1900-2100) instead of Meeus: birth charts, whose dasha dates need it. */
    preciseMoon?: boolean;
}

/** Ketu is the point opposite Rahu: 180° on, latitude mirrored. */
const asKetu = (body: string, p: Position): Position =>
    body === 'Ketu' ? { longitude: normalizeAngle(p.longitude + KETU_OFFSET_DEG), latitude: -p.latitude } : { longitude: p.longitude, latitude: p.latitude };

export class Ephemeris {
    private readonly moonBody: Body;

    constructor(options: EphemerisOptions = {}) {
        this.moonBody = options.preciseMoon ? 'MoonPrecise' : 'Moon';
    }

    /** Apparent tropical longitude and latitude; no speed, which would triple the work. */
    calculatePosition(date: Date, body: string): Position {
        return asKetu(body, ecliptic(julianDayUT(date), this.astroBody(body)));
    }

    /** Apparent tropical longitude, latitude and speed (degrees/day); Ketu moves with Rahu. */
    calculatePositionWithSpeed(date: Date, body: string): { longitude: number; latitude: number; speed: number } {
        const p = tropicalPosition(julianDayUT(date), this.astroBody(body));
        return { ...asKetu(body, p), speed: p.speed };
    }

    private astroBody(body: string): Body {
        return body === 'Moon' ? this.moonBody : bodyOf(body);
    }

    calculateSiderealPosition(date: Date, body: string, ayanamsa?: number): Position {
        const current = ayanamsa || this.calculate_lahiri_ayanamsa(date);
        const tropical = this.calculatePosition(date, body);
        return { longitude: normalizeAngle(tropical.longitude - current), latitude: tropical.latitude };
    }

    calculate_lahiri_ayanamsa(date: Date): number {
        return ayanamsaDeg(julianDayUT(date), 'lahiri');
    }

    /** Lahiri and KP: 3.0.0 dropped the other 2.x ayanamsas, which no app used. */
    getAyanamsa(date: Date): AyanamsaInfo[] {
        const jd = julianDayUT(date);
        return AYANAMSAS
            .map(({ id, system, name, description }) => ({ id, name, description, degree: ayanamsaDeg(jd, system) }))
            .sort((a, b) => a.degree - b.degree);
    }

    /** By SE_SIDM id, exact name, or part of a name; null when unknown. */
    getSpecificAyanamsa(date: Date, ayanamsa_id: number | string): AyanamsaInfo | null {
        const all = this.getAyanamsa(date);
        if (typeof ayanamsa_id === 'number') return all.find(a => a.id === ayanamsa_id) || null;
        const wanted = ayanamsa_id.toLowerCase();
        return all.find(a => a.name.toLowerCase() === wanted)
            || all.find(a => a.name.toLowerCase().includes(wanted))
            || null;
    }

    /**
     * Sunrise / sunset: the Sun's centre at -0.833°, iterated because the Sun
     * moves during the day. Null for polar day or night.
     */
    private solarEvent(date: Date, location: Location, which: 'rise' | 'set'): Date | null {
        const jd0 = Math.floor(julianDayUT(date) - 0.5) + 0.5;   // 0h UT of the date
        const gst0 = apparentSiderealTimeDeg(jd0);
        const sign = which === 'rise' ? -1 : 1;
        // Number(): callers pass form strings too, and '+' would concatenate them.
        const [lat, lon] = [Number(location.latitude), Number(location.longitude)];
        let t = jd0 + 0.5;
        for (let i = 0; i < RISE_SET_ITERATIONS; i++) {
            const sun = equatorial(t, 'Sun');
            const cosH = (Math.sin(SUN_RISE_ALTITUDE_DEG * RAD) - Math.sin(lat * RAD) * Math.sin(sun.dec))
                       / (Math.cos(lat * RAD) * Math.cos(sun.dec));
            if (Math.abs(cosH) > 1) return null;
            const lst = sun.ra * DEG + sign * Math.acos(cosH) * DEG;
            t = jd0 + normalizeAngle(lst - (gst0 + lon)) / SIDEREAL_DEG_PER_DAY;
        }
        return dateFromJulianDayUT(t);
    }

    calculateSunrise(date: Date, location: Location): Date | null {
        return this.solarEvent(date, location, 'rise');
    }

    calculateSunset(date: Date, location: Location): Date | null {
        return this.solarEvent(date, location, 'set');
    }

    /**
     * The next moonrise / moonset after `date` (within two days, as before),
     * topocentric, from timings/moonrise.ts. Until 3.0.0 this was a coarse
     * geocentric scan that could be hours off (Delhi 2026-01-01: 16:41Z for a 09:44Z rise).
     */
    private moonEvent(date: Date, location: Location, which: 'rise' | 'set'): Date | null {
        const site = { lat: location.latitude, lon: location.longitude, altitudeM: location.altitude ?? 0 };
        return moonRiseSet(date, site, MOON_SEARCH_HOURS)[which];
    }

    calculateMoonrise(date: Date, location: Location): Date | null {
        return this.moonEvent(date, location, 'rise');
    }

    calculateMoonset(date: Date, location: Location): Date | null {
        return this.moonEvent(date, location, 'set');
    }

    calculateNakshatra(longitude: number): { nakshatra: number; pada: number; name: string } {
        const nakshatraNames = [
            'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
            'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
            'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
            'Moola', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha',
            'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
        ];
        const oneNakshatra = 360 / 27;  // 13°20'
        const onePada = oneNakshatra / 4;  // 3°20'
        const normalizedLon = normalizeAngle(longitude);
        const nakshatraNum = Math.floor(normalizedLon / oneNakshatra) + 1;
        const padaNum = Math.floor((normalizedLon % oneNakshatra) / onePada) + 1;
        return { nakshatra: nakshatraNum, pada: padaNum, name: nakshatraNames[nakshatraNum - 1] || 'Unknown' };
    }

    getCurrentPlanets(date: Date = new Date(), ayanamsaId: number = 1): PlanetaryPosition[] {
        const planetary = new Planetary();
        const info = this.getSpecificAyanamsa(date, ayanamsaId);
        if (!info) throw new RangeError(`unknown ayanamsa id ${ayanamsaId}; 3.0.0 supports 1 (Lahiri) and 5 (KP)`);
        return ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].map(planet => {
            const position = this.calculatePosition(date, planet);
            const longitude = normalizeAngle(position.longitude - info.degree);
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
    calculateHouseCusps(
        date: Date,
        latitude: number,
        longitude: number,
        houseSystem: string,
    ): { ascendant: number; mc: number; cusps: number[] } {
        if (houseSystem !== 'whole_sign' && houseSystem !== 'equal') {
            throw new RangeError(`house system "${houseSystem}" is not supported; 3.0.0 has whole_sign and equal (placidus was removed)`);
        }
        const { ascendant, mc } = ascendantAndMC(julianDayUT(date), { lat: latitude, lon: longitude });
        const first = houseSystem === 'equal' ? ascendant : Math.floor(ascendant / SIGN_DEG) * SIGN_DEG;
        const cusps = [0, ...Array.from({ length: HOUSES }, (_, i) => normalizeAngle(first + i * SIGN_DEG))];
        return { ascendant, mc, cusps };
    }

    /** Nothing to release: kept so 2.x callers that call it still work. */
    cleanup(): void {}
}
