# Upgrades, one by one

What every upgrade does, what it is worth, and why it stayed, changed, or went. Numbers live in `src/content/*`; this page explains them. Nothing here touches the hero's health: heroes have none.

## How it is measured
- **Strength (charms, perks)**: `node tools/balance.mjs --pick charms`. The board of a sixth wave, a hero who walks, stands, rolls and casts, five kinds of traffic, day and night. *Strength* = how much tougher all pests may become before as many get through as without it, in percent. The error is about ±0.7 for ordinary cards (four figures, 40 pairs of games, each at seven pest healths) and ±1.5 for new forms of abilities (one figure). Win rates would need thousands of runs to tell 3 % from 5 %. A bow does about half of the work in a run, so +16 % bow damage is about +4 % strength.
- **Points (towers, Lamp)**: `node tools/balance.mjs --value one,lamp`. The same whole runs with and without it on five real dioramas, at a pest health where a competent bot wins two of three. 0–125 points per run (waves cleared, then what is left of the Lamp). Thirty runs each, so ±6 points: enough to find a mistake or a must, not to rank ten good towers.
- **Coins**: money cards are counted in extra coins earned over a whole run (about 2300), thirty runs with against the same thirty without. What a card *saves* does not show there and is worked out from what a run spends.
- A value that begins with ≈ is worked out, not measured: the firing range cannot see walking, saving, or a whole Lamp.
- All of this was played by bots. They know the rules and never tire, but they have no taste. A person should have the last word.

## The rule for the layers
| Layer | Paid with | Its job | When |
|---|---|---|---|
| Towers | coins | hold the road | all the time |
| The Lamp, three steps | coins | the second chance; its light starts to help | when the towers can spare it |
| Charms, one of three | a cleared wave | give this evening a shape | after wave 1, then every third, plus one per mini-boss |
| Workbench | stars | slow growth, and two real choices | between evenings |

No card is dealt that does nothing for this figure, with these towers, now (`charmFits`). Nothing is offered that everybody must take. Saga is not offered what belongs to shots (standing still, bouncing, bursting), Rune not what belongs to armour, which his ink ignores anyway.

## Charms

*Strength* as explained above, ±1 %. A common card should be worth 3–5 %, an uncommon one 4.5–7.5 %, a rare one 6–11 %. Money and Lamp cards are given in what they pay. "Max" is how many one figure can hold. Eight to nine cards fall to each player in an evening.

### Common

| Charm | Kind | Max | What it does | Strength | Verdict | Why |
|---|---|---|---|---|---|---|
| **Waxed String** · Vokset streng | plain | 4 | Attack 34 % faster. | +4 % | change | On paper as good as Brass Tips, measured at a third of it: steady aim already adds to the same sum, and abilities do not care. From 13 to 34 %. |
| **Brass Tips** · Messingspisser | plain | 4 | Your weapon does 16 % more damage. | +4 % | keep | The yardstick for common cards. Better against armour, worse when it wastes itself on silverfish. |
| **Long Grain** · Lange årer | plain | 2 | 15 % longer reach, and 10 % more damage with your weapon. | +4 % | change | Reach alone was worth next to nothing once fights moved to the middle of the map. It now carries some damage too. |
| **Sharp Eye** · Skarpt øye | plain | 3 | 24 % better odds of a telling hit, which counts double. | +3 % | change | 10 % better odds hardly showed; now 24 %. Best for Linnea and Nål, and the way into Snow Bead for everybody. |
| **Felt Soles** · Filtsåler | plain | 2 | Walk 12 % faster and dash again 20 % sooner. Quietly. | being there | change | Swallowed Springheel: walking and dashing are one wish. Now that nobody is hurt, its worth is being where it matters: coins, jammed towers, thieves. |
| **Deep Pockets** · Dype lommer | money | 2 | Coins come from 45 % further away, and those you pick up are worth 10 % more. | 190 coins | change | Reach for coins alone was a dead pick for anyone who walks. The coins are worth more as well now. |
| **Whetstone** · Bryne | plain | 2 | Your weapon ignores 5 points of armour and does 8 % more damage. | +4 % | change | Did nothing against half the pests. Some damage was added, the armour part went from 4 to 5. |
| **Quick Fingers** · Kvikke fingre | plain | 2 | The first ability is ready 22 % sooner. | +4 % | change | 15 % became 22 %, and it stops at two. |
| **Cold Thread** · Kald tråd | style | 2 | Your hits slow pests by 24 % for 1.6 seconds. | +4 % | change | Slower and longer, so that it is felt. Two at most. |
| **Sulphur Tips** · Svovelspisser | style | 2 | Your hits leave a burn of 1.8 damage per second. It stacks three times. | +4 % | change | Fire for figures who have none, and the key to Short Fuse. A little weaker, because Nål's needle spreads it so well. |
| **Pocket Watch** · Lommeur | plain | 2 | The great ability charges 45 % faster. | ≈ 3 more greats an evening | change | Replaces Encore as well: the great ability more often is one card, not two. |
| **Nightcap** · Nattlue | plain | 2 | 26 % more damage with your weapon from dusk until dawn. | +4 % | change | Useless before noon; 20 % became 26 %, because dusk comes in wave 7. |
| **Thrift** · Nøysomhet | money | 2 | Towers and the Lamp cost the whole team 6 % less. | ≈ 140 coins saved | change | Covers the Lamp too. Better the earlier it comes. |
| **Sewing Kit** · Syskrin | towers | 2 | Barricades and soldiers have 35 % more health. Barricades mend by 2 % a second. | +5 % | new | Replaces Hardwood. Only offered when there is something that stands guard. |
| **Oil Can** · Oljekanne | Lamp | 1 | Lamp oil turns up twice as often, also when nothing needs mending. Each drop charges the great ability by 6 %. | ≈ 15 Lamp health, one more great | new | Oil for the Lamp, and for the great ability. Useful with a whole Lamp as well. |

