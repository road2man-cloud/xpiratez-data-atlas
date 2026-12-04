# F11 V78 native S2 static handoff

The existing R138H palette converter now supports `--v78-runtime` for the exact Blender-tested stitched V27 LOD2100 GLB (Git blob `ef3f5e3fc722ab4487754effd3579f7fd7d0ba72`). The legacy converter mode is retained.

The independent workflow `XPZ3D F11 V78 native S2 static packet` builds an XPZC v2 packet and checks the real R138E header/group ABI, 2,100 triangles, 48-group maximum, finite float coordinates and exact oriented triangle multiset. The GLB is not regenerated. No repeated Blender run is required by this workflow.

Use the produced `F11_V27_V78_LOD2100.xpzc` with the existing isolated R138E/R138G-compatible S2 preview executable, not a stock Silent Storm executable:
- `XPZ3D_R138E_PREVIEW_CHARACTER=1`
- `XPZ3D_R138E_CHARACTER_MESH_PATH=<absolute local XPZC path>`
- `XPZ3D_R138E_CHARACTER_TRACE=<absolute local trace path>`

The expected native attachment message is `R138G_NATIVE_S2_PALETTE_ATTACHED ... tris=2100`. A Windows interactive session and an actual native capture are still required. The current repository contains the adapter header and prior build evidence, not the full proprietary S2 engine/Windows binary. This packet is a static, approximate base-color preview, not native UV mapping, normal maps or skeletal animation. The existing `NDb::CModel` / `IGameView::CreateSkin` path remains a distinct unresolved integration task.
