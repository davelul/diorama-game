# STYLE · MONSTERS

How to make the next monster so that it belongs with the five that exist: goblin, slimes, ember imp, wyvern. Everything here is in `src/view/pests/`. At most 120 lines; if you learn something, change a line, do not add a page.

## 1. The five laws
1. **The black shape says the name.** At 50 px and filled with black: ears and stick = goblin, drop with a curl = slime, fire with horns = imp, long neck and plates = wyvern. If you need the colours to tell it, start again.
2. **Two colours, one metal, one light.** The light is the mark you look for in a crowd: a star on a stick, a heart in jelly, burning hair, a throat. Exactly one per monster, and brighter than everything else on it.
3. **Big, medium, small.** One mass takes two thirds of the picture, two or three parts take most of the rest, and details sit together in one place (the face). Leave large calm areas: sides, belly, skull.
4. **It is seen from above.** The camera looks down 48 degrees from 24-36 units away. The top of head and back is the front page: put the mark and ONE row or ridge there.
5. **It wants something.** Every monster carries, swallowed or wears a thing it stole. Brows slant towards the nose, eyes are large, teeth are few and pointed.

Order of value at play distance: heroes and monsters first, then tower tops, Hearth, road, plots, clouds.

## 2. Forbidden signs
- Curved claws + blue-white star + gold together belong to **the Hearth** alone. A monster may have at most two of them.
- Gold is `#e9b64e`, light edge `#ffe6a0`, shade `#b9783a`. Always a thin edge (hem, rim, collar), at most 8 % of what is seen. Never a solid lump and never a tip. The crown of the elite is the one exception.
- Dragons speak ONE language: smooth painted skin, ivory plates and horns from `dragon.ts`. No facets on living skin; facets are for crystal and ice.

## 3. Proportions (units; a goblin is 1.1 high, a hero about 1.5)
| kind | height | head / body | notes |
|---|---|---|---|
| goblin folk | 1.1 | head with hood = half the height | ears as wide as the body is high; hands and feet big and simple |
| large slime / small | 1.0 / 0.55 | no head: the face sits low | heart 0.165 / 0.10 in radius, always above the eyes |
| imp | 0.78 + flames 0.5 | head = the whole upper half | hands and feet SMALL (a fifth of the head), dark, three claws (`paw`) |
| wyvern | 1.75, span 5 | skull 1.05 long = neck length | jaw 65 % of the snout; horns laid back in a V that is seen from above |
| boss | 3 - 5 | small head on a large body, or the other way round, never average | |

Rule for lengths: in a group (flames, horns, plates, teeth) no two neighbours are equal. Ratio about 1 : 0.65 : 0.45.

## 4. Palette
| part | light | deep |
|---|---|---|
| goblin skin | `#8be08a` on top, `#4fc07c` | `#1f7a62`: turned towards teal, never grey |
| hood (three dyes, by individual) | crimson `#e2342c`; the shader turns it to wine and rust orange | the same at 34 %, a step towards violet |
| seam of light along a ridge | `#ffb46a` | |
| slime, large / small | `#20b2f0` / `#22c4e2` | `#1c2fc4` / `#1638c0` |
| heart and star stone | `#ffc23a` | `#e2571c` |
| elite jelly / its star | deep gold | rose `#ff6ab8` |
| fire | `#fff3b0` root, `#ff8a12` | `#ef2414` points |
| cold fire | `#35b4ff` | `#3a35d8` |
| imp hide, and its wing skin | `#4a2a63`, `#ff8a1e` | `#2a1845`, `#d81e4e` |
| night hide (wyvern) | `#2a4aa8` | `#1a1f5c` |
| wing skin | rose `#ff5a8c` | violet `#3d2490` |
| ivory, bone | `#fff3dc` | `#c99a72` |
| ice light | `#7df3ff` | `#2a6fe0` |
| under sides of plates | `#5a4a94` (violet, never brown) | |
| ink | `#1d1a3c` or the own colour at 20 % | never black |

Shadows turn towards blue and violet, lights towards yellow. A colour is made darker by turning it, not by adding black.

## 5. Shared parts: look here before you build
| file | gives | use it for |
|---|---|---|
| `kit.ts` | `SKY` colours, `SKIN.star/ice/rose/gold/steel`, `crystal`, `horn`, `collar`, `paw`, `fade` | everything |
| `folk.ts` | skeleton on two legs, `stride` (walk, run, limp by numbers), `legs`, `arms`, `grip` | goblins, trolls, knights, golems |
| `jelly.ts` | `jellySkin`, `blob`, `jellyFace`, `hop`, `wag`, `lock` | all soft things |
| `wings.ts` | `wing`, `wingSkin`, `flap`, `hover` | all skin wings. Large: 0.7 beats a second and the body heaves by `W.lift` |
| `fire.ts` | `Tongue`, `blaze`, `flicker` | hair, tails, torches, breath. Three to five tongues, one sweep |
| `dragon.ts` | `dragonHead`, `backRow` | every dragon, also the one on the Roost |
| `chain.ts` | `chain` (necks, tails), `belly`, `plate` | long things |
| `models/parts.ts` | `crown` (THE elite sign), eyes, legs for insects | every model ends with `crown(s, c, r, headBone)` |
| `overlay.ts` | contact shade, health bar, marks | do not draw your own |

