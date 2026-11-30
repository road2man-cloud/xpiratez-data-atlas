# F11 V78 — surface shading and topology repair

Derived from V77 (`41e5041247be4cc0523926986ffa0b566bf07ebe`). Removed two opposing duplicate faces and repaired the four-face edge without changing existing boundary edges. Local authored-normal corrections on 31 vertices and shared wrist normals preserved. Hand/neck roughness matched to body. All vertex positions, UVs, skinning, textures and eye data preserved. 2098 triangles, 1116 stored vertices, 63 joints, zero embedded animation.

Reproduce: `node source/build.cjs V77.glb output/R36HW_F11_V78_SURFACE_SHADING_2098.glb`.

Six negative face-corner normal dot products remain in the body (two below -0.25). The face mean normal dot decreased slightly despite eliminating negative corners. The orphan body vertex and previous unused data are retained for later compaction. No native S2 render or import tested. See reports/build.json for full metrics.
