import { Location, MonthlyPanchangResult, DailySummary } from './types';
/**
 * Calculate Panchang for every day of a given month.
 *
 * @param year   Gregorian year  (e.g. 2026)
 * @param month  Gregorian month (1-12)
 * @param latitude   Location latitude in degrees
 * @param longitude  Location longitude in degrees
 * @param timezone   IANA timezone string (e.g. "Asia/Kolkata")
 * @returns MonthlyPanchangResult with a DailySummary for each day
 */
export declare function calculateMonthlyPanchang(year: number, month: number, latitude: number, longitude: number, timezone: string): MonthlyPanchangResult;
/**
 * The days of calculateMonthlyPanchang one at a time, so a caller can give the
 * UI a turn between steps. Each step computes one new day's panchang; the first
 * steps only read the neighbours day 1's rules need, and yield null.
 */
export declare function monthlyPanchangDays(year: number, month: number, place: Location): Generator<DailySummary | null, void, undefined>;
/**
 * `specialDays` of one date (yyyy-MM-dd), as calculateMonthlyPanchang gives
 * them, from that day's panchang and the three neighbours its rules read.
 */
export declare function specialDaysOn(date: string, place: Location): string[];