Each file begins with an example you can copy. A part that two monsters need goes into one of these files, not into a model.

Patterns (`PAT` in `sculpt.ts`, drawn in `shader.ts`): `hood` cloth with a ridge of light · `trim` a rim round an edge (`a2` = where it begins) · `membrane` wing skin · `jelly` · `flame` · `crystal` (`a2` 0.5 stone, 1.0 burning lamp) · `metal` · `lit` light under skin · `slit`/`bead` eyes. Negative `gloss` on cloth = how much this individual may change its dye.

## 6. How to build one (`models/goblin.ts` is the best example)
1. Draw three black shapes at 50 px. Choose one.
2. Sculpt in the rest pose, facing +z, feet on y = 0. Lofts and balls for flesh, `film` for cloth and skin, `crystal` for stone.
3. Paint with `fade`: light above, a step cooler below. Lower third about 25 % darker.
4. Write `pose(r, v)` from walk, clock, seed and status ONLY. No `Math.random`, no state: it must bake for Night Horde.
5. Put numbers in: `top` = height of the head (bar and bubbles), `foot` = half size of the shade, `half`.
6. Use `far()` to leave out claws, straps and stitches in the horde. **Never leave out a bone.**
7. Register it in `FACT` in `index.ts` (or in `EXTRA` while it has no rules yet: then the lab can show it but no wave can send it).
8. Call `crown` with the highest point of the silhouette. It must float free of hair, hood and crest.

Limits (`tests/pests.test.ts`): ordinary 2600 triangles in play, 9000 in portraits; knight 3800 / 14000; boss 9000 / 28000. In the horde about 1500, small ones 450. Aim for 5 % under. Negative `n`/`m` are exact counts.

## 7. Movement
- Walk: foot planted, hip drops on it, chest turns against the hip, head level. Ears, hoods and tails are one or two drawings late.
- Hop: gather, shoot up, hang, stretch, splat, wobble. All the way is made in the air.
- Flight: down is slow and wide, up is quick and folded. Wing tips come last.
- Fire, marks and puffs change on twos (12 a second). Bodies move smoothly.
- An attack has three drawings you can name: back, strike, recover. The light flares on the strike.

## 8. Do and do not
| do | do not |
|---|---|
| one clear row of plates, each 1.5 times as long as the step to the next, cut from the loft (`backRow`) | loose plates with gaps, or plates on shoulders, thighs AND back |
| mouth dark, teeth, the light far back | a glowing mouth next to a glowing eye |
| eye in a dark hollow, brow plate over it | white round eyes without a lid |
| drawings (mouth, blush) wrapped round the body | flat discs in front of it: they stick out from above |
| firm dark contact shade, line heavier below | even thin lines all round |
| neighbours in a crowd: turn the hue a little | a pack in one tone, or a pack in rainbow colours |
| hard edges between two or three tones | soft airbrush, plastic shine, noise, speckles |
| details in ivory on dark, dark on light | rose or orange balls for hands and feet |

## 9. Render and check
`node tools/shot.mjs --batch jobs.json` with `[{"url":"lab=pests&bg=isle&type=moth&day=0&spin=40&cam=0,8,4,0,1,0,32","out":"/abs/a.png","size":"1920x1080","step":0.5,"views":["spin=90","day=0.75"]}]`.
`cam` = yaw, pitch, distance, target xyz, angle · `put=beetle:x,z,yaw,height,step|…` a scene · `flags=attacking,elite` · `pre=` seconds before the picture · `alt=` flight height · `day=` 0 morning, 0.45 evening, 0.75 night · `walk=0` stand · `bg=paper` for outlines.

Look at ALL of these, each time, before you say it is done:
1. close up from the front, 20 degrees down · 2. from above, `cam=0,48,…` from the front, the side and behind · 3. a pack of twelve at `cam=0,48,24` · 4. black outline on `bg=paper` · 5. evening and night · 6. attack at the strike · 7. elite · 8. six steps of its walk side by side · 9. the real game: `level=cove` with `spawn:<id>`, and `swarm=meadow&fake=crowd&foes=260&day=0.72`.

Then `npx tsc --noEmit -p .` and `npx vitest run tests/pests.test.ts tests/sim-pests.test.ts tests/swarm-view.test.ts`.

Ask of each picture: what do I see first, and is it the mark? Where is the darkest dark? What can I take away?
