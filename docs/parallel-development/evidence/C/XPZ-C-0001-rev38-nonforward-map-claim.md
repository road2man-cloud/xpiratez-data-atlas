# XPZ-C-0001 rev38 — non-forward map receipt gap
Status: reproduced actual common replay API gap; A guard works in forward session. Production change not attempted.

Latest main bbc579217dd117fb3a30b9a4c4247d70464b960b; ledger revision 38 blob 0e3b6d63c06aad4a6ea6f450f37fcb22acc080d7; C parent aff187b4c1a0782d6eeaf193ed6fb42e07612d12; original A c4336f17ceadb92a2c2464d1887e26abf41df3a4; A isolated guard ref 1c81ceba9ffa68d7b9817526420e62490188fd66. Ledger records A latest-input CI 47729661272 8/8 passed, +299 historical tries and canonical/guarded pupil live state identities; not independently rerun by C. A previous guard CI 47729182713 also not repeated. C prior 752 arrays/96923 actions static audit unchanged and not repeated.

Executed in existing isolated bare repository D:\workspace\xpz-c-repro-67f89425.git:
`node --check XPZ-C-0001-rev38-nonforward-map-claim.mjs && node XPZ-C-0001-rev38-nonforward-map-claim.mjs`
Successful exit/JSON, status confirmed-nonforward-gap. No fake source implementation: Node registerHooks resolves exact source modules from pinned Git tree, verifies each module's Git SHA1 against bytes before executing, preserves relative import URLs and queries. Fixture derived from A test structure, synthetic item and mission IDs; not actual game acquisition proof.

| Same claim identity case | applyOriginWitnessStep second | replayOriginWitness stock | newForwardSession second | guarded stock |
|---|---|---:|---|---:|
| exact recurring duplicate | accepted | 2 | rejected | 1 |
| irrelevant deployment terrain/block decoration | accepted | 2 | rejected | 1 |
| bounded alternate script | accepted | 2 | rejected | 1 |
| legacy fixed implicit vs explicit placement | accepted | 4 | rejected | 2 |

All four paired cases use actual mapSpecimenClaimKey equality; actual source validation succeeds on first receipt. Three additional controls passed: distinct claims allowed, wrong deployment row rejected at index 0, single claim accepted. Original input and first-result world unchanged by cloned subsequent world. In scoped grep of route-finder, comparison-main, structural-routes-v175, route-birth-screen-frontier, origin-witness, logical-research-route, only origin-witness definitions and internal call matched direct call pattern. No claim about comprehensive caller enumeration. The gap is in the exported common API, not proof of any existing accepted production row exploiting it.

Verified source modules (16):
- public/soldiers/modern/origin-witness.js ec0c405197f3ecdf476c0b046d04297541a4ef43
- public/soldiers/modern/facility-capability.js dad53074154406139ce4c50f10885ff06eee7f4d
- public/soldiers/modern/specimen-supply.js 09d50354f298399314a1948975908f3ba3ba3820
- public/soldiers/modern/campaign-proof.js fe6849c5eb7802b8632f236510f6779b066fedb8
- public/soldiers/modern/event-chronology.js 5991b424aaa673e016cfae554d07ff4fd61207b4
- public/soldiers/modern/auto-zero-cascade.js f77b75ef1966a929bb528b3a7adbe8ecdb6989bc
- public/soldiers/modern/eligibility.js 6a65d6af0fece6c8c162c3dde0b5a2605f24b4bc
- public/soldiers/modern/research-training-locks.js ec61740b0ea2e3fac05efff9796ae328c2ccf7c2
- public/research-methods-v173.js 60ef9f8577cbc082792aff9077ce2bf8b72b023a
- public/soldiers/modern/research-method-choice-v174.js 2d34a75c592bd16acb82b5b4e51504fa3c5f6ea1
- public/soldiers/modern/origin-campaign-context.js 6d9dc8c05ebf2bdae6bcd213260778028a1c32e8
- public/soldiers/modern/item-only-event.js fb087565c3620f78e597c61c772e563820966ea7
- public/research-v2/forward/forward-core.js 229444f907104e9767b6c16a2f77a59d1f44e639
- public/research-v2/forward/item-reward-replay.mjs 89361edd2fcedf1627da473719b6e9f06b3902dd
- public/soldiers/modern/start-geography.mjs 890748bb27001bad2063c11eeb5831525d9bd2a7
- public/soldiers/modern/career-context-step.js c97aa665bd4c5d69220310f364f497d9a88fe3a7

Cause: forward-core owns session-local mapClaims set; origin-witness applyOriginWitnessStep clones input and validates individual source evidence but has no claim history; replayOriginWitness directly calls it for every step. A guard is effective within its stated scope. Common guard design must preserve existing claim semantics, accepted-only registration, undo/restore and birthCache isolation; assess stateKey/acquisitionVersion and old record compatibility if world schema changes. Do not blindly add a second divergent claim key implementation.

Next: report to A; trace concrete non-forward consumers beyond scoped grep; test a shared guard in a separate isolated candidate only after scope coordination (A owns integration, B owns specimen-supply). Acceptance: all four duplicate pairs rejected without mutation, distinct/invalid/single controls preserved, recurring legitimate month changes permitted where indexed, failed claim not reserved, mixed facility/map evidence rejected consistently, birth-cache prefix retains prior claim identity, forward undo/restore still correct, known accepted routes unchanged or explicitly quarantined with reason. Do not repeat unchanged A CI or C static audit. Additional difficulty/month saved candidates still require guard compatibility review. No main/ledger edits, final admission, full live game replay, or deployment. C remains review_pending.
