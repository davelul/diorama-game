/** Every sentence the interface says, laid together from one file a topic (`words/`). Dry, short, exact. Content names live in src/content. */
import { words as common } from './words/common';
import { words as controls } from './words/controls';
import { words as hand } from './words/hand';
import { words as hud } from './words/hud';
import { words as report } from './words/report';
import { words as sky } from './words/sky';
import { words as title } from './words/title';
import { lay } from './lay';

/** A section has one home: nobody writes into that of another. */
export const S = lay('words', common, title, hand, hud, sky, report, controls);
