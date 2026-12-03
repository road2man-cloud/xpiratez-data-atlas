// Conservative weighted garment fan reduction
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
function reduceWeightedFans(input,sha){
 if(sha!=="a715016884860c8047881706ebfbc0e014f8e071")throw Error("Unexpected source");
 const dv=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=dv.getUint32(12,true),g=JSON.parse(String.fromCharCode(...input.slice(20,20+jl))),bin=input.slice(28+jl,28+jl+dv.getUint32(20+jl,true)),d=new DataView(bin.buffer);
 const [h,p]=g.meshes[0].primitives,a=g.accessors,v=g.bufferViews;if(dv.getUint32(0,true)!==0x46546c67||g.skins[0].joints.length!==63||g.meshes[0].primitives.length!==2)throw Error("Unexpected layout");
 function data(i){const x=a[i],y=v[x.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[x.type],sz={5121:1,5123:2,5126:4}[x.componentType],stride=y.byteStride??n*sz,off=(y.byteOffset??0)+(x.byteOffset??0);return Array.from({length:x.count},(_,j)=>Array.from({length:n},(_,k)=>{const q=off+j*stride+k*sz;return x.componentType===5126?d.getFloat32(q,true):x.componentType===5123?d.getUint16(q,true):d.getUint8(q)}))}
 const get=n=>data(p.attributes[n]),pos=get("POSITION"),uv=get("TEXCOORD_0"),norm=get("NORMAL"),tan=get("TANGENT"),col=get("COLOR_0"),ji=get("JOINTS_0"),we=get("WEIGHTS_0"),hp=data(h.attributes.POSITION),tris=p=>{const f=data(p.indices).flat();return Array.from({length:f.length/3},(_,i)=>f.slice(i*3,i*3+3))};
 let faces=tris(p);const head=tris(h),before=faces.length+head.length;
 const sub=(x,y)=>x.map((q,i)=>q-y[i]),add=(x,y)=>x.map((q,i)=>q+y[i]),scale=(x,s)=>x.map(q=>q*s),dot=(x,y)=>x.reduce((s,q,i)=>s+q*y[i],0),len=x=>Math.sqrt(dot(x,x)),unit=x=>x.map(q=>q/len(x)),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],c2=(x,y)=>x[0]*y[1]-x[1]*y[0],key=(x,y)=>x<y?`${x},${y}`:`${y},${x}`,pk=x=>x.map(q=>Math.round(q*1e6)).join(",");
 function topo(fs){const ed=new Map(),inc=Array.from({length:pos.length},()=>[]);fs.forEach((t,i)=>{for(let k=0;k<3;k++){inc[t[k]].push(i);const x=t[k],y=t[(k+1)%3],e=key(x,y);if(!ed.has(e))ed.set(e,[]);ed.get(e).push(x<y?1:-1)}});return{ed,inc}}
 function bd(fs){const {ed}=topo(fs);return{boundary:[...ed].filter(([k,e])=>e.length===1).map(([k])=>k).sort(),bad:[...ed].filter(([k,e])=>e.length>2||e.length===2&&e[0]===e[1]).map(([k])=>k).sort()}}
 const original=bd(faces),locked=new Set(),groups=new Map(),hs=new Set(hp.map(pk));for(const [k,e] of topo(faces).ed)if(e.length!==2||e[0]===e[1])k.split(",").map(Number).forEach(i=>locked.add(i));pos.forEach((p,i)=>{const k=pk(p);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);if(hs.has(k))locked.add(i)});for(const is of groups.values())if(is.length>1)is.forEach(i=>locked.add(i));
 const coeff=pos.map((p,i)=>{const m=new Map();for(let k=0;k<4;k++){const j=ji[i][k],w=we[i][k];if(w)m.set(j,add(m.get(j)??[0,0,0,0],p.map(x=>x*w).concat(w)))}return m});
 function seg(x,y,t){const a=sub(t[1],t[0]),b=sub(t[2],t[0]),dir=sub(y,x),h=cross(dir,b),det=dot(a,h);if(Math.abs(det)<1e-12)return false;const inv=1/det,s=sub(x,t[0]),u=inv*dot(s,h),q=cross(s,a),w=inv*dot(dir,q),r=inv*dot(b,q),e=1e-6;return u>e&&w>e&&u+w<1-e&&r>e&&r<1-e}
 function hit(x,y){for(let k=0;k<3;k++)if(Math.max(...x.map(p=>p[k]))<Math.min(...y.map(p=>p[k]))-1e-8||Math.max(...y.map(p=>p[k]))<Math.min(...x.map(p=>p[k]))-1e-8)return false;for(let i=0;i<3;i++)if(seg(x[i],x[(i+1)%3],y)||seg(y[i],y[(i+1)%3],x))return true;return false}
 const headWorld=head.map(t=>t.map(i=>hp[i])),accepted=[],rejected={},tried=new Set();let evaluated=0;const reject=k=>{rejected[k]=(rejected[k]??0)+1};
 // Each candidate compares the affine skin coefficient fields, not raw equality of weights.
 while(accepted.length<2&&evaluated<100){
 const {inc}=topo(faces),cs=[];for(let i=0;i<pos.length;i++){if(locked.has(i)||tried.has(i)||![3,4].includes(inc[i].length))continue;const patch=inc[i].map(k=>faces[k]),next=new Map();for(const t of patch){const k=t.indexOf(i);next.set(t[(k+1)%3],t[(k+2)%3])}if(next.size!==patch.length)continue;const ring=[[...next.keys()][0]];while(ring.length<patch.length&&!ring.includes(next.get(ring.at(-1))))ring.push(next.get(ring.at(-1)));if(ring.length!==patch.length||next.get(ring.at(-1))!==ring[0])continue;cs.push({i,ring,patch,ids:inc[i],radius:Math.max(...ring.map(j=>len(sub(pos[j],pos[i]))))})}
 cs.sort((a,b)=>a.radius-b.radius||a.i-b.i);let changed=false;
 for(const c of cs){if(evaluated>=100)break;const {i,ring,patch,ids}=c;tried.add(i);evaluated++;
 if(ring.some(j=>tan[j][3]!==tan[i][3])){reject("tangent_sign");continue}
 const sum=patch.map(t=>cross(sub(pos[t[1]],pos[t[0]]),sub(pos[t[2]],pos[t[0]]))).reduce(add,[0,0,0]);if(len(sum)<1e-10){reject("degenerate_patch");continue}
 const n=unit(sum),w=unit(cross(n,sub(pos[ring[0]],pos[i]))),u=unit(cross(w,n)),xy=new Map([i,...ring].map(j=>[j,[dot(sub(pos[j],pos[i]),u),dot(sub(pos[j],pos[i]),w)]]));
 if(!ring.every((j,k)=>c2(sub(xy.get(ring[(k+1)%ring.length]),xy.get(j)),sub(xy.get(ring[(k+2)%ring.length]),xy.get(ring[(k+1)%ring.length])))>1e-10)||patch.some(t=>c2(sub(xy.get(t[1]),xy.get(t[0])),sub(xy.get(t[2]),xy.get(t[0])))<=1e-10)){reject("nonconvex_or_folded");continue}
 function coords(pt,ts){for(const t of ts){const aa=xy.get(t[0]),ab=sub(xy.get(t[1]),aa),ac=sub(xy.get(t[2]),aa),ap=sub(pt,aa),den=c2(ab,ac);if(Math.abs(den)<1e-12)continue;const b=c2(ap,ac)/den,c=c2(ab,ap)/den,bs=[1-b-c,b,c];if(bs.every(x=>x>=-1e-7&&x<=1+1e-7))return {t,bs}}return null}
 const interp=(attr,c)=>attr[c.t[0]].map((_,k)=>c.t.reduce((s,j,i)=>s+attr[j][k]*c.bs[i],0));
 function coeffAt(c){const m=new Map();c.t.forEach((j,i)=>{for(const [k,v] of coeff[j])m.set(k,add(m.get(k)??[0,0,0,0],scale(v,c.bs[i])))});return m}
 function bound(ca,cb){const a=coeffAt(ca),b=coeffAt(cb);let v=0,w=0;for(const k of new Set([...a.keys(),...b.keys()])){const q=sub(a.get(k)??[0,0,0,0],b.get(k)??[0,0,0,0]);v+=len(q.slice(0,3));w+=Math.abs(q[3])}return {position:v,weight:w,conditional:v+3*w}}
 const variants=ring.length===3?[[ring]]:[[[ring[0],ring[1],ring[2]],[ring[0],ring[2],ring[3]]],[[ring[1],ring[2],ring[3]],[ring[1],ring[3],ring[0]]]];
 let best=null,reason="shape";
 for(const np of variants){
 const nn=t=>unit(cross(sub(pos[t[1]],pos[t[0]]),sub(pos[t[2]],pos[t[0]])));if(np.some(t=>patch.some(p=>dot(nn(t),nn(p))<0.98)))continue;
 const samples=[xy.get(i),...ring.map(j=>xy.get(j))];if(ring.length===4){const a=xy.get(np[0][0]),b=xy.get(np[0][2]),ab=sub(b,a);for(const j of ring){const st=xy.get(i),delta=sub(xy.get(j),st),den=c2(ab,delta);if(Math.abs(den)<1e-12)continue;const t=c2(sub(st,a),delta)/den,s=c2(sub(st,a),ab)/den;if(t>0&&t<1&&s>0&&s<1)samples.push(add(a,scale(ab,t)))}}
 let maxPos=0,maxUV=0,maxCol=0,minNorm=1,minTan=1,maxSkin=0,maxWeight=0,ok=true;
 for(const pt of samples){const ca=coords(pt,patch),cb=coords(pt,np);if(!ca||!cb){ok=false;break}const diff=attr=>sub(interp(attr,ca),interp(attr,cb));maxPos=Math.max(maxPos,len(diff(pos)));maxUV=Math.max(maxUV,len(diff(uv)));maxCol=Math.max(maxCol,...diff(col).map(Math.abs));minNorm=Math.min(minNorm,dot(unit(interp(norm,ca)),unit(interp(norm,cb))));minTan=Math.min(minTan,dot(unit(interp(tan,ca).slice(0,3)),unit(interp(tan,cb).slice(0,3))));const b=bound(ca,cb);maxSkin=Math.max(maxSkin,b.conditional);maxWeight=Math.max(maxWeight,b.weight)}
 if(!ok||!Number.isFinite(maxSkin)||maxPos>0.001){reason="shape";continue}
 if(maxUV>0.002||maxCol>0.02||minNorm<0.99||minTan<0.99){reason="attribute";continue}
 if(maxSkin>0.005){reason="skin_bound";continue}
 const rm=new Set(ids),other=faces.filter((_,k)=>!rm.has(k)),nf=[...other,...np];if(new Set(nf.map(t=>[...t].sort((a,b)=>a-b).join(","))).size!==nf.length||JSON.stringify(bd(nf))!==JSON.stringify(original)){reason="topology";continue}
 const world=[...other.map(t=>t.map(j=>pos[j])),...headWorld];if(np.some(t=>world.some(o=>hit(t.map(j=>pos[j]),o)))){reason="patch_crossing";continue}
 const report={center:i,ring,removedFaces:patch,addedFaces:np,maxPos,maxUV,maxCol,minNorm,minTan,maxSkinBound:maxSkin,maxWeightL1:maxWeight,overlaySamples:samples.length};
 if(!best||report.maxSkinBound<best.report.maxSkinBound)best={nf,report}
 }
 if(!best){reject(reason);continue}faces=best.nf;accepted.push(best.report);changed=true;break
 }
 if(!changed)break
 }
 const total=head.length+faces.length;if(!accepted.length)return{report:{evaluated,rejected,accepted,trianglesBefore:before,trianglesAfter:total}};
 const ix=a[p.indices],view=v[ix.bufferView],start=(view.byteOffset??0)+(ix.byteOffset??0),oldBytes=ix.count*2,flat=faces.flat(),newBytes=flat.length*2,save=oldBytes-newBytes,end=start+oldBytes;
 if(save%4||start+oldBytes!==view.byteOffset+view.byteLength||ix.componentType!==5123)throw Error("Unexpected index layout");
 const nb=new Uint8Array(bin.length-save);nb.set(bin.slice(0,start));const nd=new DataView(nb.buffer);flat.forEach((i,k)=>nd.setUint16(start+2*k,i,true));nb.set(bin.slice(end),start+newBytes);ix.count=flat.length;ix.min=[Math.min(...flat)];ix.max=[Math.max(...flat)];view.byteLength-=save;for(const vv of v)if((vv.byteOffset??0)>=end)vv.byteOffset-=save;g.buffers[0].byteLength-=save;
 const output=`F11_V27_V78_UNIFIED_LOD${total}_HAIR_ROOT_STITCH_RUNTIME_WEIGHTED_FAN_CLOTHED.glb`;
 g.meshes[0].name=output.replace(".glb","");g.extras.runtimeWeightedFan={sourceGitBlob:sha,trianglesBefore:before,trianglesAfter:total,removedCenters:accepted.map(c=>c.center),conditionalSkinBound:Math.max(...accepted.map(c=>c.maxSkinBound)),priorExtrasHistorical:true};
 const js=JSON.stringify(g);if([...js].some(c=>c.charCodeAt(0)>127))throw Error("Non-ASCII JSON");const J=js+" ".repeat((4-js.length%4)%4),out=new Uint8Array(28+J.length+nb.length),od=new DataView(out.buffer);od.setUint32(0,0x46546c67,true);od.setUint32(4,2,true);od.setUint32(8,out.length,true);od.setUint32(12,J.length,true);od.setUint32(16,0x4e4f534a,true);for(let i=0;i<J.length;i++)out[20+i]=J.charCodeAt(i);od.setUint32(20+J.length,nb.length,true);od.setUint32(24+J.length,0x004e4942,true);out.set(nb,28+J.length);
 return{out,report:{output,sourceGitBlob:sha,trianglesBefore:before,trianglesAfter:total,remainingOverBudget:Math.max(0,total-2100),sourceBytes:input.length,outputBytes:out.length,garmentTriangles:faces.length,headHandTriangles:head.length,evaluated,rejected,accepted,boundaryEdgesPreserved:original.boundary.length,protectedVertices:locked.size,skinJoints:63,allRetainedVertexBytesUnchanged:true,headHandIndicesUnchanged:true,textureInverseBindBytesUnchanged:true,removedIndexBytes:save,priorUniformSkinSearch:{evaluated:93,rejected:93},gates:{maxPositionError:0.001,maxUVError:0.002,maxColorError:0.02,minInterpolatedNormalTangentDot:0.99,minPatchFaceNormalDot:0.98,maxConditionalSkinError:0.005,translationNormLimit:3},limits:["Conditional bound for affine skin matrices with rotation operator norm <=1 and translation norm <=3 model units; not a native S2 or animation test.","Checks piecewise linear triangle interpolation of per-vertex skinned positions at overlay vertices; no claim for other skinning algorithms or larger transforms.","New patch checked for strict noncoplanar intersections, not full-body collision or coplanar overlap.","No textured rendering; keep earlier candidate and preferred BALANCED." ]}}
}
const [src,out,report]=process.argv.slice(2);if(!src||!out||!report)throw Error('usage: node script.mjs source.glb output.glb report.json');const b=readFileSync(src);const sha=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');const x=reduceWeightedFans(new Uint8Array(b),sha);if(!x.out)throw Error(JSON.stringify(x.report));writeFileSync(out,x.out);writeFileSync(report,JSON.stringify(x.report,null,2)+'\n');
