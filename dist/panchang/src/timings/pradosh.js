"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pradoshWindow = void 0;
const lunation_1 = require("../core/lunation");
// 0-based tithi index of Shukla and Krishna Trayodashi.
const TRAYODASHI = [12, 27];
const DWADASHI_BEFORE = 1;
// Pradosh Kaal is the first fifth of the night (3 of its 15 muhurtas).
const KAAL_PART_OF_NIGHT = 5;
const kaal = (n) => ({
    start: n.sunset,
    end: new Date(n.sunset.getTime() + (n.sunrise.getTime() - n.sunset.getTime()) / KAAL_PART_OF_NIGHT),
});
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
function pradoshWindow(elong, [yesterday, today, tomorrow]) {
    const k = kaal(today);
    const tithiAt = (t) => Math.floor(elong(t) / lunation_1.DEGREES_PER_TITHI);
    const index = [tithiAt(k.start), tithiAt(k.end)].find((i) => TRAYODASHI.includes(i));
    if (index === undefined) {
        const skipped = TRAYODASHI.some((i) => tithiAt(k.start) === i + 1 && tithiAt(kaal(yesterday).end) === i - DWADASHI_BEFORE);
        return skipped ? k : null;
    }
    const start = (0, lunation_1.elongationTime)(elong, index * lunation_1.DEGREES_PER_TITHI, k.start);
    const end = (0, lunation_1.elongationTime)(elong, (index + 1) * lunation_1.DEGREES_PER_TITHI, k.end);
    const overlap = (n) => {
        const w = kaal(n);
        return Math.max(0, Math.min(w.end.getTime(), end.getTime()) - Math.max(w.start.getTime(), start.getTime()));
    };
    const mine = overlap(today);
    if (overlap(yesterday) >= mine || overlap(tomorrow) > mine)
        return null;
    return {
        start: new Date(Math.max(k.start.getTime(), start.getTime())),
        end: new Date(Math.min(k.end.getTime(), end.getTime())),
    };
}
exports.pradoshWindow = pradoshWindow;
