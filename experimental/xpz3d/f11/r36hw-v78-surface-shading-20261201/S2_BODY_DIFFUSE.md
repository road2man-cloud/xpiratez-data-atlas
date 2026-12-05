# V78 original vertex-color preservation: body diffuse candidate

Previous texture input run 47407783074 / 15881155243 succeeded (3 MMPs,
344064 exact decoded pixels). The original geometry and textures remain
unchanged. Reuse the existing XSV1 material data, not a GLB re-export.

New direct analysis of original GLB ef3f5e3fc722ab4487754effd3579f7fd7d0ba72:
head/hands: 327 stored vertices, 143 non-white, 29 RGBA values, 354 tris,
104 varying-color tris, 128 degenerate UV tris (20 varying-color), 16
identical UV coordinates with conflicting RGBA. Thus a single diffuse
bake over the unchanged shared UV cannot exactly preserve the head.
Body: 1149 stored vertices, all non-white, 16 RGBA values, 1746 tris,
651 varying-color tris, no degenerate UV tris or conflicting identical
UV coordinates. 1695 bounding-box candidate pairs, zero positive-area
UV overlaps (epsilon 1e-12). A body-only bake is feasible.

A separate bounded computation on actual GLB attributes produced a
1024x1024 linear RGB UNORM8 candidate in memory, with four-neighbor
four-texel padding. 797160 core texels, 51782 padded, 6720 shared-edge
hits, zero conflicting channels (>1 UNORM8 step), minimum 20 texels per
triangle, no lost triangle. 12222 bilinear samples (vertices, edge
midpoints and centroids), zero uncovered, max absolute linear channel
error 0.00921567155, p99 0.00192157334. Diagnostic acceptance limit 0.02
was selected for this test, not a final visual-equivalence criterion.

The hosted script reproduces the new body bake using existing XSV1
bytes and previous texture metadata, checks triangle overlap and
bilinear samples, and writes one 32-bit BGRA MMP plus a report. No
Pillow dependency or native renderer. It does NOT change original UVs,
normal map, geometry or rig. The original base color factor is included
in the body diffuse candidate; do not multiply it again. This is linear
UNORM storage, not a claim about S2's gamma pipeline. Head remains
unmodified, and the normal map remains an unbound raw input.

Next: confirm hosted bake artifact and use the body diffuse candidate
for eventual native material binding after validating gamma and
normal-map conventions. For head, solve the original vertex-color
representation separately (native vertex color support or rigorously
validated alternate UV mapping). Keep full runtime smoke, actual
native material registration and CreateSkin/render as distinct gates.
No previous blocked model transfer was retried.
