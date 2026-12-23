# Instructions for AI agents (any model)

This repository is a toolkit that draws vertical story videos (1080x1920, 24 fps) by code. You write one `film.js` per video; the engine draws it. No image or video model is needed.
You need: file access, a shell, Node, Google Chrome, ffmpeg. **You should also be able to look at images.** If you cannot, say so and ask the user to check `sheet.jpg` for you. Never claim that a picture looks right without having seen it.

## Read in this order
1. This file.
2. `examples/starter/film.js`: the smallest complete film, with comments.
3. `SKILL.md`: all rules, asset tables, pipeline, checklist.
4. Only when needed: `references/motions.md` (all movements), `references/3d-engine.md` (3D characters), `references/body-templates.md` (drawn bodies), `references/style-analysis.md` (pacing, captions), `cinematic/SKILL.md` (camera and shot lists).

`registry.json` is large: search it, do not load it whole.
```bash
node -e "const r=require('./registry.json');console.log(r.assets3d.map(a=>a.id+'  '+a.factory).join('\n'))"
node -e "const r=require('./registry.json');console.log(r.moods.map(m=>m.id+'  '+m.title+'  '+m.use).join('\n'))"
node -e "const r=require('./registry.json');console.log(r.motions3d.map(m=>m.character+'  '+m.id+'  '+m.title).join('\n'))"
```

## Which folder is what
One engine, several kinds of material. **Nothing here is an old copy of something else: do not delete, merge or rename a folder because its name or its last commit looks old.**

| Folder | Contains | Used by |
|---|---|---|
| `engine/` | everything that draws, poses, renders and makes sound; the only place with shaders and with character rigs | every film |
| `src/` | shapes of the **3D** things (`src/assets/`: nature, buildings, rooms, vehicles, effects) and their tools, in TypeScript. `engine/render.mjs` bundles it on every run as `Pack3`, there is no build step | every film with `World3` |
| `assets/` | **2D** drawings (SVG + JSON) the gallery pictures of the guides, and `assets/previews/` (moving previews in `README.md`, made by `tools/build-previews.sh`). Not the same as `src/assets/` | films with an `ASSETS` list |
| `docs/` | `panduan.md`, the guide for people, in Indonesian: change a film, light, crowds, effects, sound, errors | the user |
| `cinematic/` | one guide for camera and shot lists, no code; `setup.sh` links it as a second skill | you |
| `references/` | guides in text form only. No videos, no pictures, no material of other studios | you |
| `examples/` | finished films, each with `film.js`, `script.json` and usually `proof.mp4` | copy one to start |
| `tools/` | makes and checks assets; `compare-films.mjs` shows whether a change damaged old films; `gate-2d.mjs` measures a drawn 2D film, `gate-3d.mjs` a serious 3D film with people | when the library changes, and before the final render of such a film |

Never import from `src/` or `assets/` in a `film.js`: `Pack3`, `World3` and the `ASSETS` list bring everything.

## Workflow
Run everything from the root of the repository.
1. `./setup.sh` once. It ends with `ready`.
2. Propose the story and the shot list. Wait for the user's approval.
3. `mkdir -p films && cp -R examples/starter films/<name>`, or copy a closer example from `SKILL.md`. If the copied `film.js` calls `caption`, it needs its own `build/captions.json`.
4. Edit `film.js` and `script.json`.
5. `node engine/render.mjs films/<name> stills 0.5,2,3.5,5`, then look at `films/<name>/build/stills/sheet.jpg`. Fix and repeat until it is right.
   Drawn 2D film? Then `node tools/gate-2d.mjs films/<name>` too, see "Quality Gate 2D". Serious 3D film with people? Then `node tools/gate-3d.mjs films/<name>`, see "Quality Gate 3D".
6. `node engine/render.mjs films/<name> video 3`
7. `.venv/bin/python engine/audio.py films/<name>`
8. `./engine/mux.sh films/<name> films/<name>/out.mp4`
9. Look at frames of the finished video, especially in fast moves, before you report it as done.

## Contract of `film.js`
It is a classic browser script: no `import`, no `export`, no `require`. It must define:

| Name | Meaning |
|---|---|
| `const INK` | ink colour, `'#141414'` |
| `const DURATION` | length in seconds, the same as `dur` in `script.json` |
| `async function build()` | creates everything, runs once |
| `function drawFrame(t)` | draws the frame at second `t` |

