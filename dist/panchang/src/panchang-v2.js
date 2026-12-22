"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findNextPradosh = exports.calculateFullPanchang = void 0;
const tithi_1 = require("./core/tithi");
const nakshatra_1 = require("./core/nakshatra");
const yoga_1 = require("./core/yoga");
const karana_1 = require("./core/karana");
const rashi_1 = require("./core/rashi");
const longitudes_1 = require("./calculations/longitudes");
const moonrise_1 = require("./timings/moonrise");
const sunrise_1 = require("./timings/sunrise");
const clock_1 = require("./timings/clock");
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
// A day (sunrise to sunset, ≤ ~20 h away from the poles) holds at most three karanas.
const MAX_KARANAS_PER_DAY = 4;
const MONTHS_PER_YEAR = 12;
const MONTHS_PER_RITU = 2;
/** Halvings of a sunrise-to-sunset span: 12 h / 2^20 is 0.04 s, so Drik's
 *  minute rule (clock.ts), which cuts at whole minutes, never sees our error. */
const TRANSITION_HALVINGS = 20;
const MINUTE_MS = 60000;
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
/**
 * Day and night lengths and midday, from the exact sunrise, sunset and next
 * sunrise, as Drik gives them: lengths to the whole minute below, Madhyahna at
 * the nearest minute. (From the printed minutes they came out a minute off.)
 */
