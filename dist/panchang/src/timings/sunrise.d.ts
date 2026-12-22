/**
 * Sunrise and sunset: the Sun's upper limb on a sea-level horizon, with 34′ of
 * refraction, from the VSOP87 Sun. The US Naval Observatory and Drik Panchang
 * use this definition: every one of sunrise.check.js's 240 USNO events falls in
 * USNO's minute, 234 print the same minute, and Drik's minute on 224 of 240
 * page events (drik.check.js). SunCalc, which 2.x used, ran ~78 s late.
 */
import { Site } from '../calculations/astro';
export interface SunEvents {
    sunrise: Date | null;
    sunset: Date | null;
}
/** Sunrise and sunset of the day whose local noon is given. */
export declare function sunRiseSet(noon: Date, site: Site): SunEvents;