These are ready as globals: `World3`, `Pack3`, `man3d`, `gent3d`, `toon3d`, `crowd3d`, `bear3d`, `West` (horse, revolver, hats, old west), `Noir`, `Places3`, `Props3`, `Screens` (thriller: people in thick ink, furnished places, things for the hand, pictures on screens), `Folk` and `Puss` (people and cats drawn in 2D), `Motion`, `camKeys`, `caption`, `Stage`, `THREE`, `V3`. `World3` and `Pack3` are loaded only if the text `World3` occurs in the file.
Names that are taken, do not declare them again: `H, W, FPS, PAD, TAU, V3, Quat, v3, sd, nets, onto, Rig, Ink3, Light3, MOODS, HERO_LIGHT, PEOPLE, TOONS, Cloth, gent3d, toon3d, mouth3d, clothM, headWarp, lerp, clamp, smooth, rng, CROWD, CASTS, crowd3d, lightPerson, LVS, LFS, West, Noir, Places3, Props3, Screens, Folk, Puss, BUILDS, natural, proportions`. `GATE` is yours: the promises for `tools/gate-3d.mjs`.

## Hard rules
- A film names the people it uses. Never loop over all of `TOONS`, `CROWD`, `PEOPLE` or `Folk.CAST`: these lists grow.
- Frames are rendered in parallel and out of order. Everything must follow from `t`. No `Date`, no `Math.random`, no counters that carry over.
- 1 unit = 1 metre, y up, ground at y = 0. A person is 1.75 m. The camera stands on the +z side and looks towards -z.
- **Every scene has exactly one main light.** Call `World3.mood(name, { at: [x, 0, z] })` at the start of `drawFrame` for every scene; `at` = feet of the main figure. Choose the name by what the scene means, not by habit: `node -e "const r=require('./registry.json');console.log(r.moods.map(m=>m.id+'  '+m.use).join('\n'))"`. Details: `SKILL.md`, section "Light".
- Pose characters inside `pre` of `World3.frame`, and use the time that `pre` receives.
- Take places, props, bodies and movements from the library. Do not invent names: if it is not in `registry.json` or in the guides, it does not exist.
- Do not edit `engine/`, `src/` or `assets/` for a single video.
- Never copy characters, names, logos or frames of other studios. Never invent facts about real people.
- Be open about the limits (section "Limits" in `SKILL.md` and `README.md`).

## Quality Gate 2D (only for drawn 2D films)
**Scope: films made of drawn cards, like `examples/kucing-pasar` and `examples/surat-terakhir`, and new films in that look (`Folk`, `Puss`, own drawings on `card`).** It does not apply to 3D films (`World3`: cowboy, 3D bear, men in suits, 3D crowds); they follow "Hard rules", `SKILL.md` and, when the story is serious, "Quality Gate 3D".
Before the final render: `node tools/gate-2d.mjs films/<name>` must print `gate passed`, and you must have looked at stills of every shot for the points marked (eye). The film hands its numbers over in `gate(t)`: copy the end of `examples/kucing-pasar/film.js`. Tell the user what you changed in every scene before you render the whole film.

**1. One drawing style**
- (eye) European comic ink only: long heads, flat coral nose, heavy lids, 2-tone cel shading, no gradients on figures. Anime or chibi (huge round glossy eyes, tiny bodies, baby faces) is forbidden in the same project, also for children and young animals.
- (eye) Children are the same drawing as their mother, only smaller: same eye shape, ears, muzzle, cheek locks, with a thin small body. `Puss.draw(..., { build: Puss.KID })` does it.
- One ink width for everything on the picture: main figure, little ones, prop, set. Give the width in px of the finished picture and divide by the scale of the card (`inkCat` in `examples/kucing-pasar/film.js`). Hard shadow under belly and chin, thin warm rim on back and ears.

**2. Main figure in front of the ground**
- Nobody wears the colour of the hero: `Folk.crowd(layer, specs, ppc, { hero: '#f0892f' })` or `Folk.muted(person, colour, seed)` gives dull blue, olive, old brown, grey.
- Set 25 to 35 % less colour and darker: `Stage.layers.setA.filter = 'saturate(.7) brightness(.82)'`, crowd a little less; `Stage.vignette = .55`.
- Hard yellow-orange light on the edge of the hero in **every** shot: `Puss.rim(canvas, { ink, w, from })`, called last.
- No tangents. In a side run the hero has a lane of his own at the front; the feet of the crowd end above his back line and at least 15 % of the picture height above his paws.

