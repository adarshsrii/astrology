/** MoonPrecise: ELP/MPP02, ≤ 2″ of 2.3.13 but ~90× slower; for birth charts. */
export type Body = 'Sun' | 'Moon' | 'MoonPrecise' | 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn' | 'MeanNode';
export interface EclipticPosition {
    longitude: number;
    latitude: number;
    speed: number;
}
export interface EquatorialPosition {
    ra: number;
    dec: number;
    distanceAU: number;
}
export interface Site {
    lat: number;
    lon: number;
    altitudeM: number;
}
export declare const julianDayUT: (date: Date) => number;
/** Rounded to the millisecond: an exact minute must not come back as hh:mm:59.9999 and print a minute early. */
export declare const dateFromJulianDayUT: (jdUT: number) => Date;
/** ΔT in seconds for a decimal year. */
export declare function deltaTSeconds(year: number): number;
export declare const trueObliquityDeg: (jdUT: number) => number;
/** Apparent sidereal time at Greenwich, degrees. */
export declare const apparentSiderealTimeDeg: (jdUT: number) => number;
/** Apparent ecliptic longitude and latitude, degrees, without speed. */
/** Apparent tropical longitude and latitude (degrees), without the two extra evaluations speed costs. */
export declare function ecliptic(jdUT: number, body: Body): {
    longitude: number;
    latitude: number;
};
/** Apparent geocentric tropical longitude, latitude (degrees) and speed (degrees/day). */
export declare function tropicalPosition(jdUT: number, body: Body): EclipticPosition;
/** Apparent tropical longitude only: a third of the work of tropicalPosition. */
export declare const tropicalLongitude: (jdUT: number, body: Body) => number;
/** Apparent geocentric right ascension and declination (radians) and distance. */
export declare function equatorial(jdUT: number, body: 'Sun' | 'Moon'): EquatorialPosition;
/**
 * The Moon as seen from a place on the surface (parallax shifts it by up to
 * ~1°). parallax.topocentric reads sidereal time from its last argument, which
 * Meeus defines in UT, so it gets jdUT, not the JDE.
 */
export declare function moonTopocentric(jdUT: number, site: Site): {
    ra: number;
    dec: number;
    distanceKm: number;
};
