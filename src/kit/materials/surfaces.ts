/**
 * Surface presets. A surface = a coat of paint (tint × how the layer is drawn) over a *core* that shows in the few places where the coat is chipped:
 * paint over wood, patina over copper, plaster over brick. Every part gets its edge strokes, its washes and its shade by itself.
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
  /** how strongly the brush strokes of the layer show (1) and its drawn lines (1) */
  tone?: number; line?: number;
  /** light stroke along upper edges and dark one along the foot, 0..1 (0.7) */
  edge?: number;
  /** strength of the ink line around it, 0..1 (0.5); 0 for things that dissolve into strokes: thatch, grass, snow */
  ink?: number;
  /** big washes across neighbouring parts, 0..1 (1) */
  macro?: number;
  /** above 0.5 = plain paint. Below it the thing is polished: one hard highlight and a two-tone reflection, the smaller the crisper */
  rough?: number;
  /** metalness of coat and core */
  metal?: number; coreMetal?: number;
  /** what is underneath the coat */
  core?: string;
  /** 0 = pristine … 0.5 = big pieces of the coat gone (only layers that have chips) */
  wear?: number;
  /** light coming through thin material (paper, sails, leaves) */
  translucent?: number;
  /** emitted light (HDR multiplier of the tint) + how much it depends on night (1 = only at night) + flicker 0..1 */
  emissive?: number; night?: number; flicker?: number;
  /** texture for the sawn ends of planks/logs (projection along the part's long axis) */
  end?: TexName | null;
  /** no longer drawn, accepted so that old overrides keep working */
  normal?: number; roughAdd?: number; coreRough?: number; dirt?: number; dirtColor?: string; sheen?: number;
}

const WOODY = { end: 'endgrain' as const, core: '#d8b489', ink: 0.55 };
const ROCKY = { core: '#d9d2c4', ink: 0.45 };
const CLOTH = { ink: 0.4, edge: 0, macro: 0.5 };
const METAL = { metal: 1, coreMetal: 1, tex: 'calm' as const, rough: 0.34, macro: 0.4, tone: 0.7, line: 0, ink: 0.6, edge: 0.8 };

