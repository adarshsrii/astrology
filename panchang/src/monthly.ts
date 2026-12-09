import { calculateFullPanchang } from './panchang-v2';
import { MonthlyPanchangResult, DailySummary, PanchangResult } from './types';
import { Span } from './timings/pradosh';
import {
  Sky, TITHI_INDEX, elongationAt, skyOf, madhyahna, aparahna, nishita, moonrise, keptInWindow, beginsBy, isSankranti,
} from './timings/vratDays';

const EKADASHI = 11;
const DWADASHI = 12;

/** The vrat days other than Ekadashi and Pradosh, each on Drik Panchang's day. */
type Vrats = { purnima: boolean; amavasya: boolean; chaturthi: boolean; shivaratri: boolean; sankranti: boolean };
type DayInput = { date: string; panchang: PanchangResult; isEkadashi: boolean; vrats: Vrats };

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
export function calculateMonthlyPanchang(
  year: number,
  month: number,
  latitude: number,
  longitude: number,
  timezone: string,
): MonthlyPanchangResult {
  // Number of days in this month (day 0 of next month = last day of this month)
  const daysInMonth = new Date(year, month, 0).getDate();
  // Memoised and lazy: the vrat rules may read the day before day 1 or two past the last.
  const cache = new Map<number, PanchangResult>();
  const at = (day: number): PanchangResult => {
    if (!cache.has(day)) cache.set(day, calculateFullPanchang(isoDate(year, month, day), latitude, longitude, timezone));
    return cache.get(day) as PanchangResult;
  };
  const sky = (day: number) => skyOf(at(day), timezone);
  const vratsOn = (day: number) => vratsOf([-1, 0, 1, 2].map((offset) => sky(day + offset)));

  const days: DailySummary[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const isEkadashi = isEkadashiVrat((offset) => at(day + offset));
    days.push(toDailySummary({ date: isoDate(year, month, day), panchang: at(day), isEkadashi, vrats: vratsOn(day) }));
  }
  return { year, month, location: { lat: latitude, lon: longitude, timezone }, days };
}

