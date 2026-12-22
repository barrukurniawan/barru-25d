import type { CatalogEntry } from '../environment';
import { createCrowdSilhouetteStrip } from './crowdSilhouetteStrip';
import { createVehicleModernCar } from './vehicleModernCar';
import { createVehicleRowboat } from './vehicleRowboat';
import { createVehicleSailingShip } from './vehicleSailingShip';
import { createVehicleWoodenCart } from './vehicleWoodenCart';

export * from './crowdSilhouetteStrip';
export * from './vehicleModernCar';
export * from './vehicleRowboat';
export * from './vehicleSailingShip';
export * from './vehicleWoodenCart';

const here = 'src/assets/crowd-vehicles/';

/** Batch 4. The registry is built from this list. */
export const crowdVehicleCatalog: CatalogEntry[] = [
  { file: `${here}crowdSilhouetteStrip.ts`, factory: 'createCrowdSilhouetteStrip', create: createCrowdSilhouetteStrip },
  { file: `${here}vehicleWoodenCart.ts`, factory: 'createVehicleWoodenCart', create: createVehicleWoodenCart },
  { file: `${here}vehicleRowboat.ts`, factory: 'createVehicleRowboat', create: createVehicleRowboat },
  { file: `${here}vehicleSailingShip.ts`, factory: 'createVehicleSailingShip', create: createVehicleSailingShip },
  { file: `${here}vehicleModernCar.ts`, factory: 'createVehicleModernCar', create: createVehicleModernCar },
];
