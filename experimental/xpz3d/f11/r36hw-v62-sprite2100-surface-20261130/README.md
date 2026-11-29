# F11 V62 — sprite-constrained integrated anatomy refinement

V62 is built from the published V60 full-density F11 source and retains the whole-character triangle budget of 2,100 and the 63-joint skeleton.

Changes from V61:
- Replaces the inaccurate central vulvar patch (whose reported tip drifted to z=0.807 m despite an anchor request of z=0.868 m) with eight small, symmetric, front-surface patches: two nipple reliefs, two superior hood reliefs, and four upper/lower labial folds.
- Uses closest-point projection onto actual existing body triangles. Candidates must remain on the anterior surface, within a bounded projected distance, with side-specific x placement. It fails closed if no suitable surface exists.
- Does not add a central bridge or disconnected overlay. Each feature replaces a source triangle with a connected, skinned 14-triangle patch.
- Checks patch-anchor error and total GLB triangle budget before writing the raw GLB.

This is a geometry-production iteration. The user-supplied 320x200 F11 sprite remains the silhouette reference. Hidden-side anatomy and actual S2 animation still require game-side integration; the CPU preview is not a native S2 renderer.
