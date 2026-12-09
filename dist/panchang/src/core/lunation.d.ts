/** Elongation in degrees at an instant. */
export type Elongation = (dt: Date) => number;
export declare const DEGREES_PER_TITHI = 12;
/** When the elongation reaches `target` degrees, starting from a guess `near` (within about a day). */
export declare function elongationTime(elong: Elongation, target: number, near: Date): Date;
