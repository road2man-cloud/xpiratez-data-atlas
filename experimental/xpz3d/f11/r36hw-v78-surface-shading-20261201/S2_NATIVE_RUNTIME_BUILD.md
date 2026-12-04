# V78 actual runtime console build checkpoint

Previous runtime handoff: run 47366598244, artifact 15857221187, success.
The new XPZV78S2RuntimeSmoke.cpp from fa36bf93 compiled with real Win32
MSVC (/c, /O2) using the retained native headers. Exit 0.
New object: 297031 bytes. Existing native entry and DB objects were not
recompiled. The console link (/SUBSYSTEM:CONSOLE /ENTRY:mainCRTStartup)
against the existing R138E libraries succeeded with exit 0.
F11-V78-native-runtime-smoke.exe: 7323136 bytes. The linker map includes
_main, _mainCRTStartup, and the three native V78 entry/writer functions.

This is not proof of actual runtime package loading or rendering.
The new executable was not launched. No model-input transfer was made;
the prior denied transfer was not retried. The native engine, binaries,
and existing game resources remain unchanged and are not published.

Invoke-V78RuntimeSmoke.ps1 is a new, not-yet-executed local-only launcher
for an authorized isolated environment where inputs are already present.
It requires explicit opt-in, the successful build receipt and original
handoff manifest, verifies only the three inputs used, refuses reparse
points and output under protected input/runtime paths, sets a bounded
child timeout, captures logs, and publishes a success result only when
all five actual phase markers and all four output package files exist.
It does not download anything or alter the parent PATH. Do not use it to
retry a denied transfer. The child runs with an isolated working folder;
the specified DLL directory must contain the authorized dependencies.

The hosted workflow downloads the already successful runtime handoff
inside GitHub and adds the new launcher and build receipt. It parses the
new script and binds the receipt to the exact runtime source Git blob.
It does not run the private engine or transfer files to an external host.
The existing runtime handoff, model inputs and link receipts are retained.

Next gate: authorized runtime execution with actual existing inputs,
actual free geometry/skeleton IDs, and valid diagnostic material IDs.
Only after the recorded phase sequence passes may runtime model creation
be claimed. CreateSkin and rendering remain separate later gates.
