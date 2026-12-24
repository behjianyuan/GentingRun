export const Z = 14;
export const BBOX = { s: 3.21, n: 3.45, w: 101.68, e: 101.83 }; // Plaza Tol Gombak to the resort
const N = 2 ** Z;
export const tileX = (lon) => ((lon + 180) / 360) * N;
export const tileY = (lat) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * N;
};
// Local metres: +x east, +z south, origin near the middle of the route.
export const ORIGIN = { lat: 3.39, lon: 101.78 };
const KX = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180), KZ = 110574;
export const toXZ = (lat, lon) => [(lon - ORIGIN.lon) * KX, -(lat - ORIGIN.lat) * KZ];
export const toLatLon = (x, z) => [ORIGIN.lat - z / KZ, ORIGIN.lon + x / KX];