### Uncommon

| Charm | Kind | Max | What it does | Strength | Verdict | Why |
|---|---|---|---|---|---|---|
| **Split Quill** · Delt fjær | style | 2 | Every attack sends one more shot at another pest, for 42 % damage. | +7 % | change | 45 % became 42 %: it was the card everybody took. |
| **Waltz Time** · Valsetakt | style | 2 | Every third stroke hits 45 % harder and stuns 45 % longer. One, two, three. | +4 % | new | Saga's own: the third stroke is what she is remembered for. |
| **Full Turn** · Hel omdreining | style | 1 | Every third stroke goes all the way round, and hits 25 % harder. | +6 % | new | Saga's own: for those who jump into the middle of it. |
| **Indelible** · Vannfast | style | 2 | When an inked pest falls, the ink splashes 100 % harder and 35 % further. | +4 % | new | Rune's own: one death leads to the next, in ink. |
| **Ricochet Button** · Sprettknapp | style | 2 | Shots bounce on to one more pest for 75 % damage. | +4 % | change | From 50 to 75 %. Weak against a lone boss, strong in a queue: that is what a style should be. No longer offered to Tinn, whose bolts go through anyway. |
| **Lavender Sachet** · Lavendelpose | style | 1 | Dashing leaves lavender smoke behind for 4 seconds. It goes through armour. | +7 % | change | The dash is no longer an escape, so it became a weapon: a bigger, longer cloud across the road. |
| **Steady Hand** · Stø hånd | style | 2 | While you stand still, shots pass through one more pest and hit 28 % harder. | +5 % | change | The standing style, from 20 to 28 %. Rules out Restless. |
| **Restless** · Rastløs | style | 1 | Attack 70 % faster while walking. Standing still no longer helps. | +6 % | change | 45 % became 70 %: it has to beat the 35 % everyone gets for standing still, and it rules out the standing cards instead of quietly fighting them. |
| **First Impression** · Førsteinntrykk | style | 2 | Your first hit on each pest does three times the damage. | +4 % | change | Used to ask for an unhurt pest, and the towers nearly always got there first: worth nothing. Now it is your own first hit, three times as hard. Made for Tinn; good for anyone who keeps changing targets. |
| **Second Wind** · Ny giv | style | 1 | After a dash, attack 90 % faster for 3 seconds. Every pest you fell meanwhile starts them over. | +7 % | change | Now that a dash is no escape, it should be a decision: 90 % for three seconds, and every pest felled in time starts them over. Dash in where something is about to fall. |
| **Woollen Socks** · Ullsokker | style | 2 | Walking charges you up. Every 9 steps, your next hit throws lightning at 4 pests. | +5 % | keep | The walking style. Its sparks count as lightning for Volatile Perfume. |
| **Pinning Needle** · Preparernål | style | 1 | Your hits pin pests below a third of their health at once, and each one pinned pays a coin more. Those within 2.5 steps stop to look for 0.9 seconds. Fine specimens below a sixth, bosses never. | +5 % | change | 16 % was worth 1 %. A third, a coin for every one, and those beside it stop to look: a finisher that also buys time. |
| **Collector** · Samler | money | 2 | 1 % more damage with your weapon for every 8 coins the team has not spent, up to 30 %. | +4 % | change | A reason to have money. The cap went down from 40 to 30 % so that hoarding is not the best plan. |
| **Hot Pennies** · Glohete skillinger | money | 2 | Every coin you pick up flings sparks at the 3 nearest pests. The better your weapon, the hotter the sparks. | +4 % | change | One small spark became three real ones. Fetching coins under fire pays twice. |
| **An Advance** · Forskudd | money | 1 | 160 coins now. Every pest pays 12 % less for the rest of the evening. | 160 now, 140 less later | new | Money now for less money later. Only offered in the first part of a run, where it is a real question. |
| **Open Purse** · Åpen pung | money | 1 | Pests pay 25 % more, but nothing goes straight into the purse: all of it falls to the ground. | 300 coins for a bot that fetches them all | new | More coins for those who fetch them. Thieves like it too. |
| **High Stakes** · Høy innsats | money | 1 | A wave without a scratch on the Lamp pays 30 more coins. Any other wave pays no bonus at all. | 280 coins for a good player, a loss for a poor one | new | All or nothing, wave by wave. For those who are sure of their road. |
| **Volatile Perfume** · Flyktig parfyme | partnership | 1 | Lightning sets lavender smoke off: a pest struck while poisoned takes 25 % more, and everything within 2.4 steps gets an eighth of it. At most every 5 seconds each. | +8 % | new | Leyden Jar + Lavender Censer. A reason to put two towers side by side that had nothing to say to each other. The first version was worth 37 %; it goes off at most every five seconds per pest now. |
| **Sudden Thaw** · Brått mildvær | partnership | 1 | Burning Glasses do 60 % more to pests a Snow Globe has chilled, and their armour no longer helps. | +7 % | new | Snow Globe + Burning Glass. Solves the glass's trouble with armour. |
| **Short Fuse** · Kort lunte | partnership | 1 | Thimble Mortars do 80 % more to pests that are on fire. | +5 % | new | Thimble Mortar + anything that burns. Flint's card, or Sulphur Tips'. |
| **Parade Step** · Paradeskritt | partnership | 1 | Soldiers whose Toy Box can hear a Music Box hit 30 % harder and take 25 % less damage. | +6 % | new | Toy Box + Music Box. The music finally matters to somebody who does not shoot. Toned down after measuring. |
| **Toll Bar** · Bomstasjon | partnership | 1 | Pests felled within 6 steps of a barricade pay 50 % more. | 180 coins, by where the barricade stands | new | Pin Barricade + coins: a reason to build the fight around the barricade. |
| **Pointer** · Pekestokk | partnership | 1 | Watchtowers aim at whatever you aim at, if they can reach it, and hit it 50 % harder. | +5 % | new | Watchtower + you. You choose the target, they agree. |
| **Conductor's Baton** · Taktstokk | towers | 2 | Towers within 8 steps of you work 36 % faster. | +4 % | change | From 20 to 36 %. For those who stand among their towers. Two players with it add up. |
| **Master Key** · Hovednøkkel | towers | 1 | Your first ability frees towers within 9 steps and makes them work 60 % faster for 6 seconds. | +6 % | change | Also frees jammed towers, now that jams are what heroes deal with. |
| **Lampkeeper** · Lampepasser | Lamp | 1 | Within 11 steps of the Lamp you attack 55 % faster and reach 30 % further. It mends by 3 after every wave. | +5 % | change | Was a consolation. Now a post of one's own: by the Lamp you shoot faster and see further, so that standing there covers the last bends of the road. |
| **Reading Light** · Leselys | Lamp | 1 | Pests in the Lamp's light take 10 % more damage from everything, and it reaches 10 % further. | +6 % | new | Turns the Lamp's light into a killing ground. Needs a Lamp step first. At 25 % it was worth 16 %, so 10 it is. |

