export interface MuhuratEntry {
    name: string;
    startTime: string;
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
/**
 * The day's auspicious muhurtas. Each is a fifteenth of the day or the night
 * (48 min only on a 12-hour day), as Drik Panchang times them (owner, 2026-12-22).
 *
 * @param pradosh - the Pradosh Vrat window ("HH:mm") when this is the Pradosh
 *   day (see timings/pradosh.ts). Optional, so a caller without one gets no row.
 */
export declare function calculateMuhurats(day: SunDay, pradosh?: {
    start: string;
    end: string;
} | null): MuhuratEntry[];
