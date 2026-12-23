import type { CatalogEntry } from '../environment';
import { createFurnitureBedSimple } from './furnitureBedSimple';
import { createFurnitureBookshelf } from './furnitureBookshelf';
import { createFurnitureChairWooden, createFurnitureThroneOrnate } from './furnitureChairsPack';
import { createFurnitureTableWooden } from './furnitureTableWooden';
import { createInteriorRoomShell } from './interiorRoomShell';
import { createLightCandle, createLightLantern, createLightWallTorch } from './lightingPropsPack';
import { createStoryChest, createStoryMapSheet, createStoryMoneyBag, createStoryOpenBook, createStoryScrollLetter } from './storyPropsPack';
import { createRoomModern } from './roomModern';
import { createScreenCrtTv, createScreenFlatTv, createScreenLaptop } from './screensPack';
import { createLampDesk, createLampHanging } from './modernLampsPack';
import { createCameraTripod, createChairFolding, createGarageShutter, createPegboardTools, createPlasticSheet } from './garagePropsPack';
import { createBedIron, createBoardNotice, createCabinetTv, createChairOffice, createConcreteBlock, createDeskOffice, createPlantPot, createPrisonBars, createSofaTwoSeat } from './modernFurniturePack';

export * from './furnitureBedSimple';
export * from './furnitureBookshelf';
export * from './furnitureChairsPack';
export * from './furnitureTableWooden';
export * from './interiorRoomShell';
export * from './lightingPropsPack';
export * from './storyPropsPack';
export * from './roomModern';
export * from './screensPack';
export * from './modernLampsPack';
export * from './garagePropsPack';
export * from './modernFurniturePack';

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
  // thriller pack
  { file: `${here}roomModern.ts`, factory: 'createRoomModern', create: createRoomModern },
  { file: `${here}screensPack.ts`, factory: 'createScreenCrtTv', create: createScreenCrtTv },
  { file: `${here}screensPack.ts`, factory: 'createScreenFlatTv', create: createScreenFlatTv },
  { file: `${here}screensPack.ts`, factory: 'createScreenLaptop', create: createScreenLaptop },
  { file: `${here}modernLampsPack.ts`, factory: 'createLampHanging', create: createLampHanging },
  { file: `${here}modernLampsPack.ts`, factory: 'createLampDesk', create: createLampDesk },
  { file: `${here}garagePropsPack.ts`, factory: 'createChairFolding', create: createChairFolding },
  { file: `${here}garagePropsPack.ts`, factory: 'createCameraTripod', create: createCameraTripod },
  { file: `${here}garagePropsPack.ts`, factory: 'createPegboardTools', create: createPegboardTools },
  { file: `${here}garagePropsPack.ts`, factory: 'createPlasticSheet', create: createPlasticSheet },
  { file: `${here}garagePropsPack.ts`, factory: 'createGarageShutter', create: createGarageShutter },
  { file: `${here}modernFurniturePack.ts`, factory: 'createDeskOffice', create: createDeskOffice },
  { file: `${here}modernFurniturePack.ts`, factory: 'createChairOffice', create: createChairOffice },
  { file: `${here}modernFurniturePack.ts`, factory: 'createBoardNotice', create: createBoardNotice },
  { file: `${here}modernFurniturePack.ts`, factory: 'createSofaTwoSeat', create: createSofaTwoSeat },
  { file: `${here}modernFurniturePack.ts`, factory: 'createCabinetTv', create: createCabinetTv },
  { file: `${here}modernFurniturePack.ts`, factory: 'createPlantPot', create: createPlantPot },
  { file: `${here}modernFurniturePack.ts`, factory: 'createBedIron', create: createBedIron },
  { file: `${here}modernFurniturePack.ts`, factory: 'createConcreteBlock', create: createConcreteBlock },
  { file: `${here}modernFurniturePack.ts`, factory: 'createPrisonBars', create: createPrisonBars },
];
