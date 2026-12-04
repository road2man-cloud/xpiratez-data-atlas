"""V78 body diffuse candidate: preserve the original UVs; bake linear COLOR_0."""
import hashlib
import json
import math
import struct
import sys
from array import array
from pathlib import Path

BLOB = "ef3f5e3fc722ab4487754effd3579f7fd7d0ba72"
N = 1024
PAD = 4
LIMIT = 0.02  # Diagnostic absolute linear channel tolerance, not render equivalence.

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def cross(a,b,c):
    return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])

def part(data, slot, vertices, triangles):
    magic,n,t,s=struct.unpack_from("<4sIII",data)
    require((magic,n,t,s)==(b"XSV1",vertices,triangles,slot),"wrong source part")
    require(len(data)==16+n*92+t*6,"part size")
    uv=[struct.unpack_from("<2f",data,16+i*92+48) for i in range(n)]
    colors=[struct.unpack_from("<4f",data,16+i*92+76) for i in range(n)]
    ix=struct.unpack_from("<"+"H"*(t*3),data,16+n*92)
    require(all(0<=i<n for i in ix),"index range")
    require(all(math.isfinite(v) and 0<=v<=1 for u in uv for v in u),"UV range")
    require(all(math.isfinite(v) and 0<=v<=1 for c in colors for v in c),"color range")
    require(all(c[3]==1 for c in colors),"alpha unsupported")
    return uv,colors,ix

def statistics(uv,colors,ix):
    by_uv={}
    flat=degenerate=degenerate_mixed=0
    for j in range(0,len(ix),3):
        ids=ix[j:j+3]
        same=colors[ids[0]]==colors[ids[1]]==colors[ids[2]]
        flat+=int(same)
        if abs(cross(*(uv[i] for i in ids)))<1e-12:
            degenerate+=1
            degenerate_mixed+=int(not same)
        for i in ids:
            by_uv.setdefault(uv[i],set()).add(colors[i])
    return {"triangles":len(ix)//3,"flat_color_triangles":flat,
            "varying_color_triangles":len(ix)//3-flat,"degenerate_uv_triangles":degenerate,
            "degenerate_varying_color_triangles":degenerate_mixed,
            "conflicting_identical_uv_coordinates":sum(len(v)>1 for v in by_uv.values())}

def make_triangles(uv,colors,ix,factor):
    triangles=[]
    for j in range(0,len(ix),3):
        ids=ix[j:j+3]
        v=[uv[i] for i in ids]
        c=[tuple(colors[i][k]*factor[k] for k in range(3)) for i in ids]
        if cross(*v)<0:
            v[1],v[2]=v[2],v[1];c[1],c[2]=c[2],c[1]
        require(cross(*v)>1e-12,"degenerate body UV")
        box=(min(x[0] for x in v),min(x[1] for x in v),
             max(x[0] for x in v),max(x[1] for x in v))
        triangles.append((v,c,box))
    return triangles

def clip(poly,a,b):
    result=[]
    for i,u in enumerate(poly):
        v=poly[(i+1)%len(poly)]
        s,t=cross(a,b,u),cross(a,b,v)
        inside_u,inside_v=s>=-1e-14,t>=-1e-14
        if inside_u:
            result.append(u)
        if inside_u!=inside_v:
            w=s/(s-t)
            result.append((u[0]+w*(v[0]-u[0]),u[1]+w*(v[1]-u[1])))
    return result

def check_overlap(tris):
    candidates=overlaps=0
    for i,(v,_,a) in enumerate(tris):
        for w,_,b in tris[i+1:]:
            if a[0]>=b[2] or a[2]<=b[0] or a[1]>=b[3] or a[3]<=b[1]:
                continue
            candidates+=1
            poly=v
            for k in range(3):
                if not poly:
                    break
                poly=clip(poly,w[k],w[(k+1)%3])
            area=abs(sum(p[0]*poly[(j+1)%len(poly)][1]-p[1]*poly[(j+1)%len(poly)][0]
                         for j,p in enumerate(poly)))*0.5
            if area>1e-12:
                overlaps+=1
    require(overlaps==0,"body UV has positive-area overlaps")
    return {"bbox_pairs":candidates,"positive_area_overlaps":overlaps,
            "area_epsilon":1e-12}

