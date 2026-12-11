# XPZ-C-0001 attempt 1 / revision 34: independent Node reproduction
Date: 2026-12-07 KST. Worker C; official status review_pending. A alone owns ledger and integration.
 
## Pinned sources
- Main: 9b4fdf1779b640990111a1d6b051d3ef7ff4414d
- C pre-evidence head: 67f894252c79fd31fd478f4fa2a912697f9953b6
- A combined candidate: 8b0a94a51ad221eb2451d17dccd110a12db9eb42
- Script: XPZ-C-0001-rev34-checkpoint-attempt-delta.mjs, blob 6d92bdc6a50170b095c1edcde0984fd63a741654.
- Pinned input blobs: main direct 71f85d93e0228a9c0f36434e60fc47677962b049, candidate direct a2b534fcefcae84626c7fd4eda1c73944af75ff1, main workflow 89c1bd6a47f9185f9a7d83590fb6144cc28ef690. Script checks each Git blob and exact expected result.
- Row ID: alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0.
 
## Actual independent execution
Windows Git 2.45.1.windows.1, Node v24.16.0. Existing checkout D:/xpiratez-data-atlas left unchanged. Created isolated bare shallow partial clone D:/workspace/xpz-c-repro-67f89425.git (filter=blob:none, depth=1, no checkout, no tags); fetched pinned main and A commits only, with lazy blob retrieval. No shared ledger, main, game rule, production or publication writes.
From the isolated bare repo:
```sh
set -eo pipefail
f='67f894252c79fd31fd478f4fa2a912697f9953b6:docs/parallel-development/evidence/C/XPZ-C-0001-rev34-checkpoint-attempt-delta.mjs'
git rev-parse "$f"
time git show "$f" | node --input-type=module
echo NODE_REPRO_EXIT_0
```
Actual stdout:
```json
{"status":"pass","rowKey":"alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0","actions":2110,"headerEqual":true,"changedFields":["extensionReplay"],"diffPoints":2757,"groups":{"extensionReplay.cloudAttempts":2757},"cloud":{"baseActions":[2110,2110],"targets":[935,935],"changed":100,"added":0,"removed":0,"commonTriesIncreased":100,"commonTriesDecreased":0,"totalTries":[11575,11731],"commonStateSignatureChanged":100,"otherChangedFields":["rootAnalysis"],"probe":{"id":"STR_DOCTOR_X_KNIGHT_60","tries":[124,126],"stateTries":[1,2]}},"sourceChecks":{"latestCounter":2,"oldRecordAtLatestState":0,"freshRecoveryPreserved":true,"sameStateCountersPreserved":true,"unknownStateCounterZero":true,"seedAndPlannerHashed":true},"actualGameCertified":false,"productionChanged":false}
```
Exit marker NODE_REPRO_EXIT_0 observed; real 7.290 s including Git object retrieval, not planner benchmark. Exact stored expected result matched. This closes the previously unexecuted Node wrapper for the checkpoint test only. The script executes extracted workflow blocks on pinned data, not full engine/game replay.
 
## Additional incomplete independent stock test
Fetched historical A commit 77c4b59f6a2839c7c95e198174ea0aca6b398a8e into isolated bare repo; verified stock script blob 1acf8e72b8924a7192057fc05e306dd9690cc6ea at C head. Attempted the exact script via git show piped to node --input-type=module; DevSpace reported command timed out after 45 seconds. No result JSON or success marker. Cannot tell whether Git lazy fetching or Node computation caused timeout; termination not independently confirmed. Do not count stock wrapper as pass, do not immediately repeat unknown execution, and do not kill unrelated processes. Historical JS-isolate candidate comparisons remain separate evidence.
 
## Next / acceptance
- A must refresh combined candidate preserving main direct checkpoint AND current seed; 156 additional historical tries across 100 targets are at risk if stale checkpoint wins. Maintain state-specific invalidation of failed lanes. A owns this change; C does not duplicate A rank04 or B/D work.
- Check stock attempt process/result and relevant inputs before any bounded retry; only if not running, separate blob acquisition from execution to diagnose timeout. Prefer cloud CI if approved; no large local production computation.
- Once refreshed candidate exists, verify exact checkpoint, seed, and planner identity, then execute mandatory full integrated replay once on refreshed pins; compare action order, final state, soldier and attempt state. No repeat historical benchmark or already accepted gates unless inputs changed. No new certified/admitted rows or deployment.
