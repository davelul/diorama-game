/** The 22 weapons of Night Swarm: numbers per level in one compact row each, and the words on the cards.
 *  Behaviour lives in sim/arms (one file per family); what a weapon sends to pictures and sound stands in docs/swarm-arms.md; strengths are measured with tools/swarm-arms.mjs.
 *  Words follow the numbers: `{dmg%}` how much more than the level before, `{cd%}` how much more often, `{key}` the value itself, `{key:p}` the value as a percentage, `{+key}` how much was added. Keys are those of ArmNums or of `v`. */
import type { L } from '@/core/i18n';
import { l, num } from '@/content/text';
import type { HeroId, HeroStats, PassiveId, WeaponId } from '../types';
import type { ArmNums, ArmStep, WeaponDef } from './shapes';

type Base = Partial<Omit<ArmNums, 'v'>> & { v?: Record<string, number> };
const ZERO: ArmNums = { dmg: 0, cd: 0, area: 0, speed: 0, dur: 0, amount: 0, pierce: 0, bounce: 0, knock: 0, crit: 0, critMul: 2, v: {} };
const KEYS = ['dmg', 'cd', 'area', 'speed', 'dur', 'amount', 'pierce', 'bounce', 'knock', 'crit', 'critMul'] as const;
/** base + everything the steps add, then times everything they multiply */
function work(base: Base, steps: ArmStep[]): ArmNums {
  const n: ArmNums = { ...ZERO, ...base, v: { ...base.v } };
  for (const s of steps) { for (const k of KEYS) n[k] += s[k] ?? 0; for (const k in s.v) n.v[k] = (n.v[k] ?? 0) + s.v[k]; }
  for (const s of steps) for (const k in s.mul) n[k as 'dmg'] *= s.mul[k as 'dmg']!;
  return n;
}
const get = (n: ArmNums, k: string): number => (KEYS as readonly string[]).includes(k) ? n[k as 'dmg'] : n.v[k] ?? 0;
function words(t: L, a: ArmNums, b: ArmNums): L {
  const f = (s: string, g: 'en' | 'no'): string => s.replace(/\{(\+?)(\w+)(%|:p)?\}/g, (_, plus: string, k: string, m?: string) => {
    const x = get(a, k), y = get(b, k);
    return m === '%' ? `${Math.round(Math.abs(k === 'cd' ? x / y - 1 : y / x - 1) * 100)} %` : m === ':p' ? `${Math.round(y * 100)} %` : num(plus ? y - x : y)[g];
  });
  return { en: f(t.en, 'en'), no: f(t.no, 'no') };
}
type Step = [en: string, no: string, step: ArmStep];
interface Row { hero?: HeroId; rarity?: 0 | 1 | 2 | 3; weight?: number; name: [string, string]; desc: [string, string]; base: Base; steps: [Step, Step, Step, Step, Step, Step, Step]; evo: { with: PassiveId; name: [string, string]; desc: [string, string]; step: ArmStep }; uses: (keyof HeroStats)[]; fix?: WeaponDef['fix'] }
const W = (id: WeaponId, r: Row): WeaponDef => {
  const steps = r.steps.map((s) => s[2]), at = (n: number): ArmNums => work(r.base, steps.slice(0, n));
  return { id, name: l(...r.name), desc: words(l(...r.desc), at(0), at(0)), levels: r.steps.map((s, i) => words(l(s[0], s[1]), at(i), at(i + 1))), evo: { name: l(...r.evo.name), desc: words(l(...r.evo.desc), at(7), work(r.base, [...steps, r.evo.step])), with: r.evo.with }, hero: r.hero, weight: r.weight ?? 1, rarity: r.rarity ?? 0, base: work(r.base, []), steps, evolved: r.evo.step, uses: r.uses, fix: r.fix };
};
const FLY: (keyof HeroStats)[] = ['might', 'haste', 'reach', 'amount', 'crit', 'pierce'], ROUND: (keyof HeroStats)[] = ['might', 'haste', 'area', 'amount'];

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  // ------------------------------------------------------------------------------------------ the six of the figures
  longbow: W('longbow', { hero: 'linnea', name: ['Longbow', 'Langbue'],
    desc: ['Quick arrows at whatever is nearest. Wants distance and a clear view.', 'Raske piler mot det som er nærmest. Vil ha avstand og fri sikt.'],
    base: { dmg: 13.5, cd: 0.72, area: 14, speed: 27, amount: 1, pierce: 1, crit: 0.05, v: { volley: 0, split: 0 } },
    steps: [
      ['One more arrow, for the next pest', 'Én pil til, til neste skadedyr', { amount: 1 }],
      ['Drawn {cd%} faster', 'Trekkes {cd%} raskere', { mul: { cd: 0.8 } }],
      ['Arrows pass through one more pest', 'Piler går gjennom ett skadedyr til', { pierce: 1 }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.5 } }],
      ['One more arrow', 'Én pil til', { amount: 1 }],
      ['Every {volley}th draw is a volley twice as wide', 'Hvert {volley}. drag er en dobbelt så stor salve', { v: { volley: 4 } }],
      ['{dmg%} more damage, through one more pest', '{dmg%} mer skade, gjennom ett skadedyr til', { pierce: 1, mul: { dmg: 1.7 } }],
    ],
    evo: { with: 'spool', name: ['Northern Bow', 'Nordlysbuen'], desc: ['Every arrow splits in three where it lands. The sky approves.', 'Hver pil deler seg i tre der den treffer. Himmelen er enig.'], step: { v: { split: 3 }, mul: { dmg: 1.35 } } }, uses: FLY }),
  opener: W('opener', { hero: 'saga', name: ['Letter Opener', 'Brevåpneren'],
    desc: ['Sweeps in front of you, then behind. Go where they are.', 'Feier foran deg, så bak deg. Gå dit de er.'],
    base: { dmg: 13.5, cd: 1.45, area: 3.3, amount: 2, knock: 0.5, v: { arc: 2.6, chop: 1.8, guard: 0, wave: 0, mend: 0 } },
    steps: [
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.3 } }],
      ['Reaches {area%} further', 'Når {area%} lenger', { mul: { area: 1.18 } }],
      ['A third stroke, the heavy one', 'Et tredje slag, det tunge', { amount: 1 }],
      ['Strikes {cd%} more often', 'Slår {cd%} oftere', { mul: { cd: 0.84 } }],
      ['While the blade moves, you take a third less harm', 'Mens bladet er i bevegelse, tar du en tredel mindre skade', { v: { guard: 0.34 } }],
      ['Reaches {area%} further and shoves', 'Når {area%} lenger og dytter', { knock: 0.7, mul: { area: 1.18 } }],
      ['One more stroke, {dmg%} more damage', 'Ett slag til, {dmg%} mer skade', { amount: 1, mul: { dmg: 1.1 } }],
    ],
    evo: { with: 'patch', name: ['Golden Seam', 'Gullsømmen'], desc: ['Every stroke sends out a golden wave, and what it cuts mends you a little.', 'Hvert slag sender ut en gyllen bølge, og det den kutter, lapper deg litt.'], step: { speed: 15, v: { wave: 1, mend: 0.25 }, mul: { dmg: 1.8 } } }, uses: ['might', 'haste', 'area', 'amount', 'crit', 'knock'] }),
  quill: W('quill', { hero: 'rune', name: ['Quill', 'Fjærpennen'],
    desc: ['Ink that finds its own way and bursts. Inked pests take {more:p} more from you.', 'Blekk som finner veien selv og sprekker. Med blekk på seg tar de {more:p} mer skade av deg.'],
    base: { dmg: 11.5, cd: 1.4, area: 1.5, speed: 13, amount: 2, dur: 5, v: { more: 0.15, spill: 0, next: 0 } },
    steps: [
      ['One more drop', 'Én dråpe til', { amount: 1 }],
      ['Bursts {area%} wider', 'Sprekker {area%} bredere', { mul: { area: 1.25 } }],
      ['Inked pests splash when they fall', 'Skadedyr med blekk på seg spruter når de faller', { v: { spill: 0.4 } }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.35 } }],
      ['Inked pests take {more:p} more from you', 'Med blekk på seg tar de {more:p} mer skade av deg', { v: { more: 0.15 } }],
      ['Writes {cd%} faster', 'Skriver {cd%} raskere', { mul: { cd: 0.8 } }],
      ['One more drop, bursts {area%} wider', 'Én dråpe til, sprekker {area%} bredere', { amount: 1, mul: { area: 1.15 } }],
    ],
    evo: { with: 'magnifier', name: ['The Last Word', 'Siste ord'], desc: ['An inked pest that falls bursts, and inks the next. Sentences may run long.', 'Et skadedyr med blekk på seg sprekker når det faller, og flekker til neste. Setningen kan bli lang.'], step: { v: { spill: 0.15, next: 1 }, mul: { dmg: 1.4 } } }, uses: [...ROUND, 'reach', 'lasting'] }),
  matches: W('matches', { hero: 'flint', name: ['Matches', 'Fyrstikker'],
    desc: ['A bundle where they stand thickest. The ground burns for a while. Lead them through it.', 'En bunt der de står tettest. Bakken brenner en stund. Lokk dem gjennom.'],
    base: { dmg: 3.4, cd: 2, area: 2, dur: 3, amount: 1, v: { reach: 10, blast: 0, burn: 0, pull: 0 } },
    steps: [
      ['Burns {dur%} longer', 'Brenner {dur%} lenger', { mul: { dur: 1.4 } }],
      ['One more bundle', 'Én bunt til', { amount: 1 }],
      ['The fire is {area%} wider', 'Bålet er {area%} bredere', { mul: { area: 1.15 } }],
      ['Goes off with a bang where it lands', 'Smeller der den lander', { v: { blast: 2.2 } }],
      ['One more bundle', 'Én bunt til', { amount: 1 }],
      ['Whoever leaves the fire keeps burning', 'De som går ut av bålet, brenner videre', { v: { burn: 0.8 } }],
      ['{cd%} more often, {dmg%} hotter', '{cd%} oftere, {dmg%} varmere', { mul: { cd: 0.9, dmg: 1.1 } }],
    ],
    evo: { with: 'candle', name: ['Midsummer', 'Sankthans'], desc: ['Great fires that draw them in. Attendance is not voluntary.', 'Store bål som trekker dem til seg. Oppmøtet er ikke frivillig.'], step: { v: { pull: 2.4 }, mul: { area: 1.35, dmg: 1.6 } } }, uses: [...ROUND, 'lasting', 'ails'] }),
  needle: W('needle', { hero: 'naal', name: ['Needle and Thread', 'Nål og tråd'],
    desc: ['Leaps from pest to pest. The thread stays behind and cuts. Best where they stand close.', 'Hopper fra skadedyr til skadedyr. Tråden blir hengende og kutter. Best der de står tett.'],
    base: { dmg: 8, cd: 1.45, speed: 26, area: 6, bounce: 3, amount: 1, dur: 1.3, crit: 0.08, v: { cut: 0.18, slow: 0, web: 0 } },
    steps: [
      ['{+bounce} more leaps', '{+bounce} hopp til', { bounce: 2 }],
      ['The thread hangs {dur%} longer', 'Tråden henger {dur%} lenger', { mul: { dur: 1.7 } }],
      ['One more needle', 'Én nål til', { amount: 1 }],
      ['Threads hold them back: {slow:p} slower', 'Tråder holder igjen: {slow:p} saktere', { v: { slow: 0.4 } }],
      ['{+bounce} more leaps', '{+bounce} hopp til', { bounce: 3 }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.25 } }],
      ['One more needle, {cd%} more often', 'Én nål til, {cd%} oftere', { amount: 1, mul: { cd: 0.88 } }],
    ],
    evo: { with: 'bellows', name: ['The Loom', 'Veven'], desc: ['Threads stay stretched between everything it touched. Tidy work.', 'Trådene blir stående spent mellom alt den har rørt. Pent håndverk.'], step: { v: { web: 1 }, mul: { dur: 1.6, dmg: 1.7 } } }, uses: ['might', 'haste', 'reach', 'lasting', 'amount', 'crit'] }),
  musket: W('musket', { hero: 'tinn', name: ['Musket', 'Musketten'],
    desc: ['A cone of shot that shoves them back. Stand close, stand firm.', 'En vifte av hagl som dytter dem bakover. Stå nær, stå støtt.'],
    base: { dmg: 10, cd: 1.35, area: 9.5, speed: 32, amount: 7, pierce: 1, knock: 1.3, crit: 0.04, v: { cone: 0.62, near: 0, twice: 0, round: 0 } },
    steps: [
      ['{+amount} more balls', '{+amount} kuler til', { amount: 2 }],
      ['Shoves {knock%} harder', 'Dytter {knock%} hardere', { mul: { knock: 1.6 } }],
      ['Balls pass through {+pierce} more pests', 'Kuler går gjennom {+pierce} skadedyr til', { pierce: 2 }],
      ['Loaded {cd%} faster', 'Lades {cd%} raskere', { mul: { cd: 0.85 } }],
      ['{near:p} more damage within four steps', '{near:p} mer skade innen fire skritt', { v: { near: 0.6 } }],
      ['{+amount} more balls, through {+pierce} more pests', '{+amount} kuler til, gjennom {+pierce} skadedyr til', { amount: 5, pierce: 3 }],
      ['Two barrels: a second shot right after', 'To løp: ett skudd til rett etterpå', { v: { twice: 1 } }],
    ],
    evo: { with: 'whetstone', name: ['The Salute', 'Salutten'], desc: ['All the way round, with smoke. Twenty-one guns seemed excessive.', 'Hele veien rundt, med røyk. Tjueen skudd virket overdrevet.'], step: { amount: 9, pierce: 3, v: { round: 1 }, mul: { dmg: 1.35 } } }, uses: [...FLY, 'knock'] }),
  // ------------------------------------------------------------------------------------------ the contraptions of the cabinet
  mortar: W('mortar', { name: ['Thimble Mortar', 'Fingerbølmorter'],
    desc: ['Shells where the crowd is thickest. Slow, and worth waiting for.', 'Granater der det er trangest. Treg, og verdt å vente på.'],
    base: { dmg: 18, cd: 2, area: 2.2, amount: 1, knock: 0.6, v: { reach: 13, stun: 0, beads: 0 } },
    steps: [
      ['Bursts {area%} wider', 'Sprenger {area%} bredere', { mul: { area: 1.2 } }],
      ['One more shell', 'Én granat til', { amount: 1 }],
      ['The blast stuns for {stun} s', 'Smellet lammer i {stun} s', { v: { stun: 0.6 } }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.35 } }],
      ['One more shell', 'Én granat til', { amount: 1 }],
      ['Loaded {cd%} faster', 'Lades {cd%} raskere', { mul: { cd: 0.84 } }],
      ['One more shell, {area%} wider', 'Én granat til, {area%} bredere', { amount: 1, mul: { area: 1.18 } }],
    ],
    evo: { with: 'magnifier', name: ['Bead Hail', 'Perlehagl'], desc: ['Every shell bursts into beads, and then the beads burst too.', 'Hver granat sprekker i perler, og så sprekker perlene også.'], step: { v: { beads: 7 }, mul: { dmg: 1.65 } } }, uses: ROUND }),
  globe: W('globe', { rarity: 0, name: ['Snow Globe', 'Snøkula'],
    desc: ['Cold all around you, in beats. Whatever is near gets {slow:p} slower.', 'Kulde rundt deg, i takt. Alt i nærheten går {slow:p} saktere.'],
    base: { dmg: 4, cd: 1.15, area: 3.7, amount: 1, v: { slow: 0.35, freeze: 0, ice: 1, brittle: 0 } },
    steps: [
      ['The cold reaches {area%} further', 'Kulda når {area%} lenger', { mul: { area: 1.2 } }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.6 } }],
      ['Beats {cd%} faster', 'Slår {cd%} raskere', { mul: { cd: 0.78 } }],
      ['Every {freeze}th beat freezes them solid', 'Hvert {freeze}. slag fryser dem faste', { v: { freeze: 5 } }],
      ['Reaches {area%} further, {slow:p} slower', 'Når {area%} lenger, {slow:p} saktere', { v: { slow: 0.15 }, mul: { area: 1.15 } }],
      ['Cold pests are brittle: {brittle:p} more from you', 'Kalde skadedyr er sprø: {brittle:p} mer skade fra deg', { v: { brittle: 0.25 } }],
      ['{dmg%} more damage, freezes every {freeze}th beat', '{dmg%} mer skade, fryser hvert {freeze}. slag', { v: { freeze: -1 }, mul: { dmg: 1.6 } }],
    ],
    evo: { with: 'clockwork', name: ['Blizzard', 'Snøstormen'], desc: ['Winter all over the picture. Every other beat freezes them solid.', 'Vinter i hele bildet. Annethvert slag fryser dem faste.'], step: { v: { freeze: -2, ice: 0.4 }, mul: { area: 1.5, dmg: 1.35 } } }, uses: ['might', 'haste', 'area', 'amount', 'lasting'] }),
  lens: W('lens', { rarity: 1, name: ['Burning Glass', 'Brennglasset'],
    desc: ['A beam into the thick of them. Walk sideways, and it sweeps the lot.', 'En stråle midt i flokken. Gå sidelengs, så sveiper den over hele gjengen.'],
    base: { dmg: 4.6, cd: 2.9, dur: 1.8, area: 0.5, speed: 1.9, amount: 1, v: { len: 9, burn: 0, heat: 0, across: 0 } },
    steps: [
      ['The beam is {len%} longer', 'Strålen er {len%} lengre', { v: { len: 3 } }],
      ['Stays lit {dur%} longer', 'Lyser {dur%} lenger', { mul: { dur: 1.25 } }],
      ['Sets pests on fire', 'Setter fyr på skadedyr', { v: { burn: 1.2 } }],
      ['A second beam, the other way', 'En stråle til, andre veien', { amount: 1 }],
      ['Half as broad again', 'Halvannen gang så bred', { mul: { area: 1.5 } }],
      ['{dmg%} hotter', '{dmg%} varmere', { mul: { dmg: 1.25 } }],
      ['Hotter for each second they stay in it', 'Varmere for hvert sekund de blir i den', { v: { heat: 0.25 } }],
    ],
    evo: { with: 'mirror', name: ['Sun Mirror', 'Solspeilet'], desc: ['A line of light across everything, turning slowly. It never goes out.', 'En linje av lys tvers over alt, som dreier langsomt. Den slukner aldri.'], step: { v: { len: 11, across: 1 }, mul: { area: 1.4, dmg: 2 } } }, uses: ['might', 'haste', 'area', 'lasting', 'amount', 'crit', 'ails'] }),
  leyden: W('leyden', { rarity: 1, name: ['Leyden Jar', 'Leidnerflaska'],
    desc: ['Lightning that jumps from pest to pest. The denser they stand, the better.', 'Lyn som hopper fra skadedyr til skadedyr. Jo tettere, jo bedre.'],
    base: { dmg: 18.5, cd: 1.25, area: 4.8, amount: 1, bounce: 5, crit: 0.05, v: { reach: 10, stun: 0, fade: 0.9, sky: 0, twin: 0 } },
    steps: [
      ['Jumps to {+bounce} more pests', 'Hopper til {+bounce} skadedyr til', { bounce: 3 }],
      ['The shock stuns for {stun} s', 'Støtet lammer i {stun} s', { v: { stun: 0.4 } }],
      ['One more bolt', 'Ett lyn til', { amount: 1 }],
      ['Jumps {area%} further without tiring', 'Hopper {area%} lenger uten å bli sliten', { v: { fade: 0.1 }, mul: { area: 1.3 } }],
      ['Jumps to {+bounce} more pests', 'Hopper til {+bounce} skadedyr til', { bounce: 5 }],
      ['Charges {cd%} faster', 'Lades {cd%} raskere', { mul: { cd: 0.84 } }],
      ['One more bolt, {dmg%} more damage', 'Ett lyn til, {dmg%} mer skade', { amount: 1, mul: { dmg: 1.6 } }],
    ],
    evo: { with: 'clover', name: ['Thunderstorm', 'Tordenværet'], desc: ['Strikes from above, all over the picture. Luck decides how often it strikes twice.', 'Slår ned ovenfra, over hele bildet. Flaksen avgjør hvor ofte det slår ned to ganger.'], step: { amount: 1, bounce: 3, v: { sky: 1.6, twin: 0.3 }, mul: { dmg: 1.35 } } }, uses: ['might', 'haste', 'area', 'amount', 'crit', 'luck'] }),
  censer: W('censer', { name: ['Lavender Censer', 'Lavendelkaret'],
    desc: ['Lavender smoke in your footsteps, straight through armour. Keep walking.', 'Lavendelrøyk i fotsporene dine, rett gjennom panser. Fortsett å gå.'],
    base: { dmg: 5.2, cd: 0.5, area: 1.4, dur: 2.6, amount: 1, v: { poison: 1.5, slow: 0, linger: 0, balls: 0 } },
    steps: [
      ['The smoke is {area%} wider', 'Røyken er {area%} bredere', { mul: { area: 1.25 } }],
      ['Hangs {dur%} longer', 'Henger {dur%} lenger', { mul: { dur: 1.35 } }],
      ['Bites {dmg%} harder', 'Biter {dmg%} hardere', { mul: { dmg: 1.5 } }],
      ['Pests in it walk {slow:p} slower', 'Skadedyr i den går {slow:p} saktere', { v: { slow: 0.3 } }],
      ['The smoke is {area%} wider', 'Røyken er {area%} bredere', { mul: { area: 1.2 } }],
      ['The poisoned leave smoke where they fall', 'De forgiftede etterlater røyk der de faller', { v: { linger: 0.35 } }],
      ['Hangs {dur%} longer, bites {dmg%} harder', 'Henger {dur%} lenger, biter {dmg%} hardere', { mul: { dur: 1.25, dmg: 1.25 } }],
    ],
    evo: { with: 'slippers', name: ['Mothballs', 'Møllkulene'], desc: ['Mothballs roll out behind you, burst, and hang in the air. Wings take it twice as badly.', 'Møllkuler triller ut bak deg, sprekker og blir hengende i lufta. Vinger tåler det dobbelt så dårlig.'], step: { v: { balls: 1 }, mul: { area: 1.3, dmg: 1.9 } } }, uses: ['might', 'area', 'lasting', 'speed', 'ails', 'amount'] }),
  toybox: W('toybox', { rarity: 1, name: ['Toy Box', 'Lekekista'],
    desc: ['Tin soldiers keep step with you and shoot, twice as fast when you stand still.', 'Tinnsoldater går i takt med deg og skyter, dobbelt så fort når du står stille.'],
    base: { dmg: 15.5, cd: 1.1, area: 9, speed: 24, amount: 2, pierce: 1, crit: 0.04, v: { still: 1, push: 0, drum: 0, crack: 0 } },
    steps: [
      ['One more soldier', 'Én soldat til', { amount: 1 }],
      ['They load {cd%} faster', 'De lader {cd%} raskere', { mul: { cd: 0.78 } }],
      ['Their shots pass through two more pests and shove', 'Skuddene går gjennom to skadedyr til og dytter', { pierce: 2, knock: 0.6 }],
      ['One more soldier', 'Én soldat til', { amount: 1 }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.8 } }],
      ['A drummer: all your weapons {drum:p} faster', 'En trommeslager: alle våpnene dine {drum:p} raskere', { v: { drum: 0.1 } }],
      ['One more soldier, {dmg%} more damage', 'Én soldat til, {dmg%} mer skade', { amount: 1, mul: { dmg: 1.6 } }],
    ],
    evo: { with: 'spool', name: ['The Nutcrackers', 'Nøtteknekkerne'], desc: ['They walk up to pests on their own and crack them. They have waited since December.', 'De går bort til skadedyrene på egen hånd og knekker dem. De har ventet siden desember.'], step: { knock: -0.4, v: { crack: 1.4 }, mul: { dmg: 0.8 } } }, uses: FLY }),
  musicbox: W('musicbox', { rarity: 0, name: ['Music Box', 'Spilledåsa'],
    desc: ['Rings of notes that push everything away. Buys room when it gets tight.', 'Ringer av toner som skyver alt unna. Gir plass når det blir trangt.'],
    base: { dmg: 5.2, cd: 2.4, area: 5.4, speed: 9, amount: 1, knock: 2.2, v: { stun: 0, beat: 3, sleep: 0 } },
    steps: [
      ['Carries {area%} further', 'Bærer {area%} lenger', { mul: { area: 1.22 } }],
      ['Every {beat}rd ring stuns for {stun} s', 'Hver {beat}. ring lammer i {stun} s', { v: { stun: 0.8 } }],
      ['Plays {cd%} faster', 'Spiller {cd%} raskere', { mul: { cd: 0.85 } }],
      ['A second ring right after the first', 'En ring til rett etter den første', { amount: 1 }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.3 } }],
      ['Carries {area%} further, pushes {knock%} harder', 'Bærer {area%} lenger, skyver {knock%} hardere', { mul: { area: 1.15, knock: 1.3 } }],
      ['Every ring stuns, {dmg%} more damage', 'Hver ring lammer, {dmg%} mer skade', { v: { beat: -2 }, mul: { dmg: 1.15 } }],
    ],
    evo: { with: 'candle', name: ['Lullaby', 'Vuggesangen'], desc: ['They lie down and sleep. The first blow after that counts threefold.', 'De legger seg og sover. Det første slaget etterpå teller tredobbelt.'], step: { v: { sleep: 2.6 }, mul: { area: 1.25, dmg: 1.9 } } }, uses: ['might', 'haste', 'area', 'reach', 'amount', 'knock', 'lasting'] }),
  pins: W('pins', { name: ['Pins', 'Knappenålene'],
    desc: ['Pins circling you, close in. Let the pests come to you.', 'Knappenåler i ring rundt deg, tett på. La skadedyrene komme.'],
    base: { dmg: 9, cd: 0.45, area: 2.5, speed: 2.7, amount: 3, knock: 0.3, v: { catch: 0, out: 0 } },
    steps: [
      ['One more pin', 'Én nål til', { amount: 1 }],
      ['They turn {speed%} faster', 'De går {speed%} raskere rundt', { mul: { speed: 1.35 } }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.7 } }],
      ['{+amount} more pins', '{+amount} nåler til', { amount: 2 }],
      ['They catch spit and stings in the air', 'De fanger spytt og brodder i lufta', { v: { catch: 1 } }],
      ['The ring is {area%} wider and shoves', 'Ringen er {area%} videre og dytter', { knock: 0.5, mul: { area: 1.25 } }],
      ['{+amount} more pins, {dmg%} more damage', '{+amount} nåler til, {dmg%} mer skade', { amount: 2, mul: { dmg: 1.9 } }],
    ],
    evo: { with: 'thimble', name: ['The Hedgehog', 'Pinnsvinet'], desc: ['The pins shoot out all round and come back. Every point of armour makes them 6 % sharper.', 'Nålene farer ut til alle kanter og kommer tilbake. Hvert poeng rustning gjør dem 6 % kvassere.'], step: { amount: 2, v: { out: 2.4 }, mul: { dmg: 1.6 } } }, uses: ['might', 'haste', 'area', 'reach', 'amount', 'armour'],
    fix(s, h) { if (s.v.out > 0) s.dmg *= 1 + 0.06 * h.armour; } }),
  iron: W('iron', { name: ['Flatiron', 'Strykejernet'],
    desc: ['Falls on the toughest pest nearby and stuns the rest. One at a time, thoroughly.', 'Faller på det seigeste skadedyret i nærheten og lammer resten. Ett om gangen, grundig.'],
    base: { dmg: 36, cd: 2.4, area: 1.95, amount: 1, knock: 0.8, v: { reach: 12, stun: 0.8, steam: 0, big: 0, again: 0 } },
    steps: [
      ['{dmg%} heavier', '{dmg%} tyngre', { mul: { dmg: 1.35 } }],
      ['The sole is {area%} wider', 'Sålen er {area%} bredere', { mul: { area: 1.2 } }],
      ['Leaves scalding steam behind', 'Etterlater skåldhet damp', { v: { steam: 1.8 } }],
      ['One more iron', 'Ett strykejern til', { amount: 1 }],
      ['Heats up {cd%} faster', 'Blir varmt {cd%} raskere', { mul: { cd: 0.85 } }],
      ['Half as much again to fine specimens and bosses', 'Halvannen gang skaden på praktfulle eksemplarer og sjefer', { v: { big: 0.5 } }],
      ['One more iron, {area%} wider', 'Ett strykejern til, {area%} bredere', { amount: 1, mul: { area: 1.1 } }],
    ],
    evo: { with: 'whetstone', name: ['Washday', 'Vaskedagen'], desc: ['Whatever it flattens, it goes on to the next. All creases are removed.', 'Har det flatet ut noe, går det videre til neste. Alle folder forsvinner.'], step: { v: { again: 4 }, mul: { dmg: 1.3, area: 1.15 } } }, uses: ROUND }),
  // ------------------------------------------------------------------------------------------ things from drawers
  lantern: W('lantern', { name: ['Lantern', 'Lykta'],
    desc: ['Burns whatever comes close. Walk right up to them.', 'Brenner alt som kommer nær. Gå tett innpå.'],
    base: { dmg: 5.4, cd: 0.4, area: 2.6, amount: 1, v: { burn: 0, core: 0, gather: 0, beam: 0 } },
    steps: [
      ['Shines {area%} wider', 'Lyser {area%} videre', { mul: { area: 1.2 } }],
      ['{dmg%} hotter', '{dmg%} varmere', { mul: { dmg: 1.5 } }],
      ['Sets pests on fire', 'Setter fyr på skadedyr', { v: { burn: 2 } }],
      ['Shines {area%} wider', 'Lyser {area%} videre', { mul: { area: 1.2 } }],
      ['Twice as hot in the inner half', 'Dobbelt så varm i den innerste halvdelen', { v: { core: 1 } }],
      ['Flickers {cd%} faster', 'Blafrer {cd%} raskere', { mul: { cd: 0.76 } }],
      ['{dmg%} hotter, {area%} wider', '{dmg%} varmere, {area%} videre', { mul: { dmg: 1.4, area: 1.12 } }],
    ],
    evo: { with: 'honey', name: ['Lighthouse', 'Fyrlykta'], desc: ['A beam turns around you as well, far out. Shipping is safe.', 'En lyskjegle går rundt deg i tillegg, langt utover. Skipsfarten er trygg.'], step: { v: { beam: 14 }, mul: { dmg: 1.2, area: 1.1 } } }, uses: ['might', 'haste', 'area', 'amount', 'ails'] }),
  top: W('top', { rarity: 1, name: ['Spinning Top', 'Snurrebassen'],
    desc: ['Ricochets through the crowd until it tires. A single pest bores it.', 'Spretter gjennom flokken til den går lei. Ett enslig skadedyr kjeder den.'],
    base: { dmg: 27, cd: 2.6, area: 0.6, speed: 12, dur: 4, amount: 1, bounce: 6, knock: 0.5, v: { wind: 0, ride: 0 } },
    steps: [
      ['{+bounce} more ricochets', 'Spretter {+bounce} ganger til', { bounce: 4 }],
      ['One more top', 'Én snurrebass til', { amount: 1 }],
      ['Hits {wind:p} harder for every ricochet', 'Treffer {wind:p} hardere for hver gang den spretter', { v: { wind: 0.08 } }],
      ['{area%} larger, and shoves', '{area%} større, og dytter', { knock: 0.6, mul: { area: 1.4 } }],
      ['{+bounce} more ricochets, {speed%} faster', 'Spretter {+bounce} ganger til, {speed%} raskere', { bounce: 4, mul: { speed: 1.2 } }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.45 } }],
      ['One more top, wound up {cd%} faster', 'Én snurrebass til, trekkes opp {cd%} raskere', { amount: 1, mul: { cd: 0.8 } }],
    ],
    evo: { with: 'bellows', name: ['The Carousel', 'Karusellen'], desc: ['Great tops ride round and round you, in and out. They never fall over.', 'Store snurrebasser kjører rundt og rundt deg, ut og inn. De velter aldri.'], step: { amount: 1, v: { ride: 7.5 }, mul: { area: 1.35, dmg: 1.7 } } }, uses: ['might', 'haste', 'area', 'reach', 'lasting', 'amount', 'knock'] }),
  scissors: W('scissors', { rarity: 1, name: ['Scissors', 'Saksa'],
    desc: ['Flies out and comes back to you, cutting both ways. Mind where you stand when it returns.', 'Flyr ut og kommer tilbake til deg, og klipper begge veier. Tenk på hvor du står når den kommer hjem.'],
    base: { dmg: 16, cd: 1.8, area: 0.65, speed: 14, dur: 1.15, amount: 1, crit: 0.1, v: { home: 0, weak: 0 } },
    steps: [
      ['The blades are {area%} wider', 'Bladene er {area%} bredere', { mul: { area: 1.35 } }],
      ['One more pair', 'Én saks til', { amount: 1 }],
      ['Cuts {home:p} harder on the way home', 'Klipper {home:p} hardere på vei hjem', { v: { home: 0.5 } }],
      ['Flies {dur%} further', 'Flyr {dur%} lenger', { mul: { dur: 1.3 } }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.4 } }],
      ['One more pair', 'Én saks til', { amount: 1 }],
      ['Thrown {cd%} more often, {dmg%} more damage', 'Kastes {cd%} oftere, {dmg%} mer skade', { mul: { cd: 0.84, dmg: 1.15 } }],
    ],
    evo: { with: 'mirror', name: ['The Tailor', 'Skredderen'], desc: ['Below a third of their health, one snip and it is over. Fine specimens get a longer fitting.', 'Med under en tredel av helsa igjen holder det med ett klipp. Praktfulle eksemplarer får en lengre prøving.'], step: { v: { weak: 0.33 }, mul: { area: 1.4, dmg: 2 } } }, uses: ['might', 'haste', 'area', 'reach', 'amount', 'crit', 'lasting'] }),
  marbles: W('marbles', { rarity: 0, name: ['Marbles', 'Klinkekulene'],
    desc: ['Roll through everything and bounce off the edge of the picture.', 'Ruller gjennom alt og spretter på kanten av bildet.'],
    base: { dmg: 17, cd: 2.6, area: 0.5, speed: 11, dur: 5, amount: 1, knock: 0.6, v: { edge: 0, king: 0 } },
    steps: [
      ['One more marble', 'Én kule til', { amount: 1 }],
      ['{area%} larger', '{area%} større', { mul: { area: 1.3 } }],
      ['{edge:p} harder for every bounce off the edge', '{edge:p} hardere for hver gang de treffer kanten', { v: { edge: 0.3 } }],
      ['Roll {dur%} longer', 'Ruller {dur%} lenger', { mul: { dur: 1.3 } }],
      ['One more marble', 'Én kule til', { amount: 1 }],
      ['{dmg%} more damage', '{dmg%} mer skade', { mul: { dmg: 1.2 } }],
      ['Glass of the good sort: {dmg%} more damage, {speed%} faster', 'Glass av det gode slaget: {dmg%} mer skade, {speed%} raskere', { mul: { dmg: 1.4, speed: 1.25 } }],
    ],
    evo: { with: 'horseshoe', name: ["King's Marble", 'Kongekula'], desc: ['A marble the size of a house rolls along. It brings the glimmers home with it.', 'En kule på størrelse med et hus blir med. Den tar med seg glimtene hjem.'], step: { v: { king: 2 }, mul: { dmg: 1.9 } } }, uses: ['might', 'haste', 'area', 'reach', 'lasting', 'amount', 'knock'] }),
  planes: W('planes', { rarity: 1, name: ['Paper Planes', 'Papirflyene'],
    desc: ['Seek out one pest after another. They need no help from you.', 'Oppsøker ett skadedyr etter det andre. De trenger ingen hjelp av deg.'],
    base: { dmg: 15, cd: 1.7, area: 0.45, speed: 12, dur: 3.2, amount: 2, pierce: 2, crit: 0.05, v: { crane: 0 } },
    steps: [
      ['One more plane', 'Ett fly til', { amount: 1 }],
      ['Each visits {+pierce} more pests', 'Hvert av dem besøker {+pierce} skadedyr til', { pierce: 2 }],
      ['Folded {cd%} faster', 'Brettes {cd%} raskere', { mul: { cd: 0.78 } }],
      ['Sharper folds: {dmg%} more damage', 'Skarpere bretter: {dmg%} mer skade', { mul: { dmg: 1.7 } }],
      ['One more plane', 'Ett fly til', { amount: 1 }],
      ['Each visits {+pierce} more pests, {speed%} faster', 'Hvert besøker {+pierce} skadedyr til, {speed%} raskere', { pierce: 2, mul: { speed: 1.25 } }],
      ['{+amount} more planes', '{+amount} fly til', { amount: 2 }],
    ],
    evo: { with: 'primer', name: ['Thousand Cranes', 'Tusen traner'], desc: ['Every {crane}th glimmer you pick up becomes a crane as well. A thousand is a figure of speech.', 'Hvert {crane}. glimt du plukker opp, blir også til en trane. Tusen er en talemåte.'], step: { amount: 1, pierce: 2, v: { crane: 4 }, mul: { dmg: 1.75 } } }, uses: [...FLY, 'lasting'] }),
  cuckoo: W('cuckoo', { rarity: 2, weight: 0.8, name: ['Cuckoo Clock', 'Gjøkuret'],
    desc: ['Every so often it strikes, and everything in the picture feels it.', 'Med jevne mellomrom slår det, og alt i bildet kjenner det.'],
    base: { dmg: 8, cd: 7.5, amount: 1, v: { stun: 0, still: 0 } },
    steps: [
      ['{dmg%} louder', '{dmg%} høyere', { mul: { dmg: 1.3 } }],
      ['Strikes {cd%} more often', 'Slår {cd%} oftere', { mul: { cd: 0.88 } }],
      ['Strikes twice', 'Slår to ganger', { amount: 1 }],
      ['Every stroke staggers them for {stun} s', 'Hvert slag får dem til å vakle i {stun} s', { v: { stun: 0.5 } }],
      ['{dmg%} louder', '{dmg%} høyere', { mul: { dmg: 1.25 } }],
      ['Strikes {cd%} more often', 'Slår {cd%} oftere', { mul: { cd: 0.82 } }],
      ['One more stroke', 'Ett slag til', { amount: 1 }],
    ],
    evo: { with: 'clockwork', name: ['Midnight', 'Midnatt'], desc: ['Time stands still for the last stroke, which counts for three.', 'Tiden står stille for det siste slaget, som teller for tre.'], step: { amount: 1, v: { still: 2 }, mul: { dmg: 1.1 } } }, uses: ['might', 'haste', 'amount'] }),
  buttons: W('buttons', { rarity: 1, name: ['Buttons', 'Knappene'],
    desc: ['Throws your own coins, one in five for good. The richer you are, the harder they hit.', 'Kaster dine egne mynter, hver femte for godt. Jo rikere du er, jo hardere treffer de.'],
    base: { dmg: 10, cd: 0.72, area: 12, speed: 22, amount: 1, pierce: 1, crit: 0.08, v: { rich: 0.09, coin: 0, purse: 0, pig: 0 } },
    steps: [
      ['One more button in every throw', 'Én knapp til i hvert kast', { amount: 1 }],
      ['One in {coin} felled this way pays a coin back', 'Hvert {coin}. den feller, betaler en mynt tilbake', { v: { coin: 5 } }],
      ['Thrown {cd%} faster', 'Kastes {cd%} raskere', { mul: { cd: 0.78 } }],
      ['Pass through one more pest', 'Går gjennom ett skadedyr til', { pierce: 1 }],
      ['Every {purse}th throw is a whole purse that bursts', 'Hvert {purse}. kast er en hel pung som sprekker', { v: { purse: 6 } }],
      ['One more button', 'Én knapp til', { amount: 1 }],
      ['Being rich counts for half as much again', 'Rikdom teller halvannen gang så mye', { v: { rich: 0.045 } }],
    ],
    evo: { with: 'ledger', name: ['The Piggy Bank', 'Sparegrisen'], desc: ['Throws the whole pig. It breaks, and there are coins all over the place. For once they stay yours.', 'Kaster hele grisen. Den knuser, og det blir mynter overalt. For en gangs skyld får du beholde dem.'], step: { v: { pig: 2.6 }, mul: { dmg: 1.7 } } }, uses: [...FLY, 'greed'] }),
};
const cache = new Map<string, ArmNums>();
/** The plain numbers of a weapon at a level (1..8, or evolved), before anybody holds it. Cached: do not change what you get. */
export function armNums(id: WeaponId, level: number, evolved = false): ArmNums {
  const k = `${id}${level}${evolved ? 'e' : ''}`; let n = cache.get(k); if (n) return n; const d = WEAPONS[id], steps = d.steps.slice(0, Math.max(0, Math.min(7, level - 1)));
  n = work(d.base, evolved ? [...d.steps, d.evolved] : steps); cache.set(k, n); return n;
}
/** what the weapon becomes when it is offered at this level: the line for the card */
export const armLine = (id: WeaponId, level: number): L => level <= 1 ? WEAPONS[id].desc : WEAPONS[id].levels[Math.min(8, level) - 2];
export const evolutionOf = (p: PassiveId): WeaponId[] => (Object.keys(WEAPONS) as WeaponId[]).filter((w) => WEAPONS[w].evo.with === p);
