# Real 3D characters in the ink look (`engine/ink3d.js`, `engine/parts3d.js`, `engine/cast3d.js`)

Use this when the camera must go **round** a character, over the head, or from a wide shot into a face without a cut. The templates in `assets/` are flat drawings: they only have the angles that were drawn. Here every character has volume, bones and fur; only code, no model files, no paid tools.

Examples: `examples/grizzly-attack-3d/` (one unbroken camera path, 8.2 s) and `examples/turnaround-3d/` (test sheet, 360 degrees).

## Which engine
| Shot | Take |
|---|---|
| orbit, climb over the head, dive to a detail, fight with body contact, slow motion | **3D** |
| crowd, soldiers, full street | `crowd3d` (`SKILL.md`, section "Crowds and vehicles") |
| many different named people, quick story with cuts | flat templates (`bodies.js`, `multiplane.js`) - much less work per character |
| both | separate shots, joined by a hidden cut |

## How a frame is made
1. **Shape**: `sd.ell`, `sd.cap`, `sd.add`, `sd.cut` describe a body as soft blobs; `nets()` turns that into one smooth mesh.
2. **Bones**: `new Rig({ bone: [parent, joint, tip, radius] })`; every mesh point follows the nearest bones.
3. **Surface**: 2 tones with an uneven edge, hard warm rim, sun shadow. `fur()` plants blades and thin ink strokes, `decal` puts drawn lines, dirt and wounds on the skin.
4. **Ink**: outlines where the part number (`id`) or the depth jumps. id 1-19 gets ink, 20 and up (ground, hills) does not.
5. **Lens**: blur by distance, sun glow and beams, true motion blur from sub-frames, then bloom and paper grain.

## Film skeleton
```js
const INK = '#141414', DURATION = 5; let M, F;
async function build() { Ink3.init(); F = sunsetField(); M = man3d(); }
function pose(t) { M.rest(); M.turn('head', -.2, .3, 0); M.reach('upL', 'loL', 'handL', new V3(.3, 1.2, .4), new V3(1, -.3, 0)); }
function cam(t) { return { pos: [Math.sin(t) * 4, 1.4, Math.cos(t) * 4], at: [0, 1, 0], fov: 30, focus: 4, bg: 12, lw: 1.8 }; }
function drawFrame(t) { Ink3.frame(t, cam, pose, 2, .5); caption(Stage.g, window.CHUNKS, t); }
```
Metres, y up. The man (1.85 m) looks to +z, the bear (4.1 m) to +x.

| Call | Does |
|---|---|
| `man3d()` | `.stage(0/1/2)` clean, fresh wound, blood run; `.look(x, y)`, `.blink(k)`, `.fist('L', amount, spread)`, `.handTo('L', fingers, palm)` |
| `hat3d()`, `bear3d()`, `farBear3d(size)` | own rigs; bear jaw opens with `turn('jaw', 0, 0, -.68)`; colours via `bear3d({ coat: 'brown' })` (day scenes) or `bear3d({ colors: { fur: [lit, shade] } })` |
| `Motion.play / track` | 132 ready movements by name, see `references/motions.md`; pose by hand only what is missing there |
| `rig.rest() .turn(bone, x, y, z) .aim(bone, dir) .reach(up, low, hand, target, elbowSide) .setWorldQ(bone, q)` | posing, call `rest()` first in every frame |
| `rig.carry(bone, point)` | where a rest-pose point is now: hat on head, blood from a wound |
| `rig.root`, `rig.on` | place, turn or hide the whole character |
| `rig.drops(n, id, paint)` | flying things: `.put(i, pos, dir, length, width)`, then `.done()` |
| `sunsetField({ soil, tufts, keep })` | grass, lake, hills, soil patch (`setSoil(0/1)`) |
| `onto(shape, point, height)` | pulls a point onto the skin, for cuts, scars and straps |

