# XPZ-C-0001 rev49–50 — actual legacy research and facilities version isolation

Status: 8/8 targeted compatibility checks passed; C remains review_pending. Production unchanged.

## Pins and nonduplication
- Start main 94bc606d83c0628e7adfbaeedac50f0d6a894e5a, revision49 ledger 1c46afc468a3091321b80d54749d06730d6ea31c.
- Save-check main e0d0f311850ab71b4f5ec95174541b18a3816632, revision50 ledger 9f5b5d534d2ad08f474ae20f85ef278094c6cf2f. Latest commit changed only docs/parallel-development/ledger.json. A40 fad3f9efa190ec3a3f4f257970ef52bb3807aa7b; B 46c7d06b9b18536c4d72e919a211efe0e70b841f; C parent 8464cd306ff1a52a224bb9a507bcaa76d50cbbef. Ledger records A successful CI47845804521 (4/4), 2125 actions/1407 research/month34. Do not repeat A or B work.
- Tested exact A runtime 3969fe3e73635f7ec152d485ff8a6bb2a1f12035. Reused prior common overlay graph report blob 42581774d55cc17c8d76079b1942e8854b6c2673, pinned graph main 74be2feef55da3bdafcc2f3f93237ee59eb54bdf. All 42 virtual blobs and 66 versioned edges regenerated and matched stored Git hashes; did not re-run full graph, earlier modern forward/soldier/research/manufacture UI checks or historical route replay.
- Exact common origin proposal blob 3236dac8e093d8e27f8e482c24dc6f77b5bb888c; test token xpz-c-common-map-guard-1 (not a release version).

## Actual inputs
- Legacy research acquisition index public/research/acquisition-index.json blob 7f38a2e90ff41ca4fc98816ab38e4a49b3c6e40b; 4612 topics.
- Facility index public/data/facilities-index.json blob e5259c56a5f25ae30fcb98f9cd283e23d942e760; 115 facility entries.
- Legacy manifest public/items/data/manifest.json blob f1dc7886fd9a581ca6a5fd2a349c1f13bfff7c16. All legacy metadata agrees on v.o1.1.1, OXCE8.6 (manifest and facility index), source SHA256 b2f262211bc83e1d78e0cd4431b50736935881cb399eb0d083f147ee22521c14.
- Actual modern research index public/data/research-v2-index.json blob 3469de6013a0e8ae963889fbbe83be84de4b6a5e supplies the negative-control metadata (v.o2; metadata SHA256 a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e); not injected into legacy data or used as a legacy rules source.

## Execution and corrections
Existing isolated bare workspace D:\workspace\xpz-c-repro-67f89425.git:
`node --check XPZ-C-0001-rev49-legacy-ui.mjs && node --max-old-space-size=4096 XPZ-C-0001-rev49-legacy-ui.mjs`
Actual Edge 158.0.4370.33. Pinned source/data via loopback HTTP, same browser context warmed before source swap, HTML no-store and assets max-age=3600 intentionally forced, not measured production cache policy. Script wrote actual RESULT directly into XPZ-C-0001-rev49-legacy-ui-result.json. Final exit0, 8 PASS lines and RESULT ok:true.
- First attempt at /research/#research=STR_RECRUITMENT redirected to the v.o2 research page before the proposal. Inspected pinned public/research/index.html: unversioned research links deliberately redirect, version=legacy/v.o1.1.1 or story query preserves archive. Corrected the probe URL to /research/?version=legacy#research=STR_RECRUITMENT and asserted the destination path. This is not a guard regression.
- Second attempt: actual old legacy Recruitment completed 6 actions. Old Corridor instead had preexisting SHOP facility-source failure after 47 actions; a checker initially incorrectly expected a successful path and exited. Kept it unresolved, did not claim successful construction. Final run reused prior actual Recruitment full captured DOM SHA256 7d8a6e6abd0b481adea3c9070f01807c6571dc5c2a28e0e165f9cd1b3eae90b6; warmed old module URLs without repeating its chronology replay. Facility old/new DOM objects deep compared, Recruitment matched prior actual full-object digest.

