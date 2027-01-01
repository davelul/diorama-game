/** What one brings along: Wardens, towers, the hand of eight, the stars. Texts of docs/round4: world.md 5.5 and 5.8, growth.md 6.6, 8.5 and 9, towers.md 1.10, 2.7, 3.3 and 5, heroes.md 1.3. */
import type { L } from '@/core/i18n';
const l = (en: string, no: string): L => ({ en, no });

export const words = {
  hero: {
    secs: l('{n} s', '{n} s'), title: l('The Wardens', 'Vokterne'), choose: l('Take {name}', 'Velg {name}'), have: l('You have {n}', 'Du har {n}'), colour: l('Your colour', 'Fargen din'),
    unlock: l('Joins at {n} stars', 'Blir med ved {n} stjerner'), unlockFly: l('Fell 100 flying monsters. {n} to go.', 'Fell 100 flygende monstre. {n} igjen.'), unlockDust: l('{n} stardust in the Armoury', '{n} stjernestøv i Våpenkammeret'),
    unlockUnhurt: l('20 stars, and one island won on Proper without a scratch on the Hearth.', '20 stjerner, og én øy vunnet på Ordentlig uten en ripe i Stjerneilden.'), unlockScratch: l('One island won on Proper without a scratch on the Hearth.', 'Én øy vunnet på Ordentlig uten en ripe i Stjerneilden.'),
    ofN: l('{n} of {m}', '{n} av {m}'), toArmoury: l('To the Armoury', 'Til Våpenkammeret'),
    borrow: l('Borrow for one run', 'Lån for én runde'), borrowSub: l('Just this once, to see how it feels.', 'Bare denne ene gangen, for å kjenne etter.'),
    power: l('Power', 'Kraft'), reach: l('Reach', 'Rekkevidde'), crowd: l('Crowds', 'Flokker'), control: l('Control', 'Kontroll'), support: l('Support', 'Støtte'),
    arms: { bow: l('Bow', 'Bue'), blade: l('Sword', 'Sverd'), quill: l('Magic', 'Magi') }, weapon: l('Weapon', 'Våpen'),
    tabs: { a: l('Abilities', 'Evner'), t: l('Talents', 'Talenter'), o: l('Outfits', 'Drakter') }, great: l('The great one', 'Den store'), charge: l('{n} s of fighting', '{n} s i kamp'),
    mastery: l('Mastery {n}', 'Mestring {n}'), toNext: l('{n} to level {m}', '{n} til nivå {m}'), top: l('Level 20. {title}.', 'Nivå 20. {title}.'), talent: l('Choose a talent', 'Velg et talent'), change: l('Change', 'Bytt'), waiting: l('A talent is waiting', 'Et talent venter'),
    atLevel: l('Level {n}', 'Nivå {n}'), night: l('Night Horde: {n}', 'Nattehorden: {n}'), day: l('As always', 'Som alltid'), wearing: l('Wearing it', 'Har den på'),
    gifts: { frame: l('A frame in {name}\'s colour', 'Ramme i fargen til {name}'), outfit: l('A new outfit', 'Ny drakt'), hello: l('A new greeting', 'En ny hilsen'), trail: l('A trail when you dash', 'Et spor når du bykser'), dust: l('15 stardust', '15 stjernestøv'), talent: l('A talent', 'Et talent'), title: l('A talent, a title and gold thread', 'Et talent, en tittel og gulltråd') },
    colours: [l('Sealing wax', 'Lakkrød'), l('Peacock', 'Påfuglblå'), l('Ochre', 'Oker'), l('Violet', 'Fiolett')],
    /** heroes.md 5: two outfits each, at level 6 and 14 */ outfits: {
      linnea: [l('Autumn', 'Høst'), l('Northern Night', 'Nordlysnatt')], saga: [l('Ember Steel', 'Glostål'), l('Sea Glass', 'Sjøglass')], rune: [l('Fair Copy', 'Renskrift'), l('Red Ink', 'Rødt blekk')], tinn: [l('Parade White', 'Paradehvit'), l('Storm Watch', 'Stormvakt')], flint: [l('Blue Flame', 'Blå flamme'), l('Charcoal', 'Trekull')],
      naal: [l('Morning', 'Morgen'), l('Moon Thread', 'Månetråd')], tora: [l('Copper', 'Kobber'), l('Squall Line', 'Uværsfront')], embla: [l('Moss Dragon', 'Mosedrage'), l('Night Dragon', 'Nattdrage')], ylva: [l('Brown Bear', 'Brunbjørn'), l('Midnight Sun', 'Midnattssol')], ravn: [l('Dove', 'Due'), l('Magpie', 'Skjære')],
    },
  },
  bench: {
    title: l('The Constellations', 'Stjernebildene'), tidied: l('The sky has been redrawn. Your stars are yours to place again.', 'Himmelen er tegnet på nytt. Stjernene er dine, og du kan plassere dem igjen.'),
  },
  sky: {
    sub: l('Stars you have won, put where you want them. Move them whenever you like.', 'Stjerner du har vunnet, satt der du vil ha dem. Flytt dem når du vil.'),
    each: l('For your Warden', 'For vokteren din'), team: l('For the whole team', 'For hele laget'), needs: l('Light {name} first', 'Tenn {name} først'), or: l('or', 'eller'), short: l('{n} more stars', '{n} stjerner til'), shortOne: l('One more star', 'Én stjerne til'),
    account: l('{n} of them on account', '{n} av dem på forskudd'), full: l('Every star is in its place.', 'Hver stjerne er på plass.'), place: l('{n} of {m} stars to place', '{n} av {m} stjerner å plassere'),
    light: l('Light it', 'Tenn den'), putOut: l('Put it out', 'Slukk den'), lit: l('It shines', 'Den lyser'), more: l('This puts out {n} more.', 'Dette slukker {n} til.'), swap: l('{name} goes out instead. Its stars come back.', '{name} slukner i stedet. Stjernene kommer tilbake.'), either: l('This one, or {name}', 'Denne, eller {name}'),
    suggest: l('Suggest', 'Foreslå'), reset: l('Put all out', 'Slukk alle'), sure: l('All of them? Your stars come back.', 'Alle sammen? Stjernene kommer tilbake.'), ends: l('The far end: one of two', 'Ytterst: én av to'), cost: l('{n} stars', '{n} stjerner'), costOne: l('One star', 'Én stjerne'),
    prev: l('The one before', 'Forrige'), next: l('The next one', 'Neste'), back: l('{n} back', '{n} tilbake'),
    pole: l('The Hearth itself. Everything begins here.', 'Selve Stjerneilden. Alt begynner her.'),
  },
  hand: {
    title: l('Your hand', 'Hånda di'), sub: l('Eight towers go with you. The rest stay at home.', 'Åtte tårn blir med. Resten blir hjemme.'), take: l('Take these eight', 'Ta med disse åtte'), takeN: l('Take these {n}', 'Ta med disse {n}'),
    suggest: l('Suggest a hand', 'Foreslå en hånd'), swap: l('Swap it for which?', 'Hvilket vil du bytte ut?'), daily: l("Today's hand is already dealt.", 'Dagens hånd er delt ut.'), unknown: l('Not learned yet. {n} stardust in the Armoury.', 'Ikke lært ennå. {n} stjernestøv i Våpenkammeret.'),
    advice: {
      air: l('Nothing here reaches the air. On {name}, something will be up there.', 'Ingenting her når opp i lufta. På {name} kommer det noe der oppe.'), noroad: l('Nothing in this hand stands on the road.', 'Ingenting i denne hånda kan stå på veien.'), up: l('This hand looks mostly upward. The road goes past below.', 'Denne hånda ser mest oppover. Veien går nedenfor.'),
      much: l('A lot of {element}. Some of them like {element}.', 'Mye {element}. Noen av dem liker {element}.'), good: l('This will do nicely.', 'Dette blir bra.'),
    },
    comes: l('Comes here: {kinds}', 'Hit kommer: {kinds}'), count: l('{n} of {max}', '{n} av {max}'), fresh: l('Not tried yet', 'Ikke prøvd ennå'), empty: l('An empty place', 'En ledig plass'), ninth: l('A ninth place waits in the Constellations.', 'En niende plass venter i Stjernebildene.'),
    five: { air: l('Air', 'Luft'), crowd: l('Crowds', 'Flokker'), shell: l('Armour', 'Panser'), hold: l('Holds them', 'Holder igjen'), react: l('Reactions', 'Reaksjoner') },
    mate: l('{name} has this one', '{name} har dette'), team: l('Together you cover {n} of 5.', 'Sammen dekker dere {n} av 5.'), teamAll: l('Together you cover everything.', 'Sammen dekker dere alt.'),
    put: l('Put it in the hand', 'Ta det med'), out: l('Leave it at home', 'La det bli hjemme'), move: l('Hold, then left or right, to move it', 'Hold inne, så venstre eller høyre, for å flytte'),
    stone: l('Stone and light', 'Stein og lys'), price: l('From {n} coins', 'Fra {n} mynter'), best: l('Best when', 'Best når'), reachL: l('Reaches', 'Når'), standsL: l('Stands', 'Står'),
    reach: { air: l('Air', 'Luft'), ground: l('Ground', 'Bakke'), both: l('Air and ground', 'Luft og bakke'), none: l('Helps the others', 'Hjelper de andre') }, plot: { std: l('Beside the road', 'Ved veien'), path: l('On the road', 'På veien'), both: l('Either', 'Begge deler') },
    element: { fire: l('Fire', 'Ild'), frost: l('Frost', 'Frost'), storm: l('Storm', 'Torden'), wild: l('Wild', 'Villskap') },
    /** what comes to an island, by kind (content/hand.ts) */ kinds: { air: l('wings', 'vinger'), shell: l('armour', 'panser'), crowd: l('crowds', 'flokker'), under: l('diggers', 'gravere'), jam: l('meddlers', 'klåfingrer'), big: l('big ones', 'store'), front: l('shields', 'skjold'), hidden: l('shadows', 'skygger') },
    /** towers.md 1.10 */ reacts: {
      steam: l('One hard burst on the one that was hit. Straight through armour.', 'Ett hardt smell på den som ble truffet. Tvers gjennom panser.'), blast: l('Blows up, and takes the neighbours along.', 'Går i lufta og tar med seg naboene.'), wildfire: l('The fire jumps to three more.', 'Ilden hopper over på tre til.'),
      shatter: l('Stops for a moment. The armour is broken for five seconds.', 'Stopper et øyeblikk. Panseret er knust i fem sekunder.'), iceroots: l('Held fast by ice from below. Large bosses only get slow feet.', 'Holdes fast av is nedenfra. Store sjefer blir bare trege til beins.'), seeds: l('Three seeds fly to the next ones and strike.', 'Tre frø flyr videre til de neste og slår ned.'),
    },
    /** towers.md 5, the column "best when" */ when: {
      watch: l('there is always something to do', 'det alltid er noe å gjøre'), thimble: l('a crowd comes round a bend', 'en flokk kommer rundt en sving'), pins: l('it stands in front of other towers', 'den står foran andre tårn'), globe: l('it is close to two or three others', 'det står nær to eller tre andre'), lens: l('something large comes by day', 'noe stort kommer om dagen'), leyden: l('slimes come, or anything in a row', 'det kommer slimklumper, eller noe på rekke'),
      lavender: l('they wear armour, or come slowly and close', 'de har panser, eller kommer sakte og tett'), toybox: l('it stands before others that need time', 'den står foran andre som trenger tid'), musicbox: l('it stands in the middle of five', 'det står midt mellom fem'), moneybox: l('it is built early', 'den bygges tidlig'), falcon: l('the wave has wings', 'bølgen har vinger'), roost: l('the road is long and straight', 'veien er lang og rett'),
      brazier: l('it stands right by the road, and goblins come', 'den står tett på veien, og det kommer gobliner'), wind: l('ground towers stand beside it, and wings come', 'det står bakketårn ved siden av, og det kommer vinger'), titan: l('it stands inside a bend, against armour', 'den står inne i en sving, mot panser'), runes: l('there is time between the groups', 'det er tid mellom gruppene'), orrery: l('two roads, or a bend, lie within 6 steps', 'to veier, eller en sving, ligger innen 6 skritt'),
      moonwell: l('a Warden or a wall stands near it', 'en vokter eller en vegg står i nærheten'), souls: l('it stands late on the road, where many small ones fall', 'den står sent på veien, der mange små faller'), portal: l('it stands late on the road, behind much fire', 'den står sent på veien, bak mye skyts'), pixie: l('they come scattered: slimes, and wings', 'de kommer spredt: slimklumper og vinger'), pylon: l('it stands between three without an element', 'den står mellom tre uten element'),
      hex: l('one large one walks under many towers', 'én stor går under mange tårn'), mortar: l('they come in flocks', 'de kommer i flokk'),
    },
  },
  armoury: {
    title: l('The Armoury', 'Våpenkammeret'), sub: l('You take the knowledge with you. The stones are on every island.', 'Kunnskapen tar du med deg. Stein er det nok av på hver øy.'), have: l('{n} stardust', '{n} stjernestøv'), learn: l('Learn for {n}', 'Lær for {n}'), learned: l('Learned', 'Lært'), short: l('{n} more to go', '{n} igjen'),
    start: l('From the start', 'Fra start'), after: l('After {n} islands', 'Etter {n} øyer'), afterOne: l('After the first island', 'Etter den første øya'), steps: l('Mastery', 'Mestring'), step: l('Step {n} of 5', 'Trinn {n} av 5'), way: l('Your choice: {name}', 'Ditt valg: {name}'), goal: l('Save for this', 'Spar til dette'), goalOn: l('You are saving for this', 'Du sparer til dette'),
    done: l('Mastered. There is no more to learn about this one.', 'Mestret. Det er ikke mer å lære om dette.'), first: l('Your first stardust. Choose a tower to learn.', 'Ditt første stjernestøv. Velg et tårn du vil lære deg.'), felled: l('Felled by yours: {n}', 'Felt av dine: {n}'), taste: l('You may awaken it once without this.', 'Du kan vekke det én gang uten dette.'), all: l('You know them all. They know you too.', 'Du kan alle. De kjenner deg også.'),
    hold: l('Hold it down', 'Hold inne'), buyStep: l('{n}', '{n}'), had: l('From the start', 'Fra start'), locked: l('Learn the tower first', 'Lær tårnet først'), toHand: l('It went straight into your hand.', 'Det gikk rett i hånda di.'), now: l('This is how it is now', 'Slik er det nå'),
    embla: l('Embla, and something that bites', 'Embla, og noe som biter'), emblaFor: l('{n} stardust', '{n} stjernestøv'), egg: l('The egg moved.', 'Egget rørte på seg.'),
    names: [l('Awakening', 'Oppvåkning'), l('Two Ways', 'To veier'), l('Regalia', 'Pynt'), l('Signature', 'Signatur'), l('Masterwork', 'Mesterverk')],
    texts: [
      l('You can awaken it when it is fully grown. You also build it {cost%} cheaper.', 'Du kan vekke det når det er fullt utbygd. Du bygger det også {cost%} billigere.'), l('Choose one of two. You can change your mind here.', 'Velg én av to. Du kan ombestemme deg her.'),
      l('Gold edges, a banner in your colour, and a count of everything it has felled. It does nothing for you but look good.', 'Gullkanter, et banner i din farge og en teller for alt det har felt. Det gjør ingen nytte, men det er pent.'),
      l('When it is awake, its great moment does one thing more:', 'Når det er våkent, gjør det store øyeblikket én ting til:'), l('Both ways at once, and neither of them costs you anything.', 'Begge veiene på én gang, og ingen av dem koster deg noe.'),
    ],
  },
} as const;
