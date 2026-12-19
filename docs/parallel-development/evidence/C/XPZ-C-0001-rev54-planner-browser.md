# XPZ-C-0001 rev54 — modern multi-stage manufacturing planner browser proof

Status: PASS for the tested two-stage selected production replay and cache rollover. No production source changes, final engine certification, actual game manufacture certification or deployment.

## Inputs and scope
- main 01c21c73b22d4222aa2f8fe27525d74b2247aa44, ledger Revision 54; C parent 25eae10c26e7ba23a098f9c948fa07ab2c50f8ea; B 6dfec81baad9cdaece8f5e51e1f7d8f3dcd413bd; A hardened and effective-identity branches ba7b60805fe0bb059717d239ad7507fd4175cd45. Remote recheck after test unchanged.
- Previous successful legacy manufacture evidence committed in C parent. Reused saved rev53 overlay plan blob 41288e13cbe807b52c52b7ccba39d08b63754f93; 45 file hashes and 73 rewrites checked, not a repeat of the full import audit or previous browser tests.
- Selected fixture by comparing actual v.o2 raw-declaration index and common item supply index, preferring short fixed-output chains: STR_GNOME_ARMORED_EXTRACTION -> STR_GNOME_MINING_SUIT_DISASSEMBLY. Data source Git blobs: manufacture index 9e7aa0d7bb6c6b5a456ddbaaec972c4be3939984; soldiers-modern index 270fd95ec03e1c8b64d6d538173afec6f86fb1ed; catalog 4e761bbc46bfe65d1743d468dc3a44c696f809b7. Both recipe inputs, exact outputs, gate IDs, cost and functions admitted by the actual production replay gate. These are derived indices, not freshly inspected original .rul.
- Edge 158.0.4370.33 + Playwright; isolated loopback HTTP with HTML no-store, assets max-age=3600. Same browser context, old then proposed page, no cache flush. No input save or manual inventory used. Existing live server caching not tested.

## Actual execution
`node --check XPZ-C-0001-rev54-planner-browser.mjs && node --max-old-space-size=4096 XPZ-C-0001-rev54-planner-browser.mjs`
Exit 0, 4 checks passed. Actual /manufacture-v2/planner/?id=STR_GNOME_MINING_SUIT_DISASSEMBLY rendered both stages. Used actual planner-core and same runtime loader/group key as UI; checked returned action ledger against UI and replayed only its five steps to inspect stock and funds before/after. No historical/full-campaign replays.

Old and hardened both:
1. External input assumption STR_GNOME_ARMORED x1.
2. Research STR_GNOME_ARMORED (auto completion of GNOME_ARMOR_X2 also makes second stage ready).
3. Manufacture STR_GNOME_ARMORED_EXTRACTION x1: consumes armored gnome, yields STR_GNOME x1 and STR_GNOME_MINING_SUIT x1, cost 0.
4. External input assumption WORKS and funds 5000.
5. Manufacture STR_GNOME_MINING_SUIT_DISASSEMBLY x1: consumes mining suit, yields STR_PBA_CORPSE x2, STR_SECURITY_CORPSE x5, STR_ALIEN_ALLOYS x5, STR_ELERIUM_115 x5, STR_ELECTRONIC_PIECES x10, funds 5000 -> 0. Final gnome x1; armored gnome and suit x0. Both recipe-specific stock and cost deltas exactly equal indexed production fields. No rejected action or pending free grant. Selected manufacture steps at action 3 and 5. Planner consolidated intermediate produced 1, reused 1, remaining produced 0. Both stages ready with productionReplayed true. Tampered fixed-output counts denied for both stages.
- UI properly distinguishes conditional replay from real stock acquisition: first input is an external specimen assumption; no external-injection-free route discovered within bounded search (not an impossibility proof). WORKS and cash are assumptions; real save, production time, acquisition and facility feasibility not certified.
- UI detail SHA256 6e3ee49eeef7c249f779a6241e9de5787fd837c19f9689e525470f38c6778ccc and exact proof SHA256 1ae47cc9ed7b5ba580d576fcc3ed393e5ef1fb6e35db64b54e646dc7c592780e identical in both phases.
- Actual network: all 8 loaded affected module URLs renewed and served exact rollout blob hashes; 51 unaffected zero-transfer-size resource entries in proposal (4 old). 75 requests, 93 verified asset blobs, 0 browser errors, 0 server errors, no cross-version data requests. Optional soldier-source-catalog.json.gz missing in both phases; canonical JSON fallback successful. No final deployed-cache-policy claim.
- Source Git blob 5a55cce86bf99410f17ff054ecc6b55bab411f10; result Git blob 0d67c0e467d8f9eafeccc8a44b1b51378563a95a. Full accepted actions, production stage objects, exact stock deltas, final stock, negative verdicts and network traces in JSON.

## Next
1. Recheck remote main/C/A/B and ledger. Remaining untested affected HTML entry: /captains/. Validate real detailed route, runtime source isolation, exact new module response hashes and warmed old cache; use a small actual source-backed case. Do not repeat successful planner test unless adopted input changes.
2. Historical coverage now 10/11 (6 older-engine entries and 4 hardened entries); it is not complete hardened certification. After captains, compare adopted A identity/runtime source changes against rev53 graph before further targeted checks. Only rerun changed relevant paths.
3. A owns state-signature/effective-input integration, main/ledger, final admission and deployment; C only owns evidence/asset closure. B/D research work excluded. No production files, main/ledger, merge or release touched.
