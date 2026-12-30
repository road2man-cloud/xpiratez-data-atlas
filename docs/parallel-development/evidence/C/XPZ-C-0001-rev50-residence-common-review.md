# XPZ-C-0001 rev50 — B35 residence common-engine review

Status: 10/10 targeted checks passed, including two actual residual-failure reproductions. C review_pending; production unchanged. **Do not stack B's forward-only bounty with the proposed shared bounty.**

## Pins and ownership
- Observed and save-check main e0d0f311850ab71b4f5ec95174541b18a3816632, ledger revision50 blob 9f5b5d534d2ad08f474ae20f85ef278094c6cf2f. C parent f4f0e64aa5db88ceb3dc4be46062d06d7b5c9965; B 46c7d06b9b18536c4d72e919a211efe0e70b841f; A lab/knight integration branch 9af635a2f8d43524f6185448d5fd6da902d032b6.
- A requested independent C review of B's residence projections, two replacements and native bounty evidence. A owns final integration, actual new candidate full replay, space/Mars and admission. B owns its route extension; no A CI47845804521, B's 2131-action witness replay, or completed C browser/checkpoint suites repeated.
- Exact B report docs/parallel-development/evidence/B/XPZ-B-0001-gdx-residence-princess-probe-result.json blob 7b6de4c255e9fb712990fb8ffc92467cb2b8fb12, SHA256 63616d795e0005b4fe7d568e04e1bb3f3ac570f283c5ba3327718887e70d2310. B program 615e6e89c4100fb12a7c2547a50cf8c28e5648d0, report markdown 002ac8fa9b68319d8f0151bcf32ba3655c8a0120. Reconstructed both exact replacement strings on A forward guard 229444f907104e9767b6c16a2f77a59d1f44e639 and matched patched SHA256 bc32b187adeed395bc028e406ba289d12a5602e7280f8f9484c7a17e78cc779e.
- Prior C common origin proposal exact blob 3236dac8e093d8e27f8e482c24dc6f77b5bb888c, source runtime e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b.

## Actual execution
Existing isolated bare workspace D:\workspace\xpz-c-repro-67f89425.git:
`node --check XPZ-C-0001-rev50-residence-common-review.mjs && node --max-old-space-size=4096 XPZ-C-0001-rev50-residence-common-review.mjs`
Exit0, 10 PASS lines, RESULT ok:true. Result JSON directly written by the executed runner. Independently read and verified local raw ruleset files Piratez.rul, Piratez_Factions.rul, Piratez_Planet.rul, Piratez_Mapscripts.rul and five native C++ source files against pinned SHA256; B exact residence/canyon/house/terrain/mapscript excerpts and all five native excerpt slices matched. 17 source/catalog blob pins and raw modern index 270fd95ec03e1c8b64d6d538173afec6f86fb1ed verified. Real original house/book/sword research definitions used; book destroyItem=true, sword destroyItem=false, LIB requirement. Fixture deliberately reduces research rules to four relevant IDs, simplifies STR_GDX_104 as a lab precondition, uses explicit test-only library/month setup; it does **not** establish a valid gameplay path to GDX104/LIB or restore A's full latest witness. Exact B source projections and first four B suffix actions used. All engines evaluated through exact pinned modules and in-memory module substitutions, no working-tree edits.

## Actual residual failures
1. Exact B two replacements + C common origin: forward session correctly rejected month35 duplicate using B35:residence:book and credited one book/one sword. However persisted common world key remained month34.
2. Same combined engine through replayOriginWitness directly: book at month34 plus book at month35 plus victory accepted. Book stock2, sword stock0, mission complete. Common world had two different receipt keys. This reproduces the scope gap rather than alleging B's tested forward witness was wrong.
3. Stacking both B's forward-only bounty replacement and the alternative shared campaign bounty credits sword stock2, even with one valid mission completion. Do not integrate both.

## Scoped alternative
- public/soldiers/modern/specimen-supply.js original blob 09d50354f298399314a1948975908f3ba3ba3820; virtual shared proposal blob 24a4dd4aea710f5053cfe985ef149e1667488972. Add exact residence book predicate (item, fixed placement, terrain, block, stage, initial mission, script); drop month only for this exact identity. Other recurring receipts remain month-scoped. Both C common origin and A forward use the same existing mapSpecimenClaimKey. Key: ["STR_BOOK_OF_SORCERY","GDX_HOUSE","GDX_HOUSE","STR_LOC_GDX_HOUSE","STR_LOC_GDX_CANYON_OF_DEATH","gdxResidenceMission",null].
- public/soldiers/modern/campaign-proof.js original fe6849c5eb7802b8632f236510f6779b066fedb8; virtual shared proposal 98891782f16e3c7723ac2e585fa6f93ccd525268. Scope only exact B35 projection and matching v.o2 metadata/source hash, stage, script, trigger, success research, count1 and catalog sword. Apply bounty to verified trial before commit of completedMissions; reject invalid provenance without returning mutated world. Existing source validation remains. Preserve original A forward guard and C origin proposal, do not apply B's special key or forward bounty a second time. Shared campaign verifier, direct origin replay and forward wrapper now agree on bounty. This is an isolated alternative, not production source replacement or generic bounty engine.

## Results
| Check | Actual |
|---|---|
| Exact B forward plus common origin | pass, book1/sword1 |
| Direct common bypass | reproduced, book2/sword0 |
| Exact shared identity vs unrelated script/terrain | pass |
| Direct cross-month duplicate | denied; stock1 |
| Direct and forward identical world | pass, book1/sword1 |
| Standalone verifyCampaignSequence mission credit | pass, sword1 |
| Book consumes, sword retains | pass, book0/sword1 |
| Export/restore and undo/reappend | pass, exact world and key |
| Invalid bounty count2 | denied, no completion or stock |
| Stack B forward and shared bounty | reproduced, sword2 |

Additional independent negative: victory without claiming book first, then attempting book recovery, rejected by mission source research gates, not the duplicate key. This closes the specific proof gap B disclosed. No actual battle or mission spawn simulated; map recovery and victory remain conditional. Native code verifies staged transition and victory bounty semantics, not a real campaign outcome. No generic projection to other missions/months, no full candidate identity/research coverage, no final admission.

## Next / integration decision
A should review this alternative before residence integration and avoid stacking the two bounty paths. Rebind exact B raw-backed mission/map projections and actual catalog to A's preserved latest 2125/1407/month34 witness; run full replay with chosen exact shared supply, campaign-proof and common origin bytes (and original guarded forward), verify both retained old route and new suffix, no earlier research losses, correct one book/one sword, duplicate/cross-month/post-success rejection, and new actual acquisitionVersion/stateKey. Recompute on final exact sources; updated supply and campaign-proof change dependency/asset-version rollout scope, so refresh prior 42-file overlay plan rather than blindly using it. C can audit projection mismatch/no-projection and source identity/asset graph gaps, or validate final candidate after A's active integration completes; do not duplicate A or B. Remaining five UI entrypoints stay pending. No production/main/ledger edits, no deployment or native gameplay certification.
