# F11 V70 — embedded motion clips

This separate model retains V69's entire original BIN payload, geometry, weights and 63-joint rig. Four native glTF animation clips are appended: idle, arm bend, leg bend and alternating limbs. Open the GLB in an animation-capable viewer and select a clip. All use local joint quaternions, loop endpoints and 30 Hz nominal sampling. Alternating limbs is an in-place synthetic exercise, not a foot-locked walk or imported S2 motion. The static V69 remains available. No native engine animation compatibility or collision-free movement is claimed.

Reproduce with `node source/build.cjs path/to/V69.glb output/R36HW_F11_V70_MOTION_CLIPS_2098.glb`. No dependencies.
