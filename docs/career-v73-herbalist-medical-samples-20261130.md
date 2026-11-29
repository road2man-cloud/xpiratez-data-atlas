# V73 — Herbalist medical sample and hunting prerequisites (V35–V36)

Parent publication: 4caa4af4b1f9e0ac703d18db07426bae95c66abd (V72).
Pinned source-index commit: 566a97aebcbe49c6a49d218d4571119b340d1d66.
Continuation starts at V34 state 433, not a merge of independent campaign branches.

## Produced artifacts
| File | States | Edges | Distinct research | SHA-256 |
|---|---:|---:|---:|---|
| campaign-forward-tree-v35-herbalist-medical-samples.json | 451 | 825 | 197 | c480ff5299f99958fa19f152089e90e53d2cb0e4f985fe4e4760bb6c55c86abe |
| campaign-forward-tree-v36-herbalist-field.json | 453 | 827 | 201 | 960ab4c8d78a75f67f18760e8cdfad73d2324018bf324daa3edbfbef89ba5a3f |
| campaign-herbalist-v36-hunt-supply-candidates.json | — | — | — | 2cca2ccf3a61644e4e8989f0b475287c89570c37fdaafdd196e70947a1cfc153 |

V35 extends V34 by 17 states/actions; V36 extends V35 by two states/actions. Both graph summaries report zero rejected actions. The normal continuation replay checks previous state and menu hashes. These are bounded, non-exhaustive models, not native game certification.

## Actual route: state 433 → 452
- 433 → 443: STR_GNOME initial research and four ordinary repeat-research actions. Each completion selects a conditional free award from the actual pending pool: STR_SHROOM_RED, STR_SHROOM_WHITE, STR_SHROOM_BROWN, STR_SMALL_MEDIPACK, STR_ORE. The research source does not consume the gnome item. No mushroom, ore, or medical item is credited by those free awards.
- 443 → 444: STR_SHROOM_BAG.
- 444 → 445: STR_ELERIUM_115 (one physical item consumed).
- 445 → 446: STR_SKINNING.
- 446 → 447: STR_BASIC_INCENDIARIES (and conditional zero-cost STR_BASIC_INCENDIARIES_ZZZ).
- 447 → 448: manufacture STR_DATA_DISK_B (one STR_DATA_DISK consumed, one analyzed disk produced, 20 modeled manufacturing hours).
- 448 → 449 → 450: analyze disk and select conditional STR_SECFLOWER free award. Disk consumed. No sectflower item credited.
- 450 → 451: STR_MONSTER_HUNT (also completes STR_MEGASCORPION_CORPSE and STR_MEGASCORPION_STING through the modeled automatic queue).
- 451 → 452: STR_UNDERGROUND_HUNTING.

## Implementation
- `medical-samples` and `medical-field` opt-in focus modes define ordered research subgoals. Stages select only actions already present in the ordinary legal candidate menu, and random awards must be present in the pending pool. A blocked stage stops expansion instead of injecting a flag or stock.
- The focused route retains schoolbus-event and geography evidence for prefix replay. Data disk manufacture is an explicit supply target; unrelated old purchase/recipe candidates remain deferred.
- `tools/atlas-v73-hunt-supply-candidates.mjs` compiles candidate supply routes from the exact graph source commit, matching rule hashes, mission scripts, deployments, race/rank mapping, unit armor, explicitly defined corpseGeo, and extraction recipes. It does not mutate the graph or credit any inventory.

## Produced hunt supply candidates (state 452)
| Desired material | Recovery item | Minimum recovery for one recipe batch including unmet sample research | Yield |
|---|---|---:|---:|
| STR_MEGASCORPION_POISON | STR_MEGASCORPION_TERRORIST (live capture unproved) | 1 | 2 |
| STR_MONSTER_EYE | STR_BLOOD_DOG_CORPSE | 2 | 1 |
| STR_MONSTER_EYE | STR_BLOOD_DOG_TERRORIST (live capture unproved) | 2 | 2 |
| STR_MONSTER_EYE | STR_CHUPACABRA_TERRORIST (live capture unproved) | 2 | 2 |
| STR_BIG_BONE | STR_SHAMBLER_CORPSE | 2 | 2 |
| STR_BIG_BONE | STR_SHAMBLER_TERRORIST (live capture unproved) | 2 | 2 |

Two specimens are required where the first research consumes the specimen and one further specimen is needed for manufacturing. Mission generation, transport, victory, actual recovery, and later research/manufacture execution remain unproved. Unconfirmed corpseGeo fallback is excluded. Script eligibility is limited to the modeled research/month conditions, not a guarantee of mission scheduling or location.

## Reproduction
Use Node.js with js-yaml, pinned raw game installation, and fresh output names. Bash:

```bash
common=(--ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --forwardFixedItems=1 --forwardFixedEventFilter=STR_KNOCK_KNOCK_WILLING_SLAVE,STR_SECRET_DOOR_MEDICAL_SUPPLIES,STR_DELINQUENT_SPORTS_BAD,STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT,STR_VOLLEYBALL_MATCH,STR_SCHOOLBUS_EVENT --forwardAllowEventExpansion=1 --forwardManufacture=1 --forwardManufactureFocus=supply --forwardSupplyTargets=STR_FIRST_AID_KIT,STR_MOONSHINE_XXX --forwardFinanceMode=unlimited --forwardDepth=160 --forwardPriorityOnly=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --forwardPreferSupply=0 --forwardConstruction=1 --herbalistGoal=1 --herbalistGeography=1)
node tools/atlas-v54-forward-run.mjs "${common[@]}" --forwardResume=campaign-forward-tree-v34-herbalist-library-built.json --forwardOut=v35-reproduction.json --forwardFocusNodes=433 --forwardNodes=475 --herbalistFocus=medical-samples
node tools/atlas-v54-forward-run.mjs "${common[@]}" --forwardResume=campaign-forward-tree-v35-herbalist-medical-samples.json --forwardOut=v36-reproduction.json --forwardFocusNodes=450 --forwardNodes=480 --herbalistFocus=medical-field
node tools/atlas-v73-hunt-supply-candidates.mjs --graph=campaign-forward-tree-v36-herbalist-field.json --state=452 --out=hunt-supply-reproduction.json
```

## Remaining
At state 452: LIB, schooling 2, medicine, canteen weed, shroom bag, small medipack, sectflower and brown mushroom research are active. Pharmacology still needs alchemy and HEALER_PLUS. Alchemy still needs cuisine, apple, poisoned weapons, big bone, monster eye. Cuisine needs mutant egg; poisoned weapons needs megascorpion poison. MEDI_KIT research still needs alchemy, wine and coconut; wine needs apple. Actual conversion stock deficits are 10 apples, 10 medical kits, 7 additional sectoweed. A single analyzed disk was deliberately spent on sectflower; other free award branches remain deferred. The next stage must model actual hunting recovery and source-backed food/medical acquisitions, rather than treating research discoveries as stock. The current graph depth 155 leaves five actions before the existing cap 160; a longer bounded continuation needs an explicit depth-policy change or another source-checked representation. No conversion, career ledger, funding survival, complete regressions, native game replay or production deployment.
