"use strict";
/**
 * Kalam (inauspicious timing) calculations for Panchang v2.
 * Wraps existing lib/ functions with typed interfaces.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateKalams = void 0;
const clock_1 = require("./clock");
/**
 * The inauspicious kalams of a day, from its exact sunrise and sunset (with
 * seconds), each printed at the nearest minute as Drik prints them.
 */
function calculateKalams(day) {
    const { sunrise, sunset, date, tz } = day;
    const kalams = [];
    const sunriseWithSec = sunrise.length === 5 ? sunrise + ':00' : sunrise;
    const sunsetWithSec = sunset.length === 5 ? sunset + ':00' : sunset;
    // 1. Rahu Kalam
    try {
        // lib/ sits 3 levels up from panchang/src/timings (source, jest) but 4 up from
        // dist/panchang/src/timings (the build the app loads). Both literal paths are
        // needed: Metro bundles every static require and skips the one that misses.
        let calculateRahuKalam;
        try {
            calculateRahuKalam = require('../../../lib/rahuKalam');
        }
        catch {
            calculateRahuKalam = require('../../../../lib/rahuKalam');
        }
        const rahu = calculateRahuKalam(date, sunriseWithSec, sunsetWithSec, tz);
        kalams.push({
            name: 'Rahu Kalam',
            startTime: (0, clock_1.nearestClock)(rahu.start),
            endTime: (0, clock_1.nearestClock)(rahu.end),
            description: 'Inauspicious period ruled by Rahu; avoid new ventures & travel',
        });
    }
    catch {
        // Skip if lib unavailable
    }
    // 2. Gulika Kalam (same segment-based calculation as Rahu)
    try {
        let calculateGulikaKalam;
        try {
            calculateGulikaKalam = require('../../../lib/gulikaKalam');
        }
        catch {
            calculateGulikaKalam = require('../../../../lib/gulikaKalam');
        }
        const gulikaResult = calculateGulikaKalam(date, sunriseWithSec, sunsetWithSec, tz);
        if (gulikaResult && gulikaResult.start) {
            kalams.push({
                name: 'Gulika Kalam',
                startTime: (0, clock_1.nearestClock)(gulikaResult.start),
                endTime: (0, clock_1.nearestClock)(gulikaResult.end),
                description: 'Inauspicious period ruled by Saturn\'s son Gulika; avoid auspicious activities',
            });
        }
    }
    catch {
        // Skip if lib unavailable
    }
    // 3. Yamaganda (Yamghant Kalam)
    try {
        let calculateYamghantKalam;
        try {
            calculateYamghantKalam = require('../../../lib/yamghantKalam');
        }
        catch {
            calculateYamghantKalam = require('../../../../lib/yamghantKalam');
        }
        const yama = calculateYamghantKalam(date, sunriseWithSec, sunsetWithSec, tz);
        kalams.push({
            name: 'Yamaganda',
            startTime: (0, clock_1.nearestClock)(yama.start),
            endTime: (0, clock_1.nearestClock)(yama.end),
            description: 'Inauspicious period ruled by Yama; avoid important activities',
        });
    }
    catch {
        // Skip if lib unavailable
    }
    // 4. Varjyam — nakshatra-based timing (placeholder with note)
    kalams.push({
        name: 'Varjyam',
        startTime: '',
        endTime: '',
        description: 'Nakshatra-dependent inauspicious period (requires precise nakshatra transition times)',
    });
    // 5. Dur Muhurtam
    try {
        let calculateDurMuhurtam;
        try {
            calculateDurMuhurtam = require('../../../lib/durMuhurtam');
        }
        catch {
            calculateDurMuhurtam = require('../../../../lib/durMuhurtam');
        }
        const durPeriods = calculateDurMuhurtam(date, sunriseWithSec, sunsetWithSec, tz, day.nightAfter);
        durPeriods.forEach((period, index) => {
            const startTime = (0, clock_1.nearestClock)(period.start);
            const endTime = (0, clock_1.nearestClock)(period.end);
            const label = durPeriods.length > 1 ? `Dur Muhurtam ${index + 1}` : 'Dur Muhurtam';
            kalams.push({
                name: label,
                startTime,
                endTime,
                description: 'Inauspicious muhurta; avoid starting new activities during this period',
            });
        });
    }
    catch {
        // Skip if lib unavailable
    }
    return kalams;
}
exports.calculateKalams = calculateKalams;
