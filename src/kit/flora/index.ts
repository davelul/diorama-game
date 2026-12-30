/** Everything that grows. `plant(engine, name, spots, opts)` with spots from `scatter()`. See docs/kit-land.md for the catalogue. */
import '../trees';
import './small';
import './sea';
export { plant, plantGeometry, definePlants, PLANTS, type PlantOpts, type PlantSpec, type PlantStyle, type Brush, type Lod } from './plant';
export { Sculpt, rgb, type V3 } from './sculpt';
export { floraMaterial, type FloraLook, type FloraMat } from './material';
export { BEND, setBend, WIND_GLSL, windUniforms, TRANS_PARS, TRANS_PHYS } from './wind';
export { SPRAYS, sprayBank, type SprayName } from './sprays';
