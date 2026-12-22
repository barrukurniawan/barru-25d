---
name: barru-25d
description: Make vertical story Shorts (1080x1920, 24 fps) in a 2.5D comic-ink look inspired by Zelva Studio - ink-outlined cartoon characters with flat colour and one hard shadow, coral light against blue shade, a drawn set in real 3D space, one camera that never stops, running crowds, animal heroes, lens blur / rack focus, hidden transitions, yellow Futura captions. Drawn 100% by code (Canvas + three.js), no video generator and no paid API. Use when the user says "style barru", "barru-25d", "style zelva", "Zelva Studio", "2.5D", "komik tinta", "ink story short", or wants a true-story Short in that look.
---

# Barru 2.5D ink stories

Read `references/style-analysis.md` before designing a film: it holds the measured numbers (palette, captions, pacing, camera moves) and what was observed in which reference video.
Working examples, start by copying the closest one (film.js + script.json):
- `examples/surat-terakhir/` - one person, one room, one object, quiet drama
- `examples/kucing-pasar/` - animal hero, running crowd, chase, body turn, two sets, reveal
- `examples/cast-sheet/` - every ready-made character and prop on one page; render it before inventing a new one

**What this reaches.** The references look generated (image model + video model). Code gets the palette, light, ink, captions, camera, story rhythm, a body turn made of three drawn views and a crowd of about six moving people. It does not get smooth in-between body rotation, crowds of hundreds or costume morphs. Say so if the user expects a 1:1 match. Copy the *formula*, never Zelva's characters, name, logo or frames.

## Pipeline
`S=~/.claude/skills/barru-25d`. First time on a machine: `$S/setup.sh` (Node, Google Chrome, ffmpeg and uv needed).
1. **Story** (get approval first): one ordinary person, one decision, one object that turns the story, last line changes how the first image reads. Start in the middle of the event, plan a new picture about every 1.8 s, and pick the kind of last line first (section 7 of the analysis). Present tense, 6-10 words per sentence. True stories need a real source; never invent facts about real people.
2. `script.json`: `chunks` = captions of 1-3 words, `say`/voice text, `dur`, `sfx`, and music: `chords`, `pattern` (driving plucks), `cut` (silence before the turn). Kinds are listed at the top of `audio.py`.
3. **Voice**: the user's recording -> `build/voice.wav` (48 kHz mono). Placeholder on macOS: `say -v Damayanti -r 172 -o build/v.aiff -f build/say.txt` then ffmpeg to wav.
4. `$S/.venv/bin/python $S/engine/captions.py <film> small id` -> `build/captions.json`. Move the camera keys in `film.js` (`T`) onto the spoken words.
5. **Stills first**: `node $S/engine/render.mjs <film> stills 0.3,1.8,3.3,...` -> `build/stills/sheet.jpg`. Look at it, fix, repeat.
6. `node $S/engine/render.mjs <film> video 5`, `$S/.venv/bin/python $S/engine/audio.py <film>`, `$S/engine/mux.sh <film> out.mp4`.
7. **Frame check** (never skip): tile every frame of each fast move, every 3rd-4th frame elsewhere: `ffmpeg -ss 3.9 -i out.mp4 -vf "scale=200:-1,tile=8x2" -frames:v 1 chk.jpg`. Fix and repeat until one full pass is clean.

## Recipes
| Want | Do |
|---|---|
| Body turns round | cards for 0, 90, 180 degrees; `v = pickView(a)`, `group.rotation.y = viewYaw(a, v)`; keep the switch inside an orbit of 0.5-0.6 s |
| Run with the hero | camera keys as angle / distance / height round the hero (see `kA` in kucing-pasar); move hero and crowd in `Stage.pre(t, c)`, so they stay sharp while the set streaks; 7 samples while tracking, 14 in turns |
| Crowd | 5-6 `villager` specs with different `head`, `tall`, `wide`, `hat`, `item`; `mob.draw(t, yaw)` once per frame, `mob.place(x, camPos, lag)` in `Stage.pre`. For "we stand in it": `backHeads` on a card near the lens, blur 9-18 |
| Go to a new place | layers get a set name, `Stage.show('b')` at the cut. Hide it: (1) dive into a hole until the frame is dark, then a jagged hole opens behind the hero; (2) the hero's head covers the lens |
| New chapter or time | `Stage.grade = t => [multiplyColour, amount, liftColour, amount]`; `placeLabel` only if the words do not say it |
| Night that still glows | everything blue, ONE warm shaft that ends on the thing that matters. If more than a third of the frame is warm, it reads as day |
| Animal hero | solid mass + one mark seen from every side, `furEdge` + `fur`, human eyelids (`lid`, `px`, `happy`) |

## Frame checklist
- head touches neck; feet touch floor with a contact shadow; hands touch what they hold
- number of hands! A held-object card brings its own hands, so swap the body to the `holding` pose inside the whip
- objects thrust at the lens enter from below the frame (`holdToLens`), never as a small cut-off card inside the set
- set change: hero has the same size, place and tint in the last frame before and the first frame after
- nobody floats: heads need a chest, paws rest on the edge, the crowd's feet touch the ground
- side view: at least one pursuer is in the frame, otherwise it is just a cat running
- captions do not cover the object that matters; brows are not hidden by hats or hair
- eyes blink, look at something, and change between the first and the last shot
- light always comes from the same side; the sun patches on the floor match the windows

## Engine
| File | Gives |
|---|---|
| `engine/ink.js` | `shape` (flat fill + hard shadow `shade/sh` + sun `rim` + brush outline), `brush`, `hatch`, `stipple`, `dry`, `flecks`, `clipIn`. Seeded, so lines never flicker |
| `engine/stage.js` | `Stage.layer(name, comp)` back to front, `Stage.frame(t, cam, blur, samples)`, `card`, `surface`, `drawnBox`, `camKeys`, `valKeys`, `holdToLens`, `caption` (wraps to 2 lines), `Stage.pre`, `Stage.show`, `Stage.grade`, `placeLabel`, `sunDisc`, `shafts` |
| `engine/cast.js` | `villager`, `crowd`, `backHeads`, `catHead`, `catBody`, `catBack`, `catRun`, `kitten`, `limb`, `ik`, `furEdge`, `fur`, `pickView`, `viewYaw`, `plaster`, `bricks`, `planks`, `heap`, `puff`, `fish`, `item` |
| `engine/render.mjs` | stills / parallel video render |
| `engine/captions.py`, `audio.py`, `mux.sh` | word timing, generated score + sfx + ducking + voice-over-bed meter, -14 LUFS mux |

- `film.js` must define `INK`, `DURATION`, `async build()`, `drawFrame(t)`.
- One layer per focus depth (room, sun, air, char, letter, front). Blur in px per layer: 0 sharp, 11-13 character out of focus, 15-17 background behind a close-up, 16 foreground object. Light layers use comp `'screen'`; normal blending turns beams muddy.
- Whips: 8 samples, 16 when an object crosses the frame. Everything else 1 sample.
- Heads are redrawn every frame from an `acting(t)` state (yaw, pupils, blink, wide, brow, sad, mouth, smile, tear). `yaw` slides nose > eyes > ears by different amounts: a cheap head turn, good to about +-0.5.
- Draw heads at 2000+ px per metre (they fill the frame), bodies at 1800, rooms at 200-330.
