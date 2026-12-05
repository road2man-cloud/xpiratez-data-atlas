# V78 explicit head-remap native admission

Head remap producer run 47447534440 / artifact 15900496601 passed.
The original exact-count guard is unchanged. Separate HeadRemapAdmission
checks canonical triangle corner mapping, exact position/normal/weights/
joints, exact tile UV, neutral color, recomputed tangent basis and 4248
weight records. Failed admission clears the ready flag. Native entry
requires four caller-trusted SHA256 pins and exact byte sizes before
reading stable read-only files. It uses the original bounds because
all referenced positions are preserved. The new serializer reuses the
actual chunk verifier; no old object is rebuilt. Native material and
texture binding are not included.

Actual Win32 MSVC fixture compile/link/run passed: 13 rejected mutation
cases, 4 SHA/size cases, 117609-byte native chunk round trip. New entry
and test object only; existing DB object and R138E libraries reused.
No actual model data was transferred to the PC. No actual V78 package,
model or render was produced by this diagnostic.

Hosted job tests the actual existing original and remapped XSV1 with
the new portable admission, then generates trusted input pins from
the fixed successful artifacts. It does not regenerate any model or
run the native engine. The pins are only as trustworthy as the fixed
artifact provenance and must be supplied by an authorized caller;
do not compute expected pins from arbitrary local files.

Next: check hosted actual admission result and pins, implement actual
native texture/material registration (including original body diffuse
and remapped head diffuse), then isolated full model execution using
authorized inputs already present. No repeat of prior diagnostics or
denied model transfer. Native actual serialization, GPU loading,
CreateSkin and screen output remain unverified.
