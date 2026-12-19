# XPZ-C-0001 rev54 — hardened cache rollover in item DBs

Status: PASS for two previously untested HTML entries, isolated browser only. A owns production integration, shared ledger, effective-input identity and release. No full campaign replays repeated.

## Inputs and execution

- main 01c21c73b22d4222aa2f8fe27525d74b2247aa44, ledger revision 54; C parent 2821b86f8a3d264788cdba8c5e05df94ba9e7605; B 6dfec81baad9cdaece8f5e51e1f7d8f3dcd413bd; A hardened candidate ba7b60805fe0bb059717d239ad7507fd4175cd45.
- Reused exact saved rev53 plan blob 41288e13cbe807b52c52b7ccba39d08b63754f93, no dependency inventory rerun. Reconstructed A patch bytes and all 45 rollout file hashes from pinned objects and 73 literal replacements. Verified before/effective/rollout hashes.
- Microsoft Edge 158.0.4370.33, Playwright, loopback HTTP: HTML no-store, other assets max-age=3600. Same browser context for old and proposal phases, fresh pages; no cache clearing. Real production headers not tested.
- `node --check XPZ-C-0001-rev54-items-browser.mjs`; `node --max-old-space-size=4096 XPZ-C-0001-rev54-items-browser.mjs modern` and `... legacy` successful. Modern passed before a legacy-only test assertion correction; the modern branch of script was unchanged. Legacy initial trial failed on test expectation unknown vs actual unverified; checked purchase-readiness.js and corrected two legacy-only assertions, then ran only the failed legacy trial. No production fix or claim of new game rule.

## Results

### public/items-v2/index.html
- STR_BILLHOOK costBuy 175, no requires field, requiresBuy STR_JACKSTOWN_SCOUTING. Actual page selects purchase gate by default. Purchase route conditional-replayed, 2 actions with named gate, game uncertified. General gate no-research-required, zero actions, real purchase/use separate.
- Browser module API probes with actual indexed STR_RETICULAN_ELECTROGUN (general and purchase gates distinct, purchase includes both) and STR_BANDAGE (shared empty explicit gates, no duplicated route).
- Full detail object equality across phases; SHA256 ab96e3b2d8017c347bc10413c6dae49b3f49b58e4535b66e3b92216efa247e62. 56 server requests, 80 verified asset blobs, affected resources 10 old / 8 new. Two expected missing soldier-source-catalog.json.gz requests (one per phase), JSON fallback succeeded. No cross-version acquisition data, page errors or server errors.

### public/items/index.html
- STR_BILLHOOK actual purchase method selected; conditional-replayed 2 actions. Actual readiness panel unverified -> blocked on missing research -> unverified after research marked yes (other conditions unknown), reset correct.
- Separate real browser adapter probe, STR_RETICULAN_ELECTROGUN: both general and buy research IDs required; own laboratory specimen is required and consumed, first-supply circular warning with explicit non-impossibility caveat. This is adapter validation, not full route/UI replay for that weapon.
- Full detail object equality, SHA256 7519cc4dd564db9f3eecc5166c330f9d89359112b56e7a3590f951c9b6259b88. 94 requests, 118 verified asset blobs, affected resources 10 old / 8 new, zero 404, page/server errors, cross-version modern inputs.

Both pages requested only new version URLs for loaded affected modules in proposal phase; required real network responses for app, detail viewer, logical-research-route, origin-witness, specimen-supply and campaign-proof matched exact rollout blob hashes. Forward-core and career-context-step also loaded with new URL. This is a scoped cache and UI regression, not all routes or package admission. Legacy and modern baseline bytes are pinned A candidate, not deployed main. No actual purchase, native combat or deployment certified.

## Stored files and next
- XPZ-C-0001-rev54-items-browser.mjs (test source; Git blob 01a3c23b9946d3179cd2b14d8f41878f5c81a1a0)
- XPZ-C-0001-rev54-items-modern-result.json (bf8035d8d527cfbb9f8d4b84e099169b6f369092)
- XPZ-C-0001-rev54-items-legacy-result.json (c3ad646c1cb988c7a90852c78dc57a2920817bd3)

Three of five previously untouched entrypoints remain: legacy manufacture (/manufacture/), modern multi-stage manufacture planner (/manufacture-v2/planner/), captains (/captains/). First verify manufacture simultaneous material holding vs mere research gates, then actual selected production stages, then captains detailed route. Reuse plan result and server harness; compare exact actual UI output and new loaded module response hashes. Do not rerun either item test unless inputs change. Earlier six pages were tested on older engine; revalidate only changed relevant paths, not blanket final-suite pass. A's full hardened candidate and effective identity work excluded; do not repeat A's CI, B/D searches, alter main/ledger or deploy. Recheck remote heads/ledger before next execution. No production change, final admission or game certification.
