# V77 — academy recovery, Herbalist readiness and career replay

Parent: b0dc9584c40556425cbafcc7a8143011a60191c5 (V76).
Pinned source-index commit: 566a97aebcbe49c6a49d218d4571119b340d1d66.
Continuation from V39 state 484, same Siberia campaign. All old artifacts retained.

## Produced artifacts
- campaign-forward-tree-v40-herbalist-ready.json: 2,779,413 bytes, SHA-256 59736b5437b9d0bb024ecaf0588317d94d171aec5591845a5d5106c17208e52d. 490 states, 864 edges, 226 distinct research IDs; zero rejected actions. Five new states/edges and eight research IDs. Final state 489 at depth 192 is the sole environment-ready state.
- campaign-career-v77-herbalist-growth.json: 1,368,137 bytes, SHA-256 f081606af2801e9c793d1bb0e7f0bd592fd2ca12831f871b93d97835694135bf. Fifteen attempts, ten successes, five failed, zero unprocessed; four herbalist routes, two distinct final herbalist state hashes. Non-exhaustive bounded one-training search, minimum birth vector.

## Actual graph continuation
484 → 485: one conditional academy battle with complete selected reward bundle: one STR_SECTOID_MEDIC, eight STR_SECTOWEED.
485 → 486: medic research, consumes one captive; pending award.
486 → 487: conditional STR_ACADEMY_CORPSE free research, completes medic and auto-unlocked STR_HEALER_PLUS plus related topics.
487 → 488: STR_PHARMACOLOGY.
488 → 489: STR_HERBALIST_TRAINING.
State 489 contains 20 apples, 10 medical kits and 11 sectoweed; LIB present and no pending free award. It is environment readiness, not by itself a soldier conversion.

## Source-linked recovery
Academy script academyOutpost, execution odds 22; month-zero table region weight 45/100 for temperate, race STR_SECTOID_NONCOM weight 90/100. Region zone texture -21 maps to STR_LOC_ACADEMY_OUTPOST_TEMPERATE. Rank 3 requests one medic (low/high 1, dQty 0). Unit default liveAlien lookup resolves same-ID item; source capturable default true, surrender allowed, recoverable corpse item. Native DebriefingState::recoverAlien requires containment for the item's prison type. Model checks completed type-zero facility capacity (initial STR_JAIL 15) and source-indexed type-zero live-alien stock. Active research must be empty. External transfers and unmodeled occupancy explicitly assumed absent. No false completedMissions marker. Full victory, correct region/race/terrain, placement, live capture, object survival and transport are conditional assumptions, not certified outcomes.

CULTA_PP / CULTAFARM20: source-hashed 10x10x4 MAP, ordered five MCD datasets, eight specialType 26 initial tile objects. STR_SECTOWEED uses specialType 26. Source FARM map script allows size-one default-group blocks; actual placement not simulated. Both rewards are atomic from one encounter; duplicate recovery blocked. The same decoder as V76 is reused, raw binary assets not republished. Unsupported MCD patch definitions in the loaded rule files rejected; not a complete native loader emulation or proof against other mods.

## Actual career model replays
All four herbalist routes replay 192 original graph actions, recruit direct:STR_SOLDIER_NEKOMIMI at the minimum birth vector, apply STR_HERBALIST_TRAINING, and yield STR_SOLDIER_NEKOMIMI_H. Growth slots: none, before, after, both. Three growth cases yield the same final state hash. Nominal direct recruitment 50,000 + transformation 42,000 = 92,000, excludes campaign prefix cost and materials; unlimited finance, no actual debit. Recovery 31 days is a rule value, not an advanced calendar. All four consume 10 each apple, medikit and sectoweed; resulting quantities 10, 0, 1 respectively. New career engine materialReceipt and itemDelta record actual before/after inventory for each transformation.

| Stat | Minimum birth | Immediately transformed | Conditional cap growth (before/after/both) |
|---|---:|---:|---:|
| TU | 75 | 75 | 110 |
| stamina | 70 | 70 | 125 |
| health | 25 | 30 | 45 |
| bravery | 50 | 50 | 100 |
| reactions | 70 | 70 | 125 |
| firing | 45 | 45 | 130 |
| throwing | 40 | 40 | 90 |
| strength | 15 | 15 | 40 |
| psiStrength | 50 | 53 | 70 |
| psiSkill | 0 | 0 | 71 |
| melee | 60 | 60 | 140 |
| mana | 30 | 60 | 80 |

Effective vectors, not native-verified global maxima. Herbalist raw mana remains 30 immediately, 50 with cap growth; +30 permanent bonus. Psi skill bonus +1 is recorded but effective value stays zero on the ungrown scenario under the current stat engine. No claim that all caps are attainable in a real campaign. Five failed attempts are other single-training routes (two rank-2 failures, two rank-3 failures, one minimum firing/throwing failure). Multi-training search and promotion variants not executed.

## Implementation and regression
New academy source compiler, atomic recovery action, source evidence equality on graph/career replay, academy-herbalist focus preserving prior supply targets and medikit repeat cap, transformation material receipts. check-v77-herbalist.mjs passed; V74–V76 focused tests also passed. Full regression suite, actual game combat/chronology/economic viability and production deployment remain incomplete.

## Reproduction
Pinned local v.o2 assets, Node.js with js-yaml; choose fresh outputs.
```bash
node tools/atlas-v54-forward-run.mjs --ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --forwardOut=v40-reproduction.json --forwardResume=campaign-forward-tree-v39-herbalist-medical-stock.json --forwardFixedItems=1 --forwardFixedEventFilter=STR_KNOCK_KNOCK_WILLING_SLAVE,STR_SECRET_DOOR_MEDICAL_SUPPLIES,STR_DELINQUENT_SPORTS_BAD,STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT,STR_VOLLEYBALL_MATCH,STR_SCHOOLBUS_EVENT,STR_ASSASSINATION_ATTEMPT --forwardAllowEventExpansion=1 --forwardManufacture=1 --forwardManufactureFocus=supply --forwardSupplyTargets=STR_FIRST_AID_KIT,STR_MOONSHINE_XXX --forwardFinanceMode=unlimited --forwardDepth=200 --forwardNodes=550 --forwardFocusNodes=484 --forwardPriorityOnly=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --forwardPreferSupply=0 --forwardConstruction=1 --herbalistGoal=1 --herbalistFocus=academy-herbalist --herbalistGeography=1 --herbalistHuntRecovery=1 --herbalistFoodRecovery=1 --herbalistTileRecovery=1 --herbalistAcademyRecovery=1
node tools/atlas-v53-career-run.mjs --ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --careerOut=v77-career-reproduction.json --graph=campaign-forward-tree-v40-herbalist-ready.json --states=489 --profiles=direct:STR_SOLDIER_NEKOMIMI --growthSearch=1 --maxTrainings=1 --maxAttempts=100 --financeMode=unlimited --forwardRecruitment=1 --forwardManufacture=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --herbalistGoal=1 --herbalistFocus=academy-herbalist --herbalistGeography=1 --herbalistHuntRecovery=1 --herbalistFoodRecovery=1 --herbalistTileRecovery=1 --herbalistAcademyRecovery=1
node tools/check-v77-herbalist.mjs
```

Next: expand valid ordered training sequences before and after the herbalist conversion, respecting forbidden prior transformations, rank and stock constraints; generate compact comparison catalog and distinguish all conditional outcomes. Preserve V40 and the one-training baseline. Do not mark native replay or a global optimum complete.
