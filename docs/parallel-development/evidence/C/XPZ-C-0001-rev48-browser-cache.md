# XPZ-C-0001 rev48 — actual browser module cache and common guard integration gate

Status: PASS in isolated Edge browser. C remains review_pending. No production source or main/ledger changes.

## Inputs and concurrency
- main 74be2feef55da3bdafcc2f3f93237ee59eb54bdf; revision 48 ledger blob fafadee4d34f32aa51b8dfef19060a2464e1bdc2; C parent 9f7c77bb1e9cf0bcafc61534a1027cdf15f87800. Remote heads unchanged at save check.
- A doctor-duel candidate 3969fe3e73635f7ec152d485ff8a6bb2a1f12035 and B 75487948055488e92addac910eaa45183cf21acd unchanged. A's prior CI47802220400 and its next 44-action integration not repeated.
- Actual module test uses pinned A runtime e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b; original origin-witness ec0c405197f3ecdf476c0b046d04297541a4ef43, existing guarded forward-core 229444f907104e9767b6c16a2f77a59d1f44e639 and specimen-supply 09d50354f298399314a1948975908f3ba3ba3820. Common proposal exact blob 3236dac8e093d8e27f8e482c24dc6f77b5bb888c.
- Actual current main source graph audited separately. Do not conflate main forward-core 3d32a3dbab22f0d3fa310447eacb8254f699baf4 or main specimen-supply 6f2ae904beb24ee695dd019720046d6cd178c873 with the pinned A baseline.

## Execution
Existing isolated bare repository D:\workspace\xpz-c-repro-67f89425.git, Node v24.16.0:
`node --check XPZ-C-0001-rev48-browser-cache.mjs && node XPZ-C-0001-rev48-browser-cache.mjs`
Exit 0. Real Microsoft Edge 158.0.4370.33, playwright-core from the existing local repo. Loopback-only ephemeral HTTP server, actual Git module bytes hash-verified, and deterministic proposal bytes. Same browser context across four fresh pages; no request interception. Deliberately force HTTP Cache-Control: public, max-age=3600 to reproduce retained cache; this is NOT a measured production response header. Old module URLs warmed in first stage, server then switches only origin-witness bytes. In coordinated stage, server also serves query-only rewrites for forward-core and all three planner modules, without changing checked-out files. Synthetic indexed item/mission fixture tests browser import/cache semantics of actual modules, not actual game acquisition.

| Stage | Direct origin (duplicate accepted / stock / keys) | Forward | All three planners |
|---|---|---|---|
| Old A runtime | yes / 2 / 0 (3 URL variants) | no / 1 / 0 (2 URL variants) | yes / 2 / 0 |
| New source, unchanged URLs | yes / 2 / 0 (3 variants) | no / 1 / 0 (2 variants) | yes / 2 / 0 |
| Forward parent version only | not executed | no / 1 / 0 | not executed |
| Coordinated parent + origin version | no / 1 / 1 | no / 1 / 1 | no / 1 / 1 |

20 verified runtime module blobs; 12 exact current-main import edges verified; 34 module HTTP requests, 0 page errors, 0 server errors. In the proposal phase the server received only one origin-witness request, for ?v=xpz-c-common-map-guard-1, serving exact proposal blob. No old query was fetched anew. This confirms why only bumping the outer import is insufficient when children stay cached; A's separate session-local guard can still reject duplicates even if new world metadata is missing.

## Current main import edges
- public/soldiers/modern/index.html (blob c285490d4c06003f7394446cb279a61870c50f1f): comparison-main.js?v=20261202-alt4-forward-10
- public/soldiers/modern/comparison-main.js (blob 59215f36637e9f467b323ceaa01ba1f6bcde9a3e): ../../branch-soldier-atlas-career.js?v=20261202-alt4-forward-10
- public/branch-soldier-atlas-career.js (blob 2d13c0b0ce946b95eece768906acfaa9b75f997a): ./soldiers/modern/logical-research-route.js?v=20261202-primary-completion-2
- public/soldiers/modern/logical-research-route.js (blob 1cd4b19942f12500b2e052fcea279f6c9a8e9134): ../../research-v2/forward/forward-core.js?v=20261201-coproduct-1
- public/soldiers/modern/logical-research-route.js (blob 1cd4b19942f12500b2e052fcea279f6c9a8e9134): ./origin-witness.js?v=20261201-coproduct-1
- public/research-v2/forward/index.html (blob 84f9ae3aa3250cd4914235d4f60bd6179a01ff90): ./forward-app.js?v=20261202-candidate-browser-1
- public/research-v2/forward/forward-app.js (blob 6d4352696769c3249680baf60da2f3f8449979db): ./forward-core.js?v=20261201-map-condition-1
- public/research-v2/forward/forward-core.js (blob 3d32a3dbab22f0d3fa310447eacb8254f699baf4): ../../soldiers/modern/origin-witness.js?v=20261201-coproduct-1
- public/soldiers/modern/app.js (blob aca48b523d21fefb11c5988c82d7b893724e7900): ./origin-witness.js?v=20261105-campaign-context-1
- public/soldiers/modern/foundation-research-planner.js (blob a791c585f5cb9731a1103aec114f802c3a7462cd): ./origin-witness.js
- public/soldiers/modern/foundation-research-planner-context-v2.js (blob 3821a96f06fced19147b261daf3127f90fbc6301): ./origin-witness.js
- public/soldiers/modern/foundation-research-planner-context-v3-branch.js (blob c84382ed0f4b3e5e9a872f004b5a8d3f59c40a15): ./origin-witness.js

Actual query-only revised parent blobs (virtual test, NOT committed production source):
- public/research-v2/forward/forward-core.js 6fcb87a6031265c118fa36262efddf52935b0569
- public/soldiers/modern/foundation-research-planner.js 4c143128fa2d2b1499000e8b673b3ab75ac43e4f
- public/soldiers/modern/foundation-research-planner-context-v2.js 56fb9590c0617eac29d2e2aafd31efc4b51f75ff
- public/soldiers/modern/foundation-research-planner-context-v3-branch.js b693ea1ced23642cea247b720cde153dd5bb8c22

## Limits and next
The broad pinned git grep timed out. Targeted source inspection and explicit edge assertions replaced it, not an exhaustive repository-wide dependency enumeration. The actual HTML entry pages and full UI flows were not mounted in this run; the browser executes the imported engine/planner modules on a minimal test page. The listed app.js import exists, but this does not establish app.js is the current active modern page entry. Current modern index points to comparison-main.js. No live Pages cache header measured or production deployment validated. The query string token is a test-only choice, not an official release version. Real future rollout must bump every affected importer and ancestors, including logical-research-route.js and forward-app.js and HTML chains, as well as other consumers found by a complete dependency audit. Bump versioned dependencies that change in the actual integration, not only origin-witness. The new parent code bytes will change acquisitionVersion if included in the producer identity; recompute on exact integrated sources. Do not remove existing forward guard prematurely or admit a legacy snapshot without receipt reconstruction.

A reviews and adopts only coordinated engine/asset-version changes after resolving shared ownership; enumerate remaining static/dynamic import consumers, propagate new URLs through logical-research-route/forward-app and ancestor HTML/module graph, verify actual browser UI under cold and warmed cache, compute fresh identity for changed bytes, and validate projected/new candidates only after A's own integration concludes. C should not re-run unchanged prior evidence or alter A/main/ledger; preserve all candidate artifacts and legacy action-ledger recovery requirements.