**3. Props keep size and place**
- One prop = one drawing with one size for the whole film. In the mouth it is at most 1.1 times as wide as the head. Across the mouth, or 3/4 foreshortened from the side; from behind, its head changes sides.
- Nothing teleports. Putting something down = bow, let go, fall, one small bounce, dust, and only then the rack focus.

**4. Movement**
- Whole silhouette per pose: when an arm goes up, the shoulder climbs 10 to 15 %, the chest turns 6 to 10 degrees the other way, folds run from the armpit into the sleeve, the neck stays visible. Never a loose arm turning on a still body. Far arm and leg 18 % darker. Weapons lean with the forearm, never upright. Skirts and sarongs follow thigh and knee.
- Feet do not slide: phase = distance / stride length, never time. A standing foot moves 1.5 cm at most. A small contact shadow under it.
- A leg that comes at the camera gets bigger (knee, shoe) with clear folds; it is not a shorter straight leg.
- Runners: 7 % squash and stretch, weight from shoulder to shoulder, head nods with the step, tail and prop swing late and never twice the same way. Crowd: own phase, lean 15 to 20 degrees, own height and speed of the swing.
- Hero in a close-up acts within the first second (ears, a quick glance, trembling prop).
- Into the dark: low and swinging hips, head first, tail last. Never a stiff back view with pads towards the camera.
- Eyes follow the thing that matters, not the lens. A smile opens in 4 to 6 frames, after a small sigh, with the head tilted 5 degrees.

**5. Camera, cutting, sound, captions**
- The camera and the place give the depth, not a turning body: cards on a 3D floor, long hard shadows, parallax, push-in, rack focus. Change the pose or the view every 1.5 to 3 s; a pure side run lasts 1.5 s at most. Between the poses small movements: breath, hair, dust, a slight sway of the camera.
- Things passing the lens: 3 frames at most, strong blur, never over the hero.
- 0.25 to 0.35 s of nothing at all at the turn: `"silence": [[from, to]]` in `script.json`. Then one soft sound, then the music.
- Captions: `caption(Stage.g, CHUNKS, t, { bottom: .135, size: 84 })`, lower edge 12 to 15 % above the lower edge of the picture, the same size in the whole film, never on face, paws, feet or prop.

**6. Hands: 3 Preset Tangan Modular + Z-Order Genggaman**
Every hand in a drawn 2D film is one of three presets of `Folk`, the same for all people; only `skinColor`, `scale` and `flip` (left or right) change. Never draw a new hand for one person.

| Preset | For | Options |
|---|---|---|
| `Folk.handFist(view)` | free hand of a runner, closed fist | `'back'` near arm, `'palm'` far arm, `'front'` knuckles at the camera |
| `Folk.handGrip(phi)` | hand that holds something | `phi` = lean of the thing from the line of the forearm, 0 to 1.6; returns `weaponSocket` in the middle of the palm |
| `Folk.handOpenAction(curl, view)` | hand that points, grabs or hangs down relaxed | `curl` 0 flat to 1 bent; `'palm'` or `'back'`. Somebody who stands still: `(1, 'back')`, never fists |

- Size: a whole fist is 0.65 to 0.75 of the height of the face (hat to chin). Ready value .69.
- Shape: every preset is one skeleton (`handRig`): flat palm, four fingers with three bones each, thumb with ball and nail, seen from any side. **Every finger is readable**: own rounded tip, own bend, a wavy row of knuckles in the outline. A mitten (one block with short scratches for fingers), a fist like a cushion and a thumb like a worm are faults. Thick ink outside, thin ink between the fingers, shade under the bent end bones. The forearm runs into the hand in one outline.
- Another gesture = another list of angles for `handRig` (flex, splay, thumb, roll, pitch), never a hand drawn from loose shapes. Look at it enlarged before it goes on a person.
- Z-order of a grip, always three layers: **1.** palm (back), **2.** the thing, through `weaponSocket`, **3.** four bent fingers over the handle and the thumb locked across them (front). A handle painted over the fingers, or a fist with a handle stuck behind it, is a fault.
- Elbow of the carrying arm bends 40 to 75 degrees, shoulder on the line of the chest. Never a straight arm behind the head.
- At least three patterns in one crowd, `pose: 'A' | 'B' | 'C'`: A high over the front shoulder, B pointed forwards and up, C low between hip and chest. Free hands swing with the step, each with its own bend.
- Running legs: the knee behind is a soft curve, not a box corner; the foot that pushes off points backwards (toe-off).
- Sheets and line-ups: `Folk.sheet(g, list, { cols, rows, pad })` measures everybody with their tools first and gives each a cell of their own. Nobody touches the next one.

