# V78 native resource serialization boundary
Reuses successful XSV1 (47261515220) and XSB1 (47261906822) artifacts.
This is an engine-source adapter and a portable resource-plan test, not a
retail resource generator or proof of an actual S2 render.

Confirmed from the isolated S2 source:
- Main/GObjectInfo.cpp CObjectInfoLoader::RecalcValue reads Geometries chunks
  1 SLoadVertex array, 2 indices, 3 polys, 5 SLoadVertexWeight array.
  CObjectInfo::SData serialization is not this resource wire format.
- Main/GObjectInfo.h developer SLoadVertex has raw vectors and dwColor.
  ConvertVertices packs the vectors and ignores dwColor. Do not assume the
  retail compact 32-byte vertex is the same as this developer resource.
- Main/GFileSkin.h ConvertWeights assumes consecutive ordered vertex IDs
  and four weights maximum. Preserve four records including zero slots.
- Main/GAnimFormat.cpp reads Skeletons 1 bones, 2 bScale.
- Main/GBind.cpp reads Binds 4 invBindPoses.
- FileIO/BasicChunk1.h exposes CStructureSaver::WRITE.
- Main/GView.cpp AddSkinModelPart gates on DoesExist("Geometries", SPartKey).
  Main/GResource.cpp ordinary builds check packages for that predicate;
  loose file loading alone does not satisfy it. Part ID = id + (part << 16).
  No actual database record ID has been allocated.
- FileIO/FilesPackage.h declares a two-argument UpdateFilesPackage whereas
  the inspected implementation exposes a three-argument overload taking
  CDataStream*. Resolve the actual build interface before calling it.

New native serializer uses engine data structures and CStructureSaver to
write staged memory streams. It is NOT compiled against native headers by
the portable workflow. Next: compile with native PCH, deserialize and compare
actual CObjectInfo, bone/pose and bind results; establish a collision-free
record allocator and isolated package publication; register materials and
textures; then call CreateSkin and capture an actual posed frame.

No original engine files, game binaries, resources or saves are changed.

## Follow-up: fail-closed resource round-trip
The previous Actions attempt stopped at GCC -Werror=ignored-attributes for
unique_ptr<FILE,decltype(&fclose)>. Use a named deleter instead of suppressing
warnings. New resource-specific input checks reject incomplete triangles,
out-of-range indices, incorrect slots, invalid attributes and dimensions.
Before publishing staged memory, the native bridge now reads back chunks
using CStructureSaver::READ and compares geometry, flat weights, the actual
ConvertWeights result, bones, and bind matrices. These checks are source-only
until compiled against the actual engine. They do not constitute a successful
file-backed loader test, resource registration or rendered frame.
