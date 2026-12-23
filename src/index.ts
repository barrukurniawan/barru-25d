export * from './core/build';
export * from './core/flame';
export * from './core/modern';
export * from './core/palette';
export * from './core/placement';
export * from './core/shapes';
export * from './core/text';
export * from './core/themes';
export * from './core/toonStyle';
export * from './core/types';
export * from './core/vehicle';
export * from './core/vfx';
export * from './assets/environment';
export * from './assets/buildings';
export * from './assets/interior-props';
export * from './assets/crowd-vehicles';
export * from './assets/vfx';

import { environmentCatalog, type CatalogEntry } from './assets/environment';
import { buildingsCatalog } from './assets/buildings';
import { interiorCatalog } from './assets/interior-props';
import { crowdVehicleCatalog } from './assets/crowd-vehicles';
import { vfxCatalog } from './assets/vfx';

/** Every 3D asset of the pack. New batches add their catalog here. */
export const catalog: CatalogEntry[] = [...environmentCatalog, ...buildingsCatalog, ...interiorCatalog, ...crowdVehicleCatalog, ...vfxCatalog];
