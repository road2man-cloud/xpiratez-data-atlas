# XPZ-C-0001 — attempt 1 — worker C

- Base: 5df01eb3845c95903b56196302f2b2f6b2ce5e7d
- Branch: worker/c-0001
- Original engine blob: 1cd4b19942f12500b2e052fcea279f6c9a8e9134
- Coordination: A's revision 1, 4fabfc208c4f338eb98ec20d75fca126bc1557fd. Assigned scope only; no shared ledger or main edits.
- Production observation: run 47393193522 in progress (head 09e212a30b3f03fcd67694f0f5c7ea5ab2ad7389); no redundant production run requested.

## Source changes
1. Preserve the existing action failure memo cap of 128. In canonical forward-core.js, actionCount returns snapshots.length-1 in O(1); history allocates snapshots.slice(1).map(...). Skip history above the cap, still call append exactly once, retain the original short-prefix key/rejection/eviction/fallback behavior. No new cached failures or changes to eligibility.
2. Memoize ranking scores only inside a single synchronous sort for script-negative sources, free-award parent sources and options. Stable order, candidate list, secondary tie priority, maxMethods and authoritative append/undo remain unchanged. No persisted state-dependent estimates, no pruning. The cost functions read the unchanged live state; parent costs are bounded integers, so the equivalent sum difference preserves order. No game-rule ID or data modification; synthetic fixture IDs are not actual game IDs.

## Executed isolated check (cloud container, Node v22.16.0)
Network DNS blocked git checkout in this container. The two exact modified function bodies and focused test were copied into an isolated temporary module. Ran:
`node --test --test-name-pattern='ranking|failure memo|microbenchmark' tools/test-parallel-XPZ-C-0001.mjs`

3 passed, 0 failed; the fourth canonical forward session test was not executed. Ranking fixture: 256 distinct candidates + one duplicate reference; 3,446 -> 256 primary score calls; identical stable order and fresh-state rank. Failure fixture: cap at 128, transition to 129, rollback and cache hit restored; equivalent append results and hit count; fallback without actionCount retained. Long-history fixture: 1,500 steps × 3,000 rejected append attempts; copied history rows 4,500,000 -> 0; equal rejections and 0 cache hits. Five alternating sample medians: 25.0513 ms -> 0.1769 ms for the memo/copy microbenchmark ONLY (mock append; not actual game throughput). No full-process peak RSS measurement; allocation row count is not a memory-in-bytes measurement.

## Remaining verification / next action
- Run `node --test tools/test-parallel-XPZ-C-0001.mjs` on the full branch checkout; verify canonical replay test and existing planner regressions against current main before integrating.
- Compare a bounded real-data ALT4 continuation from the identical source/checkpoint and budgets (accepted ordered actions, final state, attempts/visits, time and peak RSS). No real-data performance ratio or new research rows claimed; affected rows not enumerated.
- If any ordering or replay differs, reject this change or isolate the offending callsite. Next prioritize common gate-estimate work within a fixed state/stack after measuring real production profile. Do not invalidate global failure records or inject states.
- A owns integration/status transitions; submit draft PR, no main changes.
