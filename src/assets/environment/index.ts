import type { AssetInstance, CommonOptions } from '../../core/types';
import { createBushJagged, createBushRound, createRockBoulder, createRockCluster } from './foliageRocksPack';
import { createGroundCobblestone, createGroundGrass, createGroundSnow, createGroundSoil } from './groundStrips';
import { createHillsRollingMid } from './hillsRollingMid';
import { createMountainsRidgeFar } from './mountainsRidgeFar';
import { createCloudOvercast, createCloudPuffy, createCloudStorm } from './skyCloudsPack';
import { createTreeDead } from './trees/treeDead';
import { createTreeOak } from './trees/treeOak';
import { createTreePalm } from './trees/treePalm';
import { createTreePine } from './trees/treePine';
import { createWaterSurfaceStrip } from './waterSurfaceStrip';

export * from './foliageRocksPack';
export * from './groundStrips';
export * from './hillsRollingMid';
export * from './mountainsRidgeFar';
export * from './skyCloudsPack';
export * from './trees/treeDead';
export * from './trees/treeOak';
export * from './trees/treePalm';
export * from './trees/treePine';
export * from './waterSurfaceStrip';

export interface CatalogEntry {
  /** source file, relative to the repo */
  file: string;
  /** name of the exported factory */
  factory: string;
  create: (options?: CommonOptions) => AssetInstance;
}

const here = 'src/assets/environment/';

/** Batch 1. The registry is built from this list. */
export const environmentCatalog: CatalogEntry[] = [
  { file: `${here}skyCloudsPack.ts`, factory: 'createCloudPuffy', create: createCloudPuffy },
  { file: `${here}skyCloudsPack.ts`, factory: 'createCloudOvercast', create: createCloudOvercast },
  { file: `${here}skyCloudsPack.ts`, factory: 'createCloudStorm', create: createCloudStorm },
  { file: `${here}mountainsRidgeFar.ts`, factory: 'createMountainsRidgeFar', create: createMountainsRidgeFar },
  { file: `${here}hillsRollingMid.ts`, factory: 'createHillsRollingMid', create: createHillsRollingMid },
  { file: `${here}trees/treePine.ts`, factory: 'createTreePine', create: createTreePine },
  { file: `${here}trees/treeOak.ts`, factory: 'createTreeOak', create: createTreeOak },
  { file: `${here}trees/treeDead.ts`, factory: 'createTreeDead', create: createTreeDead },
  { file: `${here}trees/treePalm.ts`, factory: 'createTreePalm', create: createTreePalm },
  { file: `${here}foliageRocksPack.ts`, factory: 'createBushRound', create: createBushRound },
  { file: `${here}foliageRocksPack.ts`, factory: 'createBushJagged', create: createBushJagged },
  { file: `${here}foliageRocksPack.ts`, factory: 'createRockBoulder', create: createRockBoulder },
  { file: `${here}foliageRocksPack.ts`, factory: 'createRockCluster', create: createRockCluster },
  { file: `${here}groundStrips.ts`, factory: 'createGroundGrass', create: createGroundGrass },
  { file: `${here}groundStrips.ts`, factory: 'createGroundSoil', create: createGroundSoil },
  { file: `${here}groundStrips.ts`, factory: 'createGroundSnow', create: createGroundSnow },
  { file: `${here}groundStrips.ts`, factory: 'createGroundCobblestone', create: createGroundCobblestone },
  { file: `${here}waterSurfaceStrip.ts`, factory: 'createWaterSurfaceStrip', create: createWaterSurfaceStrip },
];
