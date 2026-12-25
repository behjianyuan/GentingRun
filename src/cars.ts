/** Malaysian-market figures from paultan.org, carbase.my and zigwheels.my, read December 2026. null = not published there. */
/**
 * How a car answers the wheel. mu: tyre grip. stiff: how sharply the tyres answer a steering angle. front: share of the weight on the
 * front wheels. yaw: resistance to turning, as a multiple of the weight. rack: how fast the front wheels follow the driver, rad/s.
 * sens: grip a tyre loses as it is loaded harder, which makes a nose-heavy car push wide. roll, pitch: body lean in radians for each m/s².
 * cg: height of the centre of gravity, m. split: the front axle's share of the roll stiffness, which decides which end gives up first in a bend.
 */
export interface Chassis { mu: number; stiff: number; front: number; yaw: number; rack: number; sens: number; roll: number; pitch: number; cg: number; split: number }
export interface CarSpec {
  id: string; name: string; variant: string; engine: string; box: 'cvt' | 'ev' | 'auto' | 'dct'; boxName: string;
  hp: number; hpRpm: number; nm: number; nmFrom: number; nmTo: number; kg: number; sprint: number | null; top: number | null;
  /** Sidewall size: width mm, aspect %, rim inches. */
  tyre: { w: number; a: number; r: number };
  /** Rear tyres, when they differ from the front, and which wheels are driven. */
  rear?: { w: number; a: number; r: number }; rwd?: boolean; /** All four wheels driven. */ awd?: boolean;
  /** Two seats only, and how far back the cabin sits behind a long bonnet, in metres. */
  seats?: 2; cab?: number;
  /** Distance between left and right wheels, front and rear, and the published turning radius, in metres. */
  track: [number, number]; turn: number;
  l: number; w: number; h: number; wb: number; body: 'sedan' | 'fastback' | 'hatch';
  /** Screen colour is a visual match: makers publish paint codes, not RGB values. */
  paint: { name: string; code: string | null; hex: string; metal: number };
  gears: number[]; final: number; redline: number;
  /** Drag coefficient and frontal area in m², where published. Without them: 0.29 for a saloon, 0.32 for a hatchback, 0.35 for a tall body, and 0.81 of width times height. */
  cd?: number; area?: number;
  /**
   * Share of its torque the car lets through in first and second gear, or in the low half of a CVT's range. Gearboxes do limit torque there, and a CVT is slow to reach its power revs,
   * but no maker publishes by how much: this is set so the published 0-100 km/h time comes out, for the cars whose time is slower than their power, weight and gearing explain.
   */
  hold?: number;
  /** Seconds a geared automatic pauses before dropping straight to the right gear when the pedal is floored. Without it the box steps down one gear at a time. */
  kickdown?: number;
  /** The engine's own note. sub: weight of the low thrum. rasp: hard edge that comes in at high revs. intake: breathing under load. bright: how open the note is. By ear, not measured. */
  voice?: { sub: number; rasp: number; intake: number; bright: number };
  /** Seconds a turbocharger takes to come on boost after the pedal goes down; longer still below the torque band. An estimate. */
  turbo?: number;
  /**
   * A hybrid: motor and engine, each with its own figures in hp (the motor's torque is the car's nm). The motor alone moves the car away, fed by the
   * battery and by an engine-driven generator. engine: all the car has once the battery is flat. battery: what the pack adds on top of the engine.
   * join: the speed in km/h by which the engine has taken over. kJ: usable battery energy. battery, join and kJ are estimates.
   */
  hybrid?: { motor: number; engine: number; battery: number; join: number; kJ: number };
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
  tyre: { w: 215, a: 45, r: 18 }, track: [1.57, 1.58], turn: 5.3, l: hatch ? 4.46 : 4.66, w: 1.795, h: hatch ? 1.435 : 1.44, wb: 2.725, body: hatch ? 'hatch' : 'sedan', paint: SOUL, gears: SKY, final: two ? 4.095 : 4.605, redline: 6500, cd: 0.26,
  // Mazda publishes no 0-100 km/h time here. 87 hp a tonne puts the 1.5L near 12.3 s and 116 hp a tonne puts the 2.0L near 9.4 s, going by the Honda City's published 10.4 s at 105 hp a tonne.
  ...(two ? { sprintEst: 9.4, voice: { sub: 0.45, rasp: 0.5, intake: 0.75, bright: 1.2 } } : { sprintEst: 12.3, voice: { sub: 0.3, rasp: 0.6, intake: 0.7, bright: 1.3 } }), kickdown: 0.42,
});
export const CARS: CarSpec[] = [
  { id: 's70', name: 'Proton S70', variant: '1.5T i-GT', engine: '1.5L turbo petrol', box: 'dct', boxName: '7-speed DCT', hp: 178.5, hpRpm: 5500, nm: 290, nmFrom: 2000, nmTo: 3500, kg: 1312, sprint: 7.5, top: null, tyre: { w: 205, a: 50, r: 17 }, track: [1.552, 1.556], turn: 5.1, l: 4.602, w: 1.809, h: 1.466, wb: 2.627, body: 'sedan', paint: { name: 'Marine Blue', code: null, hex: '#123f86', metal: 0.4 }, gears: [3.9, 2.4, 1.55, 1.12, 0.87, 0.72, 0.6], final: 4.05, redline: 6000, turbo: 0.5, kickdown: 0.25, voice: { sub: 0.5, rasp: 0.35, intake: 0.5, bright: 1.05 }, cd: 0.27 },
  { id: 'civic-rs', name: 'Honda Civic', variant: '1.5L T RS', engine: '1.5L turbo petrol', box: 'cvt', boxName: 'CVT', hp: 180, hpRpm: 6000, nm: 240, nmFrom: 1700, nmTo: 4500, kg: 1362, sprint: 8.5, top: 200, tyre: { w: 235, a: 40, r: 18 }, track: [1.537, 1.565], turn: 6.1, l: 4.681, w: 1.802, h: 1.415, wb: 2.735, body: 'fastback', paint: WHITE, gears: CVT, final: 4.8, redline: 6300, hold: 0.81,
    // Wide Michelin Pilot Sport 4 tyres, a low body and a multi-link rear axle: the sharpest and flattest of the four.
    turbo: 0.45, voice: { sub: 0.55, rasp: 0.3, intake: 0.45, bright: 1.05 } },
  { id: 'civic-ehev', name: 'Honda Civic', variant: '2.0L e:HEV', engine: '2.0L petrol hybrid', box: 'ev', boxName: 'e-CVT', hp: 181, hpRpm: 6000, nm: 315, nmFrom: 0, nmTo: 2000, kg: 1445, sprint: 7.9, top: 180, tyre: { w: 235, a: 40, r: 18 }, track: [1.537, 1.565], turn: 6.2, l: 4.681, w: 1.802, h: 1.415, wb: 2.735, body: 'fastback', paint: WHITE, gears: [1], final: 8.4, redline: 6000,
    // 83 kg heavier than the turbo, but the battery sits low under the back seat: a little less nose-heavy, a little slower to turn.
    // Motor 135 kW (184 PS), 315 Nm; engine 141 hp, 189 Nm; 1.05 kWh pack; the engine locks to the wheels only at higher speed (paultan.org 16 November 2022, carbase.my).
    // Auto Motor und Sport timed it at 0-50 in 3.0 s, 0-60 in 3.6 s and 0-100 in 7.5 s: about half a g until the motor runs out of power.
    hybrid: { motor: 181, engine: 141, battery: 40, join: 80, kJ: 1100 } },
  mazda('mazda3-15-sedan', false, false), mazda('mazda3-15-hatch', false, true), mazda('mazda3-20-sedan', true, false), mazda('mazda3-20-hatch', true, true),
  { id: 'city', name: 'Honda City', variant: '1.5L RS', engine: '1.5L petrol', box: 'cvt', boxName: 'CVT', hp: 119, hpRpm: 6600, nm: 145, nmFrom: 3900, nmTo: 4600, kg: 1134, sprint: 10.4, top: 195, tyre: { w: 185, a: 55, r: 16 }, track: [1.495, 1.485], turn: 5.0, l: 4.594, w: 1.748, h: 1.467, wb: 2.6, body: 'sedan', paint: { name: 'Meteoroid Gray Metallic', code: 'NH-904M', hex: '#4b5055', metal: 0.5 }, gears: CVT, final: 5.4, redline: 6700, hold: 0.89 },
  { id: 'vios', name: 'Toyota Vios', variant: '1.5L G', engine: '1.5L petrol', box: 'cvt', boxName: 'CVT', hp: 104, hpRpm: 6000, nm: 138, nmFrom: 3800, nmTo: 4500, kg: 1035, sprint: null, top: 180, tyre: { w: 205, a: 50, r: 17 }, track: [1.51, 1.5], turn: 5.2, l: 4.425, w: 1.74, h: 1.48, wb: 2.62, body: 'fastback', paint: { name: 'Nebula Blue Metallic', code: null, hex: '#0d2190', metal: 0.4 }, gears: CVT, final: 5.4, redline: 6300 },
  { id: 'almera', name: 'Nissan Almera', variant: '1.0L T', engine: '1.0L turbo petrol', box: 'cvt', boxName: 'CVT', hp: 99, hpRpm: 5000, nm: 152, nmFrom: 2400, nmTo: 4000, kg: 1114, sprint: null, top: null, tyre: { w: 205, a: 55, r: 16 }, track: [1.525, 1.535], turn: 5.3, l: 4.495, w: 1.74, h: 1.46, wb: 2.62, body: 'sedan', paint: { name: 'Monarch Orange', code: null, hex: '#c9501c', metal: 0.4 }, gears: CVT, final: 5.0, redline: 5800, turbo: 0.6, voice: { sub: 0.7, rasp: 0.45, intake: 0.4, bright: 0.95 } },
  { id: 'hrv', name: 'Honda HR-V', variant: '1.5L e:HEV RS', engine: '1.5L petrol hybrid', box: 'ev', boxName: 'e-CVT', hp: 129, hpRpm: 6000, nm: 253, nmFrom: 0, nmTo: 2000, kg: 1396, sprint: 8.8, top: 170, tyre: { w: 225, a: 50, r: 18 }, track: [1.537, 1.543], turn: 5.5, l: 4.385, w: 1.79, h: 1.591, wb: 2.61, body: 'hatch', paint: WHITE, gears: [1], final: 9.4, redline: 6000, hybrid: { motor: 129, engine: 105, battery: 45, join: 80, kJ: 1000 } }, // motor 129 hp, 253 Nm; engine 105 hp, 131 Nm; 1.1 kWh (paultan.org, carbase.my)
  // Track widths of the X70 and 330i, the turning radius of the 330i and both sets of gear ratios are not in the Malaysian spec sheets: these are estimates.
  { id: 'x70', name: 'Proton X70', variant: '1.5TD Premium', engine: '1.5L turbo petrol', box: 'dct', boxName: '7-speed DCT', hp: 178, hpRpm: 5500, nm: 290, nmFrom: 2000, nmTo: 3500, kg: 1585, sprint: null, top: null, tyre: { w: 225, a: 55, r: 19 }, track: [1.56, 1.57], turn: 5.5, l: 4.532, w: 1.831, h: 1.694, wb: 2.67, body: 'hatch', paint: { name: 'Marine Blue Metallic', code: null, hex: '#123f86', metal: 0.4 }, gears: [3.9, 2.4, 1.55, 1.12, 0.87, 0.72, 0.6], final: 4.6, redline: 6000, turbo: 0.5, kickdown: 0.25, voice: { sub: 0.55, rasp: 0.3, intake: 0.5, bright: 1.0 } },
  { id: 'bmw330i', name: 'BMW 330i', variant: 'M Sport', engine: '2.0L turbo petrol', box: 'auto', boxName: '8-speed auto', hp: 258, hpRpm: 5000, nm: 400, nmFrom: 1550, nmTo: 4400, kg: 1590, sprint: 5.8, top: 250, tyre: { w: 225, a: 40, r: 19 }, rear: { w: 255, a: 35, r: 19 }, rwd: true, track: [1.587, 1.566], turn: 5.7, l: 4.709, w: 1.827, h: 1.435, wb: 2.851, body: 'sedan', paint: { name: 'Arctic Race Blue Metallic', code: null, hex: '#2c536b', metal: 0.42 }, gears: [5.25, 3.36, 2.172, 1.72, 1.316, 1, 0.822, 0.64], final: 2.81, redline: 6500, turbo: 0.45, kickdown: 0.3, voice: { sub: 0.6, rasp: 0.4, intake: 0.6, bright: 1.1 }, cd: 0.26 },
  // Thirteen more, each at the top specification sold in Malaysia. Their bodies are shaped from the three hand-built ones (src/more.ts).
  // Not in the Malaysian sheets, so estimated: track widths marked ~, the turning radius of the Jetours and the X50, every gearbox ratio
  // not published (the Type R's, the Supra's and the MX-5's are the makers'), and the 0-100 km/h times given as sprintEst.
  { id: 'tesla-3', name: 'Tesla Model 3', variant: 'Performance AWD', engine: 'Dual electric motors', box: 'ev', boxName: 'Single speed', hp: 460, hpRpm: 7000, nm: 723, nmFrom: 0, nmTo: 5000, kg: 1851, sprint: 3.1, top: 261, tyre: { w: 235, a: 35, r: 20 }, rear: { w: 275, a: 30, r: 20 }, awd: true, cab: 0.08, track: [1.584, 1.57], turn: 5.85, l: 4.72, w: 1.85, h: 1.441, wb: 2.875, body: 'sedan', paint: { name: 'Ultra Red', code: null, hex: '#a3121f', metal: 0.45 }, gears: [1], final: 9, redline: 19000, cd: 0.219, chassis: { mu: 1.07, front: 0.49 } },
  { id: 'tesla-y', name: 'Tesla Model Y', variant: 'L Premium AWD', engine: 'Dual electric motors', box: 'ev', boxName: 'Single speed', hp: 456, hpRpm: 7000, nm: 493, nmFrom: 0, nmTo: 6000, kg: 2088, sprint: 5.0, top: 201, tyre: { w: 255, a: 45, r: 19 }, rear: { w: 275, a: 45, r: 19 }, awd: true, cab: 0.3, track: [1.656, 1.624], turn: 6.05, l: 4.976, w: 1.92, h: 1.668, wb: 3.04, body: 'hatch', paint: { name: 'Cosmic Silver', code: null, hex: '#b8bcc0', metal: 0.7 }, gears: [1], final: 9, redline: 15500, cd: 0.22, chassis: { front: 0.48 } },
  { id: 'ativa', name: 'Perodua Ativa', variant: '1.0L Turbo AV', engine: '1.0L turbo petrol', box: 'cvt', boxName: 'D-CVT', hp: 97, hpRpm: 6000, nm: 140, nmFrom: 2400, nmTo: 4000, kg: 1035, sprint: null, top: null, tyre: { w: 205, a: 60, r: 17 }, cab: 0.1, track: [1.475, 1.47], turn: 5.1, l: 4.065, w: 1.71, h: 1.635, wb: 2.525, body: 'hatch', paint: { name: 'Pearl Delima Red', code: null, hex: '#8c1c2b', metal: 0.4 }, gears: CVT, final: 5.4, redline: 6300, sprintEst: 11.5, turbo: 0.6, voice: { sub: 0.7, rasp: 0.45, intake: 0.4, bright: 0.95 } },
  { id: 'cx3', name: 'Mazda CX-3', variant: '2.0 High', engine: '2.0L petrol', box: 'auto', boxName: '6-speed auto', hp: 154, hpRpm: 6000, nm: 204, nmFrom: 2800, nmTo: 4200, kg: 1301, sprint: null, top: null, tyre: { w: 215, a: 50, r: 18 }, track: [1.525, 1.52], turn: 5.3, l: 4.275, w: 1.765, h: 1.535, wb: 2.57, body: 'hatch', paint: SOUL, gears: SKY, final: 4.325, redline: 6500, sprintEst: 9.2, kickdown: 0.42, voice: { sub: 0.45, rasp: 0.5, intake: 0.75, bright: 1.2 } },
  { id: 'cx5', name: 'Mazda CX-5', variant: '2.5T High AWD', engine: '2.5L turbo petrol', box: 'auto', boxName: '6-speed auto', hp: 228, hpRpm: 5000, nm: 420, nmFrom: 2000, nmTo: 3800, kg: 1718, sprint: 8.8, top: 196, tyre: { w: 225, a: 55, r: 19 }, awd: true, cab: 0.1, track: [1.595, 1.595], turn: 5.5, l: 4.55, w: 1.84, h: 1.675, wb: 2.7, body: 'hatch', paint: SOUL, gears: [3.487, 1.992, 1.449, 1.0, 0.707, 0.6], final: 4.411, redline: 6300, hold: 0.76, turbo: 0.5, kickdown: 0.42, voice: { sub: 0.6, rasp: 0.35, intake: 0.55, bright: 1.0 }, cd: 0.33 },
  { id: 'jetour-t1', name: 'Jetour T1', variant: '2.0T XWD', engine: '2.0L turbo petrol', box: 'dct', boxName: '7-speed DCT', hp: 241, hpRpm: 5500, nm: 375, nmFrom: 1750, nmTo: 4000, kg: 1811, sprint: 8.8, top: null, tyre: { w: 235, a: 60, r: 19 }, awd: true, cab: 0.2, track: [1.69, 1.7], turn: 5.9, l: 4.705, w: 1.967, h: 1.84, wb: 2.8, body: 'hatch', paint: { name: 'Sand Gold', code: null, hex: '#b7a27e', metal: 0.5 }, gears: [3.9, 2.4, 1.55, 1.12, 0.87, 0.72, 0.6], final: 4.6, redline: 6000, hold: 0.66, turbo: 0.75, kickdown: 0.25, voice: { sub: 0.6, rasp: 0.3, intake: 0.5, bright: 1.0 } },
  { id: 'jetour-t2', name: 'Jetour T2', variant: '2.0TD XWD', engine: '2.0L turbo petrol', box: 'dct', boxName: '7-speed DCT', hp: 251, hpRpm: 5500, nm: 390, nmFrom: 1750, nmTo: 4000, kg: 1880, sprint: null, top: null, tyre: { w: 255, a: 60, r: 19 }, awd: true, cab: 0.2, track: [1.7, 1.705], turn: 5.9, l: 4.785, w: 2.006, h: 1.875, wb: 2.8, body: 'hatch', paint: { name: 'Khaki White', code: null, hex: '#d8d1be', metal: 0.15 }, gears: [3.9, 2.4, 1.55, 1.12, 0.87, 0.72, 0.6], final: 4.6, redline: 6000, hold: 0.67, sprintEst: 8.9, turbo: 0.75, kickdown: 0.25, voice: { sub: 0.6, rasp: 0.3, intake: 0.5, bright: 1.0 } },
  // i-DM: engine 134 hp, 220 Nm; two motors, 165 kW (221 hp) and 390 Nm together; 18.4 kWh; front-wheel drive through a 3-speed hybrid gearbox (paultan.org 19 September 2026). The Chinese car's
  // published 7.5 s for two tonnes needs far less than the 355 hp both add up to, so battery is what makes that time come true, not the motors' peak.
  { id: 'jetour-t2-phev', name: 'Jetour T2', variant: 'i-DM PHEV', engine: '1.5L turbo plug-in hybrid', box: 'ev', boxName: '3-speed hybrid drive', hp: 355, hpRpm: 6000, nm: 390, nmFrom: 0, nmTo: 3000, kg: 2045, sprint: null, top: null, tyre: { w: 255, a: 55, r: 20 }, cab: 0.2, track: [1.7, 1.705], turn: 5.9, l: 4.785, w: 2.006, h: 1.875, wb: 2.8, body: 'hatch', paint: { name: 'Highway Grey Matte', code: null, hex: '#6c7073', metal: 0.1 }, gears: [1], final: 10.5, redline: 12000, sprintEst: 7.5, hybrid: { motor: 221, engine: 134, battery: 155, join: 80, kJ: 46000 } },
  { id: 'x50', name: 'Proton X50', variant: '1.5 TGDi Flagship', engine: '1.5L turbo petrol', box: 'dct', boxName: '7-speed DCT', hp: 178.5, hpRpm: 5500, nm: 290, nmFrom: 2000, nmTo: 3500, kg: 1378, sprint: 7.6, top: null, tyre: { w: 215, a: 55, r: 18 }, cab: 0.12, track: [1.55, 1.555], turn: 5.3, l: 4.38, w: 1.795, h: 1.609, wb: 2.6, body: 'hatch', paint: { name: 'Teal Bayou Green', code: null, hex: '#2e5c58', metal: 0.45 }, gears: [3.9, 2.4, 1.55, 1.12, 0.87, 0.72, 0.6], final: 4.3, redline: 6000, turbo: 0.5, kickdown: 0.25, voice: { sub: 0.5, rasp: 0.35, intake: 0.5, bright: 1.05 } },
  { id: 'mx5', name: 'Mazda MX-5', variant: 'RF 2.0 Auto', engine: '2.0L petrol', box: 'auto', boxName: '6-speed auto', hp: 181, hpRpm: 7000, nm: 205, nmFrom: 4000, nmTo: 5000, kg: 1134, sprint: 7.9, top: 220, tyre: { w: 205, a: 45, r: 17 }, rwd: true, seats: 2, cab: 0.34, track: [1.495, 1.505], turn: 4.7, l: 3.915, w: 1.735, h: 1.235, wb: 2.31, body: 'fastback', paint: SOUL, gears: [3.538, 2.06, 1.404, 1.0, 0.713, 0.582], final: 3.583, redline: 7500, kickdown: 0.35, voice: { sub: 0.35, rasp: 0.75, intake: 0.9, bright: 1.35 }, chassis: { mu: 0.98, front: 0.51, cg: 0.495 } },
  { id: 'civic-type-r', name: 'Honda Civic Type R', variant: 'FL5 6MT', engine: '2.0L turbo petrol', box: 'auto', boxName: '6-speed manual', hp: 315, hpRpm: 6500, nm: 420, nmFrom: 2600, nmTo: 4000, kg: 1423, sprint: 5.5, top: 272, tyre: { w: 265, a: 30, r: 19 }, track: [1.626, 1.614], turn: 5.9, l: 4.593, w: 1.89, h: 1.407, wb: 2.734, body: 'fastback', paint: { name: 'Championship White', code: 'NH-0', hex: '#f3f2ea', metal: 0.02 }, gears: [3.625, 2.115, 1.529, 1.125, 0.911, 0.734], final: 3.842, redline: 7000, turbo: 0.6, kickdown: 0.4, voice: { sub: 0.6, rasp: 0.6, intake: 0.8, bright: 1.25 }, chassis: { mu: 1.15, front: 0.62 } },
  { id: 'gr-yaris', name: 'Toyota GR Yaris', variant: '1.6T 8AT', engine: '1.6L three-cylinder turbo petrol', box: 'auto', boxName: '8-speed auto', hp: 296, hpRpm: 6200, nm: 400, nmFrom: 3250, nmTo: 4600, kg: 1280, sprint: 5.2, top: 230, tyre: { w: 225, a: 40, r: 18 }, awd: true, track: [1.535, 1.565], turn: 5.3, l: 3.995, w: 1.805, h: 1.455, wb: 2.56, body: 'hatch', paint: { name: 'Emotional Red', code: null, hex: '#c8102e', metal: 0.3 }, gears: [5.25, 3.03, 1.95, 1.4975, 1.2665, 1.0, 0.7936, 0.65], final: 3.3, redline: 7200, hold: 0.83, turbo: 0.55, kickdown: 0.25, voice: { sub: 0.8, rasp: 0.7, intake: 0.7, bright: 1.15 }, cd: 0.352, chassis: { mu: 1.08 } },
  { id: 'supra', name: 'Toyota GR Supra', variant: '3.0 Track Edition', engine: '3.0L six-cylinder turbo petrol', box: 'auto', boxName: '8-speed auto', hp: 383, hpRpm: 5800, nm: 500, nmFrom: 1800, nmTo: 5000, kg: 1537, sprint: 4.1, top: 250, tyre: { w: 255, a: 35, r: 19 }, rear: { w: 275, a: 35, r: 19 }, rwd: true, seats: 2, cab: 0.46, track: [1.594, 1.589], turn: 5.2, l: 4.379, w: 1.854, h: 1.294, wb: 2.47, body: 'fastback', paint: { name: 'Prominence Red', code: null, hex: '#c1121c', metal: 0.25 }, gears: [5.0, 3.2, 2.143, 1.72, 1.313, 1.0, 0.823, 0.64], final: 3.154, redline: 7000, turbo: 0.5, kickdown: 0.25, voice: { sub: 0.75, rasp: 0.5, intake: 0.7, bright: 1.1 }, chassis: { mu: 1.15, front: 0.515 } },
  // There is no 2.5T Arteon: the top Malaysian car is this 2.0 TSI (paultan.org, carbase.my: 280 PS at 5,100 to 6,500 rpm, 350 Nm at 1,700 to 5,600 rpm). Track and turning circle (11.9 m) are the European car's, from auto-data.net. Gear ratios are estimates.
  { id: 'arteon', name: 'Volkswagen Arteon', variant: 'R-Line 2.0 TSI 4Motion', engine: '2.0L turbo petrol', box: 'dct', boxName: '7-speed DSG', hp: 276, hpRpm: 6500, nm: 350, nmFrom: 1700, nmTo: 5600, kg: 1600, sprint: 5.6, top: 250, tyre: { w: 245, a: 40, r: 19 }, awd: true, track: [1.587, 1.576], turn: 5.95, l: 4.862, w: 1.871, h: 1.45, wb: 2.837, body: 'fastback', paint: { name: 'Lapiz Blue Metallic', code: null, hex: '#16369c', metal: 0.45 }, gears: [3.4, 2.4, 1.6, 1.15, 0.88, 0.72, 0.6], final: 4.4, redline: 6800, turbo: 0.5, kickdown: 0.25, voice: { sub: 0.6, rasp: 0.45, intake: 0.6, bright: 1.1 }, cd: 0.29 },
  // The MC3 Saga on sale since November 2025, at the top of its three trims (paultan.org, carbase.my: 120 PS at 6,100 rpm, 150 Nm at 4,000 to 5,000 rpm, 1,085 kg, 175 km/h). Proton's 11.6 s is quoted for "the Saga" without
  // saying which gearbox; paultan.org timed the CVT at 12.6 s on a damp road. Turning radius from auto-data.net. Track widths are the 2022 car's, on the same wheelbase. Final drive and redline are estimates.
  { id: 'saga', name: 'Proton Saga', variant: '1.5 Premium', engine: '1.5L petrol', box: 'cvt', boxName: 'CVT', hp: 118, hpRpm: 6100, nm: 150, nmFrom: 4000, nmTo: 5000, kg: 1085, sprint: 11.6, top: 175, tyre: { w: 185, a: 55, r: 15 }, track: [1.462, 1.461], turn: 5.2, l: 4.39, w: 1.69, h: 1.525, wb: 2.465, cab: -0.1, body: 'sedan', paint: { name: 'Ruby Red', code: null, hex: '#9c1420', metal: 0.4 }, gears: CVT, final: 5.4, redline: 6500, hold: 0.75, voice: { sub: 0.35, rasp: 0.6, intake: 0.5, bright: 1.05 } },
];
/** Outside radius of a tyre in metres, from the size on its sidewall. */
export const tyreRadius = (t: CarSpec['tyre']) => (t.r * 25.4) / 2000 + (t.w * t.a) / 100000;
/** Engine torque (Nm): flat across the published peak band, then limited by published peak power. */
export function torque(c: CarSpec, rpm: number, hp = c.hp) {
  const cap = (hp * 745.7) / (Math.max(rpm, 300) * 0.10472), low = c.box === 'ev' ? 1 : Math.min(1, 0.52 + 0.48 * (rpm / Math.max(c.nmFrom, 1200)));
  // P = T·ω fixes two points of the curve: the torque plateau, and the torque that makes peak power at its revs. An engine falls from one to the other; it does not hold peak power all the way between.
  const fall = c.box !== 'ev' && rpm > c.nmTo && rpm < c.hpRpm ? c.nm + ((hp * 745.7) / (c.hpRpm * 0.10472) - c.nm) * ((rpm - c.nmTo) / (c.hpRpm - c.nmTo)) : Infinity;
  return Math.min(c.nm * low, cap, fall) * (rpm > c.hpRpm && c.box !== 'ev' ? 1 - (rpm - c.hpRpm) / 6000 : 1);
}

