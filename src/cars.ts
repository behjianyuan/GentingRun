/** Malaysian-market figures from paultan.org, carbase.my and zigwheels.my, read December 2026. null = not published there. */
/**
 * How a car answers the wheel. mu: tyre grip. stiff: how sharply the tyres answer a steering angle. front: share of the weight on the
 * front wheels. yaw: resistance to turning, as a multiple of the weight. rack: how fast the front wheels follow the driver, rad/s.
 * sens: grip a tyre loses as it is loaded harder, which makes a nose-heavy car push wide. roll, pitch: body lean in radians for each m/s².
 */
export interface Chassis { mu: number; stiff: number; front: number; yaw: number; rack: number; sens: number; roll: number; pitch: number }
export interface CarSpec {
  id: string; name: string; variant: string; engine: string; box: 'cvt' | 'ev' | 'auto' | 'dct'; boxName: string;
  hp: number; hpRpm: number; nm: number; nmFrom: number; nmTo: number; kg: number; sprint: number | null; top: number | null;
  /** Sidewall size: width mm, aspect %, rim inches. */
  tyre: { w: number; a: number; r: number };
  /** Rear tyres, when they differ from the front, and which wheels are driven. */
  rear?: { w: number; a: number; r: number }; rwd?: boolean;
  /** Distance between left and right wheels, front and rear, and the published turning radius, in metres. */
  track: [number, number]; turn: number;
  l: number; w: number; h: number; wb: number; body: 'sedan' | 'fastback' | 'hatch';
  /** Screen colour is a visual match: makers publish paint codes, not RGB values. */
  paint: { name: string; code: string | null; hex: string; metal: number };
  /** eff: drivetrain efficiency, calibrated so that the published 0-100 km/h times come out right. */
  gears: number[]; final: number; redline: number; eff: number;
  /** Seconds a geared automatic pauses before dropping straight to the right gear when the pedal is floored. Without it the box steps down one gear at a time. */
  kickdown?: number;
  /** The engine's own note. sub: weight of the low thrum. rasp: hard edge that comes in at high revs. intake: breathing under load. bright: how open the note is. By ear, not measured. */
  voice?: { sub: number; rasp: number; intake: number; bright: number };
  /** Seconds a turbocharger takes to come on boost after the pedal goes down; longer still below the torque band. An estimate. */
  turbo?: number;
  /**
   * A hybrid whose motor is fed by an engine-driven generator and a small battery. engine: the petrol engine's own power in hp, which is
   * all the car has once the battery is flat. kJ: usable battery energy, an estimate (the pack is about 1 kWh, used over part of its range).
   */
  hybrid?: { engine: number; kJ: number };
  /** 0-100 km/h estimated from similar cars, for when the maker publishes none. */
  sprintEst?: number;
  /** Overrides for single figures of the chassis that chassisOf() works out from the car's size, weight and tyres. */
  chassis?: Partial<Chassis>;
}
const WHITE = { name: 'Platinum White Pearl', code: 'NH-883P', hex: '#eceeed', metal: 0.05 }, SOUL = { name: 'Soul Red Crystal Metallic', code: '46V', hex: '#8e0a16', metal: 0.45 };
const SKY = [3.552, 2.022, 1.452, 1.0, 0.708, 0.599], CVT = [2.6, 0.4];
const mazda = (id: string, two: boolean, hatch: boolean): CarSpec => ({
  id, name: 'Mazda 3', variant: `${two ? '2.0L' : '1.5L'} ${hatch ? 'Hatchback' : 'Sedan'}`, engine: `${two ? '2.0' : '1.5'}L petrol`, box: 'auto', boxName: '6-speed auto',
  hp: two ? 162 : 118, hpRpm: 6000, nm: two ? 213 : 153, nmFrom: 3400, nmTo: 4200, kg: two ? (hatch ? 1400 : 1402) : hatch ? 1382 : 1363, sprint: null, top: two ? null : 200,
  tyre: { w: 215, a: 45, r: 18 }, track: [1.57, 1.58], turn: 5.3, l: hatch ? 4.46 : 4.66, w: 1.795, h: hatch ? 1.435 : 1.44, wb: 2.725, body: hatch ? 'hatch' : 'sedan', paint: SOUL, gears: SKY, final: two ? 4.095 : 4.605, redline: 6500,
  // Mazda publishes no 0-100 km/h time here. 87 hp a tonne puts the 1.5L near 12.3 s and 116 hp a tonne puts the 2.0L near 9.4 s, going by the Honda City's published 10.4 s at 105 hp a tonne.
  ...(two ? { eff: 0.765, sprintEst: 9.4, voice: { sub: 0.45, rasp: 0.5, intake: 0.75, bright: 1.2 } } : { eff: 0.715, sprintEst: 12.3, voice: { sub: 0.3, rasp: 0.6, intake: 0.7, bright: 1.3 } }), kickdown: 0.42,
});
export const CARS: CarSpec[] = [
  { id: 's70', name: 'Proton S70', variant: '1.5T i-GT', engine: '1.5L turbo petrol', box: 'dct', boxName: '7-speed DCT', hp: 178.5, hpRpm: 5500, nm: 290, nmFrom: 2000, nmTo: 3500, kg: 1312, sprint: 7.5, top: null, tyre: { w: 205, a: 50, r: 17 }, track: [1.552, 1.556], turn: 5.1, l: 4.602, w: 1.809, h: 1.466, wb: 2.627, body: 'sedan', paint: { name: 'Marine Blue', code: null, hex: '#123f86', metal: 0.4 }, gears: [3.9, 2.4, 1.55, 1.12, 0.87, 0.72, 0.6], final: 4.05, redline: 6000, eff: 0.85, turbo: 0.5, kickdown: 0.25, voice: { sub: 0.5, rasp: 0.35, intake: 0.5, bright: 1.05 } },
  { id: 'civic-rs', name: 'Honda Civic', variant: '1.5L T RS', engine: '1.5L turbo petrol', box: 'cvt', boxName: 'CVT', hp: 180, hpRpm: 6000, nm: 240, nmFrom: 1700, nmTo: 4500, kg: 1362, sprint: 8.5, top: 200, tyre: { w: 235, a: 40, r: 18 }, track: [1.537, 1.565], turn: 6.1, l: 4.681, w: 1.802, h: 1.415, wb: 2.735, body: 'fastback', paint: WHITE, gears: CVT, final: 4.8, redline: 6300, eff: 0.66,
    // Wide Michelin Pilot Sport 4 tyres, a low body and a multi-link rear axle: the sharpest and flattest of the four.
    turbo: 0.45, voice: { sub: 0.55, rasp: 0.3, intake: 0.45, bright: 1.05 } },
  { id: 'civic-ehev', name: 'Honda Civic', variant: '2.0L e:HEV', engine: '2.0L petrol hybrid', box: 'ev', boxName: 'e-CVT', hp: 181, hpRpm: 6000, nm: 315, nmFrom: 0, nmTo: 2000, kg: 1445, sprint: 7.9, top: 180, tyre: { w: 235, a: 40, r: 18 }, track: [1.537, 1.565], turn: 6.2, l: 4.681, w: 1.802, h: 1.415, wb: 2.735, body: 'fastback', paint: WHITE, gears: [1], final: 8.4, redline: 6000, eff: 0.76,
    // 83 kg heavier than the turbo, but the battery sits low under the back seat: a little less nose-heavy, a little slower to turn.
    hybrid: { engine: 141, kJ: 1100 } },
  mazda('mazda3-15-sedan', false, false), mazda('mazda3-15-hatch', false, true), mazda('mazda3-20-sedan', true, false), mazda('mazda3-20-hatch', true, true),
  { id: 'city', name: 'Honda City', variant: '1.5L RS', engine: '1.5L petrol', box: 'cvt', boxName: 'CVT', hp: 119, hpRpm: 6600, nm: 145, nmFrom: 3900, nmTo: 4600, kg: 1134, sprint: 10.4, top: 195, tyre: { w: 185, a: 55, r: 16 }, track: [1.495, 1.485], turn: 5.0, l: 4.594, w: 1.748, h: 1.467, wb: 2.6, body: 'sedan', paint: { name: 'Meteoroid Gray Metallic', code: 'NH-904M', hex: '#4b5055', metal: 0.5 }, gears: CVT, final: 5.4, redline: 6700, eff: 0.67 },
  { id: 'vios', name: 'Toyota Vios', variant: '1.5L G', engine: '1.5L petrol', box: 'cvt', boxName: 'CVT', hp: 104, hpRpm: 6000, nm: 138, nmFrom: 3800, nmTo: 4500, kg: 1035, sprint: null, top: 180, tyre: { w: 205, a: 50, r: 17 }, track: [1.51, 1.5], turn: 5.2, l: 4.425, w: 1.74, h: 1.48, wb: 2.62, body: 'fastback', paint: { name: 'Nebula Blue Metallic', code: null, hex: '#0d2190', metal: 0.4 }, gears: CVT, final: 5.4, redline: 6300, eff: 0.68 },
  { id: 'almera', name: 'Nissan Almera', variant: '1.0L T', engine: '1.0L turbo petrol', box: 'cvt', boxName: 'CVT', hp: 99, hpRpm: 5000, nm: 152, nmFrom: 2400, nmTo: 4000, kg: 1114, sprint: null, top: null, tyre: { w: 205, a: 55, r: 16 }, track: [1.525, 1.535], turn: 5.3, l: 4.495, w: 1.74, h: 1.46, wb: 2.62, body: 'sedan', paint: { name: 'Monarch Orange', code: null, hex: '#c9501c', metal: 0.4 }, gears: CVT, final: 5.0, redline: 5800, eff: 0.7, turbo: 0.6, voice: { sub: 0.7, rasp: 0.45, intake: 0.4, bright: 0.95 } },
  { id: 'hrv', name: 'Honda HR-V', variant: '1.5L e:HEV RS', engine: '1.5L petrol hybrid', box: 'ev', boxName: 'e-CVT', hp: 129, hpRpm: 6000, nm: 253, nmFrom: 0, nmTo: 2000, kg: 1396, sprint: 8.8, top: 200, tyre: { w: 225, a: 50, r: 18 }, track: [1.537, 1.543], turn: 5.5, l: 4.385, w: 1.79, h: 1.591, wb: 2.61, body: 'hatch', paint: WHITE, gears: [1], final: 8.4, redline: 6000, eff: 0.88, hybrid: { engine: 105, kJ: 1000 } },
  // Track widths of the X70 and 330i, the turning radius of the 330i and both sets of gear ratios are not in the Malaysian spec sheets: these are estimates.
  { id: 'x70', name: 'Proton X70', variant: '1.5TD Premium', engine: '1.5L turbo petrol', box: 'dct', boxName: '7-speed DCT', hp: 178, hpRpm: 5500, nm: 290, nmFrom: 2000, nmTo: 3500, kg: 1585, sprint: null, top: null, tyre: { w: 225, a: 55, r: 19 }, track: [1.56, 1.57], turn: 5.5, l: 4.532, w: 1.831, h: 1.694, wb: 2.67, body: 'hatch', paint: { name: 'Marine Blue Metallic', code: null, hex: '#123f86', metal: 0.4 }, gears: [3.9, 2.4, 1.55, 1.12, 0.87, 0.72, 0.6], final: 4.6, redline: 6000, eff: 0.85, turbo: 0.5, kickdown: 0.25, voice: { sub: 0.55, rasp: 0.3, intake: 0.5, bright: 1.0 } },
  { id: 'bmw330i', name: 'BMW 330i', variant: 'M Sport', engine: '2.0L turbo petrol', box: 'auto', boxName: '8-speed auto', hp: 258, hpRpm: 5000, nm: 400, nmFrom: 1550, nmTo: 4400, kg: 1590, sprint: 5.8, top: 250, tyre: { w: 225, a: 40, r: 19 }, rear: { w: 255, a: 35, r: 19 }, rwd: true, track: [1.587, 1.566], turn: 5.7, l: 4.709, w: 1.827, h: 1.435, wb: 2.851, body: 'sedan', paint: { name: 'Arctic Race Blue Metallic', code: null, hex: '#2c536b', metal: 0.42 }, gears: [5.25, 3.36, 2.172, 1.72, 1.316, 1, 0.822, 0.64], final: 2.81, redline: 6500, eff: 0.95, turbo: 0.3, kickdown: 0.3, voice: { sub: 0.6, rasp: 0.4, intake: 0.6, bright: 1.1 } },
];
/** Outside radius of a tyre in metres, from the size on its sidewall. */
export const tyreRadius = (t: CarSpec['tyre']) => (t.r * 25.4) / 2000 + (t.w * t.a) / 100000;
/** Engine torque (Nm): flat across the published peak band, then limited by published peak power. */
export function torque(c: CarSpec, rpm: number, hp = c.hp) {
  const cap = (hp * 745.7) / (Math.max(rpm, 300) * 0.10472), low = c.box === 'ev' ? 1 : Math.min(1, 0.62 + 0.38 * (rpm / Math.max(c.nmFrom, 1200)));
  return Math.min(c.nm * low, cap) * (rpm > c.hpRpm && c.box !== 'ev' ? 1 - (rpm - c.hpRpm) / 6000 : 1);
}

