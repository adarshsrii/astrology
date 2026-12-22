/**
 * Muhurat (auspicious timing) calculations for Panchang v2.
 */
import { formatClock, parseClock } from './clock';

export interface MuhuratEntry {
  name: string;
  startTime: string; // HH:mm
  endTime: string;
  description: string;
}

/** A day at a place, as the muhurta and kalam tables need it. */
export interface SunDay {
  /** Exact "HH:mm:ss" (or "HH:mm") at the place. */
  sunrise: string;
  sunset: string;
  /** "yyyy-MM-dd". */
  date: string;
  lat: number;
  lon: number;
  tz: string;
  /** Minutes from the previous sunset to this sunrise; 24 h minus the day if unknown. */
  nightBefore?: number;
  /** Minutes from this sunset to the next sunrise; 24 h minus the day if unknown. */
  nightAfter?: number;
}

const MINUTES_PER_DAY = 1440;
const MUHURTAS_PER_HALF = 15;
const WEDNESDAY = 3;

/** A row whose bounds are minutes from the day's midnight, printed at the nearest minute. */
const row = (name: string, start: number, end: number, description: string): MuhuratEntry =>
  ({ name, startTime: formatClock(start), endTime: formatClock(end), description });

/** Muhurta n (1-15) of a half-day that starts at `from` with muhurtas `length` long. */
const nthMuhurta = (from: number, n: number, length: number): [number, number] =>
  [from + (n - 1) * length, from + n * length];

/**
 * The day's auspicious muhurtas. Each is a fifteenth of the day or the night
 * (48 min only on a 12-hour day), as Drik Panchang times them (owner, 2026-12-22).
 *
 * @param pradosh - the Pradosh Vrat window ("HH:mm") when this is the Pradosh
 *   day (see timings/pradosh.ts). Optional, so a caller without one gets no row.
 */
export function calculateMuhurats(
  day: SunDay,
  pradosh: { start: string; end: string } | null = null,
): MuhuratEntry[] {
  const rise = parseClock(day.sunrise);
  const setSameDay = parseClock(day.sunset);
  const set = setSameDay > rise ? setSameDay : setSameDay + MINUTES_PER_DAY; // past midnight (Reykjavik, June)
  const dayMuhurta = (set - rise) / MUHURTAS_PER_HALF;
  const nightBefore = (day.nightBefore ?? MINUTES_PER_DAY - (set - rise)) / MUHURTAS_PER_HALF;
  const nightAfter = (day.nightAfter ?? MINUTES_PER_DAY - (set - rise)) / MUHURTAS_PER_HALF;
  const muhurats: MuhuratEntry[] = [];

  // The 14th muhurta of the night that ends at sunrise.
  muhurats.push(row('Brahma Muhurta', rise - 2 * nightBefore, rise - nightBefore,
    'Most auspicious time for meditation & spiritual practice, the 14th muhurta of the night'));

  // From 1.5 night muhurtas before sunrise to sunrise.
  muhurats.push(row('Pratah Sandhya', rise - 1.5 * nightBefore, rise,
    'Morning twilight period, ideal for Sandhyavandanam'));

  // The 8th muhurta of the day; not on Wednesdays (classical rule; Drik shows none).
  if (new Date(`${day.date}T12:00:00Z`).getUTCDay() !== WEDNESDAY) {
    muhurats.push(row('Abhijit Muhurat', ...nthMuhurta(rise, 8, dayMuhurta),
      'Midday auspicious period ruled by Lord Vishnu, ideal for important tasks'));
  }

  // The 11th muhurta of the day.
  muhurats.push(row('Vijaya Muhurat', ...nthMuhurta(rise, 11, dayMuhurta),
    'Afternoon auspicious period for victory & success in endeavors'));

  // Half a night muhurta from sunset. Drik's length is exactly this; its start
  // wanders 0-4 min before sunset by a rule not yet identified (sunset itself
  // matches Drik's start minute on 46 of 120 days; any fixed lead does worse).
  muhurats.push(row('Godhuli Muhurat', set, set + nightAfter / 2,
    'Cow-dust time around sunset, auspicious for marriages & ceremonies'));

  // Pradosh Vrat — the Trayodashi twilight, twice a lunar month.
  //
  // ⚠ IT IS CALLED "PRADOSH VRAT", NOT "PRADOSH KAAL", AND THAT IS DELIBERATE.
  // Checked on the web 2026-09-20 because Saurabh asked whether Pradosh is not
  // a daily thing — and he was right to ask. The popular sources contradict
  // each other: some define Pradosh KAAL as the twilight around sunset that
  // occurs EVERY day (Drik's own wording, "Trayodashi Tithi falls during
  // Pradosh Kaal", only makes sense if the Kaal also exists on other days),
  // while others say it happens only twice a month. The Sanskrit pradoṣa just
  // means dusk, so the daily reading has the better of it.
  // Labelling a Trayodashi-only row "Pradosh Kaal" would have the app assert
  // that the window does not exist on the other thirteen days, which is a side
  // this app has no business taking. "Pradosh Vrat" is the observance, it is
  // unambiguously Trayodashi-only, and it is what people actually look up.
  //
  // ⚠ NOT A CLASSICAL MUHURTA. I checked the ten extracted texts before adding
  // it: "pradosh" appears TWICE in the whole corpus, both in Prasna Marga
  // ("XVI. Pradosha: At dusk, i.e., just before and immediately after sunset"
  // and a glossary line "Pradosha ... Twilight"), and ZERO times in muhurta.txt,
  // the dedicated muhurta text. It is a Shaivite VRATA convention, not Vedic
  // muhurta — so it is offered on the day it is observed, and not presented as
  // something the shastras time to the minute.
  //
  // THE WINDOW IS DRIK'S. Drik states no duration in words ("Pradosh Kaal
  // which starts after Sunset"), and other sources disagree (anytimeastro 1.5 h
  // before sunset to 1 h after; others 45 min either side). But the window Drik
  // PRINTS for every Pradosh is Trayodashi's overlap with the first fifth of the
  // night, which 2.3.7 and earlier cut to 48 min from sunset. That also chose
  // the wrong day: Lucknow 21 Dec 2026, Trayodashi from 17:36 after a 17:18
  // sunset, was dropped for 5 Jan 2027. Rule, day choice and the Drik
  // comparison: timings/pradosh.ts.
  if (pradosh) {
    muhurats.push({
      name: 'Pradosh Vrat',
      startTime: pradosh.start,
      endTime: pradosh.end,
      description: 'Trayodashi twilight — the window for Pradosh Vrat worship of Shiva',
    });
  }

  // From sunset to 1.5 night muhurtas after it.
  muhurats.push(row('Sayahna Sandhya', set, set + 1.5 * nightAfter,
    'Evening twilight period, ideal for evening prayers & Sandhyavandanam'));

  // The 8th muhurta of the night: centred on the night's midpoint.
  muhurats.push(row('Nishita Muhurat', ...nthMuhurta(set, 8, nightAfter),
    'Midnight auspicious period, sacred for worship of Lord Shiva'));

  return muhurats;
}
