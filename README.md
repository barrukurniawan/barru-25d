# barru-25d - Claude skill for 2.5D comic-ink story Shorts

A Claude Code skill that makes vertical story Shorts in a 2.5D ink look: drawings made by code, placed in a real 3D room, filmed by one moving camera with lens blur. No video generator, no paid API.

**Proofs** (placeholder computer voice):
- [`examples/interior/proof.mp4`](examples/interior/proof.mp4), 13.5 s: five rooms: a letter by candle light, a map, a throne, a treasure chest, a bear beside the bed (music only)
- [`examples/buildings/proof.mp4`](examples/buildings/proof.mp4), 12.5 s: a 3D man and a 3D grizzly in 3D places: village, bridge, night camp, castle, city (music only)
- [`examples/environment/proof.mp4`](examples/environment/proof.mp4), 10 s: nature, four places in four times of day (music only)
- [`examples/grizzly-attack-3d/proof.mp4`](examples/grizzly-attack-3d/proof.mp4), 8.2 s: the grizzly attack with real 3D characters in three.js, one unbroken camera that goes round them (drawn blood)
- [`examples/grizzly-attack/proof.mp4`](examples/grizzly-attack/proof.mp4), 8.2 s: a grizzly attack, giant animal, whip pan, dive to a top view, face on the ground (drawn blood)
- [`examples/kucing-pasar/proof.mp4`](examples/kucing-pasar/proof.mp4), 9.8 s: a cat, an angry market, a chase, a reveal
- [`examples/surat-terakhir/proof.mp4`](examples/surat-terakhir/proof.mp4), 8.6 s: a postman gets his first letter

Install:

    git clone https://github.com/barrukurniawan/barru-25d.git ~/.claude/skills/barru-25d
    ~/.claude/skills/barru-25d/setup.sh

`setup.sh` also links the second skill, **barru-cinematic** (`cinematic/SKILL.md`): shot lists, multiplane camera, attack recipe, hidden cuts.

Then ask Claude: "buat video style barru tentang ..." or "buat adegan sinematik ...".

Style studied from seven public Shorts by [Zelva Studio](https://www.youtube.com/@ZelvaStudio); all credit for the original look goes to them. This project is not affiliated with Zelva Studio and contains none of their footage, frames or characters. Method learned from [SciSam's video](https://www.youtube.com/watch?v=Woq60Io0qUM).

## Ready movements
130 movements for the 3D man and the 3D bear, by name: everyday (walk, run, sit, sleep, pick up, wave), work, feelings, prayer, fight, strange (crawl, zombie, moonwalk, slip, levitate) and dance. `Motion.track(man, [['walk', { to: [2, 0] }], ['wave'], ['faint']])` plays them one after the other with soft joints. Video: [`examples/motions/proof.mp4`](examples/motions/proof.mp4), 14 s. Guide: [`references/motions.md`](references/motions.md).

![All movements of the man](assets/gallery-motions.jpg)
![All movements of the bear](assets/gallery-motions-bear.jpg)

## 3D world pack
43 places and things as real three.js geometry, drawn by the same ink engine as the 3D characters: sky, mountains, hills, trees, rocks, ground, water, houses, a castle, a city block, two skylines, a camp, a bridge, fences, a signpost, rooms with furniture, lamps, a treasure chest, letters, maps and books. People sit on the chairs, lie in the bed and hold the props by one call each. One call changes the time of day: `World3.theme('night')`. Batch 3 of 5, the plan is in [`BATCH_PLAN.md`](BATCH_PLAN.md).

![Five rooms with the man and the grizzly](assets/gallery-interior.jpg)
![All 14 interior assets](assets/gallery-interior-assets.jpg)

![3D man and grizzly in five places](assets/gallery-buildings.jpg)
![All 11 buildings](assets/gallery-buildings-assets.jpg)

![Four places, four times of day](assets/gallery-environment.jpg)
![All 18 nature assets](assets/gallery-environment-assets.jpg)

## Body templates
Headless bodies in one ink style; every video only swaps head, costume colours and props.

![Body templates](assets/gallery.png)
![Side views](assets/gallery-side.png)
![Frontier pack](assets/gallery-frontier.png)
![Frontier props](assets/gallery-frontier-props.png)

```
SKILL.md              rules for the agent
cinematic/SKILL.md    camera and shot directing
style-rules.json      line, shadow, colour and head-socket rules
registry.json         index: pick an archetype (assets) or a 3D asset (assets3d) here
BATCH_PLAN.md         roadmap of the 3D asset pack
src/core/             toon material, ink, themes, depth zones, tiles, shapes, carpenter's tools (build.ts)
src/assets/environment/ 3D sky, mountains, hills, trees, rocks, ground, water
src/assets/buildings/ 3D houses, castle, city, camp, bridge, fences, signpost
src/assets/interior-props/ 3D rooms, furniture, lamps, chest, letter, map, book
assets/humans/        bodies without heads (SVG + JSON); 7 of them also from the side
assets/animals/       grizzly-colossal, wolf-predator, warhorse, maggots, ribcage, ...
assets/living-and-props/ campfire, log, stretcher, palisade, rifle, shovel, camera, ...
assets/living-objects/ fire and smoke, tree, bush, plant
assets/heads/ props/  starter heads and props, meant to be replaced
assets/_template/     how to add a new archetype
tools/                build, validate, preview, compose, mount-head
engine/multiplane.js  flat planes at real distances, one camera
engine/bodies.js      plays the templates in a film, with moving joints
engine/ink3d.js       3D characters in the ink look: shapes, bones, fur, light, lens
engine/motion*.js     ready movements for the 3D characters
engine/parts3d.js     face, hair, beard, hands with options, for any 3D character
engine/cast3d.js      man, hat, grizzly for that engine
engine/world3d.js     films with the 3D pack: places, characters, time of day, lamps, all drawn by ink3d.js
references/3d-engine.md  how to use it, recipes, limits
```
`npm run assets` rebuilds the SVG files and the registry, `npm run motions` rebuilds the movement tables, `npm run check` tests drawn assets, 3D assets and movements against the rules, `npm run typecheck` checks the code in `src/`.
