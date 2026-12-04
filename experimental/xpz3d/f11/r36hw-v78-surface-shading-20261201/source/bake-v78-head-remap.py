"""Produce a separate head UV/color candidate; do not alter the validated original XSV1."""
import hashlib
import io
import json
import math
from pathlib import Path
import struct
import sys
import numpy as np
from PIL import Image

BLOB = "ef3f5e3fc722ab4487754effd3579f7fd7d0ba72"
N, GRID, TILE, PAD, SPAN = 2048, 19, 107, 4, 98
LIMIT = .02

def require(ok,msg):
    if not ok:
        raise ValueError(msg)
def sha(data):
    return hashlib.sha256(data).hexdigest()
def sample(im,u,v):
    h,w,_=im.shape
    x=np.clip(u*w-.5,0,w-1); y=np.clip(v*h-.5,0,h-1)
    i=np.floor(x).astype(np.int32); j=np.floor(y).astype(np.int32)
    f=(x-i)[...,None]; g=(y-j)[...,None]
    r=np.minimum(i+1,w-1); b=np.minimum(j+1,h-1)
    return (1-g)*((1-f)*im[j,i]+f*im[j,r])+g*((1-f)*im[b,i]+f*im[b,r])
def evaluate(im,uv,color,s,t,diffuse):
    u=uv[0,0]+s*(uv[1,0]-uv[0,0])+t*(uv[2,0]-uv[0,0])
    v=uv[0,1]+s*(uv[1,1]-uv[0,1])+t*(uv[2,1]-uv[0,1])
    pix=sample(im,u,v)
    if diffuse:
        pix=pix*np.clip(color[0]+s[...,None]*(color[1]-color[0])+t[...,None]*(color[2]-color[0]),0,1)
    return pix
def quant(a):
    return np.floor(np.clip(a,0,1)*255+.5).astype(np.uint8)
