# Body templates: API and numbers

## Files
`registry.json` (index) -> `assets/<category>/<id>.svg` (drawing) + `<id>.json` (metadata). Units: 700 = 1 metre, so all bodies are already in true relative size. Left/right = as seen in the picture.

| Metadata | Meaning |
|---|---|
| `neckAnchor`, `headScale`, `zIndex` | the head socket. Chin lands about 20 units above the anchor |
| `relativeHeight`, `measuredHeight` | 1.0 = 1260 units = 1.8 m; the validator compares both |
| `poses` | named poses (`supportedPoses` in the registry): `pose: 'arms-up'` |
| `handGripAnchor` | props of the frontier pack: point that sits in the fist |
| `layers` | top-level groups with paint order; `optional: true` = hidden by default |
| `joints` | pivot of every group that may turn: `leftArm > leftForearm > leftHand`, `legs > leftLeg > leftShin`, horse `frontNearLeg > frontNearLegLower`, ... |
| `hands` | `relaxed`, `grip`, `open` for each hand, and the grip point |
| `palette` | colour slots, each `base` + `shadow` |

## In a film
```js
const ASSETS = ['noble-pear', 'head-round', 'prop-goblet'];          // render.mjs loads these files
drawBody(g, 'noble-pear', {                                          // g already moved and scaled; feet at meta.ground.y
  head: 'head-round',                                                // or fn(g): paint any face in the 400x480 box
  palette: { primary: '#3F7F74' }, headPalette: { hair: '#2B2230' }, // skin follows the body by itself
  cloak: true, show: ['shirt_optional'], hide: [],
  pose: { ...gait.idle(t), rightForearm: 60 }, hands: { left: 'open' },
  props: [{ id: 'prop-goblet', hand: 'right', angle: 120 }],
  mouth: 'open', blink: false, headRotation: -4, headPose: { browLeft: 12, browRight: -12, pupilLeft: { x: 6 } } });
const king = bodyCard('noble-pear', { head: 'head-round' }, 900); layer.add(king.mesh); // each frame: king.redraw({ pose })
```
Static picture without a film: `node tools/compose.mjs spec.json out.svg` (same keys, plus `body`; a list gives a line-up).

## Contract v2 (CSS variables, rim, partial drawing)
- Every colour is `var(--name, default)`; names are in `colorTokens`. Ink is a fixed `#141414`.
- Every joint group has `data-pivot` and the same `transform-origin`, so CSS `transform: rotate()` works without extra numbers.
- `rim: '#FFB066'` lights the hard rim paths (off by default). `only: ['frontLegs']` draws just those groups, for paws in front of a victim.
- Head built in for `contract: 'animal-anatomy'`: `head`, `jaw` (negative/positive few degrees = roar), `frontNear`, `frontFar`.
- `campfire-stylized`: `frame: t * 12` drives the loop.
- Standalone SVG with a head: `node tools/mount-head.mjs rugged-fur-trapper head-trapper out.svg --outfit-primary=#3E6FC4 --outfit-primary-shadow=#2A4685`.

## Pose signs (degrees, clockwise is positive)
- picture-right arm: negative lifts it outwards, `rightForearm` negative bends it up. Picture-left arm: the same with positive numbers.
- keep the upper arm within 60 degrees and let the forearm do the rest; beyond that the sleeve seam shows.
- angry brows `browLeft: +12, browRight: -12`; worried is the opposite.
- a prop keeps its angle inside the hand. When arm + forearm + hand turn by A, give `angle: wanted - A`.
- talking: switch `mouth` between `neutral` and `open` every 2-3 frames; blink 3 frames every 2-4 s.
- fire: `frame: t * 12`; smoke puffs `smoke.p0..p3`: move up 260, scale .7 to 1.4, fade the last 20%.

## Side view
Ids end in `-side`, facing right. `rightArm`, `rightLeg` = near side; `leftArm`, `leftLeg` = far side, painted in the shadow tone. Negative degrees swing a limb forward, `rightShin` positive bends the knee back.
```js
const u = t * .9, k = 1;                              // u = step cycles; k = stride: 1 normal, .6 old, .5 long robe
const L = M.ground.y - M.joints.rightLeg.y;            // leg length in units
x = x0 + u * 4 * L * Math.sin(25 * k * Math.PI / 180) * .86 * scale;   // travel that matches the feet
g.translate(0, gait.bobSide(u, k) * L / 500);          // keeps the feet on the ground
drawBody(g, 'gaunt-elder-side', { head: 'head-elder-side', pose: gait.walkSide(u, k) });
```
Running: `gait.runSide(u)` at about 2 cycles per second. Full code: `examples/body-side/film.js`.

## Proportions of the seven original bodies
Heads tall = body height / head height. The reference column was read by eye off contact sheets; the template column is measured. The templates are new drawings, not tracings.

| Archetype | What the reference videos do with this type | Template: heads tall / full width in heads |
|---|---|---|
| hero-muscular | shoulders 3-5 heads wide, waist half of that, short legs, small square head | 6.5 / 3.8 |
| brute-colossal | body almost as wide as tall, head sinks in front of the shoulders, thick forearms | 5.6 / 5.7 |
| noble-pear | narrow shoulders, robe to the floor, mass below the elbows | 5.4 / 3.1 |
| noble-tall | long neck, flat shoulders, skirt as the largest shape | 7.7 / 3.3 |
| gaunt-elder | thin arms and neck, cloth hangs straight | 5.9 / 2.4 |
| youth-petite | big head, big eyes, thin neck | 3.9 / 1.5 |
| knight-armored | rows of simple rounded plates, no small detail | 6.7 / 4.2 |

Horse and knight also appear in the references. `quadruped-generic`, `bird-generic`, fire and plants were extrapolated with the same line and shadow rules.