**7. Cats: feline spine flexion, digitigrade legs, natural eye-line**
`Puss` draws every picture from one skeleton in cm, seen from the place of the camera. Change poses and angles, never glue a head card on a body card.
- Proportions: torso 2.3 to 2.5 heads long, tail 85 to 95 % of the torso in an S, short round muzzle, triangular ears at the side of the head (back in panic), almond eyes with a slit or oval pupil. Shoulder blade, tucked-up flank and stripes that bend with ribs and thigh are visible.
- *Feline spine flexion*: in the run the back is at least 1.25 times longer stretched than gathered, and arches 4 cm or more. A stiff tube with moving legs is a fault.
- *Digitigrade legs*: thigh, shin, high hock, paw. The cat stands on its toes; the hock never touches the ground.
- Gallop = `Puss.gallop(p)`, eight drawings: hind paws land one after the other, push, long reach, front paws take over, gather with an arched back. `p` = way / `Puss.STRIDE`, never time. Dust comes up only where the hind paws push off (phase .28).
- Front run: camera low and 3/4 (`az` 12 to 30), chest low, hips visible behind the shoulders, paws near the middle line, head calm while the body waves. Never an upright cylinder.
- *Natural eye-line*: `look: [x, y, z]` is the point the eyes are on. Little ones look at the food (30 degrees off at most), the mother at her little ones.
- Family: mother lies as a sphinx or curled close behind her little ones, head low, ears up. Little ones never stand in a row: one sniffs, one steps closer with a paw out, one comes from the side.
- Food or any prop ends flat on the floor with a dark contact shadow, never on the edge of a box. It is put down first; only then the little ones come.

## Quality Gate 3D (only for serious 3D films with people)
**Scope: films made with `World3` in which people carry a serious story (`examples/anak-koboi`, `examples/west-check`, `examples/noir-check`, thrillers, true events).** Comic 3D films keep their comic people (`TOONS`, `PEOPLE`, `CROWD` with big heads) and their old look; do not "repair" them. Drawn 2D films have their own gate above.
**No full render before both are done:** `node tools/gate-3d.mjs films/<name>` prints `gate passed`, and you have looked at stills of every shot for the points marked (eye). Show the user the stills or a short test scene first; `examples/west-check/film.js` is the model for one.

### 1. Bodies
- Head : height, measured from chin to crown without hat: grown-up **1:6.5 to 1:7**, heavy fighter 1:6 to 1:6.5, teenager 1:5.6 to 1:6.4, child of 7 to 11 **1:4.8 to 1:5.2**. Never a bigger head than 1:4.2.
- Waist at least **.62 of the chest**, round shoulders without a step. Never set these by hand: `toon3d(natural(TOONS['id'], { build: 'dewasa' }))`, builds in `engine/build3d.js`: `dewasa, jangkung, kekar, gemuk, perempuan, remaja, anak`.
- Never make a child out of a grown-up with `root.scale`: head and hands stay wrong. Take the build `anak` or `remaja`.

### 2. Things in hands: sockets, never world numbers
- Every person has `rightHandGrip`, `leftHandGrip`, `holster`; every gun has `grip`, `frame`, `muzzleTip` (`engine/sockets3d.js`). Pose first, then `man.mount('rightHandGrip', gun)`.
- Every moment of the film the gun hangs on a hand or on the holster. Nobody aims? Then `inHolster(man, gun)`: the holster hangs on the thigh and stays parallel to it while walking.
- Handing over is a change of parent: `handOver(gun, giver, taker, t, t0, t1)`. The giver holds the frame and offers the grip; both hands touch the gun for a moment; the fingers of the taker close before the giver lets go.
- The flash comes from `muzzleTip` only (`shotAt`), at most .2 m from it and at least .32 m from every head. (eye) In the picture it must not lie on the face of the one who shoots either: then move the camera, not the flash.