const DEFS = {
  // ---- wood: grain runs along the part's longest axis, sawn ends show rings
  'wood': { tex: 'wood', color: '#b98d5f', ...WOODY },
  'wood.light': { tex: 'wood', color: '#dcb382', ...WOODY },
  'wood.dark': { tex: 'wood', color: '#6d4429', ...WOODY, core: '#a9764a' },
  'wood.walnut': { tex: 'wood', color: '#5a3a27', ...WOODY, core: '#8e6242' },
  'wood.varnish': { tex: 'wood', color: '#a2632f', rough: 0.36, tone: 0.7, ...WOODY },
  'wood.tar': { tex: 'plank', color: '#33261e', ...WOODY, core: '#6b4a30' },
  'wood.old': { tex: 'plank', color: '#9b8b78', ...WOODY, core: '#c9b69a' },
  'wood.rough': { tex: 'plank', color: '#a07b54', ...WOODY },
  'wood.drift': { tex: 'plank', color: '#b9b0a2', ...WOODY, core: '#d6cbb8' },
  'wood.paint': { tex: 'paintwood', color: '#b8402e', wear: 0.07, ...WOODY, core: '#c4a382' },
  'wood.paint.new': { tex: 'paintwood', color: '#efe8d8', wear: 0, ...WOODY },
  'wood.paint.worn': { tex: 'paintwood', color: '#5f7f86', wear: 0.3, ...WOODY, core: '#b09f8a' },
  'log': { tex: 'log', color: '#a9794c', ...WOODY },
  'log.old': { tex: 'log', color: '#8a7a66', ...WOODY },
  'log.tar': { tex: 'log', color: '#3f2e21', ...WOODY, core: '#6b4a30' },
  'bark': { tex: 'bark', color: '#8d7664', ...WOODY, ink: 0.4 },
  'bark.dark': { tex: 'bark', color: '#5c5048', ...WOODY, ink: 0.4 },
  'birch': { tex: 'birch', color: '#f1ece2', ...WOODY, ink: 0.4 },
  'shingle': { tex: 'plank', color: '#a58366', tile: 0.8, line: 0.8, ...WOODY, end: null, ink: 0.34 },
  'shingle.old': { tex: 'plank', color: '#8d8a84', tile: 0.8, line: 0.8, ...WOODY, end: null, core: '#b5a590', ink: 0.34 },
  'shingle.tar': { tex: 'plank', color: '#3b2e25', tile: 0.8, line: 0.8, ...WOODY, end: null, core: '#6f5138', ink: 0.34 },
  'cork': { tex: 'earth', color: '#c99a63', tile: 0.25 },
  'wicker': { tex: 'wicker', color: '#b98a52', ink: 0.45, macro: 0.6 },
  // ---- stone & masonry
  'stone': { tex: 'stone', color: '#a9a49a', ...ROCKY },
  'stone.dark': { tex: 'stone', color: '#6f7278', ...ROCKY, core: '#a7a9ab' },
  'stone.warm': { tex: 'stone', color: '#c2a988', ...ROCKY, core: '#e6d3b4' },
  'sandstone': { tex: 'stone', color: '#d9a873', ...ROCKY, core: '#f0cd9e' },
  'limestone': { tex: 'stone', color: '#cfc7b0', ...ROCKY, core: '#ece5d2' },
  'basalt': { tex: 'stone', color: '#47464f', ...ROCKY, core: '#77757c' },
  'granite': { tex: 'stone', color: '#8f8b8a', ...ROCKY },
  'rock': { tex: 'rock', color: '#8d8a85', ...ROCKY },
  'rock.warm': { tex: 'rock', color: '#c49a6d', ...ROCKY },
  'rock.dark': { tex: 'rock', color: '#504e57', ...ROCKY },
  'mortar': { tex: 'calm', color: '#b3a68f', ...ROCKY, tone: 1.3, edge: 0.3 },
  'wall.ashlar': { tex: 'ashlar', color: '#b5ad9d', ...ROCKY },
  'wall.rubble': { tex: 'rubble', color: '#a39c90', ...ROCKY },
  'wall.brick': { tex: 'brick', color: '#b45a40', ...ROCKY, line: 0.85, core: '#c98262' },
  'cobble': { tex: 'cobble', color: '#8f8c89', ...ROCKY },
  'gravel': { tex: 'gravel', color: '#aaa396', ...ROCKY, ink: 0.2 },
  'brick': { tex: 'calm', color: '#b45a40', ...ROCKY, tone: 1.3, core: '#cf8a69' },
  'plaster': { tex: 'plaster', color: '#f2e9d6', core: '#cfae88', ink: 0.5, wear: 0 },
  'plaster.old': { tex: 'plaster', color: '#e4d6bc', core: '#bb9270', ink: 0.5, wear: 0.24, tone: 1.2 },
  'mudbrick': { tex: 'plaster', color: '#d6a472', core: '#b98757', ink: 0.45, wear: 0.12, tone: 1.3 },
  'concrete': { tex: 'calm', color: '#a6a49e', ...ROCKY, tone: 1.2 },
  'asphalt': { tex: 'calm', color: '#54565e', ...ROCKY, edge: 0.3 },
  'marble': { tex: 'marble', color: '#f4f1ea', core: '#ffffff', rough: 0.42, ink: 0.5, macro: 0.4 },
  'marble.dark': { tex: 'marble', color: '#3c4a46', core: '#8fa09a', rough: 0.36, ink: 0.5, macro: 0.4 },
  // ---- roofing
  'slate': { tex: 'stone', color: '#5d6672', tile: 0.7, ...ROCKY, line: 0.4, core: '#8f98a3', ink: 0.36 },
  'slate.green': { tex: 'stone', color: '#66756a', tile: 0.7, ...ROCKY, line: 0.4, core: '#95a498', ink: 0.36 },
  'slate.purple': { tex: 'stone', color: '#6b5f70', tile: 0.7, ...ROCKY, line: 0.4, core: '#9c90a2', ink: 0.36 },
  'terracotta': { tex: 'calm', color: '#c86a43', ...ROCKY, tone: 1.4, core: '#de9468', ink: 0.36 },
  'terracotta.glazed': { tex: 'calm', color: '#2f6b5e', core: '#b9764f', rough: 0.3, ink: 0.36, macro: 0.7 },
  'thatch': { tex: 'thatch', color: '#d8b676', ink: 0.12, edge: 0.4 },
  'thatch.old': { tex: 'thatch', color: '#a39172', ink: 0.12, edge: 0.4 },
  'straw': { tex: 'straw', color: '#e6c474', ink: 0.12, edge: 0.3 },
  // ---- ground
  'sand': { tex: 'ripple', color: '#e2c89c', ink: 0.1, edge: 0.4 },
  'dirt': { tex: 'earth', color: '#92714f', ink: 0.15, edge: 0.4 },
  'grass': { tex: 'turf', color: '#86a050', ink: 0, edge: 0.3 },
  'moss': { tex: 'turf', color: '#8aa04c', tile: 0.6, ink: 0, edge: 0.4 },
  'snow': { tex: 'calm', color: '#f6faff', tone: 0.6, ink: 0.15, macro: 0.35, edge: 0.3, translucent: 0.1 },
  'ice': { tex: 'ice', color: '#a9d8ea', core: '#ffffff', rough: 0.2, ink: 0.3 },
  // ---- cloth & craft
  'linen': { tex: 'cloth', color: '#ede3ce', translucent: 0.3, ...CLOTH },
  'canvas': { tex: 'cloth', color: '#ddcda8', tile: 1.2, translucent: 0.25, ...CLOTH },
  'silk': { tex: 'cloth', color: '#c33a3a', tile: 0.7, rough: 0.42, translucent: 0.4, ...CLOTH },
  'felt': { tex: 'calm', color: '#5f7d52', tone: 1.2, ...CLOTH },
  'knit': { tex: 'knit', color: '#c9483a', ...CLOTH },
  'leather': { tex: 'calm', color: '#8a5631', tile: 0.5, tone: 1.3, core: '#c79a6b', ink: 0.6, macro: 0.5 },
  'rope': { tex: 'rope', color: '#cfae78', ...CLOTH, ink: 0.35 },
  'rope.dark': { tex: 'rope', color: '#74604a', ...CLOTH, ink: 0.35 },
  'paper': { tex: 'calm', color: '#f4ead3', tile: 0.5, tone: 0.7, translucent: 0.4, macro: 0.4, ink: 0.45, edge: 0.3 },
  'cardboard': { tex: 'calm', color: '#b98d5d', tile: 0.5, macro: 0.5, core: '#d8b98d' },
  'bone': { tex: 'calm', color: '#ece0c4', tile: 0.4 },
  // ---- metal & finishes: flat colour, one hard highlight, two-tone reflection
  'brass': { ...METAL, color: '#c79d4e', core: '#f0c878' },
  'brass.polished': { ...METAL, color: '#e8b957', rough: 0.24, core: '#ffdf96' },
  'gold': { ...METAL, color: '#f4c053', rough: 0.24, core: '#a3482c', coreMetal: 0 },
  'copper': { ...METAL, color: '#c4785a', core: '#f2a67c' },
  'copper.patina': { ...METAL, tex: 'drips', color: '#72b8a0', metal: 0, rough: 1, tone: 1, core: '#97683f', coreMetal: 0.5, wear: 0.22, macro: 0.8 },
  'steel': { ...METAL, color: '#aeb4bd', core: '#e4e8ec' },
  'tin': { ...METAL, color: '#c6c6c1', rough: 0.4, core: '#f0efe8' },
  'iron': { ...METAL, color: '#53555c', metal: 0.7, rough: 0.42, core: '#9b9ca0' },
  'iron.rusty': { ...METAL, tex: 'drips', color: '#5d5856', metal: 0.4, rough: 0.6, tone: 0.9, core: '#a0552c', coreMetal: 0, wear: 0.38, macro: 0.8 },
  'rust': { tex: 'drips', color: '#a4603c', core: '#6a3d26', ink: 0.5 },
  'enamel': { tex: 'calm', color: '#c93f31', core: '#8d8a84', rough: 0.24, wear: 0.04, macro: 0.35, ink: 0.6 },
  'enamel.worn': { tex: 'calm', color: '#3e6e8e', core: '#86583f', rough: 0.4, wear: 0.34, macro: 0.5, ink: 0.6 },
  'lacquer': { tex: 'calm', color: '#ab271e', core: '#5a2019', rough: 0.2, tone: 0.5, macro: 0.25, ink: 0.6 },
  'ceramic': { tex: 'calm', color: '#f4f0e4', core: '#b9764f', rough: 0.24, tone: 0.5, macro: 0.3, ink: 0.6 },
  'coral': { tex: 'coral', color: '#ff8570', core: '#fff0e0', translucent: 0.12, ink: 0.35 },
  // ---- plain & light
  'matte': { tex: 'calm', color: '#cccccc', tone: 0.6, macro: 0.5 },
  'coal': { tex: 'rock', color: '#2a282e', tile: 0.12, rough: 0.4 },
  /** lit from inside: lantern panes, candle flames, lamp glass. Always a little on, full at night */
  'glow': { tex: 'calm', color: '#ffb45a', emissive: 5, night: 0.85, flicker: 0.12, macro: 0, tone: 0.3, edge: 0, ink: 0.3 },
  'glow.paper': { tex: 'calm', color: '#ffcf8a', emissive: 2.2, night: 0.95, flicker: 0.08, translucent: 0.5, macro: 0, tone: 0.4, edge: 0, ink: 0.4 },
  'glow.fire': { tex: 'calm', color: '#ff7a2a', emissive: 9, night: 0, flicker: 0.45, macro: 0, tone: 0.3, edge: 0, ink: 0 },
  'glow.always': { tex: 'calm', color: '#ffffff', emissive: 4, night: 0, flicker: 0, macro: 0, tone: 0.2, edge: 0, ink: 0 },
} satisfies Record<string, SurfaceDef>;

