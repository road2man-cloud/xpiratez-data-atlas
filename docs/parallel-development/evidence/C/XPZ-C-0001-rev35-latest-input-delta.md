# XPZ-C-0001 attempt 1 — Revision 35 latest main delta (2026-12-07)
Worker C, review_pending. Main bde57fb59b63f308b06310fd1b9cc9f1b8b240ab, old main 28e92941da97d35adf5f0dbdf8b6dbf7e674a465, C pre-evidence 4ebce5bc2617a50186e0c86f084eb2a2b2f685ef, A 1dc9fd58a15e691b9927186f50e49bf9040c1984. Ledger remains rev35 blob d37175e1d942ab453342804a6ae6a157f328ff42. Two main commits changed only direct checkpoint and seed. A/B/D scopes not modified; prior successful benchmarks and candidate tests not repeated.

## Actual independent diagnostic
Windows existing isolated bare Git repository D:/workspace/xpz-c-repro-67f89425.git. New exact script XPZ-C-0001-rev35-latest-input-delta.mjs, blob be583bbbc1e48f9daf62fa5166f894450774f096. Fetched only new pinned commit/objects; node --check and node script passed in 8.629s (includes Git reads). Verifies 26 unique Git blobs and exact producer hash block. No source or production edits.

| Source | Direct checkpoint blob | Seed blob |
|---|---|---|
| A unchanged | a2b534fcefcae84626c7fd4eda1c73944af75ff1 | 6247b26fd7a3f15b8c58d28df415bed588f65b1b |
| Prior main | 71f85d93e0228a9c0f36434e60fc47677962b049 | caa2ce4890ee6d12b2812723d3d5455f5f68cf7f |
| Latest main | 2140a395e8ddfae6d430045b84b185a51a78cc22 | ea427199777c68d207c7ae6fe3e471c39cfb94ab |

All 2110 actions equal across the three direct rows. Latest and prior main incremental checkpoint (including serialized world and chronological history) exactly equal. 1416 research unchanged. Only extensionReplay.cloudAttempts.targets changed between the two main commits. 935 records, 100 changed; tries increased in all 100, decreased in 0, resolved flag changes 0; 100 changed state signatures. Cumulative tries A 11575 -> prior main 11731 -> latest main 11874; +143 since prior main; +299 versus stale A. Pending cascade remains 30. Changed record field counts: tries 100, stateSignature 100, lastBase 2, choiceFrontiers 22, strictErrors 9, reason 1, errors 10, stateTries 13, deadlineStopped 6, strictReason 2. These are historical attempts, not added research or proof of a particular future scheduling count.

Seed: exact rows (463), prefixIndex and all fields outside seedExpansion/careerResearchScan identical. Six leaf differences: BANDIT_ARMOR_P5, BANDIT_ARMOR_P9, CHURCH_ARMOR_P1, CHURCH_ARMOR_P10 supplyAttempts.tries each 1 -> 2; nativeMigrationNext SECTOID_ARMOR_P15 -> SPARTAN_ARMOR_P2; careerResearchScan.section rows -> carryover. No new seed path. Existing research/stock candidate construction comparisons need not be repeated solely due to these metadata changes.

## New acquisitionVersion values
Exact producer block unchanged, 18 hashed paths:
- Latest main: df594ea6dc1bd298b451bdd7e397ff0dd0727e097ed2d4c7fa4e65a0cc0f5d0f (previous 16b023e5de6283211cfc01a5f51edd6abec9ba303d6f4ba58eaabe9691e618f9).
- Hypothetical current A with latest seed/checkpoint: e7444e13cd17b18ec144899bfaa440e9747bb42f05a32b0499ed1048875b7ec6 (prior hypothetical cbbcdc0667128a313fc1f8711ec2732ac653fadfc545dd56b01693f0d48de329).
- Current A source unchanged; historical computed 6b910112ad3ab0396fa4f02cc60d9ee4d915fd1fc2921710110a2b1c7bd3a0e6 remains applicable to those pinned hashed bytes. The direct file is not an acquisitionVersion input.
Metadata-only seed changes invalidate the version hash even when candidate rows/prefixIndex are identical. No measured live stateKey or deployed version; hashes are derived from Git bytes, hypothetical overlay is not an actual integrated commit. No fresh engine replay or gameplay certification.

## Next
A owns canonical baseline reconciliation. Use the latest two main blobs above, not the previously audited Rev35 pair. Preserve 299 additional historical tries versus stale A without falsifying signatures, and retain distinct difficulty/month candidates. The prior identity gate is historical and must not be treated as a valid latest pin; prepare a separate gate on the refreshed candidate with latest direct/seed and reviewed engine/runtime identities. When candidate changes, verify exact source and actual forward-session stateKey, then only missing bounded runtime gates. If main continues advancing, inspect relevant changed fields rather than repeating full historical tests. No main/ledger edits, no production/admission/deployment.