### Rare

| Charm | Kind | Max | What it does | Strength | Verdict | Why |
|---|---|---|---|---|---|---|
| **Spare Pair of Hands** · Et ekstra par hender | style | 2 | Every 3rd attack is a volley of 4. A second pair makes it one sooner. | +6 % | change | Every third shot instead of every fourth: an event you can hear. |
| **Snow Bead** · Snøperle | style | 1 | Telling hits freeze a pest for 1.5 s, at most every 4 s each. 24 % better odds of one. | +8 % | change | Freezes for longer, but at most once every four seconds per pest: it could hold a stag for ever. |
| **Full Draw** · Fullt drag | style | 1 | Stand still for 1.8 seconds and the next shot does 3 times the damage, through everything. | +9 % | keep | The patient style. Excludes Restless. |
| **Paper Crane** · Papirtrane | style | 2 | A folded crane fights along with you, as hard as you do, at pests you are not looking at. | +6 % | change | At 45 % nobody missed it. Now it shoots as hard as you do, on the side you are not looking at. |
| **Big Buttons** · Store knapper | style | 2 | Shots burst on impact, for 45 % damage to everything within 1.9 steps. | +8 % | change | From 30 to 45 %. Every arrow a small mortar. |
| **Echo** · Ekko | plain | 1 | Your first ability happens again a moment later, 70 % as strong. | +8 % | change | From 60 to 70 %. |
| **Gilder** · Forgyller | money | 1 | One pest in 12 drops a large coin worth 10, whoever fells it. | 320 coins | change | Works for the whole team, whoever fells the pest. One in twelve. |
| **Grandfather Clock** · Bestefarsklokke | towers | 1 | Every tower works 24 % faster, always. One of these per household. | +9 % | change | 12 % became 24 %. The rare card for people with many towers. |

### New forms of the abilities

One of two for Q (from the second draft), one of two for R (from the fourth). When the round comes and you have none yet, one of the cards on the table is always such a card.

