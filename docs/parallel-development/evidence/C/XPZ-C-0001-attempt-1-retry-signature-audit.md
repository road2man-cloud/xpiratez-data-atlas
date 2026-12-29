# XPZ-C-0001 attempt 1 — retry signature audit on actual saved ALT4 data

Worker C; ledger revision 14; PR #170; prior branch head 34f6025fe71a556f6d5e41adeca3b3a5ce99bef5. Read-only analysis of optimization integration risk, not a new assignment. Issue #178 remains open and unanswered. No engine, producer, workflow or shared ledger modifications; no production execution.

## Exact input
Pinned source 2ac2d080b94cd6bbc844c9af7da2eaf1e3adea68.
- public/data/soldier-career-normalized-v1-direct.js, blob e8d7bf731baca63dcb54f453c5fab15726784efd.
- .github/workflows/produce-soldier-chronology.yml, blob 89c1bd6a47f9185f9a7d83590fb6144cc28ef690.
- main / optimized planner blobs 1cd4b19942f12500b2e052fcea279f6c9a8e9134 / 7eb6d075a6a009b800f5ab38906b4ea42dd2c9a7.
- Row alternating:ALT4:b63e0cffb56548483eda69220692c522d8ca197a9368091a76aa5a85530adf46:0. Checkpoint source metadata a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e.

## Measured saved-data audit
2108 actions (checkpoint count agrees); cloudAttempts.baseActions 2108. 935 target records, sum of historical tries 11410; 703 records not targetResolved with 8915 tries; 232 marked targetResolved (historical record flags, not newly certified rows). Exactly 54 records lastBase=2108, all unresolved, one shared recorded signature f80b5a0849917fe5691dde397f190dc1c5def48df3342f5b96e62321c0478572; 4 have stateTries>=2 and 5 have deadlineStopped. Historical tries must not be treated as identical-state duplicates.

Executed the exact choiceFrontier/nextBias/triedCombinations and exhaustedState function bodies extracted from the pinned workflow in internal V8. SHA256 adapter checked against standard empty-string and abc vectors. Evaluate each of the 54 stored records using its saved targetCount and common recorded signature, then a distinct counterfactual signature. Results: exhaustedState true 25 -> 0; non-null nextBias across strict/map lanes 51 -> 0. All 54 strict lanes and 53 map lanes at this base have lastScope and stored combinations. Example exhausted record IDs STR_ZAN_01, STR_AQUATOID_MEDIC, STR_BANDIT_GHOUL_SCI, STR_GUILD_NAVIGATOR, STR_GUILD_SHIP_OFFICER, STR_MAIDEN_VICTIM, STR_MARSEC_TROOPER, STR_STAR_GOD_PUBLIC_ENEMY, STR_TEC_110, STR_WIZ_081. The changed signature is intentionally a counterfactual, not a measured post-deployment signature.

## Integration implication and next gate
The real producer includes on-disk logical-research-route.js bytes in acquisitionVersion (workflow line 315), then includes that version in stateKey (line 319). The A/B harness overrides the imported planner in memory while the disk source stays pinned. That is appropriate for an algorithm-only matched comparison, but does not measure the first-run cost of a real planner-file replacement. After a real engine change the version-dependent old state signatures should normally become invalid even if the game state is unchanged. The exact saved-record test demonstrates loss of old exhausted-state exclusions and old bias reuse when signatures differ, not that all 54 will be scheduled or repeated. Other admission filters and current state still apply. Production guardedSession spreads session, retaining its actionCount method, and passes trustedForwardSession:true; the memo optimization is reachable in this adapter by static inspection.

A should keep the existing matched A/B gate, and after its pass separately assess the first-run cold attempt-frontier cost on an authorized isolated checkout with optimized planner bytes on disk; use actual engine/state signatures and log first-run versus steady-state counters. Do not preserve old signatures by force or merge/prune alternative histories without proof. C does not edit producer scope or activate workflow without reservation.

## Verification boundaries
Actual source data parsed and exact isolated frontier functions executed; no complete 2108-action forward replay, no full planner timing or RSS, no actual deployment signature calculated. DNS blocked git ls-remote in isolated container (exit 128). No original raw rule data consulted; no game rule modified or affected row certified. New certified research, builds, deployments, and ALT4 action extensions: 0. Next: A's Issue #178 decision and actual matched A/B run. Preserve this separate integration-risk evidence without repeating readiness work.
