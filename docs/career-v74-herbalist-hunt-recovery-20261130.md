# V74 — conditional hunt recovery, extraction and research

Parent: 06401633d723858ef0f08ec9752095597d498502 (V73).
Pinned source index: 566a97aebcbe49c6a49d218d4571119b340d1d66.
V37 extends V36 state 452 in the same campaign model.

## Produced graph

- campaign-forward-tree-v37-herbalist-corpse-recovery.json
- SHA-256: e30b0be9c7976b8a322451396b5b1fbcfd4306e47f056ecbea764ff0f43a1964
- 462 states, 836 edges, 207 distinct completed research IDs, zero rejected actions.
- +9 states, +9 edges, +6 research IDs vs V36.
- Historical 453 states replayed with existing source/state/menu checks.
- Terminal state 461, depth 164, modeled month 5, experienced difficulty (1).
- Explicit depth bound 200; max allowed with opt-in recovery evidence 240. Legacy bound 160 unchanged.
- No ready herbalist state. No native game certification.

## Actual model path
| From | To | Action | Stock changes |
|---:|---:|---|---|
| 452 | 453 | Conditional blood dog encounter #1 and corpse recovery | +2 STR_BLOOD_DOG_CORPSE |
| 453 | 454 | STR_BLOOD_DOG_CORPSE research and lookup | -1 corpse |
| 454 | 455 | STR_BLOOD_DOG_CORPSE_EXTRACTION | -1 corpse, +1 food bag, +1 monster eye, +1 monster teeth, +2 mutant meat |
| 455 | 456 | STR_MONSTER_EYE research | -1 eye |
| 456 | 457 | Conditional shambler encounter #1 | +1 STR_SHAMBLER_CORPSE |
| 457 | 458 | STR_SHAMBLER_CORPSE research and lookup | -1 corpse |
| 458 | 459 | Conditional shambler encounter #2 | +1 corpse |
| 459 | 460 | STR_SHAMBLER_CORPSE_EXTRACTION | -1 corpse, +2 big bone, +3 luxury fur, +4 monster teeth, +9 mutant meat |
| 460 | 461 | STR_BIG_BONE research | -1 bone |

Extraction totals: 150 modeled manufacturing hours, nominal cost 150 (not debited in unlimited mode). Remaining from these operations: 1 big bone, 5 teeth, 11 mutant meat, 3 luxury fur, 1 food bag; these are deltas vs state 452, not a full inventory.

## Source and assumptions

New evidence builder pins all mod rule hashes and archived OXCE source hash 4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb. It links mission script, mission/race weights, deployment rank, race member, unit, armor, explicit corpseGeo, recoverable corpse parts, target item and deterministic extraction recipe. Native source: BattlescapeGenerator.cpp uses experienced lowQty or low/med midpoint, plus random extras; RuleItem.cpp defaults recover/recoverCorpse true; DebriefingState.cpp maps eligible dead corpse to armor.getCorpseGeoscape(). Blood dog minimum requested spawns 5, shambler 1 at experienced difficulty. Requested spawns are not guaranteed successful placements. The earlier V73 candidate quantity of two shamblers must not be interpreted as one mission: two separate occurrences are modeled here.

- Blood dog: monsterHunt1d, execution odds 10, STR_MONSTER_HUNT.
- Shambler: monsterHunt2, execution odds 30; no script research gate. Model additionally requires skinning and transport research for both.
- Selected race STR_MONSTER_RACE at month 5, weight 100 in the applicable month 0 table.
- STR_FIREFOX is a source-backed transport candidate, nominal purchase price 1,500,000, 15 soldiers, STR_FIREFOX_TRANSPORT required. Actual craft purchase, availability, fuel, range, arrival and battle victory are assumed, not executed.
- Selected corpses are credited only in a conditional world. Other rewards, score, casualties, ammunition, calendar and native debriefing are not simulated. No completedMissions success marker is written. Counts of one blood dog occurrence and two shambler occurrences are finite exploration bounds, not native limits.
- No live capture is modeled. Megascorpion corpse extraction does NOT yield poison; its live extraction requires actual capture evidence. Do not turn the live-capture candidates into ordinary corpse grants.
- Funded mode is rejected when this recovery evidence is enabled.

## Implementation and focused regression

New files: tools/atlas-v74-hunt-recovery.mjs; public/soldiers/modern/campaign-start-hunt-recovery-v1.js; tools/check-v74-hunt-recovery.mjs.
Existing forward and career bootstraps reconstruct evidence and enforce equality on replay. The focus compiler and graph scheduler select only the ordinary legal research/manufacture candidates and bounded recovery actions in the opt-in medical-recovery mode. The regression script passed checks for wrong quantities, missing assumptions, wrong craft/ordinal, source mismatch, month/difficulty restrictions, missing research, pending free awards, occurrence bounds, original-state immutability and absence of false mission marker. Full regressions and career replay remain untested.

## Reproduction

Use pinned game files, Node.js and js-yaml. From the isolated repo, produce a fresh output file:

```bash
node tools/atlas-v54-forward-run.mjs --ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --forwardOut=v37-reproduction.json --forwardResume=campaign-forward-tree-v36-herbalist-field.json --forwardFixedItems=1 --forwardFixedEventFilter=STR_KNOCK_KNOCK_WILLING_SLAVE,STR_SECRET_DOOR_MEDICAL_SUPPLIES,STR_DELINQUENT_SPORTS_BAD,STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT,STR_VOLLEYBALL_MATCH,STR_SCHOOLBUS_EVENT --forwardAllowEventExpansion=1 --forwardManufacture=1 --forwardManufactureFocus=supply --forwardSupplyTargets=STR_FIRST_AID_KIT,STR_MOONSHINE_XXX --forwardFinanceMode=unlimited --forwardDepth=200 --forwardNodes=490 --forwardFocusNodes=452 --forwardPriorityOnly=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --forwardPreferSupply=0 --forwardConstruction=1 --herbalistGoal=1 --herbalistFocus=medical-recovery --herbalistGeography=1 --herbalistHuntRecovery=1
node tools/check-v74-hunt-recovery.mjs v37-reproduction.json
```

## Next production
Use state 461. Alchemy missing STR_CUISINE, STR_APPLE, STR_POISONED_WEAPONS. Cuisine needs mutant egg; poisoned weapons needs megascorpion poison. Pharmacology missing alchemy and HEALER_PLUS. MEDI_KIT missing alchemy, wine, coconut. Herbalist training missing pharmacology and MEDI_KIT; transformation stock deficit remains apple 10, medikit 10, sectoweed 7. Preserve the independent historical graph and all prior outputs. Native combat, capture, economy, calendar, complete conversion and career ledger are not complete.