## A new person without modelling (`man3d` options, parts in `parts3d.js`)
```js
man3d({ clean: true,                                   // no dirt, cuts or blood on the skin
  colors: { skin: ['#C98A5E', '#8E5648'], hair: ['#262227', '#100E12'], trou: ['#6A5341', '#3D2F27'] },
  hairStyle: 'short', hair: { color: 'black', tips: null }, beardStyle: 'none',
  face: { iris: ['#5A3A28', '#38231A'], age: .1, burn: .1, dirt: 0, stubble: 0, cut: false, mouth: 'closed', nose: .8, jaw: .95 } })
```
| Part | Options |
|---|---|
| `face3d` | `skin iris hair` colours, `age burn dirt stubble` 0-1, sizes round 1: `nose noseW jaw chin cheek eye browW`, `lips`, `mouth: 'open' / 'closed'`, `cut` |
| `hair3d(rig, style, o)` | `long short swept bun ring none`, `quiff` (high, parted), `sidepart` (flat, neat); `hairline` (metres higher), `corner` (square hairline), `nape: true` (round neck line); `color: black brown red blond grey white` or `[lit, shade, stroke]`, `tips` (second colour at the ends), `part`, `loose` (strands over the forehead) |
| `beard3d(rig, style, o)` | `full short moustache none`; `color`, `len` |
| `handBones` + `hand3d` | solid palm, four fingers close together that move as one group (`rig.fist(side, curl, spread)`), separate thumb (`rig.thumb(side, open, fold)`), nails, knuckle folds, palm creases; size through `man3d({ hand: 1.1 })` |
| `rig.strands(mesh, shape, id, paint, { n, len, w, th, flow, free, pick })` | combed strands on any shape: mane, tail, thatch roof. `th: 0` = thin drawn strokes, `th > 0` = pointed locks |
| `skinLine(shape, points, width)` | one drawn ink line that lies on a shape |

Six examples in `examples/heads-3d/`. All parts share one standard head (chin 1.62, eyes 1.76, crown 1.89), so a new body only needs `headBones(def)` and `handBones(...)`. The body of `man3d` is one muscular man with bare chest. Men in suits and unique people: next two sections.

### Men in suits (`gent3d`, `engine/people3d.js`)
```js
const p = gent3d('pria-jas-peci'); World3.add(p);          // also 'pria-jas-muda', 'pria-jas-kurus'
// in `pre`, after Motion.play(p, ...):
p.talk(t); p.mouth('smile'); p.brows(.5, -.3);             // talk = lips move by themselves; mouths: rest smile half open round grin sad; brows(up, angry + / worried -)
// own person: copy an entry of PEOPLE and change it
gent3d({ ...PEOPLE['pria-jas-kurus'], suit: ['#5A4A3C', '#33291F'], girth: 1.1, belly: .05, hairStyle: 'short' });
```
Same bones as `man3d`: all movements, seats and light moods work, and `Motion` keeps the hands outside a big belly. `girth` = width of the body (.9 thin, 1.27 heavy), `belly` = metres of belly, `lapel: 'notch' / 'peak'`, `cap: 'peci'`, `medal`, `watch`. `warp` = shape of the head: `scale`, `long` (chin to eyes), `fore` (forehead), `drop` (shorter neck), `wide: [[height, factor], ...]`; hair, brows and drawn lines follow it. Extra `face` options: `squint low` (lids), `brow` (curve), `noseY ear earY earIn lidShade frown philtrum`, `blobs` (extra volume), `shade` (flat shadow shapes).

### Unique people (`toon3d`, `engine/toons3d.js`)
```js
const g = toon3d('pandai-besi'); World3.add(g);            // also petani-jangkung, koki-bulat, bocah, nona-gaun, ibu-kerudung
Motion.play(g, 'walk', t, { x: 0, z: 0 }); g.talk(t); g.mouth('grin'); g.brows(.4);      // same calls as gent3d
// own person: copy an entry of TOONS, change body, clothes or head
toon3d({ ...TOONS['bocah'], hairStyle: 'short', wear: [['shorts', { color: ['#7A5C43', '#4A3628'], hem: .2, waist: 0, grow: .022 }], ['sandals', { color: ['#35313A', '#17151B'] }], ['shirt', { color: ['#6FA06A', '#3F6B57'], sleeve: .34, hem: .335, neck: .008, grow: .017, flare: .016 }]] });
```
`body` = the body plan in metres (heights of hip, neck and head, `trunk` as a list `[height, half width, half depth, forward]`, shoulders, arm and leg lengths, radii, size of hands and feet), all fields at the top of the file. `wear` = clothes from the skin outwards: `shirt dress trousers shorts shoes boots sandals apron wristband scarf sash collar`; `cap`: `caping koki kerudung peci`; patterns `lurik belang kotak kembang`. `R.fit` translates every movement of the man to the own body, so chairs, props and `Motion.track` work; a short person makes short steps, so give him more time for the same way.
Skirts and long shirts lie on the legs: `rig.drapeOver(legs)` + part option `drape: [top, fade]`. The bone `skirt` hangs down when the hips bend.
Two unique people in one shot should differ in height and in outline; put the short ones in front.

