# F11 V69 — adjacent-joint skin-weight optimization

Source: published V68 GLB, 2,098 triangles, 1,104 vertices, 63 joints. V69 changes only existing paired limb influences in the body WEIGHTS_0 accessor. The source inverse-bind matrices are used for synthetic pose evaluation; rest geometry and the rig remain intact. Ten synthetic exercises drive optimization; four combined poses constrain the selected blend. Those four are selection constraints, not an independent final test set. The comparison is an area/edge distortion proxy, not a native S2 animation test.

Build output: output/R36HW_F11_V69_ARTICULATION_WEIGHTS_2098.glb. Reports contain exact changed vertices, scores and final GLB hash. The packager rejects changes to other mesh attributes or rig transforms. Previous versions remain unchanged. No local user PC execution is required. Static rest-pose renders are unchanged by design and are not duplicated.
