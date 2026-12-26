# XPZ-C-0001 rev48 — actual checkpoint restore and direct caller validation

Status: 10/10 passed in an isolated run. Production unchanged; review_pending.

## Inputs and current ownership
- main 74be2feef55da3bdafcc2f3f93237ee59eb54bdf, ledger revision 48, ledger blob fafadee4d34f32aa51b8dfef19060a2464e1bdc2; C parent d359b27747749ca94676701fda316a2e0a52fd8a. Remote heads rechecked before saving, unchanged.
- A doctor-duel candidate 3969fe3e73635f7ec152d485ff8a6bb2a1f12035; B 75487948055488e92addac910eaa45183cf21acd. A's successful CI47802220400 and its next 44-action integration are not repeated.
- Runtime base e1c3e6a34b4bbd9861f04f5c756fe265b5f8388b, common proposal 3236dac8e093d8e27f8e482c24dc6f77b5bb888c; latest main direct 6d30b4a4bbacb5c06d3b6226ce26136eb4ccb89c, seed d3e0e001e9ea2ead5fe92a8847875b93d8b9146d. Both equal the previously tested input blobs.
- Main workflow 89c1bd6a47f9185f9a7d83590fb6144cc28ef690; pinned A workflow f55199fb6fa50b7fcb317aa95cd28ad61bd91b83. Exact restore gate and serializer/save blocks are identical after removing YAML indentation. Foundation planner a791c585f5cb9731a1103aec114f802c3a7462cd; app 68e4d765e84c402ae43f7cf498235b7f8b41ee4c.
- Runtime source metadata a16408dc92af6f7377511843533c12749fbb43c79508b8c194f9680ca49c751e; 72 origins; seven runtime data requests resolved. No missing data requests.

## Actual execution
Node in existing isolated bare repository D:\workspace\xpz-c-repro-67f89425.git:
`node --check XPZ-C-0001-rev48-checkpoint-restore.mjs && node --max-old-space-size=4096 XPZ-C-0001-rev48-checkpoint-restore.mjs`
Exit 0, INPUT/RUNTIME/CHECKPOINT/DIRECT_SOURCE and ten PASS lines, RESULT ok:true. 80 verified source/data Git blobs, plus the separately verified current main workflow bytes. Exact original producer gate and serializer code are extracted and executed. Temporary file write and rename callbacks are in-memory test doubles; no actual production file is changed. Real canonical actions are used, not fabricated gameplay. Whole 2110-action replay already covered in rev42; this run executes only the 1637-action prefix needed for the actual first receipt and its JSON restore.

Actual legacy checkpoint: 2110 actions, no mapClaimKeys field; exact chronologicalHistory matches actions and yields 19 distinct keys. First receipt index 1636 (one-based action 1637), item STR_NEWSPAPER, month20, research count1163.
Receipt key: `["STR_NEWSPAPER",null,null,"STR_ATTACK_BANDIT_RAID","STR_MUTANT_POGROM_DISTRESS_NO_PENALTY","recurringTerrorNoPenalty1",20]`
A deliberately stale diagnostic world (the full legacy checkpoint state retained on a shortened prefix) is ignored by actual producer restoration, as intended. Direct source validation independently succeeds on this exact receipt after collection, isolating the claim guard as the rejection cause.

1. PASS — real latest-main and tested A producer save/replay blocks byte-equivalent after indentation removal
2. PASS — legacy full checkpoint history and action list reconstruct exactly 19 distinct receipt identities
3. PASS — actual producer rejects wrong action count or source metadata before replay
4. PASS — actual producer reconstructs legacy receipt from chronological prefix, ignoring stale diagnostic world
5. PASS — common direct replay rejects already collected real receipt, without mutating current world
6. PASS — legacy snapshot-only world without receipt history is insufficient and can accept duplicate
7. PASS — actual foundation planner clone and append reject real duplicate without branch mutation
8. PASS — actual producer save serializer preserves new field and complete world in JS record
9. PASS — actual forward JSON export/restore reconstructs exact prefix state and receipt identity
10. PASS — real receipt undo/reappend survives restore and removes only popped receipt

Serialized in-memory JS record SHA256 b39853dfb3918315e32dcf8571ed5cd0d5adcc391acc19d410a7d37e30f4693b. Exact world and route restored from JSON. Duplicate rejected without changing parent world; actual foundation planner clone and append preserve sibling branch. Undo releases precisely the first receipt; reappend restores prior exact state.

## Scope and residual risk
Legacy snapshot-only risk was demonstrated by deliberately removing mapClaimKeys from a live typed world (not by inventing a raw JSON-to-world deserializer): the proposed direct API then accepted the same valid receipt again. Current producer rebuilds from action ledger and does not use diagnostic state, so this is not evidence that production currently accepts that invalid checkpoint. The correct migration is validated replay, not adding an empty array to arbitrary old worlds. The app.js direct replay call was inspected, not browser end-to-end tested. Scoped working-tree search located app.js, foundation-research-planner.js and origin-witness.js. A subsequent pinned local git grep failed with unable to parse object; targeted pinned GitHub sources were used instead. No claim of exhaustive repository caller coverage. No full re-run of ALT4 or Reject/Embrace, no actual gameplay certification, final admission, production source change or shared ledger change.

## Next
Review non-forward caller scope and proposed adoption with A; specifically inspect remaining callers, including browser cache/deployed asset query versioning, and ensure no consumer restores an incomplete world as an admitted checkpoint. Keep legacy snapshot-only admission disallowed. A owns production integration; C can prepare a targeted integration review/acceptance evidence without editing A/main. Do not repeat rev37-48 passing tests without changed inputs. New Doctor X projected witnesses require separate exact overlay verification only after A's active work concludes. Preserve all original artifacts and current branch identities.
