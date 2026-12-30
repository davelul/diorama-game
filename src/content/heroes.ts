/** The six figures: wood, porcelain, paper, tin, sulphur and thread. Numbers here are the base values the sim uses. */
import type { L } from '@/core/i18n';
import type { HeroId, ProjectileKind } from '@/sim/types';
import { CHARMS } from './charms';
import { fill, l } from './text';

export interface AbilityDef { name: L; desc: L; /** Q: cooldown in seconds. R: seconds of fighting to charge (kills shorten it). */ cd: number }
export interface HeroDef {
  id: HeroId; name: L;
  /** what the figure is made of, one line */
  object: L;
  /** one or two dry sentences */
  desc: L;
  bow: { name: L; desc: L }; q: AbilityDef; r: AbilityDef;
  /** total stars needed before the figure may leave the drawer */
  stars: number;
  speed: number; range: number;
  dmg: number; period: number; arrow: ProjectileKind; arrowSpeed: number;
  crit: number; critMul: number;
  /** extra pests a shot passes through */ pierce: number;
  /** extra pests a shot jumps to */ bounce: number; bounceMul: number;
  /** armour ignored */ ap: number;
  /** burn damage per second and seconds */ burn: number; burnT: number;
  knock: number;
  /** a shot bursts: share of its damage to the others within so many steps */ splash?: number; splashR?: number;
  /** 1..5, for the hero sheet */
  ratings: { power: number; reach: number; crowd: number; /** slowing, stunning, pushing, holding */ control: number; support: number };
}

/** Numbers used by the abilities (sim) and by the descriptions above them. Damage is a multiple of the hero's current weapon damage. */
export const ABILITY = {
  arrowRain: { r: 3.4, dur: 2.6, tick: 0.26, mul: 0.62, slow: 0.7, reach: 12 },
  wildHunt: { mul: 11, speed: 15, width: 2.6, stun: 0.9 },
  punchBolt: { mul: 3.2, reach: 20, width: 1.0, knock: 4.5 },
  holdLine: { guards: 4, dur: 14, guardHp: 260, guardDmg: 16 },
  strike: { reach: 7.5, mul: 2.2, fireR: 1.35, fireDur: 4, fireMul: 0.95 },
  bonfire: { r: 7, mul: 9, burnMul: 1.4, fireR: 3.2, fireDur: 5 },
  stitch: { n: 6, r: 11, dur: 5, share: 0.45, slow: 0.5, mul: 1.1 },
  patchwork: { lampHeal: 5, lampShield: 20, dur: 8, haste: 0.4 },
  /** Saga's chain. arc = half angle; the third stroke: damage, reach, stun and push, and how much longer it takes; lapse = seconds without a stroke before the chain begins again; shard = a splinter's share */
  swing: { arc: 1.31, chopArc: 0.79, chop: 1.8, chopReach: 1.12, stun: 0.38, knock: 1, rest: 1.5, lapse: 1.4, shard: 0.7 },
  /** the dart: at least / past the target / at most, seconds; cut = on the way through; the seam hangs for `dur`, then bursts `w` wide each side */
  seam: { least: 4, past: 2, reach: 6.5, time: 0.24, cut: 1, w: 1.4, dur: 0.7, mul: 2.6 },
  shards: { dur: 3.2, tick: 0.2, mul: 0.36, slow: 0.7, speed: 0.15, end: 5, endR: 5, stun: 0.8, knock: 1.6 },
  /** Rune's ink: how sharply it turns (rad/s) and how far it looks for another; an inked pest that falls within `stay` seconds splashes `mul` onto those within spillR, and each splash is weaker than the last */
  ink: { turn: 11, look: 7, stay: 6, mul: 0.5, spillR: 2.2, fade: 0.7 },
  blot: { reach: 10, r: 3.6, dur: 2.2, pull: 4.5, slow: 0.3, endR: 2.8, mul: 3 },
  chapter: { n: 9, gap: 0.3, warn: 0.7, r: 2.4, mul: 3.6 },
} as const;
/** Saga: seconds from the start of a stroke (event `swing`) until it lands, by step; step 0 does not exist. */
export const SWING_HIT = [0, 0.09, 0.09, 0.17] as const;
/** Saga, Shards: how far the whirl of porcelain reaches while HF.SHARDS is set. */
export const SHARDS_R = 3.6;
/** The same with the charm that makes her a full dinner service. */
export const shardsReach = (charms: readonly string[]): number => SHARDS_R * (charms.includes('dinnerservice') ? 1 + CHARMS.dinnerservice.v.r : 1);
/** Steady aim: stand still this long for this much more fire rate. */
export const STEADY = { t: 0.4, rate: 0.35 };
export const DASH = { dist: 4.4, time: 0.18, cd: 2.4 };
export const HERO_COMMON = { radius: 0.5, pickup: 3.2 };