def mmp(atlas):
    h,w,c=atlas.shape
    require(c==3,"RGB atlas")
    bgra=np.empty((h,w,4),np.uint8)
    bgra[:,:,:3]=atlas[:,:,::-1];bgra[:,:,3]=255
    mean=(bgra.sum(axis=(0,1),dtype=np.uint64)+w*h//2)//(w*h)
    avg=sum(int(v)<<(8*k) for k,v in enumerate(mean))
    data=struct.pack("<IIIiii",0x00504d4d,6,avg,w,h,1)+bgra.tobytes()
    require(len(data)==24+4*w*h,"MMP length")
    require(np.array_equal(np.frombuffer(data[24:],np.uint8).reshape(h,w,4)[:,:,:3][:,:,::-1],atlas),"MMP channel order")
    return data
def errors(values):
    a=np.sort(np.concatenate(values))
    return {"samples":int(a.size),"max_abs_channel_error":float(a[-1]),
            "p99_abs_channel_error":float(a[int(.99*(a.size-1))]),
            "above_tolerance":int(np.count_nonzero(a>LIMIT)),"tolerance":LIMIT}

def main(src,tex,body,out):
    require(not out.exists(),"output must not exist")
    report=json.loads((src/"geometry-input-report.json").read_text())
    tr=json.loads((tex/"texture-input-report.json").read_text())
    br=json.loads((body/"body-diffuse-report.json").read_text())
    require(report["sourceGitBlob"]==tr["sourceGitBlob"]==br["sourceGitBlob"]==BLOB,"model identity")
    require(br["original_uv_unchanged"] and br["bilinear_samples"]["above_tolerance"]==0,"body checkpoint")
    records={r["name"]:r for r in report["files"]}
    def checked(name):
        data=(src/name).read_bytes()
        r=records[name]
        require(len(data)==r["bytes"] and sha(data)==r["sha256"],"source mismatch: "+name)
        return data
    materials=json.loads(checked("materials.json"))
    h=materials["materials"][0]
    p=h["pbrMetallicRoughness"]
    require(h["doubleSided"] and h.get("alphaMode","OPAQUE")=="OPAQUE" and "normalTexture" not in h,"head surface")
    require(p["baseColorFactor"]==[1,1,1,1] and p["baseColorTexture"]=={"index":0,"texCoord":0} and p["metallicRoughnessTexture"]=={"index":1,"texCoord":0},"head inputs")
    for i in range(2):
        t=materials["textures"][i]
        require(t["source"]==i and materials["samplers"][t["sampler"]]=={"magFilter":9729,"minFilter":9729,"wrapS":33071,"wrapT":33071},"sampler")
    images=[]
    for i,size in [(0,256),(1,128)]:
        name=f"image-{i}.png"
        with Image.open(io.BytesIO(checked(name))) as im:
            require(im.format=="PNG" and im.size==(size,size),"image")
            rgba=np.asarray(im.convert("RGBA"),dtype=np.uint8)
        require(np.all(rgba[:,:,3]==255),"unexpected alpha")
        rgb=rgba[:,:,:3].astype(np.float64)/255
        if i==0:
            rgb=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
        images.append(rgb)
    data=checked("part-0.xsv")
    require(struct.unpack_from("<4sIII",data)==(b"XSV1",327,354,0),"head input")
    require(len(data)==16+327*92+354*6,"head bytes")
    ix=struct.unpack_from("<1062H",data,16+327*92)
    require(len(set(ix))==327 and max(ix)<327,"head indices")
    verts=[data[16+i*92:16+(i+1)*92] for i in range(327)]
    uv=np.array([struct.unpack_from("<2f",v,48) for v in verts])
    col=np.array([struct.unpack_from("<4f",v,76) for v in verts])
    require(np.all(np.isfinite(uv)) and np.all((uv>=0)&(uv<=1)) and np.all((col>=0)&(col<=1)) and np.all(col[:,3]==1),"UV/color range")
    atlas=[np.zeros((N,N,3),np.uint8) for _ in range(2)]
    axis=(np.arange(TILE,dtype=np.float64)-PAD)/SPAN
    s,t=np.meshgrid(axis,axis)
    ws=np.array([(a/10,b/10) for a in range(11) for b in range(11-a)])
    qs,qt=ws[:,0],ws[:,1]
    err=[[],[]]
    outverts=[];mapping=[];max_span=0;source_degenerate=0;fallback=0
    for face in range(354):
        ids=list(ix[face*3:face*3+3]); u=uv[ids]; c=col[ids,:3]
        a=(face%GRID)*TILE; b=(face//GRID)*TILE
        require(a+TILE<=N and b+TILE<=N,"atlas range")
        # The right triangle has vertex centers at local (4,4),(102,4),(4,102).
        # Affine extension fills its own tile, with source sampler and color clamps.
        # Four bilinear taps remain inside the tile even at a triangle boundary.
        max_span=max(max_span,float(np.ptp(u,axis=0).max()*256))
        det=(u[1,0]-u[0,0])*(u[2,1]-u[0,1])-(u[1,1]-u[0,1])*(u[2,0]-u[0,0])
        source_degenerate+=int(abs(det)<1e-12)
        for role in range(2):
            region=quant(evaluate(images[role],u,c,s,t,role==0))
            atlas[role][b:b+TILE,a:a+TILE]=region
            actual=sample(region.astype(np.float64)/255,(PAD+.5+qs*SPAN)/TILE,(PAD+.5+qt*SPAN)/TILE)
            reference=evaluate(images[role],u,c,qs,qt,role==0)
            err[role].append(np.max(np.abs(actual-reference),axis=1))
        positions=np.array([struct.unpack_from("<3f",verts[i],0) for i in ids])
        e1,e2=positions[1]-positions[0],positions[2]-positions[0]
        for k,old in enumerate(ids):
            v=bytearray(verts[old])
            norm=np.array(struct.unpack_from("<3f",v,12))
            require(np.all(np.isfinite(norm)) and np.linalg.norm(norm)>1e-8,"normal")
            norm=norm/np.linalg.norm(norm)
            tangent=e1-norm*np.dot(norm,e1)
            if np.linalg.norm(tangent)<1e-10:
                fallback+=1
                tangent=e2-norm*np.dot(norm,e2)
            if np.linalg.norm(tangent)<1e-10:
                axis3=np.eye(3)[np.argmin(np.abs(norm))]
                tangent=axis3-norm*np.dot(norm,axis3)
            tangent=tangent/np.linalg.norm(tangent)
            bitangent=np.cross(norm,tangent)
            if np.dot(bitangent,e2)<0:
                bitangent=-bitangent
            require(abs(np.dot(tangent,norm))<1e-6 and abs(np.dot(bitangent,norm))<1e-6 and abs(np.dot(tangent,bitangent))<1e-6,"tangent basis")
            struct.pack_into("<6f",v,24,*tangent,*bitangent)
            x=a+PAD+.5+(SPAN if k==1 else 0)
            y=b+PAD+.5+(SPAN if k==2 else 0)
            struct.pack_into("<2f",v,48,x/N,y/N)
            struct.pack_into("<4f",v,76,1,1,1,1)
            require(v[:24]==verts[old][:24] and v[56:76]==verts[old][56:76],"position normal weight/joint changed")
            outverts.append(bytes(v));mapping.append(old)
    results=[errors(e) for e in err]
    require(all(r["samples"]==23364 and r["above_tolerance"]==0 for r in results),"sample error")
    # Independently compare the assembled atlas, including float32 UVs.
    for i in range(354):
        a=(i%GRID)*TILE;b=(i//GRID)*TILE
        tri=[struct.unpack_from("<2f",outverts[i*3+j],48) for j in range(3)]
        x=np.array(tri)*N-.5
        require(np.all(x[:,0]>=a+PAD) and np.all(x[:,0]<a+TILE-PAD) and np.all(x[:,1]>=b+PAD) and np.all(x[:,1]<b+TILE-PAD),"UV padding")
        require(np.linalg.det(np.array([x[1]-x[0],x[2]-x[0]]))>0,"UV area")
    output=struct.pack("<4sIII",b"XSV1",1062,354,0)+b"".join(outverts)+struct.pack("<1062H",*range(1062))
    require(len(output)==99844,"remap XSV size")
    out.mkdir()
    files={}
    for name,payload in [("part-0-head-remap.xsv",output),("head_remap_diffuse_linear.mmp",mmp(atlas[0])),
                         ("head_remap_metallic_roughness_raw.mmp",mmp(atlas[1])),
                         ("head-remap-source-indices.json",(json.dumps(mapping,separators=(",",":"))+"\n").encode())]:
        (out/name).write_bytes(payload)
        files[name]={"bytes":len(payload),"sha256":sha(payload)}
    result={"schema":"xpz3d.f11.v78.head_remap_candidate/v1","sourceGitBlob":BLOB,
            "source_head_xsv_sha256":sha(data),"head_triangles":354,"head_original_vertices":327,
            "head_candidate_vertices":1062,"total_candidate_vertices":2211,"total_triangles":2100,
            "atlas_width":N,"atlas_height":N,"tile":TILE,"padding":PAD,"span":SPAN,
            "original_uv_degenerate_triangles":source_degenerate,"max_original_uv_span_texels":max_span,
            "candidate_uv_degenerate_triangles":0,"tangent_fallback_vertices":fallback,
            "position_normal_weight_joint_bytes_preserved":True,"triangle_order_preserved":True,
            "original_head_inputs_unchanged":True,"body_inputs_unchanged":True,"head_uv_remapped":True,
            "head_color_baked_and_neutralized":True,"diffuse_linear_samples":results[0],
            "metallic_roughness_raw_samples":results[1],"files":files,
            "native_existing_exact_count_guard_accepts_candidate":False,"native_material_registered":False,
            "native_rendered":False,"notes":["Candidate requires explicit new variant identity and native validator changes; never relax the original exact-count guard.",
             "Source color atlas is decoded from sRGB into linear before filtering. Output is linear UNORM; engine gamma behavior remains unverified.",
             "Metallic/roughness is remapped raw; do not bind it directly as S2 gloss.",
             "Triangle seam vertices are duplicated with exact position/normal/weight/joint bytes; tangents are rebuilt for the new UVs.",
             "No original model, body UV, skeleton, or actual GPU rendering changed."]}
    (out/"head-remap-report.json").write_text(json.dumps(result,indent=2,allow_nan=False)+"\n")
    print("V78_HEAD_REMAP_OK",json.dumps({"triangles":354,"vertices":1062,"diffuse":results[0],"roughness":results[1],"tangent_fallback_vertices":fallback},separators=(",",":")))

if __name__=="__main__":
    if len(sys.argv)!=5:
        raise SystemExit("usage: bake-v78-head-remap.py GEOMETRY_INPUT TEXTURE_INPUT BODY_DIFFUSE NEW_OUTPUT")
    main(*(Path(x) for x in sys.argv[1:]))