| Hero | For | Charm | What it does | Strength | Why it is there |
|---|---|---|---|---|---|
| Linnea | Q | **Cloudburst** · Skybrudd | Arrow Rain: lasts 40 % longer and covers a wider spot. | +6 % | More of the same, for blocked roads. |
| Linnea | Q | **Following Rain** · Regn på hælene | Arrow Rain: moves along with the pests under it, and does 45 % more damage. | +5 % | For open roads, where the rain used to be left behind. |
| Linnea | R | **The Whole Herd** · Hele flokken | The Wild Hunt: three stags, spread over the roads, each 50 % as strong. | +10 % | For dioramas with two or three roads. |
| Linnea | R | **Rime Riders** · Rimryttere | The Wild Hunt: whatever survives is frozen for 3 seconds and takes 60 % more damage for 8 seconds. | +6 % | For bosses and tough waves: the towers get eight seconds of brittle pests. |
| Saga | Q | **Gold Wire** · Gulltråd | Gold Seam: hangs in the air for 5 seconds before it bursts, and cuts whoever crosses it. | +4 % | A trap across the road instead of a blow. |
| Saga | Q | **Good as New** · God som ny | Gold Seam: every pest she darts through makes it ready 0.9 seconds sooner, 5 pests at most. | +4 % | For crowds: the longer the queue she goes through, the sooner she goes again. |
| Saga | R | **The Whole Service** · Hele serviset | Shards: reach 35 % further, whirl 60 % longer and cut 140 % deeper. There were more plates. | +2 % | Wider and longer: a road closed for a while. Measures low for its rarity: the board of the measurement has no gate to close, and it wants another look. |
| Saga | R | **Stronger at the Joins** · Sterkest i skjøtene | Shards: once she is whole again, Saga strikes 80 % faster for 14 seconds. | +5 % | The great ability as a beginning, not an end. |
| Rune | Q | **Ellipsis** · Tre prikker | Full Stop: 3 smaller ones along the road, half a second apart. | +4 % | Along the road, where a queue is longer than one blot. |
| Rune | Q | **Exclamation Mark** · Utropstegn | Full Stop: closes with 40 % more damage, and stuns for 0.9 seconds. | +7 % | One spot, and no doubt about it. |
| Rune | R | **Epilogue** · Etterord | The Last Chapter: every sign leaves a pool of ink on the road for 6 seconds. Pests in it are 35 % slower. | +9 % | Time for the towers. |
| Rune | R | **Errata** · Trykkfeil | The Last Chapter: signs hit 35 % harder, and one that fells something is written once more, up to 8 times. | +7 % | For swarms: signs that hit are written again. |
| Tinn | Q | **Double Load** · Dobbel ladning | Punch Bolt: a second bolt follows the first, 75 % as strong. | +6 % | Damage. |
| Tinn | Q | **Nailed Down** · Naglet fast | Punch Bolt: stuns for 1.6 seconds instead of pushing, and leaves shells cracked: 40 % more damage for 6 seconds. | +6 % | Control: they stay where the towers are. |
| Tinn | R | **The Reserves** · Reservene | Hold the Line: 6 guards instead of four, and they stay 25 % longer. | +9 % | A wall that stands for longer. |
| Tinn | R | **Powder Kegs** · Kruttønner | Hold the Line: every guard that falls or goes off duty does so with a bang, 3.2 steps wide. | +8 % | A wall that is a trap. |
| Flint | Q | **Two Strokes** · To drag | Strike: may be done twice before it has to rest. | +6 % | Twice the trail when it matters, then a longer rest. |
| Flint | Q | **Slow Burn** · Ulmebrann | Strike: the trail burns 60 % longer, and pests in it are 30 % slower. | +5 % | One trail that holds them as well. |
| Flint | R | **Midsummer Night** · Sankthans | Bonfire: pests that caught fire burst when they fall within 20 seconds, for damage 3.4 steps around. | +8 % | For crowds: one death leads to the next. |
| Flint | R | **Beacon** · Vardebål | Bonfire: is lit where you aim and stands for 10 seconds. Towers within 9 steps work 40 % faster meanwhile. | +6 % | For tower builders: a fire where you want it, and everyone nearby works faster. |
| Nål | Q | **Overlock** · Overlock | Stitch: up to 8 pests, and 48 % of what hurts one hurts them all. | +6 % | More pests, more shared pain. |
| Nål | Q | **Drawstring** · Snøring | Stitch: up to 8 pests. Pulls the first ones back to the middle of the flock and holds them all there for 1.4 seconds. | +8 % | Time instead of damage: the front of a queue ends up in its middle, and all of it stands still. |
| Nål | R | **Double Lining** · Dobbelt fôr | Patchwork: mends the Lamp by 11 instead of 5 and shields it from 45 damage. | ≈ 6 Lamp health each time, thicker shield | The Lamp first. |
| Nål | R | **Tailor's Rush** · Skreddersøm | Patchwork: figures and towers work 90 % faster, for 12 seconds. | +9 % | Everything else first. |

### Gone

| Charm | Did | Verdict | Why |
|---|---|---|---|
| Hardwood | health of the hero and of barricades | remove | Half of it meant nothing any more; the rest became Sewing Kit. |
| Thimble Helm | shield for the hero | remove | Nobody hits heroes. |
| Thorn Coat | hurts whoever bites the hero | remove | Nobody bites heroes. |
| Last Match | explosion when the hero falls | remove | Nobody falls. The Lamp's own flare took its place. |
| Springheel | faster dash | merge | Into Felt Soles. |
| Encore | keeps some of the great charge | merge | Into Pocket Watch. |

## Towers

*Per 100 coins*: strength added by one more tower at that level on a board that has three (about 600 coins), five kinds of traffic, divided by everything it cost to get there. A level is worth its price when the number does not drop much from one row to the next: a tower's own plot is worth something too, so improving may cost a little more than building anew. Things that hold a crowd (barricade, soldiers, globe) look enormous here, because the range lasts one wave and nothing has to be rebuilt. Level 2 was not measured by itself (–), nor were the Money Box's branches, which depend on the evening.

The column was measured again in the third round (two figures, one seed: ± 2 for what shoots, ± 4 for what holds a crowd). A second tower of the same kind costs 30 % more than the first, the next 60 %, which these numbers leave out.

*Points* (second round, before pests grew tougher; read them as an order, not as sizes): whole runs on five real dioramas at a health where two of three are won, with exactly one of this tower built early, against the same runs without that order. ±6. The aim is that no tower is a mistake and none is a must.

### Watchtower · Utkikkstårn

