/** The specimen list. Behaviour lives in sim/enemies.ts and sim/bosses.ts, numbers and labels here. */
import type { L } from '@/core/i18n';
import { ENEMY_IDS, type ElementId, type EnemyId } from '@/sim/types';
import { l } from './text';

export type EnemyTag = 'swarm' | 'base' | 'fast' | 'armour' | 'air' | 'hunter' | 'siege' | 'tank' | 'support' | 'boss' | 'minion';
export interface EnemyDef {
  id: EnemyId; name: L; plural: L;
  /** whose family it belongs to: weak and tough follow from it, with a few exceptions one can see */ kin: KinId;
  /** damage and marks of this element bite deeper */ weak: ElementId; /** … and of this one less, '' = of none */ tough: ElementId | '';
  /** what it does, for the wave preview and the first encounter */ trait: L;
  /** museum label for the specimen drawer */ label: L;
  hp: number; speed: number;
  /** flat reduction of every hit (smoke ignores it); hits always do at least 25 % */ armour: number;
  shield: number;
  /** coins */ bounty: number;
  /** damage per bite against soldiers and barricades */ bite: number;
  /** damage per bite on the Lamp */ lamp: number;
  /** collision radius and body height for hits */ radius: number; height: number;
  /** flying height, 0 = walks */ alt: number;
  /** wave-composer price; 1 = a beetle */ cost: number;
  tags: EnemyTag[];
  /** how much of stuns/slows applies: 1 = all, 0 = immune */ cc: number;
  /** kills needed before the specimen is pinned */ pinAt: number;
  boss?: boolean;
  /** what it teaches, where that is not its cost */ xp?: number;
  /** not built yet: nobody meets this one */ soon?: true;
}
export type KinId = 'goblin' | 'slime' | 'stone' | 'gloom' | 'wing';
const E = (id: EnemyId, name: L, plural: L, [kin, weak, tough]: [KinId, ElementId, ElementId | ''], n: Omit<EnemyDef, 'id' | 'name' | 'plural' | 'kin' | 'weak' | 'tough' | 'trait' | 'label' | 'cc' | 'shield' | 'alt' | 'armour'> & Partial<EnemyDef>, trait: L, label: L): EnemyDef => ({ id, name, plural, kin, weak, tough, trait, label, cc: 1, shield: 0, alt: 0, armour: 0, ...n });

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  silverfish: E('silverfish', l('Silverfish', 'Sølvkre'), l('Silverfish', 'Sølvkre'), ['gloom', 'storm', 'frost'],
    { hp: 15, speed: 3.7, bounty: 1.3, bite: 2, lamp: 1, radius: 0.32, height: 0.35, cost: 0.45, tags: ['swarm', 'fast'], pinAt: 80 },
    l('Fast and flimsy. Never alone.', 'Kjappe og skrøpelige. Aldri alene.'),
    l('Older than the dinosaurs and no wiser for it. Eats glue, starch and first editions.', 'Eldre enn dinosaurene, og ikke stort klokere av den grunn. Spiser lim, stivelse og førsteutgaver.')),
  beetle: E('beetle', l('Carpet Beetle', 'Pelsbille'), l('Carpet Beetles', 'Pelsbiller'), ['goblin', 'fire', 'frost'],
    { hp: 38, speed: 2.3, bounty: 3.7, bite: 4, lamp: 2, radius: 0.5, height: 0.6, cost: 1, tags: ['base'], pinAt: 80 },
    l('Entirely ordinary. There are a great many of them.', 'Helt alminnelig. Det er bare veldig mange av dem.'),
    l('Every museum has carpet beetles. The honest ones admit it.', 'Alle museer har pelsbiller. De ærlige innrømmer det.')),
  dustbunny: E('dustbunny', l('Dust Bunny', 'Hybelkanin'), l('Dust Bunnies', 'Hybelkaniner'), ['slime', 'storm', 'fire'],
    { hp: 62, speed: 1.9, bounty: 2.6, bite: 4, lamp: 3, radius: 0.7, height: 0.9, cost: 1.9, tags: ['base', 'swarm'], pinAt: 40 },
    l('Comes apart into three smaller ones.', 'Går i oppløsning og blir til tre små.'),
    l('Not strictly an animal. This has been raised with it.', 'Strengt tatt ikke et dyr. Det er tatt opp med den.')),
  dustling: E('dustling', l('Dustling', 'Lodott'), l('Dustlings', 'Lodotter'), ['slime', 'storm', 'fire'],
    { hp: 15, speed: 3, bounty: 1.2, bite: 2, lamp: 1, radius: 0.36, height: 0.4, cost: 0.4, tags: ['swarm', 'minion'], pinAt: 100 },
    l('What is left of a Dust Bunny.', 'Det som blir igjen av en hybelkanin.'),
    l('Found under everything. Collects hair, crumbs and small regrets.', 'Finnes under alt. Samler på hår, smuler og små angrepunkter.')),
  moth: E('moth', l('Clothes Moth', 'Klesmøll'), l('Clothes Moths', 'Klesmøll'), ['wing', 'frost', ''],
    { hp: 32, speed: 2.7, bounty: 3.8, bite: 3, lamp: 2, radius: 0.55, height: 0.6, alt: 2.3, cost: 1.2, tags: ['air'], pinAt: 60 },
    l('Flies. Ignores the road, and everything you have put on it.', 'Flyr. Ignorerer veien og alt du har satt på den.'),
    l('Drawn to light and to cashmere. The Lamp is second choice.', 'Trekkes mot lys og kasjmir. Lampen er andrevalget.')),
  pillbug: E('pillbug', l('Pillbug', 'Skrukketroll'), l('Pillbugs', 'Skrukketroll'), ['stone', 'wild', 'storm'],
    { hp: 78, speed: 1.7, armour: 7, bounty: 6.3, bite: 5, lamp: 4, radius: 0.6, height: 0.7, cost: 2.2, tags: ['armour'], pinAt: 40 },
    l('Armoured. Curls up and rolls when it is in a hurry.', 'Pansret. Krøller seg sammen og ruller når det haster.'),
    l('A crustacean that moved to land and has regretted it in damp places ever since.', 'Et krepsdyr som flyttet på land, og som siden har angret på fuktige steder.')),
  ant: E('ant', l('Ant', 'Maur'), l('Ants', 'Maur'), ['goblin', 'fire', 'frost'],
    { hp: 26, speed: 2.5, bounty: 2, bite: 3, lamp: 1, radius: 0.38, height: 0.4, cost: 0.65, tags: ['swarm'], pinAt: 120 },
    l('Marches in long columns. One of them is always behind.', 'Marsjerer i lange kolonner. Én av dem henger alltid etter.'),
    l('Excellent organisation, unclear objectives. Would do well in the public sector.', 'Glimrende organisering, uklare mål. Ville gjort det bra i det offentlige.')),
  earwig: E('earwig', l('Earwig', 'Saksedyr'), l('Earwigs', 'Saksedyr'), ['goblin', 'fire', 'frost'],
    { hp: 60, speed: 3, armour: 1, bounty: 6.3, bite: 11, lamp: 3, radius: 0.5, height: 0.45, cost: 1.9, tags: ['hunter', 'fast'], pinAt: 40 },
    l('A thief. Fills its pockets at the Lamp, then makes for the exit. Fell it, and you have the coins back.', 'En tyv. Fyller lommene ved Lampen og setter kursen mot utgangen. Fell den, så får du myntene tilbake.'),
    l('Does not crawl into ears. Does, however, go through coats.', 'Kryper ikke inn i ører. Går derimot gjennom frakkelommer.')),
  larva: E('larva', l('Case-bearer', 'Møll-larve'), l('Case-bearers', 'Møll-larver'), ['goblin', 'storm', ''],
    { hp: 46, speed: 1.6, shield: 62, bounty: 6.3, bite: 5, lamp: 3, radius: 0.5, height: 0.55, cost: 2, tags: ['base', 'armour'], pinAt: 40 },
    l('Its woollen case soaks up damage. Runs once it has lost it.', 'Ullkappen tar støyten. Løper når den er borte.'),
    l('Carries its house on its back. The house used to be a jumper.', 'Bærer huset på ryggen. Huset var en gang en genser.')),
  woodworm: E('woodworm', l('Woodworm', 'Borebille'), l('Woodworms', 'Borebiller'), ['stone', 'wild', 'storm'],
    { hp: 70, speed: 1.95, armour: 2, bounty: 6.3, bite: 6, lamp: 3, radius: 0.5, height: 0.6, cost: 2.4, tags: ['base'], pinAt: 40 },
    l('Burrows under the road and cannot be hit until it comes up.', 'Graver seg ned under veien og kan ikke treffes før den kommer opp.'),
    l('The small holes in the frame are its work. The frame was original.', 'De små hullene i rammen er dens verk. Rammen var original.')),
  weevil: E('weevil', l('Weevil', 'Snutebille'), l('Weevils', 'Snutebiller'), ['goblin', 'fire', 'frost'],
    { hp: 70, speed: 1.9, armour: 3, bounty: 7.5, bite: 5, lamp: 3, radius: 0.55, height: 0.7, cost: 2.5, tags: ['siege'], pinAt: 40 },
    l('Spits paste at towers and gums them up. Stand by a stuck tower to clear it faster.', 'Spytter klister på tårn så de setter seg fast. Stå ved tårnet, så løsner det fortere.'),
    l('That is not a trunk. It is a nose, and it goes where it likes.', 'Det er ikke en snabel. Det er en nese, og den stikkes dit den vil.')),
  mold: E('mold', l('Mould', 'Muggsopp'), l('Mould', 'Muggsopp'), ['goblin', 'fire', 'frost'],
    { hp: 165, speed: 1.15, bounty: 10, bite: 6, lamp: 5, radius: 0.8, height: 1, cost: 3.4, tags: ['support', 'tank'], pinAt: 30 },
    l('Slow. Mends pests around it, and leaves a cloud of spores behind.', 'Treg. Lapper sammen skadedyr rundt seg og etterlater en sky av sporer.'),
    l('Neither plant nor animal. Has been here longer than the curator.', 'Verken plante eller dyr. Har vært her lenger enn konservatoren.')),
  hornet: E('hornet', l('Hornet', 'Geitehams'), l('Hornets', 'Geitehamser'), ['wing', 'frost', ''],
    { hp: 86, speed: 2.9, armour: 3, bounty: 10, bite: 13, lamp: 3, radius: 0.6, height: 0.6, alt: 2.1, cost: 3.6, tags: ['air', 'hunter'], pinAt: 30 },
    l('A saboteur. Lands on a tower and stings it out of action. Stand by the tower, and it soon gives up.', 'En sabotør. Setter seg på et tårn og stikker det ut av drift. Stå ved tårnet, så gir den seg fort.'),
    l('Will not bother you. Is, on the other hand, very bothered by machinery.', 'Plager ikke deg. Er derimot svært plaget av maskiner.')),
  stag: E('stag', l('Stag Beetle', 'Eikehjort'), l('Stag Beetles', 'Eikehjorter'), ['stone', 'wild', 'storm'],
    { hp: 440, speed: 1.3, armour: 9, bounty: 35, bite: 22, lamp: 4, radius: 1, height: 1.2, cost: 12, tags: ['tank', 'armour'], cc: 0.6, pinAt: 12 },
    l('Heavily armoured. Charges barricades and walks through soldiers.', 'Tungt pansret. Stormer sperringer og går rett gjennom soldater.'),
    l('Protected by law. The law does not extend to this cabinet.', 'Fredet ved lov. Loven gjelder ikke i dette skapet.')),
  spiderling: E('spiderling', l('Spiderling', 'Edderkoppunge'), l('Spiderlings', 'Edderkoppunger'), ['gloom', 'storm', 'frost'],
    { hp: 13, speed: 3.5, bounty: 0.6, bite: 2, lamp: 1, radius: 0.3, height: 0.3, cost: 0.35, tags: ['swarm', 'minion', 'fast'], pinAt: 100 },
    l('Small, quick and one of many.', 'Liten, rask og én av mange.'),
    l('One of roughly sixty siblings. Never remembered by name.', 'Ett av omtrent seksti søsken. Ingen husker hva det heter.')),
  spider: E('spider', l('House Spider', 'Husedderkopp'), l('House Spiders', 'Husedderkopper'), ['gloom', 'storm', 'frost'],
    { hp: 4000, speed: 1.25, armour: 3, bounty: 160, bite: 20, lamp: 7, radius: 1.5, height: 2, cost: 30, tags: ['boss'], cc: 0.3, pinAt: 3, boss: true },
    l('Spins towers in and leaves spiderlings in her wake. Stand by a webbed tower, and it is free in no time.', 'Spinner inn tårn og slipper unger etter seg. Stå ved et innspunnet tårn, så er det løst i en fei.'),
    l('Rent-free tenant since 1974. Considers the cabinet hers, and has a case.', 'Har bodd her gratis siden 1974. Regner skapet som sitt, og har et poeng.')),
  centipede: E('centipede', l('Centipede', 'Skolopender'), l('Centipedes', 'Skolopendere'), ['stone', 'wild', 'storm'],
    { hp: 4400, speed: 1.35, armour: 5, bounty: 160, bite: 18, lamp: 7, radius: 1.1, height: 1, cost: 30, tags: ['boss'], cc: 0.3, pinAt: 3, boss: true },
    l('Gets faster the more it hurts. Curls up before it runs, and its tail knocks towers out of true.', 'Blir raskere jo mer det gjør vondt. Krøller seg sammen før den løper, og halen slår tårn ut av stilling.'),
    l('Forty-two legs, counted twice. The assistant who counted has since changed careers.', 'Førtito bein, talt to ganger. Assistenten som talte, har siden skiftet yrke.')),
  mouse: E('mouse', l('The Mouse', 'Musa'), l('Mice', 'Mus'), ['goblin', 'fire', 'wild'],
    { hp: 5200, speed: 1.3, armour: 0, bounty: 185, bite: 30, lamp: 8, radius: 1.9, height: 2.6, cost: 34, tags: ['boss'], cc: 0.3, pinAt: 3, boss: true },
    l('Enormous. Eats barricades, fills its cheeks with your coins and tramples whatever stands in the road. Drops what it took.', 'Diger. Spiser sperringer, fyller kinnene med myntene dine og tramper ned alt som står i veien. Mister alt den har tatt.'),
    l('To scale. We measured it once and did not go back.', 'I riktig målestokk. Vi målte den én gang og gikk aldri tilbake.')),
  hawkmoth: E('hawkmoth', l("Death's-Head Hawkmoth", 'Dødninghode'), l("Death's-Head Hawkmoths", 'Dødninghoder'), ['wing', 'frost', ''],
    { hp: 4300, speed: 1.35, armour: 3, bounty: 195, bite: 18, lamp: 7, radius: 1.7, height: 1.4, alt: 3, cost: 36, tags: ['boss', 'air'], cc: 0.3, pinAt: 3, boss: true },
    l('Its dust slows towers down, and its wings dim the lights. When it dives, everything can reach it.', 'Støvet gjør tårn trege, og vingene demper lysene. Når den stuper, kan alt nå den.'),
    l('Squeaks when disturbed. Wears a skull on its back, and has been told it is a bit much.', 'Piper når den forstyrres. Har hodeskalle på ryggen, og har fått høre at det er i overkant.')),
  bats: E('bats', l('Bat', 'Flaggermus'), l('Bats', 'Flaggermus'), ['wing', 'frost', ''],
    { hp: 9, speed: 3.4, bounty: 0.8, bite: 1, lamp: 1, radius: 0.3, height: 0.35, cost: 0.34, alt: 2.2, tags: ['air', 'swarm'], pinAt: 120, soon: true },
    l('They come as one flock and cross fast. One arrow at a time is not enough.', 'De kommer som én flokk og flyr fort. Én pil om gangen er ikke nok.'),
    l('Find their way by shouting. Have never learned to keep it down.', 'Finner veien ved å rope. Har aldri lært å dempe seg.')),
  balloon: E('balloon', l('Goblin Balloon', 'Goblinballong'), l('Goblin Balloons', 'Goblinballonger'), ['goblin', 'fire', ''],
    { hp: 150, speed: 1.55, bounty: 9, bite: 4, lamp: 4, radius: 0.95, height: 1.9, cost: 4.8, alt: 2.9, cc: 0.8, tags: ['air'], pinAt: 20, soon: true },
    l('Flies over the walls and lets three goblins down. Shoot it early, and they land hard.', 'Flyr over murene og slipper ned tre gobliner. Skyt den ned tidlig, så lander de hardt.'),
    l('Sewn from forty stolen bedsheets. Some of them are still warm.', 'Sydd av førti stjålne laken. Noen av dem er varme ennå.')),
  wyvern: E('wyvern', l('Wyvern', 'Wyvern'), l('Wyverns', 'Wyverner'), ['wing', 'frost', ''],
    { hp: 230, speed: 2.35, armour: 8, bounty: 23, bite: 14, lamp: 5, radius: 0.9, height: 0.9, cost: 8, alt: 2.6, cc: 0.7, tags: ['air', 'armour'], pinAt: 12, soon: true },
    l('Its scales shrug off small hits. It swoops at soldiers and walls, and down there it is soft.', 'Skjellene tåler småtreff. Den stuper på soldater og murer, og der nede er den myk.'),
    l('Has two legs where a dragon has four. Do not bring it up.', 'Har to bein der en drage har fire. Ikke nevn det.')),
  knight: E('knight', l('Shield-Bearer', 'Skjoldbærer'), l('Shield-Bearers', 'Skjoldbærere'), ['goblin', 'wild', ''],
    { hp: 118, speed: 1.5, armour: 2, bounty: 10.5, bite: 7, lamp: 4, radius: 0.62, height: 1.1, cost: 3.6, cc: 0.8, tags: ['armour', 'base'], pinAt: 30, soon: true },
    l('The shield stops whatever comes from the front. Hit it from the side or from behind.', 'Skjoldet stopper alt som kommer forfra. Treff den fra siden eller bakfra.'),
    l('The shield is a door. Somewhere there is a castle with a draught.', 'Skjoldet er ei dør. Et sted står det en borg med trekk.')),
  shade: E('shade', l('Shade', 'Skygge'), l('Shades', 'Skygger'), ['gloom', 'storm', 'frost'],
    { hp: 44, speed: 2.5, bounty: 5.4, bite: 6, lamp: 3, radius: 0.45, height: 1, cost: 1.9, tags: ['hunter'], pinAt: 40, soon: true },
    l('Slips out of sight. The Hearth, a Warden close by or a hit brings it back.', 'Glir ut av syne. Stjerneilden, en vokter like ved eller et treff gjør den synlig igjen.'),
    l('Followed somebody home once. They never turned round.', 'Fulgte etter noen hjem en gang. De snudde seg aldri.')),
  sapper: E('sapper', l('Powder Goblin', 'Kruttgoblin'), l('Powder Goblins', 'Kruttgobliner'), ['goblin', 'fire', 'frost'],
    { hp: 34, speed: 2.6, bounty: 4, bite: 0, lamp: 6, radius: 0.45, height: 0.65, cost: 1.5, tags: ['siege', 'fast'], pinAt: 40, soon: true },
    l('Runs at walls and soldiers with a lit keg. Fell it among its own, and the bang is yours.', 'Løper mot murer og soldater med en tent kagge. Feller du den midt i flokken, er smellet ditt.'),
    l('Very well liked. Always given plenty of room.', 'Svært godt likt. Får alltid god plass.')),
  dragon: E('dragon', l('The Ash Dragon', 'Askedragen'), l('Ash Dragons', 'Askedrager'), ['wing', 'fire', 'frost'],
    { hp: 4600, speed: 1.5, armour: 4, bounty: 205, bite: 22, lamp: 8, radius: 1.8, height: 1.6, cost: 38, alt: 3.2, cc: 0.3, tags: ['boss', 'air'], pinAt: 3, boss: true, soon: true },
    l('Flies in, lands on the road and breathes along it. Strike while she gets her breath back.', 'Flyr inn, lander på veien og blåser langs den. Slå til mens hun henter pusten.'),
    l('Her own fire went out. Now she would like yours.', 'Hennes egen ild har sluknet. Nå vil hun gjerne ha din.')),
};
/** Whoever can come today. ENEMY_IDS is for bits and for tests of completeness, this one for everything that is shown or drawn by lot. */
export const enemiesBuilt = (): readonly EnemyId[] => ENEMY_IDS.filter((id) => !ENEMIES[id].soon);
export const isFlyer = (t: EnemyId): boolean => ENEMIES[t].alt > 0;
export const isBoss = (t: EnemyId): boolean => !!ENEMIES[t].boss;
/** Elite versions: rarer, larger, worth it. */
export const ELITE = { hp: 3.4, scale: 1.32, bounty: 4, /** the same for pests that are heavy to begin with (cost 8 and up): 3.4 times a stag beetle was a boss nobody had announced */ heavyHp: 1.8, heavyBounty: 2, bite: 1.5, lamp: 1.6, speed: 0.94, armour: 2, cc: 0.7, name: l('Fine specimen', 'Praktfullt eksemplar') };
