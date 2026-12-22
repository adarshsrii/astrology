// The panchang's own sunrise (upper limb, 34' refraction, VSOP87 Sun), so every
// screen that shows or divides the day agrees with the panchang and with USNO.
const { sunRiseSet } = require('../dist/panchang/src/timings/sunrise');
const { placeDay, clockAt } = require('./placeDay');

const NOON = { hour: 12 };

function calculateSunriseSunset(date, latitude, longitude, timezone = "UTC") {
    const noon = placeDay(date, timezone).set(NOON).toJSDate();
    const { sunrise, sunset } = sunRiseSet(noon, { lat: Number(latitude), lon: Number(longitude), altitudeM: 0 });
    return { sunrise: clockAt(sunrise, timezone), sunset: clockAt(sunset, timezone) };
}

module.exports = calculateSunriseSunset;
