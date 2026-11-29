# V75 — conditional food recovery and alchemy route

Parent publication: 7f6be181c72bf288443fe68224582ffb61922f55 (V74).
Pinned data index: 566a97aebcbe49c6a49d218d4571119b340d1d66.
V38 extends V37 state 461 without combining independent campaign branches.

## Actual produced graph

- campaign-forward-tree-v38-herbalist-alchemy.json
- SHA-256: 7e8e68fbd1f53e1957566ec38834278bd4461909fd4a0090783dde2560703e22
- Bytes: 2,643,967.
- 472 states, 846 edges, 216 distinct completed research IDs, zero rejected actions.
- +10 states, +10 edges, +9 research IDs over V37.
- Previous 462 states replayed by the normal prefix checks.
- Final state 471, depth 174, modeled month 5, experienced difficulty 1.
- Zero herbalist-ready states; non-exhaustive and not native-game-certified.

## Actual model continuation

| From | To | Action | Item delta / research |
|---:|---:|---|---|
| 461 | 462 | Conditional monsterHunt1a / URBANJUNKUFO / URBANJUNK14 | +21 STR_APPLE |
| 462 | 463 | STR_APPLE research | -1 apple |
| 463 | 464 | Separate conditional monsterHunt1a1 / URBANJUNKUFO / URBANJUNKDIO_04 | +4 STR_MUTANT_EGG, +2 STR_MUTANT_FISH |
| 464 | 465 | STR_MUTANT_EGG research | -1 egg |
| 465 | 466 | STR_CUISINE research | also STR_MUTANT_SAUSAGE |
| 466 | 467 | Conditional STR_ASSASSINATION_ATTEMPT via script _1 | +1 each STR_ANARCHY_BOMB, STR_KNOIF, STR_MEGASCORPION_POISON, STR_HIDEOUT_CLEANING_BILL |
| 467 | 468 | STR_MEGASCORPION_POISON research | -1 poison |
| 468 | 469 | STR_POISONED_WEAPONS research | also STR_POISONED_WEAPONS_ZZZ |
| 469 | 470 | STR_ALCHEMY research | all direct dependencies satisfied |
| 470 | 471 | STR_WINE research | all direct dependencies satisfied |

V38 has 20 apples left from the selected block and research. The selected egg/fish block contributes three remaining eggs and two fish after research. No further stock requirements for the apple portion of the transformation remain.

## Evidence and boundaries

The builder checks each mod file against the pinned index and bootstrap hashes, and checks the archived OXCE source hash. The megascorpion mission's terrain alternatives include URBANJUNKUFO; its map script is STANDARDROADS6, whose final fillArea command can select a default-group 10x10 block. Native source: MapBlock.cpp default group 0; MapScript.cpp getNextBlock default size/group; RuleTerrain.cpp getRandomMapBlock; BattlescapeGenerator.cpp item placement; DebriefingState.cpp intact consumable recovery. The raw positions and complete fixed item lists of the chosen blocks are preserved. Each route uses a different eligible mission script, monsterHunt1a and monsterHunt1a1, both 10% execution odds, with STR_MONSTER_HUNT required.

The model assumes each occurrence, chosen terrain, block placement, transport, victory and intact unused food recovery. These are not native receipts or guaranteed generated layouts. The two encounter ordinals cannot be repeated. No other blocks, unrelated loot, casualties, ammunition, battle score, transport purchase, fuel, arrival or calendar effects are modeled. No completedMissions success marker is set. The model requires researched Firefox transport and unlimited finance. This scope is additional to V37's already conditional corpse-recovery routes.

STR_ASSASSINATION_ATTEMPT_1 is an actual weighted event script with minimum difficulty 1 and execution odds 23. In month 5 the applicable table selects STR_ASSASSINATION_ATTEMPT with weight 100/125. The event is credited as one conditional occurrence of its entire fixed item bundle. The source does not require a captain personality for this script. The existing fixed-event gate enforces the minimum difficulty, outcome assumption and single-use bound. There is no physical poison credited from ordinary megascorpion corpse extraction.

## Implementation

- tools/atlas-v75-food-route.mjs: source-bound map recovery evidence and poison event builder.
- public/soldiers/modern/campaign-start-food-recovery-v1.js: bounded map-block action and atomic reward bundle; guards source identity, encounter ordinal, month, difficulty, prerequisites and assumptions.
- tools/atlas-v71-herbalist-route.mjs: alchemy-food ordered subgoals.
- tools/atlas-v54-forward-tree.mjs and campaign-start-gate-v1.js: candidate generation and execution.
- Forward and career runners reconstruct and compare food evidence. Career execution itself has not yet been tested with this graph.
- tools/check-v75-food-recovery.mjs: focused regression passed. V74 focused regression also passed. Full regressions and native replay are not claimed.

## Reproduction

Use the pinned game files, Node.js and js-yaml. In the isolated repo, choose a fresh output file:

```bash
node tools/atlas-v54-forward-run.mjs --ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --forwardOut=v38-reproduction.json --forwardResume=campaign-forward-tree-v37-herbalist-corpse-recovery.json --forwardFixedItems=1 --forwardFixedEventFilter=STR_KNOCK_KNOCK_WILLING_SLAVE,STR_SECRET_DOOR_MEDICAL_SUPPLIES,STR_DELINQUENT_SPORTS_BAD,STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT,STR_VOLLEYBALL_MATCH,STR_SCHOOLBUS_EVENT,STR_ASSASSINATION_ATTEMPT --forwardAllowEventExpansion=1 --forwardManufacture=1 --forwardManufactureFocus=supply --forwardSupplyTargets=STR_FIRST_AID_KIT,STR_MOONSHINE_XXX --forwardFinanceMode=unlimited --forwardDepth=200 --forwardNodes=520 --forwardFocusNodes=461 --forwardPriorityOnly=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --forwardPreferSupply=0 --forwardConstruction=1 --herbalistGoal=1 --herbalistFocus=alchemy-food --herbalistGeography=1 --herbalistHuntRecovery=1 --herbalistFoodRecovery=1
node tools/check-v75-food-recovery.mjs v38-reproduction.json
```

## Next production

Use state 471. STR_PHARMACOLOGY lacks only STR_HEALER_PLUS; STR_MEDI_KIT research lacks only STR_COCONUT. STR_HERBALIST_TRAINING still needs both. Stock deficits: ten STR_MEDI_KIT and seven additional STR_SECTOWEED. The gnome scientist recruitment recipe also produces three analyzed disks, but its personnel transfer and quarters effects remain unimplemented in this route. Physical food recovery was prioritized over that alternative. Do not merge an Australia/China/South America opening reward into the existing Siberia campaign. Preserve prior graphs and maintain explicit uncertainty for mission recovery, economy and native chronology.
