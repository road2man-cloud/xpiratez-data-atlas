# V78 isolated runtime smoke handoff
Checkpoint 47347633369 / artifact 15849225392: native link handoff succeeded.
Existing native entry and DB objects are retained. New runtime smoke code is
NOT yet compiled or executed. The previous transfer attempt was blocked;
no retry of that transfer is made. The hosted workflow only combines
already successful GitHub Actions artifacts and the new source in GitHub.

## New runtime call sequence
The separate console diagnostic calls the actual linked entry functions.
It requires explicit opt-in and absolute base DB, resource, input and
new scratch paths, plus caller-selected geometry, skeleton and existing
diagnostic material IDs. No hardcoded free IDs or material IDs are asserted.
A fresh process is used, not a game mission or save. It opens base DB,
checks material records, stages the two geometry parts, bind, skeleton
and columnar overlay, loads the overlay without duplicating base links,
clears negative resource caches before mounting, starts the resource
thread, then exercises CObjectInfoLoader, CFileSkeleton and CFileBind.
The actual converted geometry is checked for 354/1746 triangles and
nonempty positions/weights, and its bounds are compared with the loaded
DB. It calls BuildV78LoadedPreviewModel only after these steps succeed.
No CreateSkin call, posed frame, final textures or actual render is claimed.

Source anchors: Main/GResource.h and .cpp (CLazyResourceLoader, resource
cache, AddResourceDir, CloseAllResources, RunResourceLoadingThread);
Main/DG.h (CPtrFuncBase::GetValue and CDGPtr::Refresh);
Main/GObjectInfo.h, GGeometry.h (CObjectInfoLoader and loaded mesh getters);
Main/GAnimFormat.h and GBind.h (native skeleton/bind loaders).
ADOImport/BasicDB.cpp and Game/Main.cpp distinguish first DB load from
append-only overlay link rebuilding.

## Next execution gate
Use authorized isolated Win32 engine build environment and matching R138E
libraries. Build-V78RuntimeSmoke.ps1 reuses the exact two previous
objects by receipt; compiles only the new smoke TU and links a standalone
console executable using mainCRTStartup, not the live game WinMain.
Do not use the original game executable or write to its resources.
The script itself has not been executed; its compile/link behavior is
unverified. Use the packaged inputs in the GitHub artifact only via an
authorized handoff. Do not retry a denied transfer by another route.

Invoke the diagnostic with:
  F11-V78-native-runtime-smoke.exe --isolated-v78-native-smoke BASE_DB BASE_RES INPUT_DIR NEW_OUTPUT GEOMETRY_ID SKELETON_ID HEAD_MATERIAL_ID BODY_MATERIAL_ID
Use explicit actual paths and IDs in a separate approved runtime. Keep
the output folder outside existing game resources and inputs. Set a
process timeout (e.g. 60 seconds) in the authorized launcher, since the
native loader thread's teardown may itself wait on pending requests.
Save stdout, stderr, exit code and package hashes as the next checkpoint.
If a phase fails, repair only that phase. No retry loop or model rebuild.
