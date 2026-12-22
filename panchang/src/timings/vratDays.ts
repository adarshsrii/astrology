import { DateTime } from 'luxon';
import { DEGREES_PER_TITHI, Elongation, elongationTime } from '../core/lunation';
import { computeLongitudes, lahiriAyanamsa } from '../calculations/longitudes';
import { normalizeAngle } from '../utils/index';
import { PanchangResult } from '../types';
import { Span } from './pradosh';

// Tithi index across the lunar month, 0-based: Math.floor(elongation / 12°).
export const TITHI_INDEX = { SHUKLA_CHATURTHI: 3, PURNIMA: 14, KRISHNA_CHATURTHI: 18, KRISHNA_CHATURDASHI: 28, AMAVASYA: 29 };
const TITHIS = 30;
const DEGREES_PER_SIGN = 30;
// Sign indexes from Mesha = 0.
const KARKA = 3;
const MAKARA = 9;
// The day in five parts: Madhyahna is the third, Aparahna the fourth. Nishita
// is the eighth of the night's fifteen muhurtas (Drik: two ghatis round
// midnight, 12:04-12:58 AM for New Delhi's Masik Shivaratri on 16 Jan 2026).
const DAY_PARTS = 5;
const MADHYAHNA_PART = 3;
const APARAHNA_PART = 4;
const NIGHT_MUHURTAS = 15;
const NISHITA_MUHURTA = 8;

/** A day's local midnight (its start), sunrise, sunset and moonrise; null where it has none. */
export interface Sky { midnight: Date; sunrise: Date | null; sunset: Date | null; moonrise: Date | null }

/** Moon minus Sun in degrees; the ayanamsa cancels. */
export const elongationAt: Elongation = (dt) => {
  const l = computeLongitudes(dt, 0);
  return normalizeAngle(l.moonLon - l.sunLon);
};

/** The panchang's own sunrise and sunset as shown, and its exact moonrise, as instants for the vrat days. */
export function skyOf(p: PanchangResult, timezone: string): Sky {
  const midnight = DateTime.fromISO(p.date, { zone: timezone });
  if (!midnight.isValid) throw new RangeError(`vrat days: no local midnight for ${p.date} in ${timezone}`);
  // Some ICU builds write the hour after midnight as 24.
  const at = (hhmm: string) => (hhmm ? DateTime.fromISO(`${p.date}T${hhmm.replace(/^24/, '00')}`, { zone: timezone }).toJSDate() : null);
  // The exact moonrise, not the displayed minute: Sankashti turns on seconds.
  // A day made before 3.0.0 (an app cache) has only the minute; use that, as 2.3.13 did.
  const moonrise = p.moonriseAt ? new Date(p.moonriseAt) : at(p.moonrise);
  return { midnight: midnight.toJSDate(), sunrise: at(p.sunrise), sunset: at(p.sunset), moonrise };
}

/** Part `n` (1-based) of `parts` equal parts from `from` to `to`. */
function part(from: Date | null, to: Date | null, parts: number, n: number): Span | null {
  if (!from || !to) return null;
  const step = (to.getTime() - from.getTime()) / parts;
  return { start: new Date(from.getTime() + (n - 1) * step), end: new Date(from.getTime() + n * step) };
}

export const madhyahna = (day: Sky) => part(day.sunrise, day.sunset, DAY_PARTS, MADHYAHNA_PART);
export const aparahna = (day: Sky) => part(day.sunrise, day.sunset, DAY_PARTS, APARAHNA_PART);
export const nishita = (day: Sky, next: Sky) => part(day.sunset, next.sunrise, NIGHT_MUHURTAS, NISHITA_MUHURTA);

/**
 * The moonrise of the Hindu day, sunrise to sunrise, so one after midnight is
 * the day before's: London's at 12:15 AM on 6 Apr 2026 is Drik's Sankashti of
 * 5 Apr. The civil day's own where the Sun does not rise.
 */
export function moonrise(day: Sky, next: Sky): Span | null {
  const { sunrise } = day;
  const nextSunrise = next.sunrise;
  const rise = sunrise && nextSunrise
    ? [day.moonrise, next.moonrise].find((m) => m && m >= sunrise && m < nextSunrise)
    : day.moonrise;
  return rise ? { start: rise, end: rise } : null;
}

/** A tithi kept in a window; `earlier`: one wholly between two windows goes to the day before it, else the day after. */
export interface KeptTithi { index: number; earlier: boolean }

/**
 * Is today the vrat day of tithi `index`, kept in the window (Madhyahna,
 * moonrise, Aparahna, Nishita) it prevails in? Drik: Vinayaka Chaturthi at
 * Madhyahna, Sankashti Chaturthi at moonrise, Darsha Amavasya at Aparahna,
 * Masik Shivaratri at Nishita. In two windows the larger share of the window
 * wins and the first on a tie, as for Pradosh: Vinayaka on New Delhi 2 Dec 2027
 * (2h05 of Madhyahna, not 1 Dec's 1h31), Sankashti on 3 Jun 2026 (moonrise
 * both days), Darsha Amavasya on New York 6 Jan 2027 (all of both Aparahnas).
 * A tithi between two windows: Madhyahna and Aparahna take the day before (New
 * York Vinayaka 21 Mar 2026, Darsha Amavasya 30 Aug 2027), moonrise the day
 * after (Kathmandu Sankashti 27 Dec 2026). ponytail: Nishita takes the day
 * after; no Drik list checked so far has that case. A day with no moonrise has
 * no Sankashti.
 */