const A = ABILITY;
export const HEROES: Record<HeroId, HeroDef> = {
  linnea: {
    id: 'linnea', name: l('Linnea', 'Linnea'), object: l('Carved birch, moss-green hood', 'Utskåret bjørk, mosegrønn hette'),
    desc: l('Dependable at any distance. Has never once mentioned her splinters.', 'Til å stole på, på alle avstander. Har aldri nevnt flisene sine med et ord.'),
    bow: { name: l('Longbow', 'Langbue'), desc: l('Quick, far-reaching arrows. One in six lands particularly well.', 'Raske piler med lang rekkevidde. Hver sjette sitter ekstra godt.') },
    q: { name: l('Arrow Rain', 'Pileregn'), cd: 10, desc: fill(l('Arrows fall on one spot for {dur} seconds. Pests below slow down.', 'Det regner piler på ett sted i {dur} sekunder. Skadedyr under sakker farten.'), { dur: A.arrowRain.dur }) },
    r: { name: l('The Wild Hunt', 'Oskoreia'), cd: 70, desc: l('A carved stag gallops the length of the road, from the Lamp and outward. Pests are advised to move. They will not be in time.', 'En utskåret hjort galopperer langs hele veien, fra Lampen og utover. Skadedyr bør flytte seg. De rekker det ikke.') },
    stars: 0, speed: 6.1, range: 11, dmg: 13.7, period: 0.6, arrow: 'arrow', arrowSpeed: 30, crit: 0.16, critMul: 2.2, pierce: 0, bounce: 0, bounceMul: 0, ap: 2, burn: 0, burnT: 0, knock: 0,
    ratings: { power: 4, reach: 5, crowd: 2, control: 2, support: 1 },
  },
  tinn: {
    id: 'tinn', name: l('Tinn', 'Tinn'), object: l('Tin soldier, red coat, one leg slightly bent', 'Tinnsoldat, rød frakk, ett bein litt bøyd'),
    desc: l('Slow to load. Goes straight through a queue. Disapproves of queues.', 'Treg å lade. Går tvers gjennom en kø. Har lite til overs for køer.'),
    bow: { name: l('Crossbow', 'Armbrøst'), desc: l('Heavy bolts that pass through up to four pests in a line and care little for armour.', 'Tunge bolter som går gjennom opptil fire skadedyr på rad, og som bryr seg lite om panser.') },
    q: { name: l('Punch Bolt', 'Dundrebolt'), cd: 9, desc: l('One enormous bolt through everything in a line. What survives is moved back a good way.', 'Én diger bolt gjennom alt på rekke. Det som overlever, blir flyttet et godt stykke tilbake.') },
    r: { name: l('Hold the Line', 'Hold linja'), cd: 75, desc: fill(l('Four tin guards block the road for {dur} seconds, and everything that stands guard is mended.', 'Fire tinnvakter sperrer veien i {dur} sekunder, og alt som står vakt, blir reparert.'), { dur: A.holdLine.dur }) },
    stars: 4, speed: 5.5, range: 10, dmg: 20.8, period: 1.28, arrow: 'bolt', arrowSpeed: 34, crit: 0.05, critMul: 2, pierce: 3, bounce: 0, bounceMul: 0, ap: 6, burn: 0, burnT: 0, knock: 0.35,
    ratings: { power: 4, reach: 3, crowd: 4, control: 5, support: 2 },
  },
  flint: {
    id: 'flint', name: l('Flint', 'Flint'), object: l('Matchstick, red sulphur head', 'Fyrstikk, rødt svovelhode'),
    desc: l('His arrows keep working after they land. Not allowed near the archive.', 'Pilene hans jobber videre etter at de har truffet. Slipper ikke inn i arkivet.'),
    bow: { name: l('Tinder Bow', 'Fyrbue'), desc: l('Arrows that set pests alight. The fire stacks three times.', 'Piler som setter fyr på skadedyr. Ilden kan bygges opp i tre lag.') },
    q: { name: l('Strike', 'Fyr løs'), cd: 7, desc: l('Dash along the ground like a match along its box. The trail keeps burning.', 'Suser langs bakken som en fyrstikk langs esken. Sporet brenner videre.') },
    r: { name: l('Bonfire', 'Bål'), cd: 65, desc: l('Everything around him catches fire at once. He says it was on purpose.', 'Alt rundt ham tar fyr på én gang. Han sier det var meningen.') },
    stars: 10, speed: 6.5, range: 9.5, dmg: 9.5, period: 0.56, arrow: 'firearrow', arrowSpeed: 27, crit: 0.05, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 1, burn: 6.4, burnT: 3, knock: 0,
    ratings: { power: 5, reach: 2, crowd: 4, control: 2, support: 1 },
  },
  naal: {
    id: 'naal', name: l('Nål', 'Nål'), object: l('Seamstress, thread-spool skirt', 'Syerske med trådsnelle til skjørt'),
    desc: l('One needle, several pests. Nothing goes to waste in her drawer.', 'Én nål, flere skadedyr. I hennes skuff kastes ingenting.'),
    bow: { name: l('Needle Bow', 'Nålebue'), desc: l('The thread pulls each needle on to two more pests nearby.', 'Tråden drar hver nål videre til to skadedyr til i nærheten.') },
    q: { name: l('Stitch', 'Sy sammen'), cd: 11, desc: fill(l('Sews up to {n} pests together. They slow down, and what hurts one hurts them all.', 'Syr sammen opptil {n} skadedyr. De sakker farten, og det som skader én, skader alle.'), { n: A.stitch.n }) },
    r: { name: l('Patchwork', 'Lappeteppe'), cd: 70, desc: fill(l('Mends and shields the Lamp, shakes every tower free, and hurries figures and towers along for {dur} seconds.', 'Lapper og skjermer Lampen, løsner alle tårn og får figurer og tårn til å skynde seg i {dur} sekunder.'), { dur: A.patchwork.dur }) },
    stars: 18, speed: 6.1, range: 9.5, dmg: 8.8, period: 0.56, arrow: 'needle', arrowSpeed: 32, crit: 0.05, critMul: 2, pierce: 0, bounce: 2, bounceMul: 0.7, ap: 3, burn: 0, burnT: 0, knock: 0,
    ratings: { power: 3, reach: 3, crowd: 4, control: 4, support: 5 },
  },
  saga: {
    id: 'saga', name: l('Saga', 'Saga'), object: l('Porcelain, mended with gold', 'Porselen, lappet med gull'),
    desc: l('Has been broken before. Did not care for it.', 'Har vært knust før. Likte det ikke.'),
    bow: { name: l('Letter Opener', 'Brevåpneren'), desc: l('A brass blade that sweeps everything in front of her: left, right, and a third stroke from above that stuns and pushes. She jumps for whatever flies.', 'Et messingblad som feier alt foran henne: venstre, høyre, og et tredje slag ovenfra som lammer og dytter. Det som flyr, hopper hun etter.') },
    q: { name: l('Gold Seam', 'Gullsøm'), cd: 8, desc: l('Darts straight through a line of pests. A seam of gold stays in the air behind her, and bursts a moment later.', 'Farer tvers gjennom en rekke skadedyr. En søm av gull blir hengende i lufta bak henne og sprenges et øyeblikk etter.') },
    r: { name: l('Shards', 'Skår'), cd: 70, desc: fill(l('Goes to pieces for {dur} seconds and sweeps the road around her with them. Then she is mended, with a blow of gold.', 'Går i knas i {dur} sekunder og feier veien rundt seg med bitene. Så blir hun hel igjen, med et smell av gull.'), { dur: A.shards.dur }) },
    stars: 0, speed: 6.6, range: 3.4, dmg: 9.7, period: 0.5, arrow: 'shard', arrowSpeed: 26, crit: 0.08, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 4, burn: 0, burnT: 0, knock: 0,
    ratings: { power: 5, reach: 1, crowd: 5, control: 3, support: 1 },
  },
  rune: {
    id: 'rune', name: l('Rune', 'Rune'), object: l('Folded paper and midnight ink', 'Brettet papir og midnattsblått blekk'),
    desc: l('Writes down what is about to happen. It usually does.', 'Skriver ned det som skal til å skje. Det pleier det å gjøre.'),
    bow: { name: l('Quill Staff', 'Fjærstaven'), desc: l('Drops of ink that find their own way, burst, and do not mind armour. When an inked pest falls, the ink splashes onto its neighbours.', 'Blekkdråper som finner veien selv, sprekker og ikke bryr seg om panser. Når et skadedyr med blekk på seg faller, spruter blekket på naboene.') },
    q: { name: l('Full Stop', 'Punktum'), cd: 11, desc: fill(l('A blot that draws everything around it to its middle for {dur} seconds. Then it closes.', 'En flekk som trekker alt rundt seg inn mot midten i {dur} sekunder. Så lukker den seg.'), { dur: A.blot.dur }) },
    r: { name: l('The Last Chapter', 'Siste kapittel'), cd: 72, desc: fill(l('Writes {n} signs into the sky. They come down one after another, where the pests stand thickest.', 'Skriver {n} tegn på himmelen. De kommer ned ett etter ett, der skadedyrene står tettest.'), { n: A.chapter.n }) },
    stars: 0, speed: 5.7, range: 9, dmg: 14.8, period: 1.05, arrow: 'ink', arrowSpeed: 16, crit: 0.05, critMul: 2, pierce: 0, bounce: 0, bounceMul: 0, ap: 99, burn: 0, burnT: 0, knock: 0, splash: 0.6, splashR: 1.6,
    ratings: { power: 3, reach: 3, crowd: 5, control: 4, support: 2 },
  },
};
export const heroUnlocked = (id: HeroId, totalStars: number): boolean => totalStars >= HEROES[id].stars;