### 3. Faces in close-up
- Feelings through one call after the movement: `man.faceState('crying', t)`, also `neutral, angry, talking, laughing`; a third number .0 to 1 is the strength. Tears are thin wet tracks, no drops the size of an eye.
- (eye) Every close-up at full size: no jagged bright line on the bridge of the nose or along the hair, no stair-stepped shadow round the eyes, a rim of light only on the outline.

### 4. Trees and poses
- Trees near the camera: `createTreeOak` with its leafy crown (standard). `crown: 'round'` is for toy-like films only.
- Someone falls or lies there: movement `fallen-asymmetric` (one knee bent, one arm under the body, head to the side; `flip: true` mirrors it). Never both arms and both legs spread alike, never a T-pose.

### 5. Picture and narration
- What the narrator counts must be countable: "enam penunggang" = six faces free in the picture while the words are spoken, the last one not hidden behind the first.
- A feeling changes just before the sentence that names it: tears end 0 to 1.2 s before "Tangisnya berhenti", never after it.
- The film declares these promises, otherwise the gate fails:
```js
const GATE = { who: () => ({ anak, ketua, pistol: gun }), loose: [],                       // everybody and everything that is checked; loose: [[t0, t1, why]] = the gun may lie on a table; dark: { name: why } = black on purpose (thriller), then check in the stills that he reads against the wall
  say: [{ text: 'Enam penunggang', count: 6, of: ['ketua', 'k2', 'k3', 'k4', 'k5', 'k6'] }, { text: 'Ayahnya roboh', who: 'ayah', lying: true },
        { text: 'Tangisnya berhenti', who: 'anak', state: 'crying', on: false }, { text: 'Tinggal marah', who: 'anak', state: 'angry' }] };
```

### 6. Signs and dark figures
- Every sign has real letters: `falseFront({ text: 'HOTEL' })`, `fortGate({ text: 'BENTENG' })`, or `''` for a plain board. Never dark boxes in place of letters; a sign the font cannot write falls back to another font, and the gate reports it.
- A dark figure against the light keeps at least **12 % brightness**, and its upper and lower third at least 5 %. Too dark: lighter coat colour or higher `dim` of the mood, not a second sun.

### 7. Thick-ink people (`engine/noir3d.js`): the look is approved, keep it
- Flat colours (`flat: true`): one tone and one hard shadow, no soft shading, no dots, no texture on skin or cloth. Warm coral skin, jaw like a U, hair solid black or one dark colour with a few light strokes.
- Thick black outline round every shape; inside only few, long folds that start where the cloth is pulled (elbow, armpit, pocket, hem). No short loose strokes.
- A plain face has one shadow, under the chin. Something that lies on the face (tape, mask, glasses, cap) throws a thin contact shadow on the skin below it, otherwise it looks pasted on.
- Hands of these people look like the hands of the 2D films, but are built like real ones: a palm as a trapezoid with a clear ball of the thumb, four tapered fingers of three pieces with small lines at the joints and a nail, thumb on the side of the index finger. The thick outline runs only round the whole hand, the lines between fingers are thin and vanish when the hand is small. Never spread the fingers like a fork, never outline every finger, never a round lump instead of fingers.
- Hand shapes have names, `HANDS` in `engine/parts3d.js`: `relaxed, open, ground, fist, point, pistol, support, phone, stick, pinch, over, cup`. `man.hand('R', 'open', 'fist', 0.4)` takes a shape or a mix of two. No finger angles in a film.
- Things are held through `GRIPS` in `engine/sockets3d.js`, written once for the right hand; the left hand is its mirror picture, so left and right cannot be mixed up. `Noir.hold.*`, `man.grasp(n, grip, thing)` and a plain `mount('rightHandGrip', thing)` all go this way: the fingers close joint by joint until they touch the thing. For a pistol use `Noir.hold.pistol` or `pistolTwo`, not `West.posed` with `West.holdGun`: there the wrist runs into its limit and the barrel tilts without a message. A new thing for the hand needs `thing.solid` (its shape as a distance function) and `thing.grip` (a name in `GRIPS`).
- Thumb: pistol = high on the far side of the grip, index finger inside the guard, three fingers round the grip; second hand covers the first from the front and below, its thumb on top. Phone = palm behind, thumb on the front, four fingers round the other edge. Stick = thumb closes over the fingers. `node tools/validate-hands.mjs` checks this for all seven people, with elbow, wrist and finger limits, in every movement of the group `tegang`; it must say `ok` after every change of an arm or a hand.
- Arms keep their length and thickness. The elbow is always bent a little (at least 12 degrees when the arm hangs, 31 when it is raised or stretched out, 23 when the hand leans on something), the collar bone goes up with the arm, the forearm takes over most of a turn of the hand. `Motion.solve` does all this by itself; do not correct single frames by hand.
- Folded hands: one palm down, the other hand across its back and closed round it (`fold` in a movement). No woven fingers. Hands on the ground: palm flat, elbow out and back.
- These hand and arm rules hang on `R.flat`. Comic, old-west and village people keep their own hands and arms; do not switch them over without comparing the old films.
- New person: copy an entry of `NOIR`, change build, hair, clothes and colours, never skin shading or line width. Every person must be recognised as a black silhouette. No real person, no logo, no brand.
- After a change of `noir3d.js`, `toons3d.js` or `parts3d.js` compare the seven people with the pictures before it; not one pixel of an approved face may change by accident.

