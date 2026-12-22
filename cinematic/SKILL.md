---
name: barru-cinematic
description: Direct cinematic 2.5D shots for vertical Shorts with the barru-25d asset library - shot lists, free 3D camera in built places, one main light per scene, animal attacks, chases, hidden cuts, whip pans, rack focus, impact timing, multiplane camera for drawn bodies. Use when the user wants a cinematic video or scene ("video sinematik", "adegan serangan", "beruang menyerang", "bikin lebih film"), or wants to rebuild the staging of a reference Short with our own drawings.
---

# Barru cinematic: directing shots

Characters, colours, captions and rendering come from **barru-25d** (`~/.claude/skills/barru-25d/SKILL.md`, read it first). This file is only about the camera and the timing. Paths below start in that folder.

## 0. Choose the camera first
| Shot | Take | Example |
|---|---|---|
| **normal case**: people in a place, 3D houses, weather, crowds, vehicles | **`World3`** (section 2) | `examples/vfx/film.js`, `examples/crowd-vehicles/film.js`, `examples/light/film.js` |
| one unbroken path round two bodies on an open field, slow motion with flying drops | `Ink3` (section 2b) | `examples/grizzly-attack-3d/film.js` |
| only drawn 2D bodies from `assets/`, seen from the sides that were drawn | `Multi` (section 2c) | `examples/grizzly-attack/film.js` |

Not sure = `World3`. Never mix two of them in one shot. The other two are not outdated files to clean up: films that exist need them.

## 1. From reference or idea to shot list
1. Tile the reference at 3 frames per second, then every frame of each transition. Write one row per shot: time, distance, angle, what moves, how it leaves the shot.
2. Rebuild **staging, rhythm and light**. Draw everything new: never trace frames, never reuse another creator's character, wording, voice or logo.
3. Every shot answers one question and raises the next. A new picture about every 1.8 s.

Shot list of the example (8 s):

| Time | Shot | Move | Way out |
|---|---|---|---|
| 0.0 | extreme close-up from below, he looks at something we do not see | almost still, 0.2 s | paw wipes the lens |
| 0.2 | wide, bear from the side, roar | fast pull back 0.6 s, then slow drift | whip pan |
| 1.7 | bear from the front, victim from behind | slow push | dive into black hair |
| 2.6 | straight from above, body on the ground | pull back out of the hair, then slow push | dive to the wound |
| 4.2 | close on the back, camera tilted | drift | whip down |
| 5.2 | face on the ground, threat leaves, out of focus | very slow push, two blinks | end |

## 2. Camera in a 3D place (`World3`)
Places, people, light and effects: `SKILL.md`. Movements by name: `references/motions.md`. This is a complete film: face, pull back, hit, whip into the next place.
```js
const INK = '#141414', DURATION = 4, HIT = .9, CUT = 2.2; let man, bear, act;
async function build() {
  World3.init({ theme: 'night', shadowReach: 10 }); World3.floor('grass', { set: 'forest', alt: 'grassAlt' }); World3.floor('snow', { set: 'after' });
  [[-4, -6], [3.6, -7], [-1, -11], [6, -12]].forEach(([x, z], i) => { World3.add(Pack3.createTreePine({ seed: i + 1 }), { set: 'forest', x, z }); World3.add(Pack3.createTreeDead({ seed: i + 1 }), { set: 'after', x: -x, z }); });
  man = toon3d('petani-jangkung'); bear = bear3d({ coat: 'brown' }); World3.add(man); World3.add(bear);
  World3.add(Pack3.createVfxImpactComic({ start: HIT, lines: 'light', size: .7 }), { set: 'forest', x: -.3, y: 1.5, z: .2 });
  act = Motion.track(man, [['look-around', { for: HIT }], ['hit-back', { for: .8 }], ['faint']], { x: 0, z: 0, ry: .2 });
}
const FACE = { pos: [.7, 1.5, 2.1], at: [.05, 1.62, 0], fov: 30 };
const cam = camKeys([[0, FACE], [.55, FACE], [.95, { pos: [2.4, 1.2, 7.6], at: [-.6, 1.5, -.4], fov: 34 }], [CUT, { pos: [1.4, 1.1, 7], at: [-.5, 1.3, -.4], fov: 34 }]]);
const after = camKeys([[CUT, { pos: [-.4, .7, 5], at: [0, .7, 0], fov: 34 }], [DURATION, { pos: [-.1, .6, 4.6], at: [-.35, .55, 0], fov: 34 }]]);
function drawFrame(t) {
  const late = t >= CUT, fast = t > .5 && t < 1.3 || Math.abs(t - CUT) < .2; World3.show(late ? 'after' : 'forest'); World3.mood('moon-mist', { at: [0, 0, 0] });
  World3.frame(t, tt => {
    const c = late ? after(tt) : cam(tt), [x, y] = shake(tt, HIT, .12), whip = Math.max(0, 1 - Math.abs(tt - CUT) / .16) ** 2 * (late ? -1 : 1);   // shake in metres here
    return { ...c, pos: [c.pos[0] + x, c.pos[1] + y, c.pos[2]], at: [c.at[0] + 6 * whip, c.at[1], c.at[2]] };                                     // out to one side, in from the other
  }, { samples: fast ? 12 : 2, bg: 6, fg: 10, pre: tt => {
    act.pose(tt); man.mouth(tt < HIT ? 'round' : 'open'); bear.on = !late; bear.root.scale.setScalar(.85);
    Motion.play(bear, 'swipe', Math.max(0, tt - HIT + .55), { x: -1.5, z: -1.3, ry: .75 });                                                       // its paw hits at .55 of the movement
  } });
}
```
- Camera keys: `pos`, `at`, `fov`, `roll`, `focus`, `bg`, `fg`. Rack focus = two keys with another `focus`; without it the point `at` is sharp.
- Distances in 9:16: face 2 m, half body 4 m, whole body 7-10 m, house 20 m (`fov` 28-38). Eye height 0.5 m for a threat.
- Follow somebody who walks: `track.place(t)` gives his place, put it into `pos` and `at`.
- A hit needs four things in the same frame: the movement at its `hit at` second (table in `references/motions.md`), `shake`, `createVfxImpactComic`, a sound.
- `start` of effects counts seconds of the whole film, also after a cut.

