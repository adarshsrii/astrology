"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateMonthlyPanchang = void 0;
const panchang_v2_1 = require("./panchang-v2");
const EKADASHI = 11;
const DWADASHI = 12;
const CHATURTHI = 4;
const CHATURDASHI = 14;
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
    // Number of days in this month (day 0 of next month = last day of this month)
    const daysInMonth = new Date(year, month, 0).getDate();
    // Memoised and lazy: the Ekadashi rule may read the day before day 1 or two past the last.
    const cache = new Map();
    const at = (day) => {
        if (!cache.has(day))
            cache.set(day, (0, panchang_v2_1.calculateFullPanchang)(isoDate(year, month, day), latitude, longitude, timezone));
        return cache.get(day);
    };
    const days = [];
    for (let day = 1; day <= daysInMonth; day++) {
        // Sankranti: sun sign changed from the previous day of this month
        const sankranti = day > 1 && at(day).sunSign.name !== at(day - 1).sunSign.name;
        const isEkadashi = isEkadashiVrat((offset) => at(day + offset));
        days.push(toDailySummary({ date: isoDate(year, month, day), panchang: at(day), isEkadashi, sankranti }));
    }
    return { year, month, location: { lat: latitude, lon: longitude, timezone }, days };
}
exports.calculateMonthlyPanchang = calculateMonthlyPanchang;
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
 * ponytail: Smarta/Vaishnava splits and Dashami-vedha before arunodaya are not
 * modelled; an Ekadashi that starts after sunset and ends before the next sunrise
 * is invisible (the engine lists tithis only up to sunset).
 */
function isEkadashiVrat(at) {
    const today = at(0);
    if (sunriseTithi(today) !== EKADASHI) {
        return today.tithi[1]?.number === EKADASHI && sunriseTithi(at(1)) !== EKADASHI;
    }
    if (sunriseTithi(at(-1)) === EKADASHI)
        return sunriseTithi(at(1)) === DWADASHI;
    if (sunriseTithi(at(1)) === EKADASHI)
        return sunriseTithi(at(2)) !== DWADASHI;
    return true;
}
function specialDaysOf({ panchang, isEkadashi, sankranti }) {
    const tithi = panchang.tithi[0];
    const tags = [
        [tithi.name === 'Purnima', 'Purnima'],
        [tithi.name === 'Amavasya', 'Amavasya'],
        [isEkadashi, 'Ekadashi'],
        // The day's own Pradosh Vrat row (timings/pradosh.ts), not Trayodashi at
        // sunrise: Lucknow's Pradosh on 21 Dec 2026 is a Dwadashi morning.
        [(panchang.auspiciousMuhurats || []).some((m) => m.name === 'Pradosh Vrat'), 'Pradosh'],
        [tithi.number === CHATURTHI, 'Chaturthi'],
        [tithi.number === CHATURDASHI && panchang.paksha === 'Krishna', 'Shivaratri'],
        [sankranti, 'Sankranti'],
    ];
    return tags.filter(([on]) => on).map(([, name]) => name);
}
function toDailySummary(input) {
    const { date, panchang, isEkadashi } = input;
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
