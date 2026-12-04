# V78 native DB-only runtime checkpoint

Prior runtime launch handoff run 47371883370 / artifact 15860321417 succeeded.
The interrupted previous commit cddda5c4 was already on main. Do not rebuild
its runtime console or the two retained native objects.

New XPZV78S2DbProbe.cpp was compiled in an isolated Win32 MSVC folder using
the same native Main PCH and flags as the preceding smoke build. Reused the
existing XPZV78S2NativeEntry.obj, NativeDBCheck.obj, R138E Main archive,
support objects and linker dependencies. Console entry mainCRTStartup.
Compile, link and actual bounded process execution each returned 0.

The DB-only process opened the existing base game.db read-only, registered
only its base res directory and loaded 155 columnar tables. It did not
enumerate the data atlas. Collision probing stopped at the first of at
most 100 candidate IDs (60000 through 60099). Geometry and skeleton 60000
were free in the tested scope; material records 2 and 489 existed. They are
diagnostic material IDs, not V78 texture/material assignments.

The successful earlier overlay-plan log supplies rounded bounds for the
DB diagnostic. The existing native BuildV78OverlayBytes produced 317
bytes in memory; NDatabase::Serialize(..., READ, false) loaded its two
columnar tables. Both new IDs, all six bound fields, and null AI references
were checked. Existing geometry, skeleton and material record identity was
preserved for three sampled records, plus the sampled geometry's bounds.
This is not an exhaustive assertion about all original records or relation
lists. The base DB file modification time was unchanged; no full-file
hash comparison was performed.

No XSV1/XSB1 file was downloaded, transferred, reconstructed or consumed.
No res packages were generated or mounted; no CModel was created and no
CreateSkin/render call occurred. This is real execution of the DB layer,
not a successful full runtime smoke. The prior denied transfer was not
retried.

Reproduction: compile only the new probe TU using the same compiler flags
and include paths as Build-V78RuntimeSmoke.ps1; use the previous successful
entry/DB objects and same link inputs, substituting the probe object and
a new console output. Run in an authorized isolated scratch directory:
  F11-V78-native-db-probe.exe --isolated-db-only BASE_DB BASE_RES
Use the authorized DLL directory in the child process PATH and a bounded
process timeout. The existing runtime executable remains unchanged.

Next: with authorized, already present original input artifacts, invoke
the existing runtime smoke using a fresh output directory. IDs 60000,
60000, 2, 489 are a tested starting proposal for this exact base scope;
native preflight still must run before any write. Do not redo the passed
DB-only probe or rebuild the model. Full package generation, actual model
load, texture mapping, CreateSkin, posed render remain unverified.

Hosted CI only appends the new probe source and actual execution receipt
to the previous successful runtime launch handoff. It neither runs the
private S2 engine nor publishes private binaries.
