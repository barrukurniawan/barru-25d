import type { CatalogEntry } from '../environment';
import { createUiStoryCallout } from './uiStoryCallout';
import { createVfxFireLoop } from './vfxFireLoop';
import { createVfxImpactComic } from './vfxImpactComic';
import { createVfxLightningBolt } from './vfxLightningBolt';
import { createVfxLightRays } from './vfxLightRays';
import { createVfxSmokeDust } from './vfxSmokeDust';
import { createVfxWeatherParticles } from './vfxWeatherParticles';
import { createVfxBreathDust, createVfxFloorScratches, createVfxGlow } from './vfxTracesPack';

export * from './uiStoryCallout';
export * from './vfxFireLoop';
export * from './vfxImpactComic';
export * from './vfxLightningBolt';
export * from './vfxLightRays';
export * from './vfxSmokeDust';
export * from './vfxWeatherParticles';
export * from './vfxTracesPack';

const here = 'src/assets/vfx/';

/** Batch 5. The registry is built from this list. */
export const vfxCatalog: CatalogEntry[] = [
  { file: `${here}vfxFireLoop.ts`, factory: 'createVfxFireLoop', create: createVfxFireLoop },
  { file: `${here}vfxSmokeDust.ts`, factory: 'createVfxSmokeDust', create: createVfxSmokeDust },
  { file: `${here}vfxWeatherParticles.ts`, factory: 'createVfxWeatherParticles', create: createVfxWeatherParticles },
  { file: `${here}vfxLightningBolt.ts`, factory: 'createVfxLightningBolt', create: createVfxLightningBolt },
  { file: `${here}vfxImpactComic.ts`, factory: 'createVfxImpactComic', create: createVfxImpactComic },
  { file: `${here}vfxLightRays.ts`, factory: 'createVfxLightRays', create: createVfxLightRays },
  { file: `${here}uiStoryCallout.ts`, factory: 'createUiStoryCallout', create: createUiStoryCallout },
  // thriller pack
  { file: `${here}vfxTracesPack.ts`, factory: 'createVfxFloorScratches', create: createVfxFloorScratches },
  { file: `${here}vfxTracesPack.ts`, factory: 'createVfxBreathDust', create: createVfxBreathDust },
  { file: `${here}vfxTracesPack.ts`, factory: 'createVfxGlow', create: createVfxGlow },
];
