"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.specialDaysOn = exports.monthlyPanchangDays = exports.calculateMonthlyPanchang = void 0;
const panchang_v2_1 = require("./panchang-v2");
const vratDays_1 = require("./timings/vratDays");
const EKADASHI = 11;
const DWADASHI = 12;
// The vrat rules read from the day before to two days after.
const FIRST_OFFSET = -1;
const LAST_OFFSET = 2;
/**
 * Calculate Panchang for every day of a given month.
 *
 * @param year   Gregorian year  (e.g. 2026)
 * @param month  Gregorian month (1-12)
 * @param latitude   Location latitude in degrees
 * @param longitude  Location longitude in degrees
 * @param timezone   IANA timezone string (e.g. "Asia/Kolkata")
 * @returns MonthlyPanchangResult with a DailySummary for each day
 */
function calculateMonthlyPanchang(year, month, latitude, longitude, timezone) {
    const days = [];
    for (const day of monthlyPanchangDays(year, month, { latitude, longitude, timezone }))
        if (day)
            days.push(day);
    return { year, month, location: { lat: latitude, lon: longitude, timezone }, days };
}
exports.calculateMonthlyPanchang = calculateMonthlyPanchang;
/**
 * The days of calculateMonthlyPanchang one at a time, so a caller can give the
 * UI a turn between steps. Each step computes one new day's panchang; the first
 * steps only read the neighbours day 1's rules need, and yield null.
 */
function* monthlyPanchangDays(year, month, place) {
    // Number of days in this month (day 0 of next month = last day of this month)
    const daysInMonth = new Date(year, month, 0).getDate();
    const at = monthReader(year, month, place);
    for (let day = 1 + FIRST_OFFSET; day < 1 + LAST_OFFSET; day++) {
        at(day);
        yield null;
    }
    for (let day = 1; day <= daysInMonth; day++) {
        yield toDailySummary(dayInput(place.timezone, (offset) => at(day + offset)));
    }
}
exports.monthlyPanchangDays = monthlyPanchangDays;
/**
 * `specialDays` of one date (yyyy-MM-dd), as calculateMonthlyPanchang gives
 * them, from that day's panchang and the three neighbours its rules read.
 */
function specialDaysOn(date, place) {
    const [year, month, day] = date.split('-').map(Number);
    // Checked first: isoDate would roll 30 Feb into March, and throws its own error on NaN.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isoDate(year, month, day) !== date) {
        throw new RangeError(`specialDaysOn: not a yyyy-MM-dd date: ${date}`);
    }
    const at = monthReader(year, month, place);
    return specialDaysOf(dayInput(place.timezone, (offset) => at(day + offset)));
}
exports.specialDaysOn = specialDaysOn;
/** Panchangs by day of the month, each computed once; the vrat rules read past both ends of the month. */
function monthReader(year, month, { latitude, longitude, timezone }) {
    const cache = new Map();
    return (day) => {
        const cached = cache.get(day);
        if (cached)
            return cached;
        const panchang = (0, panchang_v2_1.calculateFullPanchang)(isoDate(year, month, day), latitude, longitude, timezone);
        cache.set(day, panchang);
        return panchang;
    };
}
/** Day 0's panchang and vrats; `at` reads the days round it by offset. */
function dayInput(timezone, at) {
    const skies = [];
    for (let offset = FIRST_OFFSET; offset <= LAST_OFFSET; offset++)
        skies.push((0, vratDays_1.skyOf)(at(offset), timezone));
    return { panchang: at(0), isEkadashi: isEkadashiVrat(at), vrats: vratsOf(skies) };
}
/** yyyy-MM-dd of `day` in the month; 0 and daysInMonth+1 roll into the neighbours. */
function isoDate(year, month, day) {
    return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}
const sunriseTithi = (p) => p.tithi[0]?.number;
/**
 * Is day 0 the Ekadashi vrat day (Smarta, Drik Panchang's primary date)? Same rule
 * as Pocket Pandit's mobile/services/vrat.core.ts, tithi numbers paksha-relative:
 * - Ekadashi at one sunrise: that day.
 * - At two sunrises: the second if Dwadashi holds the third sunrise (Ekadashi and
 *   Dwadashi both increase, so parana still falls in Dwadashi; Drik: Unmilini
 *   Mahadwadashi, Delhi 27 May 2026), else the first (Smarta "with family").
 * - At no sunrise (kshaya): the day it starts on.
 * - At one sunrise only, having begun the day before, with no Dwadashi at the
 *   sunrise after (Dwadashi kshaya): the day it begins, Drik's Smarta day; the
 *   sunrise day is Drik's Gauna (Kathmandu 10 Jul 2026, New York 6 Sep 2026).
 * ponytail: Smarta/Vaishnava splits and Dashami-vedha before arunodaya are not
 * modelled; an Ekadashi that starts after sunset and ends before the next sunrise
 * is invisible (the engine lists tithis only up to sunset).
 */
