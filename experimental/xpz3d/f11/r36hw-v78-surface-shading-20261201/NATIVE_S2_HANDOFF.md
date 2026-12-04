# F11 V78 native S2 static handoff

The existing R138H palette converter now supports `--v78-runtime` for the exact Blender-tested stitched V27 LOD2100 GLB (Git blob `ef3f5e3fc722ab4487754effd3579f7fd7d0ba72`). The legacy converter mode is retained.

The independent workflow `XPZ3D F11 V78 native S2 static packet` builds an XPZC v2 packet and checks the real R138E header/group ABI, 2,100 triangles, 48-group maximum, finite float coordinates and exact oriented triangle multiset. The GLB is not regenerated. No repeated Blender run is required by this workflow.

Use the produced `F11_V27_V78_LOD2100.xpzc` with the existing isolated R138E/R138G-compatible S2 preview executable, not a stock Silent Storm executable:
- `XPZ3D_R138E_PREVIEW_CHARACTER=1`
- `XPZ3D_R138E_CHARACTER_MESH_PATH=<absolute local XPZC path>`
- `XPZ3D_R138E_CHARACTER_TRACE=<absolute local trace path>`

The expected native attachment message is `R138G_NATIVE_S2_PALETTE_ATTACHED ... tris=2100`. A Windows interactive session and an actual native capture are still required. The current repository contains the adapter header and prior build evidence, not the full proprietary S2 engine/Windows binary. This packet is a static, approximate base-color preview, not native UV mapping, normal maps or skeletal animation. The existing `NDb::CModel` / `IGameView::CreateSkin` path remains a distinct unresolved integration task.

## Windows handoff (validated packet checkpoint 47256098838)

The new Windows handoff workflow reuses the successful packet artifact instead of repeating geometry, Blender or C++ reader tests. The kit contains the XPZC, report, staging script and the hardened native headers for a future local build. It does not contain a proprietary executable or launcher template.

`Prepare-V78NativePreview.ps1` stages a new isolated preview directory from the exact previously captured R138G executable and local launcher template, using the verified SHA-256 receipts. It patches the old hard-coded packet and trace filenames, checks the V78 hash again before the existing launcher's process start, and rejects Session 0. It does not launch the game or compile the engine. The original fixture checks and passive input behavior remain unchanged.

Example after extracting the kit on the authorized Windows computer, with an existing destination parent:
```powershell
.\Prepare-V78NativePreview.ps1 -PacketDirectory .\packet -Destination D:\daphne_auto\_xpz3d_launch_integration_20261117\f11-v78-native-preview
```
For a future interactive test, run the staged `run_f11_v78_native_preview.py` with the existing Python environment and capture actual native S2 output. The existing binary predates the hardened header; do not claim it contains the new C++ parser. Rebuilding with the packaged headers is a separate task requiring the local proprietary source and toolchain. No native game execution or capture has been performed by the handoff workflow.
