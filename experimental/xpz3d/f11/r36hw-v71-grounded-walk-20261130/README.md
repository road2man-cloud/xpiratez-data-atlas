# F11 V71 — grounded walking clips

Appends two synthetic gait animations to the actual V70 GLB, preserving its four existing clips, all original binary bytes, 2,098 triangles, 1,104 vertices and 63-joint rig. A two-bone IK solve and iterative feedback from actual weighted sole vertices target stable stance positions; lateral pelvis sway, limited height adjustment and alternating arm movement are included. The root-motion clip travels 0.64 m per 1.6 s cycle; accumulate that displacement when repeating. The in-place variant is intended for an external locomotion speed of 0.4 m/s. Contact results are recorded at keyframes, not native S2. No toe-off, collision or native engine compatibility is claimed.

Reproduce: `node source/build.cjs path/to/V70.glb output/R36HW_F11_V71_GROUNDED_WALK_2098.glb`.
