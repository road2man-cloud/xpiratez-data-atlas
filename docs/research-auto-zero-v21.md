# V21: complete OXCE auto-zero dependency production

V20 published 3 routes / 3 new topics from 120 targets, with 117 budget-limited no-path outcomes. Many AUTO_ZERO targets have multiple AND dependencies. V20 tried one source/dependency at a time and did not complete the whole dependency set.

V21 does not fabricate a direct research action for cost-zero topics. It models the OXCE auto-zero queue:
- when `requires` exists, all protected guards and a direct unlock source must be completed;
- otherwise, all declared dependencies OR one direct unlocker can trigger the topic;
- if neither exists, a real positive-cost completion is required to trigger the automatic queue;
- same-base item and facility-function gates are prepared through the existing resource planner;
- only the existing campaign verifier's zero-cascade can add the target.

The V21 producer merges the full V20 library, prioritizes V20 misses under a new dependency solver, independently replays every accepted route, and publishes a separate reward-expansions-v21.json plus matching research-gaps-v21.json. No V20/V17 data is overwritten. Search budget: 160 targets, five parents, 60 routes, 420 seconds. A budget stop is not an impossibility verdict.

## V21.1 production repair and workload prioritization
Fix the missing mergeTargetExtensions import that stopped run 46302479597 after all 57 tests passed. The new worklist is generated directly from the published V20 gap pack and groups distinct zero-topic dependents per gate, marking globally unobserved gates separately from parent-active conditions. The producer uses this worklist to prefer supported/no-item candidates and high-leverage chains, diversifies parent signatures, and includes protected zero topics. It executes actual ready candidate actions before costly recursion and explicitly handles source-specific protected triggers, bounds route count and checks the deadline within recursive attempts. The worklist is not a research witness. New integration tests exercise AND and protected completion chains through the existing replay engine. Source data and prior route packs are preserved.
