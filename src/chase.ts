import { clamp } from './path';

/**
 * Where the outside camera sits: `d` metres behind the middle of the car and `up` above the road, looking at a point `ahead` in front and `y` up.
 * The distance runs from the car's tail and grows with the camera's height, so the foot of any car's tail lands at the same place on screen, clear of the labels below it, however long or tall the car is.
 */
export const chase = (l: number, h: number, aspect: number, v = 0, ax = 0) => {
  const up = 1.33 + h / 2, tall = Math.max(0, 1.1 - aspect); // an upright phone: further back to fit the width, and looking lower, which lifts the car above the dials and pads
  return { d: l / 2 + up * 1.85 + tall * 4 + v * 0.045 + clamp(ax * 0.06, -0.6, 0.6), up, ahead: 7, y: 1.05 - tall * 3, fov: 60 + v * 0.42 }; // the pull of braking stops at 1 g, or the Formula 1 car would stop with the camera in its wing
};
