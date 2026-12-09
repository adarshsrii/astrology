/** Elongation in degrees at an instant. */
export type Elongation = (dt: Date) => number;
export declare const DEGREES_PER_TITHI = 12;
/** When the elongation reaches `target` degrees, starting from a guess `near` (within about a day). */
export declare function elongationTime(elong: Elongation, target: number, near: Date): Date;
/**
 * The new moon that opens the amanta month a civil day belongs to. The day is
 * named by the tithi at its sunrise, except that a Pratipada which begins after
 * sunrise and is over before the next one (kshaya) gives its day to the new
 * month: Lucknow 19 Mar 2026 has Amavasya at sunrise and is still Drik's
 * Chaitra Shukla Pratipada.
 */
export declare function monthNewMoon(elong: Elongation, sunrise: Date, nextSunrise: Date): Date;
/** The amanta month a civil day belongs to. */
export interface LunarMonth {
    /** The Sun's sidereal sign (1 = Mesha) at the opening new moon: Meena opens Chaitra, Mesha Vaisakha, ... */
    sign: number;
    /** No sankranti before the next new moon: Adhik, named after the month that follows (same sign). */
    adhik: boolean;
    /** The day is in the month's Krishna half (purnimanta then names the next month). */
    krishna: boolean;
}
/**
 * By the tithi at sunrise, with no kshaya exception: Drik's day panchang puts
 * Lucknow 19 Mar 2026 (Amavasya at sunrise, Pratipada wholly inside the day)
 * in Phalguna amanta / Chaitra purnimanta, Krishna paksha, though the samvat
 * turns that day (monthNewMoon); and 24 Dec 2026 (Purnima at sunrise, Krishna
 * Pratipada inside the day) in Margashirsha purnimanta.
 * ponytail: Kshaya masa (two sankrantis in one month) is not detected; the
 * month takes the first sign's name. None is due before 2124.
 */
export declare function lunarMonth(elong: Elongation, sunSignAt: (dt: Date) => number, sunrise: Date): LunarMonth;
