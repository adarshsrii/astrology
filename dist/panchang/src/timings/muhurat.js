"use strict";
/**
 * Muhurat (auspicious timing) calculations for Panchang v2.
 * Wraps existing lib/ functions and adds computed muhurats.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateMuhurats = void 0;
/**
 * Parse "HH:mm" or "HH:mm:ss" into total minutes from midnight.
 */
function parseTimeToMinutes(time) {
    const parts = time.split(':').map(Number);
    return parts[0] * 60 + parts[1];
}
/**
 * Convert total minutes from midnight to "HH:mm" string.
 * Handles wrap-around past midnight (mod 1440).
 */
function minutesToHHMM(minutes) {
    let m = Math.round(minutes) % 1440;
    if (m < 0)
        m += 1440;
    const h = Math.floor(m / 60);
    const min = m % 60;
    return `${h.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
}
/**
 * Strip seconds from "HH:mm:ss" -> "HH:mm", or return as-is if already "HH:mm".
 */
function toHHMM(time) {
    const parts = time.split(':');
    return `${parts[0]}:${parts[1]}`;
}
/**
 * Calculate all auspicious muhurats for a given date.
 *
 * @param sunrise - "HH:mm" format
 * @param sunset  - "HH:mm" format
 * @param date    - "yyyy-MM-dd" format
 * @param lat     - latitude
 * @param lon     - longitude
 * @param tz      - IANA timezone
 * @param pradosh - the Pradosh Vrat window ("HH:mm") when this is the Pradosh
 *   day (see timings/pradosh.ts). Optional, so a caller without one gets no row.
 */
function calculateMuhurats(sunrise, sunset, date, lat, lon, tz, pradosh = null) {
    const sunriseMin = parseTimeToMinutes(sunrise);
    const sunsetMin = parseTimeToMinutes(sunset);
    const dayDuration = sunsetMin - sunriseMin; // minutes of daytime
    const muhurtaDuration = dayDuration / 15; // one daytime muhurta
    // Night duration (sunset to next sunrise, approximated as 24h - dayDuration)
    const nightDuration = 1440 - dayDuration;
    const muhurats = [];
    // 1. Brahma Muhurta — 2 muhurtas before sunrise (1h 36min before, lasts 48 min)
    const brahmaStart = sunriseMin - (muhurtaDuration * 2);
    const brahmaEnd = sunriseMin - muhurtaDuration;
    muhurats.push({
        name: 'Brahma Muhurta',
        startTime: minutesToHHMM(brahmaStart),
        endTime: minutesToHHMM(brahmaEnd),
        description: 'Most auspicious time for meditation & spiritual practice, 2 muhurtas before sunrise',
    });
    // 2. Pratah Sandhya — from ~1h12m (1.5 muhurtas) before sunrise to sunrise
    // Drik Panchang uses: start = sunrise - (nightMuhurta * 1.5), end = sunrise
    const nightMuhurta = nightDuration / 15;
    const pratahStart = sunriseMin - (nightMuhurta * 1.5);
    muhurats.push({
        name: 'Pratah Sandhya',
        startTime: minutesToHHMM(pratahStart),
        endTime: minutesToHHMM(sunriseMin),
        description: 'Morning twilight period, ideal for Sandhyavandanam',
    });
    // 3. Abhijit Muhurat — use existing lib function
    try {
        // lib/ sits 3 levels up from panchang/src/timings (source, jest) but 4 up from
        // dist/panchang/src/timings (the build the app loads). Both literal paths are
        // needed: Metro bundles every static require and skips the one that misses.
        let calculateAbhijeetMuhurt;
        try {
            calculateAbhijeetMuhurt = require('../../../lib/abhijeetMuhurt');
        }
        catch {
            calculateAbhijeetMuhurt = require('../../../../lib/abhijeetMuhurt');
        }
        // The lib expects sunrise/sunset with seconds
        const sunriseWithSec = sunrise.length === 5 ? sunrise + ':00' : sunrise;
        const sunsetWithSec = sunset.length === 5 ? sunset + ':00' : sunset;
        const abhijit = calculateAbhijeetMuhurt(date, sunriseWithSec, sunsetWithSec, lat, lon, tz);
        muhurats.push({
            name: 'Abhijit Muhurat',
            startTime: toHHMM(abhijit.start),
            endTime: toHHMM(abhijit.end),
            description: 'Midday auspicious period ruled by Lord Vishnu, ideal for important tasks',
        });
    }
    catch {
        // Fallback: compute manually (muhurta #8, i.e. index 7-8 after sunrise)
        const abhijitStart = sunriseMin + muhurtaDuration * 7;
        const abhijitEnd = sunriseMin + muhurtaDuration * 8;
        muhurats.push({
            name: 'Abhijit Muhurat',
            startTime: minutesToHHMM(abhijitStart),
            endTime: minutesToHHMM(abhijitEnd),
            description: 'Midday auspicious period ruled by Lord Vishnu, ideal for important tasks',
        });
    }
    // 4. Vijaya Muhurat — the muhurta spanning the midpoint between Abhijit and sunset
    // Drik Panchang: roughly the 11th muhurta (index 10) from sunrise
    const vijayaStart = sunriseMin + muhurtaDuration * 10;
    const vijayaEnd = sunriseMin + muhurtaDuration * 11;
    muhurats.push({
        name: 'Vijaya Muhurat',
        startTime: minutesToHHMM(vijayaStart),
        endTime: minutesToHHMM(vijayaEnd),
        description: 'Afternoon auspicious period for victory & success in endeavors',
    });
    // 5. Godhuli Muhurat — starts ~1 min before sunset, lasts ~24 min (sunset-1 to sunset+23)
    // Drik Panchang pattern: from ~sunset to sunset + half a nightMuhurta
    muhurats.push({
        name: 'Godhuli Muhurat',
        startTime: minutesToHHMM(sunsetMin - 1),
        endTime: minutesToHHMM(sunsetMin + 22),
        description: 'Cow-dust time around sunset, auspicious for marriages & ceremonies',
    });
    // 5b. Pradosh Vrat — the Trayodashi twilight, twice a lunar month.
    //
    // ⚠ IT IS CALLED "PRADOSH VRAT", NOT "PRADOSH KAAL", AND THAT IS DELIBERATE.
    // Checked on the web 2026-09-20 because Saurabh asked whether Pradosh is not
    // a daily thing — and he was right to ask. The popular sources contradict
    // each other: some define Pradosh KAAL as the twilight around sunset that
    // occurs EVERY day (Drik's own wording, "Trayodashi Tithi falls during
    // Pradosh Kaal", only makes sense if the Kaal also exists on other days),
    // while others say it happens only twice a month. The Sanskrit pradoṣa just
    // means dusk, so the daily reading has the better of it.
    // Labelling a Trayodashi-only row "Pradosh Kaal" would have the app assert
    // that the window does not exist on the other thirteen days, which is a side
    // this app has no business taking. "Pradosh Vrat" is the observance, it is
    // unambiguously Trayodashi-only, and it is what people actually look up.
    //
    // ⚠ NOT A CLASSICAL MUHURTA. I checked the ten extracted texts before adding
    // it: "pradosh" appears TWICE in the whole corpus, both in Prasna Marga
    // ("XVI. Pradosha: At dusk, i.e., just before and immediately after sunset"
    // and a glossary line "Pradosha ... Twilight"), and ZERO times in muhurta.txt,
    // the dedicated muhurta text. It is a Shaivite VRATA convention, not Vedic
    // muhurta — so it is offered on the day it is observed, and not presented as
    // something the shastras time to the minute.
    //
    // THE WINDOW IS DRIK'S. Drik states no duration in words ("Pradosh Kaal
    // which starts after Sunset"), and other sources disagree (anytimeastro 1.5 h
    // before sunset to 1 h after; others 45 min either side). But the window Drik
    // PRINTS for every Pradosh is Trayodashi's overlap with the first fifth of the
    // night, which 2.3.7 and earlier cut to 48 min from sunset. That also chose
    // the wrong day: Lucknow 21 Dec 2026, Trayodashi from 17:36 after a 17:18
    // sunset, was dropped for 5 Jan 2027. Rule, day choice and the Drik
    // comparison: timings/pradosh.ts.
    if (pradosh) {
        muhurats.push({
            name: 'Pradosh Vrat',
            startTime: pradosh.start,
            endTime: pradosh.end,
            description: 'Trayodashi twilight — the window for Pradosh Vrat worship of Shiva',
        });
    }
    // 6. Sayahna Sandhya — from sunset to sunset + 1.5 night muhurtas
    // Mirrors Pratah Sandhya: Pratah = 1.5 night muhurtas before sunrise, Sayahna = 1.5 after sunset
    const sayahnaEnd = sunsetMin + (nightMuhurta * 1.5);
    muhurats.push({
        name: 'Sayahna Sandhya',
        startTime: minutesToHHMM(sunsetMin),
        endTime: minutesToHHMM(sayahnaEnd),
        description: 'Evening twilight period, ideal for evening prayers & Sandhyavandanam',
    });
    // 7. Nishita Muhurat — midnight +/- 24 min
    // Midnight = midpoint between sunset and next sunrise
    const midnightMin = sunsetMin + nightDuration / 2;
    muhurats.push({
        name: 'Nishita Muhurat',
        startTime: minutesToHHMM(midnightMin - 24),
        endTime: minutesToHHMM(midnightMin + 24),
        description: 'Midnight auspicious period, sacred for worship of Lord Shiva',
    });
    return muhurats;
}
exports.calculateMuhurats = calculateMuhurats;
