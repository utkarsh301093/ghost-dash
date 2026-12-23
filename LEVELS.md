# Building a Ghost Dash level

Ghost Dash is a one-tap 3D game. Boo, a pixel ghost, floats along +x through a real place; a tap gives a push up, gravity brings Boo down. The game is five separate chapters that can be played in any order, 55 seconds each. No chapter is "the last one", so none has a grand ending. To add a place, add its key to `src/levels/order.js` and make two files:

- `src/levels/<key>.rules.js`: pure logic, runs in Node, no three.js and no DOM.
- `src/levels/<key>.js`: the 3D world and the 3D obstacles.

Do not edit any other file, run git, install packages, or download anything. All art is made in code. If the shared code has a bug or lacks something you need, work around it in your file and mention it in your report. Read `src/kit.js` and `src/stage.js` before you start: they are short and are the real reference. The four finished levels are the working examples.

## Boo is the star
Player feedback on the first 3D version: "the elements are a little too much... how can you bring more focus to the character?" So, before anything else:
- **At any moment the eye should land on Boo first, the next obstacle second, the coffee third, the place last.** Squint at each picture to check.
- `src/focus.js` blurs, mutes and hazes everything with |z| > ~3 and everything more than ~25 m ahead. Don't fight it: use big, clear, recognisable shapes and calm colour areas back there, not lots of small bright things. Tune it with `env.focus` (1) and `env.haze` (a colour).
- **Fewer, clearer things.** Nothing within |z| < 3 except obstacles and the ground. No bright props on the near side. No decoration that moves at Boo's height near the path. At most 2 obstacles close enough to matter in one picture. Keep detail ON an obstacle quiet: one or two colours and at most one short label, not many.
- Keep a calm area behind Boo (around the left third of a wide picture, y 2 to 10): avoid white or busy walls there, since Boo is white and lilac.
- Weather is thinned automatically to about a third of `count`.