**Job:** one pest at a time, air included. The sensible first purchase. Whole runs with exactly one, early: +10 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 50 | 50 | reach 10, damage 10, every (s) 0.8 | 10 % | Keep. |
| 2 | 45 | 95 | reach 10.5, damage 16, every (s) 0.72 | – | Keep. |
| 3 | 80 | 175 | reach 11, damage 25, every (s) 0.63 | 6 % | Change: was the worst buy in the box; more damage. |
| 4 Marksman's Nest · Skarpskytterrede | 175 | 350 | reach 13.5, damage 112, every (s) 1.9, ignores armour 14 | 8 % | Change. Reach 17 → 13.5: it covered the whole diorama from one plot. Hits just as hard. |
| 4 Pincushion · Nålepute | 165 | 340 | reach 9, damage 15, every (s) 0.75, count 7, ignores armour 2 | 8 % | Keep. For the bend where everything passes. |

### Thimble Mortar · Fingerbølmorter

**Job:** crowds on the ground. Whole runs with exactly one, early: +5 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 85 | 85 | reach 10.5, damage 27, every (s) 2.3, burst 2.1 | 12 % | Change: the arc is slow, so it needed the damage. |
| 2 | 75 | 160 | reach 11, damage 44, every (s) 2.15, burst 2.3 | – | Change. |
| 3 | 120 | 280 | reach 11.5, damage 67, every (s) 2, burst 2.5 | 8 % | Change. |
| 4 Bead Hail · Perlehagl | 200 | 480 | reach 12, damage 66, every (s) 2, count 6, burst 2.5 | 8 % | Change. Many small bursts: for swarms. |
| 4 Flatiron · Strykejern | 210 | 490 | reach 11.5, damage 260, every (s) 4.2, burst 3.4, stun (s) 1.2, ignores armour 14 | 9 % | Change. One very large one, for armour and stags. Slow, so it needs somebody to hold them. |

### Snow Globe · Snøkule

**Job:** time for all the others. Whole runs with exactly one, early: +3 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 75 | 75 | reach 6.2, per second 8, slows to 65 % | 25 % | Change: slows harder and hurts a little. |
| 2 | 65 | 140 | reach 6.8, per second 14, slows to 56 % | – | Change. |
| 3 | 100 | 240 | reach 7.4, per second 22, slows to 48 % | 20 % | Change. |
| 4 Blizzard · Snøstorm | 180 | 420 | reach 7.6, damage 58, per second 21, every (s) 4.5, slows to 48 %, stun (s) 1.5 | 16 % | Keep. Freezes everything near, again and again: time. |
| 4 Frostglass · Frostglass | 170 | 410 | reach 7.6, per second 21, slows to 47 %, brittle 33 % | 15 % | Keep. Everybody else hits harder: strength. |

### Burning Glass · Brennglass

**Job:** one tough thing, by day; and beside an improved Lamp, all night. Whole runs with exactly one, early: +10 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 95 | 95 | reach 9.5, per second 21, count 1 | 16 % | Keep. |
| 2 | 85 | 180 | reach 10, per second 37, count 1 | – | Keep. |
| 3 | 135 | 315 | reach 10.5, per second 62, count 1 | 10 % | Keep. |
| 4 Prism · Prisme | 215 | 530 | reach 11, per second 51, count 3 | 9 % | Keep. Three at once: for a queue. |
| 4 Sun Mirror · Solspeil | 220 | 535 | reach 12, per second 131, count 1, burst 1.1 | 9 % | Change: more damage. Sweeps the road: for a crowd. |

### Leyden Jar · Leidnerflaske

**Job:** queues. Jumps from one to the next, air included. Whole runs with exactly one, early: +4 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 105 | 105 | reach 8.5, damage 34, every (s) 1.7, count 4 | 14 % | Keep. |
| 2 | 90 | 195 | reach 9, damage 55, every (s) 1.6, count 5 | – | Keep. |
| 3 | 140 | 335 | reach 9.5, damage 82, every (s) 1.5, count 6 | 11 % | Keep. |
| 4 Storm Jar · Stormflaske | 220 | 555 | reach 10.5, damage 100, every (s) 1.4, count 13 | 10 % | Keep. Far, and through a whole crowd. |
| 4 Static Field · Statisk felt | 210 | 545 | reach 8, damage 140, every (s) 2.1, stun (s) 0.8 | 12 % | Change. Close and on all sides, with a stun. Wider and quicker than it was. |

### Lavender Censer · Lavendelkar

**Job:** armour. Smoke goes through shells. Whole runs with exactly one, early: +11 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 85 | 85 | reach 8.5, per second 12.5, every (s) 2.6, burst 2.4 | 16 % | Keep. |
| 2 | 75 | 160 | reach 9, per second 20, every (s) 2.4, burst 2.6 | – | Keep. |
| 3 | 115 | 275 | reach 9.5, per second 32, every (s) 2.2, burst 2.8 | 13 % | Keep. |
| 4 Mothball · Møllkule | 190 | 465 | reach 12, damage 132, per second 36, every (s) 2.1, burst 2.5, bonus 120 % | 10 % | Change. The one against wings, and further than smoke reaches. |
| 4 Drowsy Smoke · Døsig røyk | 190 | 465 | reach 9.5, per second 34, every (s) 2.4, burst 3, stun (s) 1.6 | 13 % | Keep. They turn round and walk the road again. |

### Toy Box · Lekekiste

