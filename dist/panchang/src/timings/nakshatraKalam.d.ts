/**
 * Amrit Kalam and Varjyam: nakshatra-based windows.
 *
 * Each nakshatra holds one Varjyam (tyajya) and one Amrit window of 4 ghatis,
 * starting a fixed number of ghatis into the nakshatra. The ghatis assume a
 * 60-ghati nakshatra, so both scale to the nakshatra's real length:
 *   start = nakStart + (G / 60) * nakLength,  length = (4 / 60) * nakLength.
 * Tables as used by Drik Panchang (Muhurta Chintamani tradition), index 0 = Ashwini.
 */
export interface NakWindow {
    name: 'Amrit Kalam' | 'Varjyam';
    start: Date;
    end: Date;
    nakshatra: number;
}
/**
 * Amrit Kalam and Varjyam windows that start between `sunrise` and the next
 * sunrise (taken as sunrise + 24h), the way Drik lists them per day.
 * ponytail: next sunrise approximated as +24h (true value drifts ~1–2 min a day).
 */
export declare function nakshatraWindows(moonLon: (t: Date) => number, sunrise: Date): NakWindow[];
