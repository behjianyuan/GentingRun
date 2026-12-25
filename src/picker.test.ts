import { expect, test } from 'vitest';
import { CARS } from './cars';
import { kindOf, KINDS } from './picker';

test('every car has a group, and no group is empty', () => {
  const of = (id: string) => KINDS[kindOf(CARS.find((c) => c.id === id)!)];
  expect(KINDS.map((_, n) => CARS.filter((c) => kindOf(c) === n).length).every((n) => n > 0)).toBe(true);
  expect([of('tesla-y'), of('jetour-t2-phev'), of('x70'), of('supra'), of('civic-rs'), of('bmw330i'), of('arteon'), of('saga'), of('myvi'), of('innova'), of('alphard'), of('vellfire'), of('f1-w17')]).toEqual(['Electric', 'SUVs', 'SUVs', 'Sports cars', 'Sedans and hatchbacks', 'Sports cars', 'Sports cars', 'Sedans and hatchbacks', 'Sedans and hatchbacks', 'MPVs', 'MPVs', 'MPVs', 'Race cars']);
});