**Job:** holds pests where the others shoot. Whole runs with exactly one, early: -1 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 85 | 85 | reach 6.8, damage 17, every (s) 0.9, count 3, health 130 | 53 % | Change: soldiers were swept aside too early. |
| 2 | 75 | 160 | reach 7.1, damage 31, every (s) 0.9, count 3, health 235 | – | Change. |
| 3 | 115 | 275 | reach 7.4, damage 43, every (s) 0.9, count 4, health 340 | 20 % | Change. |
| 4 Nutcracker · Nøtteknekker | 200 | 475 | reach 8, damage 170, every (s) 1.1, count 1, burst 2, health 1900, ignores armour 10 | 12 % | Change. One giant that holds a boss. |
| 4 Drum Corps · Trommekorps | 200 | 475 | reach 8, damage 41, every (s) 0.85, count 5, health 290, towers +20 % | 12 % | Change. Soldiers that hurry up the towers round them. |

### Music Box · Spilledåse

**Job:** makes four neighbours one level better. Whole runs with exactly one, early: +3 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 70 | 70 | reach 8, towers +30 %, figures +15 % | 12 % | Change: hardly paid for itself. Bows hear it too now. |
| 2 | 60 | 130 | reach 8.8, towers +47 %, figures +22 % | – | Change. |
| 3 | 90 | 220 | reach 9.6, towers +66 %, figures +30 % | 9 % | Change. |
| 4 Waltz · Vals | 160 | 380 | reach 11, towers +120 %, figures +55 % | 9 % | Change. Much faster, and that is all it does. |
| 4 Lullaby · Vuggesang | 160 | 380 | reach 11, every (s) 6, count 9, stun (s) 2.8, towers +66 %, figures +30 % | 12 % | Change. A little sleep for the toughest, instead of more speed. |

### Money Box · Sparebøsse

**Job:** coins now for more coins later. Pays for itself in four waves. Whole runs with exactly one, early: +2 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 80 | 80 | coins a wave 22 | paid back in 4 waves | Keep. |
| 2 | 60 | 140 | coins a wave 38 | paid back in 4 waves | Keep. |
| 3 | 90 | 230 | coins a wave 58 | paid back in 5 waves | Keep. |
| 4 Interest · Rentes rente | 130 | 360 | coins a wave 69, bonus 10 % | – | Keep. For savers, with a lid on it. |
| 4 Magnet · Magnet | 140 | 370 | reach 11, coins a wave 58, bonus 40 % | – | Keep. Belongs in the middle of the fight, and beats thieves to the coins. |

### Pin Barricade · Knappenålsperre

**Job:** a stop. Cheap, on the road itself. Whole runs with exactly one, early: +8 points.

| Level | Price | So far | Numbers | Per 100 coins | Verdict and why |
|---|---|---|---|---|---|
| 1 | 30 | 30 | reach 1.8, damage 6, health 200 | 94 % | Change: fell too fast. |
| 2 | 40 | 70 | reach 1.8, damage 11, health 370 | – | Change. |
| 3 | 65 | 135 | reach 1.8, damage 18, health 620 | 33 % | Change. |
| 4 Thorns · Torner | 120 | 255 | reach 2.6, damage 34, every (s) 0.8, health 700 | 19 % | Keep. Damage, from the most. |
| 4 Flypaper · Fluepapir | 120 | 255 | reach 3.4, damage 12, slows to 38 %, health 780 | 19 % | Keep. Time, from the longest. |

## The Lamp

Bought by standing at the Lamp. Its light starts to help: it dazzles, then burns what comes near, so the steps are a second chance and not a wall. Measured in thirty whole runs each way: never buying them cost a competent player about one win in four; buying all three as early as possible was worth no more than building towers instead (−6 ±8 points). So: when it is needed, and not before. An earlier set of numbers won 38 % more runs when bought at once, and was a must.

| Step | Price | What it does | Verdict and why |
|---|---|---|---|
| **Trimmed Wick** · Klippet veke | 130 | 10 more health. Pests within 7 steps are dazzled and walk 25 % slower. | Change. Cheap enough to be a real alternative to a second level somewhere, and the light starts to be felt. |
| **Reflector** · Reflektor | 230 | 15 more health. The light reaches 8.5 steps, and now it burns them as well. | Change. Burns: silverfish that slip through no longer cost health one by one. |
| **Great Lens** · Den store linsen | 370 | 25 more health. The light reaches 10 steps and burns twice as hot. Should the Lamp go out, it blazes up again. Once. | Change. The insurance: the Lamp blazes up once. Priced like a fourth level. |

## Abilities

Nothing here protects the hero any more; everything does something for the road or the Lamp. Q every 7–11 s, R about once a wave.

