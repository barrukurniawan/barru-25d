# Instructions for AI agents (any model)

This repository is a toolkit that draws vertical story videos (1080x1920, 24 fps) by code. You write one `film.js` per video; the engine draws it. No image or video model is needed.
You need: file access, a shell, Node, Google Chrome, ffmpeg. **You should also be able to look at images.** If you cannot, say so and ask the user to check `sheet.jpg` for you. Never claim that a picture looks right without having seen it.

## Read in this order
1. This file.
2. `examples/starter/film.js`: the smallest complete film, with comments.
3. `SKILL.md`: all rules, asset tables, pipeline, checklist.
4. Only when needed: `references/motions.md` (132 movements), `references/3d-engine.md` (3D characters), `references/body-templates.md` (drawn bodies), `references/style-analysis.md` (pacing, captions), `cinematic/SKILL.md` (camera and shot lists).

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
| `tools/` | makes and checks assets; `compare-films.mjs` shows whether a change damaged old films | when the library changes |

Never import from `src/` or `assets/` in a `film.js`: `Pack3`, `World3` and the `ASSETS` list bring everything.

## Workflow
Run everything from the root of the repository.
1. `./setup.sh` once. It ends with `ready`.
2. Propose the story and the shot list. Wait for the user's approval.
3. `mkdir -p films && cp -R examples/starter films/<name>`, or copy a closer example from `SKILL.md`. If the copied `film.js` calls `caption`, it needs its own `build/captions.json`.
4. Edit `film.js` and `script.json`.
5. `node engine/render.mjs films/<name> stills 0.5,2,3.5,5`, then look at `films/<name>/build/stills/sheet.jpg`. Fix and repeat until it is right.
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

These are ready as globals: `World3`, `Pack3`, `man3d`, `gent3d`, `toon3d`, `crowd3d`, `bear3d`, `West` (horse, revolver, hats, old west), `Motion`, `camKeys`, `caption`, `Stage`, `THREE`, `V3`. `World3` and `Pack3` are loaded only if the text `World3` occurs in the file.
Names that are taken, do not declare them again: `H, W, FPS, PAD, TAU, V3, Quat, v3, sd, nets, onto, Rig, Ink3, Light3, MOODS, HERO_LIGHT, PEOPLE, TOONS, Cloth, gent3d, toon3d, mouth3d, clothM, headWarp, lerp, clamp, smooth, rng, CROWD, CASTS, crowd3d, lightPerson, LVS, LFS, West`.

## Hard rules
- A film names the people it uses. Never loop over all of `TOONS`, `CROWD` or `PEOPLE`: these lists grow.
- Frames are rendered in parallel and out of order. Everything must follow from `t`. No `Date`, no `Math.random`, no counters that carry over.
- 1 unit = 1 metre, y up, ground at y = 0. A person is 1.75 m. The camera stands on the +z side and looks towards -z.
- **Every scene has exactly one main light.** Call `World3.mood(name, { at: [x, 0, z] })` at the start of `drawFrame` for every scene; `at` = feet of the main figure. Choose the name by what the scene means, not by habit: `node -e "const r=require('./registry.json');console.log(r.moods.map(m=>m.id+'  '+m.use).join('\n'))"`. Details: `SKILL.md`, section "Light".
- Pose characters inside `pre` of `World3.frame`, and use the time that `pre` receives.
- Take places, props, bodies and movements from the library. Do not invent names: if it is not in `registry.json` or in the guides, it does not exist.
- Do not edit `engine/`, `src/` or `assets/` for a single video.
- Never copy characters, names, logos or frames of other studios. Never invent facts about real people.
- Be open about the limits (section "Limits" in `SKILL.md` and `README.md`).

## When something fails
| Message or picture | Cause |
|---|---|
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
| no captions | `build/captions.json` is missing, or `caption(...)` is not called |

## If you change the library itself
Follow `BATCH_PLAN.md`, then `npm run typecheck`, `node tools/build-assets.mjs --registry` and `npm run check` (must print `ok` four times).

A change to `engine/`, `src/` or `assets/` can damage films that already look good. Before you report it as done:
```bash
npm run compare                          # all example films against the newest tag, every pixel
npm run compare -- light interior        # only some films while you work
```
It prints `ok` or names the pictures that changed and shows old, present and difference side by side. Look at them and tell the user which changes are wanted. Never say "nothing changed" without this run. Tags mark the versions the user has approved; set one only when the user agrees.
