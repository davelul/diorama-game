/** Everybody who comes up out of the cold: names, numbers, families and what each is weak to. How they behave is in sim/enemies.ts, sim/bosses.ts and sim/monsters. */
import type { L } from '@/core/i18n';
import { ENEMY_IDS, type ElementId, type EnemyId } from '@/sim/types';
import { l } from './text';

export type EnemyTag = 'swarm' | 'base' | 'fast' | 'armour' | 'air' | 'hunter' | 'siege' | 'tank' | 'support' | 'boss' | 'minion';
export interface EnemyDef {
  id: EnemyId; name: L; plural: L;
  /** whose family it belongs to: weak and tough follow from it, with a few exceptions one can see */ kin: KinId;
  /** damage and marks of this element bite deeper */ weak: ElementId; /** … and of this one less, '' = of none */ tough: ElementId | '';
  /** what it does, for the wave preview and the first encounter */ trait: L;
  /** the line under its picture in the book of monsters */ label: L;
  hp: number; speed: number;
  /** flat reduction of every hit (smoke ignores it); hits always do at least 25 % */ armour: number;
  shield: number;
  /** coins */ bounty: number;
  /** damage per bite against soldiers and barricades */ bite: number;
  /** damage per bite on the Hearth */ lamp: number;
  /** collision radius and body height for hits */ radius: number; height: number;
  /** flying height, 0 = walks */ alt: number;
  /** wave-composer price; 1 = a goblin */ cost: number;
  tags: EnemyTag[];
  /** how much of stuns/slows applies: 1 = all, 0 = immune */ cc: number;
  /** how many must fall before its page in the book is full */ pinAt: number;
  boss?: boolean;
  /** what it teaches, where that is not its cost */ xp?: number;
  /** not built yet: nobody meets this one */ soon?: true;
}
export type KinId = 'goblin' | 'slime' | 'stone' | 'gloom' | 'wing';
export const KIN: Record<KinId, { name: L }> = {
  goblin: { name: l('The goblins', 'Goblinene') }, slime: { name: l('The slimes', 'Slimet') }, stone: { name: l('The stone folk', 'Steinfolket') },
  gloom: { name: l('The gloom', 'Mørket') }, wing: { name: l('The wings', 'Vingene') },
};
/** Why an element bites deeper in this family, and why one bites less; below it whoever is not like the rest of its own. */
const WHY: Record<KinId, { weak: L; tough?: L }> = {
  goblin: { weak: l('cloth, straw and tar', 'tøy, halm og tjære'), tough: l('four layers of stolen wool', 'fire lag stjålet ull') },
  slime: { weak: l('wet all through', 'våt tvers igjennom'), tough: l('too wet to burn', 'for våt til å brenne') },
  stone: { weak: l('roots split stone', 'røtter sprenger stein'), tough: l('it goes straight to ground', 'det går rett i jorda') },
  gloom: { weak: l('a flash tears the dark apart', 'et lynglimt river mørket i to'), tough: l('was born cold', 'er født kald') },
  wing: { weak: l('ice on the wings', 'is på vingene') },
};
const ODD: Partial<Record<EnemyId, { weak?: L; tough?: L }>> = {
  mouse: { tough: l('eats brambles', 'spiser torner') }, larva: { weak: l('the barrel is wet', 'tønna er våt') }, knight: { weak: l('the door remembers being a tree', 'døra husker at den var et tre') },
  dragon: { weak: l('she has missed it', 'hun har savnet den'), tough: l('it is all she has', 'det er alt hun har') }, balloon: { weak: l('bedsheets burn', 'laken brenner') },
};
/** the half line after "Weak to fire:" */
export const whyWeak = (id: EnemyId): L => ODD[id]?.weak ?? WHY[ENEMIES[id].kin].weak;
/** … and after "Tough against frost:"; null = nothing bites it less */
export const whyTough = (id: EnemyId): L | null => (ENEMIES[id].tough ? ODD[id]?.tough ?? WHY[ENEMIES[id].kin].tough ?? null : null);
const E = (id: EnemyId, name: L, plural: L, [kin, weak, tough]: [KinId, ElementId, ElementId | ''], n: Omit<EnemyDef, 'id' | 'name' | 'plural' | 'kin' | 'weak' | 'tough' | 'trait' | 'label' | 'cc' | 'shield' | 'alt' | 'armour'> & Partial<EnemyDef>, trait: L, label: L): EnemyDef => ({ id, name, plural, kin, weak, tough, trait, label, cc: 1, shield: 0, alt: 0, armour: 0, ...n });

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  silverfish: E('silverfish', l('Darkling', 'Mørkling'), l('Darklings', 'Mørklinger'), ['gloom', 'storm', 'frost'],
    { hp: 15, speed: 3.7, bounty: 1.3, bite: 2, lamp: 1, radius: 0.32, height: 0.35, cost: 0.45, tags: ['swarm', 'fast'], pinAt: 80 },
    l('Fast, frail, and never alone.', 'Rask, skjør og aldri alene.'),
    l('A piece of the night that never learned to stand still.', 'En bit av natta som aldri lærte å stå stille.')),
  beetle: E('beetle', l('Goblin', 'Goblin'), l('Goblins', 'Gobliner'), ['goblin', 'fire', 'frost'],
    { hp: 38, speed: 2.3, bounty: 3.7, bite: 4, lamp: 2, radius: 0.5, height: 0.6, cost: 1, tags: ['base'], pinAt: 80 },
    l('Walks the road. That is the whole plan.', 'Går langs veien. Det er hele planen.'),
    l('Was told there would be fire and soup. Has brought a spoon.', 'Har hørt at det skal være ild og suppe. Har tatt med skje.')),
  dustbunny: E('dustbunny', l('Slime', 'Slimklump'), l('Slimes', 'Slimklumper'), ['slime', 'storm', 'fire'],
    { hp: 62, speed: 1.9, bounty: 2.6, bite: 4, lamp: 3, radius: 0.7, height: 0.9, cost: 1.9, tags: ['base', 'swarm'], pinAt: 40 },
    l('Falls apart into three. Have something ready for the rest.', 'Deler seg i tre når den faller. Ha noe klart til resten.'),
    l('Not angry. Just very hungry, in every direction.', 'Ikke sint. Bare veldig sulten, i alle retninger.')),
  dustling: E('dustling', l('Slimelet', 'Slimdråpe'), l('Slimelets', 'Slimdråper'), ['slime', 'storm', 'fire'],
    { hp: 15, speed: 3, bounty: 1.2, bite: 2, lamp: 1, radius: 0.36, height: 0.4, cost: 0.4, tags: ['swarm', 'minion'], pinAt: 100 },
    l('A third of a slime, in twice the hurry.', 'En tredel av en slimklump, med dobbelt så dårlig tid.'),
    l('Will be a whole slime one day. Has told everyone.', 'Skal bli en hel slimklump en dag. Det har den fortalt alle.')),
  moth: E('moth', l('Ember Imp', 'Flammeunge'), l('Ember Imps', 'Flammeunger'), ['wing', 'frost', ''],
    { hp: 32, speed: 2.7, bounty: 3.8, bite: 3, lamp: 2, radius: 0.55, height: 0.6, alt: 2.3, cost: 1.2, tags: ['air'], pinAt: 60 },
    l('Flies its own way, over walls and roads. Only what reaches the air can touch it.', 'Flyr sin egen vei, over murer og veier. Bare det som når opp i lufta, kan treffe den.'),
    l('Was lit once, and never went out. Is very proud of it.', 'Ble tent en gang og har aldri sluknet. Er svært stolt av det.')),
  pillbug: E('pillbug', l('Boulderback', 'Rullestein'), l('Boulderbacks', 'Rullesteiner'), ['stone', 'wild', 'storm'],
    { hp: 78, speed: 1.7, armour: 7, bounty: 6.3, bite: 5, lamp: 4, radius: 0.6, height: 0.7, cost: 2.2, tags: ['armour'], pinAt: 40 },
    l('Curls up and rolls, fast and hard. A wall stops it, and the wall notices.', 'Krøller seg sammen og ruller, fort og hardt. En mur stopper den, og det merker muren.'),
    l('Lies still for a hundred years. Then it finds a slope.', 'Ligger stille i hundre år. Så finner den en bakke.')),
  ant: E('ant', l('Spear Goblin', 'Spydgoblin'), l('Spear Goblins', 'Spydgobliner'), ['goblin', 'fire', 'frost'],
    { hp: 26, speed: 2.5, bounty: 2, bite: 3, lamp: 1, radius: 0.38, height: 0.4, cost: 0.65, tags: ['swarm'], pinAt: 120 },
    l('They march in step, in one long column. Hit the column, not the goblin.', 'De går i takt, i én lang rekke. Slå på rekka, ikke på goblinen.'),
    l('They drill at night, under the clouds, to a drum that is really a pot.', 'De øver om natta, nede under skyene, til en tromme som egentlig er ei gryte.')),
  earwig: E('earwig', l('Cutpurse', 'Lommetyv'), l('Cutpurses', 'Lommetyver'), ['goblin', 'fire', 'frost'],
    { hp: 60, speed: 3, armour: 1, bounty: 6.3, bite: 11, lamp: 3, radius: 0.5, height: 0.45, cost: 1.9, tags: ['hunter', 'fast'], pinAt: 40 },
    l('Grabs coins off the road and runs home with them. Fell it, and they are yours again.', 'Rapper mynter fra veien og løper hjem med dem. Feller du den, er de dine igjen.'),
    l('Says it is only borrowing. Has said so for years.', 'Sier at den bare låner. Det har den sagt i årevis.')),
  larva: E('larva', l('Barrel Goblin', 'Tønnegoblin'), l('Barrel Goblins', 'Tønnegobliner'), ['goblin', 'storm', ''],
    { hp: 46, speed: 1.6, shield: 62, bounty: 6.3, bite: 5, lamp: 3, radius: 0.5, height: 0.55, cost: 2, tags: ['base', 'armour'], pinAt: 40 },
    l('The barrel takes the first blows. Without it, the goblin runs.', 'Tønna tar de første slagene. Uten den løper goblinen.'),
    l('There used to be herring in it. There still is, a little.', 'Det var sild i tønna før. Det er det litt ennå.')),
  woodworm: E('woodworm', l('Stone Mole', 'Steinmuldvarp'), l('Stone Moles', 'Steinmuldvarper'), ['stone', 'wild', 'storm'],
    { hp: 70, speed: 1.95, armour: 2, bounty: 6.3, bite: 6, lamp: 3, radius: 0.5, height: 0.6, cost: 2.4, tags: ['base'], pinAt: 40 },
    l('Digs under walls and comes up on the other side. Nothing can hit it down there.', 'Graver seg under murene og kommer opp på den andre siden. Der nede er det ingenting som treffer.'),
    l('Had never seen the sky before. Is not impressed so far.', 'Hadde aldri sett himmelen før. Er foreløpig ikke imponert.')),
  weevil: E('weevil', l('Tar Thrower', 'Tjærekaster'), l('Tar Throwers', 'Tjærekastere'), ['goblin', 'fire', 'frost'],
    { hp: 70, speed: 1.9, armour: 3, bounty: 7.5, bite: 5, lamp: 3, radius: 0.55, height: 0.7, cost: 2.5, tags: ['siege'], pinAt: 40 },
    l('Throws tar at the towers, and they stick. Stand beside a tower to free it.', 'Kaster tjære på tårnene, så de setter seg fast. Stå ved et tårn, så løsner det.'),
    l('Throws with its left hand and eats with its left hand. Has regretted it.', 'Kaster med venstre hånd og spiser med venstre hånd. Har angret.')),
  mold: E('mold', l('Shaman', 'Sjaman'), l('Shamans', 'Sjamaner'), ['goblin', 'fire', 'frost'],
    { hp: 165, speed: 1.15, bounty: 10, bite: 6, lamp: 5, radius: 0.8, height: 1, cost: 3.4, tags: ['support', 'tank'], pinAt: 30 },
    l('Mends everyone around it, and leaves healing smoke where it falls. Take it first.', 'Lapper sammen alle rundt seg og legger igjen legende røyk der den faller. Ta den først.'),
    l('Knows eleven herbs, and uses all of them at once.', 'Kan elleve urter og bruker alle på én gang.')),
  hornet: E('hornet', l('Wasp Rider', 'Vepserytter'), l('Wasp Riders', 'Vepseryttere'), ['wing', 'frost', ''],
    { hp: 86, speed: 2.9, armour: 3, bounty: 10, bite: 13, lamp: 3, radius: 0.6, height: 0.6, alt: 2.1, cost: 3.6, tags: ['air', 'hunter'], pinAt: 30 },
    l('Lands on your dearest tower and stings it still. Stand beside the tower to drive it off.', 'Setter seg på det dyreste tårnet ditt og stikker det stille. Stå ved tårnet, så jager du den.'),
    l('The goblin thinks it is steering.', 'Goblinen tror det er han som styrer.')),
  stag: E('stag', l('Golem', 'Golem'), l('Golems', 'Golemer'), ['stone', 'wild', 'storm'],
    { hp: 440, speed: 1.3, armour: 9, bounty: 35, bite: 22, lamp: 4, radius: 1, height: 1.2, cost: 12, tags: ['tank', 'armour'], cc: 0.6, pinAt: 12 },
    l('Lowers its horns and storms the walls. Small hits bounce off. Hit hard.', 'Senker hornene og stormer murene. Små treff preller av. Slå hardt.'),
    l('Somebody carved it to guard a gate. The gate is gone. It still guards.', 'Noen hogde den til for å vokte en port. Porten er borte. Den vokter fortsatt.')),
  spiderling: E('spiderling', l('Spiderling', 'Edderkoppunge'), l('Spiderlings', 'Edderkoppunger'), ['gloom', 'storm', 'frost'],
    { hp: 13, speed: 3.5, bounty: 0.6, bite: 2, lamp: 1, radius: 0.3, height: 0.3, cost: 0.35, tags: ['swarm', 'minion', 'fast'], pinAt: 100 },
    l('Swarms around its mother. She makes more.', 'Myldrer rundt mora si. Hun lager flere.'),
    l('Eight legs and no patience.', 'Åtte bein og ingen tålmodighet.')),
  spider: E('spider', l('The Spider Queen', 'Edderkoppdronninga'), l('Spider Queens', 'Edderkoppdronninger'), ['gloom', 'storm', 'frost'],
    { hp: 4000, speed: 1.25, armour: 3, bounty: 160, bite: 20, lamp: 7, radius: 1.5, height: 2, cost: 30, tags: ['boss'], cc: 0.3, pinAt: 3, boss: true },
    l('Spins towers in, two at a time, and breeds along the way.', 'Spinner inn tårnene, to om gangen, og legger egg underveis.'),
    l('Has four thousand children and remembers every name.', 'Har fire tusen unger og husker navnet på alle.')),
  centipede: E('centipede', l('The Lindworm', 'Lindormen'), l('Lindworms', 'Lindormer'), ['stone', 'wild', 'storm'],
    { hp: 4400, speed: 1.35, armour: 5, bounty: 160, bite: 18, lamp: 7, radius: 1.1, height: 1, cost: 30, tags: ['boss'], cc: 0.3, pinAt: 3, boss: true },
    l('Long and hard, and faster the more it hurts. Curls up first, then storms.', 'Lang og hard, og fortere jo vondere det gjør. Krøller seg sammen først, og så stormer den.'),
    l('Fell asleep around a mountain. When it woke, the mountain had moved.', 'Sovnet rundt et fjell. Da den våknet, hadde fjellet flyttet seg.')),
  mouse: E('mouse', l('The Troll King', 'Trollkongen'), l('Troll Kings', 'Trollkonger'), ['goblin', 'fire', 'wild'],
    { hp: 5200, speed: 1.3, armour: 0, bounty: 185, bite: 30, lamp: 8, radius: 1.9, height: 2.6, cost: 34, tags: ['boss'], cc: 0.3, pinAt: 3, boss: true },
    l('Eats walls, pockets coins and charges. A wall in the middle of his run knocks him silly.', 'Spiser murer, stikker til seg mynter og stormer. En mur midt i løpet slår ham ør.'),
    l('Crowned himself. Nobody felt like arguing.', 'Kronte seg selv. Ingen hadde lyst til å krangle om det.')),
  hawkmoth: E('hawkmoth', l('The Night Owl', 'Nattugla'), l('Night Owls', 'Nattugler'), ['wing', 'frost', ''],
    { hp: 4300, speed: 1.35, armour: 3, bounty: 195, bite: 18, lamp: 7, radius: 1.7, height: 1.4, alt: 3, cost: 36, tags: ['boss', 'air'], cc: 0.3, pinAt: 3, boss: true },
    l('Never walks. Puts out lights, beats up dust, and dives now and then. That is your moment.', 'Går aldri. Slukker lys, virvler opp støv og stuper nå og da. Da er det din tur.'),
    l('Sleeps all day, and blames everybody else for it.', 'Sover hele dagen og gir alle andre skylda.')),
  bats: E('bats', l('Bat', 'Flaggermus'), l('Bats', 'Flaggermus'), ['wing', 'frost', ''],
    { hp: 9, speed: 3.4, bounty: 0.8, bite: 1, lamp: 1, radius: 0.3, height: 0.35, cost: 0.34, alt: 2.2, tags: ['air', 'swarm'], pinAt: 120 },
    l('They come as one flock and cross fast. One arrow at a time is not enough.', 'De kommer som én flokk og flyr fort. Én pil om gangen er ikke nok.'),
    l('Find their way by shouting. Have never learned to keep it down.', 'Finner veien ved å rope. Har aldri lært å dempe seg.')),
  balloon: E('balloon', l('Goblin Balloon', 'Goblinballong'), l('Goblin Balloons', 'Goblinballonger'), ['goblin', 'fire', ''],
    { hp: 150, speed: 1.55, bounty: 9, bite: 4, lamp: 4, radius: 0.95, height: 1.9, cost: 4.8, alt: 2.9, cc: 0.8, tags: ['air'], pinAt: 20 },
    l('Flies over the walls and lets three goblins down. Shoot it early, and they land hard.', 'Flyr over murene og slipper ned tre gobliner. Skyt den ned tidlig, så lander de hardt.'),
    l('Sewn from forty stolen bedsheets. Some of them are still warm.', 'Sydd av førti stjålne laken. Noen av dem er varme ennå.')),
  wyvern: E('wyvern', l('Wyvern', 'Wyvern'), l('Wyverns', 'Wyverner'), ['wing', 'frost', ''],
    { hp: 230, speed: 2.35, armour: 8, bounty: 23, bite: 14, lamp: 5, radius: 0.9, height: 0.9, cost: 8, alt: 2.6, cc: 0.7, tags: ['air', 'armour'], pinAt: 12 },
    l('Its scales shrug off small hits. It swoops at soldiers and walls, and down there it is soft.', 'Skjellene tåler småtreff. Den stuper på soldater og murer, og der nede er den myk.'),
    l('Has two legs where a dragon has four. Do not bring it up.', 'Har to bein der en drage har fire. Ikke nevn det.')),
  knight: E('knight', l('Shield-Bearer', 'Skjoldbærer'), l('Shield-Bearers', 'Skjoldbærere'), ['goblin', 'wild', ''],
    { hp: 118, speed: 1.5, armour: 2, bounty: 10.5, bite: 7, lamp: 4, radius: 0.62, height: 1.1, cost: 3.6, cc: 0.8, tags: ['armour', 'base'], pinAt: 30 },
    l('The shield stops whatever comes from the front. Hit it from the side or from behind.', 'Skjoldet stopper alt som kommer forfra. Treff den fra siden eller bakfra.'),
    l('The shield is a door. Somewhere there is a castle with a draught.', 'Skjoldet er ei dør. Et sted står det en borg med trekk.')),
  shade: E('shade', l('Shade', 'Skygge'), l('Shades', 'Skygger'), ['gloom', 'storm', 'frost'],
    { hp: 44, speed: 2.5, bounty: 5.4, bite: 6, lamp: 3, radius: 0.45, height: 1, cost: 1.9, tags: ['hunter'], pinAt: 40 },
    l('Slips out of sight. The Hearth, a Warden close by or a hit brings it back.', 'Glir ut av syne. Stjerneilden, en vokter like ved eller et treff gjør den synlig igjen.'),
    l('Followed somebody home once. They never turned round.', 'Fulgte etter noen hjem en gang. De snudde seg aldri.')),
  sapper: E('sapper', l('Powder Goblin', 'Kruttgoblin'), l('Powder Goblins', 'Kruttgobliner'), ['goblin', 'fire', 'frost'],
    { hp: 34, speed: 2.6, bounty: 4, bite: 0, lamp: 6, radius: 0.45, height: 0.65, cost: 1.5, tags: ['siege', 'fast'], pinAt: 40 },
    l('Runs at walls and soldiers with a lit keg. Fell it among its own, and the bang is yours.', 'Løper mot murer og soldater med en tent kagge. Feller du den midt i flokken, er smellet ditt.'),
    l('Very well liked. Always given plenty of room.', 'Svært godt likt. Får alltid god plass.')),
  dragon: E('dragon', l('The Ash Dragon', 'Askedragen'), l('Ash Dragons', 'Askedrager'), ['wing', 'fire', 'frost'],
    { hp: 4600, speed: 1.5, armour: 4, bounty: 205, bite: 22, lamp: 8, radius: 1.8, height: 1.6, cost: 38, alt: 3.2, cc: 0.3, tags: ['boss', 'air'], pinAt: 3, boss: true },
    l('Flies in, lands on the road and breathes along it. Strike while she gets her breath back.', 'Flyr inn, lander på veien og blåser langs den. Slå til mens hun henter pusten.'),
    l('Her own fire went out. Now she would like yours.', 'Hennes egen ild har sluknet. Nå vil hun gjerne ha din.')),
};
/** Whoever can come today. ENEMY_IDS is for bits and for tests of completeness, this one for everything that is shown or drawn by lot. */
export const enemiesBuilt = (): readonly EnemyId[] => ENEMY_IDS.filter((id) => !ENEMIES[id].soon);
export const isFlyer = (t: EnemyId): boolean => ENEMIES[t].alt > 0;
export const isBoss = (t: EnemyId): boolean => !!ENEMIES[t].boss;
/** Crowned ones: rarer, larger, worth it. */
export const ELITE = { hp: 3.4, scale: 1.32, bounty: 4, /** the same for those who are heavy to begin with (cost 8 and up): 3.4 times a golem was a boss nobody had announced */ heavyHp: 1.8, heavyBounty: 2, bite: 1.5, lamp: 1.6, speed: 0.94, armour: 2, cc: 0.7, name: l('Crowned', 'Kronet') };
