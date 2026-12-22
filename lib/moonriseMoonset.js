const moonTimes = require('./moonTimes');

function calculateMoonriseMoonset(date, latitude, longitude, timezone = "UTC") {
    const { rise, set } = moonTimes(date, latitude, longitude, timezone);
    return { moonrise: rise, moonset: set };
}

module.exports = calculateMoonriseMoonset;