## Actual results
| Selected source | Direct gates | Actions | Result preserved |
|---|---|---:|---|
| STR_RECRUITMENT | STR_JACKSTOWN_SCOUTING, STR_LOOT_DISTRIBUTION |6|conditional-replayed, no external item injection; 12 recorded completion events|
| STR_CORRIDOR | STR_BASIC_ELECTRONICS |47|unresolved, SHOP provider path unresolved, external specimen assumptions retained|
| STR_LIVING_QUARTERS_DAMAGED | STR_UNAVAILABLE |0|facility-construction-unavailable|

All three old/new comparisons match. Corridor digest 217baa4220b2725f0f67b08af0feaf905acc6ef35b0a4792766cfd67dec342fb; damaged quarters d664ae00c991a6552aefe8d0a2cc3ad71e250f0142b6a65dab3b40e8ef3380b8. Actual rendered old/new legacy pages requested none of the monitored modern soldier/index/catalog/research-v2/manufacture-v2 JSON paths. The shared engine is not a shared rules dataset. Prior v.o2 Recruitment test had 14 actions; current legacy Recruitment has 6.
- Actual proposed browser legacyFacilityResearchGate returned available:true,startingCount:2 for Corridor, and available:false,startingCount:0 for damaged quarters. This source gate classification is distinct from solving the entire research/physical construction path.
- Rejected actual modern metadata, mismatched legacy source hash, and incorrect direct facility research ID; all three negative controls passed. Do not bypass the preexisting SHOP limitation or synthesize missing specimens. It is not a new production fix.
- Actual dialog close controls verified (research drawer remains open after close). Six affected module paths on each proposed legacy detail all use new token; exact proposed Git blob requests verified for items/app.js, facilities/app.js, acquisition-tech-view.js, tech-research-chronology.js, logical-research-route.js, origin-witness.js.
- Final execution: 109 successful asset requests, 80 extra verified blobs, 0 JavaScript page errors, 0 server exceptions. Four 404s for absent optional items/data/manifest.json.gz; raw JSON fallback succeeded. No claim that all resource requests succeeded.

## Files and limits
Executed script blob cd33a06bc22f789f37856b214d9901110d793bdd; direct machine-generated result JSON blob c6b9c8bbeb60e1aad31f7ee48697efc8c07f1ee2 (SHA256 22b7cde39445b3ad8af4b0e26bfd7a35f16e783a3400761a2dd1cc53fb5ba00e).
Targeted compatibility only, not every legacy topic/facility, actual acquisition or construction, complete 55-file A candidate rollout, real hosting cache measurement or native gameplay. No production, main or shared ledger change. C official status review_pending.

## Next
Revision50 A explicitly requests C review of B46c7d06b residence report and exact two narrow engine replacements, map projections and native bounty evidence before separate integration. Prioritize inspecting the exact B evidence and testing the proposed changes against the existing C common receipt identity and rollback semantics (one book/one sword, repeat and cross-month behavior, source-bound staged completion), without doing A's integration or B's emancipation/knight search. Do not re-run A CI47845804521 or completed C tests without changed input. Preserve earlier route witnesses and conditional/non-certified status. A owns final admission and integration.
Six of eleven common-overlay HTML entrypoints have targeted compatibility PASS (forward, soldier modern, research-v2, manufacture-v2, legacy research, facilities). Remaining five: items-v2, legacy items, legacy manufacture, manufacture-v2/planner, captains. Continue targeted remaining UI version-isolation/gate tests after coordination priority. Keep Corridor's SHOP path unresolved unless a separate source-bound fix is validated. Recompute production acquisitionVersion/stateKey from exact accepted sources only; no deployment or main/ledger writes by C.
