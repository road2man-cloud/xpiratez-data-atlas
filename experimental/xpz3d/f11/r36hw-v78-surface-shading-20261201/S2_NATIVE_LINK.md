# V78 actual object and link checkpoint

Previous hosted run 47345557334 failed at XPZV78BindInput.h hash check.
The exact Git blob SHA-256 equals the prior actual compiler receipt
(67743bb1cca0427ee2bf17fec7c4bc4eae5bf6276936f07a58c3c131b59f3324).
The archive extraction failure was not independently isolated. Use
git cat-file blob via a binary subprocess instead of archive extraction.
Never relax or replace expected header hashes.

Actual local Win32 MSVC /c compilation:
- XPZV78S2NativeEntry.obj: 615730 bytes, exit 0.
- NativeDBCheck.obj: 1310510 bytes, exit 0. Reuse the previous isolated
  BasicDB.cpp copy with the native overlay writer appended.

The entry translation unit joins existing validated resource, package,
and overlay adapters. It does not generate a new model. Explicitly
retain both entry functions with linker /INCLUDE, then link the new
objects against the existing native R138E Main archive and previous
Win32 link dependencies. Link exit 0, executable 7404544 bytes.
The link map confirms the two entry functions and BuildV78OverlayBytes.
The executable was not launched. No runtime hook, package generation,
database activation, material/texture conversion or actual scene render
has been demonstrated. Do not classify this as a working F11 model.

Local scratch: _f11_v78_native_compile_20261204_c7ea9e9f under daphne_auto.
Original engine/game files and prior model artifacts are not replaced.
No engine source or proprietary executable/object is published.
Build-V78NativeLink.ps1 packages the same command sequence with
caller-supplied authorized paths; the packaged script itself was not run.
Hosted Actions checks Git bytes and receipts and packages the source-only
handoff; it cannot reproduce the private engine compilation or link.

Next gate: isolated runtime invocation of BuildV78PreviewPackage after
database initialization using actual XSV1/XSB1 and free IDs; load package
and overlay through real engine, verify native loader output and actual
CreateSkin with a real pose source. Do not repeat /Zs or portable tests.
