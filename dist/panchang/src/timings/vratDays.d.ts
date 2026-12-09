import { Elongation } from '../core/lunation';
import { PanchangResult } from '../types';
import { Span } from './pradosh';
export declare const TITHI_INDEX: {
    SHUKLA_CHATURTHI: number;
    PURNIMA: number;
    KRISHNA_CHATURTHI: number;
    KRISHNA_CHATURDASHI: number;
    AMAVASYA: number;
};
/** A day's local midnight (its start), sunrise, sunset and moonrise; null where it has none. */
export interface Sky {
    midnight: Date;
    sunrise: Date | null;
    sunset: Date | null;
    moonrise: Date | null;
}
/** Moon minus Sun in degrees; the ayanamsa cancels. */
export declare const elongationAt: Elongation;
/** The panchang's own sunrise, sunset and moonrise as instants, so the vrat days use the times the day shows. */
export declare function skyOf(p: PanchangResult, timezone: string): Sky;
export declare const madhyahna: (day: Sky) => Span;
export declare const aparahna: (day: Sky) => Span;
export declare const nishita: (day: Sky, next: Sky) => Span;
/**
 * The moonrise of the Hindu day, sunrise to sunrise, so one after midnight is
 * the day before's: London's at 12:15 AM on 6 Apr 2026 is Drik's Sankashti of
 * 5 Apr. The civil day's own where the Sun does not rise.
 */
export declare function moonrise(day: Sky, next: Sky): Span | null;
/** A tithi kept in a window; `earlier`: one wholly between two windows goes to the day before it, else the day after. */
export interface KeptTithi {
    index: number;
    earlier: boolean;
}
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
export declare function keptInWindow(elong: Elongation, { index, earlier }: KeptTithi, [yesterday, today, tomorrow]: (Span | null)[]): boolean;
/**
 * Is today the first day whose window ends after tithi `index` begins? Drik
 * (drikpanchang.com/vrats/purnimasidates.html): the Purnima fast moves to the
 * Chaturdashi day only when Purnima begins by that day's Madhyahna (New Delhi
 * 23 Dec 2026, not 24 Dec).
 */
export declare function beginsBy(elong: Elongation, index: number, [yesterday, today]: (Span | null)[]): boolean;
/**
 * Is today Sankranti: does the Sun enter a sign between last night's cut-off
 * and tonight's? Drik keeps a night ingress before the night's midpoint on the
 * day before, after it on the next day: New York 2026 Mesha at 12:09 AM on
 * 14 Apr is 13 Apr, Dhanu at 11:59 PM on 15 Dec is 16 Dec. Makara after sunset
 * is always the next day (New Delhi 15 Jan 2027, entry 9:14 PM on the 14th),
 * Karka before sunrise always the day before (Sydney 16 Jul 2026, entry 4:15 AM
 * on the 17th; London 16 Jul 2027, entry 1:22 AM on the 17th).
 */
export declare function isSankranti([yesterday, today, tomorrow]: Sky[]): boolean;
