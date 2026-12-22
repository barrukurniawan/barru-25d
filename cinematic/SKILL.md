---
name: barru-cinematic
description: Direct cinematic 2.5D shots for vertical Shorts with the barru-25d asset library - shot lists, multiplane camera, free 3D camera round the characters, animal attacks, chases, hidden cuts, whip pans, rack focus, impact timing, rim light. Use when the user wants a cinematic video or scene ("video sinematik", "adegan serangan", "beruang menyerang", "bikin lebih film"), or wants to rebuild the staging of a reference Short with our own drawings.
---

# Barru cinematic: directing shots

Characters, colours, captions and rendering come from **barru-25d** (`~/.claude/skills/barru-25d/SKILL.md`, read it first). This file is only about the camera and the timing. Working examples: `~/.claude/skills/barru-25d/examples/grizzly-attack/film.js` (flat planes, hidden cuts) and `~/.claude/skills/barru-25d/examples/grizzly-attack-3d/film.js` (real 3D, one unbroken camera).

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

## 2. Multiplane camera (`engine/multiplane.js`)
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

## 2b. Free camera with 3D characters
When the shot must go **round** the bodies, planes cannot do it: use `man3d` and `bear3d` (`~/.claude/skills/barru-25d/references/3d-engine.md`). Path of the example:

| Time | Camera | World |
|---|---|---|
| 0.0 | 2 m from his face, low, sun behind | he looks up, only an arm of the bear in frame |
| 0.13-0.7 | fast pull back to 8 m | head comes down, paw hits at 0.27, hat and blood fly |
| 0.7-2.1 | orbit from the side to behind him | almost frozen, only drops, hat and jaw move |
| 2.1-2.9 | climbs over his head to a top view | she lets go, he falls, soil appears inside the blur |
| 4.0-4.4 | rolls and dives to the back | calm |
| 5.0-5.4 | slides past the shoulder to the ground | sky turned, mother and cubs walk away before the sun |
| 5.4-8.2 | very slow push on the face | two blinks, fingers move |

## 3. Attack recipe
1. **Delay the monster.** 0.2 s on the victim's face; only a dark shoulder of the threat is visible.
2. **Hit at 0.3 s**: limb crosses the lens in 4-5 frames, `shake(t, hit, 34)`, wound layer switches on in the hit frame, hat flies one or two frames later.
3. **Claws in front, body behind**: draw the animal without `frontLegs`, then the victim, then `drawBody(g, id, { only: ['frontLegs'] })`. For the front view `only: ['frontLeftClaws', 'frontRightClaws']`.
4. **A roar is never still**: jaw +-2 degrees at about 6 Hz, head +-2 at 1 Hz, spit specks.
5. **Aftermath is slow and quiet.** Cut the music 0.5 s, let the threat walk away out of focus.
6. Injury stays graphic: flat red shapes (`wounds_optional`), no bones, no realistic tissue.

## 4. Hidden cuts
| Cut | How |
|---|---|
| Whip | `sx` runs out one side in 0.16 s, new view enters from the other side in 0.16 s, 14 samples |
| Dive | zoom to 7 into something dark (hair, coat, hole) with roll, start the next set at the same zoom, roll and colour |
| Wipe | a limb or a back covers the lens for 2-3 frames |

## 5. Light
One warm rim per scene (`rim`: dusk `#FFB066`, moon `#BFD4FF`, fire `#FF8A4A`), same for all characters. Cool background, warm light patches on the ground, one hard dark contact shadow under each foot (`flatShadow` for the top view).

## 6. Check before showing
Tile every frame of 0-3 s and of each cut. Look for: claws covering the face, empty frames, a third hand, light patches across joints, captions over the point of action, voice at least 10 dB over the bed.
