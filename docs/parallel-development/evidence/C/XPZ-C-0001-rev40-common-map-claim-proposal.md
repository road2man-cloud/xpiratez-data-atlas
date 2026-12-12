# XPZ-C-0001 rev40 — isolated common map receipt guard proposal

Status: proposal executed in isolated virtual modules; 14/14 focused regression checks passed. No production source or branch integration change.

## Input and nonduplication
- main 774755aa10f160b7e6356819c9113c9a0d892d31; ledger revision 40 blob ba8f1a7246b5f935db710a212072d82d7f08812d.
- C parent a376f773cae64bacc17fc61f0f035f5986f2abc5.
- A latest input candidate e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b (pinned for execution); A Hyperwave frontier 55c0e3806b283aa5dab519b33d5241a5fcd38967; B 5e92630a1d6ef2601d10aa1fd2db431cf883b9f5.
- Ledger: prior A forward guard and latest-input CI passed; A owns branch-aware Reject/Embrace reconciliation and final integration. Do not rerun unchanged A CI or C rev37/rev38 evidence. C continues additional engine caller review.
- Exact source pins: origin-witness.js ec0c405197f3ecdf476c0b046d04297541a4ef43; forward-core.js 229444f907104e9767b6c16a2f77a59d1f44e639; specimen-supply.js 09d50354f298399314a1948975908f3ba3ba3820.

## Proposal
The diagnostic uses Node registerHooks and actual Git source bytes. It applies four uniquely matched replacements to origin-witness.js only, in a virtual module. Every loaded Git source is verified against its Git blob SHA1. Both unchanged and proposed module trees are executed independently. Candidate source generated deterministically by the diagnostic:
- Git blob 3236dac8e093d8e27f8e482c24dc6f77b5bb888c
- SHA256 2dcc3e1d5c074bace11dece502b66f5e205467c71ed0416f27beb22e03e31f89

Changes: reuse mapSpecimenClaimKey; reject mixed map/facility evidence before facility branch; reject repeated validated claim keys; add immutable mapClaimKeys array only after successful receipt. No change to research IDs, source gates, candidate limits or acquisition definitions. A forward guard remains intact. New messages are English in this isolated proposal; localize on adoption.

## Actual execution
Node v24.16.0, existing isolated bare repository D:\workspace\xpz-c-repro-67f89425.git.
Command: node --check XPZ-C-0001-rev40-common-map-claim-proposal.mjs && node XPZ-C-0001-rev40-common-map-claim-proposal.mjs

Successful tool return; emitted JSON schema XPZ_C_REV40_COMMON_MAP_CLAIM_PROPOSAL_V1, passed:14. 16 distinct original source modules verified. No actual game acquisition asserted: synthetic fixtures exercise real engine functions.

| Check | Result |
|---|---|
| Exact duplicate: direct and origin replay | PASS |
| Irrelevant deployment decoration | PASS |
| Bounded alternate script | PASS |
| Legacy fixed implicit/explicit placement | PASS |
| Distinct valid receipts preserve world excluding new metadata and trace | PASS |
| Failed source never reserves receipt | PASS |
| Mixed facility and map evidence rejected before bypass | PASS |
| Legitimate recurring next-month receipt | PASS |
| Bounded receipt rejected across months | PASS |
| Purchase clone preserves previous claim keys | PASS |
| Birth cache cold and warm reject duplicate | PASS |
| Birth cache sibling isolation, independent valid receipt | PASS |
| Forward rollback and restore, unchanged exported route | PASS |
| No-map route world schema unchanged | PASS |

## Limits and integration risks
The candidate adds a world field only after the first approved map receipt. Existing full-world comparisons/serialized checkpoints may therefore differ. The production workflow stateKey explicitly hashes receiptState() from history plus selected world fields, not this new field; origin-witness.js is an acquisitionVersion hash input. Source adoption must invalidate old acquisition identities and verify new actual state keys. This inspection is not a new full canonical replay or live key calculation. Legacy world-only snapshots without receipt history cannot prove previously collected keys; do not silently initialize a populated legacy snapshot as claim-free. Restore/export from actual chronological actions should reconstruct keys. Do not remove A forward guard until all other mutators and restore paths are verified. Fixture checks do not establish all actual campaign pathways or performance. No broad caller enumeration, production code changes, actual game certification, deployment or final admission.

## Next
A review before integrating origin-witness changes. C can first execute the proposal on actual pinned canonical 2110-action route and preserved conditional candidates (2134/1427, 2137/1429, difficulty/month alternatives) using authentic runtime/index/registered sources and artifact hashes, avoiding concurrent A route search; compare export and world except exact new metadata, calculate production acquisitionVersion/stateKey, verify legacy checkpoint restoration, event/career mutations and birthCache on actual routes. Audit existing common replay callers and whether full-world storage serializers preserve/reconstruct claim keys. A owns final admission and main/ledger; B owns supply path work. Preserve all candidates, quarantine actual collisions with exact index, do not rewrite or silently drop them. C status remains review_pending.
