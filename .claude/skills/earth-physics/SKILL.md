---
name: earth-physics
description: Make or change any movement in Genting Run (src/car.ts, src/cars.ts) so it follows real vehicle physics. Use when adding a car, changing how cars accelerate, brake, steer, grip, coast or collide, or when a physics test fails. Covers the method, the equations already in the code, what is calibrated and why, and the mistakes made the first time.
---

# Earth physics for Genting Run

The owner's rule: every movement follows real physics. Research the governing equation, implement that equation, then check the result against measurements of the real car. One physics model (`Car.step` in `src/car.ts`), per-car numbers in `CARS` and `chassisOf()` in `src/cars.ts`.

## Method (in this order)

1. **Measure first.** Copy `measure.harness.ts.txt` from this folder to `src/zz.measure.test.ts`, run `OUT=before.csv npx vitest run src/zz.measure.test.ts`, keep the CSV. It prints, per car: 0-100, top speed, quarter mile and trap speed, 100-0 braking distance, coast-down g, skidpad g, right-angle turn width at 80 km/h. Delete the file before committing.
2. **Find the equation and a real number to check it against** (table below). A formula with no real-world figure to test against is not finished.
3. **Change one mechanism at a time**, re-run the harness, compare with the CSV. Then `npx tsc --noEmit && npx vitest run && npx vite build`.
4. **Put the equation and its source in a comment next to the code.** Mark anything not measured on that car as an estimate. Mark a deliberate shortcut with `// ponytail:` and say what its ceiling is.
5. **If a real equation makes a test threshold wrong, change the threshold and say why in the test.** Do not bend the physics to keep an old number.

## What the code uses now

