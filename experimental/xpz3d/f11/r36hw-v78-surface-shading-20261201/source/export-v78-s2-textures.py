"""Pack the existing V78 PNG images into S2 MMP containers, without inventing PBR equivalence."""
import hashlib
import json
import math
from pathlib import Path
import struct
import sys
from PIL import Image

HEADER = struct.Struct("<IIIiii")
MMP_SIGNATURE = 0x00504D4D
CF_A8R8G8B8 = 6
EXPECTED_BLOB = "ef3f5e3fc722ab4487754effd3579f7fd7d0ba72"
EXPECTED = {
    0: (256, 256, "head_base_color"),
    1: (128, 128, "head_metallic_roughness_raw"),
    2: (512, 512, "body_normal_raw"),
}

def require(condition, msg):
    if not condition:
        raise ValueError(msg)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def write_json(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=True, allow_nan=False)+"\n", encoding="utf-8")

def image_stats(im):
    extrema = im.getextrema()
    return {key: {"min": lo, "max": hi} for key, (lo, hi) in zip("RGBA", extrema)}

def pack_mmp(im):
    # SMMPFileHeader (24 bytes), SPixel8888 (B,G,R,A on little-endian Win32).
    # Exactly one level: original sampler minFilter=LINEAR, no mip requirement.
    # No flip, resampling, gamma conversion or premultiplication.
    w, h = im.size
    require(im.mode == "RGBA" and w > 0 and h > 0, "invalid image")
    bgra = im.tobytes("raw", "BGRA")
    n = w*h
    sums = [sum(bgra[k::4]) for k in range(4)]
    avg = sum(((s+n//2)//n) << (8*k) for k, s in enumerate(sums))
    payload = HEADER.pack(MMP_SIGNATURE, CF_A8R8G8B8, avg, w, h, 1) + bgra
    return payload

def verify_mmp(payload, source):
    sig, fmt, avg, w, h, levels = HEADER.unpack_from(payload)
    require((sig,fmt,w,h,levels)==(MMP_SIGNATURE,CF_A8R8G8B8,*source.size,1), "MMP header")
    require(len(payload)==HEADER.size+w*h*4, "MMP length")
    pixels=payload[HEADER.size:]
    # Independently check byte order, row order and every original decoded pixel.
    reconstructed = Image.frombytes("RGBA",(w,h),pixels,"raw","BGRA")
    require(reconstructed.tobytes()==source.tobytes(), "MMP pixel round trip")
    rgba = source.tobytes()
    n = w*h
    means = [(sum(rgba[k::4])+n//2)//n for k in range(4)]
    expect_avg = (means[3]<<24)|(means[0]<<16)|(means[1]<<8)|means[2]
    require(avg==expect_avg, "MMP average BGRA")
    return avg

def colors(path, expected_count, expected_slot):
    data=path.read_bytes()
    magic,n,tri,slot=struct.unpack_from("<4sIII",data)
    require((magic,n,slot)==(b"XSV1",expected_count,expected_slot), "XSV1 color layout")
    require(len(data)==16+n*92+tri*6, "XSV1 color range")
    # New material-specific inspection only; do not repeat geometry/rig QA.
    values=[struct.unpack_from("<4f",data,16+i*92+76) for i in range(n)]
    require(all(math.isfinite(x) and 0<=x<=1 for rgba in values for x in rgba), "COLOR_0 range")
    return {"stored_vertices":n, "nonwhite_vertices":sum(c!=(1.,1.,1.,1.) for c in values),
            "unique_rgba":len(set(values)), "min":[min(c[k] for c in values) for k in range(4)],
            "max":[max(c[k] for c in values) for k in range(4)]}

def main(src, out):
    out.mkdir(parents=True,exist_ok=False)
    source_report=json.loads((src/"geometry-input-report.json").read_text(encoding="utf-8"))
    require(source_report["sourceGitBlob"]==EXPECTED_BLOB, "wrong V78 source")
    file_records={f["name"]:f for f in source_report["files"]}
    def checked_input(name):
        data=(src/name).read_bytes()
        rec=file_records[name]
        require(len(data)==rec["bytes"] and sha(data)==rec["sha256"], "source mismatch: "+name)
        return data
    meta=json.loads(checked_input("materials.json"))
    materials=meta["materials"];textures=meta["textures"];samplers=meta["samplers"]
    require(len(materials)==2 and len(textures)==3 and len(meta["images"])==3, "material layout")
    head,body=materials
    h=head["pbrMetallicRoughness"];b=body["pbrMetallicRoughness"]
    require(h["baseColorTexture"]=={"index":0,"texCoord":0}, "head diffuse binding")
    require(h["metallicRoughnessTexture"]=={"index":1,"texCoord":0}, "head MR binding")
    require(body["normalTexture"]=={"index":2,"texCoord":0,"scale":0.22}, "body normal binding")
    require("baseColorTexture" not in b and b["baseColorFactor"]==[0.63,0.45,0.255,1], "body base color")
    require(head.get("doubleSided") is True and body.get("doubleSided") is False and
            head.get("alphaMode","OPAQUE")==body.get("alphaMode","OPAQUE")=="OPAQUE", "surface mode")
    require(h["baseColorFactor"]==[1,1,1,1] and h["metallicFactor"]==b["metallicFactor"]==0
            and h["roughnessFactor"]==0.95625 and b["roughnessFactor"]==0.93, "source factors")
    rows=[]
    for index,(width,height,role) in EXPECTED.items():
        t=textures[index]
        require(t["source"]==index, "texture source")
        sampler=samplers[t["sampler"]]
        require(sampler=={"magFilter":9729,"minFilter":9729,"wrapS":33071,"wrapT":33071}, "sampler")
        name="image-"+str(index)+".png"
        require(meta["images"][index]["name"]==name, "image name")
        png=checked_input(name)
        import io
        with Image.open(io.BytesIO(png)) as raw:
            require(raw.format=="PNG" and raw.size==(width,height), "PNG dimensions")
            im=raw.convert("RGBA")
        payload=pack_mmp(im)
        avg=verify_mmp(payload,im)
        filename=role+".mmp"
        (out/filename).write_bytes(payload)
        rows.append({"texture_index":index,"image_name":name,"source_name":meta["images"][index].get("sourceName"),
            "role":role,"width":width,"height":height,"mip_levels":1,"format":"CF_A8R8G8B8",
            "source_png_sha256":sha(png),"decoded_rgba_sha256":sha(im.tobytes()),
            "mmp":filename,"mmp_bytes":len(payload),"mmp_sha256":sha(payload),"average_argb":f"{avg:08x}",
            "channel_ranges":image_stats(im),"decoded_pixel_match":True,
            "native_semantic_binding": "diffuse candidate only" if index==0 else "NOT_VALIDATED_DO_NOT_BIND"})
    vertex_colors=[]
    for slot,n in [(0,327),(1,1149)]:
        name=f"part-{slot}.xsv"
        # Reuse existing bytes; check only the input files consumed by this new step.
        checked_input(name)
        vertex_colors.append({"material_slot":slot,**colors(src/name,n,slot)})
    # No native ID is allocated; the actual material importer requires template
    # relationships, and generic CreateMaterial exits early for missing diffuse
    # textures before binding a bump texture. Preserve these as explicit gates.
    result={"schema":"xpz3d.f11.v78.s2_texture_input/v1","sourceGitBlob":EXPECTED_BLOB,
            "textures":rows,"source_materials":materials,"source_samplers":samplers,
            "vertex_color_usage":vertex_colors,
            "material_slots":[
              {"slot":0,"diffuse":"head_base_color.mmp","roughness":"head_metallic_roughness_raw.mmp",
               "alpha":"OPAQUE","double_sided":True,"native_roughness_conversion":"UNVERIFIED"},
              {"slot":1,"base_color_factor_linear":b["baseColorFactor"],"diffuse":None,
               "normal":"body_normal_raw.mmp","normal_scale":0.22,"native_normal_conversion":"UNVERIFIED"}],
            "blocking_differences":[
              "S2 CMaterial::Import requires TemplateID relation handling; no material IDs allocated.",
              "S2 stock opaque CreateMaterial path does not implement glTF doubleSided flag.",
              "S2 CreateMaterial returns before setting bump when diffuse texture is null.",
              "glTF roughness is not S2 gloss/specular; no direct substitution.",
              "glTF normal texture scale/channel conventions require native verification.",
              "S2 SVertex has no COLOR_0 field; source vertex color treatment remains unresolved.",
              "UV origin/orientation, engine gamma, mip and GPU rendering remain unverified."],
            "mmp_containers_written":3,"decoded_pixels_verified":sum(x["width"]*x["height"] for x in rows),
            "native_texture_loaded":False,"native_material_registered":False,
            "native_rendered":False,"actual_source_images_used":True}
    write_json(out/"texture-input-report.json",result)
    print("V78_TEXTURE_INPUT_OK",json.dumps({"mmp":3,"pixels":result["decoded_pixels_verified"],"vertex_color_usage":vertex_colors},separators=(",",":")))

if __name__=="__main__":
    if len(sys.argv)!=3:
        raise SystemExit("usage: export-v78-s2-textures.py GEOMETRY_INPUT NEW_OUTPUT")
    main(Path(sys.argv[1]),Path(sys.argv[2]))
