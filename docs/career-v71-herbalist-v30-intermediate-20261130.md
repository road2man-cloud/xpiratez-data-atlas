# V71 / V30 intermediate herbalist continuation

Parent code and replacement pinned data commit: `566a97aebcbe49c6a49d218d4571119b340d1d66`.
Original V29 declared source: `a7e64ad8b071c557a0194f26e811dcfc460a1b50`.

## Produced artifact

- `campaign-forward-tree-v30-herbalist-350.json` (2,011,653 bytes).
- SHA-256: `6602f1d5ca78771e0f5dcd05be7d8a6bcd3ca3639efe5a941cc91c7004de0981`.
- V29 SHA-256: `a6606dcf6ab1fdfb10b6e8cd8d8cd686697f31a5e32504d2b6d686f2e08ac699`.
- 350 states, 555 edges, 206 distinct research IDs, 0 rejected actions, 350 frontier states, no native certification.
- 61 new states and 76 new edges from V29's state 279; 31 additional distinct research IDs.
- All 289 historical states replayed against replacement index with matching source metadata fingerprint, raw source file hashes and state/menu checks. No original graph relabeling or stock injection. Original source commit was unavailable in this checkout; replacement data identity is recorded in sourceRebase. This does not establish identical historical index bytes.
- Zero herbalist-ready states. Closest new states still lack the direct training research, LIB, ten apples, ten medical kits and seven sectoweed.

## Changes

- Explicit forwardResumeSourceCommit opt-in for source-index migration. Requires old identity, matching raw hashes and metadata, and full historical graph replay.
- Stock goal syntax accepts actual indexed non-STR item IDs.
- A 1,200-state attempt hit the time bound without an artifact; a 350-state bounded run produced this intermediate graph.
- The automatic goal compiler expanded to 1,627 research IDs, 41 facilities and 706 stock targets; this is too broad for a targeted herbalist search. Do not interpret unrelated purchases or research as herbalist progression. Next iteration should restrict provider alternatives and use goal-distance scheduling; do not combine different campaign states.

## Reproduction (Node.js)

Use the pinned raw game installation and js-yaml. Use a fresh output name rather than overwriting this artifact.

```sh
node tools/atlas-v54-forward-run.mjs --ref=566a97aebcbe49c6a49d218d4571119b340d1d66 --forwardResumeSourceCommit=a7e64ad8b071c557a0194f26e811dcfc460a1b50 --region=STR_SIBERIA --forwardOut=campaign-forward-tree-v30-herbalist-reproduction.json --forwardResume=campaign-forward-tree-v29-firefox-medicine.json --forwardFixedItems=1 --forwardFixedEventFilter=STR_KNOCK_KNOCK_WILLING_SLAVE,STR_SECRET_DOOR_MEDICAL_SUPPLIES,STR_DELINQUENT_SPORTS_BAD,STR_KNOCK_KNOCK_HYBRID_OF_TWILIGHT,STR_VOLLEYBALL_MATCH --forwardManufacture=1 --forwardManufactureFocus=supply --forwardSupplyTargets=STR_FIRST_AID_KIT,STR_MOONSHINE_XXX --forwardFinanceMode=unlimited --forwardDepth=150 --forwardNodes=350 --forwardFocusNodes=279 --forwardPriorityOnly=1 --forwardBlessings=1 --forwardSchoolEvent=1 --forwardSorceressEvent=1 --forwardMonthScenario=1 --forwardMonthTwoScenario=1 --forwardMonthFiveScenario=1 --forwardPreferSupply=1 --forwardConstruction=1 --forwardFocusFacilities=STR_MESS_HALL --herbalistGoal=1
```

No completed herbalist conversion, career ledger, comparison catalog, game runtime certification, or production site deployment is claimed.
