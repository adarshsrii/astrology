export interface GeoPoint {
    lat: number;
    lon: number;
}
export declare function ascendantAndMC(jdUT: number, site: GeoPoint): {
    ascendant: number;
    mc: number;
};
