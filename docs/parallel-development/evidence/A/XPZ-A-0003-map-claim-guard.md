# XPZ-A-0003 map receipt guard — candidate only

Base A c4336f17ceadb92a2c2464d1887e26abf41df3a4; ledger rev36 557b2132f1cb60c41ccbeebd825ebe55a8b48d84. B defect evidence 4da2513cfb68a81a4504f211307bbc8b43c3ef67, C input delta ff263f5005162d98fee4b958568a782d747fbef6. The original A candidate, main, B/C/D branches and production records are not modified. Separate branch worker/a-0003-map-claim-guard.

Implementation: use existing mapSpecimenClaimKey for accepted externalInputs map receipts in forward-core session. Reject repeated key before applying a world step; release only the popped receipt on undo; route restore reconstructs keys by replay. Reject mixed map/facility evidence because facility processing would otherwise bypass map validation. No new source, item, funding or research rule. Scope is forward session only; origin-witness and other callers not changed.

New regression validates first receipt, same key and decoration, rejected state unchanged, failed-source non-reservation, distinct receipt, bounded alternate script, undo, saved-route restore, legacy fixed placement identity and full pinned 2134/1427/month30/difficulty1 route replay. Synthetic fixtures are for engine checks, not game acquisition claims. Old candidate must not be silently rewritten if strict replay fails. CI results pending until confirmed; no final admission or deployment.

Next: inspect CI and artifact before accepting candidate; if strict replay fails, preserve old route and isolate precise conflict. Coordinate C's engine review; test remaining difficulty/month alternatives separately; reconcile latest main direct/seed metadata as a separate step. Broader origin-witness callers and actual gameplay are not certified.