## Obstacles must explain themselves
Player feedback: "the challenges and what the problems are, like scope and exam, all of those are not very obvious". One idea per obstacle, told by its shape and movement and readable from 15 m on a phone; at most one short label in big plain letters; coral red (#E5484D) on the edges facing the gap and nowhere else. The hazard `name` is shown when Boo bumps it, so it should match the label.

## The world
Metres. +x is forward, y up, z sideways. **Boo flies at z = 0, y from 0.75 to 12, and is about 2 m wide.** Local x starts at 0 when the level starts and Boo travels about 368 m in the 55 seconds (5.4 m/s rising to 8). Build from **x = -40 to x = 470** so the road ahead never runs out; spread the landmarks people will recognise evenly from x = 0 to x = 220, one clear one at a time.

- **Corridor:** keep |z| < 2.6 clear of scenery between y = 0 and 13 (obstacles live there). Ground at y = 0.
- **The camera** is on the +z side, looking toward -z and forward. On wide screens it sits at about (x-6.6, 7.2, 15); on phones at (x-10.4, 8.2, 6.9) looking down the road. So the **far side (z from -4 to -400) is the stage**: near row, middle distance, backdrop, horizon. The **near side (z > 3)**: keep things under about 1.2 m tall for z between 3 and 22 near the path so nothing blocks the view of Boo (thin posts are fine if rare). Taller things at z > 24 are visible ahead on the right and should exist, or phones look at an empty field.
- Look straight down the road too: on a phone, 60% of the picture is what's ahead at x+20 to x+200 on BOTH sides.

## Level file
```js
export default {
  env: { sun:[x,y,z] (direction to the sun; put +z in it so the faces we see are lit), sunColor, sunPower (3-5), zenith, horizon, fog, fogDensity (.002-.012),
         clouds (0-1), cloudColor, skyLight (sky reflection and fill, .4-1), hemi:[sky, ground, power], exposure (1), saturation (.18), contrast (.12), wind (1), bloom (.7),
         weather:[{count, color, size, velocity:[x,y,z], flutter (0-1), streak (metres, for rain), alpha}] },
  build(kit) { ...; return function update(ctx) {} },   // the still world; update moves the living parts. ctx: {t, dt, x, y, lt, fx, still}
  hazards: { id: { variants: 1, create(kit, variant) -> Object3D, update(obj, o, ctx) } },   // objects are pooled: update must set every moving part from o and ctx, every frame
  cells: [create, create, create]   // for the reduced motion version: three still obstacles, each about 1.9 m tall, 2 m wide, centred on the origin
}
```
`ctx.fx.puff(x, y, z, size, colour, alpha)` draws a soft round puff for one frame (steam, dust, spray, mist). At most about 150 a frame. When `ctx.still` is true nothing may move: use a fixed pose.

Kit highlights: `kit.add(geometry, material, transform)` bakes still scenery; `kit.put(fn, transform)` places a group of pieces; `kit.scatter(geometry, material, transforms, {shadow})` for many copies (transforms may have `color`); `kit.group([[geometry, material, transform], ...])` for one moving thing; `kit.geo.*` box (with rounded edges), cyl, cone, ball, dome, lathe, extrude (with holes and bevel), arch, tube, gable, plane, floor, terrain; `kit.mat(name, colour, options)` with textured surfaces plaster concrete brick stone tiles wood bark asphalt paving grass dirt sand rock snow metal corrugated, plus flat, paint (glossy), glass, glow; `kit.foliage` + `kit.leafMat` for trees (put a dark lumpy ball inside big crowns so they read solid); `kit.water`; `kit.cloth` for flags; `kit.sign` and `kit.paint` (draw anything on a canvas: facades, posters, number plates, murals); `kit.rand`, `kit.range`, `kit.pick` (always these, never Math.random, so the place is the same every time). You may write your own three.js geometry and shader materials through `kit.THREE`.

## Rules file
```js
export default { key, name, at: 'in' | 'at', cells: ['Plural name', ×3],
  plan({rand, p, last, n}) -> hazard id,     // p: 0-1 through the level, last: previous id, n: how many so far. Shape the level here: teach, build up, finish with a set piece
  hazards: { id: { name: 'Plural name',      // shown as "<name> spilled the most coffee." and, capitalised, when it hits you
    make({rand, p, q, gap, lastY, speed}) -> o,   // gap: the opening to leave right now (5.1 shrinking to 3.8). Set o.w (length along x), o.y (height of the safe line when Boo arrives). Optional: o.variant, o.rest (more time after it, 1 = normal), o.cups: [[dx, y], ...] a trail of coffee showing the way
    pose(o, t),                               // optional: animate by setting fields. o.at is the moment Boo reaches o.x, so (o.at - t) is seconds to go. Must depend only on o and t
    shapes(o) -> [['b', x0, y0, x1, y1], ['c', x, y, r]],   // what hurts, in level x and y. Match what is drawn, slightly smaller
    force(o, x, y, t) -> upward push } } }    // optional: wind, updrafts. Gravity is 21, so 10-16 is strong; it must be clearly visible
```
The game sets o.x (its middle), o.at, o.id, o.key. o.y may be changed in pose; it is where the test bots and coffee aim. Shapes that move must be readable: the player should see what is coming at least 1.2 s before it matters.

## What "good" means here
A full, well detailed 3D world that knows when to be quiet:

1. **Recognisable at a glance** to someone who lives there: real landmarks with their real proportions, materials and colours; the right trees, vehicles, street furniture, signs, light and weather.
2. **Layers:** detailed near row, middle distance, backdrop, sky. No empty ground, no repeated identical buildings in a row, no bare boxes: buildings need windows with depth (inset glass, sills, frames), cornices, doors, awnings, roofs with clutter, base courses. Ground needs kerbs, markings, drains, paths, patches, leaves.
3. **Alive:** people (simple but well proportioned, doing something), vehicles, birds, flags, water, steam, trains. Moving things should mostly be in the far side's middle distance.
4. **Light:** a clear time of day with strong warm-cool contrast, not flat grey. Check that it isn't washed out or murky.
5. **Challenges:** 5 or 6 hazards that are each a different thing to do, not the same gap six times. Belong to the place, and keep the running joke: across the level there must be a surprise meeting, scope creep (something that grows) and Slack pings, each re-imagined for this place. Include at least one hazard that moves in a readable rhythm, one that uses `force`, one long one you have to thread (w of 10-20 m, with `cups` showing the line), and the hardest stretch in the last third. Obstacles need to be the most detailed things in the level and to stand out from the background (light or saturated against it, at |z| < 2).
6. **Tasteful:** no jokes about people, religion, accents or poverty. Real company logos and real people's names stay out (write generic signs); "Slack pings" as words is fine. UI words are plain English, no em dashes.

**Budget:** still world under 450,000 triangles (printed as `built`), under 260 draw calls in view (`calls`, includes shadows), buildMs under 2500, 55+ fps in `--play`. Reuse materials: each new material costs draw calls. Use `scatter` for repeats.

## Checking your work (do this many times)
The dev server is already running. Don't start or stop it.
- `node dev/shot.mjs <key> 2,6,10,14,18,22,26,29` and the same with `--phone`. Open the pictures in `shots/` and look hard at them.
- `node dev/shot.mjs <key> 8 --free "40,5,12:44,4,-10:45" --tag close --hide` to inspect something up close.
- `node dev/shot.mjs <key> --play` for the frame rate, with a bot playing.
- `node dev/fair.mjs <key>` must print `ok`: no dead ends, the careful bot under 2 bumps, "first try" lasting at least 20 s and finishing 5-25%, "decent" finishing 60-93%.
Look, criticise as if you were the person who rejected the last one, fix, look again. Expect at least five rounds. Both picture shapes matter equally.

## Dashes, special stretches and changing light

- **Dash.** A wall with a gold bolt (`wall()` in `src/more/rules.js`) puts an espresso in front of itself. Taking it makes the whole chapter run faster for `dashSeconds`, and Boo smashes through whatever it touches. The slot in the wall must still be passable without it, because `dev/fair.mjs` searches with dashes off. Gold bolts mean "a dash breaks this" and nothing else.
- **Special stretches.** `zones: [{ kind, from, to, name, say }]` in the rules file, `from` and `to` being 0-1 through the chapter. Kinds: `flip` (Boo floats up, a tap pushes down), `light` (slow fall, gentle taps), `fast`, `dark` and `fog` (you only see what's near Boo). One per chapter is plenty. `plan()` is told the current kind as `zone`. The game leaves a clear moment on both sides and shows the name and the line.
- **Changing light.** `env.later: { from, to, ...the same settings as env }` fades to a second look between those two x positions, with its own `weather`.
- **Shared pieces.** `src/more/rules.js` has obstacles several chapters can use, `src/more/props.js` their looks, `src/more/places.js` the last stretch of each chapter, `src/more/parts.js` the shape helpers.
- `node dev/tour.mjs [key]` lists which obstacle comes where. `node dev/fps.mjs` measures the frame rate in the last stretch of every chapter (run it alone).
