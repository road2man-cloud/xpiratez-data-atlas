# XPZ-C-0001 rev37 — map claim compatibility audit
Status: static recorded-route audit executed successfully; full forward replay and final admission remain pending.

Pins: main d3483003c76219cd04467642ae5c112b07a0af6a; C parent ff263f5005162d98fee4b958568a782d747fbef6; original A c4336f17ceadb92a2c2464d1887e26abf41df3a4; A isolated guard 1c81ceba9ffa68d7b9817526420e62490188fd66. Ledger rev37 blob 9610eeac3ef1386202fb9f3e9fc9c04f02143282. B defect evidence 4da2513cfb68a81a4504f211307bbc8b43c3ef67: second identical trophy claim advanced 551 to 552, then undone. A guard CI 47729182713 (12/12, 2134/1427 month30 difficulty1, 20 distinct map claims) is recorded in ledger, not rerun by C.

Command in isolated bare repository D:\workspace\xpz-c-repro-67f89425.git:
`node --check XPZ-C-0001-rev37-map-claim-compatibility.mjs; node XPZ-C-0001-rev37-map-claim-compatibility.mjs`
Both commands returned successfully and emitted the JSON result. The audit imports the exact specimen-supply blob as a Node ESM data URL and checks the forward guard source anchors. Five exact Git blobs verified by computing Git object SHA1 from actual bytes:
- direct 2140a395e8ddfae6d430045b84b185a51a78cc22
- seed ea427199777c68d207c7ae6fe3e471c39cfb94ab
- registered 1ab5cece900a6a609072aae6b2387caa1133fb0b
- specimen-supply 09d50354f298399314a1948975908f3ba3ba3820
- forward-core 229444f907104e9767b6c16a2f77a59d1f44e639

| Input | Action arrays | Actions | Map claims | Distinct | Duplicate | Mixed map/facility | Malformed item/month |
|---|---:|---:|---:|---:|---:|---:|---:|
| ALT4 direct | 1 | 2110 | 19 | 19 | 0 | 0 | 0 |
| Seed rows | 463 | 38531 | 0 | 0 | 0 | 0 | 0 |
| Registered JSON typed-action arrays | 288 | 56282 | 0 | 0 | 0 | 0 | 0 |
| Total | 752 | 96923 | 19 | 19 | 0 | 0 | 0 |

Direct claim placements: deploymentItemSet 2, deploymentLiveCapture 15, randomOnBlock 2; recurring groups with distinct month keys 0. No legacy key collision or new mixed-evidence rejection detected. Seed and registered arrays have no map claims, so their absence of collisions is not evidence of map validation. Counts cover arrays identified by the script; not unique certified routes or the entire generated catalog. No direct forward-session replay, stateKey calculation, rule admission, or actual game certification was performed. No production source changed.

Next: A owns guard integration and main/seed reconciliation. C should audit additional saved difficulty/month candidates or non-forward origin-witness callers not already covered by A, using exact candidate hashes and existing CI evidence; if a source changes, recalculate relevant compatibility. After A refreshes the guard candidate, calculate actual acquisitionVersion/stateKey from the real replayed session; don't repeat this exact static audit unless input or key semantics change. Preserve all existing candidates; no main/ledger writes or deployment. C remains review_pending.