export function keptInWindow(elong: Elongation, { index, earlier }: KeptTithi, [yesterday, today, tomorrow]: (Span | null)[]): boolean {
  if (!today) return false;
  const tithiAt = (t: Date) => Math.floor(elong(t) / DEGREES_PER_TITHI);
  const touches = (w: Span | null): w is Span => !!w && (tithiAt(w.start) === index || tithiAt(w.end) === index);
  if (!touches(today)) return skipped(tithiAt, index, earlier ? [today, tomorrow] : [yesterday, today]);
  const start = elongationTime(elong, index * DEGREES_PER_TITHI, today.start).getTime();
  const end = elongationTime(elong, (index + 1) * DEGREES_PER_TITHI, today.end).getTime();
  const share = (w: Span | null) => {
    if (!touches(w)) return -1;
    const length = w.end.getTime() - w.start.getTime();
    const overlap = Math.max(0, Math.min(w.end.getTime(), end) - Math.max(w.start.getTime(), start));
    return length ? overlap / length : 1;
  };
  const mine = share(today);
  return share(yesterday) < mine && share(tomorrow) <= mine;
}

/** Did tithi `index` fall wholly between window `before` and window `after`? */
function skipped(tithiAt: (t: Date) => number, index: number, [before, after]: (Span | null)[]): boolean {
  if (!before || !after) return false;
  return tithiAt(before.end) === (index + TITHIS - 1) % TITHIS && tithiAt(after.start) === (index + 1) % TITHIS;
}

/**
 * Is today the first day whose window ends after tithi `index` begins? Drik
 * (drikpanchang.com/vrats/purnimasidates.html): the Purnima fast moves to the
 * Chaturdashi day only when Purnima begins by that day's Madhyahna (New Delhi
 * 23 Dec 2026, not 24 Dec).
 */
export function beginsBy(elong: Elongation, index: number, [yesterday, today]: (Span | null)[]): boolean {
  if (!yesterday || !today) return false;
  const start = index * DEGREES_PER_TITHI;
  return normalizeAngle(elong(today.end) - start) < normalizeAngle(elong(today.end) - elong(yesterday.end));
}

// Drik's Sun enters each sign 21" of arc (8-9.5 min) after our
// Lahiri: fitted to Drik's 12 Kathmandu 2026 Sankranti moments (Dhanu 10:44 AM
// on 16 Dec, not 10:36), and checked by the astrology review against Drik's
// Kathmandu moments of 2022, 2026, 2027 and 2031: mean 20.8-21.1", error at
// most 0.8 min. Drik's own pages put its ayanamsa 24.2" above our Lahiri, less
// about a minute its 2026 positions run ahead. ponytail: Sankranti only; the panchang's sunSign and the lunar
// month's sign still use plain Lahiri, so they can differ within ~9 min of
// an ingress. Move it into lahiriAyanamsa once the Moon side is understood.
const ARCSEC_PER_DEGREE = 3600;
const DRIK_SUN_LAG_DEGREES = 21 / ARCSEC_PER_DEGREE;

/** Sidereal sign of the Sun at `dt` as Drik places it, 0 = Mesha. */
const sunSignAt = (dt: Date) =>
  Math.floor(computeLongitudes(dt, lahiriAyanamsa(dt) + DRIK_SUN_LAG_DEGREES).sunLon / DEGREES_PER_SIGN);

/**
 * When the night after `day` hands over to `next`: the midpoint of sunset and
 * sunrise, but sunset itself on the night the Sun enters Makara and the next
 * sunrise on the night it enters Karka. Civil midnight where the day has no
 * sunset or the next no sunrise.
 */
function nightCutOff({ sunset }: Sky, { sunrise, midnight }: Sky): Date {
  if (!sunset || !sunrise) return midnight;
  const [before, after] = [sunset, sunrise].map(sunSignAt);
  if (before !== after && after === MAKARA) return sunset;
  if (before !== after && after === KARKA) return sunrise;
  return new Date((sunset.getTime() + sunrise.getTime()) / 2);
}

/**
 * Is today Sankranti: does the Sun enter a sign between last night's cut-off
 * and tonight's? Drik keeps a night ingress before the night's midpoint on the
 * day before, after it on the next day: New York 2026 Mesha at 12:09 AM on
 * 14 Apr is 13 Apr, Dhanu at 11:59 PM on 15 Dec is 16 Dec. Makara after sunset
 * is always the next day (New Delhi 15 Jan 2027, entry 9:14 PM on the 14th),
 * Karka before sunrise always the day before (Sydney 16 Jul 2026, entry 4:15 AM
 * on the 17th; London 16 Jul 2027, entry 1:22 AM on the 17th).
 */
export function isSankranti([yesterday, today, tomorrow]: Sky[]): boolean {
  return sunSignAt(nightCutOff(yesterday, today)) !== sunSignAt(nightCutOff(today, tomorrow));
}
