# V18 tactical specimen source preparation
Independent branch; do not cancel V17 production. Baseline gap pack: V16, 2,822/4,654 discoveries, 1,832 remaining. The target inventory groups all missing research topics that explicitly require items, including free/auto/event categories. It validates v.o2 source hashes of the item and research indexes against the repository manifest. It retains missing mod IDs and source-rule discrepancies rather than silently fixing them.

Run the target inventory without raw sources:

```sh
node --test tools/test-vo2-specimen-evidence.mjs
node tools/build-vo2-specimen-evidence.mjs
```

For actual tactical evidence, use an authorized verified v.o2 source directory (do not publish original rules or replace legacy indexes):

```sh
npm ci
node tools/build-vo2-specimen-evidence.mjs --source=/verified/Piratez --evidence-out=build/research-forward/tactical-specimen-evidence-v18.json
```

The raw mode verifies every manifest file and rejects additional untracked .rul files before parsing. It extracts explicit unit equipment, corpse references, unit/item ID equality, deployment item sets, explicit race-rank or custom-unit rows, direct site/UFO links, and literal mission-script conditions. The mod-only scope excludes engine defaults, vanilla base and optional overrides. An ID match is not proof of capture; equipment and corpse refs are not proof of recoverable geoscape stock; a deployment row is not proof of a spawned enemy. All records are CANDIDATE_ONLY. Unresolved race links stay unresolved. The index does not yet authorize any resource action or register a new route. Raw source is absent from GitHub; real tactical extraction and campaign replay remain pending until source access and recovery semantics are proven. The CI produces only the real target inventory from published v.o2 data and existing V16 gaps. After V17 finishes, rebase/merge the isolated source changes and rerun the inventory with --gaps=public/research-v2/forward/research-gaps-v17.json. Never merge old and new independent campaign states.
