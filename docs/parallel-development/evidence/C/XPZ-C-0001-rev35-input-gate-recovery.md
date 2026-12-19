# XPZ-C-0001 attempt 1 — Rev35 input gate recovery and current-candidate check

Worker C; official review_pending. A alone owns shared ledger/main/integration. Latest ledger revision 35 (blob d37175e1d942ab453342804a6ae6a157f328ff42), main 28e92941da97d35adf5f0dbdf8b6dbf7e674a465, pre-evidence C aa0be2c4e0d680a87d389035f0177331894669ff, A e87b8ae81ac223b583ce013c8ed9a12452ed4e8b. Main last commit is ledger-only. A's difficulty 1–4 conditional 2163/1425 and registry are recorded as verified in rev35; B alternative 2196/1427 month30 is to be preserved. No repeat of A/B/D work, and no new final admission.

## Recovered work
XPZ-C-0001-rev34-integration-input-gate.mjs, exact tested file 4736 bytes, Git blob f526eae9641512ab0acd27d06f237c216c4650ff. Rechecked with git hash-object in isolated bare partial clone D:/workspace/xpz-c-repro-67f89425.git. Previous actual Node syntax test and 8/8 fixtures passed, plus direct stale-candidate exit 2 on bd6d0e3f3d1ef247786efe7b3caf70838abee98e. Those tests were not rerun. The prior source was missing from remote C tree; previous connector saves timed out or were not confirmed. Do not infer an earlier remote commit.

## New verification, exact current candidate
Fetched the current main, C, A commits with depth=1 and filter=blob:none into the existing isolated repository, no shared checkout changes. Git ls-tree confirms current main direct and seed equal the gate's pinned rev34 values. Actual command:
```sh
node XPZ-C-0001-rev34-integration-input-gate.mjs e87b8ae81ac223b583ce013c8ed9a12452ed4e8b
```
Actual stdout:
```json
{"status":"identity-rejected","scope":"exact identity of existing ALT4 canonical baseline; no runtime replay or certification","main":"9b4fdf1779b640990111a1d6b051d3ef7ff4414d","verified":"297c616f42ad342b3d9e1ac196f8b440f16c2435","candidate":"e87b8ae81ac223b583ce013c8ed9a12452ed4e8b","identityPass":false,"checked":16,"mismatches":[{"path":"public/data/soldier-career-normalized-v1-direct.js","expected":"71f85d93e0228a9c0f36434e60fc47677962b049","actual":"a2b534fcefcae84626c7fd4eda1c73944af75ff1"},{"path":"public/soldiers/modern/precomputed-research-seeds-v10.js","expected":"caa2ce4890ee6d12b2812723d3d5455f5f68cf7f","actual":"6247b26fd7a3f15b8c58d28df415bed588f65b1b"}],"actualGameCertified":false,"productionChanged":false}
```
GATE_EXIT=2 observed. 14/16 pinned files match; two stale data files. Prior checkpoint evidence established 156 additional historical attempts in main, not new research/actions. This rejection means old canonical baseline inputs are not yet refreshed, not that A's separate conditional candidates are invalid. Virtual positive fixtures were not an actual refreshed commit. Gate does not cover every transitive file or certify a new route, and is not full runtime verification.

## Next
A owns reconcile of latest main checkpoint and C state-scoped seed identity per rev35. Preserve separate difficulty-specific registered candidates and B month30 alternative; do not overwrite/replace them with the older baseline. If inputs change legitimately, pin a new gate instead of weakening this historical one. A should create/identify the refreshed canonical baseline, retaining history but invalidating stale state-specific failures. C should verify actual refreshed candidate and missing mandatory runtime checks on exact pins only; avoid repeating 14,053/3,123 candidate tests, both Node wrapper reproductions, and prior matrix/registry. Recheck existing CI evidence before new execution. No engine/rule/production changes or deployment here.
