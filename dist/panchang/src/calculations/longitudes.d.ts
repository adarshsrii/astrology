export interface Longitudes {
    sunLon: number;
    moonLon: number;
}
/** Sidereal Sun and Moon longitudes at `dt` for ayanamsa `ayan`. */
export declare function computeLongitudes(dt: Date, ayan: number): Longitudes;
/** Lahiri ayanamsa at `dt`. */
export declare function lahiriAyanamsa(dt: Date): number;
export declare function panchangAyanamsa(dt: Date): number;
