/**
 * How the panchang prints an instant: Drik Panchang's two rules, since users
 * compare the app with Drik (owner, 2026-12-22).
 *
 *  - Sunrise, sunset, moonrise, moonset, kalams and muhurtas: the nearest
 *    minute, as USNO prints sun and moon times too.
 *  - The end of a tithi, nakshatra, yoga or karana ("upto"): the minute of the
 *    instant 34 s earlier. Our instants agree with NASA JPL to ~8 s; Drik's
 *    printed minute is this rule on 623 of 625 ends (8 cities, 15 days).
 */
/** Drik's limb boundaries fall this much before the true instant. */
export declare const DRIK_UPTO_LEAD_MS = 34000;
/** The instant at the nearest whole minute. */
export declare const nearestMinute: (date: Date | null) => Date | null;
/** The whole minute Drik prints as a limb's "upto" for an end at `date`. */
export declare const uptoMinute: (date: Date) => Date;
/** "HH:mm", "HH:mm:ss" or an ISO timestamp's clock -> minutes from midnight. */
export declare function parseClock(time: string): number;
/** Minutes from midnight -> "HH:mm" at the nearest minute, wrapping past midnight. */
export declare function formatClock(minutes: number): string;
/** "HH:mm:ss" (or ISO) -> "HH:mm" at the nearest minute. */
export declare const nearestClock: (time: string) => string;
