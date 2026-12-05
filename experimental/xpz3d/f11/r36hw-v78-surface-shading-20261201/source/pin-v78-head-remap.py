import hashlib,json,sys
from pathlib import Path
g,h,b=map(Path,sys.argv[1:4])
out=Path(sys.argv[4]);out.mkdir(exist_ok=False)
gr=json.loads((g/"geometry-input-report.json").read_text())
hr=json.loads((h/"head-remap-report.json").read_text())
assert gr["sourceGitBlob"]==hr["sourceGitBlob"]=="ef3f5e3fc722ab4487754effd3579f7fd7d0ba72"
records={r["name"]:r for r in gr["files"]}
def checked(path,record):
    data=path.read_bytes()
    digest=hashlib.sha256(data).hexdigest()
    assert len(data)==record["bytes"] and digest==record["sha256"],str(path)
    return digest
original=checked(g/"part-0.xsv",records["part-0.xsv"])
assert original==hr["source_head_xsv_sha256"]
remap=checked(h/"part-0-head-remap.xsv",hr["files"]["part-0-head-remap.xsv"])
body=checked(g/"part-1.xsv",records["part-1.xsv"])
bind=hashlib.sha256((b/"F11_V78_BIND63.xsb").read_bytes()).hexdigest()
assert bind=="46eacd2c4cabc2628a98cd5c73eca4075814eba36eedb8e0e93f374bf50c8b60"
pins={"originalHead":original,"remappedHead":remap,"body":body,"bind":bind}
(out/"head-remap-pins.json").write_text(json.dumps({"sourceGitBlob":gr["sourceGitBlob"],"source_runs":[47261515220,47447534440,47261906822],"pins":pins,"native_actual_model_executed":False},indent=2)+"\n")
print("V78_HEAD_PINS_OK",json.dumps(pins))
