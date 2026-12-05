# F11 V78 head-remap runtime caller checkpoint — 2026-12-06

## Confirmed starting checkpoint
- Prior main baseline: `8e924e746e6e9c87dd551158e6ffa626ec930591`; prior admission Action `47549714551` passed according to the provided verified handoff.
- Newer repository commit `2ac2d080b94cd6bbc844c9af7da2eaf1e3adea68` was observed; unrelated work is not modified.
- Existing `XPZV78S2RuntimeSmoke.cpp` uses `BuildV78PreviewPackage`, i.e. **original** 327-vertex head. Existing `XPZV78S2HeadRemapEntry.cpp` defines the distinct admitted 1062-vertex entry.

## Changes in this branch
- `source/XPZV78S2HeadRemapRuntimeSmoke.cpp`: a separate, opt-in native caller retaining path/ID/collision/DB/geometry/bone/model gates, requiring a fourth remapped head input and invoking `BuildV78HeadRemapPreviewPackage` with all four externally pinned SHA-256 digests.
- `source/Build-V78HeadRemapRuntimeSmoke.ps1`: incremental Win32 build that reuses the original verified native entry/DB objects, compiles the new entry and caller, and checks the distinct native head-remap symbol in the map.
- **No change** to old original-count guard, original native runtime smoke, live game, or existing resources.

## Verification completed
- GitHub fetch confirmed existing symbols and signatures; new branch commits are present.
- Static review confirms four expected lowercase SHA-256 pins, separate runtime flag, new entry invocation and retained original link object; no actual MSVC compile, link, native data load, CreateSkin, or GPU draw performed.
- Existing actual V78 inputs were **not** transferred; previously blocked transfers must not be circumvented.

## Unverified / next
1. In approved Win32 S2 engine environment, verify `XPZV78S2HeadRemapEntry.obj` compiles and new isolated runtime links. If the old build receipt/object is missing or changed, stop rather than silently fall back.
2. Run only with four pre-existing approved V78 inputs. Check exact pinned sizes/hashes, native serialization, overlay, loader, and model gates separately.
3. Fix any actual compile/link/runtime failures with a small incremental change and record logs/exit codes.
4. Native V78 materials/textures, CreateSkin, real animation and GPU display remain separate unverified milestones.
