# F11 V61 — 2,100-triangle full-character target

Reference supplied by user: body500_F11_pir.gif, 320 x 200, green background; pixel foreground bounds x=49..108, y=41..147. This sprite is the target **silhouette** and pose, not a high-resolution geometric ground truth.

**Strict budget: ≤2,100 GLB triangles across all six primitives combined**, rather than a cap on the body alone. V60 contains 517,317 triangles. V61 is a separate new version preserving the 63-bone F11 skin hierarchy.

Production strategy: weld positional UV twins, simplify each existing primitive with meshoptimizer, compact referenced vertices, and allocate body-face triangles to five integrated features: two nipple protrusions, bilateral external vulvar/labial relief, and central vulvar relief. Every feature replaces an existing triangle with a connected inset patch: no floating anatomical overlay, no new mesh primitive. Each anatomical patch adds fourteen triangles. Body and other component simplification budgets are 1,740 and approximately 20% of pre-existing minor geometry respectively, with an executable full-character cap check.

The color/relief and patch anchoring are **initial geometry targets**, not verified sprite fidelity. Must compare GLB front/side views with user reference and test actual animation in S2; decimation can affect shape, rigging, texture seams and body silhouette.
