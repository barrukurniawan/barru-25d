# barru-25d - Claude skill for 2.5D comic-ink story Shorts

A Claude Code skill that makes vertical story Shorts in a 2.5D ink look: drawings made by code, placed in a real 3D room, filmed by one moving camera with lens blur. No video generator, no paid API.

**Proofs** (placeholder computer voice):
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
registry.json         index: pick an archetype here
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
engine/parts3d.js     face, hair, beard, hands with options, for any 3D character
engine/cast3d.js      man, hat, grizzly for that engine
references/3d-engine.md  how to use it, recipes, limits
```
`npm run assets` rebuilds the SVG files, `npm run check` tests them against the style rules.
