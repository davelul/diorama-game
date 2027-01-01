/** Pictures of what one owns or has earned: charms of a run, what stars buy, distinctions. Keyed by the `icon` field in src/content. */
import { find, type Sheet } from './icons/pen';
import * as cards from './icons/cards';
import * as feats from './icons/feats';
import * as stars from './icons/stars';
import { hasUiIcon, icon, towerIcon } from './icons';

const SHELF = { cards, stars, feats } satisfies Record<string, Sheet>;
/** Accepts any `icon` key from the content tables; falls back to a plain button so nothing is ever blank. `first`: the shelf to look on first, when the same word stands on two. */
export function thingIcon(key: string, cls = '', first: keyof typeof SHELF = 'cards'): string {
  const own = find(key, cls, SHELF[first], cards, stars, feats); if (own) return own;
  if (key === 'tower') return towerIcon('watch', '', cls);
  if (hasUiIcon(key)) return icon(key, cls);
  return find('button', cls, cards) ?? icon('star', cls);
}
export const THING_KEYS = [...new Set([cards, stars, feats].flatMap((x) => Object.keys(x.art)))];
