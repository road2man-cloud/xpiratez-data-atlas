# XPZ-C-0001 rev42 — actual ALT4 replay under common map claim proposal

Status: actual 2110-action forward replay PASS using the unchanged rev40 virtual proposal, latest direct and seed bytes, and pinned A runtime. No production integration.

## Pins / nonduplication
- main 5ed6e15c88f3d890e908ffb16aca079cfe431e8f, ledger revision 42 blob e42647f102225fa9eab740c9c6e249eee91f9192.
- C parent fecb6fe9424e35d8f864526cc89ed80c79d652e9; existing proposal origin-witness blob 3236dac8e093d8e27f8e482c24dc6f77b5bb888c.
- A runtime base e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b. Overlay latest main direct 6d30b4a4bbacb5c06d3b6226ce26136eb4ccb89c and seed d3e0e001e9ea2ead5fe92a8847875b93d8b9146d.
- A Embrace reconciliation 8971f1a10458b94e9051959b2dedd334c705f23f; B 258cb84bdac828db94ffe54140892a0c5ce18cb2. A retains Reject 2137/1429 and Embrace 2044/1371 separately. No A/B/D production or prior unchanged CI repeated.

## Execution
In existing isolated bare repository D:\workspace\xpz-c-repro-67f89425.git, Node v24.16.0:
`node --check XPZ-C-0001-rev42-alt4-common-guard-replay.mjs && node --max-old-space-size=4096 XPZ-C-0001-rev42-alt4-common-guard-replay.mjs`

Actual tool return succeeded, emitting INPUT, RUNTIME, REPLAY 500/1000/1500/2000 and RESULT with schema XPZ_C_REV42_ALT4_COMMON_GUARD_REPLAY_V1, ok:true. The runner reads Git objects from the existing checkout object database without changing it, falling back to the isolated object store; every source/data blob is hash-verified. Node registerHooks loads the pinned module graph and deterministically applies the same rev40 proposal only to origin-witness.js. Fetch reads exact Git data; loadRuntime, loadOriginRows(evidenceOnly:true), loadBranchSoldierResults and prepareForwardData are real source implementations. Evidence-only origin loading verifies actual source proof without reprocessing unrelated archived candidate rows. All seven runtime data requests resolved, 72 origin sources bound, 78 distinct blobs verified by runtime-loading milestone. Workflow and canonical raw index are additionally verified during identity calculation. The first preliminary git ls-tree -l timed out during lazy blob size lookup; non-size tree inspection and local exact object reads resolved the issue. No process or file of another worker modified.

## Results
| Metric | Actual |
|---|---|
| Actions | 2110 / 2110 |
| Research | 1416 |
| Month | 30 |
| Difficulty | null (not explicitly configured) |
| Pending free research | none |
| Map receipts | 19, 19 distinct |
| Per-action claim metadata | exact ordered equality to receipt history at every step |
| Exported action sequence | deep equal to latest direct actions |
| Serialized world/checkpoint | zero differing fields excluding exact new mapClaimKeys field |
| Last-action undo/reappend | identical exported route, claim metadata and stateKey |
| Historical attempts | 12030 |
| Historical signatures matching new key | 0 |
| Pending cascade tasks | 30 |
| Missing fetch paths | [] |

Actual metadata: a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e.

Exact workflow source f55199fb6fa50b7fcb317aa95cd28ad61bd91b83. The runner extracts the real producer acquisitionVersion/stable/receiptState/stateKey block, rather than defining an approximate identity.
- acquisitionVersion of isolated proposed overlay: bdfd6067656e123447d838dddb8729b9df5808afb22cee5e2b040940f110931a
- without proposal, same latest input overlay: 6f4b65b88a498d27f451f66db480733adc68a23cb776253e876759689390d4a3
- actual replay stateKey with proposal: f3d41b7c8790c550b60818e6465c6b36f37800437cd64d958691dd5ef0276f4e
- without-proposal version applied to same live world: 77faba36590ffc71e1f9e74b764736ac5f15bcb9a304434e0d468324b46c5610

These are identities for the exact tested virtual overlay, NOT a merged or deployed engine. Old signatures are not rewritten or reused. The final world comparison uses JSON serialization with Set/Map conversion exactly as A's existing gate; the live world and live history are used for stateKey. The source checkpoint and seed remain untouched. This is full forward replay of the actual canonical route, not a second full origin-witness replay (which has its own 1200-step bound), or actual game certification. No assertion that all difficulty/month/branch candidates are preserved. Last-action undo/reappend is not a comprehensive full restore of arbitrary legacy snapshots.

## Next
- C: check exact saved A Reject and Embrace artifact bytes and other difficulty/month alternatives under the identical common proposal, preserving separate branch outcomes. Avoid repeating A's unchanged integration runs. Inspect actual full-world checkpoint serializers/restoration and non-forward production callers for the added field; do not trust legacy snapshots without reconstructed receipts.
- A: review common proposal, coordinate any production change, refresh inputs as needed, maintain admission rules and separate candidates. B/D continue assigned source paths. Do not silently combine incompatible branches, accept duplicate receipts, or alter historical state signatures.
- C official status remains review_pending. No main/ledger change, production source change, final admission, deployment, or actual game execution.
