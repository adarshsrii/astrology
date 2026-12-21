"use strict";
/**
 * Vimshottari Dasha Calculator
 * Computes the 120-year planetary period system based on Moon's nakshatra at birth.
 * Supports up to 5 levels: Maha, Antar, Pratyantar, Sookshma, Prana.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateVimshottariDasha = void 0;
const constants_1 = require("./constants");
// ── Constants ───────────────────────────────────────────────────────────────────
const NAKSHATRA_SPAN = 13 + 1 / 3; // 13°20' = 13.333...°
const TOTAL_DASHA_YEARS = 120;
const DAYS_PER_YEAR = 365.25;
const LEVEL_NAMES = {
    1: 'Maha Dasha',
    2: 'Antar Dasha',
    3: 'Pratyantar Dasha',
    4: 'Sookshma Dasha',
    5: 'Prana Dasha',
};
// ── Helpers ─────────────────────────────────────────────────────────────────────
/** Add fractional days to a Date, return a new Date. */
function addDays(date, days) {
    const ms = date.getTime() + days * 86400000;
    return new Date(ms);
}
/** Format Date as YYYY-MM-DD. */
function toISODate(date) {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}
/** Get the dasha sequence starting from a given lord. */
function getSequenceFrom(startLord) {
    const idx = constants_1.DASHA_SEQUENCE.indexOf(startLord);
    if (idx === -1) {
        throw new Error(`Unknown dasha lord: ${startLord}`);
    }
    const seq = [];
    for (let i = 0; i < 9; i++) {
        seq.push(constants_1.DASHA_SEQUENCE[(idx + i) % 9]);
    }
    return seq;
}
/** Check if a date (ms) falls within [start, end). */
function isDateInRange(nowMs, startMs, endMs) {
    return nowMs >= startMs && nowMs < endMs;
}
/** Convert fractional years to { years, months, days }. */
function yearsToComponents(totalYears) {
    const years = Math.floor(totalYears);
    const remainingMonths = (totalYears - years) * 12;
    const months = Math.floor(remainingMonths);
    const days = Math.round((remainingMonths - months) * 30.4375);
    return { years, months, days };
}
/**
 * Recursively generate dasha sub-periods.
 * @param startLord - The lord of the parent period (sub-sequence starts here)
 * @param parentDurationDays - Duration of the parent period in days
 * @param parentStartDate - Start date of the parent period
 * @param level - Current depth level (2=Antar, 3=Pratyantar, etc.)
 * @param maxDepth - Maximum depth to generate
 * @param clock - now and birth, for isActive and for dropping elapsed periods
 */
function generateSubPeriods(startLord, parentDurationDays, parentStartDate, level, maxDepth, clock) {
    if (level > maxDepth)
        return [];
    const sequence = getSequenceFrom(startLord);
    const periods = [];
    let cursor = new Date(parentStartDate.getTime());
    for (const planet of sequence) {
        const durationDays = (parentDurationDays * constants_1.DASHA_YEARS[planet]) / TOTAL_DASHA_YEARS;
        const endDate = addDays(cursor, durationDays);
        if (endDate.getTime() > clock.birthMs) {
            periods.push(subPeriod({ planet, level, maxDepth, durationDays, start: cursor, end: endDate, clock }));
        }
        cursor = endDate;
    }
    return periods;
}
/** One period; deeper levels only on the active branch, for performance. */
function subPeriod(s) {
    const runsFrom = Math.max(s.start.getTime(), s.clock.birthMs);
    const active = isDateInRange(s.clock.nowMs, runsFrom, s.end.getTime());
    const period = {
        planet: s.planet,
        level: s.level,
        levelName: LEVEL_NAMES[s.level],
        startDate: toISODate(s.start),
        endDate: toISODate(s.end),
        durationDays: Math.round(s.durationDays * 100) / 100,
        isActive: active,
    };
    if (s.level < s.maxDepth && active) {
        period.subPeriods = generateSubPeriods(s.planet, s.durationDays, s.start, s.level + 1, s.maxDepth, s.clock);
    }
    return period;
}
/**
 * The first maha dasha began `elapsedDays` before birth (the share of the
 * nakshatra the Moon had already crossed). Per BPHS its sub-periods divide the
 * FULL maha dasha from that start, not the balance from birth; the ones that
 * ended before birth had elapsed, and generateSubPeriods leaves them out.
 */
