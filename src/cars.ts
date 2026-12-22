/** Malaysian-market figures from paultan.org, carbase.my and zigwheels.my, read December 2026. null = not published there. */
export interface CarSpec {
  id: string; name: string; variant: string; engine: string; box: 'cvt' | 'ev' | 'auto' | 'dct'; boxName: string;
  hp: number; hpRpm: number; nm: number; nmFrom: number; nmTo: number; kg: number; sprint: number | null; top: number | null;
  l: number; w: number; h: number; wb: number; body: 'sedan' | 'fastback' | 'hatch';
  /** Screen colour is a visual match: makers publish paint codes, not RGB values. */
  paint: { name: string; code: string | null; hex: string; metal: number };
  /** eff: drivetrain efficiency, calibrated so that the published 0-100 km/h times come out right. */
  gears: number[]; final: number; redline: number; eff: number;
}
const WHITE = { name: 'Platinum White Pearl', code: 'NH-883P', hex: '#eceeed', metal: 0.05 }, SOUL = { name: 'Soul Red Crystal Metallic', code: '46V', hex: '#8e0a16', metal: 0.45 };
const SKY = [3.552, 2.022, 1.452, 1.0, 0.708, 0.599], CVT = [2.6, 0.4];
const mazda = (id: string, two: boolean, hatch: boolean): CarSpec => ({
  id, name: 'Mazda 3', variant: `${two ? '2.0L' : '1.5L'} ${hatch ? 'Hatchback' : 'Sedan'}`, engine: `${two ? '2.0' : '1.5'}L petrol`, box: 'auto', boxName: '6-speed auto',
  hp: two ? 162 : 118, hpRpm: 6000, nm: two ? 213 : 153, nmFrom: 3400, nmTo: 4200, kg: two ? (hatch ? 1400 : 1402) : hatch ? 1368 : 1361, sprint: null, top: two ? null : 200,
  l: hatch ? 4.46 : 4.66, w: 1.795, h: hatch ? 1.435 : 1.44, wb: 2.725, body: hatch ? 'hatch' : 'sedan', paint: SOUL, gears: SKY, final: two ? 3.85 : 4.32, redline: 6500, eff: 0.82,
});
export const CARS: CarSpec[] = [
  { id: 's70', name: 'Proton S70', variant: '1.5T i-GT', engine: '1.5L turbo petrol', box: 'dct', boxName: '7-speed DCT', hp: 178.5, hpRpm: 5500, nm: 290, nmFrom: 2000, nmTo: 3500, kg: 1315, sprint: 7.5, top: null, l: 4.602, w: 1.809, h: 1.466, wb: 2.627, body: 'sedan', paint: { name: 'Marine Blue', code: null, hex: '#123f86', metal: 0.4 }, gears: [3.9, 2.4, 1.55, 1.12, 0.87, 0.72, 0.6], final: 4.05, redline: 6000, eff: 0.85 },
  { id: 'civic-rs', name: 'Honda Civic', variant: '1.5L T RS', engine: '1.5L turbo petrol', box: 'cvt', boxName: 'CVT', hp: 180, hpRpm: 6000, nm: 240, nmFrom: 1700, nmTo: 4500, kg: 1362, sprint: 8.5, top: 200, l: 4.681, w: 1.802, h: 1.415, wb: 2.735, body: 'fastback', paint: WHITE, gears: CVT, final: 4.8, redline: 6300, eff: 0.66 },
  { id: 'civic-ehev', name: 'Honda Civic', variant: '2.0L e:HEV', engine: '2.0L petrol hybrid', box: 'ev', boxName: 'e-CVT', hp: 181, hpRpm: 6000, nm: 315, nmFrom: 0, nmTo: 2000, kg: 1445, sprint: 7.9, top: 180, l: 4.681, w: 1.802, h: 1.415, wb: 2.735, body: 'fastback', paint: WHITE, gears: [1], final: 8.4, redline: 6000, eff: 0.78 },
  mazda('mazda3-15-sedan', false, false), mazda('mazda3-15-hatch', false, true), mazda('mazda3-20-sedan', true, false), mazda('mazda3-20-hatch', true, true),
  { id: 'city', name: 'Honda City', variant: '1.5L RS', engine: '1.5L petrol', box: 'cvt', boxName: 'CVT', hp: 119, hpRpm: 6600, nm: 145, nmFrom: 3900, nmTo: 4600, kg: 1134, sprint: 10.4, top: 195, l: 4.594, w: 1.748, h: 1.467, wb: 2.6, body: 'sedan', paint: { name: 'Meteoroid Gray Metallic', code: 'NH-904M', hex: '#4b5055', metal: 0.5 }, gears: CVT, final: 5.4, redline: 6700, eff: 0.67 },
  { id: 'vios', name: 'Toyota Vios', variant: '1.5L G', engine: '1.5L petrol', box: 'cvt', boxName: 'CVT', hp: 104, hpRpm: 6000, nm: 138, nmFrom: 3800, nmTo: 4500, kg: 1035, sprint: null, top: 180, l: 4.425, w: 1.74, h: 1.48, wb: 2.62, body: 'fastback', paint: { name: 'Silver Metallic', code: '1D4', hex: '#aeb3b7', metal: 0.55 }, gears: CVT, final: 5.4, redline: 6300, eff: 0.68 },
  { id: 'almera', name: 'Nissan Almera', variant: '1.0L T', engine: '1.0L turbo petrol', box: 'cvt', boxName: 'CVT', hp: 99, hpRpm: 5000, nm: 152, nmFrom: 2400, nmTo: 4000, kg: 1114, sprint: null, top: null, l: 4.495, w: 1.74, h: 1.46, wb: 2.62, body: 'sedan', paint: { name: 'Monarch Orange', code: null, hex: '#c9501c', metal: 0.4 }, gears: CVT, final: 5.0, redline: 5800, eff: 0.7 },
];
/** Engine torque (Nm): flat across the published peak band, then limited by published peak power. */
export function torque(c: CarSpec, rpm: number) {
  const cap = (c.hp * 745.7) / (Math.max(rpm, 300) * 0.10472), low = c.box === 'ev' ? 1 : Math.min(1, 0.62 + 0.38 * (rpm / Math.max(c.nmFrom, 1200)));
  return Math.min(c.nm * low, cap) * (rpm > c.hpRpm && c.box !== 'ev' ? 1 - (rpm - c.hpRpm) / 6000 : 1);
}
