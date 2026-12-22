const { DateTime } = require('luxon');

/**
 * The day's sunrise and sunset ("HH:mm" or "HH:mm:ss"), read as wall-clock times
 * on `date` in `timezone` (interpreted, not converted: new Date() would read them
 * in the machine's zone). A sunset at or before its sunrise is past midnight,
 * as Reykjavik's are in June, so it falls on the next calendar day.
 */
function dayBounds(date, sunrise, sunset, timezone) {
    const sunriseTime = DateTime.fromISO(`${date}T${sunrise}`, { zone: timezone });
    const sameDaySunset = DateTime.fromISO(`${date}T${sunset}`, { zone: timezone });
    if (!sunriseTime.isValid || !sameDaySunset.isValid) {
        throw new Error(`Invalid sunrise/sunset for ${date} in ${timezone}`);
    }
    const sunsetTime = sameDaySunset > sunriseTime ? sameDaySunset : sameDaySunset.plus({ days: 1 });
    return { sunriseTime, sunsetTime };
}

module.exports = dayBounds;
