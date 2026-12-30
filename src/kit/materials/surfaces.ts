/**
 * Surface presets. A surface = a *coat* (tint × texture) over a *core* that shows where the coat is worn through:
 * paint over wood, patina over copper, enamel over tin, weathered skin over fresh stone. Wear grows on bevels automatically.
 * All presets render with the same shader, so a Batch may mix any of them in one draw call.
 */
import type { TexName } from '../textures';

export interface SurfaceDef {
  /** TextureForge layer */
  tex: TexName | (string & {});
  /** default coat tint (sRGB); overridden per part by `color` */
  color: string;
  /** texture enlargement (1 = natural size of the recipe) */
  tile?: number;
  /** relief strength, 1 = natural */
  normal?: number;
  /** roughness = texture × rough + roughAdd */
  rough?: number; roughAdd?: number;
  /** metalness of coat and core */
  metal?: number; coreMetal?: number;
  /** what is underneath */
  core?: string; coreRough?: number;
  /** 0 = pristine … 0.5 = half of the coat gone, everywhere */
  wear?: number;
  /** extra wear on convex bevels */
  edge?: number;
  /** darkening of crevices, foot of walls, under eaves */
  dirt?: number; dirtColor?: string;
  /** soft fuzz at grazing angles (cloth, moss, snow) */
  sheen?: number;
  /** light bleeding through thin material (paper, sails, leaves) */
  translucent?: number;
  /** emitted light (HDR multiplier of the tint) + how much it depends on night (1 = only at night) + flicker 0..1 */
  emissive?: number; night?: number; flicker?: number;
  /** slow colour drift over world space, 0..1 */
  macro?: number;
  /** texture for the sawn ends of planks/logs (projection along the part's long axis) */
  end?: TexName | null;
}

const WOODY = { end: 'endgrain' as const, core: '#d8b489', coreRough: 0.75, dirt: 0.55, dirtColor: '#4a3524', macro: 0.35 };
const ROCKY = { core: '#d9d2c4', coreRough: 0.9, edge: 0.28, dirt: 0.6, dirtColor: '#4b4638', macro: 0.45 };
const CLOTH = { sheen: 0.55, macro: 0.2, dirt: 0.35, dirtColor: '#5b4a3a', core: '#e8dcc4', edge: 0 };

