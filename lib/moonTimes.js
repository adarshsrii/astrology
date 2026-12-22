// The panchang's own moonrise and moonset (topocentric, the moon's centre on
// the horizon, as Drik times them) for the place's calendar day, as "HH:mm:ss".
// SunCalc's were geocentric and up to 17 minutes early.
const { moonRiseSet } = require('../dist/panchang/src/timings/moonrise');
const { placeDay, clockAt } = require('./placeDay');

function moonTimes(date, latitude, longitude, timezone) {
    const day = placeDay(date, timezone);
    const hours = day.plus({ days: 1 }).diff(day, 'hours').hours;
    const { rise, set } = moonRiseSet(day.toJSDate(), { lat: Number(latitude), lon: Number(longitude), altitudeM: 0 }, hours);
    return { rise: clockAt(rise, timezone), set: clockAt(set, timezone) };
}

module.exports = moonTimes;
