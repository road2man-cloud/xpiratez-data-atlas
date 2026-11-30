#!/usr/bin/env node
'use strict';
function build(input){
 const d=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=d.getUint32(12,true);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==input.length||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(24+jl,true)!==0x004e4942)throw Error("Invalid GLB");
 let s="";for(let i=20;i<20+jl;i+=8192)s+=String.fromCharCode(...input.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(s))),bin=input.slice(28+jl),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),ps=g.meshes[0].primitives;
 const dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},sizes={5121:1,5123:2,5125:4,5126:4},get={5121:"getUint8",5123:"getUint16",5125:"getUint32",5126:"getFloat32"},counts=()=>({triangles:ps.reduce((a,p)=>a+g.accessors[p.indices].count/3,0),vertices:ps.reduce((a,p)=>a+g.accessors[p.attributes.POSITION].count,0),joints:g.skins[0].joints.length,animations:g.animations?.length||0});
 const expected={triangles:2100,vertices:1116,joints:63,animations:0};if(JSON.stringify(counts())!==JSON.stringify(expected)||ps.length!==6||bin.length!==g.buffers[0].byteLength||!g.extras?.V77)throw Error("Wrong input");
 function rows(id){let a=g.accessors[id],v=g.bufferViews[a.bufferView],c=dims[a.type],z=sizes[a.componentType];if(!c||!z||a.sparse)throw Error("Unsupported accessor");return Array.from({length:a.count},(_,i)=>Array.from({length:c},(_,j)=>dv[get[a.componentType]]((v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||c*z)+j*z,true)))}
 const protect=JSON.stringify([g.nodes,g.skins,g.textures,g.images,g.samplers,ps.map(p=>({material:p.material,attributes:Object.fromEntries(Object.entries(p.attributes).filter(([k])=>k!=="NORMAL"))})),g.materials.filter((_,i)=>i!==ps[2].material)]);
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),area=(p,t)=>cross(sub(p[t[1]],p[t[0]]),sub(p[t[2]],p[t[0]])),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const M=ps.map(p=>{let P=rows(p.attributes.POSITION),N=rows(p.attributes.NORMAL),I=rows(p.indices).flat(),J=rows(p.attributes.JOINTS_0),W=rows(p.attributes.WEIGHTS_0);return {P,N,NN:N.map(x=>x.slice()),J,W,T:Array.from({length:I.length/3},(_,i)=>I.slice(i*3,i*3+3))}});
 function topo(P,T){let edges=new Map(),seen=new Set(),duplicates=0,degenerate=0;for(const t of T){let k=t.slice().sort((a,b)=>a-b).join(":");if(seen.has(k))duplicates++;seen.add(k);if(len(area(P,t))<1e-12)degenerate++;for(let i=0;i<3;i++){let a=t[i],b=t[(i+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(":");if(!edges.has(key))edges.set(key,[]);edges.get(key).push(a<b?1:-1)}}let boundary=[...edges].filter(([_,v])=>v.length===1).map(([k])=>k).sort();return {duplicates,degenerate,nonmanifold:[...edges.values()].filter(v=>v.length>2).length,inconsistentEdges:[...edges.values()].filter(v=>v.length===2&&v[0]===v[1]).length,boundary:boundary.length,boundaryKeys:boundary,unreferenced:P.length-new Set(T.flat()).size}}
 const before=M.map(m=>topo(m.P,m.T)),body=M[5],remove=[991,1011];
 if(body.T[991].join()!=="501,502,503"||body.T[1011].join()!=="502,501,503"||body.T.filter(t=>t.includes(501)).length!==2)throw Error("Unexpected duplicate topology");
 body.T=body.T.filter((_,i)=>!remove.includes(i));
 const after=M.map(m=>topo(m.P,m.T));
 if(after[5].duplicates||after[5].nonmanifold||after[5].inconsistentEdges||after[5].degenerate||JSON.stringify(after[5].boundaryKeys)!==JSON.stringify(before[5].boundaryKeys))throw Error("Topology repair failed");
 function incidents(m){let a=m.P.map(()=>[]);for(let ti=0;ti<m.T.length;ti++){let t=m.T[ti],n=unit(area(m.P,t));for(let k=0;k<3;k++){let i=t[k],u=unit(sub(m.P[t[(k+1)%3]],m.P[i])),v=unit(sub(m.P[t[(k+2)%3]],m.P[i])),angle=Math.acos(clamp(dot(u,v),-1,1));a[i].push({n,w:Math.max(.05,angle),ti})}}return a}
 const inc=M.map(incidents);
 function stats(m,n){let a=[];for(let t of m.T){let face=unit(area(m.P,t));for(let i of t)a.push(dot(face,n[i]))}return {corners:a.length,negative:a.filter(x=>x<-.00001).length,severe:a.filter(x=>x<-.25).length,mean:a.reduce((s,x)=>s+x,0)/a.length,negativeSquared:a.reduce((s,x)=>s+Math.min(0,x)**2,0),worst:Math.min(...a)}}
 const baseline=M.map(m=>stats(m,m.N));
 // Preserve identical seam normals across the two material primitives and hair UV duplicates.
 const groups=[],used=new Set(),key=(pi,i)=>pi+":"+i;function group(list){if(list.some(([p,i])=>used.has(key(p,i))))throw Error("Overlapping normal group");for(let [p,i] of list)used.add(key(p,i));groups.push(list)}
 const wristPairs=[[9,273],[10,272],[11,275],[12,276],[13,382],[14,381],[17,383],[18,384]];
 for(let [i,j] of wristPairs){if(len(sub(M[2].P[i],M[5].P[j]))>1e-7||JSON.stringify(M[2].J[i])!==JSON.stringify(M[5].J[j])||JSON.stringify(M[2].W[i])!==JSON.stringify(M[5].W[j]))throw Error("Wrist mismatch");group([[2,i],[5,j]])}
 for(let i=0;i<M[1].P.length;i++){if(used.has(key(1,i)))continue;let ids=[];for(let j=i;j<M[1].P.length;j++)if(!used.has(key(1,j))&&len(sub(M[1].P[i],M[1].P[j]))<1e-7)ids.push([1,j]);group(ids)}
 for(let pi of [0,2,5])for(let i=0;i<M[pi].P.length;i++)if(!used.has(key(pi,i)))group([[pi,i]]);
 const changed=[],skipped=[];
 function metric(n,faces,orig){let dd=faces.map(x=>dot(n,x.n)),neg=dd.filter(x=>x<-.00001).length,severe=dd.filter(x=>x<-.25).length;let loss=dd.reduce((s,x,i)=>s+faces[i].w*(Math.max(0,.07-x)**2),0)/faces.reduce((s,x)=>s+x.w,0);return {neg,severe,loss,angle:Math.acos(clamp(dot(n,orig),-1,1))*180/Math.PI,mean:dd.reduce((s,x)=>s+x,0)/dd.length}}
 for(const list of groups){
  let faces=list.flatMap(([p,i])=>inc[p][i]);if(!faces.length)continue;
  let orig=unit(list.reduce((s,[p,i])=>add(s,M[p].N[i]),[0,0,0]));if(len(orig)<.9)continue;
  let a=metric(orig,faces,orig);if(!a.neg)continue;
  let avg=unit(faces.reduce((s,f)=>add(s,mul(f.n,f.w)),[0,0,0])),unweighted=unit(faces.reduce((s,f)=>add(s,f.n),[0,0,0]));
  let candidates=[orig,avg,unweighted];
  for(let t of [.15,.3,.5,.7,.9,1])for(let target of [avg,unweighted,...faces.map(f=>f.n)])candidates.push(unit(add(mul(orig,1-t),mul(target,t))));
  // Iterative spherical hinge descent with authored normal as a soft prior.
  for(let start of [orig,avg,unweighted])for(let prior of [.015,.05,.12]){let n=start;for(let k=0;k<60;k++){let v=mul(orig,prior);for(let f of faces){let gap=.09-dot(n,f.n);if(gap>0)v=add(v,mul(f.n,gap*f.w))}let tang=sub(v,mul(n,dot(n,v))),q=unit(add(n,mul(tang,.25/(1+k*.035))));if(len(q)>.9)n=q;if(k%5===4)candidates.push(n)}}
  let best=null,baseScore=a.loss+.02*(a.angle/90)**2;for(let n of candidates){if(len(n)<.99)continue;let m=metric(n,faces,orig);if(m.angle>100||m.neg>a.neg||m.severe>a.severe||m.loss>a.loss+1e-7)continue;let score=m.loss+.02*(m.angle/90)**2+.01*m.neg/faces.length+.025*m.severe/faces.length;if(!best||score<best.score)best={n,m,score}}
  if(best&&(best.m.neg<a.neg||best.m.severe<a.severe||best.m.loss<a.loss*.8)&&best.m.angle>.001&&best.score<baseScore+.01*a.neg/faces.length+.025*a.severe/faces.length){for(let [p,i] of list)M[p].NN[i]=best.n.slice();changed.push({vertices:list,before:a,after:best.m})}else skipped.push({vertices:list,negative:a.neg,severe:a.severe});
 }
 const result=M.map(m=>stats(m,m.NN));for(let i of [0,1,2,5])if(result[i].negative>baseline[i].negative||result[i].severe>baseline[i].severe||result[i].negativeSquared>baseline[i].negativeSquared+1e-6)throw Error("Normal regression "+i);
 for(let [i,j] of wristPairs)if(len(sub(M[2].NN[i],M[5].NN[j]))>1e-7)throw Error("Wrist normal regression");
 const skinMat=g.materials[ps[2].material].pbrMetallicRoughness,oldRoughness=skinMat.roughnessFactor,bodyRoughness=g.materials[ps[5].material].pbrMetallicRoughness.roughnessFactor;
 skinMat.roughnessFactor=bodyRoughness;
 let blocks=[bin],off=bin.length;
 function append(data,oldId){let old=g.accessors[oldId],c=dims[old.type],z=sizes[old.componentType],buf=new Uint8Array(data.length*c*z),v=new DataView(buf.buffer),set={5121:"setUint8",5123:"setUint16",5125:"setUint32",5126:"setFloat32"}[old.componentType];for(let i=0;i<data.length;i++)for(let j=0;j<c;j++)v[set]((i*c+j)*z,data[i][j],true);let pad=(off+3)&~3;if(pad>off){blocks.push(new Uint8Array(pad-off));off=pad}let vi=g.bufferViews.length,oldV=g.bufferViews[old.bufferView];g.bufferViews.push({buffer:0,byteOffset:off,byteLength:buf.length,...(oldV.target?{target:oldV.target}:{})});blocks.push(buf);off+=buf.length;let a={...old,bufferView:vi,count:data.length};delete a.byteOffset;for(let k of ["min","max"])if(a[k])a[k]=Array.from({length:c},(_,j)=>Math[k](...data.map(r=>old.componentType===5126?Math.fround(r[j]):r[j])));let id=g.accessors.length;g.accessors.push(a);return id}
 for(let i of [0,1,2,5])if(M[i].N.some((n,j)=>len(sub(n,M[i].NN[j]))>1e-7))ps[i].attributes.NORMAL=append(M[i].NN,ps[i].attributes.NORMAL);
 ps[5].indices=append(body.T.flat().map(x=>[x]),ps[5].indices);
 if(protect!==JSON.stringify([g.nodes,g.skins,g.textures,g.images,g.samplers,ps.map(p=>({material:p.material,attributes:Object.fromEntries(Object.entries(p.attributes).filter(([k])=>k!=="NORMAL"))})),g.materials.filter((_,i)=>i!==ps[2].material)])||counts().triangles!==2098||counts().vertices!==1116||counts().joints!==63||counts().animations!==0)throw Error("Protected data changed");
 let pad=(off+3)&~3;if(pad>off){blocks.push(new Uint8Array(pad-off));off=pad}g.buffers[0].byteLength=off;g.extras={...(g.extras||{}),V78:{sourceV77GitBlob:"41e5041247be4cc0523926986ffa0b566bf07ebe",scope:"duplicate pair removal, localized normal repair, skin material continuity",triangles:2098,nativeS2Validated:false}};
 let js=unescape(encodeURIComponent(JSON.stringify(g))),jp=(js.length+3)&~3,total=28+jp+off,out=new Uint8Array(total),ov=new DataView(out.buffer);ov.setUint32(0,0x46546c67,true);ov.setUint32(4,2,true);ov.setUint32(8,total,true);ov.setUint32(12,jp,true);ov.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jp);for(let i=0;i<js.length;i++)out[20+i]=js.charCodeAt(i);ov.setUint32(20+jp,off,true);ov.setUint32(24+jp,0x004e4942,true);let pos=28+jp;for(let q of blocks){out.set(q,pos);pos+=q.length}for(let i=0;i<bin.length;i++)if(out[28+jp+i]!==bin[i])throw Error("Original BIN changed");
 const report={version:"V78",sourceV77GitBlob:"41e5041247be4cc0523926986ffa0b566bf07ebe",...counts(),bytes:total,removedBodyTriangles:remove,orphanedBodyVertex:501,topologyBefore:before,topologyAfter:after,normalMetricsBefore:baseline,normalMetricsAfter:result,normalChangesPerPrimitive:M.map(m=>m.N.filter((n,i)=>len(sub(n,m.NN[i]))>1e-7).length),changedGroups:changed,unresolvedGroups:skipped,roughness:{skinBefore:oldRoughness,skinAfter:bodyRoughness},unchanged:["all vertex positions, UVs, colors, skin weights and joint hierarchy","all textures and other materials","all eye geometry and normals","original BIN bytes"],limitations:["Normal metrics compare authored normals against local geometric face normals after duplicate removal; remaining negative corners can arise at strongly concave or folded regions.","No S2 rendering or visual quality validation. The orphan vertex and unused bufferViews/accessors remain until compaction.","No sprite palette or geometry reference newly recovered."]};
 return {output:out,report}
}
module.exports=build;
if(require.main===module){const fs=require('node:fs'),path=require('node:path');const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('node build.cjs V77.glb V78.glb');const r=build(fs.readFileSync(input));fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,r.output);console.log(JSON.stringify(r.report,null,2));}
