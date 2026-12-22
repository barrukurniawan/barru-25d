# barru-25d - Claude skill for 2.5D comic-ink story Shorts

A Claude Code skill that makes vertical story Shorts in a 2.5D ink look: drawings made by code, placed in a real 3D room, filmed by one moving camera with lens blur. No video generator, no paid API.

**Proofs** (placeholder computer voice):
- [`examples/kucing-pasar/proof.mp4`](examples/kucing-pasar/proof.mp4), 9.8 s: a cat, an angry market, a chase, a reveal
- [`examples/surat-terakhir/proof.mp4`](examples/surat-terakhir/proof.mp4), 8.6 s: a postman gets his first letter

Install:

    git clone https://github.com/barrukurniawan/barru-25d.git ~/.claude/skills/barru-25d
    ~/.claude/skills/barru-25d/setup.sh

Then ask Claude: "buat video style barru tentang ...".

Style studied from seven public Shorts by [Zelva Studio](https://www.youtube.com/@ZelvaStudio); all credit for the original look goes to them. This project is not affiliated with Zelva Studio and contains none of their footage, frames or characters. Method learned from [SciSam's video](https://www.youtube.com/watch?v=Woq60Io0qUM).

## Body templates
Headless bodies in one ink style; every video only swaps head, costume colours and props.

![Body templates](assets/gallery.png)
![Side views](assets/gallery-side.png)

```
SKILL.md              rules for the agent
style-rules.json      line, shadow, colour and head-socket rules
registry.json         index: pick an archetype here
assets/humans/        7 bodies without heads, front and side view (SVG + JSON)
assets/animals/       warhorse, quadruped-generic, bird-generic
assets/living-objects/ fire and smoke, tree, bush, plant
assets/heads/ props/  starter heads and props, meant to be replaced
assets/_template/     how to add a new archetype
tools/                build, validate, preview and compose
engine/bodies.js      plays the templates in a film, with moving joints
```
`npm run assets` rebuilds the SVG files, `npm run check` tests them against the style rules.