const DEFS = {
  // ---- wood: grain runs along the part's longest axis, sawn ends show rings
  'wood': { tex: 'wood', color: '#b98d5f', edge: 0.3, ...WOODY },
  'wood.light': { tex: 'wood', color: '#dcb382', edge: 0.2, ...WOODY },
  'wood.dark': { tex: 'wood', color: '#6d4429', edge: 0.34, ...WOODY, core: '#a9764a' },
  'wood.walnut': { tex: 'wood', color: '#5a3a27', edge: 0.2, rough: 0.62, ...WOODY, core: '#8e6242' },
  'wood.varnish': { tex: 'wood', color: '#a2632f', edge: 0.24, rough: 0.3, normal: 0.5, ...WOODY },
  'wood.tar': { tex: 'plank', color: '#2e2219', edge: 0.32, rough: 0.72, ...WOODY, core: '#6b4a30', dirt: 0.4 },
  'wood.old': { tex: 'plank', color: '#9b8b78', edge: 0.3, ...WOODY, core: '#c9b69a' },
  'wood.rough': { tex: 'plank', color: '#a07b54', edge: 0.3, ...WOODY },
  'wood.drift': { tex: 'plank', color: '#b9b0a2', edge: 0.2, ...WOODY, core: '#d6cbb8' },
  'wood.paint': { tex: 'paintwood', color: '#b8402e', edge: 0.42, wear: 0.16, ...WOODY, core: '#b99a78' },
  'wood.paint.new': { tex: 'paintwood', color: '#e9e2d2', edge: 0.26, wear: 0.02, ...WOODY },
  'wood.paint.worn': { tex: 'paintwood', color: '#5f7f86', edge: 0.5, wear: 0.4, ...WOODY, core: '#a08f7c' },
  'log': { tex: 'log', color: '#a9794c', edge: 0, ...WOODY },
  'log.old': { tex: 'log', color: '#8a7a66', edge: 0, ...WOODY },
  'log.tar': { tex: 'log', color: '#3a2a1d', edge: 0, rough: 0.8, ...WOODY, core: '#6b4a30' },
  'bark': { tex: 'bark', color: '#8d7664', ...WOODY, edge: 0 },
  'bark.dark': { tex: 'bark', color: '#5c5048', ...WOODY, edge: 0 },
  'birch': { tex: 'birch', color: '#f1ece2', ...WOODY, edge: 0, dirt: 0.3 },
  'shingle': { tex: 'cedar', color: '#a58366', edge: 0.24, ...WOODY, end: null, core: '#d2b593' },
  'shingle.old': { tex: 'cedar', color: '#8d8a84', edge: 0.24, ...WOODY, end: null, core: '#b5a590' },
  'shingle.tar': { tex: 'cedar', color: '#33271e', edge: 0.3, rough: 0.8, ...WOODY, end: null, core: '#6f5138' },
  'cork': { tex: 'cork', color: '#c99a63', macro: 0.1, dirt: 0.2 },
  'wicker': { tex: 'wicker', color: '#b98a52', macro: 0.2, dirt: 0.5, dirtColor: '#4a3018' },
  // ---- stone & masonry
  'stone': { tex: 'stone', color: '#a9a49a', ...ROCKY },
  'stone.dark': { tex: 'stone', color: '#6f7278', ...ROCKY, core: '#a7a9ab' },
  'stone.warm': { tex: 'stone', color: '#c2a988', ...ROCKY, core: '#e6d3b4' },
  'sandstone': { tex: 'stone', color: '#d9a873', ...ROCKY, core: '#f0cd9e', normal: 0.9 },
  'limestone': { tex: 'stone', color: '#cfc7b0', ...ROCKY, core: '#ece5d2' },
  'basalt': { tex: 'stone', color: '#3f3e45', ...ROCKY, core: '#77757c', rough: 0.85 },
  'granite': { tex: 'stone', color: '#8f8b8a', ...ROCKY },
  'rock': { tex: 'rock', color: '#8d8a85', ...ROCKY, edge: 0.2 },
  'rock.warm': { tex: 'rock', color: '#c49a6d', ...ROCKY, edge: 0.2 },
  'rock.dark': { tex: 'rock', color: '#4c4a50', ...ROCKY, edge: 0.2 },
  'mortar': { tex: 'plaster', color: '#b3a68f', normal: 1.6, ...ROCKY, edge: 0 },
  'wall.ashlar': { tex: 'ashlar', color: '#b5ad9d', ...ROCKY },
  'wall.rubble': { tex: 'rubble', color: '#a39c90', ...ROCKY },
  'wall.brick': { tex: 'brick', color: '#a9553b', ...ROCKY, core: '#c98262' },
  'cobble': { tex: 'cobble', color: '#8f8c89', ...ROCKY, edge: 0 },
  'gravel': { tex: 'gravel', color: '#aaa396', ...ROCKY, edge: 0 },
  'brick': { tex: 'terracotta', color: '#a9573e', ...ROCKY, normal: 1.5, core: '#cf8a69' },
  'plaster': { tex: 'plaster', color: '#efe6d3', core: '#c4a57f', coreRough: 0.95, edge: 0.22, wear: 0.06, dirt: 0.55, dirtColor: '#6d6250', macro: 0.35 },
  'plaster.old': { tex: 'plaster', color: '#e0d2b8', core: '#a98464', coreRough: 0.95, edge: 0.3, wear: 0.3, dirt: 0.7, dirtColor: '#5f543f', macro: 0.6 },
  'mudbrick': { tex: 'plaster', color: '#cf9f6e', normal: 1.7, core: '#b07f51', coreRough: 0.95, edge: 0.3, wear: 0.2, dirt: 0.5, dirtColor: '#6d4d30', macro: 0.5 },
  'concrete': { tex: 'concrete', color: '#a6a49e', ...ROCKY },
  'asphalt': { tex: 'asphalt', color: '#4a4c52', ...ROCKY, edge: 0 },
  'marble': { tex: 'marble', color: '#f2efe9', core: '#ffffff', coreRough: 0.5, edge: 0.1, dirt: 0.35, dirtColor: '#7a6f5f', macro: 0.1 },
  'marble.dark': { tex: 'marble', color: '#3c4a46', core: '#8fa09a', coreRough: 0.4, edge: 0.1, dirt: 0.2, macro: 0.1 },
  // ---- roofing
  'slate': { tex: 'slate', color: '#5d6672', ...ROCKY, core: '#8f98a3', edge: 0.34 },
  'slate.green': { tex: 'slate', color: '#66756a', ...ROCKY, core: '#95a498', edge: 0.34 },
  'slate.purple': { tex: 'slate', color: '#6b5f70', ...ROCKY, core: '#9c90a2', edge: 0.34 },
  'terracotta': { tex: 'terracotta', color: '#c0653f', ...ROCKY, core: '#de9468', edge: 0.3 },
  'terracotta.glazed': { tex: 'ceramic', color: '#2f6b5e', core: '#b9764f', coreRough: 0.9, edge: 0.34, wear: 0.05, dirt: 0.4, macro: 0.3 },
  'thatch': { tex: 'thatch', color: '#d3b071', macro: 0.45, dirt: 0.5, dirtColor: '#5c4526', sheen: 0.1 },
  'thatch.old': { tex: 'thatch', color: '#9c8a6b', macro: 0.5, dirt: 0.6, dirtColor: '#4a3c28', sheen: 0.1 },
  'straw': { tex: 'straw', color: '#e0bd6c', macro: 0.35, dirt: 0.5, dirtColor: '#6b4e22', sheen: 0.12 },
  // ---- ground
  'sand': { tex: 'sand', color: '#dcc194', macro: 0.35, dirt: 0.2 },
  'dirt': { tex: 'dirt', color: '#8a6a4a', macro: 0.5, dirt: 0.4 },
  'grass': { tex: 'grass', color: '#7f9450', macro: 0.6, dirt: 0.3, dirtColor: '#3d3b1c', sheen: 0.25 },
  'moss': { tex: 'moss', color: '#83944a', macro: 0.5, dirt: 0.4, dirtColor: '#333619', sheen: 0.5 },
  'snow': { tex: 'snow', color: '#f4f8ff', macro: 0.06, dirt: 0.15, dirtColor: '#9fb7da', sheen: 0.2, translucent: 0.1 },
  'ice': { tex: 'ice', color: '#a9d8ea', macro: 0.2, dirt: 0.15, dirtColor: '#2c6f94', core: '#ffffff', coreRough: 0.5, edge: 0.3 },
  // ---- cloth & craft
  'linen': { tex: 'linen', color: '#e9dfca', tile: 0.7, translucent: 0.35, ...CLOTH },
  'canvas': { tex: 'linen', color: '#d9c9a4', tile: 0.85, normal: 0.8, translucent: 0.3, ...CLOTH },
  'silk': { tex: 'linen', color: '#c33a3a', tile: 0.32, normal: 0.35, rough: 0.5, translucent: 0.4, ...CLOTH, sheen: 0.9 },
  'felt': { tex: 'felt', color: '#5f7d52', ...CLOTH, sheen: 0.9 },
  'knit': { tex: 'knit', color: '#c9483a', ...CLOTH, sheen: 0.7 },
  'leather': { tex: 'leather', color: '#8a5631', edge: 0.3, core: '#c79a6b', coreRough: 0.8, macro: 0.3, dirt: 0.4 },
  'rope': { tex: 'rope', color: '#c9a873', ...CLOTH, sheen: 0.2 },
  'rope.dark': { tex: 'rope', color: '#6d5a45', ...CLOTH, sheen: 0.2 },
  'paper': { tex: 'paper', color: '#f0e6cf', translucent: 0.45, macro: 0.12, dirt: 0.25, dirtColor: '#a07d4d', sheen: 0.12 },
  'cardboard': { tex: 'paper', color: '#b98d5d', macro: 0.12, dirt: 0.3, normal: 1.4, core: '#d8b98d', edge: 0.4 },
  'bone': { tex: 'ceramic', color: '#e8dcc0', rough: 1.5, roughAdd: 0.15, dirt: 0.6, dirtColor: '#8a6b40' },
  // ---- metal & finishes
  'brass': { tex: 'metal', color: '#b8934f', metal: 1, core: '#f0c878', coreMetal: 1, coreRough: 0.2, edge: 0.5, wear: 0.14, dirt: 0.7, dirtColor: '#3a2a10', macro: 0.25 },
  'brass.polished': { tex: 'metal', color: '#e3b45c', metal: 1, rough: 0.55, core: '#ffdf96', coreMetal: 1, coreRough: 0.12, edge: 0.3, dirt: 0.5, dirtColor: '#4a3410', macro: 0.1 },
  'gold': { tex: 'metal', color: '#f0bb55', metal: 1, rough: 0.7, core: '#a3482c', coreMetal: 0, coreRough: 0.7, edge: 0.32, wear: 0.05, dirt: 0.6, dirtColor: '#4a2c10' },
  'copper': { tex: 'metal', color: '#b87455', metal: 1, core: '#f2a67c', coreMetal: 1, coreRough: 0.22, edge: 0.5, wear: 0.14, dirt: 0.6, dirtColor: '#2e1a12', macro: 0.3 },
  'copper.patina': { tex: 'patina', color: '#6fae98', metal: 0, core: '#8f6546', coreMetal: 0.9, coreRough: 0.5, edge: 0.4, wear: 0.24, dirt: 0.5, dirtColor: '#3d3a2c', macro: 0.4 },
  'steel': { tex: 'metal', color: '#a9adb3', metal: 1, core: '#e4e8ec', coreMetal: 1, coreRough: 0.2, edge: 0.5, wear: 0.12, dirt: 0.6, dirtColor: '#2a2724', macro: 0.15 },
  'tin': { tex: 'metal', color: '#c3c2bd', metal: 1, rough: 1.2, core: '#f0efe8', coreMetal: 1, coreRough: 0.28, edge: 0.4, dirt: 0.6, dirtColor: '#3a362f', macro: 0.2 },
  'iron': { tex: 'iron', color: '#4b4c50', metal: 0.85, core: '#9b9ca0', coreMetal: 1, coreRough: 0.35, edge: 0.5, dirt: 0.5, dirtColor: '#2a1c14', macro: 0.2 },
  'iron.rusty': { tex: 'iron', color: '#55504e', metal: 0.75, core: '#8a4524', coreMetal: 0, coreRough: 0.95, edge: 0.3, wear: 0.42, dirt: 0.5, dirtColor: '#3a1c10', macro: 0.4 },
  'rust': { tex: 'rust', color: '#9a5a3a', core: '#5a3420', edge: 0.1, dirt: 0.5, dirtColor: '#2e1810', macro: 0.4 },
  'enamel': { tex: 'enamel', color: '#c23b2e', core: '#8d8a84', coreMetal: 0.9, coreRough: 0.45, edge: 0.3, wear: 0.08, dirt: 0.3, macro: 0.05 },
  'enamel.worn': { tex: 'enamel', color: '#3e6e8e', core: '#6b4a38', coreMetal: 0.3, coreRough: 0.8, edge: 0.44, wear: 0.36, dirt: 0.5, macro: 0.1 },
  'lacquer': { tex: 'lacquer', color: '#a3241c', core: '#3a1712', coreRough: 0.5, edge: 0.3, dirt: 0.3, macro: 0.05 },
  'ceramic': { tex: 'ceramic', color: '#f0ece0', core: '#b9764f', coreRough: 0.9, edge: 0.18, dirt: 0.4, dirtColor: '#6b5a45', macro: 0.05 },
  'coral': { tex: 'coral', color: '#ff7f6b', core: '#fff0e0', edge: 0.1, dirt: 0.5, dirtColor: '#7a2f4a', macro: 0.4, sheen: 0.2, translucent: 0.12 },
  // ---- plain & light
  'matte': { tex: 'stone', color: '#cccccc', normal: 0.35, macro: 0.1, dirt: 0.2 },
  'coal': { tex: 'rock', color: '#1c1b1d', tile: 0.12, rough: 0.6, core: '#5a5a60', edge: 0.2, dirt: 0.2 },
  /** lit from inside: lantern panes, candle flames, lamp glass. Always a little on, full at night */
  'glow': { tex: 'paper', color: '#ffb45a', emissive: 5, night: 0.85, flicker: 0.12, macro: 0 },
  'glow.paper': { tex: 'paper', color: '#ffcf8a', emissive: 2.2, night: 0.95, flicker: 0.08, translucent: 0.5, macro: 0 },
  'glow.fire': { tex: 'lacquer', color: '#ff7a2a', emissive: 9, night: 0, flicker: 0.45, macro: 0 },
  'glow.always': { tex: 'lacquer', color: '#ffffff', emissive: 4, night: 0, flicker: 0, macro: 0 },
} satisfies Record<string, SurfaceDef>;