function isEkadashiVrat(at) {
    const today = at(0);
    if (sunriseTithi(today) !== EKADASHI) {
        // Begins today: kshaya, or at tomorrow's sunrise only with Dwadashi kshaya.
        if (today.tithi[1]?.number !== EKADASHI)
            return false;
        return sunriseTithi(at(1)) !== EKADASHI || sunriseTithi(at(2)) !== DWADASHI;
    }
    if (sunriseTithi(at(-1)) === EKADASHI)
        return sunriseTithi(at(1)) === DWADASHI;
    if (sunriseTithi(at(1)) === EKADASHI)
        return sunriseTithi(at(2)) !== DWADASHI;
    // One sunrise: given to yesterday if it began then and Dwadashi is kshaya.
    return at(-1).tithi[1]?.number !== EKADASHI || sunriseTithi(at(1)) === DWADASHI;
}
/**
 * Today's vrats from the sky of yesterday, today and the next two days. Up to 2.3.10 each was the tithi at sunrise, so a Chaturthi
 * at two sunrises gave two days (New Delhi 5 and 6 May 2026), one at none gave
 * none (Drik's 3 Jun, 3 Jul, 31 Aug), Shivaratri skipped May, Purnima skipped
 * December, and Sankranti was a day late and never on the 1st.
 */
function vratsOf(skies) {
    const [yesterday, today, tomorrow, after] = skies;
    const madh = [yesterday, today, tomorrow].map(vratDays_1.madhyahna);
    const kept = (index, windows, earlier = false) => (0, vratDays_1.keptInWindow)(vratDays_1.elongationAt, { index, earlier }, windows);
    return {
        purnima: (0, vratDays_1.beginsBy)(vratDays_1.elongationAt, vratDays_1.TITHI_INDEX.PURNIMA, madh),
        amavasya: kept(vratDays_1.TITHI_INDEX.AMAVASYA, [yesterday, today, tomorrow].map(vratDays_1.aparahna), true),
        chaturthi: kept(vratDays_1.TITHI_INDEX.SHUKLA_CHATURTHI, madh, true)
            || kept(vratDays_1.TITHI_INDEX.KRISHNA_CHATURTHI, [(0, vratDays_1.moonrise)(yesterday, today), (0, vratDays_1.moonrise)(today, tomorrow), (0, vratDays_1.moonrise)(tomorrow, after)]),
        shivaratri: kept(vratDays_1.TITHI_INDEX.KRISHNA_CHATURDASHI, [(0, vratDays_1.nishita)(yesterday, today), (0, vratDays_1.nishita)(today, tomorrow), (0, vratDays_1.nishita)(tomorrow, after)]),
        sankranti: (0, vratDays_1.isSankranti)(skies),
    };
}
function specialDaysOf({ panchang, isEkadashi, vrats }) {
    const tags = [
        [vrats.purnima, 'Purnima'],
        // Drik's Darsha Amavasya, the fast; the tithi's own day can be the next.
        [vrats.amavasya, 'Amavasya'],
        [isEkadashi, 'Ekadashi'],
        // The day's own Pradosh Vrat row (timings/pradosh.ts), not Trayodashi at
        // sunrise: Lucknow's Pradosh on 21 Dec 2026 is a Dwadashi morning.
        [(panchang.auspiciousMuhurats || []).some((m) => m.name === 'Pradosh Vrat'), 'Pradosh'],
        // Vinayaka (Shukla) and Sankashti (Krishna) alike, as the web labels it.
        [vrats.chaturthi, 'Chaturthi'],
        [vrats.shivaratri, 'Shivaratri'],
        [vrats.sankranti, 'Sankranti'],
    ];
    return tags.filter(([on]) => on).map(([, name]) => name);
}
function toDailySummary(input) {
    const { panchang, isEkadashi } = input;
    const { date } = panchang;
    const [tithi, nakshatra] = [panchang.tithi[0], panchang.nakshatra[0]];
    const specialDays = specialDaysOf(input);
    return {
        date,
        weekday: new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' }),
        // Format sunrise/sunset to 12-hour AM/PM style
        sunrise: convertTo12Hour(panchang.sunrise),
        sunset: convertTo12Hour(panchang.sunset),
        tithi: { name: tithi.name, paksha: panchang.paksha, progress: tithi.progress },
        nakshatra: { name: nakshatra.name, pada: nakshatra.pada, lord: nakshatra.lord },
        yoga: { name: panchang.yoga[0].name },
        karana: { name: panchang.karana[0].name },
        moonSign: panchang.moonSign.name,
        sunSign: panchang.sunSign.name,
        moonPhase: panchang.moonPhase.name,
        moonIllumination: panchang.moonPhase.illumination,
        specialDays,
        isPurnima: specialDays.includes('Purnima'),
        isAmavasya: specialDays.includes('Amavasya'),
        isEkadashi,
    };
}
/**
 * Convert 24-hour "HH:MM" string to "H:MM AM/PM" format.
 * Returns the original string if it doesn't match expected format.
 */
function convertTo12Hour(time) {
    if (!time)
        return time;
    const match = time.match(/^(\d{1,2}):(\d{2})/);
    if (!match)
        return time;
    let hour = parseInt(match[1], 10);
    const minute = match[2];
    const ampm = hour >= 12 ? 'PM' : 'AM';
    if (hour === 0)
        hour = 12;
    else if (hour > 12)
        hour -= 12;
    return `${hour}:${minute} ${ampm}`;
}
