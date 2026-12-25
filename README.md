# Genting Run

A browser driving game on the real road from Plaza Tol Gombak up the Karak highway to Genting Sempah (17 km), then through Gohtong Jaya to Genting Highlands: about 18 km more, finishing just over 1,000 m higher than it starts, built from open map and elevation data.

**[Play it in your browser](https://behjianyuan.github.io/GentingRun/)**

![First World Hotel in the game](docs/first-world-hotel.jpg)

![The toll at Genting Highlands Entry](docs/toll.jpg)

![Morning, day, evening and night](docs/times-of-day.jpg)

## Cars

All 33 are on the menu's All cars button.

- Proton S70, 1.5T i-GT
- Honda Civic, 1.5L T RS
- Honda Civic, 2.0L e:HEV RS
- Mazda 3, 1.5L Sedan
- Mazda 3, 1.5L Hatchback
- Mazda 3, 2.0L Sedan
- Mazda 3, 2.0L Hatchback
- Honda City, 1.5L RS
- Toyota Vios, 1.5L G
- Nissan Almera, 1.0L T
- Honda HR-V, 1.5L e:HEV RS
- Proton X70, 1.5TD Premium
- BMW 330i, M Sport
- Tesla Model 3, Performance AWD
- Tesla Model Y, L Premium AWD
- Perodua Ativa, 1.0L Turbo AV
- Mazda CX-3, 2.0 High
- Mazda CX-5, 2.5T High AWD
- Jetour T1, 2.0T XWD
- Jetour T2, 2.0TD XWD
- Jetour T2, i-DM PHEV
- Proton X50, 1.5 TGDi Flagship
- Mazda MX-5, RF 2.0 Auto
- Honda Civic Type R, FL5 6MT
- Toyota GR Yaris, 1.6T 8AT
- Toyota GR Supra, 3.0 Track Edition
- Volkswagen Arteon, R-Line 2.0 TSI 4Motion
- Proton Saga, 1.5 Premium
- Mercedes-AMG F1, W17 E Performance (2026)
- Toyota Innova Zenix, 2.0 HEV
- Toyota Alphard, 2.4T Executive Lounge
- Toyota Vellfire, 2.5 HEV Executive Lounge
- Perodua Myvi, 1.5 AV

## Play locally

```
npm install
npm run dev
```

| | PC | Phone |
|---|---|---|
| Accelerate | W or Up | Gas, right side |
| Brake, then reverse | S or Down | Brake, right side |
| Steer | A, D or Left, Right | Arrow buttons, left side |

Drive either road, either way. The divider opens about every 600 m for crossing over or turning round, and the two roads join at the top and bottom, so the drive never has to end. The toll is on the way up only. On the driving screen, Restart and New drive ask before throwing the drive away, and Change car swaps the car where it stands (that drive then sets no best time), and Cockpit moves the view to the driver's seat, then reads Outside to go back; the drive holds still while a popup is open. C does the same as the Cockpit button, G switches a car with gears to manual shifting (E up, Q down; keyboard only), R puts the car back on the road, M mutes, Esc returns to the menu. Each car has its own cockpit there (`src/cockpit.ts`): steering wheel, instruments, centre screen, dashboard trim, vents, console and gear selector follow photographs of the Malaysian right-hand-drive model, and the wheel turns as you steer. The dashboard itself is shaped car by car from a side outline in each entry: tiered or flat, an arched, visor or box hood over the instruments or none, a centre stack that runs down to the console, the Jetours upright and the Teslas a thin plank. The instruments and the centre screen are drawn in each maker's own style from the same photographs (`src/screens.ts`): Tesla's speed and car beside the map, BMW's angular half-rings and tiled menu, Mazda's ringed dials and plain list, Honda's tiles and the Type R's bar of revs, the Supra's single rev counter, and so on. Needles are live wherever the real car has them, the speed is shown in figures wherever the real car shows it that way, and each cabin also has its maker's initial on the wheel, wheel switches, stalks, heating controls, a rear-view mirror, door cards, cupholders and an armrest. Five cars go further (`src/flagship.ts`): the Civic Type R's red bucket seats, red belts, aluminium shifter surround and numbered plate; the GR Supra's knee pads, carbon console and one-piece seats; the BMW 330i's console island, M wheel and sports seats; and the Teslas' sliding console lids, phone pads, rear screen and the line of light running from the dashboard into the doors, with six white seats in the long Model Y.

## How it works

- `tools/` turns OpenStreetMap roads and buildings plus open elevation tiles into `public/data`. To rebuild: `node tools/fetch-osm.mjs`, `node tools/fetch-elevation.mjs`, `npm run data`.
- `src/car.ts` is the physics: tyre slip, weight transfer, hill gravity and three gearbox types. `src/cars.ts` holds the 33 cars; `src/picker.ts` is the All cars dialog that lists them in groups.
- `src/body.ts` builds the smooth car bodies and wheels; `src/mazda3.ts`, `src/city.ts`, `src/civic.ts`, `src/vios.ts`, `src/almera.ts`, `src/s70.ts`, `src/hrv.ts`, `src/x70.ts` and `src/bmw330.ts` hold each shape and its paintwork.
- `src/looks/` holds the five newest cars, one file each: body, cockpit and displays. The Formula 1 car builds its whole model there, as an open-wheeled single-seater fits none of the shared bodies. In `src/cars.ts` it is the only car with `aero`: its wings add grip with the square of speed and lie flat on straights.
- `src/cabin.ts` adds depth to every car: the cabin behind see-through glass, the soft shadow under it and the brakes behind the spokes. `flanks()` in `src/body.ts` presses a shoulder, a door hollow, arch lips and a rear haunch into every body. Tail lamps are set back into the body under a smoked lens: `lamp()` in `src/body.ts` cuts the outline and puts the painted lamp on the floor of the recess. Raised light bars and rings stand on that floor (`bar()` and `ring()`), following each car's painted light line.
- `src/network.ts` joins the roads into a loop and picks where the divider opens; `src/breaks.ts` draws the gaps, hatching and posts.
- `src/world.ts` builds terrain, road, forest and buildings, streaming detail around the car.
- `src/best.ts` keeps your quickest run for each car and start on the device (reaching the top, or the bottom on the way down) and replays it as a see-through ghost car to chase.
- `src/rain.ts` is the weather choice: Mist thickens the mountain's own mist, Rain adds streaks that follow the camera, a hiss, and a wet road with 78% of the dry grip (`Car.grip`).
- `src/roadside.ts` draws the road edges seen in Street View: stone toe walls with painted kerbs under the cut slopes, chevron barriers, parapets, hedge planters, the lay-by and the covered walkway near the top.
- `npm test` drives every car up the whole route and compares it with published figures.

## Accuracy

- Power, torque, weight, 0-100 km/h and top speed are published figures from paultan.org, carbase.my and zigwheels.my (December 2026). Anything not published there is labelled so in the game.
- Length, width, height, wheelbase, weight, tyre size and turning radius are Malaysian figures; Mazda sizes and weights come from a Malaysian spec sheet dated 22 October 2025. Mazda and Almera wheel track, and the Mazda gearing, are from other markets. No maker publishes CVT ratios, so those are assumptions tuned to the published performance.
- All thirteen car bodies are shaped by eye from photographs, to the published length, width, height and wheelbase. The back of the S70 is a guess, as its photographs show only the front and side, and the Almera was drawn without a side-on view. The X70 was drawn without a side-on view. Its track widths, those of the 330i, the 330i's turning radius and the gear ratios of both are estimates, as the Malaysian spec sheets leave them out. The Mazda 3's grille, lamps and trim are separate parts drawn from close-up photographs (`src/mazdaFront.ts`); the back of the hatchback is a guess.
- First World Hotel (`src/firstWorld.ts`) uses the mapped outlines of its two towers, with colours, lift shafts and plaza roof from photographs. Its height and the exact roof layout are estimates, and the older photographs may not match the plaza roof today.
- Every car handles according to its specs (`chassisOf()` in `src/cars.ts`): grip, tyre response, weight split, steering speed and body roll are worked out from tyre size, body height, wheelbase and drivetrain. Makers publish none of these, so the results are estimates. Turbo lag, how much the hybrids' batteries add and the speed at which their engines take over, kickdown pauses and engine voices are estimates too, as are the Mazda 0-100 km/h times (about 12.3 s for the 1.5L, 9.4 s for the 2.0L). The cabin is generic, not each car's own.
- The Formula 1 car's power, weight, size and tyres are Mercedes' and the 2026 rules' figures; its torque, gearing, downforce, drag, 0-100 km/h and top speed are estimates.
- Gear ratios, redlines and drivetrain losses are estimates, tuned to match the published performance.
- Paint names and codes are the makers'. On-screen colours are visual matches, because makers do not publish RGB values.
- The divider breaks follow photographs in style, but their positions are chosen for straight, level road rather than surveyed.
- The toll is at its mapped position and charges the car rate of RM5, in force since 28 May 2026. The plaza is modelled on a photograph and laid out by eye from a satellite view; eight lanes is an estimate.
- The entrance sign, guard house, billboards, dividers, corner pavilion, Genting Permai shops and castle guard posts are modelled on photographs. The Yu Feng Shun Ling Gong temple comes from a satellite view only, so its walls and heights are guesses; the phone-mast bend, LED screen and SkyWorlds hoarding (`src/bends.ts`) come from street photographs. The Premium Outlets bend (`src/outlets.ts`) and the Awana SkyWay (`src/skyway.ts`) come from street photographs; the building's outline and depth, most tower positions and the exact cable route are estimates, and shop names there are generic. Billboard artwork and shop names are invented, and most tower heights are estimates.
- The roadside follows Google Street View (imagery dated May 2024), checked about every 400 m on the way up and every 450 m on the separate downhill road near the top. From Street View: steel rails only on the valley side; stone toe walls with black-and-white kerbs under fern-covered cut slopes; chevron concrete barriers on the outside of the upper hairpins; concrete parapets over the drops; pines above about 900 m; the lay-by with water barriers 5.2 km up; yellow rumble bars 3.6 km and 10 km up; hedge planters 17.2 km up; the covered walkway on piers 16.8 km up.
- Still guesses on the roadside: where exactly each toe wall, chevron barrier and parapet starts and ends is worked out from the terrain and the bends (`edgeKinds()` in `src/roadside.ts`), with only the spots in `SEEN` placed by hand; the walkway's line, height and length; pine positions. The lay-by is drawn but cannot be driven into. Above Gohtong Jaya the real road is mostly one carriageway with a double white line, while the game keeps two carriageways. The painted hotel fronts, ornate lamps and kerbed island at the very top are not drawn. The downhill road below the split was not checked separately.
- The top follows the real one-way ring from OpenStreetMap: from the junction by Highlands Hotel up the west side, across the top past First World and down the east side to the roundabout where the downhill road starts. The climb finishes outside First World. Seen in Street View (May 2024, with 2021 and 2022 frames on the east side) and drawn: the rubble wall and black-and-yellow kerb on the outside of the ring, the open car park behind First World and the bus terminal. The parked cars and coaches are boxes and their numbers are made up; the guard booth, the pergola by the terminal and the red fence between the towers are not drawn.
- The Karak highway between Plaza Tol Gombak and Exit 803A is real in line and height (OpenStreetMap and the elevation tiles), both carriageways. Three things are not: the road is two lanes wide where the real one has three, the U-turn in front of the toll plaza is invented (the real plaza has none), and the plaza canopy is a guess at size and colour from one distant Street View frame. The concrete wall down the middle was seen in Street View (2021 and 2022); the left edge is placed by rule from the hillside. Nothing is built east of Exit 803A, so the highway cannot be followed past it, and the Gombak toll is not charged because the road turns back before the booths.
- The downhill road now ends on the real ramp to the KL-bound highway. Its last 2.3 km used to run round the loop east of the Genting Sempah junction back to the start of the climb; to climb again, turn round at an opening in the divider or at Gombak.
- Slow-down bars are painted and felt on both roads: yellow before each sharp bend, red before each hairpin, on the side traffic arrives from (`bendBars()` in `src/rumble.ts`). Only the yellow sets 3.6 km and 10 km up and the red approach to Gohtong Jaya were seen in Street View; the rest are placed by rule from the road's curvature, so their positions and the red-or-yellow choice are guesses.
- Where the two roads part, 13.2 km up, the real road has a short link that lets downhill traffic turn back up. The game stands in for it with a divider opening on the last straight before the hairpin, about 60 m short of the real link, and it can be crossed either way.
- Street View still shows a roundabout where the toll plaza now stands, so the plaza was left as it is and checked against current photographs (Wikimedia Commons, April 2026, and news photographs) instead.
- Traffic is simulated, not live. Vehicles keep a safe gap, slow for bends, overtake on the right, pick a toll lane and pay. The Light, Normal and Busy levels are estimates, not counts.
- At night each lamp near the car is a real light with its own shadow, so shadows shorten, darken and swap from lamp to lamp. Lamp positions are evenly spaced every 32 m, not surveyed.
- Building footprints are real. Many heights, and all façades, are approximations.

## Credits

Road and building data © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). Elevation from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Car names belong to their makers, who are not affiliated with this project.

## The thirteen newer cars

Tesla Model 3 Performance and Model Y L Premium, Perodua Ativa AV, Mazda CX-3, CX-5 2.5T and MX-5 RF, Jetour T1, T2 and T2 i-DM, Proton X50 Flagship, Honda Civic Type R, Toyota GR Yaris and GR Supra, each at the top specification sold in Malaysia (`src/cars.ts`). Power, torque, weight, tyres, size and turning radius are the published figures; what the sheets do not give is estimated and marked in the comment above them. `awd` splits the drive between both axles, a battery car has one gear and a faint motor whine, and the T2 i-DM runs on the hybrid model (motor first, engine joining as speed builds) with a large battery. The Type R is a manual in life; here it changes gear for you.

`src/more.ts` builds each body on one of three hand-built bodies (Civic, HR-V, X70) and paints each car's own face, tail lamps and launch colour on it. All have a silhouette drawn by hand from photographs (`cuts` in `src/more.ts`: the centre line, belt line and width at every row), their own side glass and doors, and the cabin set where the real one is; only each row's cross-section is still the donor's. The Civic Type R is drawn as a liftback and keeps the Civic's own face and tail lamps (`faceOnly`).
