# F11 V68 — bounded joint-strain correction

Production input: immutable published V67 GLB (2,098 triangles, 1,104 vertices, 63 joints). V64 supplies matching rest-edge lengths and triangle areas. The archived V65 26-row silhouette profile is the reference for limiting accidental outline changes.

V68 moves existing eligible limb vertices using bounded edge-length and triangle-area constraints, with backtracking for face normal orientation and area. The solver selects an improved area-weighted strain candidate subject to a maximum 0.15 px deterioration in the existing projected-row metric. Tiny triangles are excluded from the meaningful strain score but still checked for face safety. The packager independently compares the resulting GLB's actual topology, UVs, colors, materials, weights, node transforms, inverse-bind matrices and protected positions to the input.

Only V68 is written; V64 and V67 remain unchanged. The workflow runs on GitHub-hosted Linux and publishes the compact GLB and quantitative change reports. This is a static mesh quality correction; S2 animation and native rendering are not validated. No external package installs are necessary.
