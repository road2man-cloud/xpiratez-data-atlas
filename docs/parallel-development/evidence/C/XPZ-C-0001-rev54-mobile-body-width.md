# XPZ-C-0001 rev54 — mobile final body column width causal verification

Status: 4/4 PASS on exact candidate in local Edge. CSS recommendation only; no production edits, final adoption or deployment.

## Inputs and duplicate-work exclusion
- main 3fc950addc5760a9beef8e44ac138bcdeb4778a5; ledger rev54 blob 019ca16ba32252f95af0b746d1c9dc8ddee8092c.
- A effective-identity/hardened ba7b60805fe0bb059717d239ad7507fd4175cd45, A forward-fast 279ff24c01ef2186171f51dfbadb65805881e1bc, C parent f2ab6ccd4e3e6cf3022b3b0f75a7ce6c6e735505. Before/after all four refs equal. PR170 OPEN / Draft / MERGEABLE before work.
- Reused verified 63-file/108-rewrite plan blob ba45859b50b0fb3424b7618e471faf17eb8b5071, token xpz-c-whole-candidate-54-2. Prior forward-fast browser trial not repeated. A effective-identity branch has not advanced and ledger assigns implementation/migration to A; existing A source rejection test and prior C detail/identity evidence not repeated.
- Previous mobile width observation (620px) in XPZ-C-0001-rev54-whole-candidate-training-css.md: body cell min/max 85px but actual width 102px. This is the remaining independent CSS issue.

## Actual execution and result
Ran node --check and node --max-old-space-size=6144 XPZ-C-0001-rev54-mobile-body-width.mjs. Browser Microsoft Edge 158.0.4370.33, actual /soldiers/modern/ page, birth-only mode, one real row event:STR_START_COUNTRY_NIGERIA_EVENT / STR_SOLDIER_SLAVE. Validation=validated, status=loaded. No training replay, broad career replay, production writes or real game certification. 102 requests, 101 exact input Git objects, 25 rollout assets; zero HTTP 404, page errors, console errors and server errors.

Baseline exact CSS blob 42b94f1876b2d431dc6a4a9e874e845697f8989e. At 620px, header min/max and actual width 102px; body min/max 85px but actual 102px. Header button intrinsic actual width 56.40625px. Column width determined by header constraint, not merely body declaration. Injected only a media-scoped header width override into the same actual document without changing production. Measured header and body both 85px. Entire row values unchanged. Removed override and restored exact original 102px width; table total width 3394 -> 3377 -> 3394. Proposed full CSS blob a94b0e374a6c394ef595f7302e08b3651029cd93, computed in memory; not published.

Exact recommendation in public/branch-soldier-atlas-table.css:
- Before (inside @media(max-width:640px)): `.route-table-active #originTable th.sticky-body{left:auto;z-index:4}`
- After: `.route-table-active #originTable th.sticky-body{left:auto;z-index:4;min-width:85px;width:85px;max-width:85px}`

Seven viewport widths passed: 320, 375, 480, 620, 640 mobile, 641 and 1000 desktop. Mobile origin width 110, header/body 85, body nonsticky; desktop origin width 150, header/body 102, body sticky. 300px horizontal scroll achieved in every tested viewport; selection and origin header/cell remained fixed within 1px, data row identical. Initial test attempt passed first two width checks but failed immediate scroll read=0 because smooth CSS scrolling was in progress. Corrected only measurement to scrollTo({left,behavior:'instant'}), then all four checks passed. Computed scrollBehavior=smooth confirms the measurement pitfall. This is one birth profile and one actual table state across seven viewports, not proof of every long-name career row, browser or device. No actual Pages cache headers tested.

## Next exact actions
1. Recheck C/main/A refs, shared ledger and A effective input identity decision. Preserve this scoped pass; do not repeat the CSS or forward-fast trials on unchanged effective bytes.
2. Send A the exact header-only recommendation and proposed blob, for final candidate adoption (C evidence only). If A changes the stylesheet, compare actual adopted bytes first. Extend only to long-name/multi-row career data if required by the final layout acceptance. Do not re-run broad career replay just for CSS.
3. If A has implemented effective identity/migration, inspect the exact input/state fingerprint coverage and its existing tests first; independently verify only untested stale identity rejection or changed-input behavior. Do not alter A's state identity design or shared ledger.
4. If no new candidate, remaining independent read-only work: actual deployed Pages document/JS/MJS cache and MIME policy with pinned current gh-pages publication commit, explicitly distinguish current deployed files from the proposed candidate. Do not claim actual proposed deployment.
5. Final single-candidate 14-entrypoint browser certification, A adoption, production CSS application, final state identity integration, review, main/Pages publication and actual game completion remain open. No forced updates.