const chassisMade = new WeakMap<CarSpec, Chassis>();
/**
 * Makers do not publish chassis figures, so they are worked out from what is published, and each is an estimate unless a car overrides it from a road test.
 * mu: a wide, low-profile tyre grips harder, 0.92 to 1.05 across its width at its usual load; overrides are set so the car's measured skidpad figure comes out. stiff: and it answers sooner.
 * front: engine-over-front-wheels cars carry about 61% of their weight on the nose, hybrids a little less, rear-drive cars half. cg: 39% of the roof height, 32% with a battery in the floor
 * (from NHTSA's static stability factors, t/2h; the MX-5's is Car and Driver's measurement). yaw: Iz = 0.92·m·a·b, per kg. split: roll stiffness sits five points further forward than the weight,
 * which is what makes a road car push wide before it spins. sens: a tyre loses 15% of its grip coefficient for each doubling of load (pDy2/pDy1 of Pacejka's 205/60R15).
 * roll: 4 to 7 degrees of lean per g, more for a tall body.
 */
export function chassisOf(c: CarSpec): Chassis {
  let k = chassisMade.get(c); if (k) return k;
  const q = Math.min(1.1, Math.max(0, (c.tyre.w / c.tyre.a - 3.4) / 2.5)), tall = Math.max(0, c.h - 1.45), roll = 0.0125 - 0.005 * q + 0.012 * tall;
  k = { mu: 0.92 + 0.12 * q, stiff: 9.5 + 9.5 * q, front: c.rwd ? 0.5 : c.box === 'ev' ? 0.59 : 0.61, yaw: 0, rack: 4.1 + 1.1 * q, sens: 0.15, roll, pitch: roll * 0.74, cg: c.h * (c.box === 'ev' && !c.hybrid ? 0.32 : 0.39), split: 0, ...c.chassis };
  k.yaw ||= 0.92 * c.wb ** 2 * k.front * (1 - k.front); k.split ||= k.front + 0.05;
  chassisMade.set(c, k); return k;
}
/** Share of the engine's power that reaches the road, by gearbox and driven axle. Mid-range figures from the Bosch Automotive Handbook, not measured on these cars. A hybrid's engine power goes through a generator and the motor first, 0.87 of it. */
export const driveline = (c: CarSpec) => (c.box === 'ev' ? 0.96 : c.box === 'cvt' ? 0.87 : c.box === 'dct' ? 0.93 : 0.91) - (c.awd ? 0.03 : c.rwd ? 0.02 : 0);
