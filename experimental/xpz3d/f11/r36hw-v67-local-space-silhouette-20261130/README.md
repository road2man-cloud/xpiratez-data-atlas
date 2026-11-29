# F11 V67 — mesh-local rig correction and sprite silhouette optimization

V67 starts from the immutable V64 2,098-triangle GLB, and compares the prior V66 GLB using the *same* triangle-edge scanline silhouette metric. This is a deliberate correction to the V65/V66 generator: the F11 scene root rotates the character from Z-up into glTF Y-up. V67 computes each joint transform relative to the skinned mesh node (`inverse(meshWorld) * jointWorld`) before applying it to local vertex coordinates, rather than multiplying world-space joint transforms directly into mesh-local positions.

V67 then optimizes upper/lower arm and leg articulation, wrist/ankle angles, and upper/lower arm proportions. Length scaling is applied in each bone's own local frame while preserving the skeleton's joint positions and 63-bone hierarchy. It rewrites the corresponding mesh-local rest positions, normals and inverse-bind matrices as a consistent set.

The objective intersects each actual projected triangle edge with every fixed target row from the archived F11 sprite silhouette profile. Rows with no geometry are penalized, preventing the missing-row denominator loophole. It searches 7 arm × 6 thigh coarse pairs, then performs up to three passes over arm, elbow, wrist, thigh, knee, foot, upper-arm-length and lower-arm-length controls. The 2,098 triangle topology, UVs, vertex colors, skin weights and six primitives are retained.

V67 must beat V66 on the same fixed-row metric. It does not claim native S2 rendering or animation compatibility. V64 and V66 remain available and unchanged.