| Hero | Ability | What it does | Verdict and why |
|---|---|---|---|
| Linnea | **Arrow Rain** · Pileregn | Arrows fall on one spot for 2.6 seconds. Pests below slow down. | Keep. Slows and hurts a spot: the answer to a queue. |
| Linnea | **The Wild Hunt** · Oskoreia | A carved stag gallops the length of the road, from the Lamp and outward. Pests are advised to move. They will not be in time. | Keep. Runs the length of the road. |
| Saga | **Gold Seam** · Gullsøm | Darts straight through a line of pests. A seam of gold stays in the air behind her, and bursts a moment later. | New. How a sword gets where it is needed, and why it pays to go through and not up to. |
| Saga | **Shards** · Skår | Goes to pieces for 3.2 seconds and sweeps the road around her with them. Then she is mended, with a blow of gold. | New. For the thick of it. |
| Rune | **Full Stop** · Punktum | A blot that draws everything around it to its middle for 2.2 seconds. Then it closes. | New. Gathers a crowd for the mortars, and for the ink that splashes. |
| Rune | **The Last Chapter** · Siste kapittel | Writes 9 signs into the sky. They come down one after another, where the pests stand thickest. | New. Finds the crowd by itself, wherever it is. |
| Tinn | **Punch Bolt** · Dundrebolt | One enormous bolt through everything in a line. What survives is moved back a good way. | Keep. Damage through armour plus a push. |
| Tinn | **Hold the Line** · Hold linja | Four tin guards block the road for 14 seconds, and everything that stands guard is mended. | Keep. A wall that stands where you do. |
| Flint | **Strike** · Fyr løs | Dash along the ground like a match along its box. The trail keeps burning. | Change. Was a way out of danger; now it is a trail across the road and he ends up where the next one is needed. |
| Flint | **Bonfire** · Bål | Everything around him catches fire at once. He says it was on purpose. | Keep. Burns everything near him, and the ground goes on. |
| Nål | **Stitch** · Sy sammen | Sews up to 6 pests together. They slow down, and what hurts one hurts them all. | Keep. The only ability that gets better the more pests there are. |
| Nål | **Patchwork** · Lappeteppe | Mends and shields the Lamp, shakes every tower free, and hurries figures and towers along for 8 seconds. | Change. Used to heal heroes. Now it mends the Lamp by 5, shields it, frees towers and hurries everybody up. |

## Workbench

Permanent, paid in stars. Slow growth on purpose: no single perk moves the strength of a board by more than about 4 %. *Worth* is strength for what fights, coins or Lamp health for the rest.

| Perk | Stars | What it does | Worth | Verdict | Why |
|---|---|---|---|---|---|
| **Better Materials** · Bedre emner | 2 | Your weapon does 10 % more damage. | +3 % | keep | First purchase for most. |
| **The Best Materials** · De beste emnene | 5 | Another 12 % on top. | +3 % | keep | The long haul for bows. |
| **Metronome** · Metronom | 6 | Steady aim takes 0.2 seconds instead of 0.4, and gives 65 % more speed instead of 35 %. Saga, who never stands still, hits 50 % harder with every third stroke. | +3 % | change | For those who stand still; from 50 to 65 % speed. |
| **Dress Rehearsal** · Generalprøve | 4 | Begin with the great ability ready. | one more great | keep | One great ability earlier per evening. |
| **New Soles** · Nye såler | 2 | Walk 8 % faster. | getting there | keep | Coins, thieves and jammed towers are all a walk away. |
| **Tumbling Lessons** · Turntimer | 3 | Dash again 20 % sooner. | comfort | keep | Cheap, and it feels good. |
| **Small Screwdriver** · Liten skrutrekker | 3 | Jammed towers you stand beside come loose 70 % faster. | seconds of tower time | new | For whoever ends up being the one who runs to the jammed tower. |
| **Armourer** · Våpensmed | 6 | Attack 24 % faster. You are either this or a Foreman. | +4 % | new | One half of the real choice on the bench: the archer. |
| **Foreman** · Formann | 6 | Towers within 8 steps of you work 28 % faster. You are either this or an Armourer. | +3 % | new | The other half: the builder. Two of them in a team add up. |
| **Small Change** · Småpenger | 2 | 40 more coins to begin with. | 40 coins | change | 30 became 40: enough for a barricade more. |
| **Emergency Fund** · Nødfond | 6 | Another 70 coins to begin with. | 70 coins | change | 60 became 70: a second tower before the first wave. |
| **Horseshoe Magnet** · Hesteskomagnet | 2 | Coins and oil come from 50 % further away. | comfort | keep | Cheap comfort; also fetches oil. |
| **Early Bird** · Morgenfugl | 3 | A wave called early pays 60 % more. | 150 coins | new | Pays those who are in a hurry. |
| **Proper Tools** · Skikkelig verktøy | 5 | Improving a tower costs 10 % less. | ≈ 120 coins | keep | 10 % off what most of the money goes to. |
| **Kept the Receipts** · Tok vare på kvitteringene | 3 | Taking a tower down returns every coin, instead of three out of four. | freedom | keep | Makes changing your mind free. |
| **Longer Pins** · Lengre nåler | 4 | Barricades and soldiers have 30 % more health. | +3 % | keep | Barricades and soldiers. |
| **Thicker Glass** · Tykkere glass | 3 | The Lamp has 20 more health. | 20 health | keep | 20 more health. |
| **Wick Trimmer** · Vekesaks | 4 | Improving the Lamp costs 25 % less. | ≈ 90 coins | new | Brings the Lamp's steps a wave closer. |
| **Fresh Wick** · Ny veke | 7 | The Lamp mends by 4 after every wave. | ≈ 40 health | change | 3 became 4 per wave. |
| **Second Opinion** · Ny vurdering | 4 | Every evening, the first two times you draw charms again are free. | 60 coins | change | Two free redraws instead of one. |
| **Wider Drawer** · Bredere skuff | 8 | Choose between four charms instead of three. | better cards | keep | The best thing for charms, and priced like it. |
| **Good Contacts** · Gode kontakter | 6 | Rare charms turn up 60 % more often. | better cards | keep | More enamel labels. |

Gone: **Varnish** (more health for the hero): No hero health. **Glue** (get up faster): Nobody falls. Owners have their stars back. `migrateProfile` gives the stars back to anyone who owned them, and to anyone who owns both halves of the choice between Bowyer and Foreman.

