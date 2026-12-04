# V78 native geometry input — source-based checkpoint

The validated XPZC packet is a flat-color static preview. Actual S2 source inspection establishes that the textured/skinned path uses `NDb::CModel`, geometry and skeleton record IDs, resource loaders, and a non-null animation source. Merely substituting the XPZC into CreateSkin does not work.

Confirmed private source references (SHA-256):
- Main/GView.cpp: 1dac89e4833406112fd4579c96fe82f04cbfd1b74e32c478126a26c9ef48329e — CreateSkin obtains geometry bind and skeleton resources by record IDs.
- Main/GGeometry.h: 40809ef391440d0238faf8dd62fcbeb07bede0484d6caed6874445951ad5851e — native geometry input contains position, packed normal/tangent basis, UV, four float weights and four byte joint indices.
- Main/GGeometry.cpp: 44c884c5c1f16662e362d311c8baef102631a34b19d9b0a9c84b89945e00f039 — native AssignGeometry quantizes UV, sorts weights and copies packed basis.
- Main/GPixelFormat.h: 79237bf96a441821d168d796acfa71595a31022397cfbd9876a2363bf5a16781 — CalcCompactVector is the native basis encoder.
- Main/GBind.cpp: b6755104f91f2925f26a5bcbf8e0814094ccb6b7f7fe49e57419930aca824995 — inverse binds are fetched through the Binds resource loader.
- DBFormat/DataFormat.h: 0d89421a2cdc70fabfac3e18bfeafd736a61932e6a123ae459abad7134833ed8 — CModel references geometry, material and skeleton records.

The exporter creates two XSV1 geometry inputs, exact embedded images, source skeleton and material metadata, and a report. A portable C++ reader and a separate engine-dependent bridge into CObjectInfo::SData are supplied. The bridge calls the actual engine compact-vector function; no proprietary source is included. COLOR_0 is retained separately in the vertex record because native SVertex has no corresponding field. Tangents are derived only where the source omits them; their native visual quality is not verified.

Remaining: compile the bridge against actual S2 headers, register geometry/material/skeleton resources without modifying existing game records, transform source inverse binds to native SHMatrix semantics, supply animation pose, and capture actual native rendering. XSV1 is not a retail game resource or a completed CreateSkin implementation. Existing XPZC, GLB and Blender evidence remain untouched.