export type SurfaceName = keyof typeof DEFS;
export const SURFACES: Record<string, SurfaceDef> = DEFS;

/** What can lie on up-facing surfaces. */
export type TopKind = 'none' | 'snow' | 'moss' | 'sand' | 'dust' | 'ash' | 'grass';
export interface TopDef {
  tex: TexName; color: string; tile: number; /** strength of its brush strokes */ tone: number;
  /** up-ness (world normal y) where it lies at full amount */ lo: number; hi: number;
  /** how far it hangs over a rim, in units */ drip: number; /** how much its edge wanders */ shade: number;
}
export const TOPS: Record<Exclude<TopKind, 'none'>, TopDef> = {
  snow: { tex: 'calm', color: '#f6faff', tile: 1, tone: 0.5, lo: 0.5, hi: 0.72, drip: 0.11, shade: 0.3 },
  moss: { tex: 'turf', color: '#94ac46', tile: 0.7, tone: 0.8, lo: 0.62, hi: 0.95, drip: 0.08, shade: 1.6 },
  sand: { tex: 'ripple', color: '#e2c89c', tile: 1, tone: 0.8, lo: 0.7, hi: 0.9, drip: 0.03, shade: 1 },
  dust: { tex: 'calm', color: '#c4b8a4', tile: 1, tone: 0.8, lo: 0.8, hi: 1.05, drip: 0, shade: 1.4 },
  ash: { tex: 'earth', color: '#575259', tile: 1, tone: 0.7, lo: 0.76, hi: 1.0, drip: 0.03, shade: 1.4 },
  grass: { tex: 'turf', color: '#90ae52', tile: 0.8, tone: 0.9, lo: 0.6, hi: 0.85, drip: 0.1, shade: 0.8 },
};
export const TOP_KINDS = Object.keys(TOPS) as Exclude<TopKind, 'none'>[];
