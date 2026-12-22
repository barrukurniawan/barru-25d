export * from './core/palette';
export * from './core/placement';
export * from './core/shapes';
export * from './core/themes';
export * from './core/toonStyle';
export * from './core/types';
export * from './assets/environment';

import { environmentCatalog, type CatalogEntry } from './assets/environment';

/** Every 3D asset of the pack. New batches add their catalog here. */
export const catalog: CatalogEntry[] = [...environmentCatalog];
