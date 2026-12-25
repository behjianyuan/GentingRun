import type { Object3D } from 'three';
import type { CarSpec } from '../cars';
import type { Cockpit } from '../cockpit';
import type { Look } from '../more';
import type { Face, Make } from '../screens';
import * as alphard from './alphard';
import * as innova from './innova';
import * as myvi from './myvi';
import * as vellfire from './vellfire';

/** A car whose whole look is in one file: its body, its cockpit and what its two displays show. */
export interface Drawn {
  look: Look; cockpit: Partial<Cockpit>; cluster: Make; centre: Face;
  /** Seats of its own in place of the usual two and a bench: x is where the front seats stand, base how high they sit. */
  seats?: (s: CarSpec, x: number, base: number) => Object3D[];
}
export const DRAWN: Record<string, Drawn> = { innova, alphard, vellfire, myvi };
/** One part of every car here, by car. */
export const drawnParts = <K extends 'cockpit' | 'cluster' | 'centre'>(k: K) => Object.fromEntries(Object.entries(DRAWN).map(([id, d]) => [id, d[k]])) as Record<string, Drawn[K]>;