### Many people (`crowd3d`, `engine/crowd3d.js`)
A light copy of the same people (`CROWD`, `TOONS`, `PEOPLE`), built once and drawn many times by the graphics card. Movements are baked from `motions-man.js`, so every id works, also two together: `'walk+angry'` = legs of the first, arms of the second. A new crowd person = an entry in `CROWD` with `from: 'warga-kaos'` and only what differs; `vary` names the parts that get another colour per person. A new mixture = an entry in `CASTS`. Options and examples: `SKILL.md`.

Hair rules: give thin hairs on skin the skin's number (id 2), else every hair gets an outline and looks like a worm; keep one clean dark mass, put pointed locks only at the edge, and thin light strokes for the shine.

Camera fields: `pos, at, up, fov, focus` (distance), `bg` (blur in px at infinity), `fg` (blur of near things), `lw` (line px), `env` (turns sky, sun and hills), `sunV` (visible sun), `sun` (shadow light), `key` (2-tone light), `amb` (0-1, more shade colour), `look`, `lookR` (area with sun shadows), `glow`.

## One camera without a cut
- Write the path as keys with position, look-at **and up vector**, joined by a smooth curve that never overshoots (`K`, `herm`, `cam` in the example).
- **Slow motion only for the world**: `slow(t)` drives blood, spit and hat while the camera keeps its speed. That is what makes an orbit read as a frozen moment.
- Change things that nobody should notice (soil patch, sky direction, far animals, second hand pose) inside the 3-4 frames with the most blur.
- Body falls: pose A and pose B as snapshots, blend all bones with a rising curve (`held`, `down`).
- Samples per frame: 10-12 in fast moves, 8 in an orbit with flying drops (fewer gives double images), 1 in calm shots.

## Build order (saves hours)
1. Character alone, `turnaround-3d` style, all 360 degrees plus close-ups of face, hands, back.
2. Pose with contact: `reach` the paws or hands to world points, look from the side **and** from behind.
3. Stills at the key moments, next to the reference at the same seconds. Fix the biggest difference first: silhouette, then position in the frame, then light, then detail.
4. Video, then every frame of the fast parts on one sheet.

## Mistakes already made
- Two shapes that almost touch leave a **hole** (nose bridge): look at the profile at full size.
- A rounded shoulder next to a chest crease reads as something else: put hair, dirt and cuts on it and choose a side angle.
- Lips, teeth and brows must taper; a tube with an open end looks like a plastic frame.
- Eyes sit on the side of the skull, brow tube lower than you think, or the animal looks surprised instead of angry.
- Fur blades near the eye cover it: `skip` them.
- Strong glow turns dark animals in front of the sun brown; only the sky may glow.
- Film-scope names already used by the engine: `H, W, FPS, PAD, TAU, V3, Quat, v3, sd, nets, onto, Rig, Ink3, lerp, clamp, smooth, rng, CROWD, CASTS, crowd3d, lightPerson, LVS, LFS`.

## Limits, say them early
Close to the look of the studied Short, not identical: it was most likely made with an image and a video model, so faces, hands and hair there have finer drawing and the cloth moves by itself. Here cloth and hair are stiff, fingers are simple, and each new character costs a modelling session (man and bear exist; others start from them). Injury stays graphic: red shapes and lines, no bones, no tissue. Platforms may still age-limit bloody scenes.

## Characters in a built place (World3)
For light with character call `World3.mood(...)` (`SKILL.md`, section "Light"); it lights rigs, assets and drawn cards alike. `World3.init()` starts this engine and puts the pack of `src/` into the same scene, so do not call `Ink3.init` or `Ink3.frame` yourself. `World3.add(man3d())` adds a rig; pose it in `pre` of `World3.frame`, exactly as in a pure Ink3 film. Theme colours, haze and lamps reach the characters by themselves. Lamps: `World3.lamp(i, [x, y, z], radius, colour)`, i = 0 to 3, or `World3.lampAt(i, asset.sockets.light, radius, t, colour)`, which sits on a candle, torch or hearth and flickers; call it in `pre` after the poses. `manWalk(man, metres / .75)` gives the legs and arms of a walk and returns the height of the hips.
The numbers of the parts decide the ink: 1-19 characters, 20-23 ground and flat things without a line, 100 and up assets of the pack (one number per mesh, plus one per piece).
