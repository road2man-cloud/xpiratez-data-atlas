# XPZ-C-0001 rev53 — hardened engine dependency/cache rollout

Status: isolated static verification PASS; actual browser rollout pending. A remains sole owner of main, ledger, integration and deployment.

## Immutable inputs
- main 1cc73abc0c71d640fee0569792fd67439cd3b259; ledger revision 53; C parent c9a4f713d0b3026d146268fe52736cdae074df83; B 46c7d06b9b18536c4d72e919a211efe0e70b841f.
- A hardened candidate ba7b60805fe0bb059717d239ad7507fd4175cd45; CI 47866454946 completed success; PR170 OPEN draft mergeable. No identical full route rerun.
- A CI patches are applied only in disposable CI, not committed public files. Reproduced exact A shared + hardened patch scripts against hash-verified inputs in a VM with in-memory FS. Expected engine blobs: origin 3236dac8e093d8e27f8e482c24dc6f77b5bb888c, supply 818530649330018a2731985ab25ea6b33bff9077, campaign dd18606f2102e564cfbafb52052210cdafbded6c. Existing forward guard 229444f907104e9767b6c16a2f77a59d1f44e639 unchanged before URL-only rollout. No B-specific duplicate victory reward added.

## Executed
`node --check XPZ-C-0001-rev53-hardened-import-graph.mjs && node --max-old-space-size=4096 XPZ-C-0001-rev53-hardened-import-graph.mjs` in isolated bare workspace. Exit 0.
- Verified 283 unique Git objects (26 exact local bytes, 151 local Git objects, 64 isolated Git objects, 42 exact GitHub blob API), including 268 A public code files and pinned patch/evidence inputs.
- Node bundled Acorn 8.16.0 AST, HTML script/link attribute and inline-script scan. 378 baseline edges, 379 effective edges, 379 after rewrite. New campaign-proof -> specimen-supply import explicitly checked. Static import/export, literal dynamic import, import.meta URL, known script-root dynamic URL, HTML script/modulepreload included.
- Old origin-only current closure reproduces 42 files/11 HTML/66 incoming URL references. Hardened closure 45 files/11 HTML/73 URL references; added campaign-proof.js, specimen-supply.js, route-finder.js; removed none.
- In-memory rollout token xpz-c-residence-hardened-53-1. All 45 file hashes differ from A unpatched tree. All 73 rewritten incoming references verified by independently re-parsing resulting bytes and comparing edge multisets; zero parse errors, zero unclassified internal references, zero unresolved import expressions in scanned sources. 37 excluded URL references are data/directory/navigation URLs, not unresolved module imports; see JSON.
- Result JSON includes per-file before/effective/rollout Git blob hashes, exact old/new references, all 11 HTML and source pins. No checkout modification.

## Limits and next
Static analysis is not complete runtime proof: computed injection, data/cache layers, actual browser requests, actual deployment cache headers not proven by this test. Exact patched engine hashes precede URL rewriting; rewritten root hashes differ where imports changed. Recompute production acquisition identity on final adopted bytes, not the pre-rollout hash. A's CI success is independently queried, artifact contents not re-downloaded in this step. The overlay is reproducible in memory, not committed as public files. Whole-A-candidate vs main rollout beyond the three roots remains separate.
1. Browser checks on five previously unverified entries: items-v2, items, manufacture, manufacture-v2/planner, captains. Warm old cache, load changed HTML and assert actual requested module URLs and response blobs; compare purchase/research/specimen, multi-material and captain states. Previously tested six entries only repeat if newly changed dependencies require targeted tests.
2. Coordinate effective-input identity/omitted five acquisition dependencies with A. Do not repeat full route runs; preserve existing cumulative exploration and invalidate only old-state exhausted signatures.
3. Recheck adopted A engine and main before publication; no production edit, ledger write, merge, deployment, game certification or final approval performed here.
