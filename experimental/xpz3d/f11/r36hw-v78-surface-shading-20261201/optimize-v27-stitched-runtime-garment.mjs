// F11 V27 garment-only LOD budget continuation.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
function optimizeF11(input,sourceSha){
 if(sourceSha!=="5848d914bb30bf71a61a6a74bc942960ab313f17")throw Error("Unexpected source blob");
 const dv=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=dv.getUint32(12,true),g=JSON.parse(String.fromCharCode(...input.slice(20,20+jl))),bin=input.slice(28+jl,28+jl+dv.getUint32(20+jl,true)),d=new DataView(bin.buffer);
 if(dv.getUint32(0,true)!==0x46546c67||g.meshes.length!==1||g.meshes[0].primitives.length!==2||g.skins[0].joints.length!==63)throw Error("Unexpected source structure");
 const [p0,p1]=g.meshes[0].primitives,a=g.accessors,v=g.bufferViews;
 function data(i){const x=a[i],y=v[x.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[x.type],sz={5121:1,5123:2,5126:4}[x.componentType],stride=y.byteStride??n*sz,off=(y.byteOffset??0)+(x.byteOffset??0);return Array.from({length:x.count},(_,j)=>Array.from({length:n},(_,k)=>{const q=off+j*stride+k*sz;return x.componentType===5126?d.getFloat32(q,true):x.componentType===5123?d.getUint16(q,true):d.getUint8(q)}))}
 function tris(p){const f=data(p.indices).flat();return Array.from({length:f.length/3},(_,i)=>({id:i,idx:f.slice(i*3,i*3+3)}))}
 const pos=data(p1.attributes.POSITION),hp=data(p0.attributes.POSITION),norm=data(p1.attributes.NORMAL),uv=data(p1.attributes.TEXCOORD_0),tan=data(p1.attributes.TANGENT),joints=data(p1.attributes.JOINTS_0),weights=data(p1.attributes.WEIGHTS_0),col=data(p1.attributes.COLOR_0);
 let faces=tris(p1),head=tris(p0),before=faces.length+head.length;
 const sub=(x,y)=>x.map((q,i)=>q-y[i]),dot=(x,y)=>x.reduce((s,q,i)=>s+q*y[i],0),len=x=>Math.sqrt(dot(x,x)),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],key=(x,y)=>x<y?x+","+y:y+","+x,pk=x=>x.map(q=>Math.round(q*1e6)).join(","),normal=t=>cross(sub(pos[t[1]],pos[t[0]]),sub(pos[t[2]],pos[t[0]])),areaUV=t=>{const x=sub(uv[t[1]],uv[t[0]]),y=sub(uv[t[2]],uv[t[0]]);return x[0]*y[1]-x[1]*y[0]};
 function topology(fs){const ed=new Map(),nb=Array.from({length:pos.length},()=>new Set());for(const f of fs){const t=f.idx;for(let i=0;i<3;i++){const x=t[i],y=t[(i+1)%3],k=key(x,y);if(!ed.has(k))ed.set(k,[]);ed.get(k).push({id:f.id,op:t[(i+2)%3],dir:x<y?1:-1});nb[x].add(y);nb[y].add(x)}}return {ed,nb}}
 function defects(fs){const {ed}=topology(fs);return {boundary:[...ed].filter(([k,e])=>e.length===1).map(([k])=>k).sort(),bad:[...ed].filter(([k,e])=>e.length>2||e.length===2&&e[0].dir===e[1].dir).map(([k])=>k).sort()}}
 const startTopology=topology(faces),startDefects=defects(faces),locked=new Set(),groups=new Map(),hkeys=new Set(hp.map(pk));
 for(const [k,e] of startTopology.ed)if(e.length!==2||e[0].dir===e[1].dir)k.split(",").map(Number).forEach(x=>locked.add(x));
 pos.forEach((p,i)=>{const k=pk(p);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);if(hkeys.has(k))locked.add(i)});
 for(const vs of groups.values())if(vs.length>1)vs.forEach(i=>locked.add(i));
 const sameSkin=(x,y)=>{const m=new Map();for(let k=0;k<4;k++){m.set(joints[x][k],(m.get(joints[x][k])??0)+weights[x][k]);m.set(joints[y][k],(m.get(joints[y][k])??0)-weights[y][k])}return [...m.values()].every(q=>Math.abs(q)<1e-6)};
 function triBox(t){return [0,1,2].map(k=>[Math.min(...t.map(x=>x[k])),Math.max(...t.map(x=>x[k]))])}
 function segmentHit(x,y,t){const a=sub(t[1],t[0]),b=sub(t[2],t[0]),dir=sub(y,x),h=cross(dir,b),det=dot(a,h);if(Math.abs(det)<1e-12)return false;const inv=1/det,s=sub(x,t[0]),u=inv*dot(s,h),q=cross(s,a),w=inv*dot(dir,q),r=inv*dot(b,q),e=1e-6;return u>e&&w>e&&u+w<1-e&&r>e&&r<1-e}
 function intersects(x,y){const bx=triBox(x),by=triBox(y);if(bx.some((q,i)=>q[1]<by[i][0]-1e-8||by[i][1]<q[0]-1e-8))return false;for(let i=0;i<3;i++){if(segmentHit(x[i],x[(i+1)%3],y)||segmentHit(y[i],y[(i+1)%3],x))return true}return false}
 const headWorld=head.map(f=>f.idx.map(i=>hp[i]));
 const accepted=[{keep:897,drop:1119,length:0.01346982119802555,removed:[1387,1388],changed:[1380,1383,1384],minAreaRatio:0.9812221531674372,minFaceNormalDot:0.9999822424037992,minUVAreaRatio:1},{keep:796,drop:1011,length:0.013971013919157133,removed:[798,799],changed:[791,794,795],minAreaRatio:1.0267176109513674,minFaceNormalDot:0.9998904379898528,minUVAreaRatio:1},{keep:1047,drop:1046,length:0.01513616820785489,removed:[1134,1135],changed:[1136,1162,1164,1165],minAreaRatio:1.0022827494345494,minFaceNormalDot:0.9969139135433733,minUVAreaRatio:1},{keep:918,drop:922,length:0.02206260694473328,removed:[1488,1489],changed:[1481,1484,1485],minAreaRatio:1.038426730817581,minFaceNormalDot:0.9999789464907645,minUVAreaRatio:1}];
 // Reapply four already accepted operations from the first pass; do not repeat its search.
 for(const c of accepted){const next=faces.map(f=>({id:f.id,idx:f.idx.map(i=>i===c.drop?c.keep:i)}));const removed=next.filter(f=>new Set(f.idx).size<3).map(f=>f.id);if(JSON.stringify(removed)!==JSON.stringify(c.removed))throw Error("Checkpoint mismatch");faces=next.filter(f=>new Set(f.idx).size===3)}
 const rejected={};let evaluated=0;const tried=new Set(),reject=k=>{rejected[k]=(rejected[k]??0)+1};
 while(accepted.length<6){
  const {ed,nb}=topology(faces),cs=[];
  for(const [k,e] of ed){if(e.length!==2)continue;const [x,y]=k.split(",").map(Number);if(locked.has(x)||locked.has(y)||!sameSkin(x,y))continue;
   const length=len(sub(pos[x],pos[y])),uvdist=len(sub(uv[x],uv[y]));if(length>0.045||dot(norm[x],norm[y])<0.98||dot(tan[x].slice(0,3),tan[y].slice(0,3))<0.98||tan[x][3]!==tan[y][3]||uvdist>0.025||Math.max(...sub(col[x],col[y]).map(Math.abs))>0.025)continue;
   const common=[...nb[x]].filter(n=>nb[y].has(n));if(common.length!==2||!e.every(q=>common.includes(q.op)))continue;
   for(const [keep,drop] of [[x,y],[y,x]]){const degenerateUV=uvdist<1e-9&&faces.some(f=>f.idx.includes(drop)&&!f.idx.includes(keep)&&Math.abs(areaUV(f.idx))<1e-12);if(length>0.025||degenerateUV)cs.push({keep,drop,length,degenerateUV})}
  }
  cs.sort((x,y)=>x.length-y.length||x.keep-y.keep||x.drop-y.drop);
  let success=false;
  for(const c of cs){const {keep,drop}=c,k=keep+":"+drop;if(tried.has(k))continue;if(evaluated>=100)break;tried.add(k);evaluated++;
   const changed=[],removed=[],next=[];let valid=true,minRatio=Infinity,minDot=1,minUV=Infinity,zeroUV=0;
   for(const f of faces){if(!f.idx.includes(drop)){next.push(f);continue}
    const ix=f.idx.map(i=>i===drop?keep:i);if(new Set(ix).size<3){removed.push(f.id);continue}
    const n0=normal(f.idx),n1=normal(ix),ratio=len(n1)/len(n0),nd=dot(n0,n1)/(len(n0)*len(n1)),u0=areaUV(f.idx),u1=areaUV(ix);
    let ur=u1/u0;if(Math.abs(u0)<1e-12&&Math.abs(u1)<1e-12&&len(sub(uv[keep],uv[drop]))<1e-9){ur=1;zeroUV++}
    if(!Number.isFinite(ratio)||!Number.isFinite(nd)||ratio<0.5||ratio>2||nd<0.98||!Number.isFinite(ur)||ur<0.4||ur>2.5){valid=false;break}
    minRatio=Math.min(minRatio,ratio);minDot=Math.min(minDot,nd);minUV=Math.min(minUV,ur);const nf={id:f.id,idx:ix};changed.push({old:f,new:nf});next.push(nf)
   }
   if(!valid||removed.length!==2||!changed.length){reject("face_or_uv");continue}
   const uniq=new Set(next.map(f=>[...f.idx].sort((a,b)=>a-b).join(",")));if(uniq.size!==next.length){reject("duplicate_face");continue}
   const ds=defects(next);if(JSON.stringify(ds.boundary)!==JSON.stringify(startDefects.boundary)||ds.bad.some(k=>!startDefects.bad.includes(k))){reject("topology");continue}
   const oldMap=new Map(faces.map(f=>[f.id,f.idx.map(i=>pos[i])])),newWorld=next.map(f=>({id:f.id,world:f.idx.map(i=>pos[i])}));
   let crossing=false;
   for(const f of changed){const x=f.new.idx.map(i=>pos[i]),old=f.old.idx.map(i=>pos[i]);
    for(const other of newWorld){if(other.id===f.new.id)continue;if(intersects(x,other.world)&&!intersects(old,oldMap.get(other.id))){crossing=true;break}}
    if(!crossing)for(const other of headWorld){if(intersects(x,other)&&!intersects(old,other)){crossing=true;break}}
    if(crossing)break
   }
   if(crossing){reject("new_proper_crossing");continue}
   faces=next;accepted.push({...c,removed,changed:changed.map(f=>f.new.id),minAreaRatio:minRatio,minFaceNormalDot:minDot,minUVAreaRatio:minUV,unchangedZeroUVFaces:zeroUV});success=true;break
  }
  if(!success)break
 }
 const ix=a[p1.indices],view=v[ix.bufferView],start=(view.byteOffset??0)+(ix.byteOffset??0),oldBytes=ix.count*2,flat=faces.flatMap(f=>f.idx),newBytes=flat.length*2,save=oldBytes-newBytes,end=start+oldBytes;
 if(save%4||start+oldBytes!==view.byteOffset+view.byteLength||ix.componentType!==5123)throw Error("Unexpected index layout");
 const nb=new Uint8Array(bin.length-save);nb.set(bin.slice(0,start),0);const nd=new DataView(nb.buffer);flat.forEach((i,k)=>nd.setUint16(start+2*k,i,true));nb.set(bin.slice(end),start+newBytes);
 ix.count=flat.length;ix.min=[Math.min(...flat)];ix.max=[Math.max(...flat)];view.byteLength-=save;for(const v0 of v)if((v0.byteOffset??0)>=end)v0.byteOffset-=save;g.buffers[0].byteLength-=save;
 const total=head.length+faces.length,output=`F11_V27_V78_UNIFIED_LOD${total}_HAIR_ROOT_STITCH_RUNTIME_GARMENT_CLOTHED.glb`;
 g.meshes[0].name=output.replace(".glb","");
 g.extras={...g.extras,runtimeGarmentBudget:{sourceGitBlob:sourceSha,trianglesBefore:before,trianglesAfter:total,garmentInteriorEndpointCollapses:accepted.map(c=>[c.drop,c.keep]),previousExtrasAreHistorical:true}};
 const js=JSON.stringify(g);if([...js].some(c=>c.charCodeAt(0)>127))throw Error("Unexpected non-ASCII glTF JSON");const pad=(4-js.length%4)%4,J=js+" ".repeat(pad),out=new Uint8Array(28+J.length+nb.length),od=new DataView(out.buffer);
 od.setUint32(0,0x46546c67,true);od.setUint32(4,2,true);od.setUint32(8,out.length,true);od.setUint32(12,J.length,true);od.setUint32(16,0x4e4f534a,true);for(let i=0;i<J.length;i++)out[20+i]=J.charCodeAt(i);od.setUint32(20+J.length,nb.length,true);od.setUint32(24+J.length,0x004e4942,true);out.set(nb,28+J.length);
 const report={sourceGitBlob:sourceSha,output,sourceBytes:input.length,outputBytes:out.length,trianglesBefore:before,trianglesAfter:total,headAndHandTriangles:head.length,garmentTrianglesBefore:before-head.length,garmentTrianglesAfter:faces.length,remainingOverBudget:Math.max(0,total-2100),lockedGarmentVertices:locked.size,boundaryEdgesPreserved:startDefects.boundary.length,existingDefectiveEdges:startDefects.bad.length,skinJoints:63,allVertexAttributeBytesPreserved:true,headHandIndicesPreserved:true,textureAndInverseBindBytesPreserved:true,removedIndexBytes:save,firstPass:{evaluated:93,rejected:{face_or_uv:89},accepted:4},secondPass:{evaluated,rejected,accepted:accepted.length-4},accepted,limitations:["Strict interior crossings checked only for changed garment triangles; not a full-body collision or coplanar test.","Second pass allows unchanged degenerate UV triangles only when collapsed endpoints have identical UVs, and expands edge length limit to 0.045; existing geometry is not claimed visually identical.","All unused garment vertices intentionally retained.","No new rendered silhouette, animated deformation, or native S2 import test.","Existing 2112-triangle source and preferred BALANCED asset retained."]};
 return {out,report}
}
const [source,output,reportPath]=process.argv.slice(2);
if(!source||!output||!reportPath)throw Error('usage: node script.mjs source.glb output.glb report.json');
const bytes=readFileSync(source);const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const result=optimizeF11(new Uint8Array(bytes),sha);
writeFileSync(output,result.out);writeFileSync(reportPath,JSON.stringify(result.report,null,2)+'\n');
