const { DateTime } = require("luxon");

// Wall-clock "HH:mm" or "HH:mm:ss" on `date`, read in the place's zone. new Date()
// would read it in the machine's zone, so a UTC server or a phone in Sydney moved
// Lucknow's Abhijit by hours.
const atPlace = (date, time, timezone) => {
    const t = DateTime.fromISO(`${date}T${time}`, { zone: timezone });
    if (!t.isValid) throw new Error(`Invalid time ${date} ${time} in ${timezone}`);
    return t;
};

const calculateAbhijeetMuhurt = (date, sunrise, sunset, latitude, longitude, timezone) => {
    const sunriseTime = atPlace(date, sunrise, timezone);
    const sunsetTime = atPlace(date, sunset, timezone);

    // Day is divided into 15 muhurtas
    const timeDiff = sunsetTime.diff(sunriseTime, 'minutes').minutes;
    const muhurtDuration = timeDiff / 15;

    // Abhijit Muhurat is the 8th muhurta (index 7, one muhurta duration)
    const abhijeetStartTime = sunriseTime.plus({ minutes: muhurtDuration * 7 });
    const abhijeetEndTime = sunriseTime.plus({ minutes: muhurtDuration * 8 });

    return {
        start: abhijeetStartTime.toFormat('HH:mm:ss'),
        end: abhijeetEndTime.toFormat('HH:mm:ss')
    };
}

module.exports = calculateAbhijeetMuhurt;
