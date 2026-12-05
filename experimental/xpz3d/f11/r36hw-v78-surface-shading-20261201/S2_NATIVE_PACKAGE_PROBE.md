# V78 actual native package container checkpoint

Prior DB probe handoff 47391364585 / 15870198281 succeeded.
No prior compilation, DB-only probe, or model generation was repeated.
A fresh process must load its base DB as a prerequisite to collision
checking; this is not a new DB-only test.

Compiled and linked only XPZV78S2PackageProbe.cpp against the existing
Win32 MSVC source headers, native entry/DB objects and R138E archive.
Actual process exited 0, no timeout. StageNativePackages created three
native .res files in a new isolated folder using the real UpdateFilesPackage.
Four independent diagnostic byte patterns (4095, 4096, 4097, 8193 bytes)
exercise the 4096-byte boundary. They are NOT V78 geometry or skeleton
data and must never be used as such or installed into the game.

The existing StageNativePackages itself verified package entry bytes.
The probe additionally confirmed that staging does not mount packages,
refused the existing staging root, cleared negative package/tracker
caches, mounted the isolated res directory, and read each of four entries
using both CResourceFileOpener and CFileRequest::Read. All eight byte
comparisons passed. The second geometry part resolved to packed key
125536 (60000 + 65536). Cache cleanup occurred before process exit.
The base DB modification time was unchanged; no full DB hash was taken.

The diagnostic packages and executable are local-only, not published.
No original XSV1/XSB1 was transferred, reconstructed or consumed; no
geometry decoder, async geometry loader, CModel, CreateSkin or rendering
was tested. This is a native package container test, not a full-model test.

Reproduction: compile only the new probe TU using the existing runtime
compile/link recipe and retained objects. In an authorized isolated
scratch folder with existing engine dependencies on child PATH, invoke:
  F11-V78-native-package-probe.exe --isolated-package-bytes-only BASE_DB BASE_RES NEW_OUTPUT
Require a new output directory outside the original game and a bounded
process timeout. Use this only as a diagnostic; never load its patterns
as typed model resources. Keep the outputs isolated from any live game.

Next: actual V78 geometry/skeleton/bind serialization and native decoding
through the already built full runtime smoke, with authorized, already
present original inputs. The DB and container layers are now separately
runtime-verified; do not rerun them. If original inputs are not available
through an authorized handoff, the full-model test remains blocked.
Do not retry a denied transfer via another route.

Hosted handoff adds only this new source/receipt/document to the previous
DB probe artifact. It does not compile the private engine or publish
diagnostic packages. The old link-handoff auto-trigger is narrowed to
its two exact receipt paths; workflow-only edits require manual dispatch
to avoid rerunning that already completed checkpoint.