function calculateDurations({ sunrise, sunset, nextSunrise }, timezone) {
    const fmtDuration = (ms) => {
        const mins = Math.floor(ms / MINUTE_MS);
        return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
    };
    const night = nextSunrise && !Number.isNaN(nextSunrise.getTime()) ? fmtDuration(nextSunrise.getTime() - sunset.getTime()) : '';
    return {
        dinamana: fmtDuration(sunset.getTime() - sunrise.getTime()),
        ratrimana: night,
        madhyahna: formatTimeHHMM((0, clock_1.nearestMinute)(new Date((sunrise.getTime() + sunset.getTime()) / 2)), timezone),
    };
}
/** "HH:MM:SS" in the zone, for the kalam and muhurat arithmetic. */
function formatTimeHHMMSS(date, timezone) {
    return date ? luxon_1.DateTime.fromJSDate(date, { zone: timezone }).toFormat('HH:mm:ss') : '';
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
    // Sun, Moon and their rise and set from calculations/astro.ts; Drik's Lahiri
    // for the daily panchang (see panchangAyanamsa).
    let sunLon = 0, moonLon = 0;
    let sunrise = null, sunset = null;
    let moonrise = null, moonset = null;
    const ayanamsa = (0, longitudes_1.panchangAyanamsa)(noonDate);
    // Sunrise/sunset `days` after (or before) the requested one, computed for that
    // day's noon so neighbouring days computed on their own agree. Polar day or
    // night has none: an Invalid Date, as callers below test for.
    const DAY_MS = 86400000;
    const site = { lat: latitude, lon: longitude, altitudeM: 0 };
    const sunTimes = (days) => {
        const s = (0, sunrise_1.sunRiseSet)(new Date(noonDate.getTime() + days * DAY_MS), site);
        return { sunrise: s.sunrise ?? new Date(NaN), sunset: s.sunset ?? new Date(NaN) };
    };
    const night = (days) => ({ sunset: sunTimes(days).sunset, sunrise: sunTimes(days + 1).sunrise });
    const elongation = (dt) => {
        const l = (0, longitudes_1.computeLongitudes)(dt, ayanamsa);
        return (0, constants_1.normalizeAngle)(l.moonLon - l.sunLon);
    };
    // Polar day or night: an Invalid Date, which must read as "none".
    const times = sunTimes(0);
    sunrise = Number.isNaN(times.sunrise.getTime()) ? null : times.sunrise;
    sunset = Number.isNaN(times.sunset.getTime()) ? null : times.sunset;
    // ── Moonrise / moonset, topocentric ───────────────────────────────────────
    // Not SunCalc: it is geocentric, and against twenty published Karwa Chauth
    // tables it ran a flat 17 minutes early — see timings/moonrise.ts.
    //
    // The sweep starts at LOCAL midnight of the requested day, not at the
    // machine's midnight, which is what SunCalc.getMoonTimes silently used — that
    // returns a different day's moon for anyone viewing a place they are not in.
    // A null is a day with no moonrise (or moonset), which happens once or twice
    // a lunar month.
    // The place's own midnight to midnight: "noon minus the hour" kept the
    // minutes of a solar-noon Date (a day starting 00:21) and was an hour off on
    // DST days, which then run 23 or 25 hours.
    const localDay = luxon_1.DateTime.fromJSDate(noonDate, { zone: timezone }).startOf('day');
    const localMidnight = localDay.toJSDate();
    const dayHours = localDay.plus({ days: 1 }).diff(localDay, 'hours').hours;
    const moonEvents = (0, moonrise_1.moonRiseSet)(localMidnight, { lat: latitude, lon: longitude, altitudeM: 0 }, dayHours);
    moonrise = moonEvents.rise;
    moonset = moonEvents.set;
    // Compute longitudes at SUNRISE (Drik Panchang convention: prevailing tithi at sunrise)
    const sunriseDate = sunrise ?? noonDate;
    const lons = (0, longitudes_1.computeLongitudes)(sunriseDate, ayanamsa);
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
    function findTransitionTime(startDate, endDate, getValueFn, startValue, maxIterations = TRANSITION_HALVINGS) {
        let lo = startDate.getTime();
        let hi = endDate.getTime();
        for (let i = 0; i < maxIterations; i++) {
            const mid = Math.floor((lo + hi) / 2);
            const midDate = new Date(mid);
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
    let tithiTransitionTime = '';
    let nakshatraTransitionTime = '';
    let yogaTransitionTime = '';
    // Every karana change from sunrise to sunset, in order.
    const karanaChanges = [];
    if (sunset) {
        {
            const sunsetLons = (0, longitudes_1.computeLongitudes)(sunset, ayanamsa);
            const tithiAtSunset = (0, tithi_1.calculateTithi)(sunsetLons.sunLon, sunsetLons.moonLon);
            const nakshatraAtSunset = (0, nakshatra_1.calculateNakshatra)(sunsetLons.moonLon);
            const yogaAtSunset = (0, yoga_1.calculateYoga)(sunsetLons.sunLon, sunsetLons.moonLon);
            const karanaAtSunset = (0, karana_1.calculateKarana)(sunsetLons.sunLon, sunsetLons.moonLon);
            const sunriseDate = sunrise ?? noonDate;
            if (tithiAtSunset.number !== tithi.number) {
                tithi2 = tithiAtSunset;
                const transTime = findTransitionTime(sunriseDate, sunset, (dt) => {
                    const l = (0, longitudes_1.computeLongitudes)(dt, ayanamsa);
                    return (0, tithi_1.calculateTithi)(l.sunLon, l.moonLon).number;
                }, tithi.number);
                tithiTransitionTime = formatTransitionTime((0, clock_1.uptoMinute)(transTime), timezone);
            }
            if (nakshatraAtSunset.number !== nakshatra.number) {
                nakshatra2 = nakshatraAtSunset;
                const transTime = findTransitionTime(sunriseDate, sunset, (dt) => {
                    const l = (0, longitudes_1.computeLongitudes)(dt, ayanamsa);
                    return (0, nakshatra_1.calculateNakshatra)(l.moonLon).number;
                }, nakshatra.number);
                nakshatraTransitionTime = formatTransitionTime((0, clock_1.uptoMinute)(transTime), timezone);
            }
            if (yogaAtSunset.number !== yoga.number) {
                yoga2 = yogaAtSunset;
                const transTime = findTransitionTime(sunriseDate, sunset, (dt) => {
                    const l = (0, longitudes_1.computeLongitudes)(dt, ayanamsa);
                    return (0, yoga_1.calculateYoga)(l.sunLon, l.moonLon).number;
                }, yoga.number);
                yogaTransitionTime = formatTransitionTime((0, clock_1.uptoMinute)(transTime), timezone);
            }
            // A karana (10-13 h) can be shorter than the day, so walk change to
            // change: listing only sunrise's and sunset's dropped the middle one,
            // often Vishti (Delhi: 55 days in 730).
            const karanaAt = (dt) => { const l = (0, longitudes_1.computeLongitudes)(dt, ayanamsa); return (0, karana_1.calculateKarana)(l.sunLon, l.moonLon); };
            let current = karana;
            let cursor = sunriseDate;
            for (let i = 0; current.number !== karanaAtSunset.number && i < MAX_KARANAS_PER_DAY; i++) {
                const at = findTransitionTime(cursor, sunset, (dt) => karanaAt(dt).number, current.number);
                current = karanaAt(at);
                karanaChanges.push({ karana: current.number === karanaAtSunset.number ? karanaAtSunset : current, at });
                cursor = at;
            }
        }
    }
    // Sun Nakshatra
    const sunNak = (0, nakshatra_1.calculateNakshatra)(sunLon);
    // Ayana: Uttarayana from Makara Sankranti (Sun enters Capricorn, ~270°) to Sun at ~90° (end of Gemini)
    // Sidereal: 270°→360°→0°→90° = Uttarayana; 90°→270° = Dakshinayana
    const ayana = (sunLon >= 270 || sunLon < 90) ? 'Uttarayana' : 'Dakshinayana';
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
    // The lunar month this day belongs to (core/lunation.ts), for the month names
    // below. Null only without sunrise or ephemeris.
    const sunSignAt = (dt) => (0, rashi_1.calculateRashi)((0, longitudes_1.computeLongitudes)(dt, ayanamsa).sunLon).number;
    let month = null;
    try {
        if (sunrise)
            month = (0, lunation_1.lunarMonth)(elongation, sunSignAt, sunrise);
    }
    catch {
        // Fall back to the Sun-sign month below rather than fail the panchang.
    }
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
                const openerSign = sunSignAt((0, lunation_1.monthNewMoon)(elongation, sunrise, sunTimes(1).sunrise));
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
    // Amanta (month ends at Amavasya) is named by the Sun's sign at the new moon
    // that opens it: Meena → Chaitra, Mesha → Vaisakha, ... Kumbha → Phalguna.
    // Purnimanta (ends at Purnima; Drik's default for North India, and
    // `hinduMonth`) is the same in Shukla paksha and the next name in Krishna,
    // except in an Adhik month, which both systems bound by Amavasya. Drik prints
    // an Adhik month as "Jyeshtha (Adhik)" (Lucknow, 1 Jun 2026).
    // 2.3.8 and earlier named both by TODAY's Sun sign, a fortnight early after
    // every sankranti (Lucknow 21 Dec 2026 read Pausha; Drik: Margashirsha).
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
    const L_MONTHS = localized ? (isNe ? constants_1.LUNAR_MONTHS_NE : LUNAR_MONTHS_HI) : LUNAR_MONTHS;
    const ADHIK = localized ? (name) => `अधिक ${name}` : (name) => `${name} (Adhik)`;
    const amantaIndex = (month ? month.sign : sunSign.number) - 1;
    const amantaName = L_MONTHS[amantaIndex];
    const hinduMonthAmanta = month?.adhik ? ADHIK(amantaName) : amantaName;
    // Vedic Ritu by the Amanta month, two each from Chaitra (Vasanta), as Drik's
    // "Vedic Ritu" (Ashadha, 30 Jul 2026: Grishma, with the Sun already in Karka);
    // south of the equator Drik turns it half a year (Sydney in January: Grishma),
    // Drik's convention rather than a classical rule.
    // Pairing Sun signs instead matched Drik on 82 of 120 days.
    const rituOfMonth = Math.floor(((amantaIndex + 1) % MONTHS_PER_YEAR) / MONTHS_PER_RITU);
    const ritu = RITUS[(rituOfMonth + (latitude < 0 ? RITUS.length / 2 : 0)) % RITUS.length];
    const hinduMonth = month?.krishna && !month.adhik ? L_MONTHS[(amantaIndex + 1) % 12] : hinduMonthAmanta;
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
    // Shown to the nearest minute, as Drik and the almanacs print it; the kalams
    // and muhurats divide the exact day, to the second.
    const sunriseStr = formatTimeHHMM((0, clock_1.nearestMinute)(sunrise), timezone);
    const sunsetStr = formatTimeHHMM((0, clock_1.nearestMinute)(sunset), timezone);
    const sunriseExact = formatTimeHHMMSS(sunrise, timezone);
    const sunsetExact = formatTimeHHMMSS(sunset, timezone);
    // The caller's date string as given: noonDate is the machine's noon, which is
    // the day before in UTC on a phone east of UTC+12 (NZ), so the kalams took the
    // previous weekday while the vara said today.
    const dateStr = varaDateStr;
    // The nights either side, for the night muhurtas; unknown (polar) is left to
    // the tables' 24 h-minus-the-day.
    const minutesBetween = (from, to) => {
        const m = from && to ? (to.getTime() - from.getTime()) / MINUTE_MS : NaN;
        return Number.isFinite(m) ? m : undefined;
    };
    const sunDay = {
        sunrise: sunriseExact, sunset: sunsetExact, date: dateStr, lat: latitude, lon: longitude, tz: timezone,
        nightBefore: minutesBetween(sunTimes(-1).sunset, sunrise),
        nightAfter: minutesBetween(sunset, sunTimes(1).sunrise),
    };
    // Pradosh Vrat: Trayodashi in the evening's Pradosh Kaal (timings/pradosh.ts).
    // Only an evening that starts in Dwadashi, Trayodashi or (after a Trayodashi
    // that touched no Kaal) Chaturdashi can qualify, so the neighbouring evenings
    // are computed on those days alone. `number` is paksha-relative, so both
    // pakshas' Trayodashi count.
    function pradoshToday() {
        if (![12, 13, 14].includes((tithi2 ?? tithi).number))
            return null;
        try {
            // Drik's Trayodashi starts and ends DRIK_UPTO_LEAD_MS early, and Pradosh
            // can turn on seconds: Lucknow 9 Feb 2025 out-overlaps the 10th by 7 s
            // on true instants, Drik keeps the 9th, and does with the lead.
            const drikElongation = (dt) => elongation(new Date(dt.getTime() + clock_1.DRIK_UPTO_LEAD_MS));
            const w = (0, pradosh_1.pradoshWindow)(drikElongation, [night(-1), night(0), night(1)]);
            return w && { start: formatTimeHHMM((0, clock_1.nearestMinute)(w.start), timezone), end: formatTimeHHMM((0, clock_1.nearestMinute)(w.end), timezone) };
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
            auspiciousMuhurats = (0, muhurat_1.calculateMuhurats)(sunDay, pradoshToday());
        }
        catch {
            // Timing calculation failed; return empty array
        }
        try {
            inauspiciousKalams = (0, kalam_1.calculateKalams)(sunDay);
        }
        catch {
            // Timing calculation failed; return empty array
        }
        // Amrit Kalam (auspicious) and Varjyam (inauspicious) from the nakshatra's real span;
        // replaces the blank Varjyam placeholder kalam.ts emits.
        try {
            if (sunrise) {
                const wins = (0, nakshatraKalam_1.nakshatraWindows)((dt) => (0, longitudes_1.computeLongitudes)(dt, ayanamsa).moonLon, sunrise);
                const row = (w) => ({
                    name: w.name,
                    startTime: formatTimeHHMM((0, clock_1.uptoMinute)(w.start), timezone),
                    endTime: formatTimeHHMM((0, clock_1.uptoMinute)(w.end), timezone),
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
    const durations = sunrise && sunset
        ? calculateDurations({ sunrise, sunset, nextSunrise: sunTimes(1).sunrise }, timezone)
        : { dinamana: '', ratrimana: '', madhyahna: '' };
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
    // A limb's first start and last end are the day's own edges: the same minute
    // the sunrise and sunset rows print (noon where the Sun neither rises nor sets).
    const dayStartShown = formatTransitionTime((0, clock_1.nearestMinute)(sunrise) ?? noonDate, timezone);
    const dayEndShown = formatTransitionTime((0, clock_1.nearestMinute)(sunset) ?? noonDate, timezone);
    return {
        date: dateStr,
        location: { lat: latitude, lon: longitude, timezone },
        sunrise: sunriseStr,
        sunset: sunsetStr,
        // Nearest minute, as Drik prints them; moonriseAt keeps the instant.
        moonrise: formatTimeHHMM((0, clock_1.nearestMinute)(moonrise), timezone),
        moonset: formatTimeHHMM((0, clock_1.nearestMinute)(moonset), timezone),
        moonriseAt: moonrise ? moonrise.toISOString() : '',
        tithi: [
            { name: locTithiName(tithi.name, tithi.tithiIndex - 1), number: tithi.number, startTime: dayStartShown, endTime: tithiTransitionTime || dayEndShown, progress: tithi.progress },
            ...(tithi2 ? [{ name: locTithiName(tithi2.name, tithi2.tithiIndex - 1), number: tithi2.number, startTime: tithiTransitionTime, endTime: dayEndShown, progress: tithi2.progress }] : []),
        ],
        nakshatra: [
            { ...locNakName(nakshatra), number: nakshatra.number, pada: nakshatra.pada, startTime: dayStartShown, endTime: nakshatraTransitionTime || dayEndShown, progress: nakshatra.progress },
            ...(nakshatra2 ? [{ ...locNakName(nakshatra2), number: nakshatra2.number, pada: nakshatra2.pada, startTime: nakshatraTransitionTime, endTime: dayEndShown, progress: nakshatra2.progress }] : []),
        ],
        yoga: [
            { name: locYogaName(yoga.name, yoga.number), number: yoga.number, startTime: dayStartShown, endTime: yogaTransitionTime || dayEndShown, progress: yoga.progress },
            ...(yoga2 ? [{ name: locYogaName(yoga2.name, yoga2.number), number: yoga2.number, startTime: yogaTransitionTime, endTime: dayEndShown, progress: yoga2.progress }] : []),
        ],
        karana: [
            ...[{ karana, at: sunrise ?? noonDate }, ...karanaChanges].map((row, i, rows) => ({
                name: locKaranaName(row.karana.name), number: row.karana.number,
                startTime: i === 0 ? dayStartShown : formatTransitionTime((0, clock_1.uptoMinute)(row.at), timezone),
                endTime: rows[i + 1] ? formatTransitionTime((0, clock_1.uptoMinute)(rows[i + 1].at), timezone) : dayEndShown,
                progress: row.karana.progress,
            })),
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
