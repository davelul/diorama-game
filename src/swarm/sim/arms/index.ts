/** The 26 weapons, and what relics, boons and the great abilities do. Numbers and words: ../../content/{weapons,passives,relics,boons}.ts. What everything sends to pictures and sound: docs/swarm-arms.md. */
import type { Arms } from '../api';
import { opener } from './blade';
import { buttons, longbow, musket, planes } from './bows';
import { globe } from './cold';
import { lantern, lens, matches } from './fires';
import { quill } from './ink';
import { iron, mortar } from './lobs';
import { musicbox } from './music';
import { pins } from './pins';
import { censer } from './smoke';
import { cuckoo, leyden } from './storm';
import { needle } from './thread';
import { marbles, scissors, top, toybox } from './toys';
import { glo, icespear, ravenknives, sledge } from './wardens';

export const ARMS: Arms = { longbow, opener, quill, matches, needle, musket, mortar, globe, lens, leyden, censer, toybox, musicbox, pins, iron, lantern, top, scissors, marbles, planes, cuckoo, buttons, sledge, glo, icespear, ravenknives };
export { HOOKS } from './bends';
export { ULTS, SHARDS } from './ults';
