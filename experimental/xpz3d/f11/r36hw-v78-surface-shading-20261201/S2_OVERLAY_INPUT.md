# V78 native DB overlay boundary
Package-plan checkpoint 47276259307 / artifact 15814060908 succeeded.
This step only tests new overlay bounds and ID/slot wiring. It reuses XSV1
and prior package/resource plan outputs without rerunning their tests.

Confirmed source:
- ADOImport/BasicDB.cpp (SHA256 799a6660ff2a90b9b60577275194140e01f295442284b0c17692c7694e685be2):
  CDBTableDataStorage is defined and registered inside the translation unit
  (0xa1843130); version 1 Serialize reads chunk 1 storage tables, then
  PreCreate and Import in two phases. A missing relation chunk is necessary
  to preserve the existing relation list (BasicChunk1.h list AddInternal
  returns when StartChunk fails, otherwise clears the list).
- DBFormat/DataFormat.cpp (SHA256 5289fbc366ef6d28e4b736de97deaa0834fa6847c2284b50c832260500595b2e):
  table 10 Geometries and table 13 Skeletons; their Import methods supply
  the exact column names. AI refs are intentionally zero for preview only.
- Main/MapBuild.cpp uses boundSize * 0.5 for half extents; use full extent
  of referenced XSV1 vertices, not an animated or AI collision bound.
- Main/ModManager.cpp reads <mod>/game.db and registers <mod> as resource
  directory. Stage game.db next to the three .res files in res/, not beside
  staging/. Do not call Activate or mutate live DB from the helper.

Native writer must be included in a permitted isolated copy of BasicDB.cpp
after its existing class definitions, with V78 headers on the include path.
It uses the actual storage class, not a duplicate or fake record ID. It
writes and reads back an engine-native memory stream, but this has NOT been
compiled or run with S2. No original engine source is changed. The native
model bridge resolves explicit existing material records for a diagnostic
preview, never substitutes them for the original V78 textures in a final
model. No animation or native CreateSkin invocation has occurred.
Next: actual isolated native compile, package/DB write and load-back,
material/texture registration, actual pose function and CreateSkin.