def quant(v):
    return max(0,min(255,math.floor(v*255+0.5)))

def raster(tris):
    total=N*N
    pixels=bytearray(total*3)
    valid=bytearray(total)
    queue=array("I")
    duplicate=conflict=empty=0
    min_covered=total
    for v,c,box in tris:
        d=cross(*v)
        covered=0
        for y in range(max(0,math.ceil(box[1]*N-.5)),min(N-1,math.floor(box[3]*N-.5))+1):
            for x in range(max(0,math.ceil(box[0]*N-.5)),min(N-1,math.floor(box[2]*N-.5))+1):
                q=((x+.5)/N,(y+.5)/N)
                b,z=cross(v[0],q,v[2])/d,cross(v[0],v[1],q)/d
                a=1-b-z
                if min(a,b,z)<-1e-10:
                    continue
                i=y*N+x
                rgb=bytes(quant(a*c[0][k]+b*c[1][k]+z*c[2][k]) for k in range(3))
                covered+=1
                if valid[i]:
                    duplicate+=1
                    conflict+=sum(abs(pixels[3*i+k]-rgb[k])>1 for k in range(3))
                    continue
                valid[i]=1;queue.append(i);pixels[3*i:3*i+3]=rgb
        min_covered=min(min_covered,covered)
        empty+=int(covered==0)
    require(conflict==0 and empty==0,"conflicting texel or lost triangle")
    core=len(queue)
    # Deterministic four-neighbor padding. Never overwrite a covered texel.
    start=0
    for _ in range(PAD):
        end=len(queue)
        while start<end:
            i=queue[start];start+=1
            x,y=i%N,i//N
            for j in (i-1 if x>0 else -1,i+1 if x<N-1 else -1,
                      i-N if y>0 else -1,i+N if y<N-1 else -1):
                if j<0 or valid[j]:
                    continue
                valid[j]=1;queue.append(j);pixels[3*j:3*j+3]=pixels[3*i:3*i+3]
    return pixels,valid,{"core_pixels":core,"padded_pixels":len(queue)-core,
                         "shared_edge_texels":duplicate,"conflicting_channels":conflict,
                         "min_triangle_texels":min_covered,"empty_triangles":empty}

def sample(pixels,valid,u,v,k):
    xx,yy=u*N-.5,v*N-.5
    x,y=math.floor(xx),math.floor(yy)
    fx,fy=xx-x,yy-y
    # This source has a border; require all 4 taps to be inside and initialized.
    require(0<=x<N-1 and 0<=y<N-1,"sample outside atlas interior")
    ix=(y*N+x,y*N+x+1,(y+1)*N+x,(y+1)*N+x+1)
    require(all(valid[i] for i in ix),"uncovered bilinear tap")
    a,b,c,d=(pixels[3*i+k] for i in ix)
    return ((1-fy)*((1-fx)*a+fx*b)+fy*((1-fx)*c+fx*d))/255

def test_samples(tris,pixels,valid):
    weights=((1,0,0),(0,1,0),(0,0,1),(.5,.5,0),(.5,0,.5),(0,.5,.5),(1/3,1/3,1/3))
    errors=[]
    for v,c,_ in tris:
        for w in weights:
            u,y=(sum(w[i]*v[i][k] for i in range(3)) for k in range(2))
            errors.append(max(abs(sample(pixels,valid,u,y,k)-sum(w[i]*c[i][k] for i in range(3)))
                              for k in range(3)))
    errors.sort()
    require(errors[-1]<=LIMIT,"bilinear sample tolerance exceeded")
    return {"samples":len(errors),"uncovered_samples":0,"max_abs_linear_channel_error":errors[-1],
            "p99_abs_linear_channel_error":errors[math.floor(.99*(len(errors)-1))],
            "diagnostic_tolerance":LIMIT,"above_tolerance":sum(x>LIMIT for x in errors)}

