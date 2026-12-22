export type Daytime = 'morning' | 'day' | 'evening' | 'night';
export interface Mood {
  label: string; lamps: number;            // 0 = street lamps off, 1 = fully on
  sun: [number, number, number]; sunColor: string; sunPower: number; sunShadow: boolean;
  sky: string; ground: string; ambient: number; env: number; exposure: number;
  zenith: [number, number, number]; fogLow: [number, number, number]; fogHigh: [number, number, number]; // linear RGB
  cloudLit: [number, number, number]; cloudDark: [number, number, number]; glow: [number, number, number]; stars: number; windows: number;
}
/** Sun directions are real compass directions: +x is east, -z is north. */
export const MOODS: Record<Daytime, Mood> = {
  morning: { label: 'Morning', lamps: 0, sun: [150, 52, 20], sunColor: '#ffd3a0', sunPower: 3, sunShadow: true, sky: '#d5e2ee', ground: '#5f6a50', ambient: 1.75, env: 0.45, exposure: 1.02, zenith: [0.15, 0.32, 0.6], fogLow: [0.72, 0.66, 0.6], fogHigh: [0.74, 0.72, 0.71], cloudLit: [1.08, 0.93, 0.8], cloudDark: [0.62, 0.6, 0.66], glow: [1, 0.72, 0.42], stars: 0, windows: 0.05 },
  day: { label: 'Day', lamps: 0, sun: [95, 125, 75], sunColor: '#fff0d2', sunPower: 3.6, sunShadow: true, sky: '#d8e8f2', ground: '#66734f', ambient: 2.3, env: 0.55, exposure: 1.05, zenith: [0.16, 0.36, 0.66], fogLow: [0.56, 0.68, 0.76], fogHigh: [0.68, 0.73, 0.76], cloudLit: [1.05, 1.05, 1.05], cloudDark: [0.66, 0.7, 0.75], glow: [1, 0.85, 0.6], stars: 0, windows: 0 },
  evening: { label: 'Evening', lamps: 0.85, sun: [-160, 24, -35], sunColor: '#ff9a55', sunPower: 1, sunShadow: true, sky: '#8f8fb8', ground: '#4a4038', ambient: 0.62, env: 0.2, exposure: 1.08, zenith: [0.045, 0.065, 0.19], fogLow: [0.4, 0.2, 0.17], fogHigh: [0.23, 0.18, 0.24], cloudLit: [0.95, 0.42, 0.26], cloudDark: [0.13, 0.1, 0.18], glow: [1, 0.42, 0.14], stars: 0.15, windows: 0.6 },
  night: { label: 'Night', lamps: 1, sun: [70, 120, -60], sunColor: '#9db4e6', sunPower: 0.1, sunShadow: false, sky: '#31425f', ground: '#10130f', ambient: 0.22, env: 0.06, exposure: 1.1, zenith: [0.004, 0.008, 0.022], fogLow: [0.016, 0.022, 0.036], fogHigh: [0.034, 0.038, 0.05], cloudLit: [0.045, 0.05, 0.065], cloudDark: [0.01, 0.013, 0.022], glow: [0.5, 0.56, 0.7], stars: 1, windows: 1 },
};
export const DAYTIMES = Object.keys(MOODS) as Daytime[];
