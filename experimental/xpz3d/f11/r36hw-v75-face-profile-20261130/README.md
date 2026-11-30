# F11 V75 — face profile refinement

Derived from V74 (ffb501128e002f1d8a9709d673d058877f517d75). Two triangles reallocated from a closed interior mouth component to the external nose profile; one interior edge contracted and its freed vertex reused for 8 mm local nose relief. Four external lower-face vertices adjusted by 1–2 mm (one also shifted laterally), six vertex positions modified in total and twenty normals updated. Face only; other primitives, materials, textures, original skin weights and UVs preserved. 2100 triangles, 1116 vertices, 63 joints, zero embedded animations.

Reproduce: `node source/build.cjs V74.glb output/R36HW_F11_V75_FACE_PROFILE_2100.glb`.

Eleven view sample ray tests retained V74 eye visibility and found no exposed interior mouth samples. Nose relief is an inferred sculpt choice, not a measured original sprite match. No S2 import or visual render verified.
