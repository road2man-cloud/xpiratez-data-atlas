# V78 head/hands separate UV remap candidate

Prior body diffuse run 47418989408 / artifact 15885685894 succeeded.
Original head UV has 16 identical-coordinate color conflicts and 128
degenerate UV triangles (20 varying color). Direct old-UV diffuse bake
cannot preserve those colors. This step does not change the original
source or its validated native guard.

Actual direct GLB analysis (blob ef3f5e3fc722ab4487754effd3579f7fd7d0ba72):
354 triangles, 327 referenced vertices, maximum source UV span 48
texels (256x256 diffuse). Separate triangle tiles in a 19x19 layout,
2048x2048 atlas, tile 107, vertex span 98, four texel margin.
In-memory independent PNG decode (zlib Adler verified), sRGB-to-linear
diffuse, original COLOR_0 multiplication and bilinear evaluation:
23,364 sample locations per texture (66 barycentric grid points per
triangle), diffuse max channel error 0.00476257274, p99 0.00192171750,
zero above 0.02; raw metallic/roughness max 2.22e-16.
This computation evaluates the candidate texel taps; it is not a
native GPU or all-pixel rendered comparison.

New hosted producer reuses the existing XSV1 and original PNGs,
outputs a SEPARATE head remap XSV1, linear diffuse MMP and raw
metallic/roughness MMP and corner-to-original-vertex provenance.
354 triangles and order stay unchanged. Head count 1062, total 2211
stored vertices. Position, normal and weight/joint bytes remain exact.
UV changes, tangent basis rebuilt, baked vertex color neutralized.
The original head and body inputs remain valid independently. The
original ValidateResourcePart exact head count 327 intentionally
rejects the new variant: do not simply loosen that guard. A later
explicit variant with pinned hashes and provenance is required.
No actual S2 gamma, device texture capability, normal/gloss semantic
conversion, opaque double-sided rendering or native scene call is
certified. 2048 is a candidate chosen from actual source UV spans and
sample results, not a device compatibility assertion.

Next: check hosted candidate artifacts, then implement separate
identity-checked native variant admission using the original source
mapping. Do not re-export model or rerun successful body or original
MMP tests. Confirm actual material/template bindings and GPU/device
support. Full native smoke and CreateSkin still need authorized
original inputs; do not retry prior denied model transfer.
