/**
 * Kalam (inauspicious timing) calculations for Panchang v2.
 * Wraps existing lib/ functions with typed interfaces.
 */
export interface KalamEntry {
    name: string;
    startTime: string;
    endTime: string;
    description: string;
}
import type { SunDay } from './muhurat';
/**
 * The inauspicious kalams of a day, from its exact sunrise and sunset (with
 * seconds), each printed at the nearest minute as Drik prints them.
 */
export declare function calculateKalams(day: SunDay): KalamEntry[];
