# RULES 2 — what changes in the game (supersedes DESIGN.md where they differ)

Ordered by the person who plays it, in their words: "karakteren skal jo ikke bli truffet, det er jo det man beskytter som tar skade" · "man kan drepe de før de kommer inn og er synlig … en tunnel … så det ser mer sømløst ut" · "ikke split screen, men via å joine hverandre på nett" · "gå over alle oppgraderinger man kan få og balansering, tenk hva som gir mening".

## 1. The hero cannot be hurt
No hero health, no shield on heroes, no falling over, no reviving. Pests never bite, push, chase or slow heroes. **The Lamp is the only thing that can be lost**; barricades, soldiers and towers are what pests (and bosses) attack on the way.
Everything that existed because heroes had health goes away or gets a new meaning: health/armour/thorn charms, varnish and glue perks, hearts (→ **drops of lamp oil** that mend the Lamp a little), Nål's and Tinn's great abilities, the Music Box's healing, mechanisms that hurt heroes, revive achievements, HUD hearts.
Hunters get a new trade: **Earwig = thief**: leaves the road for coins on the ground and the team's purse, then runs for the nearest gate; fell it and everything comes back. **Hornet = saboteur**: flies at a tower and stings it still; standing next to the tower shakes it off faster. Bosses aim at towers, barricades, soldiers and the Lamp; their ground tells show which towers will be out of action.
What makes the hero's position matter instead: range, steady aim, picking up coins and oil, freeing jammed towers, working the mechanism, boosting nearby towers, and being where the leak is.

## 2. Pests come in through gates
Every road and every flight route starts in a **gate**: a visible opening that belongs to the diorama (mouse hole, culvert, hollow log, cellar door, vent, nest…). `PathDef.gate = { s, … }`: arc length `s` of the mouth. A pest is born at s = 0 inside, in the dark, and is `EF.INSIDE` until it has passed the mouth: **nothing can target, hit, slow or show it** (no health bar, no icon, no hit effects), and it walks out in plain sight with room to be seen before the first shot. Gates rumble, glow and show what comes next before a wave. Big bosses get an entrance worth watching.

## 3. Everyone on their own screen, over the net
Couch co-op is removed. "Play with friends" = a room with a code and a link; up to four; friends can join a run that has already begun. A solo run can be opened to friends from the pause menu.

## 4. Upgrades that make sense
Every upgrade must change what you do or be clearly worth a slot. Four layers, each with its own job:
| layer | paid with | job |
|---|---|---|
| **Towers** level 1–3, then one of two branches | coins | hold the road |
| **The Lamp** itself, three steps (new), bought at the Lamp | coins | a second chance; its light starts to help |
| **Charms**, 1 of 3 after every third wave | – | shape *this* run: bow styles, tower partnerships, ability evolutions |
| **Workbench** | stars | slow permanent growth, plus choices |
No dead picks (nothing that only works for a hero you are not playing, nothing under ~8 % effect), no must-picks. Text says exactly what happens.
