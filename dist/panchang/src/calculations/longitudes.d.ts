export interface Longitudes {
    sunLon: number;
    moonLon: number;
}
/**
 * Sidereal Sun and Moon longitudes at `dt` for ayanamsa `ayan`. Falls back to
 * Meeus where the Swiss Ephemeris cannot load (a React Native build without the
 * bridge), so a panchang still renders there, a little less precisely.
 */
export declare function computeLongitudes(dt: Date, ayan: number): Longitudes;
/** Lahiri ayanamsa at `dt`, or the 2026 value where the Swiss Ephemeris cannot load. */
export declare function lahiriAyanamsa(dt: Date): number;
