# V22 gate-first adaptive research production

Baseline: published V21, 2,843/4,654 topics and 476 independent registered routes. V21 produced two topics after 798 parent attempts; gate-first scheduling therefore targets missing common prerequisites, not only zero-cost leaf topics.

The checked-in research-gate-priority-v22.json is computed directly from the V21 gap pack. It separates positive dependencies, direct unlockers, lookup, free reward and event alternatives, counts distinct direct dependents, and deduplicates graph reach within three hops. Neither all-listed-alternatives nor graph reach proves game necessity or eventual unlock. Item presence and ranked parent scores are hints only.

Queue shares: three shared supported gate targets, three ordinary lab/event/source targets, one other supported target, one deferred unmodeled-item target per round. V11/V12/V16 exact failed parent pairs influence priority but are retried if needed. V22 merges all existing packs through V21, uses the existing adaptive planner, independently replays every accepted route, and reuses accepted children. Deadline is soft between attempts; snapshots are written after each eight accepted routes and final validated completion. No output is counted until publication. The existing V21 pack and main are preserved.

Run: node tools/expand-gate-research-forward-v22.mjs --targets=240 --parents=5 --max-routes=80 --follow-rounds=4 --seconds=420

The actual model scope is conditional registered route replay, not proof that an entire game campaign is guaranteed executable.
