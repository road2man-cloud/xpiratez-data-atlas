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


## Incremental local Win32 verification (2026-12-06)

Verified on the approved pre-existing local S2 build environment in an isolated directory:
`D:\daphne_auto\_f11_v78_remap_compile_20261206_pr176`.

- Existing working tree `D:\daphne_auto\xpiratez-data-atlas` was found dirty/outdated and was **not modified**.
- Existing native object hashes: `XPZV78S2NativeEntry.obj` = `aca73fe08aebe090b6eb426f0d177592c7a78713b79b04f54222f6dc5402b0d9`; `NativeDBCheck.obj` = `0165c07c9dd32a262ca50f47d7e8eff305715e48f49c3c29007f01bcd8387c84`; both match stored native link receipt.
- The new `XPZV78S2HeadRemapRuntimeSmoke.cpp` compiled with MSVC Win32 x86: `cl.exe` exit `0`, object `298489` bytes. Existing engine-header codepage warnings C4819 appeared.
- First link **failed**: missing four `NWinFrame` imports, `LNK1120`, exit `1120`. Root cause: the manual link omitted a native support object. Reused the previously existing `stage35-r23r-no-mouse-safe-run-20261107/engine-overlay/WinFrame.obj` (SHA-256 `78343b8057dbc0eec6d26f6f5655d97ab5dbe2f88301eb2ff592ad16822488ca`).
- Incremental link with `WinFrame.obj`, previously verified head-remap entry object, baseline native entry and DB objects, and `Main-r138e.lib` **succeeded**: `link.exe` exit `0`, isolated EXE `7320064` bytes, SHA-256 `6b4132ca0124374b6a59293cba52332a4535a11c8de76029149c9e34ac66d2e4`.
- Map verified `BuildV78HeadRemapPreviewPackage`, `BuildV78LoadedPreviewModel`, and `BuildV78OverlayBytes` symbols.
- Initial launch without runtime DLL search paths exited `-1073741515` (`0xC0000135`, missing dependency). After using pre-existing legitimate Silent Storm and `_implibs` DLL directories through the **process environment PATH only**, launch with no arguments logged `V78_RUNTIME_FAIL phase=usage ... exit=2` and process exit `2`. This is an intentionally rejected CLI invocation, **not** a successful model load.
- The original CLI usage error text incorrectly named the older flag; corrected in the GitHub source. Also fixed the incremental script's original native link receipt lookup to `../reports/native-s2-link-20261204.json`.
- No V78 input was loaded or transferred. No actual native model serialization, overlay creation, GPU texture import, `CreateSkin`, or rendering executed.

Next: add explicit runtime DLL environment/path setup to the isolated invocation (do not copy protected runtime DLLs to the repository), verify the updated build script end-to-end with the existing support object, then run only with already-approved accessible V78 inputs and log each gate. The isolated EXE is a local validation artifact, **not** an official live game build.
