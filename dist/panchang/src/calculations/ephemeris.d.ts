import { Position, Location } from '../types/panchang';
import { PlanetaryPosition } from './planetary';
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
export interface EphemerisOptions {
    /** ELP/MPP02 Moon (≤ 2″ of 2.3.13, 1900-2100) instead of Meeus: birth charts, whose dasha dates need it. */
    preciseMoon?: boolean;
}
export declare class Ephemeris {
    private readonly moonBody;
    constructor(options?: EphemerisOptions);
    /** Apparent tropical longitude and latitude; no speed, which would triple the work. */
    calculatePosition(date: Date, body: string): Position;
    /** Apparent tropical longitude, latitude and speed (degrees/day); Ketu moves with Rahu. */
    calculatePositionWithSpeed(date: Date, body: string): {
        longitude: number;
        latitude: number;
        speed: number;
    };
    private astroBody;
    calculateSiderealPosition(date: Date, body: string, ayanamsa?: number): Position;
    calculate_lahiri_ayanamsa(date: Date): number;
    /** Lahiri and KP: 3.0.0 dropped the other 2.x ayanamsas, which no app used. */
    getAyanamsa(date: Date): AyanamsaInfo[];
    /** By SE_SIDM id, exact name, or part of a name; null when unknown. */
    getSpecificAyanamsa(date: Date, ayanamsa_id: number | string): AyanamsaInfo | null;
    /**
     * Sunrise / sunset: the Sun's centre at -0.833°, iterated because the Sun
     * moves during the day. Null for polar day or night.
     */
    private solarEvent;
    calculateSunrise(date: Date, location: Location): Date | null;
    calculateSunset(date: Date, location: Location): Date | null;
    /**
     * The next moonrise / moonset after `date` (within two days, as before),
     * topocentric, from timings/moonrise.ts. Until 3.0.0 this was a coarse
     * geocentric scan that could be hours off (Delhi 2026-01-01: 16:41Z for a 09:44Z rise).
     */
    private moonEvent;
    calculateMoonrise(date: Date, location: Location): Date | null;
    calculateMoonset(date: Date, location: Location): Date | null;
    calculateNakshatra(longitude: number): {
        nakshatra: number;
        pada: number;
        name: string;
    };
    getCurrentPlanets(date?: Date, ayanamsaId?: number): PlanetaryPosition[];
    /**
     * Tropical ascendant, MC and cusps[1..12] (index 0 unused). Whole sign starts
     * house 1 at the ascendant's sign; equal starts it at the ascendant itself.
     */
    calculateHouseCusps(date: Date, latitude: number, longitude: number, houseSystem: string): {
        ascendant: number;
        mc: number;
        cusps: number[];
    };
    /** Nothing to release: kept so 2.x callers that call it still work. */
    cleanup(): void;
}
