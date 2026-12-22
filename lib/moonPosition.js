const SunCalc = require("suncalc");
const moonTimes = require("./moonTimes");

/**
 * Calculate moon position, illumination, and rise/set times for a given date and location.
 *
 * @param {string|Date} date - Date string or Date object for which to calculate moon panchang.
 * @param {number} latitude - Geographic latitude.
 * @param {number} longitude - Geographic longitude.
 * @param {string} [timezone='UTC'] - IANA timezone identifier for formatted output.
 * @returns {object} An object containing getMoonPosition, getMoonIllumination, and getMoonTimes.
 */
function calculateMoonPosition(date, latitude, longitude, timezone = "UTC") {
    const parsedDate = new Date(date);

    // Get raw moon position and illumination from SunCalc
    const getMoonPosition = SunCalc.getMoonPosition(parsedDate, latitude, longitude);
    const getMoonIllumination = SunCalc.getMoonIllumination(parsedDate);

    const getMoonTimes = moonTimes(date, latitude, longitude, timezone);

    return { getMoonPosition, getMoonIllumination, getMoonTimes };
}

module.exports = calculateMoonPosition;
