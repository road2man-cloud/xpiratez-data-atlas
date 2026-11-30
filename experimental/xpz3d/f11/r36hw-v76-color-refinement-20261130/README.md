# F11 V76 — head/skin color and hair atlas refinement

Derived from V75 (`6df1df939b3013582a18827c4affe6306071358f`). Face and skin material base colors matched to eight upper body/neck color samples. Eight wrist connection vertices receive local color correction; 43 hair vertices receive a subtle height-dependent neutral tint. The original 256x256 green strand atlas is preserved except for a symmetric eight-pixel edge blend on both horizontal sides, eliminating the measured wrap-edge difference. Hair minification filter set to trilinear mipmap filtering. All positions, indices, normals, UVs, skinning, and non-target colors/textures preserved. 2100 triangles, 1116 vertices, 63 joints, zero embedded animations.

Reproduce: `node source/build.cjs V75.glb output/R36HW_F11_V76_COLOR_REFINEMENT_2100.glb` (dependency-free PNG decoder/encoder included).

Original sprite GIF not available for direct comparison; palette matched to existing model, not a verified original sprite match. No S2 import, render, or mipmap behavior tested. Original BIN retained; obsolete atlas and accessor data remain, increasing file size. See `reports/build.json`.
