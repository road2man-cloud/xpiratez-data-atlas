# V72 — Herbalist library prerequisite production (V31–V34)

Parent publication: d97ef1fe4b82c6abc0c4ee2841ab2199c87a3287 (V71).
Pinned replacement source-index commit: 566a97aebcbe49c6a49d218d4571119b340d1d66.
V29 original source identity: a7e64ad8b071c557a0194f26e811dcfc460a1b50. V31 retains the explicit migration record. V30 remains an independent broad-search artifact, not a prefix of V31.

## Actual artifacts
| File | States | Edges | Distinct research | Rejected | SHA-256 |
|---|---:|---:|---:|---:|---|
| campaign-forward-tree-v31-herbalist-library.json | 293 | 483 | 180 | 0 | 34551b6b3b581b7afb6995d6f867824c7e84f25ea9e6162f509a86dcf9c3dccc |
| campaign-forward-tree-v32-herbalist-study.json | 356 | 619 | 181 | 32 | 5d4f7e900d87b4fcc7f13677f2a15647b0e9e4489f89a681ce226f262172d443 |
| campaign-forward-tree-v33-herbalist-library-geography.json | 430 | 804 | 185 | 0 | 1111347119147b06524f30395b30da9433967d6a7969856302804c7a590a8a93 |
| campaign-forward-tree-v34-herbalist-library-built.json | 434 | 808 | 187 | 0 | 6d111913d66431c53c784793088b76fd6940ffed2c87122a7ac75892b9a40720 |

V32 and V33 are separate continuations of V31 state 292. V32 documents the old invariant-cascade rejection and is NOT a V33 prefix. V34 extends V33 state 398. All stored historical states of each actual prefix were replayed and hash checked. None of these bounded graphs is exhaustive or native-game-certified.

## Produced route: V34 state 433
Same campaign from V29 state 279, month 5:
1. 279 → 289: STR_REJECT_THE_POWER.
2. 289 → 290: conditional one-time STR_SCHOOLBUS_EVENT (execution 75%, selection weight 100/100); full fixed grant: schoolbus item 1, gnome 7, noblewoman 1, old books 1, school books item 1, longevity serum 3.
3. 290 → 291: STR_OLD_BOOKS research consumes one book.
4. 291 → 292: explicit conditional STR_SILVER_BAR free award; completes STR_OLD_BOOKS.
5. 292 → 296: purchase 26 STR_SC_WIRE under unlimited finance (list price 2,500 each).
6. 296 → 305: STR_SC_WIRE research consumes one.
7. 305 → 319: STR_PERSONAL_LABS.
8. 319 → 339: build personal labs at (5,0), consumes 25 wire; list construction cost 950,000.
9. 339 → 364: finish personal labs after 28 modeled construction days; STUDY added.
10. 364 → 398: research STR_SCHOOL_BOOKS_ITEM, consumes one; lookup STR_SCHOOL_BOOKS completed.
11. 398 → 430: research STR_LIBRARY.
12. 430 → 431: build library at (4,1); list construction cost 1,050,000.
13. 431 → 432: finish library after 18 modeled construction days; LIB added.
14. 432 → 433: STR_SCHOOLING_2 completed.

Nominal purchases and construction cost 2,065,000, not actually debited because of unlimited finance. Two sequential modeled construction waits total 46 days, not a verified campaign calendar.

## Code
- Focus modes library / library-study reduce the previous all-provider goal explosion. They omit unrelated supply routes deliberately; no grant injection.
- Schoolbus source checks pin raw event hash, exact fixed quantities, trigger and one-time RNG parameters. Event script replay uses the existing fixed-bundle action.
- Geographic function evidence is opt-in. Archived OXCE 8.7.1 source (SHA-256 4319b0ee922adf9b97ecdc8984b881a6b351b60ca5f3ea921839fb4c30aa02fb) RuleCountry.cpp and RuleRegion.cpp read provideBaseFunc and forbiddenBaseFunc; Base.cpp combines those and completed facility functions. The two standard rules and all pinned mod files were parsed, hashes checked, 258 country/region rows inspected, and no such fields or refNode accepted. Under this exact source evidence the invariant auto-zero cascade no longer assigns arbitrary missing geographic functions. This does not establish the same absence for additional mods or a different engine/archive.
- Source/evidence compatibility checks in graph continuation and career runner retain opt-in strict replay. Other scenarios keep the old conservative behavior.

## Reproduction
Use the pinned source commit and local hash-checked game rules. Node.js with js-yaml, fresh output names. Common CLI arguments:
```bash
common=(--ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --region=STR_SIBERIA --forwardFixedItems=1 --forwardFixedEventFilter=STR_KNOCK_KNOCK_WILLING_SLAVE,STR_SECRET_DOOR_MEDICAL_SUPPLIES,STR_DELINQUENT_SPORTS_BAD,STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT,STR_VOLLEYBALL_MATCH,STR_SCHOOLBUS_EVENT --forwardAllowEventExpansion=1 --forwardManufacture=1 --forwardManufactureFocus=supply --forwardSupplyTargets=STR_FIRST_AID_KIT,STR_MOONSHINE_XXX --forwardFinanceMode=unlimited --forwardDepth=150 --forwardPriorityOnly=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --forwardConstruction=1 --herbalistGoal=1 --forwardFocusFreeAwards=STR_SILVER_BAR,STR_SCHOOL_BOOKS_ITEM)
node tools/atlas-v54-forward-run.mjs "${common[@]}" --forwardResumeSourceCommit=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --forwardResume=campaign-forward-tree-v29-firefox-medicine.json --forwardOut=v31-reproduction.json --forwardFocusNodes=279 --forwardNodes=350 --forwardPreferSupply=0 --herbalistFocus=library
node tools/atlas-v54-forward-run.mjs "${common[@]}" --forwardResume=campaign-forward-tree-v31-herbalist-library.json --forwardOut=v32-reproduction.json --forwardFocusNodes=292 --forwardNodes=380 --forwardPreferSupply=1 --herbalistFocus=library-study
node tools/atlas-v54-forward-run.mjs "${common[@]}" --forwardResume=campaign-forward-tree-v31-herbalist-library.json --forwardOut=v33-reproduction.json --forwardFocusNodes=292 --forwardNodes=430 --forwardPreferSupply=1 --herbalistFocus=library-study --herbalistGeography=1
node tools/atlas-v54-forward-run.mjs "${common[@]}" --forwardResume=campaign-forward-tree-v33-herbalist-library-geography.json --forwardOut=v34-reproduction.json --forwardFocusNodes=398 --forwardNodes=465 --forwardPreferSupply=0 --herbalistFocus=library-study --herbalistGeography=1
```

## Remaining
State 433 has LIB, SCHOOLING_2, SCHOOL_BOOKS, OLD_BOOKS, SILVER_BAR and existing catgirl recruitment. Missing direct transformation research and stock 10 apples, 10 medikits, 7 additional sectoweed. PHARMACOLOGY, ALCHEMY, SECFLOWER, SHROOM_BROWN and MEDI_KIT research not reached. Next use state 433 with a focused medical/material source route. Contact Reticulans has a separate hybrid branch that must not be combined with the catgirl branch. Still and CPU exist at the original base; do not unnecessarily construct them. Schoolbus RNG and selected free award are conditional. No herbalist conversion or career ledger, native replay, funding survival, complete regressions or production deployment.
