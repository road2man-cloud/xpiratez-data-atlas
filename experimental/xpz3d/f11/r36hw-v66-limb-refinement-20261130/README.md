# F11 V66 — Secondary limb pose and skinned GLB

V65 full-character GLB is the production input (2,098 triangles, 1,104 vertices, 63 joints). This build retains all primitive triangle indices, UVs, vertex colors and per-vertex weights. The original user-supplied F11 GIF silhouette profile remains the 2D target.

V66 changes elbow, knee, wrist and ankle joint angles. It tests symmetric candidate angles for four pairs of secondary joints (R/L lower arms, lower legs, hands and feet). A two-pass coordinate descent minimizes the front-view weighted silhouette-row endpoint error over the supplied sprite profile, with zero-angle baseline included. The existing upper-arm and thigh pose from V65 is preserved.

All six mesh primitive rest positions/normals, local joint transforms and the 63 inverse-bind matrices are updated together. No new mesh or disconnected element is introduced. Any candidate not improving the sprite silhouette preserves V65 instead, and the script refuses to publish an identical result.

The static CPU preview is not the native S2 runtime, and the sprite perspective/camera mapping is approximate.