export type SurfaceName = keyof typeof DEFS;
export const SURFACES: Record<string, SurfaceDef> = DEFS;

/** What can lie on up-facing surfaces. */
export type TopKind = 'none' | 'snow' | 'moss' | 'sand' | 'dust' | 'ash' | 'grass';
export interface TopDef { tex: TexName; color: string; tile: number; rough: number; sheen: number; /** up-ness where it starts/ends */ lo: number; hi: number; /** how much it fills crevices first */ crevice: number }
export const TOPS: Record<Exclude<TopKind, 'none'>, TopDef> = {
  snow: { tex: 'snow', color: '#f6faff', tile: 1, rough: 1, sheen: 0.2, lo: 0.42, hi: 0.72, crevice: 0.25 },
  moss: { tex: 'moss', color: '#8ea245', tile: 0.7, rough: 1, sheen: 0.5, lo: 0.2, hi: 0.95, crevice: 0.9 },
  sand: { tex: 'sand', color: '#dcc194', tile: 1, rough: 1, sheen: 0, lo: 0.55, hi: 0.9, crevice: 0.8 },
  dust: { tex: 'plaster', color: '#b9ad9a', tile: 1, rough: 1, sheen: 0.15, lo: 0.4, hi: 1.05, crevice: 0.5 },
  ash: { tex: 'dirt', color: '#4a4648', tile: 1, rough: 1, sheen: 0, lo: 0.4, hi: 1.0, crevice: 0.6 },
  grass: { tex: 'grass', color: '#8aa650', tile: 0.8, rough: 1, sheen: 0.25, lo: 0.6, hi: 0.85, crevice: 0.3 },
};
export const TOP_KINDS = Object.keys(TOPS) as Exclude<TopKind, 'none'>[];