def main(source,texture,out):
    require(not out.exists(),"output must not exist")
    report=json.loads((source/"geometry-input-report.json").read_text())
    texture_report=json.loads((texture/"texture-input-report.json").read_text())
    require(report["sourceGitBlob"]==texture_report["sourceGitBlob"]==BLOB,"wrong model identity")
    require(texture_report["mmp_containers_written"]==3,"prior texture checkpoint")
    records={f["name"]:f for f in report["files"]}
    def checked(name):
        data=(source/name).read_bytes()
        r=records[name]
        require(len(data)==r["bytes"] and sha(data)==r["sha256"],"input mismatch: "+name)
        return data
    materials=json.loads(checked("materials.json"))["materials"]
    body=materials[1]["pbrMetallicRoughness"]
    factor=body["baseColorFactor"]
    require(factor==[.63,.45,.255,1] and "baseColorTexture" not in body,"unexpected body color")
    head_stats=statistics(*part(checked("part-0.xsv"),0,327,354))
    body_data=checked("part-1.xsv")
    uv,c,ix=part(body_data,1,1149,1746)
    body_stats=statistics(uv,c,ix)
    require(head_stats["conflicting_identical_uv_coordinates"]>0,"head conflict evidence")
    require(body_stats["conflicting_identical_uv_coordinates"]==0,"body UV color conflict")
    tris=make_triangles(uv,c,ix,factor)
    overlap=check_overlap(tris)
    rgb,valid,coverage=raster(tris)
    samples=test_samples(tris,rgb,valid)
    # Native MMP one level, CF_A8R8G8B8=6; BGRA little endian.
    # Linear UNORM candidate, not an assertion about S2 gamma or filtering.
    bgra=bytearray(N*N*4)
    bgra[0::4]=rgb[2::3];bgra[1::4]=rgb[1::3];bgra[2::4]=rgb[0::3];bgra[3::4]=bytes([255])*(N*N)
    count=N*N
    avg=sum(((sum(bgra[k::4])+count//2)//count)<<(8*k) for k in range(4))
    payload=struct.pack("<IIIiii",0x00504d4d,6,avg,N,N,1)+bgra
    require(len(payload)==24+N*N*4,"MMP size")
    require(payload[24::4]==rgb[2::3] and payload[25::4]==rgb[1::3] and payload[26::4]==rgb[0::3]
            and payload[27::4]==bytes([255])*count,"MMP channel order")
    out.mkdir()
    filename="body_vertex_color_linear.mmp"
    (out/filename).write_bytes(payload)
    result={"schema":"xpz3d.f11.v78.body_diffuse_candidate/v1","sourceGitBlob":BLOB,
            "source_body_xsv_sha256":sha(body_data),"head":head_stats,"body":body_stats,
            "body_overlap":overlap,"coverage":coverage,"bilinear_samples":samples,
            "base_color_factor":factor,"width":N,"height":N,"padding_texels":PAD,
            "mmp":filename,"mmp_bytes":len(payload),"mmp_sha256":sha(payload),
            "encoding":"linear RGB UNORM8, opaque alpha; not sRGB conversion",
            "original_uv_unchanged":True,"original_geometry_unchanged":True,
            "original_normal_map_unchanged":True,"head_color_baked":False,
            "native_material_registered":False,"native_gpu_sampled":False,
            "native_rendered":False,"notes":["Outside core and padding pixels are black; sampled taps must be initialized.",
            "Only fixed vertex/edge-midpoint/centroid samples are bounded; not an exhaustive GPU image comparison.",
            "Do not apply the original factor or vertex colors a second time if binding this diffuse candidate.",
            "Head requires a separate native vertex-color or UV-remap solution; do not bake into existing shared UV."]}
    (out/"body-diffuse-report.json").write_text(json.dumps(result,indent=2,allow_nan=False)+"\n")
    print("V78_BODY_DIFFUSE_OK",json.dumps({"head":head_stats,"body":body_stats,"overlap":overlap,
          "coverage":coverage,"samples":samples,"mmp_bytes":len(payload)},separators=(",",":")))

if __name__=="__main__":
    if len(sys.argv)!=4:
        raise SystemExit("usage: bake-v78-body-diffuse.py GEOMETRY_INPUT TEXTURE_INPUT NEW_OUTPUT")
    main(*(Path(p) for p in sys.argv[1:]))
