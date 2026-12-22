# Adding a new archetype

**A. With code (recommended, ink and shadow come out right by themselves)**
1. Copy `tools/archetypes/_template.mjs` to `tools/archetypes/<id>.mjs`; keep only the body (or only the head); set `id` and `category` (`humans`, `animals`, `living-objects`, `heads`, `props`).
2. Decide the ONE shape first (trapezoid, pear, oval, bell, cylinder, barrel) and move the torso points. Look at the black silhouette at 80 px: can you still tell who it is?
3. `node tools/build-assets.mjs <id>` writes the SVG, the JSON and `registry.json`.
4. `node tools/validate-assets.mjs` must say `ok`. Then look: `node tools/preview.mjs out.png 900 assets/humans/<id>.svg`, and once with a head: `node tools/compose.mjs spec.json out.svg`.

**B. Drawn by hand (Illustrator, Figma, Inkscape)**
1. Start from `template-body.svg` + `template-body.json` in this folder.
2. Keep the group ids, `data-pivot`, the matching `transform-origin`, the CSS variables, `data-z`, and the class names (`skin`, `primary`, ... and `*-sh` for the shadow tone). Only `<g>`, `<path>`, `<clipPath>`. Expand strokes to outlines, ink colour `#141414`.
3. Put both files in `assets/<category>/`, run `node tools/build-assets.mjs --registry` and `node tools/validate-assets.mjs`.

| Category | Required layers |
|---|---|
| humans | `torso`, `leftArm` / `rightArm` (UpperArm, Forearm, Hand), `legs` (leftLeg, rightLeg), `backCloak`, `frontAccessories`, `headSocket` > `neckAnchor` + `neckAnchor`, `headScale`, `zIndex` |
| animals with the head built in (`contract: 'animal-anatomy'`) | `torso`, `furRuff`, `head` with `jaw`, `frontLegs`, `backLegs`, `tail` |
| animals | `body`, `legs`, `tail`, `headSocket` + `neckAnchor`, `headScale`, `zIndex` |
| living-objects | none fixed; give moving parts their own group and pivot |
| heads | `socket`; usual groups `headBack`, `skull`, `mouth`, `eyes`, `blink`, `brows`, `headFront` |
| props | `socket` = the point inside the gripping hand |