## Mutators

| Mutator | What it does | Verdict | Why |
|---|---|---|---|
| **Late for Dinner** · Sent ute til middag | Pests are a third faster and a fifth weaker. | keep | Changes how you play, not just how hard it is. |
| **Double Varnish** · To strøk lakk | Every pest has a little extra armour. Coins are worth more. | keep | Changes how you play, not just how hard it is. |
| **The Long Night** · Den lange natta | It is already dark. Burning Glasses sulk, pests pay better. | keep | Changes how you play, not just how hard it is. |
| **Brass Sale** · Messingsalg | Towers cost a fifth less. Nobody wants them back. | keep | Changes how you play, not just how hard it is. |
| **Open Window** · Åpent vindu | Somebody left it open. Every wave brings moths. | keep | Changes how you play, not just how hard it is. |
| **Light Fingers** · Lange fingre | Every wave brings thieves. Coins are worth more, while you still have them. | new | Replaces a mutator that made pests bite heroes. Now it is about coins. |
| **Thin Glass** · Tynt glass | The Lamp has half its health. Coins are worth more. | keep | Changes how you play, not just how hard it is. |
| **Magnifying Glass** · Forstørrelsesglass | Half as many pests, all of them far too large. | keep | Changes how you play, not just how hard it is. |
| **Full House** · Fullt hus | Far more pests, each of them rather frail. | keep | Changes how you play, not just how hard it is. |
| **Generous Drawer** · Raus skuff | A charm after every second wave. | keep | Changes how you play, not just how hard it is. |
| **Inflation** · Inflasjon | Every tower makes the next one dearer. Coins are worth a good deal more. | keep | Changes how you play, not just how hard it is. |
| **Waxed Floor** · Nybonet gulv | Everyone moves faster. You most of all. | keep | Changes how you play, not just how hard it is. |
| **Damp Strings** · Fuktige strenger | Bows are a third weaker, towers a fifth stronger. | keep | Changes how you play, not just how hard it is. |
| **Leading Role** · Hovedrollen | Bows are half again as strong, towers a quarter weaker. | keep | Changes how you play, not just how hard it is. |
| **A Fine Year** · Et godt år | Fine specimens everywhere. They are larger, tougher and worth pinning. | keep | Changes how you play, not just how hard it is. |
| **No Coffee Break** · Ingen kaffepause | Half as long between waves. | keep | Changes how you play, not just how hard it is. |

## Achievements

All reviewed against the new rules: those about falling and reviving went, five that belong to the new rules came.

| Achievement | For | Verdict |
|---|---|---|
| **Still Burning** · Den brenner ennå | Save your first Lamp. | keep |
| **Not a Scratch** · Ikke en ripe | Win with the Lamp untouched on Proper. | keep |
| **Smoulder** · Ulmebrann | Win with 5 health or less left in the Lamp. | keep |
| **Top Shelf** · Øverste hylle | Clear four dioramas. | keep |
| **Well Travelled** · Vidt bereist | Clear eight dioramas. | keep |
| **The Whole Cabinet** · Hele skapet | Clear all twelve. | keep |
| **Called a Professional** · Ringte en fagmann | Win on Infestation. | keep |
| **Decorated** · Dekorert | Collect 50 stars. | keep |
| **Curator Emeritus** · Konservator emeritus | Collect all 108 stars. | keep |
| **Full Drawer** · Full skuff | Win with all six figures. | keep |
| **Amateur Entomologist** · Amatørentomolog | Pin five specimens. | keep |
| **Complete Collection** · Komplett samling | Pin every specimen. | keep |
| **Spring Cleaning** · Vårrengjøring | Clear away 5000 pests. | keep |
| **Management Material** · Lederemne | Win with towers doing nine tenths of the damage. | keep |
| **Hands On** · Egen innsats | Win with the figures doing more damage than the towers. | keep |
| **Less Is More** · Mindre er mer | Win on Proper with six towers or fewer standing. | keep |
| **Mixed Bag** · Litt av hvert | Win with eight different kinds of tower standing. | keep |
| **No Time for Tea** · Ikke tid til te | Call eight waves early in one run. | keep |
| **For a Rainy Day** · Til en regnværsdag | Win with 500 coins unspent. | keep |
| **Safe Hands** · Trygge hender | Win on Proper without a thief getting away with a coin. | change: was about not falling, now about thieves |
| **Read the Manual** · Leste bruksanvisningen | Use a diorama's mechanism ten times in one run. | keep |
| **Insomnia** · Søvnløs | Reach wave 20 in Endless. | keep |
| **Night Watchman** · Nattevakt | Reach wave 35 in Endless. | keep |
| **Good Company** · Godt selskap | Win with friends. | keep |
| **Wood Glue** · Trelim | Shake thirty jammed towers free. | change: was about reviving friends, now about jammed towers |
| **Lighthouse Keeper** · Fyrvokter | Win with all three improvements on the Lamp. | new |
| **Old Dog, New Tricks** · Gammel hund, nye triks | Win holding a new form of both abilities. | new |
| **House Band** · Husorkester | Win with two partnerships between towers. | new |
| **Every Drop** · Hver dråpe | Mend the Lamp by a hundred with oil you fetched. | new |
| **Not Today** · Ikke i dag | Win after the Great Lens has blazed up. | new |
| **Regular Visitor** · Fast gjest | Play seven Daily Specimens. | keep |
