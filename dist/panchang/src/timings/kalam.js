"use strict";
/**
 * Kalam (inauspicious timing) calculations for Panchang v2.
 * Wraps existing lib/ functions with typed interfaces.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateKalams = void 0;
/**
 * Strip seconds from "HH:mm:ss" -> "HH:mm", or return as-is if already "HH:mm".
 */
function toHHMM(time) {
    const parts = time.split(':');
    return `${parts[0]}:${parts[1]}`;
}
/**
 * Parse ISO timestamp or "HH:mm:ss" to "HH:mm".
 */
function normalizeTime(time) {
    // Handle ISO format like "2026-03-20T06:10:00.000+05:30"
    if (time.includes('T')) {
        const timePart = time.split('T')[1];
        const parts = timePart.split(':');
        return `${parts[0]}:${parts[1]}`;
    }
    return toHHMM(time);
}
/**
 * Calculate all inauspicious kalams for a given date.
 *
 * @param sunrise - "HH:mm" format
 * @param sunset  - "HH:mm" format
 * @param date    - "yyyy-MM-dd" format
 * @param lat     - latitude
 * @param lon     - longitude
 * @param tz      - IANA timezone
 */
function calculateKalams(sunrise, sunset, date, lat, lon, tz) {
    const kalams = [];
    // Ensure sunrise/sunset have seconds for lib functions that expect "HH:mm:ss"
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
            startTime: toHHMM(rahu.start),
            endTime: toHHMM(rahu.end),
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
                startTime: toHHMM(gulikaResult.start),
                endTime: toHHMM(gulikaResult.end),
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
            startTime: toHHMM(yama.start),
            endTime: toHHMM(yama.end),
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
        const durPeriods = calculateDurMuhurtam(date, sunriseWithSec, sunsetWithSec, tz);
        durPeriods.forEach((period, index) => {
            const startTime = normalizeTime(period.start);
            const endTime = normalizeTime(period.end);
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
