require('ts-node').register({ transpileOnly: true });

// Core Panchang engine (TypeScript entry)
const { getPanchang } = require('./panchang/src/index.ts');
const { calculateFullPanchang } = require('./panchang/src/panchang-v2');
const { calculateMonthlyPanchang, monthlyPanchangDays, specialDaysOn } = require('./panchang/src/monthly');

// v2 Core calculation modules (pure functions)
const { calculateTithi } = require('./panchang/src/core/tithi');
const { calculateNakshatra: calculateNakshatraV2 } = require('./panchang/src/core/nakshatra');
const { calculateYoga } = require('./panchang/src/core/yoga');
const { calculateKarana } = require('./panchang/src/core/karana');
const { calculateRashi } = require('./panchang/src/core/rashi');

// Legacy utility modules
const calculateSunriseSunset = require('./lib/sunriseSunset');
const calculateMoonriseMoonset = require('./lib/moonriseMoonset');
const calculateAbhijeetMuhurt = require('./lib/abhijeetMuhurt');
const calculateChoghadiya = require('./lib/chaughadiya');
const calculateRahuKalam = require('./lib/rahuKalam');
const calculateDurMuhurtam = require('./lib/durMuhurtam');
const calculateYamghantKalam = require('./lib/yamghantKalam');
const calculateBioRhythms = require('./lib/bioRhythms');
const calculateMoonPosition = require('./lib/moonPosition');
const calculateNakshatras = require('./lib/nakshatra');

/**
 * calculatePanchang - Returns comprehensive Panchang panchang for the given instant & location
 * @param {Date|string} date Exact date/time for calculation
 * @param {number} latitude Latitude in degrees
 * @param {number} longitude Longitude in degrees
 * @param {string} timezone IANA timezone identifier
 * @param {string} [locationName] Optional human-readable place name
 * @returns {object} PanchangOutput (see panchang/src/index.ts)
 */
/**
 * calculatePanchang - Returns comprehensive Panchang for the given instant & location
 * @param {Date|string} date Exact date/time for calculation
 * @param {number} latitude Latitude in degrees
 * @param {number} longitude Longitude in degrees
 * @param {string} timezone IANA timezone identifier
 * @param {string} [locationName] Optional human-readable place name
 * @param {'en'|'hi'} [lang='en'] Language code ('en' or 'hi')
 * @returns {object} PanchangOutput (see panchang/src/index.ts)
 */
function calculatePanchang(date, latitude, longitude, timezone, locationName, lang = 'en') {
  return getPanchang(
    date instanceof Date ? date : new Date(date),
    latitude,
    longitude,
    timezone,
    lang
  );
}

// Birth Chart module
const birthchart = require('./panchang/src/birthchart/index');

// Transit (Gochar) — Daily Horoscope module
const { calculateDailyHoroscope, getDailyHoroscope, calculateSadeSatiPeriod } = require('./panchang/src/transit/index');

// Wrap calculateFullPanchang to accept lang parameter
function calculateFullPanchangWithLang(date, latitude, longitude, timezone, lang = 'en') {
  return calculateFullPanchang(date, latitude, longitude, timezone, lang);
}

module.exports = {
  // Re-export all birthchart functions (analysis, dasha, divisional, etc.)
  ...birthchart,
  calculateSunriseSunset,
  calculateMoonriseMoonset,
  calculateAbhijeetMuhurt,
  calculateChoghadiya,
  calculateRahuKalam,
  calculateDurMuhurtam,
  calculateYamghantKalam,
  calculateBioRhythms,
  calculateMoonPosition,
  calculateNakshatras,
  calculatePanchang,
  calculateFullPanchang: calculateFullPanchangWithLang,
  calculateMonthlyPanchang,
  monthlyPanchangDays,
  specialDaysOn,
  calculateTithi,
  calculateNakshatraV2,
  calculateYoga,
  calculateKarana,
  calculateRashi,
  calculateDailyHoroscope,
  getDailyHoroscope,
  calculateSadeSatiPeriod,
};