/** yyyy-MM-dd of `day` in the month; 0 and daysInMonth+1 roll into the neighbours. */
function isoDate(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

const sunriseTithi = (p: PanchangResult) => p.tithi[0]?.number;

/**
 * Is day 0 the Ekadashi vrat day (Smarta, Drik Panchang's primary date)? Same rule
 * as Pocket Pandit's mobile/services/vrat.core.ts, tithi numbers paksha-relative:
 * - Ekadashi at one sunrise: that day.
 * - At two sunrises: the second if Dwadashi holds the third sunrise (Ekadashi and
 *   Dwadashi both increase, so parana still falls in Dwadashi; Drik: Unmilini
 *   Mahadwadashi, Delhi 27 May 2026), else the first (Smarta "with family").
 * - At no sunrise (kshaya): the day it starts on.
 * - At one sunrise only, having begun the day before, with no Dwadashi at the
 *   sunrise after (Dwadashi kshaya): the day it begins, Drik's Smarta day; the
 *   sunrise day is Drik's Gauna (Kathmandu 10 Jul 2026, New York 6 Sep 2026).
 * ponytail: Smarta/Vaishnava splits and Dashami-vedha before arunodaya are not
 * modelled; an Ekadashi that starts after sunset and ends before the next sunrise
 * is invisible (the engine lists tithis only up to sunset).
 */
function isEkadashiVrat(at: (offset: number) => PanchangResult): boolean {
  const today = at(0);
  if (sunriseTithi(today) !== EKADASHI) {
    // Begins today: kshaya, or at tomorrow's sunrise only with Dwadashi kshaya.
    if (today.tithi[1]?.number !== EKADASHI) return false;
    return sunriseTithi(at(1)) !== EKADASHI || sunriseTithi(at(2)) !== DWADASHI;
  }
  if (sunriseTithi(at(-1)) === EKADASHI) return sunriseTithi(at(1)) === DWADASHI;
  if (sunriseTithi(at(1)) === EKADASHI) return sunriseTithi(at(2)) !== DWADASHI;
  // One sunrise: given to yesterday if it began then and Dwadashi is kshaya.
  return at(-1).tithi[1]?.number !== EKADASHI || sunriseTithi(at(1)) === DWADASHI;
}

/**
 * Today's vrats from the sky of yesterday, today and the next two days. Up to 2.3.10 each was the tithi at sunrise, so a Chaturthi
 * at two sunrises gave two days (New Delhi 5 and 6 May 2026), one at none gave
 * none (Drik's 3 Jun, 3 Jul, 31 Aug), Shivaratri skipped May, Purnima skipped
 * December, and Sankranti was a day late and never on the 1st.
 */
function vratsOf(skies: Sky[]): Vrats {
  const [yesterday, today, tomorrow, after] = skies;
  const madh = [yesterday, today, tomorrow].map(madhyahna);
  const kept = (index: number, windows: (Span | null)[], earlier = false) => keptInWindow(elongationAt, { index, earlier }, windows);
  return {
    purnima: beginsBy(elongationAt, TITHI_INDEX.PURNIMA, madh),
    amavasya: kept(TITHI_INDEX.AMAVASYA, [yesterday, today, tomorrow].map(aparahna), true),
    chaturthi: kept(TITHI_INDEX.SHUKLA_CHATURTHI, madh, true)
      || kept(TITHI_INDEX.KRISHNA_CHATURTHI, [moonrise(yesterday, today), moonrise(today, tomorrow), moonrise(tomorrow, after)]),
    shivaratri: kept(TITHI_INDEX.KRISHNA_CHATURDASHI, [nishita(yesterday, today), nishita(today, tomorrow), nishita(tomorrow, after)]),
    sankranti: isSankranti(skies),
  };
}

function specialDaysOf({ panchang, isEkadashi, vrats }: DayInput): string[] {
  const tags: [boolean, string][] = [
    [vrats.purnima, 'Purnima'],
    // Drik's Darsha Amavasya, the fast; the tithi's own day can be the next.
    [vrats.amavasya, 'Amavasya'],
    [isEkadashi, 'Ekadashi'],
    // The day's own Pradosh Vrat row (timings/pradosh.ts), not Trayodashi at
    // sunrise: Lucknow's Pradosh on 21 Dec 2026 is a Dwadashi morning.
    [(panchang.auspiciousMuhurats || []).some((m) => m.name === 'Pradosh Vrat'), 'Pradosh'],
    // Vinayaka (Shukla) and Sankashti (Krishna) alike, as the web labels it.
    [vrats.chaturthi, 'Chaturthi'],
    [vrats.shivaratri, 'Shivaratri'],
    [vrats.sankranti, 'Sankranti'],
  ];
  return tags.filter(([on]) => on).map(([, name]) => name);
}

function toDailySummary(input: DayInput): DailySummary {
  const { date, panchang, isEkadashi } = input;
  const [tithi, nakshatra] = [panchang.tithi[0], panchang.nakshatra[0]];
  const specialDays = specialDaysOf(input);
  return {
    date,
    weekday: new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' }),
    // Format sunrise/sunset to 12-hour AM/PM style
    sunrise: convertTo12Hour(panchang.sunrise),
    sunset: convertTo12Hour(panchang.sunset),
    tithi: { name: tithi.name, paksha: panchang.paksha, progress: tithi.progress },
    nakshatra: { name: nakshatra.name, pada: nakshatra.pada, lord: nakshatra.lord },
    yoga: { name: panchang.yoga[0].name },
    karana: { name: panchang.karana[0].name },
    moonSign: panchang.moonSign.name,
    sunSign: panchang.sunSign.name,
    moonPhase: panchang.moonPhase.name,
    moonIllumination: panchang.moonPhase.illumination,
    specialDays,
    isPurnima: specialDays.includes('Purnima'),
    isAmavasya: specialDays.includes('Amavasya'),
    isEkadashi,
  };
}

/**
 * Convert 24-hour "HH:MM" string to "H:MM AM/PM" format.
 * Returns the original string if it doesn't match expected format.
 */
function convertTo12Hour(time: string): string {
  if (!time) return time;
  const match = time.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return time;
  let hour = parseInt(match[1], 10);
  const minute = match[2];
  const ampm = hour >= 12 ? 'PM' : 'AM';
  if (hour === 0) hour = 12;
  else if (hour > 12) hour -= 12;
  return `${hour}:${minute} ${ampm}`;
}
