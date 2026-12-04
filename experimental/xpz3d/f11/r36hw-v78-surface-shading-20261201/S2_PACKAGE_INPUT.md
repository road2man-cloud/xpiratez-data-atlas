# V78 isolated S2 package staging
Previous resource-plan artifact 15811239641 (run 47274031811) succeeded.
Do not rerun it. This stage adds a separate package *integration step*, not a
new geometry generator, and never publishes a resource or record to the game.

Source evidence (isolated engine tree):
- FileIO/FilesPackage.cpp SHA256 7c6729003ad944e37f619865ae39c693f666d8c07a5dc543b056abaa803526ab:
  actual UpdateFilesPackage(CDataStream*, const char*, const char*) writes
  numeric filenames into a package; OpenFilesPackage/DoesFileExist and
  CPackageStream read entries. Header's two-argument declaration is not used.
- ADOImport/BasicDB.h SHA256 263aef39e874ebafc19c9051dbb3eaaabdcd76f0e5d633e6efed15813f55f765:
  CDBRecord::nID is private, CDBTableBase is its friend. GetDBRecord is
  public; typed GetRecord asserts for missing positive IDs.
- ADOImport/BasicDB.cpp SHA256 799a6660ff2a90b9b60577275194140e01f295442284b0c17692c7694e685be2:
  GetDBRecord can load missing records in _MAPEDIT; collision preflight
  rejects editor builds rather than triggering a DB import.
- GResource.cpp: ordinary game DoesExist checks packages but does not
  cover loose overrides; require caller-supplied complete active roots and
  probe both resource types. Root completeness and stable DB state are
  caller obligations, not automatically established by this adapter.

Package plan maps explicit proposed IDs to 4 entries across Geometries.res,
Binds.res, Skeletons.res. Check DB and resource collisions; never allocate
hard-coded game IDs. The native staging helper creates a new scratch root,
writes only CREATE_NEW loose files in staging/, invokes the existing native
package writer, opens the package and compares every entry byte-for-byte.
Final packages are in res/ separate from loose files. It never mounts them.
The package step requires streams from the previous native serializer;
the portable CI test checks only key/slot/probe behavior. Real S2 compilation,
native package production and real DB overlay remain unverified.

Next: use a permitted isolated engine build to compile and exercise all
bridges; create a supported DB overlay for actual new geometry/skeleton and
material records; mount only after successful native checks and collision
recheck. Do not substitute a fake CDBRecord ID or overwrite a live record.
