export * from './core/build';
export * from './core/palette';
export * from './core/placement';
export * from './core/shapes';
export * from './core/themes';
export * from './core/toonStyle';
export * from './core/types';
export * from './assets/environment';
export * from './assets/buildings';

import { environmentCatalog, type CatalogEntry } from './assets/environment';
import { buildingsCatalog } from './assets/buildings';

/** Every 3D asset of the pack. New batches add their catalog here. */
export const catalog: CatalogEntry[] = [...environmentCatalog, ...buildingsCatalog];
