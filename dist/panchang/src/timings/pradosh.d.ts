import { Elongation } from '../core/lunation';
/** An evening: sunset and the following sunrise. */
export interface Night {
    sunset: Date;
    sunrise: Date;
}
export interface Span {
    start: Date;
    end: Date;
}
/**
 * The Pradosh Vrat window for the middle evening of `[yesterday, today, tomorrow]`,
 * or null when today is not the Pradosh day.
 *
 * Drik Panchang's rule (drikpanchang.com/vrats/pradoshdates.html): the day is
 * fixed when Trayodashi falls in Pradosh Kaal, which starts after sunset, and
 * the window is where the two overlap. When Trayodashi touches two evenings,
 * the longer overlap wins, and the first one on a tie. Fitted to Drik's
 * Lucknow lists for 2024-2028: all 124 dates and both ends of every window
 * within 2 minutes. Lucknow 21 Dec 2026: Trayodashi begins 17:36, after the
 * 17:18 sunset, so the window is 17:36-20:01.
 * A short Trayodashi can fall between two Kaals and touch neither (Sydney
 * 21 Dec 23:06 to 22 Dec 19:53, sunset 20:06): Drik then keeps the day it ends
 * on, with the whole Kaal (Sydney 22 Dec 2026, 20:06-22:01; New York
 * 10 Aug 2026). Out of sample, London, Sydney and New York 2026-2027 give
 * all 149 of Drik's dates and no others; windows within 3 min (the 3 are late
 * summer sunsets in London and New York, where SunCalc's sunset differs).
 */
export declare function pradoshWindow(elong: Elongation, [yesterday, today, tomorrow]: Night[]): Span | null;
