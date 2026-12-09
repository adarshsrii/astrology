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
export declare const moonrise: (day: Sky) => Span | null;
/**
 * Is today the vrat day of tithi `index`, kept in the window (Madhyahna,
 * moonrise, Nishita) it prevails in? Drik: Vinayaka Chaturthi at Madhyahna,
 * Sankashti Chaturthi at moonrise, Masik Shivaratri at Nishita. In two windows
 * the longer overlap wins and the first on a tie, as for Pradosh: Vinayaka on
 * New Delhi 2 Dec 2027 (2h05 of Madhyahna, not 1 Dec's 1h31), Sankashti on
 * 3 Jun 2026 (moonrise both days). ponytail: a tithi between two windows takes
 * the one after it, as Pradosh does; Drik's New Delhi 2025-2028 lists have no
 * such case, so that branch is unverified. A day with no moonrise has no Sankashti.
 */
export declare function keptInWindow(elong: Elongation, index: number, [yesterday, today, tomorrow]: (Span | null)[]): boolean;
/**
 * Is today the first day whose window ends after tithi `index` begins? Drik
 * (drikpanchang.com/vrats/purnimasidates.html): the Purnima fast moves to the
 * Chaturdashi day only when Purnima begins by that day's Madhyahna (New Delhi
 * 23 Dec 2026, not 24 Dec). Darsha Amavasya, the Amavasya fast, is the same
 * with Aparahna: New Delhi 7 Mar 2027, Amavasya from 1:46 PM, and 17 Feb 2026,
 * from 5:34 PM the day before.
 */
export declare function beginsBy(elong: Elongation, index: number, [yesterday, today]: (Span | null)[]): boolean;
/**
 * Is today Sankranti: the Sun enters a sign between today's local midnight and
 * tomorrow's? Except Makara after sunset, kept the next day as Drik does
 * (Makara Sankranti 15 Jan 2027, entry 9:14 PM on the 14th). ponytail: the
 * other night rules (Karka after midnight kept the day before) are not
 * modelled; Drik's New Delhi 2025-2028 lists need none.
 */
export declare function isSankranti([yesterday, today, tomorrow]: Sky[]): boolean;