## 2b. One unbroken path round the bodies (`Ink3`)
`World3` can go round people too. Take the pure `Ink3` film when the whole video is one path on an open field, as in `examples/grizzly-attack-3d/` (details: `references/3d-engine.md`). Path of the example:

| Time | Camera | World |
|---|---|---|
| 0.0 | 2 m from his face, low, sun behind | he looks up, only an arm of the bear in frame |
| 0.13-0.7 | fast pull back to 8 m | head comes down, paw hits at 0.27, hat and blood fly |
| 0.7-2.1 | orbit from the side to behind him | almost frozen, only drops, hat and jaw move |
| 2.1-2.9 | climbs over his head to a top view | she lets go, he falls, soil appears inside the blur |
| 4.0-4.4 | rolls and dives to the back | calm |
| 5.0-5.4 | slides past the shoulder to the ground | sky turned, mother and cubs walk away before the sun |
| 5.4-8.2 | very slow push on the face | two blinks, fingers move |

## 2c. Multiplane camera for drawn bodies (`engine/multiplane.js`)
```js
const cam = multiKeys([[0, { x: -40, y: -1130, zoom: 2.75 }], [.85, { x: -330, y: -1420, zoom: .86 }, easeOut]]);
Multi.frame(t, cam, [
  { d: 'sky', blur: 9, draw: (g, t, c) => sky(g, t, c) },          // screen space
  { d: 260, draw: g => bear(g) },                                  // 260 units behind the subject
  { d: 0, draw: g => man(g) },                                     // subject plane, ground y = 0
  { d: -240, blur: 7, draw: g => grassRow(g, 91, -2200, 2200, 90, 110, COLS, t) }   // nearer than the subject
], { samples: 8, shutter: .6 });
```
- `x, y` = the point looked at, `zoom` = pixels per unit on the subject plane. Whole man in frame: about 0.65-0.8, giant plus man: 0.6-0.67, face: 1.6-2.8.
- Draw feet at `y = 0` on every plane. Same units everywhere, so the scale rule holds.
- `yaw` turns the far planes, `roll` tilts (0.02-0.05 unrest, 0.5 only inside a dive), `sx, sy` for `shake()`.
- `samples`: 1-2 calm, 8 fast pull, 12-14 whip or dive. Check that the subject stays partly in frame during a whip.

## 3. Attack recipe
1. **Delay the monster.** 0.2 s on the victim's face; only a dark shoulder of the threat is visible.
2. **Hit at 0.3 s**: limb crosses the lens in 4-5 frames, `shake(t, hit, 34)`, wound layer switches on in the hit frame, hat flies one or two frames later.
3. **Claws in front, body behind** (drawn bodies only, 3D does it by itself): draw the animal without `frontLegs`, then the victim, then `drawBody(g, id, { only: ['frontLegs'] })`. For the front view `only: ['frontLeftClaws', 'frontRightClaws']`.
4. **A roar is never still**: in 3D `Motion.play(bear, 'roar', ...)`; drawn: jaw +-2 degrees at about 6 Hz, head +-2 at 1 Hz, spit specks.
5. **Aftermath is slow and quiet.** Cut the music 0.5 s, let the threat walk away out of focus.
6. Injury stays graphic: flat red shapes (drawn: `wounds_optional`, 3D: `man3d().stage(1)`), no bones, no realistic tissue. Often the comic star is enough.

## 4. Hidden cuts
| Cut | How |
|---|---|
| Whip | `World3`: `at` runs out one side in 0.16 s, `World3.show` at the cut, new view enters from the other side in 0.16 s, 12-14 samples (section 2). Drawn planes: the same with `sx` |
| Dive | zoom to 7 into something dark (hair, coat, hole) with roll, start the next set at the same zoom, roll and colour |
| Wipe | a limb or a back covers the lens for 2-3 frames |
| Flash | lightning (`createVfxLightningBolt`) or `blast`: change the place in the brightest frame, once per film |

## 5. Light
**3D: every scene has one main light, `World3.mood(name, { at })`**, chosen by meaning; table and rules in `SKILL.md`, section "Light". The camera looks into the light, at most 40 degrees beside it, or the glowing edge disappears. Another mood only together with a cut or an event.

Drawn planes have no moods: one warm rim per scene (`rim`: dusk `#FFB066`, moon `#BFD4FF`, fire `#FF8A4A`), same for all characters. Cool background, warm light patches on the ground, one hard dark contact shadow under each foot (`flatShadow` for the top view).

## 6. Check before showing
Tile every frame of 0-3 s and of each cut. Look for: claws covering the face, empty frames, a third hand, light patches across joints, captions over the point of action, a balloon cut off at the edge, the figure black against the light, voice at least 10 dB over the bed.
