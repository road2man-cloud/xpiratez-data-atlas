# F11 V65 — Sprite-guided posed skinned character (2098 triangles)

Target: `reference/body500_F11_pir_profile.json` from the user-provided original green-background F11 GIF (SHA-256 in profile). The visible pixel mask has head around x=79, shoulders at y=64, hands ending near y=96, and two distinctly spread legs below y=100.

## Production improvement
The previous V64 GLB still has near-horizontal arms in its static bind pose. V65 evaluates twenty A-pose candidate combinations by directly projecting all six current skinned primitives onto the orthographic F11 sprite image space. It selects the pair of shoulder and thigh rotations with the lowest **row-envelope left/right silhouette error** against the actual original sprite profile.

It then updates the four limb joint **local rotations**, the skin's 63 inverse bind matrices, all six primitive vertex positions and normals to the new bind pose. GLB topology, UVs, vertex colors, weights and 2,098-triangle cap are unchanged. No floating body features, duplicated primitives or high-density remeshing.

The A-pose comparison is grounded in observed pixels but relies on an approximate orthographic pixel-to-meter mapping using model height. Native S2 animation/export validation is not claimed. Preserve V64 for workflows requiring the previous default pose.

Files:
- `source/build.cjs`: skin-aware pose generation and 2D-silhouette optimization.
- `source/package.cjs`: compact the generated GLB and assert rig/silhouette properties.
- `source/render.cjs`: actual GLB static front, oblique, chest and pelvis renders.
- `reference/body500_F11_pir_profile.json`: measured actual input sprite silhouette.
