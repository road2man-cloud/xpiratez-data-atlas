# XPZ-C-0001 rev46 — saved Reject / Embrace common guard compatibility

Status: three saved candidates passed the isolated rev40 common map-claim proposal. Existing canonical ALT4 replay and A research searches were not repeated. Two actual executions, not a claim of one all-green process.

## Inputs and concurrency
- Start main d2d553bd9f404ce86d88df241d93066e39d99e25, ledger revision 46 (blob 638cd215fcd06367eaeae34c76b18310bc1caa95); C parent 20d54ac70a04bea4b756e2fa5cbe599b17355f92.
- At save check main f949bd8630d093772e258d2cee75543e72ea300a, ledger revision 47 blob e996e3ea4597236f32235b85284cad8c995718cb. A active CI 47802220400 / 146570920305 is not repeated. C status review_pending.
- Runtime base e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b; exact artifact input overlay 5ed6e15c88f3d890e908ffb16aca079cfe431e8f (direct 6d30b4a4bbacb5c06d3b6226ce26136eb4ccb89c; seed d3e0e001e9ea2ead5fe92a8847875b93d8b9146d). This is the artifact's pinned version, not a refresh to the newly observed main.
- Exact proposal origin-witness blob 3236dac8e093d8e27f8e482c24dc6f77b5bb888c; source metadata a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e.
- A artifact 16046913545 run 47793220936: independently downloaded ZIP 51719 bytes, SHA256 92514bf8c004cd09e186cbdd98148356d9e9a67cce75d1011992fb6d3f6b3a2d; result JSON dual-refresh.json 833838 bytes, SHA256 c34fe26879dab9d567eadde1fdb2634d9f0787a0ce5e293a1d8dc52234f00cbb.
- A artifact 16050233134 run 47800911561: independently downloaded ZIP 52571 bytes, SHA256 3e9cca2134d9ebdb7f76d5010753eec21cff9a0a74a052719b8795716314fdcd; result JSON red-recovery.json 840714 bytes, SHA256 72af738fba56de8fbd7aadddef9b0308cb9b888f0a197ee0a4233e15c8e2ce28.
- Runtime source proof 72 origins; 7 actual data requests resolved; 80 verified Git blobs by end of second execution; no missing fetch paths.

## Execution
Node v24.16.0, existing isolated bare repository D:\workspace\xpz-c-repro-67f89425.git.
First command: node --check XPZ-C-0001-rev46-dual-frontier-common-guard.mjs && node --expose-gc --max-old-space-size=4096 XPZ-C-0001-rev46-dual-frontier-common-guard.mjs
The initial source SHA256 was 5a2afba7ffaffbc7d81d8c9029fdae2a3481e7b6d1a164c10de3f4b243a57828. Reject month30 emitted its successful CANDIDATE result. Embrace month30 reached the end of replay but the checker mistakenly asserted STR_ETHEREAL_COMMANDER stock0; actual 1. Exit code 1. A's exact source tools/test-parallel-XPZ-A-0003-red-keycard-source-recovery.mjs at c0f433e889c6a43b20fdec8778f693be778dee47, blob 18e74a0640430295add180614875b29a6b528dc5, defines COMMANDER=STR_SECTOID_COMMANDER. Corrected the assertion to the source-defined ID and artifact expected stock; added --embrace-only selection to avoid repeating successful Reject.
Second command: node --check XPZ-C-0001-rev46-dual-frontier-common-guard.mjs && node --expose-gc --max-old-space-size=4096 XPZ-C-0001-rev46-dual-frontier-common-guard.mjs --embrace-only
Exit 0, two CANDIDATE results and RESULT ok:true. Month33 exact prefix equals month30; only its 3 additional actions executed. Across successful paths, 4197 append actions excluding undo/reappend checks and the interrupted first Embrace attempt.

| Candidate | Actions | Research | Month | Difficulty | Map claim keys | Old producer key matched | Undo/reappend |
|---|---:|---:|---:|---:|---:|---|---|
| Reject |2140|1430|30|1|20/20 distinct|yes|yes|
| Embrace |2054|1377|30|1|17/17 distinct|yes|yes|
| Embrace later |2057|1377|33|1|17/17 distinct|yes|yes|

Actual live producer identity using same pinned input versions:
- Old acquisitionVersion 6f4b65b88a498d27f451f66db480733adc68a23cb776253e876759689390d4a3
- Proposed acquisitionVersion bdfd6067656e123447d838dddb8729b9df5808afb22cee5e2b040940f110931a
- Reject month30: original f5b877e39ffcfeece389d5630d3f45e494f6061d643a69f38f3900c24278963e; proposed 42fc77b8c3b7b1bc14c180fa7e88af9b8cdef0e4398e364c800702ec75b8cac3.
- Embrace month30: original 3a8e7aeeb52d485bcee140db5f7e864bd30a7656371f9cdada22df5940f6595f; proposed 4855d8ff7e2b159ace02c89f83a6ab31a2679f916d26b719c49282984254d144.
- Embrace month33: original cdb13218b4e4047d377dc65602a069d62bac119d084b97990788b8cb4dd11778; proposed a67e36779c8c73e154570eb8e7586fa106a733dcbd18abb5ee14a9379a21244b.

Every successful path preserves the artifact's exported route exactly, the ordered map claim keys at every step, and the original producer stateKey computed with the old version from the actual proposed live world and receipt history. New stateKey differs, and last-action undo/reappend restores it. Both branches stay mutually exclusive. Reject GNOME4, GDX010 false, red card true; Embrace GNOME1, GDX010 true, red card false, sectoid commander stock0. No pending free award.

## Limits
This verifies source-bound saved routes against the exact isolated proposal, not actual gameplay, all possible difficulty variants, arbitrary serialized legacy checkpoints, comprehensive world-field equality beyond the producer identity, or production integration. The latest main advanced during execution; no claim that its new inputs have been adopted. First Embrace failure was a checker ID error and has been disclosed; successful retry is separate. No old artifact modified, no production code, main or ledger edits. A retains final integration/admission; B/D retain assigned acquisition paths.

## Next
Inspect production world/checkpoint serializers, replay/import and alternate origin-witness callers for mapClaimKeys preservation or exact reconstruction. Verify real saved checkpoint recovery and old cache behavior before A integrates; coordinate A's active CI 47802220400 / 146570920305 and do not duplicate it. Do not rerun same successful paths without changed inputs. Preserve exact pinned artifacts; assess later source projection candidates only when available and not being independently verified. No main/ledger edits; C review_pending.
