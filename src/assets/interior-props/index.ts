import type { CatalogEntry } from '../environment';
import { createFurnitureBedSimple } from './furnitureBedSimple';
import { createFurnitureBookshelf } from './furnitureBookshelf';
import { createFurnitureChairWooden, createFurnitureThroneOrnate } from './furnitureChairsPack';
import { createFurnitureTableWooden } from './furnitureTableWooden';
import { createInteriorRoomShell } from './interiorRoomShell';
import { createLightCandle, createLightLantern, createLightWallTorch } from './lightingPropsPack';
import { createStoryChest, createStoryMapSheet, createStoryMoneyBag, createStoryOpenBook, createStoryScrollLetter } from './storyPropsPack';

export * from './furnitureBedSimple';
export * from './furnitureBookshelf';
export * from './furnitureChairsPack';
export * from './furnitureTableWooden';
export * from './interiorRoomShell';
export * from './lightingPropsPack';
export * from './storyPropsPack';

const here = 'src/assets/interior-props/';

/** Batch 3. The registry is built from this list. */
export const interiorCatalog: CatalogEntry[] = [
  { file: `${here}interiorRoomShell.ts`, factory: 'createInteriorRoomShell', create: createInteriorRoomShell },
  { file: `${here}furnitureTableWooden.ts`, factory: 'createFurnitureTableWooden', create: createFurnitureTableWooden },
  { file: `${here}furnitureChairsPack.ts`, factory: 'createFurnitureChairWooden', create: createFurnitureChairWooden },
  { file: `${here}furnitureChairsPack.ts`, factory: 'createFurnitureThroneOrnate', create: createFurnitureThroneOrnate },
  { file: `${here}furnitureBedSimple.ts`, factory: 'createFurnitureBedSimple', create: createFurnitureBedSimple },
  { file: `${here}furnitureBookshelf.ts`, factory: 'createFurnitureBookshelf', create: createFurnitureBookshelf },
  { file: `${here}lightingPropsPack.ts`, factory: 'createLightLantern', create: createLightLantern },
  { file: `${here}lightingPropsPack.ts`, factory: 'createLightWallTorch', create: createLightWallTorch },
  { file: `${here}lightingPropsPack.ts`, factory: 'createLightCandle', create: createLightCandle },
  { file: `${here}storyPropsPack.ts`, factory: 'createStoryChest', create: createStoryChest },
  { file: `${here}storyPropsPack.ts`, factory: 'createStoryScrollLetter', create: createStoryScrollLetter },
  { file: `${here}storyPropsPack.ts`, factory: 'createStoryMapSheet', create: createStoryMapSheet },
  { file: `${here}storyPropsPack.ts`, factory: 'createStoryMoneyBag', create: createStoryMoneyBag },
  { file: `${here}storyPropsPack.ts`, factory: 'createStoryOpenBook', create: createStoryOpenBook },
];
