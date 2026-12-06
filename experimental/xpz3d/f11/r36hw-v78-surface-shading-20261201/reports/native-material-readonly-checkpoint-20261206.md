# F11 V78 native material read-only checkpoint — 2026-12-06

## Scope and evidence
- PR #176 remains the isolated F11 head-remap runtime branch, without changing the existing original 327-vertex route. This increment targets the unimplemented material/texture DB gate while approved V78 XSV/XSB input files are not available in the checked isolated directories.
- Latest observed unrelated main SHA before this increment: `753e4d72990eb8aca1353e18542dd49dcfcda038`. No dirty local Git working tree was changed.
- Source added: `source/XPZV78S2MaterialReadOnlyProbe.cpp`. It loads the existing native S2 game.db and texture/material/template tables in an isolated process, iterates actual records, checks loaded reference identity, and checks bounded candidate ID availability. It does not create, mount, publish, or replace any resource.
- Native source evidence: `DBFormat/DataFormat.cpp` lines 959-979 (`CTexture::Import`), lines 1009-1076 (`CMaterial::Import`, `TemplateID` and variant relationship), `Main/GTexture.cpp` lines 15-23 and 218-246 (texture IDs and resource lookup), `Main/GMatShare.cpp` lines 38-74 (material texture, bump, gloss, mirror, alpha) and `ADOImport/BasicDB.cpp` lines 760-825 (native columnar loading). These are original engine source observations, not guessed field mappings.

## Actual isolated Win32 test
- Isolated output: `D:\daphne_auto\_f11_pr176_material_probe_20261206`.
- Compiled the new source with real MSVC Win32 x86 `cl.exe`: exit `0`. Only existing engine-header C4819 codepage warnings observed.
- Linked with existing `Main-r138e.lib`, previously verified native entry and DB objects, and existing WinFrame.obj: `link.exe` exit `0`.
- Generated isolated `F11-V78-material-readonly.exe`: 7,266,304 bytes; SHA-256 `a48f045f2e9014e354ac7bc6c6d211f9cecde450b92875ae5d0a0641ea464bfa`.
- Ran against pre-existing original Silent Storm `game.db` and `res` with pre-existing runtime DLLs on PATH. Process exit `0`; loaded 155 columnar tables.
- Observed: textures=5801; materials=3498; templates=2681; texture_refs=3164; bump_refs=1493; gloss_refs=599; mirror_refs=69; missing_texture=0; missing_template=0; two_sided=6. These count *loaded pointer references* and do not independently verify every underlying MMP blob.
- Candidate IDs 60000, 60001, 60002, 60003 were free in both material and texture tables of this specific base DB. They are proposals only, not reserved or globally safe IDs.
- No actual V78 model data, texture resource publication, new DB material record, GPU import, CModel/CreateSkin or rendering was tested.

## Next execution gate
1. Implement an isolated, carefully preflighted native texture/material registration overlay based on the exact observed ImportField mapping, especially the required valid `CMaterial::pTemplate` and its variant-roulette side effect. Do not invent template IDs, alpha policy, MMP semantics or material color transformation.
2. Include collision checks for textures and materials in every mounted/active root, and ensure base DB record identity stays unchanged. Do not confuse free DB IDs with free resource package IDs.
3. Before any actual material creation, verify native `Textures.res` MMP read and color/UV behavior in a separate isolated run.
4. Actual head-remap XSV/XSB input admission, package/overlay, CModel and CreateSkin remain blocked on accessible pre-approved model input files.