const chassisMade = new WeakMap<CarSpec, Chassis>();
/**
 * Makers do not publish chassis figures, so they are worked out from what is published. A wide, low-profile tyre grips harder and
 * answers sooner; a tall body leans more, grips less and turns more lazily; a long wheelbase is slower to rotate; engine-over-front-wheels
 * cars carry about 61% of their weight on the nose, hybrids a little less, rear-drive cars half.
 */
export function chassisOf(c: CarSpec): Chassis {
  let k = chassisMade.get(c); if (k) return k;
  const q = Math.min(1.1, Math.max(0, (c.tyre.w / c.tyre.a - 3.4) / 2.5)), tall = Math.max(0, c.h - 1.45), roll = 0.0125 - 0.005 * q + 0.012 * tall;
  k = { mu: 0.84 + 0.16 * q - 0.2 * tall, stiff: 9.5 + 9.5 * q, front: c.rwd ? 0.5 : c.box === 'ev' ? 0.59 : 0.61, yaw: (c.wb / 2.62) ** 2 * (1 + 1.2 * tall) * (1.25 - 0.3 * q), rack: 4.1 + 1.1 * q, sens: c.rwd ? 0.06 : 0.13, roll, pitch: roll * 0.74, ...c.chassis };
  chassisMade.set(c, k); return k;
}
