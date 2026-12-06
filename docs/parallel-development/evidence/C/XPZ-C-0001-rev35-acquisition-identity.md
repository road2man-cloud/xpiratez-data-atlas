# XPZ-C-0001 attempt 1 — Rev35 exact acquisition identity audit

Worker C, review_pending; A owns shared ledger/main/integration. Latest checked main 28e92941da97d35adf5f0dbdf8b6dbf7e674a465 (ledger revision 35), C pre-evidence 08e3c86231df2242211757dab4159f3cb06555e0, A 1dc9fd58a15e691b9927186f50e49bf9040c1984. No repeated candidate-generation tests, frontier transition tests, prior physical replacement benchmark or A/B/D production. Existing A successful runtime CI source 297c616f42ad342b3d9e1ac196f8b440f16c2435 remains historical.

## Actual execution
Isolated bare partial Git repository D:/workspace/xpz-c-repro-67f89425.git; script XPZ-C-0001-rev35-acquisition-identity.mjs, tested Git blob 0076cde1a354b8274bb052034573f44ea6bf84a0. node --check passed; node XPZ-C-0001-rev35-acquisition-identity.mjs passed (real 4.996 s, includes Git reads). The script extracts and executes the exact acquisitionVersion block from each pinned producer (same block in all three commits), verifies each Git blob SHA-1, independently recomputes the ordered SHA-256, and compares both calculations. 18 input paths, 23 distinct blobs, 24382722 bytes verified. Metadata a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e derived from the actual shared index.
Preflight found 15 missing blobs. First explicit fetch used blob:none and failed (bad revision, missing objects); corrected fetch with --no-filter completed. No production checkout modification, no production computation.

## Actual version digests
| Variant | acquisitionVersion | Scope |
|---|---|---|
| main | 16b023e5de6283211cfc01a5f51edd6abec9ba303d6f4ba58eaabe9691e618f9 | actual committed inputs |
| prior A runtime CI | 6b910112ad3ab0396fa4f02cc60d9ee4d915fd1fc2921710110a2b1c7bd3a0e6 | actual committed inputs |
| current A | 6b910112ad3ab0396fa4f02cc60d9ee4d915fd1fc2921710110a2b1c7bd3a0e6 | actual committed inputs |
| A + main direct checkpoint only | 6b910112ad3ab0396fa4f02cc60d9ee4d915fd1fc2921710110a2b1c7bd3a0e6 | hypothetical |
| A + main seed only | cbbcdc0667128a313fc1f8711ec2732ac653fadfc545dd56b01693f0d48de329 | hypothetical |
| A + main direct and seed | cbbcdc0667128a313fc1f8711ec2732ac653fadfc545dd56b01693f0d48de329 | hypothetical |
| main + C planner only | 109aa556cd7165e423209fc6dead52f34bc79675d0be3747a794103b07a172fe | hypothetical |
| main + A producer only | b91541507e08adab852fe99d3bf98d595b6da11173373ca34f1d4147b9cbc5ad | hypothetical |

## Five changed hashed inputs
- .github/workflows/produce-soldier-chronology.yml: 89c1bd6a47f9185f9a7d83590fb6144cc28ef690 -> f55199fb6fa50b7fcb317aa95cd28ad61bd91b83
- public/db-runtime.js: 261d3b4cc2c368590d428d691b14da043372bfcf -> ddb120b0c7def5a639116e9c085799013ae7a819
- public/soldiers/modern/logical-research-route.js: 1cd4b19942f12500b2e052fcea279f6c9a8e9134 -> 7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7
- public/soldiers/modern/specimen-supply.js: 6f2ae904beb24ee695dd019720046d6cd178c873 -> 09d50354f298399314a1948975908f3ba3ba3820
- public/soldiers/modern/precomputed-research-seeds-v10.js: caa2ce4890ee6d12b2812723d3d5455f5f68cf7f -> 6247b26fd7a3f15b8c58d28df415bed588f65b1b

The other 13 hashed paths match. The direct checkpoint is deliberately outside acquisitionVersion: A direct a2b534fcefcae84626c7fd4eda1c73944af75ff1 versus main 71f85d93e0228a9c0f36434e60fc47677962b049. A unchanged version compared with historical runtime CI does not prove all runtime dependencies are unchanged. Exact checkpoint/action/receipt and live world state still matter for stateKey. SHA version is computed from Git blob bytes (LF checkout assumption; not independently measured running deployment). This test did not reconstruct live world, calculate actual stateKey, launch any planner, or certify a new route. The virtual overlays are not real integrated commits.

## Next
A owns reconciliation of the latest canonical checkpoint and seed, preserving separate difficulty and month candidates. Refresh the candidate on exact reviewed pins; do not weaken the historical identity gate. C should first compare input hashes and existing CI evidence, then use the actual forward session/world and current producer stateKey to measure matching saved signatures and run only missing bounded runtime checks on refreshed inputs. Do not relabel stale records or attribute all invalidation to C planner: producer, runtime, specimen supply and seed also differ. No duplicate A early-pupil or B/D acquisition work. No changes to public engine, game rules, shared ledger, main, production or deployment. Actual game certification false.
