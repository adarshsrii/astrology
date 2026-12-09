"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findNextPradosh = exports.calculateFullPanchang = void 0;
const tithi_1 = require("./core/tithi");
const nakshatra_1 = require("./core/nakshatra");
const yoga_1 = require("./core/yoga");
const karana_1 = require("./core/karana");
const rashi_1 = require("./core/rashi");
const constants_1 = require("./core/constants");
const muhurat_1 = require("./timings/muhurat");
const kalam_1 = require("./timings/kalam");
const nakshatraKalam_1 = require("./timings/nakshatraKalam");
const pradosh_1 = require("./timings/pradosh");
const lunation_1 = require("./core/lunation");
const luxon_1 = require("luxon");
const MOON_PHASES = [
    'New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
    'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent',
];
function getMoonPhaseName(tithiIndex) {
    // Derive phase from tithi number (more accurate than angular division)
    // Tithi 0 = Shukla Pratipad (just after new moon)
    // Tithi 14 = Purnima (full moon)
    // Tithi 15 = Krishna Pratipad (just after full moon)
    // Tithi 29 = Amavasya (new moon)
    if (tithiIndex <= 0)
        return 'New Moon';
    if (tithiIndex <= 3)
        return 'Waxing Crescent';
    if (tithiIndex <= 6)
        return 'First Quarter';
    if (tithiIndex <= 10)
        return 'Waxing Gibbous';
    if (tithiIndex <= 14)
        return 'Full Moon';
    if (tithiIndex <= 18)
        return 'Waning Gibbous';
    if (tithiIndex <= 21)
        return 'Last Quarter';
    if (tithiIndex <= 25)
        return 'Waning Crescent';
    return 'New Moon';
}
const RITUS = [
    { vedic: 'Vasanta', english: 'Spring' },
    { vedic: 'Grishma', english: 'Summer' },
    { vedic: 'Varsha', english: 'Monsoon' },
    { vedic: 'Sharad', english: 'Autumn' },
    { vedic: 'Hemanta', english: 'Pre-Winter' },
    { vedic: 'Shishira', english: 'Winter' },
];
const SOLAR_MONTHS = [
    'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya',
    'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena',
];
const SAMVATSARS = [
    'Prabhava', 'Vibhava', 'Shukla', 'Pramodoota', 'Prajothpatti',
    'Angirasa', 'Srimukha', 'Bhava', 'Yuva', 'Dhata',
    'Ishvara', 'Bahudhanya', 'Pramathi', 'Vikrama', 'Vrisha',
    'Chitrabhanu', 'Svabhanu', 'Tarana', 'Parthiva', 'Vyaya',
    'Sarvajit', 'Sarvadhari', 'Virodhi', 'Vikrita', 'Khara',
    'Nandana', 'Vijaya', 'Jaya', 'Manmatha', 'Durmukhi',
    'Hevilambi', 'Vilambi', 'Vikari', 'Sharvari', 'Plava',
    'Shubhakrit', 'Shobhakrit', 'Krodhi', 'Vishvavasu', 'Parabhava',
    'Plavanga', 'Kilaka', 'Saumya', 'Sadharana', 'Virodhikrit',
    'Paridhaavi', 'Pramadicha', 'Ananda', 'Rakshasa', 'Nala',
    'Pingala', 'Kalayukti', 'Siddharthi', 'Raudri', 'Durmathi',
    'Dundubhi', 'Rudhirodgari', 'Raktakshi', 'Krodhana', 'Akshaya',
];
function calculateDurations(sunriseStr, sunsetStr) {
    const [sh, sm] = sunriseStr.split(':').map(Number);
    const [eh, em] = sunsetStr.split(':').map(Number);
    const sunriseMin = sh * 60 + sm;
    const sunsetMin = eh * 60 + em;
    const dayMins = sunsetMin - sunriseMin;
    const nightMins = 1440 - dayMins;
    const midMins = sunriseMin + Math.floor(dayMins / 2);
    const fmtDuration = (mins) => {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return `${h}h ${String(m).padStart(2, '0')}m`;
    };
    const fmtTime = (mins) => {
        const h = mins % 1440;
        const hh = Math.floor(h / 60);
        const mm = h % 60;
        return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    };
    return {
        dinamana: fmtDuration(dayMins),
        ratrimana: fmtDuration(nightMins),
        madhyahna: fmtTime(midMins),
    };
}
function formatTimeHHMM(date, timezone) {
    if (!date)
        return '';
    return date.toLocaleTimeString('en-US', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hour12: false });
}
// 12:00 on `date` (YYYY-MM-DD) in the place's zone. An unknown zone keeps the
// old machine-noon rather than an Invalid Date.
function placeNoon(date, timezone) {
    const noon = luxon_1.DateTime.fromISO(`${date}T12:00`, { zone: timezone });
    return noon.isValid ? noon.toJSDate() : new Date(date + 'T12:00:00');
}
function calculateFullPanchang(date, latitude, longitude, timezone, lang = 'en') {
    // Use noon local time as an initial reference for sunrise/sunset calculation.
    // After computing sunrise, we re-compute planetary positions at sunrise
    // to match Drik Panchang convention (prevailing tithi/nakshatra at sunrise).
    // Noon at the PLACE, not the machine: `new Date(date + 'T12:00:00')` was the
    // phone's/server's noon, so a phone in Los Angeles showed Lucknow the next
    // day's nakshatra, yoga and karana. A Date argument is kept as the instant
    // the caller chose (the web passes the place's solar noon).
    const noonDate = typeof date === 'string' ? placeNoon(date, timezone) : date;
    // Use the date string to determine weekday (timezone-independent). A Date
    // argument is read in UTC, which is deterministic but not the place's zone.
    const varaDateStr = typeof date === 'string' ? date : noonDate.toISOString().split('T')[0];
    const location = { latitude, longitude, timezone };
    // ── Localized name tables ─────────────────────────────────────────────────
    // 'ne' gets its own slot-for-slot tables (see core/constants.ts). The
    // selection rule is unchanged: anything that is not 'hi' or 'ne' still falls
    // through to English, so an unrecognised lang behaves exactly as before.
    const localized = lang === 'hi' || lang === 'ne';
    const isNe = lang === 'ne';
    const L_TITHI = isNe ? constants_1.TITHI_NAMES_NE : constants_1.TITHI_NAMES_HI;
    const L_NAK = isNe ? constants_1.NAKSHATRAS_NE : constants_1.NAKSHATRAS_HI;
    const L_YOGA = isNe ? constants_1.YOGA_NAMES_NE : constants_1.YOGA_NAMES_HI;
    const L_KAR_REP = isNe ? constants_1.KARANA_NAMES_REPEATING_NE : constants_1.KARANA_NAMES_REPEATING_HI;
    const L_KAR_FIX = isNe ? constants_1.KARANA_NAMES_FIXED_NE : constants_1.KARANA_NAMES_FIXED_HI;
    const L_RASHI = isNe ? constants_1.RASHIS_NE : constants_1.RASHIS_HI;
    const L_VARA = isNe ? constants_1.VARA_NAMES_NE : constants_1.VARA_NAMES_HI;
    const L_MOONPH = isNe ? constants_1.MOON_PHASES_NE : constants_1.MOON_PHASES_HI;
    const L_PAKSHA = isNe ? constants_1.PAKSHA_NE : constants_1.PAKSHA_HI;
    const L_AYANA = isNe ? constants_1.AYANA_NE : constants_1.AYANA_HI;
    const L_RITU = isNe ? constants_1.RITU_NE : constants_1.RITU_HI;
    // Helper: compute sidereal sun/moon longitudes for a given Date
    function computeLongitudes(dt, ayan) {
        try {
            const { Ephemeris } = require('./calculations/ephemeris');
            const eph = new Ephemeris();
            const sunT = eph.calculatePosition(dt, 'Sun');
            const moonT = eph.calculatePosition(dt, 'Moon');
            return {
                sunLon: (0, constants_1.normalizeAngle)(sunT.longitude - ayan),
                moonLon: (0, constants_1.normalizeAngle)(moonT.longitude - ayan),
            };
        }
        catch {
            // Fallback: Jean Meeus low-precision
            const jd = dt.getTime() / 86400000 + 2440587.5;
            const T = (jd - 2451545.0) / 36525;
            const L0 = (0, constants_1.normalizeAngle)(280.46646 + 36000.76983 * T);
            const M = (0, constants_1.normalizeAngle)(357.52911 + 35999.05029 * T);
            const Mrad = M * Math.PI / 180;
            const C = (1.914602 - 0.004817 * T) * Math.sin(Mrad)
                + 0.019993 * Math.sin(2 * Mrad)
                + 0.000289 * Math.sin(3 * Mrad);
            const sLon = (0, constants_1.normalizeAngle)((0, constants_1.normalizeAngle)(L0 + C) - ayan);
            const Lm = (0, constants_1.normalizeAngle)(218.3165 + 481267.8813 * T);
            const Mm = (0, constants_1.normalizeAngle)(134.9634 + 477198.8676 * T);
            const F = (0, constants_1.normalizeAngle)(93.2721 + 483202.0175 * T);
            const MmRad = Mm * Math.PI / 180;
            const FRad = F * Math.PI / 180;
            const moonCorr = 6.289 * Math.sin(MmRad)
                - 1.274 * Math.sin(MmRad - 2 * FRad)
                + 0.658 * Math.sin(2 * FRad)
                - 0.186 * Math.sin(Mrad)
                - 0.114 * Math.sin(2 * FRad)
                + 0.059 * Math.sin(2 * MmRad)
                - 0.057 * Math.sin(MmRad - 2 * FRad + Mrad)
                + 0.053 * Math.sin(MmRad + 2 * FRad)
                + 0.046 * Math.sin(2 * FRad - Mrad)
                + 0.041 * Math.sin(MmRad - Mrad);
            const mLon = (0, constants_1.normalizeAngle)((0, constants_1.normalizeAngle)(Lm + moonCorr) - ayan);
            return { sunLon: sLon, moonLon: mLon };
        }
    }
    // Try to use Swiss Ephemeris, fall back to SunCalc-based calculations
    let sunLon = 0, moonLon = 0;
    let sunrise = null, sunset = null;
    let moonrise = null, moonset = null;
    let ayanamsa = 24.17; // Default Lahiri approximation for 2026
    try {
        const { Ephemeris } = require('./calculations/ephemeris');
        const ephemeris = new Ephemeris();
        ayanamsa = ephemeris.calculate_lahiri_ayanamsa(noonDate);
    }
    catch {
        // Use default ayanamsa
    }
    // Sunrise/sunset `days` after (or before) the requested one, as SunCalc gives
    // them for that day, so neighbouring days computed on their own agree.
    const DAY_MS = 86400000;
    const sunTimes = (days) => require('suncalc').getTimes(new Date(noonDate.getTime() + days * DAY_MS), latitude, longitude);
    const night = (days) => ({ sunset: sunTimes(days).sunset, sunrise: sunTimes(days + 1).sunrise });
    const elongation = (dt) => {
        const l = computeLongitudes(dt, ayanamsa);
        return (0, constants_1.normalizeAngle)(l.moonLon - l.sunLon);
    };
    // Get sunrise/sunset first
    try {
        const SunCalc = require('suncalc');
        const times = SunCalc.getTimes(noonDate, latitude, longitude);
        sunrise = times.sunrise;
        sunset = times.sunset;
        const moonTimes = SunCalc.getMoonTimes(noonDate, latitude, longitude);
        moonrise = moonTimes.rise ?? null;
        moonset = moonTimes.set ?? null;
    }
    catch {
        // No SunCalc available
    }
    // ── Moonrise / moonset, properly ──────────────────────────────────────────
    // SunCalc's answer above is kept ONLY as a fallback. It is geocentric, and
    // measured against twenty published Karwa Chauth tables it runs a flat 17
    // minutes early — see timings/moonrise.ts for the measurements and the cause.
    // The moon is the one body where parallax near the horizon is worth a degree,
    // so it gets the topocentric treatment.
    //
    // The sweep starts at LOCAL midnight of the requested day, not at the
    // machine's midnight, which is what SunCalc.getMoonTimes silently used — that
    // returns a different day's moon for anyone viewing a place they are not in.
    try {
        const { moonRiseSet } = require('./timings/moonrise');
        // Local midnight = local noon minus twelve hours, in the TARGET zone.
        const localNoonParts = new Intl.DateTimeFormat('en-US', {
            timeZone: timezone, hour: 'numeric', hour12: false,
        }).format(noonDate);
        const offsetHours = 12 - Number(localNoonParts); // machine noon vs local hour
        const localMidnight = new Date(noonDate.getTime() - (12 - offsetHours) * 3600000);
        const ev = moonRiseSet(localMidnight, latitude, longitude, 0);
        // One event found means the sweep ran, so a null beside it is a day with no
        // moonrise (or moonset), not a failure: keeping SunCalc's value there showed
        // the machine's day, e.g. Lucknow's 2 Dec 00:23 rise on 1 Dec on a UTC server.
        // Both null is how moonRiseSet says "no swisseph", so SunCalc stays.
        // ponytail: that SunCalc fallback still sweeps the machine's day; give it the
        // place's midnight if a platform without swisseph topo ever ships.
        if (ev.rise || ev.set) {
            moonrise = ev.rise;
            moonset = ev.set;
        }
    }
    catch {
        // Keep the SunCalc values rather than showing nothing.
    }
    // Compute longitudes at SUNRISE (Drik Panchang convention: prevailing tithi at sunrise)
    const sunriseDate = sunrise ?? noonDate;
    const lons = computeLongitudes(sunriseDate, ayanamsa);
    sunLon = lons.sunLon;
    moonLon = lons.moonLon;
    const tithi = (0, tithi_1.calculateTithi)(sunLon, moonLon);
    const nakshatra = (0, nakshatra_1.calculateNakshatra)(moonLon);
    const yoga = (0, yoga_1.calculateYoga)(sunLon, moonLon);
    const karana = (0, karana_1.calculateKarana)(sunLon, moonLon);
    const moonSign = (0, rashi_1.calculateRashi)(moonLon);
    const sunSign = (0, rashi_1.calculateRashi)(sunLon);
    // ── Transition detection with binary search for exact time ──────────────
    // Check sunrise vs sunset. If tithi/nakshatra/yoga/karana changed,
    // binary-search for the exact transition moment.
    function findTransitionTime(startDate, endDate, getValueFn, startValue, maxIterations = 14) {
        let lo = startDate.getTime();
        let hi = endDate.getTime();
        for (let i = 0; i < maxIterations; i++) {
            const mid = Math.floor((lo + hi) / 2);
            const midDate = new Date(mid);
            const lons = computeLongitudes(midDate, ayanamsa);
            const val = getValueFn(midDate);
            if (val === startValue) {
                lo = mid;
            }
            else {
                hi = mid;
            }
        }
        return new Date(hi);
    }
    function formatTransitionTime(dt, tz) {
        try {
            return dt.toLocaleTimeString('en-IN', {
                timeZone: tz,
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
            });
        }
        catch {
            const h = dt.getUTCHours();
            const m = dt.getUTCMinutes();
            return `${h % 12 || 12}:${m < 10 ? '0' + m : m} ${h < 12 ? 'AM' : 'PM'}`;
        }
    }
    let tithi2 = null;
    let nakshatra2 = null;
    let yoga2 = null;
    let karana2 = null;
    let tithiTransitionTime = '';
    let nakshatraTransitionTime = '';
    let yogaTransitionTime = '';
    let karanaTransitionTime = '';
    if (sunset) {
        try {
            const sunsetLons = computeLongitudes(sunset, ayanamsa);
            const tithiAtSunset = (0, tithi_1.calculateTithi)(sunsetLons.sunLon, sunsetLons.moonLon);
            const nakshatraAtSunset = (0, nakshatra_1.calculateNakshatra)(sunsetLons.moonLon);
            const yogaAtSunset = (0, yoga_1.calculateYoga)(sunsetLons.sunLon, sunsetLons.moonLon);
            const karanaAtSunset = (0, karana_1.calculateKarana)(sunsetLons.sunLon, sunsetLons.moonLon);
            const sunriseDate = sunrise ?? noonDate;
            if (tithiAtSunset.number !== tithi.number) {
                tithi2 = tithiAtSunset;
                const transTime = findTransitionTime(sunriseDate, sunset, (dt) => {
                    const l = computeLongitudes(dt, ayanamsa);
                    return (0, tithi_1.calculateTithi)(l.sunLon, l.moonLon).number;
                }, tithi.number);
                tithiTransitionTime = formatTransitionTime(transTime, timezone);
            }
            if (nakshatraAtSunset.number !== nakshatra.number) {
                nakshatra2 = nakshatraAtSunset;
                const transTime = findTransitionTime(sunriseDate, sunset, (dt) => {
                    const l = computeLongitudes(dt, ayanamsa);
                    return (0, nakshatra_1.calculateNakshatra)(l.moonLon).number;
                }, nakshatra.number);
                nakshatraTransitionTime = formatTransitionTime(transTime, timezone);
            }
            if (yogaAtSunset.number !== yoga.number) {
                yoga2 = yogaAtSunset;
                const transTime = findTransitionTime(sunriseDate, sunset, (dt) => {
                    const l = computeLongitudes(dt, ayanamsa);
                    return (0, yoga_1.calculateYoga)(l.sunLon, l.moonLon).number;
                }, yoga.number);
                yogaTransitionTime = formatTransitionTime(transTime, timezone);
            }
            if (karanaAtSunset.number !== karana.number) {
                karana2 = karanaAtSunset;
                const transTime = findTransitionTime(sunriseDate, sunset, (dt) => {
                    const l = computeLongitudes(dt, ayanamsa);
                    return (0, karana_1.calculateKarana)(l.sunLon, l.moonLon).number;
                }, karana.number);
                karanaTransitionTime = formatTransitionTime(transTime, timezone);
            }
        }
        catch {
            // Transition detection failed, skip
        }
    }
    // Sun Nakshatra
    const sunNak = (0, nakshatra_1.calculateNakshatra)(sunLon);
    // Ayana: Uttarayana from Makara Sankranti (Sun enters Capricorn, ~270°) to Sun at ~90° (end of Gemini)
    // Sidereal: 270°→360°→0°→90° = Uttarayana; 90°→270° = Dakshinayana
    const ayana = (sunLon >= 270 || sunLon < 90) ? 'Uttarayana' : 'Dakshinayana';
    // Ritu (season) based on Sun's sidereal sign
    // Ritu mapping (North Indian): Pisces-Aries=Vasanta, Taurus-Gemini=Grishma, etc.
    // Shift by -1 from sign number: sign 12(Pisces)→0, sign 1(Aries)→0, sign 2→1, etc.
    const rituSignMap = {
        12: 0, 1: 0,
        2: 1, 3: 1,
        4: 2, 5: 2,
        6: 3, 7: 3,
        8: 4, 9: 4,
        10: 5, 11: 5, // Shishira (Capricorn, Aquarius)
    };
    const ritu = RITUS[rituSignMap[sunSign.number] ?? 0];
    // Solar month
    const solarMonth = SOLAR_MONTHS[sunSign.number - 1];
    // ── Vikram Samvat & Saka Samvat ─────────────────────────────────────────────
    //
    // Hindu new year = Chaitra Shukla Pratipada
    // This is the first day of Shukla Paksha when the Sun is in Meena (Pisces).
    //
    // The year changes PRECISELY when:
    //   1. Sun is in Pisces (Meena rashi, sidereal sign 12)
    //   2. Moon transitions from Krishna Amavasya → Shukla Pratipada
    //
    // Timeline across a Gregorian year:
    //   Jan–Feb    → always BEFORE new year
    //   March–April → the new year is the first Shukla Pratipada after the new
    //                moon that falls with the Sun in Meena (it opens Chaitra)
    //   May–Dec    → already past new year
    // 2.3.7 decided March by today's Sun and paksha and called all of April the
    // new year, so Lucknow 2027 read 2084 on 15-22 Mar (Phalguna Shukla, Sun
    // already in Meena), 2083 on 23-31 Mar and 2084 again on 1-6 Apr, before
    // Chaitra Shukla Pratipada on 7 Apr.
    //
    // Offsets: VS = Gregorian + 57 (after new year), +56 (before)
    //          Saka = Gregorian - 78 (after), -79 (before)
    //
    // Verified: 2026-04-06 → VS 2083, Saka 1948 (Chaitra, Shukla Paksha)
    // From the date string, not noonDate.getFullYear()/getMonth(): those read the
    // machine's zone, which is the previous day (or year) west of the place.
    const [gregYear, gregMonthNumber] = varaDateStr.split('-').map(Number);
    const gregMonth = gregMonthNumber - 1; // 0 = Jan
    let chaitraShuklaStarted;
    if (gregMonth <= 1) {
        // January–February: Sun is in Sagittarius/Capricorn/Aquarius.
        // The next Chaitra hasn't come yet → old year.
        chaitraShuklaStarted = false;
    }
    else if (gregMonth >= 4) {
        // May–December: Chaitra Shukla always falls in March/April → new year.
        chaitraShuklaStarted = true;
    }
    else {
        // March–April: the Sun's sign at the new moon that opened this day's month
        // names it: Meena (12) opens Chaitra, Mesha onwards later months (new year);
        // Kumbha (11) or earlier, Phalguna or before (old year).
        // ponytail: an Adhik Chaitra (two new moons in Meena) starts the year at the
        // first; check against Drik when one comes round.
        chaitraShuklaStarted = gregMonth >= 3;
        try {
            if (sunrise) {
                const opener = (0, lunation_1.monthNewMoon)(elongation, sunrise, sunTimes(1).sunrise);
                const openerSign = (0, rashi_1.calculateRashi)(computeLongitudes(opener, ayanamsa).sunLon).number;
                chaitraShuklaStarted = openerSign === 12 || openerSign <= 6;
            }
        }
        catch {
            // Keep the month guess rather than fail the whole panchang.
        }
    }
    const vikramSamvat = chaitraShuklaStarted ? gregYear + 57 : gregYear + 56;
    const shakaSamvat = chaitraShuklaStarted ? gregYear - 78 : gregYear - 79;
    const samvatsarIndex = ((vikramSamvat - 51) % 60 + 60) % 60;
    const samvatsar = SAMVATSARS[samvatsarIndex];
    // ── Hindu Lunar Month (Masa) ──────────────────────────────────────────────
    //
    // The lunar month is named after the solar month in which the preceding
    // Amavasya (new moon) occurred.
    //
    // Two systems:
    //   Amanta  (South India) — month ends at Amavasya
    //   Purnimant (North India) — month ends at Purnima
    //     → Krishna paksha: same month name in both systems
    //     → Shukla paksha: Purnimant is one month ahead of Amanta
    //
    // Sun sign → Amanta month:
    //   Mesha (1) → Vaisakha    Vrishabha (2) → Jyeshtha
    //   Mithuna (3) → Ashadha    Karka (4) → Shravana
    //   Simha (5) → Bhadrapada   Kanya (6) → Ashvina
    //   Tula (7) → Kartika       Vrischika (8) → Margashirsha
    //   Dhanu (9) → Pausha        Makara (10) → Magha
    //   Kumbha (11) → Phalguna    Meena (12) → Chaitra
    const LUNAR_MONTHS = [
        'Vaisakha', 'Jyeshtha', 'Ashadha', 'Shravana',
        'Bhadrapada', 'Ashvina', 'Kartika', 'Margashirsha',
        'Pausha', 'Magha', 'Phalguna', 'Chaitra',
    ];
    const LUNAR_MONTHS_HI = [
        'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण',
        'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष',
        'पौष', 'माघ', 'फाल्गुन', 'चैत्र',
    ];
    const amantaIndex = sunSign.number - 1;
    // Purnimant system (North India):
    //   Month order: Shukla Pratipada → Purnima → Krishna Pratipada → Amavasya
    //   The Krishna half FOLLOWS the Shukla half within the SAME month.
    //
    // Amanta system (South India):
    //   Month order: Krishna Pratipada → Amavasya → Shukla Pratipada → Purnima
    //   The Shukla half FOLLOWS the Krishna half within the SAME month.
    //
    // Relationship: Purnimant month = Amanta month + 1 during Krishna paksha.
    //   During Shukla: both systems agree on the month name.
    //   During Krishna: Amanta calls it month N, Purnimant calls it month N+1.
    //
    // Example April 6, 2026: Sun in Pisces → Amanta = Chaitra.
    //   Krishna Chaturthi → Purnimant = Chaitra (Krishna half of Chaitra).
    //   This is because Chaitra Shukla already passed, now in Chaitra Krishna.
    //
    // So: Purnimant during Shukla = Amanta month name
    //     Purnimant during Krishna = Amanta month + 1 name
    // BUT the convention is: Purnimant Krishna belongs to the month that
    // had the preceding Shukla. Since Amanta's Shukla = same month,
    // Purnimant Krishna = Amanta + 1.
    //
    // Wait — verified against Drik Panchang:
    //   April 6, 2026 = Chaitra Krishna Chaturthi (both systems).
    // This means for this date, Purnimant = Chaitra, Amanta = Chaitra.
    // The +1 rule applies only when AMANTA has moved to next month but
    // PURNIMANT hasn't yet (i.e., between Purnima and Amavasya).
    //
    // Simplification: Since both systems often agree on the name for most
    // of the month, and the Sun-sign based calculation gives Amanta directly,
    // we use Amanta as the primary Hindu month (matches Drik Panchang).
    const L_MONTHS = isNe ? constants_1.LUNAR_MONTHS_NE : LUNAR_MONTHS_HI;
    const hinduMonth = localized ? L_MONTHS[amantaIndex] : LUNAR_MONTHS[amantaIndex];
    const hinduMonthAmanta = hinduMonth;
    const varaDate = new Date(varaDateStr + 'T12:00:00Z'); // Noon UTC — safe for any timezone
    const varaDay = varaDate.getUTCDay();
    const vara = {
        name: localized ? L_VARA[varaDay] : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][varaDay],
        number: varaDay,
    };
    const diff = (0, constants_1.normalizeAngle)(moonLon - sunLon);
    // Use SunCalc for accurate illumination when available
    let moonIllumination = Math.round(((1 - Math.cos(diff * Math.PI / 180)) / 2) * 100);
    try {
        const SunCalc = require('suncalc');
        const illum = SunCalc.getMoonIllumination(noonDate);
        moonIllumination = Math.round(illum.fraction * 100);
    }
    catch { }
    ;
    const sunriseStr = formatTimeHHMM(sunrise, timezone);
    const sunsetStr = formatTimeHHMM(sunset, timezone);
    // The caller's date string as given: noonDate is the machine's noon, which is
    // the day before in UTC on a phone east of UTC+12 (NZ), so the kalams took the
    // previous weekday while the vara said today.
    const dateStr = varaDateStr;
    // Pradosh Vrat: Trayodashi in the evening's Pradosh Kaal (timings/pradosh.ts).
    // Only an evening that starts in Dwadashi, Trayodashi or (after a Trayodashi
    // that touched no Kaal) Chaturdashi can qualify, so the neighbouring evenings
    // are computed on those days alone. `number` is paksha-relative, so both
    // pakshas' Trayodashi count.
    function pradoshToday() {
        if (![12, 13, 14].includes((tithi2 ?? tithi).number))
            return null;
        try {
            const w = (0, pradosh_1.pradoshWindow)(elongation, [night(-1), night(0), night(1)]);
            return w && { start: formatTimeHHMM(w.start, timezone), end: formatTimeHHMM(w.end, timezone) };
        }
        catch {
            return null; // no Pradosh row rather than no muhurats at all
        }
    }
    // Calculate auspicious muhurats and inauspicious kalams
    let auspiciousMuhurats = [];
    let inauspiciousKalams = [];
    if (sunriseStr && sunsetStr) {
        try {
            auspiciousMuhurats = (0, muhurat_1.calculateMuhurats)(sunriseStr, sunsetStr, dateStr, latitude, longitude, timezone, pradoshToday());
        }
        catch {
            // Timing calculation failed; return empty array
        }
        try {
            inauspiciousKalams = (0, kalam_1.calculateKalams)(sunriseStr, sunsetStr, dateStr, latitude, longitude, timezone);
        }
        catch {
            // Timing calculation failed; return empty array
        }
        // Amrit Kalam (auspicious) and Varjyam (inauspicious) from the nakshatra's real span;
        // replaces the blank Varjyam placeholder kalam.ts emits.
        try {
            if (sunrise) {
                const wins = (0, nakshatraKalam_1.nakshatraWindows)((dt) => computeLongitudes(dt, ayanamsa).moonLon, sunrise);
                const row = (w) => ({
                    name: w.name,
                    startTime: formatTimeHHMM(w.start, timezone),
                    endTime: formatTimeHHMM(w.end, timezone),
                    description: w.name === 'Varjyam'
                        ? 'Nakshatra-based inauspicious window; avoid starting new work'
                        : 'Nakshatra-based nectar window; good for auspicious work',
                });
                inauspiciousKalams = inauspiciousKalams.filter((k) => k.name !== 'Varjyam');
                inauspiciousKalams.push(...wins.filter((w) => w.name === 'Varjyam').map(row));
                auspiciousMuhurats.push(...wins.filter((w) => w.name === 'Amrit Kalam').map(row));
            }
        }
        catch {
            // Keep the rest of the timings if the nakshatra search fails.
        }
    }
    // Dinamana / Ratrimana / Madhyahna
    const durations = (sunriseStr && sunsetStr) ? calculateDurations(sunriseStr, sunsetStr) : { dinamana: '', ratrimana: '', madhyahna: '' };
    // ── Localization helpers ──────────────────────────────────────────────────
    function locTithiName(name, idx) {
        if (!localized)
            return name;
        return L_TITHI[idx] ?? name;
    }
    function locNakName(n) {
        if (!localized)
            return n;
        const t = L_NAK[n.number - 1];
        return t ? { name: t.name, lord: t.lord, deity: t.deity } : n;
    }
    function locYogaName(name, idx) {
        if (!localized)
            return name;
        return L_YOGA[idx - 1] ?? name;
    }
    function locKaranaName(name) {
        if (!localized)
            return name;
        // Check repeating karanas
        const repIdx = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garija', 'Vanija', 'Vishti'].indexOf(name);
        if (repIdx >= 0)
            return L_KAR_REP[repIdx];
        // Check fixed karanas
        const fixIdx = ['Shakuni', 'Chatushpad', 'Naga', 'Kimstughna'].indexOf(name);
        if (fixIdx >= 0)
            return L_KAR_FIX[fixIdx];
        return name;
    }
    function locRashi(r) {
        if (!localized)
            return r;
        const t = L_RASHI[r.number - 1];
        return t ? { ...r, name: t.name, lord: t.lord } : r;
    }
    function locMoonPhase(name) {
        if (!localized)
            return name;
        return L_MOONPH[name] ?? name;
    }
    return {
        date: dateStr,
        location: { lat: latitude, lon: longitude, timezone },
        sunrise: sunriseStr,
        sunset: sunsetStr,
        moonrise: formatTimeHHMM(moonrise, timezone),
        moonset: formatTimeHHMM(moonset, timezone),
        tithi: [
            { name: locTithiName(tithi.name, tithi.tithiIndex - 1), number: tithi.number, startTime: formatTransitionTime(sunrise ?? noonDate, timezone), endTime: tithiTransitionTime || formatTransitionTime(sunset ?? noonDate, timezone), progress: tithi.progress },
            ...(tithi2 ? [{ name: locTithiName(tithi2.name, tithi2.tithiIndex - 1), number: tithi2.number, startTime: tithiTransitionTime, endTime: formatTransitionTime(sunset ?? noonDate, timezone), progress: tithi2.progress }] : []),
        ],
        nakshatra: [
            { ...locNakName(nakshatra), number: nakshatra.number, pada: nakshatra.pada, startTime: formatTransitionTime(sunrise ?? noonDate, timezone), endTime: nakshatraTransitionTime || formatTransitionTime(sunset ?? noonDate, timezone), progress: nakshatra.progress },
            ...(nakshatra2 ? [{ ...locNakName(nakshatra2), number: nakshatra2.number, pada: nakshatra2.pada, startTime: nakshatraTransitionTime, endTime: formatTransitionTime(sunset ?? noonDate, timezone), progress: nakshatra2.progress }] : []),
        ],
        yoga: [
            { name: locYogaName(yoga.name, yoga.number), number: yoga.number, startTime: formatTransitionTime(sunrise ?? noonDate, timezone), endTime: yogaTransitionTime || formatTransitionTime(sunset ?? noonDate, timezone), progress: yoga.progress },
            ...(yoga2 ? [{ name: locYogaName(yoga2.name, yoga2.number), number: yoga2.number, startTime: yogaTransitionTime, endTime: formatTransitionTime(sunset ?? noonDate, timezone), progress: yoga2.progress }] : []),
        ],
        karana: [
            { name: locKaranaName(karana.name), number: karana.number, startTime: formatTransitionTime(sunrise ?? noonDate, timezone), endTime: karanaTransitionTime || formatTransitionTime(sunset ?? noonDate, timezone), progress: karana.progress },
            ...(karana2 ? [{ name: locKaranaName(karana2.name), number: karana2.number, startTime: karanaTransitionTime, endTime: formatTransitionTime(sunset ?? noonDate, timezone), progress: karana2.progress }] : []),
        ],
        vara,
        moonSign: locRashi(moonSign),
        sunSign: locRashi(sunSign),
        moonPhase: { name: locMoonPhase(getMoonPhaseName(tithi.tithiIndex - 1)), illumination: moonIllumination },
        paksha: localized ? (L_PAKSHA[tithi.paksha] ?? tithi.paksha) : tithi.paksha,
        auspiciousMuhurats,
        inauspiciousKalams,
        sunNakshatra: { ...locNakName(sunNak), number: sunNak.number, pada: sunNak.pada, startTime: '', endTime: '', progress: sunNak.progress },
        ayana: localized ? (L_AYANA[ayana] ?? ayana) : ayana,
        ritu: localized && L_RITU[ritu.vedic] ? L_RITU[ritu.vedic] : ritu,
        solarMonth,
        dinamana: durations.dinamana,
        ratrimana: durations.ratrimana,
        madhyahna: durations.madhyahna,
        samvatsar,
        vikramSamvat: vikramSamvat,
        shakaSamvat: shakaSamvat,
        hinduMonth,
        hinduMonthAmanta,
    };
}
exports.calculateFullPanchang = calculateFullPanchang;
/**
 * The next Pradosh Vrat on or after `from`, or null if none inside `maxDays`.
 *
 * ⚠ IT READS THE WINDOW BACK OUT OF calculateFullPanchang RATHER THAN
 * RECOMPUTING IT. There is exactly one definition of the window — the push
 * site in timings/muhurat.ts — so the "next Pradosh" line on the home screen
 * can never disagree with the row that appears on the day itself. Recomputing
 * sunset + 48 here would be the second definition, and this repo already has a
 * live example of that going wrong (sayahnaSandhya is sunset+72min in
 * timings/muhurat.ts and sunset±12min in panchang/index.ts).
 *
 * COST, MEASURED NOT GUESSED: calculateFullPanchang is ~23ms on a laptop, so a
 * blind day-by-day scan averages ~7 calls and worst-cases at 15. On a budget
 * Android that is seconds of blocked JS. So the tithi number gives a first
 * guess — tithis advance about one a day — and only a small window around it is
 * actually computed. The linear sweep stays as a fallback because tithi length
 * runs 19–26h and the guess can legitimately be a day or two out.
 */
