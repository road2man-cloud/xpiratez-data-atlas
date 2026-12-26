# XPZ-C-0001 rev48 — dependency graph and actual forward UI rollout

Status: **targeted graph and UI regression passed**, review_pending. No production source or shared ledger edits.

## Pins and nonduplication
- main 74be2feef55da3bdafcc2f3f93237ee59eb54bdf; ledger revision 48 blob fafadee4d34f32aa51b8dfef19060a2464e1bdc2; C parent 87c905ffe6e3bb0e02f0414fb5025bc8dfda4c77.
- A candidate 3969fe3e73635f7ec152d485ff8a6bb2a1f12035 (doctor-duel/a40 branch head at observation). B advanced from fca703efbeaf1687016e91bf4a8b76e3aea454be to 121d95468eb789778943dd152792ececa036c287; no B work duplicated.
- Existing rev48 browser-cache evidence already passed 5 direct module types. This run does NOT repeat that isolated probe or prior ALT4/Reject/Embrace replay/serialization tests; it adds transitive dependency analysis and actual HTML import/undo interaction.
- Origin proposal 3236dac8e093d8e27f8e482c24dc6f77b5bb888c; query token xpz-c-common-map-guard-1 is a test choice only.
- Shared local checkout had uncommitted changes; every byte used was independently Git-blob-hash checked, no checkout modifications.

## Executed command
Node in existing isolated bare workspace:
`node --check XPZ-C-0001-rev48-import-graph.mjs && node --max-old-space-size=4096 XPZ-C-0001-rev48-import-graph.mjs --browser`
Final tool return succeeded with GRAPH schema XPZ_C_REV48_IMPORT_GRAPH_V2, six PASS lines and UI_RESULT ok:true. Script builds the exact common overlay in memory, not on the production tree.

## Source inventory and rollout plan
| Scope | Verified code files/blobs | Literal edges | Affected files | HTML | URL rewrites |
|---|---:|---:|---:|---:|---:|
| main code inventory |266|373|—|—|—|
| A candidate code inventory |268|378|—|—|—|
| union of code bytes |279|—|—|—|—|
| common proposal only (both graphs) |—|—|42|11|66|
| full A candidate rollout + common proposal |—|—|55|12|99|

All 279 unique Git blobs verified: 26 matching local files, 151 local objects, 61 isolated objects, 41 exact GitHub blob API reads; zero missing. Extensions covered public JS/MJS/CJS/HTML/TS/TSX/JSX. The scan recognizes literal static imports/exports, dynamic imports, module URL constructions, and HTML script/preload links; it is not a full JS parser or proof of all runtime dependencies. First pass found an unclassified dynamic target at public/tech-v2.js:151. Its literal `import(new URL(...,root).href)` resolves relative to `const root=new URL('.',document.currentScript.src)`; the corrected classifier includes this real edge, tech-v2.js, research-v2/index.html and manufacture-v2/index.html. Final scanned affected edges have zero unclassified target references and no unresolved dynamic expressions found by the scanner. Do not treat this as an exhaustive runtime proof. The full candidate rollout is an impact plan only; the generated in-memory overlay is the common-proposal-only closure on the pinned A baseline. The JSON records all 42 actual virtual old/new Git blob hashes and separate full rollout file list.

## Actual HTML/browser test
Edge 158.0.4370.33, same browser context with warmed cache. Exact A source/data served from a temporary loopback-only HTTP server. HTML no-store; other assets max-age=3600 intentionally forced (not live hosting policy).
1. PASS — old actual forward HTML loads, difficulty action and undo work; cache warmed
2. PASS — new real forward page uses proposed common world metadata on indexed month-zero receipt
3. PASS — actual UI accepts one source-bound receipt through JSON import
4. PASS — actual UI rejects duplicate receipt atomically and preserves existing exported route
5. PASS — actual UI undo releases receipt and reimport succeeds
6. PASS — actual HTML-to-engine graph requests only new URLs for loaded affected modules
Actual fixture is a conditional indexed month-zero receipt, STR_CIGS, COMRCURBAN/COMRCURBAN47, STR_LOC_WHOREHOUSE, saveSister. The new common world records exactly the key; UI imports one receipt, rejects the duplicate at action 2, preserves prior route, and accepts it after undo. This is a source-bound conditional model probe, not a gameplay outcome.
Rejection: 가져오기 거부: 2단계: 이미 회수한 지도 표본 증거: ["STR_CIGS","COMRCURBAN","COMRCURBAN47","STR_LOC_WHOREHOUSE","STR_LOC_WHOREHOUSE","saveSister",0]
All seven loaded affected module URLs had the new token; one new origin-witness request served exact proposal blob. 55 HTTP requests, 7 additional exact asset blobs verified, 0 JS page errors, 0 server exceptions. Two 404s occurred because the optional soldier-source-catalog.json.gz is absent; raw JSON fallback worked in both phases. No claim of zero resource errors.

## Failures and limitations
Initial inventory had 45 missing objects, and direct partial-clone fetch failed. Targeted GitHub blob API fallback plus available objects recovered them with exact hashes. First UI run failed before initialization because the test server's MIME regex was overescaped and Playwright wait options were passed as an argument; fixed harness and the second run passed. No existing candidate or production source was modified. Only actual forward page was exercised; remaining HTML pages (including soldier modern) and production cache headers remain unverified. The complete candidate rollout includes changes unrelated to the common patch and is not authorized for automatic adoption. CSS/data changes are outside the scanned source extensions.

## Next
A owns production integration. Review the exact 42-file common proposal overlay and separate 55-file full-candidate literal import rollout plan. Do not apply blindly or remove the forward guard. Run remaining affected actual HTML pages under the candidate overlay (prioritize soldier modern and research/manufacture-v2 dynamic chronology), distinguish existing A baseline faults from regressions, review CSS/data changes outside the scanned extension set, compute a fresh acquisitionVersion/stateKey for exact adopted source bytes and record full integration approval. B head advanced during this run; do not duplicate B or active A research. Never re-run unchanged rev37-48 evidence unless inputs or scope changes.
