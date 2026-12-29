# XPZ-B-0001 followup-77

2026-12-10. B parent ba32f8770ab273d0721560d125c25894b2b549fe; A pinned 20e2eef844bfe93fde567cc867d083821c22bccd; main pinned 0a5887a7ad6b916b9d3964a45c4db37245a8fb03. Existing staged blobs ddb120b0c7def5a639116e9c085799013ae7a819 and 09d50354f298399314a1948975908f3ba3ba3820 independently unchanged.

## Actual new work
- Diagnostic test reproduced rejection of STR_NEWSPAPER with one held sample; zero-cost gate rejects it despite raw needItem/destroyItem, no requires/dependencies, 32 direct rewards and 1 protected reward. Seven-action difficulty-1 prefix has no eligible newspaper map routes and zero stock; no acquisition claimed.
- Native source verified: RuleResearch defaults cost 0; NewResearchListState lists available projects with empty requirements and opens ResearchInfoState; ResearchInfoState reserves held item, ResearchProject step completes if spent>=cost, Base::removeResearch does not return consumed newspaper, Geoscape handles getOneFree before source; SavedGame queues zero-cost completions separately. See prior checkpoint and proposal raw/native hashes.
- New narrow proposal modifies only isolated campaign-proof.js and event-chronology.js, granting source-verified first-time STR_NEWSPAPER lab eligibility only for exact projected raw rule, metadata/hash and physical item identity, known active research state, not already completed or ongoing. Ordinary eligibility and existing sample consumption/free reward order remain. No production edits.
- Actual isolated regression 28/28, 0 fail, runtime missing []. Tests include source pending-before-free, one sample consumed, valid/invalid/protected/random free outcomes, duplicate/disabled/ongoing/missing item, rollback by undo, tampered rule/hash and unrelated zero-cost/forged observation refusal. Fixtures only, not candidate acquisition or native game execution. Repeated newspaper project (even with additional legitimate rewards) intentionally out of scope, not declared impossible.
- New source and evidence hashes:
  tools/test-parallel-XPZ-B-0001-newspaper-diagnostic.mjs sha256 192e581709f809593c8fe7e21c3daf08fa42ac0c5ffdba491110af67d1e6c86c blob 7fe7746913c9d8a3a4293536fb0fee46928fc2f3
  XPZ-B-0001-newspaper-diagnostic-result.json sha256 937574e0803a58c10b41e27a69a6eb4eca3f11572d73e0cbd72ee79e482a2937 blob ee60bb11d8b5bb6ec5a6da7b0e889cbaedf41f91
  tools/XPZ-B-0001-newspaper-zero-cost-proposal.mjs sha256 75dc684403a22ed4b651c70d08453f8161931c2d17b09ce34215aaa96c48d4fc blob 70fc61b7c3a6072883f465a24f8a4a752206a289
  tools/test-parallel-XPZ-B-0001-newspaper-zero-cost.mjs sha256 d728d593ba13d729e459d7332dc7cd6140c35b7d99205173276cce9273b5520e blob d443a75b49b14585b5699a13c983fbdca41cd90e
  XPZ-B-0001-newspaper-zero-cost-result.json sha256 aa235f6a141193484cddd806c33b4cce4dae7f63f1fb03a36f6b73e4ee5ecaa6 blob fe51c841d566b33736fddbfabc3db08d7665b90d
- Existing 2211-action successful witness, 17-prefix screening and prior diagnostic not repeated. Native execution certification and main/A deployment not performed.

## Next
Register the five new source/result files and followup-76/77 in B only; result JSONs under docs/parallel-development/evidence/B/. Use expected parent and non-forced ref update, verify each path/blob. Then select a real newspaper acquisition witness by expanding the exact difficulty-1 prefix using source-bound research and mission rules, not synthetic stock; solve trophy/rank 03/04 and cloak. Validate both source-bound acquisition and corrected lab completion together, preserving RNG assumption. Alternative route can branch from ALT4 before dream-only action but do not rerun unchanged failed route. Shared A integration, full integrated candidate replay, CI/browser tests and authorized deployment remain pending.
