# XPZ-C-0001 attempt 1 / ledger revision 34: independent stock-prefix Node reproduction
Date: 2026-12-07 KST. Worker C; official status review_pending. A alone owns ledger and integration.
 
## Baseline and non-duplication
Main 9b4fdf1779b640990111a1d6b051d3ef7ff4414d; C pre-evidence 0360f90d9808d4ea46540f1b85edb61b2cb8ea13; A combined candidate 8b0a94a51ad221eb2451d17dccd110a12db9eb42. All unchanged from previous turn. Existing checkpoint Node test already passed, not repeated. Previous stock wrapper timeout recorded in XPZ-C-0001-rev34-node-reproduction.md. This is a new independent execution of the previously incomplete wrapper, not new candidate production.
 
## Preflight and timeout diagnosis
Read Windows process list for node.exe, git.exe and bash.exe with command lines matching xpz-c-repro-67f89425, input-type=module or 77c4b59f. Only the two bash processes performing the current diagnostic matched; no previous matching test process was observed. This is a targeted snapshot, not proof about all possible processes.
Existing isolated bare shallow partial clone D:/workspace/xpz-c-repro-67f89425.git (HEAD 67f894252c79fd31fd478f4fa2a912697f9953b6) was reused. Existing working checkout untouched. With GIT_NO_LAZY_FETCH=1, git cat-file -s confirmed all seven pinned blobs:
 
| Input | Git blob | Bytes |
|---|---|---:|
| Planner | 7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7 | 281470 |
| Historical A seed | 6247b26fd7a3f15b8c58d28df415bed588f65b1b | 4186261 |
| Main seed | caa2ce4890ee6d12b2812723d3d5455f5f68cf7f | 4186253 |
| Priority prefixes | 010a98af9a0e5726641b87a3aceeb01bb0c624ed | 5486 |
| Specimen supply | 09d50354f298399314a1948975908f3ba3ba3820 | 17401 |
| Campaign proof | fe6849c5eb7802b8632f236510f6779b066fedb8 | 32300 |
| Raw index | 270fd95ec03e1c8b64d6d538173afec6f86fb1ed | 11675734 |
 
Total 20384905 uncompressed blob bytes; object store 985 packed objects, 15 packs, size-pack 4541 KiB. Historical A source pin 77c4b59f6a2839c7c95e198174ea0aca6b398a8e. Git 2.45.1.windows.1 and Node v24.16.0 previously confirmed on this host. No new data acquisition required. Previous timeout cause cannot be determined retrospectively: cached execution took 39.528 s, close to prior 45 s limit; lazy fetch and/or runtime overhead may have contributed. No exact attribution or speed improvement claim.
 
## Actual command and result
Unmodified remote script blob 1acf8e72b8924a7192057fc05e306dd9690cc6ea, pinned C commit 67f894252c79fd31fd478f4fa2a912697f9953b6. Bounded 90 s command timeout, no production run:
```sh
set -eo pipefail
cd 'D:/workspace/xpz-c-repro-67f89425.git'
export GIT_NO_LAZY_FETCH=1
f='67f894252c79fd31fd478f4fa2a912697f9953b6:docs/parallel-development/evidence/C/XPZ-C-0001-rev34-stock-prefix.mjs'
git rev-parse "$f"
time git show "$f" | node --input-type=module
echo STOCK_NODE_REPRO_EXIT_0
```
Actual stdout:
```json
{"status":"pass","scope":"exact extracted stock-prefix function and dependencies on pinned raw index; not full runtime replay","rows":495,"ids":1041,"results":[{"label":"default","checks":1041,"nonempty":86,"candidates":201,"types":{"collectItemReward":114,"purchaseSpecimen":40,"manufacture":47}},{"label":"filtered-diverse","checks":1041,"nonempty":22,"candidates":22,"types":{"collectItemReward":22}},{"label":"map-diverse","checks":1041,"nonempty":86,"candidates":201,"types":{"collectItemReward":113,"purchaseSpecimen":40,"manufacture":48}}],"comparisons":3123,"differences":0,"negative":["wrong metadata","absent item","zero maxActions","reject all candidates"],"probe":"CIVILIAN_YOUNG_UBER","mapWitness":{"item":"STR_ACADEMY_CORPSE","terrain":"CATACOMBS","block":"CATACOMBS_15","deployment":"STR_LOC_CATACOMBS_COIN_HUNT","mission":"STR_LOC_CATACOMBS_COIN_HUNT","script":"CatacombsCoinHunt","placement":"randomOnBlock","month":0},"mapPositive":1,"mapChecks":["map disabled","unindexed script","mixed funds","mixed items","missing assumption"],"actualGameCertified":false,"production":false}
```
real 0m39.528s; user 0m0.000s; sys 0m0.062s; STOCK_NODE_REPRO_EXIT_0 observed. Script asserts full JSON equality with stored expectations. 3123 comparisons / zero differences; 9 negative checks and one positive map fixture passed. 424 setting-specific candidates are not 424 unique routes. Actual game acquisition not proved by synthetic map fixture. No newly admitted/certified rows. This resolves the previously incomplete stock Node wrapper. No source/rule/production/main/ledger/CI/publication changes.
 
## Next / coordinator handoff
Both revision-34 independent Node wrappers have passed. Do not repeat them on unchanged pins. A must refresh combined candidate retaining latest main direct checkpoint and seed (156 extra historical attempts over 100 targets; preserve new state-scoped invalidation). Existing A candidate 8b0a94a5 is unchanged. Before mandatory integrated replay, compare exact source/data identities and inspect whether A already ran the relevant gate. Run only missing full-runtime checks on refreshed pins (ordered actions, final state, soldier state, historical and state-scoped attempt state); use bounded approved execution, not large local production. If A has not refreshed, C may inspect prior gate artifacts and source identity or report explicit dependency rather than repeat completed tests. A alone updates ledger, integrates and publishes. C stays review_pending.
