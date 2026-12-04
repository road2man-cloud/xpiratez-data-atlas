# V78 S2 texture input stage

The previous native pose probe 47406961698 / 15879068504 succeeded.
This new stage reuses the already produced geometry-input artifact
47261515220 / 15806586639. It does not re-export the GLB, run previous
geometry/bind/package/pose tests, or transfer model files outside GitHub.

The original GLB blob ef3f5e3fc722ab4487754effd3579f7fd7d0ba72
has two material slots and three embedded PNGs:
- slot 0 head/hands: texture 0, 256x256 diffuse; texture 1, 128x128
  metallic/roughness; opaque, double sided, roughness factor .95625.
- slot 1 garment: constant linear RGBA (.63,.45,.255,1), roughness .93,
  texture 2, 512x512 normal map at scale .22. No diffuse image.
- Both sampler records specify clamp-to-edge and linear min/mag.

Actual S2 source: Main/mmpFormat.h declares 24-byte SMMPFileHeader;
Main/GPixelFormat.h defines CF_A8R8G8B8=6 and SPixel8888 BGRA packing;
Main/GTexture.cpp reads this header and raw pixels from Textures.
Write 1-level MMPs with exact decoded RGBA pixel round trip, no row flip,
color transform or resampling. The roughness and normal MMPs are raw
storage candidates, NOT valid S2 gloss or bump assignments. Inspect
COLOR_0 only for new material-specific statistics; S2 SVertex lacks it.

Main/GMatShare.cpp and Main/GMaterial.cpp show stock diffuse/bump/gloss
routing, and CreateMaterial returns before bump setup when diffuse is null.
Opaque double-sided handling is not implemented by the examined generic
path; do not use transparent mode as a substitute. DBFormat/DataFormat.cpp
CMaterial::Import additionally requires TemplateID relationship handling.
No native DB/material ID, UV convention, gamma or PBR conversion is
invented. The three original PNGs are not modified or regenerated.

Next: after hosted artifact success, resolve actual native material
registration, body diffuse/vertex-color treatment, opaque double sided
handling, gloss/normal conversion and verify native GPU texture loading.
Full V78 runtime smoke with original inputs remains the primary gate;
use only an authorized environment with existing approved inputs.
No retry of the previously denied model transfer. No native GPU or
CreateSkin execution is claimed by this hosted converter.
