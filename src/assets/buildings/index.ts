import type { CatalogEntry } from '../environment';
import { createBridgeStoneArch } from './bridgeStoneArch';
import { createBuildingModernBlock } from './buildingModernBlock';
import { createCabinWoodenRustic } from './cabinWoodenRustic';
import { createCastleFortressTower } from './castleFortressTower';
import { createCitySkylineModern, createCitySkylineOldTown } from './citySkylineFar';
import { createHouseMedievalCottage } from './houseMedievalCottage';
import { createRoadSignpost } from './roadSignpost';
import { createTentCampModular } from './tentCampModular';
import { createFenceWoodenPalisade, createWallStoneLow } from './wallFenceStrips';
import { createBuildingGarageFront, createHouseSuburb, createStreetLamp, createStreetUtilityPole } from './streetGaragePack';

export * from './bridgeStoneArch';
export * from './buildingModernBlock';
export * from './cabinWoodenRustic';
export * from './castleFortressTower';
export * from './citySkylineFar';
export * from './houseMedievalCottage';
export * from './roadSignpost';
export * from './tentCampModular';
export * from './wallFenceStrips';
export * from './streetGaragePack';

const here = 'src/assets/buildings/';

/** Batch 2. The registry is built from this list. */
export const buildingsCatalog: CatalogEntry[] = [
  { file: `${here}houseMedievalCottage.ts`, factory: 'createHouseMedievalCottage', create: createHouseMedievalCottage },
  { file: `${here}cabinWoodenRustic.ts`, factory: 'createCabinWoodenRustic', create: createCabinWoodenRustic },
  { file: `${here}castleFortressTower.ts`, factory: 'createCastleFortressTower', create: createCastleFortressTower },
  { file: `${here}buildingModernBlock.ts`, factory: 'createBuildingModernBlock', create: createBuildingModernBlock },
  { file: `${here}citySkylineFar.ts`, factory: 'createCitySkylineOldTown', create: createCitySkylineOldTown },
  { file: `${here}citySkylineFar.ts`, factory: 'createCitySkylineModern', create: createCitySkylineModern },
  { file: `${here}tentCampModular.ts`, factory: 'createTentCampModular', create: createTentCampModular },
  { file: `${here}bridgeStoneArch.ts`, factory: 'createBridgeStoneArch', create: createBridgeStoneArch },
  { file: `${here}wallFenceStrips.ts`, factory: 'createFenceWoodenPalisade', create: createFenceWoodenPalisade },
  { file: `${here}wallFenceStrips.ts`, factory: 'createWallStoneLow', create: createWallStoneLow },
  { file: `${here}roadSignpost.ts`, factory: 'createRoadSignpost', create: createRoadSignpost },
  // thriller pack
  { file: `${here}streetGaragePack.ts`, factory: 'createBuildingGarageFront', create: createBuildingGarageFront },
  { file: `${here}streetGaragePack.ts`, factory: 'createStreetUtilityPole', create: createStreetUtilityPole },
  { file: `${here}streetGaragePack.ts`, factory: 'createStreetLamp', create: createStreetLamp },
  { file: `${here}streetGaragePack.ts`, factory: 'createHouseSuburb', create: createHouseSuburb },
];