### Checklist before the full render
- [ ] `npm run check` prints `ok` six times, `gate-3d.mjs` prints `gate passed`
- [ ] number words and feelings of the narration are declared in `GATE.say` and seen in the stills (eye)
- [ ] child next to grown-up in one picture: clearly smaller, not a small grown-up (eye)
- [ ] hand on the gun, handing over, aiming, holster: one still each, no gap between hand and grip (eye)
- [ ] every close-up at full size: nose, hairline, eyes, tears (eye)
- [ ] whoever lies on the ground looks heavy and uneven; trees have leaves, not balls (eye)
- [ ] every sign can be read (eye)
- [ ] the user has seen stills or a test scene and said yes to the full render

## When something fails
| Message or picture | Cause |
|---|---|
| `Puss.head / front / side / sneak / back / kitten is not a function` | old names; now `Puss.draw(g, pose, Puss.cam({ az }), coat, state)`, see the head of `engine/cat2d.js` |
| `PAGE ERROR ... is not defined` | wrong name, or the word `World3` is missing in `film.js` |
| `PAGE ERROR ... has already been declared` | you declared a name from the list above |
| `Pack3.create... is not a function` | wrong factory name, look it up with the command above |
| a character does not move | `pose(t)` or `Motion.play` is not called in `pre` |
| somebody of the crowd stands in front of the lens or in the hero | add `keep: [[x, z, radius], ...]` to `crowd3d` along the line from the camera to the hero |
| wheels, rider or driver lag behind the vehicle | in `pre`: move the vehicle and call `updateMatrixWorld(true)` first, then `Pack3.rollWheels`, then `Motion.driveCar` / `rowBoat` / `follow` |
| object missing | it is outside the picture, or belongs to another `set` |
| main figure completely black | `at` of `World3.mood` is not where the figure stands, or `s` is wrong for a big animal |
| no light shafts in a room | `World3.solid(room)` is missing, or the sun side has no window (sun = `key` in `engine/moods.js`) |
| lightning, impact star or balloon never shows | `start` counts seconds of the whole film, not of the shot; or it stands outside the picture |
| `natural: build "..."`, `socket "..."`, `faceState "..."` | the name does not exist; the message lists the names that do |
| gun floats beside the hand, or trails behind | `mount` was called before the pose of the person, or the gun got a position of its own |
| `gate-3d.mjs`: numbers and feelings are declared BAD | the narration counts or names a feeling and `GATE.say` has no entry for it |
| no captions | `build/captions.json` is missing, or `caption(...)` is not called |

## If you change the library itself
Follow `BATCH_PLAN.md`, then `npm run typecheck`, `node tools/build-assets.mjs --registry` and `npm run check` (must print `ok` six times).

A change to `engine/`, `src/` or `assets/` can damage films that already look good. Before you report it as done:
```bash
npm run compare                          # all example films against the newest tag, every pixel
npm run compare -- light interior        # only some films while you work
```
It prints `ok` or names the pictures that changed and shows old, present and difference side by side. Look at them and tell the user which changes are wanted. Never say "nothing changed" without this run. Tags mark the versions the user has approved; set one only when the user agrees.
