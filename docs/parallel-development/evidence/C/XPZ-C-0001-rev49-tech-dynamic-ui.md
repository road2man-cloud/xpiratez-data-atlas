# XPZ-C-0001 rev49 — actual research/manufacture detail dynamic module rollout

Status: targeted browser regression PASS 5/5; C review_pending. Production unchanged.

## Inputs and concurrency
- Observed main 94bc606d83c0628e7adfbaeedac50f0d6a894e5a; ledger rev49 blob 1c46afc468a3091321b80d54749d06730d6ea31c. The latest main commit lists only docs/parallel-development/ledger.json. C parent 04ff9f5ebdbbc302dd0ab35f5c5a905109e834c8.
- Pinned A runtime 3969fe3e73635f7ec152d485ff8a6bb2a1f12035; A40 at save fad3f9efa190ec3a3f4f257970ef52bb3807aa7b, B at save 46c7d06b9b18536c4d72e919a211efe0e70b841f. Start/end heads unchanged. Ledger records successful A CI47825898321 4/4 and projected 2106/1395 month34 knight witness. No A/B research or integration rerun.
- Reused prior graph report 42581774d55cc17c8d76079b1942e8854b6c2673, pinned graph main 74be2feef55da3bdafcc2f3f93237ee59eb54bdf, all 42 virtual overlay blobs and 66 URL edges regenerated and hash-matched; no repeat full inventory or passed forward/soldier UI probes. Exact origin proposal 3236dac8e093d8e27f8e482c24dc6f77b5bb888c.
- Two source indexes independently pinned and hash-verified: research 3469de6013a0e8ae963889fbbe83be84de4b6a5e, 4629 entries; manufacture 9e7aa0d7bb6c6b5a456ddbaaec972c4be3939984, 2175 entries.

## Actual execution
Existing isolated bare workspace D:\workspace\xpz-c-repro-67f89425.git:
`node --check XPZ-C-0001-rev49-tech-dynamic-ui.mjs && node --max-old-space-size=4096 XPZ-C-0001-rev49-tech-dynamic-ui.mjs`
Exit 0, five PASS lines and RESULT ok:true. Edge 158.0.4370.33. Actual HTML, JS and data served from loopback using pinned Git bytes; first both old pages loaded, then common overlay served under new version token xpz-c-common-map-guard-1 in the same browser context. HTML no-store, assets max-age=3600 deliberately forced (not real production response policy). Actual search and row button interaction opens both details, waits for real chronology output, compares full DOM data, clicks close.

1. PASS — old actual research detail opens and replays selected source gates
2. PASS — old actual manufacture detail opens and replays selected source gates
3. PASS — proposed actual research detail preserves full chronological text, source fields and gate status; new module URLs verified
4. PASS — proposed actual manufacture detail preserves full chronological text, source fields and gate status; new module URLs verified
5. PASS — actual classic-script dynamic import chain fetched exact proposed bytes through warmed cache

| Actual selected row | Source requirement | Steps | Result |
|---|---|---:|---|
| STR_RECRUITMENT (고용) | STR_JACKSTOWN_SCOUTING, STR_LOOT_DISTRIBUTION |14|conditional-replayed|
| STR_BANDIT_BOY_ROBBERY (강탈: 양아치) | STR_BANDIT_BOY research + 1 STR_BANDIT_BOY item |8|conditional-replayed; ready|

Both paths report no external item injection, not actual gameplay certification. Research cost5, points50 and free award STR_DIVERGING_PATHS preserved. Manufacture has time5, cost0, requiredItems STR_BANDIT_BOY:1, producedItems STR_BANDAGE:2 and STR_CREDIT_CHIP_M:1 in source; actual UI tests research and simultaneous required stock only, not target manufacturing/consumption or a game award. Scope warnings retained.

Full captured old/new detail objects (fields, source metadata, full chronological text, status, paragraphs, milestone text) are deep equal. Exact DOM digests:
- research 44164ca4b73f3e92f1db65ff25b32cdc6526c6a8c9df1e92184aa7a9e62090f8
- manufacture 2ac8d83495d0766ec6f4f3725350843d03f56a3d517c509d664e2952481fde9c

Observed six affected module paths per proposed page, all on new query token; real server requests confirmed exact proposed blobs for the four-module chain:
- public/tech-v2.js 0d0c90eeafac1c817d612a8ebe0ed80d2fc22fc7
- public/tech-research-chronology.js caf2080966dd788c15df33bd550cc9d42ee69abc
- public/soldiers/modern/logical-research-route.js eb73b5905bf11cb4b3f9839e853a68078682316c
- public/soldiers/modern/origin-witness.js 3236dac8e093d8e27f8e482c24dc6f77b5bb888c

59 successful asset requests, 35 extra verified asset blobs, zero JS page errors and zero server exceptions. Four 404s for optional absent soldier-source-catalog.json.gz, raw JSON fallback succeeded every time. Initial local worktree index lookup failed ENOENT; exact object/GitHub blob access recovered the inputs. No additional retry of the actual browser test was needed.

## Limits and next
Only two selected v.o2 rows tested, not the full research/manufacture catalog, every gate type, actual production action or all 11 affected HTML entrypoints. No production source, main/ledger change, real cache policy measurement or native game certification. The test uses exact previously verified A baseline and common overlay, not the new A40/B route integration.

Remain C review_pending. Four of 11 HTML entrypoints in the 42-file common-only closure have targeted browser PASS (forward, soldier modern, research-v2, manufacture-v2). Reuse exact prior overlay, inspect and execute remaining seven distinct entrypoints: captains, facilities, items-v2, items, manufacture, manufacture-v2/planner, legacy research. Prioritize cross-version v.o1.1.1 legacy Research/Facilities chronology and v.o2 item general/purchase gates, since the shared engine also serves old rules and must not cross-contaminate versions. Compare pinned old/new outputs and warnings, distinguish preexisting failures from regressions; do not repeat the four passed pages absent changed inputs. A owns integration/admission and now handles exact A40/B suffix; no duplication. 55-file full-candidate rollout is only an impact plan. Recompute production identity only for exact adopted source bytes. No main/ledger edits or actual game certification.