function firstMahaSubPeriods(f) {
    const fullDays = constants_1.DASHA_YEARS[f.planet] * DAYS_PER_YEAR;
    const virtualStart = addDays(new Date(f.clock.birthMs), -f.elapsedDays);
    return generateSubPeriods(f.planet, fullDays, virtualStart, 2, f.depth, f.clock);
}
// ── Main Calculator ─────────────────────────────────────────────────────────────
/**
 * Calculate Vimshottari Dasha for a birth chart.
 * @param birthDate - Date object of birth
 * @param moonNakshatra - Name of Moon's nakshatra
 * @param moonNakshatraDegree - Moon's degree within the nakshatra (0-13.333)
 * @param depth - How many levels to calculate (1-5, default 5)
 */
function calculateVimshottariDasha(birthDate, moonNakshatra, moonNakshatraDegree, depth = 5) {
    // Validate inputs
    const startLord = constants_1.NAKSHATRA_LORDS[moonNakshatra];
    if (!startLord) {
        throw new Error(`Unknown nakshatra: ${moonNakshatra}`);
    }
    if (moonNakshatraDegree < 0 || moonNakshatraDegree > NAKSHATRA_SPAN) {
        throw new Error(`moonNakshatraDegree must be between 0 and ${NAKSHATRA_SPAN}, got ${moonNakshatraDegree}`);
    }
    const maxDepth = Math.max(1, Math.min(5, depth));
    // ── Step 1: Balance of first dasha at birth ─────────────────────────────────
    const proportionElapsed = moonNakshatraDegree / NAKSHATRA_SPAN;
    const proportionRemaining = 1 - proportionElapsed;
    const balanceYears = constants_1.DASHA_YEARS[startLord] * proportionRemaining;
    const balanceDays = balanceYears * DAYS_PER_YEAR;
    const balanceElapsedDays = constants_1.DASHA_YEARS[startLord] * proportionElapsed * DAYS_PER_YEAR;
    // ── Step 2: Generate Maha Dasha sequence ────────────────────────────────────
    const sequence = getSequenceFrom(startLord);
    const now = new Date();
    const nowMs = now.getTime();
    const clock = { nowMs, birthMs: birthDate.getTime() };
    const mahaDashas = [];
    let cursor = new Date(birthDate.getTime());
    for (let i = 0; i < sequence.length; i++) {
        const planet = sequence[i];
        // First dasha uses balance, rest use full duration
        const durationDays = i === 0
            ? balanceDays
            : constants_1.DASHA_YEARS[planet] * DAYS_PER_YEAR;
        const endDate = addDays(cursor, durationDays);
        const startMs = cursor.getTime();
        const endMs = endDate.getTime();
        const active = isDateInRange(nowMs, startMs, endMs);
        const maha = {
            planet,
            level: 1,
            levelName: LEVEL_NAMES[1],
            startDate: toISODate(cursor),
            endDate: toISODate(endDate),
            durationDays: Math.round(durationDays * 100) / 100,
            isActive: active,
        };
        // Generate sub-periods (Antar and deeper)
        if (maxDepth >= 2) {
            // Full tree for the active maha dasha, only the Antar level for the rest
            const subDepth = active ? maxDepth : 2;
            maha.subPeriods = i === 0
                ? firstMahaSubPeriods({ planet, elapsedDays: balanceElapsedDays, depth: subDepth, clock })
                : generateSubPeriods(planet, durationDays, cursor, 2, subDepth, clock);
        }
        mahaDashas.push(maha);
        cursor = endDate;
    }
    // ── Step 3: Determine current dasha at each level ───────────────────────────
    const currentDasha = {
        maha: '',
        antar: '',
        pratyantar: '',
        sookshma: '',
        prana: '',
    };
    const levelKeys = [
        'maha', 'antar', 'pratyantar', 'sookshma', 'prana',
    ];
    // Walk down the active branch
    let activePeriods = mahaDashas;
    for (let lvl = 0; lvl < maxDepth && activePeriods; lvl++) {
        const activePeriod = activePeriods.find(p => p.isActive);
        if (activePeriod) {
            currentDasha[levelKeys[lvl]] = activePeriod.planet;
            activePeriods = activePeriod.subPeriods;
        }
        else {
            break;
        }
    }
    return {
        birthNakshatra: moonNakshatra,
        birthNakshatraLord: startLord,
        balanceAtBirth: {
            planet: startLord,
            ...yearsToComponents(balanceYears),
        },
        mahaDashas,
        currentDasha,
    };
}
exports.calculateVimshottariDasha = calculateVimshottariDasha;
