# XPZ-C-0001 rev54 — legacy manufacture stock-gate UI/cache validation

Status: PASS, one newly tested HTML entry. Isolated evidence only. No production change or full candidate replay.

## Inputs
- main 01c21c73b22d4222aa2f8fe27525d74b2247aa44; ledger Revision 54; C parent fe12e61a44e11f8bb7e246308e29e68901c624db; B 6dfec81baad9cdaece8f5e51e1f7d8f3dcd413bd; A hardened integration ba7b60805fe0bb059717d239ad7507fd4175cd45. All unchanged at end-of-test remote recheck. PR170 open draft mergeable at start.
- Reused rev53 plan blob 41288e13cbe807b52c52b7ccba39d08b63754f93; rebuilt exact hardened engine bytes and cache-overlay URLs for all 45 files with 73 pinned replacements, hash-checked before/effective/rollout. Did not redo dependency audit or the successful item UI tests.
- Actual legacy item and research acquisition indices v.o1.1.1 with matching metadata SHA256 b2f262211bc83e1d78e0cd4431b50736935881cb399eb0d083f147ee22521c14. Chose STR_BARBARIAN_ARMOR for its one research gate (STR_SURVIVAL) and two distinct material requirements: STR_SCRAP_METAL x2, STR_MUTANT_MEAT x1. Cost 0, time 200 engineer-hours, SHOP required for actual manufacture (not part of stock gate).
- Test script derived from prior item harness, independent of prior test execution; Edge 158.0.4370.33, Playwright, one context across old/proposal pages, loopback HTML no-store and assets max-age=3600. No cache flush or checked-out production writes.

## Executed
`node --check XPZ-C-0001-rev54-manufacture-browser.mjs && node --max-old-space-size=4096 XPZ-C-0001-rev54-manufacture-browser.mjs`
Exit 0, four checks passed. Exact actual /manufacture/#recipe=STR_BARBARIAN_ARMOR page in both phases:
- 12-action conditional-replayed route, one ready stock milestone, both amounts displayed, target manufacture and consumption explicitly not performed. Research gate appears in ledger. No external item injection; conditional purchase and country-event receipt used, with abstract funding and actual shop, event, delivery assumptions. This is not evidence that actual game stock or facility requirements are satisfied.
- Full detail object including dossier, research ledger, notices, milestones, links and negative probes deep-equal. SHA256 both phases ee3ec45bdb6323fd91c41d6fd22b1e39cbe5297b3c6cc4878672a5d9896b6214.
- Actual browser API negative probes: mismatched recipe research -> unresolved, zero actions; zero material quantity, unknown material ID, fractional quantity all rejected.
- 10 affected resource entries (some repeated module URLs) in baseline, 8 in proposal; all 8 new URLs match exact response blob hashes and version xpz-c-residence-hardened-53-1. 59 unaffected resource entries with transferSize=0 in proposal vs 0 in baseline: direct evidence of warmed cache reuse. 79 server requests, 104 verified Git asset blobs. No page/server errors or modern acquisition data requests. Missing optional public/items/data/manifest.json.gz in both phases (2 total 404), canonical JSON fallback successful; unchanged baseline behavior.
- No runtime regression for this fixture; not all recipes, all browser entries, actual deployed cache policy or native game certification.

## Evidence
- XPZ-C-0001-rev54-manufacture-browser.mjs — Git blob 06434a7c51a5b22a3eb1bf0c287115bb41c66f93
- XPZ-C-0001-rev54-manufacture-browser-result.json — Git blob e3fab83018f8ea75c1569e0e06910080b6da7211
- Initial output exceeded tool display cap. Full original RESULT recovered from E:/TEMP/pi-bash-dbbcbb7149f1e158.log in bounded chunks, parsed and saved; no repeat execution. Persisted result has ok=true, 4 checks, 2 equal full-detail cases, exact quantities and all resource traces. Report reflects actual result, not reconstructed guesses.

## Next
1. Recheck remote refs, ledger and latest A selected engine identity. Preserve prior successes; no blanket rerun of items or legacy manufacture on unchanged inputs.
2. Next priority: modern /manufacture-v2/planner/ actual selected multi-stage production replay. Choose a small raw-backed fixed-output dependency chain; validate selected recipe IDs, batches, material counts, actual ordered manufacture actions (not research-only), intermediate consumption and final stock where exposed by replay. Check UI caveats about manual/save stock vs initial campaign, and compare old/new full detail with warmed cache and exact versioned module responses. If no valid small chain, document blocker rather than label mere gates as manufacture replay.
3. Remaining /captains/ detailed route/cache validation. Earlier six screens tested on old engine, not final hardened suite; perform only changed relevant checks. Coverage across historical tests now 9/11, not full final-engine certification.
4. A owns effective-input/state signature integration, ledger/main/release. B/D research exploration not part of C task. No main/ledger writes, no production changes, merge or deployment.
