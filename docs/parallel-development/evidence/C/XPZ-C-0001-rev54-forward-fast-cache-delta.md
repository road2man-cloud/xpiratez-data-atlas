# XPZ-C-0001 rev54 — forward-fast incremental cache delta

Status: PASS_STATIC_DELTA, conditional candidate only; no production change, adoption, deployment, or game certification.

## Pinned inputs
- main 3fc950addc5760a9beef8e44ac138bcdeb4778a5; ledger rev54 blob 019ca16ba32252f95af0b746d1c9dc8ddee8092c.
- C parent 09a4c7a6b5902f8ee1a8d5633859937e9781f186; PR170 OPEN/Draft/MERGEABLE before this work.
- A hardened/effective-identity ba7b60805fe0bb059717d239ad7507fd4175cd45; forward-fast acb59a92c1832d812582809bc26e3828f00e67a0.
- Existing whole cache plan blob 68f7d451c38c271a09ea1382c28e6f725a6274ea. Reused prior exact dependencies, three hardening patch targets, patch input pins and two main data roots.

## Findings and execution
The entire public tree diff between the two A refs contains only modified forward-core.js and added incremental-lab-frontier.mjs. Patch script pins unchanged. Existing A v3 evidence files match the production blobs exactly: core e2b2f7011c63ccbd30d8132f504823972ed6375f, frontier 35830376189b02e0aa208da8e9d68ddef79483ef. A actual-v3-result.json already records 2146 actions/1429 research, parity 2149 and targeted parity 108, 4799304 full vs 14627 fast gate checks, 5.697874x enumeration speedup only. Do not rerun those trials. No assertion of end-to-end speedup.

Executed node --check and the new script, exit 0. Verified 70 exact input objects, reconstructed all 62 prior effective and rollout hashes including virtual patches, parsed changed modules using bundled Acorn, and verified the old core import list is unchanged except for one added unversioned static import. New frontier has no imports. Prior external/unresolved references do not include its name. Added a new edge and refreshed all old version tokens to avoid reusing a previous proposal URL. Three existing incoming core imports now share a single versioned core URL. Rewrote the new core and 62 other managed files in memory. New proposal token xpz-c-whole-candidate-54-2, 63 managed files, 108 URL rewrites, 14 HTML roots, 61 paths different from main. Derived edge count 450 (449 pinned prior +1), not a fresh full-graph scan. Core proposed rollout 12c5037078432770f90e28d863ec1ef5a26a4f9f, frontier unchanged 35830376189b02e0aa208da8e9d68ddef79483ef. Before/after remote refs matched. Reconstructed once more solely to serialize the full JSON after the first output was truncated in display; no repeated broad research search or browser trial. Saved the complete 63-file hash list and 108 rewrites in result JSON.

## Next exact actions
1. Recheck main, C, both A refs and effective-identity decision. If unchanged, reuse this static result; no need to repeat the 63-file inventory. If adopted engine differs, compare exact effective bytes before using any of the results.
2. Reconstruct overlay from this script or saved result and prior patch inputs. Test browser module import with exact response blob for core and frontier, versioned URL, correct JS MIME and shared core identity via three importers. Exercise a warm cache with an earlier unversioned frontier or deliberately stale test fixture and assert new token fetches exact current frontier; distinguish synthetic cache setup from actual deployment policy. Exercise changed functionality only (e.g. short actual research candidate/undo path); do not repeat A's 2146 actions or 108 targeted cases.
3. Check actual Pages .mjs content type and cache headers once the adopted branch is deployed; no assumption of current production release. A owns final engine adoption, effective identity, ledger, production application and deployment. C remains evidence only. Mobile last-column width, final 14-entrypoint certification, approval and actual game completion remain open.
