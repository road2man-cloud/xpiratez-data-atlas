# V78 native MSVC syntax checkpoint
Prior overlay plan run 47293996713 succeeded (artifact 15822110074).
The actual isolated engine source and local Win32 MSVC toolchain were used
for two small /Zs checks only. No full engine build or model computation.

Initial native Main check reported two C2248 errors: CFileSkeletonInfo and
CFileBindInfo have protected destructors. Use engine CObj ownership, not
stack lifetime. After correction NativeMainCheck.cpp and an isolated byte
copy of BasicDB.cpp including the V78 writer both returned compiler exit 0.
Existing engine C4819 codepage warnings remain. The original BasicDB.cpp
SHA256 was unchanged. The receipt binds the exact checked headers and source
hashes; no engine source or proprietary binary is published.

Check-V78NativeSyntax.ps1 reproduces the bounded checks with caller-provided
authorized source and Win32 toolchain; the packaged script itself is not
claimed to have been executed. On hosted Actions only verify the receipt
against checked-out headers and parse the script; actual engine source is
not present there. Do not report this as a hosted native compilation.
The resource-plan workflow no longer auto-runs for edits to the native-only
serializer header; manual dispatch remains available. The prior portable
artifacts are retained unchanged; the handoff contains the corrected header.

Next gate: emit actual object files in an authorized isolated build, link
against the real engine libraries, then execute native serialization,
package, DB overlay loading and actual CreateSkin. Existing material records
remain diagnostic only; texture mapping and render evidence are still absent.