function findNextPradosh(from, latitude, longitude, timezone, maxDays = 32) {
    const dayMs = 86400000;
    const noon = (d) => {
        const n = new Date(d);
        n.setHours(12, 0, 0, 0);
        return n;
    };
    const start = noon(from);
    // `from` and the returned `date` are the caller's local noon (mobile reads the
    // result with getDate()), so the day asked of the panchang is that LOCAL
    // calendar day, passed as a string. Passing the Date read it as an instant,
    // which in Los Angeles is already tomorrow in Lucknow.
    const day = (d) => luxon_1.DateTime.fromJSDate(d).toISODate();
    const pradoshOn = (offset) => {
        if (offset < 0 || offset > maxDays)
            return null;
        const d = new Date(start.getTime() + offset * dayMs);
        const p = calculateFullPanchang(day(d), latitude, longitude, timezone);
        const m = (p.auspiciousMuhurats || []).find((x) => x.name === 'Pradosh Vrat');
        return m ? { date: d, startTime: m.startTime, endTime: m.endTime, daysAhead: offset } : null;
    };
    // Guess from today's tithi at sunset. `number` is paksha-relative (1–15), so
    // Trayodashi is 13 in BOTH halves of the month — Pradosh comes round twice.
    let guess = 1;
    try {
        const today = calculateFullPanchang(day(start), latitude, longitude, timezone);
        const list = Array.isArray(today.tithi) ? today.tithi : [today.tithi];
        const n = list[list.length - 1]?.number;
        if (typeof n === 'number' && n >= 1 && n <= 15)
            guess = n <= 13 ? 13 - n : 15 - n + 13;
    }
    catch {
        // No guess available — the sweep below still finds it.
    }
    // Nearest-first around the guess, so the common case is one or two calls.
    const tried = new Set();
    for (const offset of [guess, guess - 1, guess + 1, guess - 2, guess + 2, guess + 3]) {
        if (offset < 0 || tried.has(offset))
            continue;
        tried.add(offset);
        const hit = pradoshOn(offset);
        if (hit)
            return hit;
    }
    // Fallback: the guess was wrong by more than two days. Rare, but a missing
    // date on screen is worse than a slow one.
    for (let i = 0; i <= maxDays; i++) {
        if (tried.has(i))
            continue;
        const hit = pradoshOn(i);
        if (hit)
            return hit;
    }
    return null;
}
exports.findNextPradosh = findNextPradosh;
