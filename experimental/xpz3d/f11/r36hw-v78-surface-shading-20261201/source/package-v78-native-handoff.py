"""Package exact Git blob bytes and local native build evidence; no native build here."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

base = sys.argv[1].rstrip("/")
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=False)

def blob(rel):
    return subprocess.check_output(["git", "cat-file", "blob", f"HEAD:{base}/{rel}"])

def checked(rel, expected):
    data = blob(rel)
    digest = hashlib.sha256(data).hexdigest()
    if digest != expected:
        raise SystemExit(f"Blob mismatch: {rel}: {digest} != {expected}")
    (out / Path(rel).name).write_bytes(data)

syntax_rel = "reports/native-s2-syntax-20261204.json"
link_rel = "reports/native-s2-link-20261204.json"
syntax = json.loads(blob(syntax_rel))
link = json.loads(blob(link_rel))
if (syntax["corrected_main_exit"], syntax["corrected_db_exit"]) != (0, 0) or not syntax["original_basicdb_unchanged"]:
    raise SystemExit("Invalid prior syntax receipt")
if any(syntax[k] for k in ("native_object_compiled", "native_linked", "native_rendered")):
    raise SystemExit("Prior receipt scope changed")
if len(syntax["headers"]) != 11:
    raise SystemExit("Unexpected header count")
for name, digest in syntax["headers"].items():
    if Path(name).name != name:
        raise SystemExit("Invalid header name")
    checked("source/" + name, digest)
checked("source/XPZV78S2NativeEntry.cpp", link["entry_source_sha256"])
if (link["main_object_exit"], link["db_object_exit"], link["link_exit"]) != (0, 0, 0):
    raise SystemExit("Invalid native object/link receipt")
if not link["native_object_compiled"] or not link["native_linked"]:
    raise SystemExit("Missing local native build evidence")
if any(link[k] for k in ("exe_launched", "entry_invoked", "native_packages_written", "native_overlay_loaded", "native_rendered", "binaries_published", "hosted_native_compile")):
    raise SystemExit("Unexpected runtime or publication claim")
for rel in (syntax_rel, link_rel, "source/Check-V78NativeSyntax.ps1",
            "source/Build-V78NativeLink.ps1", "S2_NATIVE_SYNTAX.md", "S2_NATIVE_LINK.md"):
    (out / Path(rel).name).write_bytes(blob(rel))
print("HANDOFF_OK exact_git_blobs=12 local_objects=2 local_link=1 hosted_native_build=NOT_RUN runtime=NOT_RUN")
