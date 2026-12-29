# XPZ-C-0001 rev54 — corrected farmer branch proof VM recheck

Status: 4/4 scoped checks passed. The old branch migration evidence remains preserved; corrected replay gives identical history and timeline. No production code, shared ledger, other worker refs, or publication changed.

## Inputs and duplicate exclusion
- main 01b9136bc4235d8a04a375acca15a5b1ef0d057c; gh-pages 28cfd2f026123f4915c057dd7b8726eb11aa221b; A effective identity ba7b60805fe0bb059717d239ad7507fd4175cd45; A forward-fast 279ff24c01ef2186171f51dfbadb65805881e1bc; C parent e5b8910109d38cec88c533bf2f6c164a78ccfffa; B 26feb7083217a0ec87bd1ad8c2f843642c13fa6c; D1 340c4a19d04085fad0c3127c4e5878a2cd5f5838; D2 2ab1d17a1d146c94726fd8e97b292ba565681895. All eight matched last checkpoint at start; five pinned refs unchanged through trial. Main ledger blob 019ca16ba32252f95af0b746d1c9dc8ddee8092c unchanged.
- Prior static closure/audit, browser, cache, MRSHAN and broad search tests were not repeated. Only the farmer branch test affected by realm concern was rerun. Exact A effective-identity tree (not merged forward-fast overlay or final integration); 75 input objects byte-verified. Same witness ID 1a3b122f27b82bd2b4b8, direct:STR_SOLDIER_PEASANT, 17 actions.
- node --check XPZ-C-0001-rev54-branch-proof-realm-recheck.mjs and node --experimental-vm-modules --max-old-space-size=6144 XPZ-C-0001-rev54-branch-proof-realm-recheck.mjs completed. The new test derives from the previous C script, injects host Set/Map with structuredClone, explicitly asserts clone type and value, pins the exact previous candidate, removes the unrelated static audit repetition, and asserts 17 successful actions and the closure row. Full result stored in XPZ-C-0001-rev54-branch-proof-realm-recheck-result.json.

## Actual results
- Realm probe: Set true, Map true, cloned membership true, cloned mapped value 1.
- Normal archive: sourceVerified=true, archiveIntegrityVerified=true, 72 birth rows, 1 admitted archive row.
- False branch-only closure claim without rehash: sourceVerified=true, archiveIntegrityVerified=false, candidate result digest mismatch, 0 archive rows.
- Same false claim with recomputed resultHash: sourceVerified=true, archiveIntegrityVerified=true, 1 admitted archive row. Steps and current/cap hints unchanged.
- Legacy replay succeeded 17/17 and its recomputed branch proof equals original, differs from false claim.
- Current logical replay and visible career result both conditional-replayed, history 17, no failure; complete normal/mutated results and chronological rows identical. STR_CAPTAIN_PUSSY closes STR_CAPTAIN_JACKASS at action 5 (zero-based archive firstClosedAt=4).
- History SHA256 fe151f410832f1090c5728d07af8ad3bc184a30c675f61834fdcae18e2ca3f5b; timeline SHA256 6f9ec43203f75267013c8f0738b34a7dbc7178c5c4939a8940e037bbfff7a379. Both exactly match previous observed output. The corrected realm does not invalidate this scoped finding.

## Boundary and next execution
The archive resultHash is a content checksum, not a semantic proof. A false rehashed archived claim is admitted, but the tested live timeline is reconstructed correctly from the unchanged action ledger. No evidence of a wrong rendered closure; no DOM/browser or full archive certification and no actual-game certification. This does not certify newer integrated inputs.
1. Recheck latest A/main/Pages/C refs and ledger before any new work. If new A integrated candidate is selected, independently verify exact effective input identity, cache rollout, CSS and gate semantics; do not duplicate A implementation.
2. If no new candidate, inspect the supported archive/detail/export consumers of branch proof fields and the semantic validation boundary (source inspection plus focused actual function assertion when necessary); define a source-backed acceptance contract for false rehashed claims and retained pruning proofs. Do not repeat this farmer trial or previous static closure/pruning audit; do not claim absent UI consumers were tested. C owns evidence only, not production fixes.
3. Final single integrated candidate browser certification, 14 entrypoints, gh-pages byte verification and actual game certification remain open. Preserve previous proof migration evidence and this independent correction. Do not alter main, gh-pages, shared ledger or other worker branches.
