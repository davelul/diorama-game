/** Main and deep colour of each diorama; the interface wears them (--lv, --lv-2). Data only: the page's loading screen reads it too. */
import type { LevelId } from '@/sim/types';
import type { StageId } from '@/swarm/types';
export const COLOURS = { cove: ['#4fb8dd', '#1a4f7d'], mill: ['#e9b949', '#5c4a16'], stave: ['#6cc07c', '#1c5141'], aurora: ['#58dcb4', '#13466a'], garden: ['#f497b0', '#46326f'], temple: ['#4cccbd', '#0f5054'], oasis: ['#ffb057', '#7d3f1a'], raincity: ['#ff7b9c', '#372a63'], forge: ['#ff8748', '#611b1b'], aquarium: ['#4cc4e6', '#0e4568'], clouds: ['#a5c0ff', '#43458f'], workshop: ['#f0b068', '#56311e'] } as Record<LevelId, [string, string]>;
/** the same for the arenas of Night Swarm, where everything happens by night */
export const NIGHTS = { meadow: ['#8fb7ff', '#2a2f78'], pines: ['#5fd0b0', '#123f4c'], fells: ['#7fe0ff', '#1d3f7a'], dunes: ['#ffb27a', '#5a2a5c'], cinders: ['#ff7f50', '#561a34'], attic: ['#e0a6ff', '#43246e'] } as Record<StageId, [string, string]>;