| Motion | Equation | Source |
|---|---|---|
| Air drag | F = ½ρ·Cd·A·v², ρ from ISA: 1.225(1 − 2.25577e-5 h)^4.25588 | Gillespie ch. 4; ICAO standard atmosphere |
| Rolling resistance | f = 0.0136 + 0.4e-7 V² (V km/h) | Wong, Theory of Ground Vehicles ch. 1 |
| Driveline | efficiency by gearbox and driven axle (`driveline()`) | Bosch Automotive Handbook ranges |
| Rotating inertia | wheels 4·I/r² as added mass; engine I·N²/r² taken off the drive force while the clutch is locked | Gillespie ch. 2 mass factor, written out |
| Engine torque | flat across the published band, straight line down to the torque that makes peak power, P = T·ω | maker figures |
| Altitude | unblown engines: SAE J1349 correction; turbos lose a third as much; battery cars nothing | SAE J1349 |
| Engine braking | motored friction 0.97 + 0.15n + 0.05n² bar + 0.7 bar pumping, T = p·Vd/4π | Heywood eq. 13.6 |
| Launch | engine revs up at dω/dt = T/I; converter or launch clutch takes torque ∝ N²; converter multiplies up to 1.9× at stall | Gillespie ch. 2 |
| Load transfer | along: ΔFz = m·ax·h/L; across, per axle: share · m·ay·h/track | Gillespie ch. 1 and 6 |
| Tyre | Fy = D sin(1.35 atan(Bα)) in a friction ellipse; μ falls 15% per doubling of load; μx = 1.2 μy | Pacejka, Tyre and Vehicle Dynamics |
| Brakes | pedal can exceed grip; ABS holds 0.9 of peak; force split follows axle load (EBD) | UN R13-H |
| ESC target | r = v·δ / (L(1 + v²/vch²)), within μg/v | van Zanten, SAE 950759 |
| Braking in a bend | brake share of grip κ/√(κ² + tan²α) with ABS slip κ = 0.12; rear brakes select-low (twice the inside wheel's grip); ESC also limits sideslip | Pacejka ch. 4 combined slip; ABS slip 10-20% |
| Yaw inertia | Iz = 0.92·m·a·b | dynamic-index rule (Milliken) |
| CG height | 0.39 × roof height; 0.32 with a floor battery | NHTSA static stability factor t/2h |

## Real figures a car should land in

- 100-0 km/h: 34-44 m family cars, 30-36 m sports cars.
- Skidpad: 0.70-0.85 g economy tyres or tall bodies, 0.85-0.95 g sporty saloons, 1.0-1.1 g sports cars.
- Coasting at 100 km/h out of gear: 0.025-0.05 g.
- 0-100 within 0.5 s of the published time **from a timed start** (brake and throttle held for a second first, as makers and magazines launch).
- American magazine times leave out the first foot of travel, about 0.3 s. Maker times for Teslas do too.

## Adding a car

1. Published figures go in the `CARS` entry. Add `cd` if the maker publishes it. Nobody publishes frontal area: leave `area` out.
2. If a road test gives a skidpad figure, set `chassis: { mu }` so the harness reproduces it (the skidpad result is about 0.9 × mu). If it gives weight distribution, set `chassis: { front }`.
3. Run the harness. If 0-100 is **faster** than published by more than 0.3 s, set `hold` (torque share in gears 1-2, or the low half of a CVT) until it matches. If it is **slower**, check power, weight, gear ratios and tyre grip before touching anything else; there is no knob that adds power.
4. Check top speed without help: if the car cannot reach its published top speed, the published figure or the Cd is wrong (the HR-V's "200 km/h" was; Honda says 170).

## Cars with wings (the F1 car)

- `aero: { cl, cd }`: `cl` is Cl·A in m² (downforce ½ρ·Cl·A·v², wings closed), `cd` is the drag area Cd·A with wings closed. The spec's own `cd` × area is the drag with wings open.
- Downforce adds to tyre load, not to mass: grip, brake force and rolling resistance use `load`; inertia and weight transfer use mass.
- A racing car's published weight includes the driver, so no 75 kg is added (`laden()`).
- Its brakes need `pedal` above the 1.5 default, or brake force, not grip, limits it at speed.
- Road-car reality checks (100-0 in 30-44 m, skidpad under 1.15 g) do not apply; the F1 test has its own (about 65 m from 200 km/h, 2.6 g at 200 km/h).
- A hybrid whose engine drives through the gears (F1, `box` not `'ev'`) loses only gearbox efficiency; an e-CVT hybrid's engine power goes through generator and motor, 0.87.

## Mistakes made the first time, and what to do instead

- **One grip number for everything.** `mu` used to be both the cornering and the braking coefficient, so either the skidpad or the stopping distance had to be wrong (it was the stopping distance: 65 m). A tyre grips about 1.2 times harder along than across, and the skidpad figure sits about 10% below the tyre's own coefficient because of load transfer. Keep the two apart.
- **Fudges that hide in a physical-sounding name.** `eff` was called drivetrain efficiency but ranged from 0.57 to 0.95 to make 0-100 times fit. If a number must be calibrated, name it for what it is (`hold`) and say so in its comment.
- **Replacing a hack without the physics it stood for.** Removing the made-up 0.6 launch factor and adding converter torque multiplication alone made petrol automatics leap off the line and hid all turbo lag. The missing piece was the engine having to rev up first (T/I) and the converter taking torque ∝ N². Ask what real effect a hack was imitating before deleting it.
- **Measuring the wrong thing.** Peak `ay` on a ring read 1.40 g for a car with 1.12 grip, because it caught a momentary slide. Measure the skidpad as speed²/radius while the car holds its line.
- **Testing from an unsettled state.** The kickdown test flicked the pedal between two settings; the gearbox never settled into its cruising gear. Hold speed with a steady foot before testing a response.
- **A line comment in a one-line test.** `// note` in the middle of a dense one-line test body commented out the rest of the line, and every car "failed". Use `/* */` inside a line.
- **Trusting one published number.** Malaysian listings give the CX-5 2.5T 8.8 s; American tests measure about 6.6 s. Where sources disagree, say so in the car's comment and in the report.
- **Research agents come back thin.** Textbooks and Car and Driver are paywalled or blocked to tools; expect half the figures to be "not found" and several to be second-hand. Ask for sources with each number and treat "unverified" as an estimate.
- **Starting a test from a state no car is ever in.** Setting a car down mid-bend at full speed with its wheels straight made even the F1 car run 3.5 m wide (into the barrier, which then hid how wide). Enter below the target speed and build up, and remember the barrier clamps `lat` near 3.5 m.
- **One slow or stuck scenario starves the other test files** and shows up as a timeout somewhere unrelated. Fix the failing test first, then re-run before chasing the timeout.
- **Giving one force priority over another.** Braking kept nine tenths of the grip whatever the tyre's slip angle, so brake plus full lock slid the car up to 60 degrees sideways. A tyre's force points against the way its tread slides: under ABS at slip κ the braking share is κ/√(κ² + tan²α). When two demands share one tyre, split by the slip vector, never by priority.
- **Stability control that watches yaw rate only.** A proportional yaw-rate controller settles with a small leftover yaw rate, and the slip angle integrates up over seconds. Real ESC also holds the sideslip angle; the target yaw rate here turns the car back along its path once the rear tyres are past their peak.
- **Reading geometry as a slide.** On full lock at walking pace the car's middle travels about 20 degrees off its heading by geometry (atan(b/R)). Judge sliding by the rear axle's slip angle, or ignore body slip below 25 km/h.
- **Scratch tests in `src/`** are picked up by `npx vitest run`. Name them `zz.*.test.ts` and delete them before committing.
- **Long silences.** Say in a line what you are doing every few steps.

## Still not real physics (known, on purpose)

- `hold` and the CVT rev schedule are calibrations against the stopwatch.
- `maxLock`, `tail` and the steering rate are a driver model for on/off keys: the road wheels move faster than hands could.
- Frontal area (0.81 × width × height), wheel and engine inertia, roll-stiffness split, CG height and tyre stiffness are typical values, not these cars' own.
- Regen braking is a fixed deceleration, not a motor map. No aerodynamic lift. Body roll and pitch are steady-state gradients, not a sprung mass. Barrier impacts use a restitution of 0.15 and friction of about 0.4 without a measured source.
