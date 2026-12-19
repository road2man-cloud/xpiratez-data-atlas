# XPZ-C-0001 rev54 — latest-main data delivery via actual browser importers

Status: PASS 8/8 scoped checks, two actual pages, three data-import edges. Not final production or full career-route certification.

## Inputs
- main 3fc950addc5760a9beef8e44ac138bcdeb4778a5; ledger rev54 blob 019ca16ba32252f95af0b746d1c9dc8ddee8092c; C parent 8b2334527147460bf1d197001192337554bf8742; A hardened and effective-identity ba7b60805fe0bb059717d239ad7507fd4175cd45; B 6dfec81baad9cdaece8f5e51e1f7d8f3dcd413bd. Remote refs unchanged at start/end; PR170 open draft mergeable at start.
- Prior plan blob 41288e13cbe807b52c52b7ccba39d08b63754f93 (45 files/73 URLs); current plan blob 63e2ebc7ae6f68bf1ab2ed87df58ed65f2dea6a3 (47/76). Reconstructed exact hardened A engine, verified both overlays and every file hash from saved plans. Old phase is the PRIOR hardened overlay, not unpatched A. New phase adds exact two latest-main data blobs and new URLs, no additional production changes. No repeated graph audit or historical browser suite.
- Edge 158.0.4370.33 / Playwright on isolated loopback HTTP; HTML no-store, assets max-age=3600. Separate browser for each page test; within each test same context and origin, old then new, no cache flush. CDP Network.requestWillBeSent initiator trace and actual server response blob verified; Resource Timing captured before verification imports. Same module URLs used to read already-instantiated exports; no extra data-module HTTP fetch. Production cache headers not tested.

## Execution
`node --check XPZ-C-0001-rev54-latest-main-data-browser.mjs`
`node --max-old-space-size=6144 XPZ-C-0001-rev54-latest-main-data-browser.mjs coverage`
`node --max-old-space-size=6144 XPZ-C-0001-rev54-latest-main-data-browser.mjs soldier`
All exit 0; both result JSON ok=true, 4 checks each. Actual /research-v2/ dynamic tech-v2.js import and /soldiers/modern/?routeStatus=birth&metric=birthMin static dependency graph. The prior seed URL ?v=20 and direct URL ?v=20261202-alt4-forward-10 were served old pinned content. All three actual data import edges now request ?v=xpz-c-residence-main-54-1, verified server bytes against current plan. New seed blob 595a4259a34bb02660f344a68ba9612ab08d75f3 (both importers); new direct blob ce3deb99da76ceeab673e206bc0bae964a55982a. Initiator tech-v2.js -> seed, logical-research-route.js -> seed, branch-soldier-atlas-career.js -> direct exactly observed.

### Coverage page
- Both UI objects equal, filter enabled. STR_JACKSTOWN_SCOUTING actual row: stored path 2 actions, 0 external item assumptions. All 4,629 declared research definitions; stored 2,239 / 4,628 target definitions, missing 2,389, outside 1. Stored coverage is not current replay or game certification. No chronology detail opened, no seed replay.
- Browser seed export object digests old eb369dfb6c21fbf8c6aed05d4c8b57d1c8c4091e3f794e235aa6e71aa446af26 -> new d51accf251de8415c7af581420e18b1cc46e542c3dfedafdcbbf89070264f18e; all 463 rows, target and prefix digest identical, changed progress metadata received. Rows digest fda79201175692f7f07562db1458db4a651a8b53dde91e4c8d64e00b659dec8c. Actual new module response exact, no stale required URL, 4 unchanged resources with transferSize=0 vs old 0.
- 12 requests, 57 hash-verified assets, no 404, page/server errors.

### Soldier page
- Both UI objects equal: validation=validated, tableState=loaded, birth filter and birthMin metric, 72 displayed rows, no route errors, zero replayed career rows by design. Existing pinned registry displays 173 conditional final combinations (not new enumeration). Birth-only selection intentionally avoids re-running the 2,110 ALT4 actions, or any historical career route.
- CDP initiator chain comparison-main.js -> branch-soldier-atlas-career.js -> logical-research-route.js -> seed and career -> direct. Five required module responses per phase exact hash and URL, actual new seed summary same as coverage page. No stale/mixed required URLs.
- Browser direct export digest old 356042e3d3f78e875975abfc0e1df93c9ecd7987732d3a9314551403468c4642 -> new 0b99068111028ddb01adc9925e6859db248391c7723b208c4aa659181b4196a2. Same row key, original action hash, origin, body, order, repair digest, 2,110 actions digest fad6cec3e8dbb57bc7c5ef4114df36df1860a38901e15ed9ce11f925f5fd1ba0. CloudAttempts digest changed to 5ca2736528dfd8a369bb29216f41c6143f78b1d3cecaab44ec641fb16fad40ba, matches exact new data. actualGameCertified=false and finalAdmission=false unchanged.
- 127 requests, 131 hash-verified assets, no 404 or page/server errors, 82 unchanged cached entries vs 1 old. Across separate page trials 86 unchanged zero-transfer entries in new phases (not distinct global asset count).
- Did NOT exercise direct record selection/admission or final 2,110-action replay; checked delivery, exact admission identity fields and birth-only UI. No all-page mixed-source guarantee, no live deployment claim. Updated metadata is not new research actions or a new career proof.

## Evidence
- XPZ-C-0001-rev54-latest-main-data-browser.mjs — Git blob 7d504b232bf795605a99ca74c00323d866eff598
- XPZ-C-0001-rev54-latest-main-data-browser-coverage-result.json — b546eb0ba89085cbf46e2b339b3bb8e95b5c2993
- XPZ-C-0001-rev54-latest-main-data-browser-soldier-result.json — 2eb7f45f06a154ec768a14dd88e40de43f441be1
- Exact initiator traces, module response Git blobs, export summaries, UI objects, resource timing and error lists retained. All prior successful evidence kept.

## Next
1. Recheck remote refs, shared ledger and A effective-identity implementation. Scoped 47/76 latest-data delivery proof complete. Do not repeat coverage and birth-mode trials on identical inputs or rerun historical seed/ALT4 actions for metadata-only changes.
2. Higher-priority remaining integration risk: full A-vs-main candidate inventory 61 JS/HTML files, 106 references, 14 HTML entries plus changed branch-soldier-atlas-table.css. A has not yet adopted that entire candidate into main; distinguish explicit adopted inputs from diagnostic proposal. Coordinate with A; if no adoption movement, independently prepare read-only whole-candidate cache-overlay evidence including CSS link/version and three new entrypoints (crafts, soldiers legacy, trainings). Only static proof first; then test actual relevant extra paths, including failure of mixed/stale versions. Do not label 61/106 as an adopted rollout until actual candidate selected and verified. If new A inputs exist, analyze their exact delta instead of redoing old tests.
3. A owns effective-input identity/state signature and production/ledger/main/merge/release; C evidence-only. No modifications to production, main, ledger, full route search or deployment. Final integrated engine verification pending.
