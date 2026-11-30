#!/usr/bin/env node
'use strict';
function build(input){
 const d=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=d.getUint32(12,true);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==input.length||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(24+jl,true)!==0x004e4942)throw Error("Invalid GLB");
 let s="";for(let i=20;i<20+jl;i+=8192)s+=String.fromCharCode(...input.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(s))),bin=input.slice(28+jl),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),ps=g.meshes[0].primitives,f=ps[0];
 const dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},sizes={5121:1,5123:2,5125:4,5126:4},get={5121:"getUint8",5123:"getUint16",5125:"getUint32",5126:"getFloat32"},counts=()=>({triangles:ps.reduce((a,p)=>a+g.accessors[p.indices].count/3,0),vertices:ps.reduce((a,p)=>a+g.accessors[p.attributes.POSITION].count,0),joints:g.skins[0].joints.length,animations:g.animations?.length||0});
 if(JSON.stringify(counts())!==JSON.stringify({triangles:2100,vertices:1116,joints:63,animations:0})||ps.length!==6||bin.length!==g.buffers[0].byteLength||!g.extras?.V74)throw Error("Wrong input");
 function rows(id){let a=g.accessors[id],v=g.bufferViews[a.bufferView],c=dims[a.type],z=sizes[a.componentType];if(!c||!z||a.sparse)throw Error("Unsupported accessor");return Array.from({length:a.count},(_,i)=>Array.from({length:c},(_,j)=>dv[get[a.componentType]]((v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||c*z)+j*z,true)))}
 const data=Object.fromEntries(Object.entries(f.attributes).map(([k,id])=>[k,rows(id)])),A=data.POSITION.map(p=>p.map(x=>x*1000)),N=data.NORMAL,P=A.map(p=>p.slice()),I=rows(f.indices).flat(),T=Array.from({length:I.length/3},(_,i)=>I.slice(3*i,3*i+3));
 const protect=JSON.stringify([g.nodes,g.skins,g.materials,g.textures,g.images,g.samplers,ps.slice(1),f.attributes.JOINTS_0,f.attributes.WEIGHTS_0,f.attributes.TEXCOORD_0]);
 if(A.length!==82||T.length!==127||T[8].join()!=="3,9,4"||T[49].join()!=="4,9,31"||T[91].join()!=="45,47,49"||T[95].join()!=="49,52,45")throw Error("Unexpected topology");
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),area=(p,t)=>cross(sub(p[t[1]],p[t[0]]),sub(p[t[2]],p[t[0]]));
 const outer=T.filter(t=>t.every(i=>i<45)),cavity=T.filter(t=>t.every(i=>i>=45&&i<=52));
 if(cavity.length!==12)throw Error("Unexpected mouth cavity");
 // View-aligned depth queries; front direction is -Y. Interior cavity must be hidden from the frontal study views.
 const views=[[0,0],[-20,0],[20,0],[0,-12],[0,12],[-15,8],[15,8],[-30,5],[30,5],[-10,-18],[10,-18]];
 function camera(yaw,pitch){let a=yaw*Math.PI/180,b=pitch*Math.PI/180,u=[Math.cos(a),Math.sin(a),0],v=[-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.sin(b),Math.cos(b)],w=[Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b)];return p=>[dot(p,u),dot(p,v),dot(p,w)]}
 function depthTester(p,ts,project){let q=p.map(project),tri=ts.map(t=>t.map(i=>q[i]));return p=>{let best=-Infinity;for(const [a,b,c] of tri){let d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<1e-8)continue;let x=((b[1]-c[1])*(p[0]-c[0])+(c[0]-b[0])*(p[1]-c[1]))/d,y=((c[1]-a[1])*(p[0]-c[0])+(a[0]-c[0])*(p[1]-c[1]))/d,z=1-x-y;if(Math.min(x,y,z)>=-1e-6)best=Math.max(best,x*a[2]+y*b[2]+z*c[2]-p[2])}return best}}
 const W=[];for(let i=0;i<6;i++)for(let j=0;j<6-i;j++){let x=(i+1/3)/6,y=(j+1/3)/6;W.push([x,y,1-x-y])}
 const interp=(p,t,w)=>[0,1,2].map(k=>p[t[0]][k]*w[0]+p[t[1]][k]*w[1]+p[t[2]][k]*w[2]);
 function cavityVisibility(p,ts,ct){let visible=0,total=0,minCover=Infinity;for(const [yaw,pitch] of views){const pr=camera(yaw,pitch),test=depthTester(p,ts,pr);for(const t of ct)for(const w of W){let dep=test(pr(interp(p,t,w)));if(dep<.25)visible++;total++;minCover=Math.min(minCover,dep)}}return {visible,total,minCoverMm:Number.isFinite(minCover)?minCover:null}}
 const cavityBefore=cavityVisibility(A,outer,cavity);
 // Reassign one vertex by contracting a short edge of the closed interior mouth volume, retaining its topology.
 const remove=49,keep=45,collapse=T.map(t=>t.map(i=>i===remove?keep:i)),dropped=collapse.map((t,i)=>new Set(t).size<3?i:-1).filter(i=>i>=0);
 if(dropped.join()!=="91,95")throw Error("Unexpected cavity collapse");
 if(![4,9,45,49].every(i=>data.JOINTS_0[i].join()==="12,0,0,0"&&data.WEIGHTS_0[i].join()==="1,0,0,0"&&data.TEXCOORD_0[i].join()==="0,0"))throw Error("Incompatible weights/UV");
 // Choose the smallest non-deforming contraction of the interior edge. Keep it inside the existing outer surface.
 let valid=[];for(const t of [0,.25,.5,.75,1]){let Q=A.map(p=>p.slice());Q[keep]=add(mul(A[keep],1-t),mul(A[remove],t));let scores=[];for(let k=0;k<T.length;k++)if(!dropped.includes(k)&&T[k].some(i=>i===keep||i===remove)){let a=area(A,T[k]),b=area(Q,collapse[k]);scores.push({ratio:len(b)/len(a),dot:dot(unit(a),unit(b))})}if(scores.every(s=>s.ratio>.20&&s.dot>.25))valid.push({t,Q,minDot:Math.min(...scores.map(s=>s.dot)),minAreaRatio:Math.min(...scores.map(s=>s.ratio))})}
 if(!valid.length)throw Error("No safe interior contraction");
 valid.sort((a,b)=>(b.minDot+.1*Math.min(b.minAreaRatio,1))-(a.minDot+.1*Math.min(a.minAreaRatio,1)));
 const best=valid[0];P[keep]=best.Q[keep];
 // Reuse freed vertex for an actual nose tip. The base point is on the old edge, the 8 mm forward offset is a sculpt assumption.
 const fraction=.54,base=add(mul(A[9],1-fraction),mul(A[4],fraction));P[remove]=[base[0],base[1]-8,base[2]];
 // Small lower-face profile refinements, with no neck seam movement. Existing red-tinted vertices are lip landmarks.
 P[0][1]-=2;P[4][1]+=1.5;P[3][1]+=1;P[1][1]+=.8;
 // Refine chin projection via the existing front chin/lower-lip transition, not the neck boundary.
 P[1][0]+=1.5;
 let U=[];for(let k=0;k<T.length;k++){if(dropped.includes(k))continue;if(k===8){U.push([3,9,remove],[3,remove,4]);continue}if(k===49){U.push([4,remove,31],[remove,9,31]);continue}U.push(collapse[k])}
 const newOuter=U.filter(t=>t.every(i=>i<45||i===remove)),newCavity=U.filter(t=>t.every(i=>i>=45&&i<=52&&i!==remove));
 if(U.length!==T.length||newOuter.length!==outer.length+2||newCavity.length!==cavity.length-2)throw Error("Budget or component count changed");
 const cavityAfter=cavityVisibility(P,newOuter,newCavity);
 // Require the simplified interior to remain hidden in the same view set; if V74 already had exposed samples, do not add any.
 if(cavityAfter.visible>cavityBefore.visible)throw Error("Cavity visibility regression "+JSON.stringify({cavityBefore,cavityAfter}));
 function topology(p,ts){let m=new Map(),dup=new Set(),duplicates=0;for(const t of ts){let key=t.slice().sort((a,b)=>a-b).join(":");if(dup.has(key))duplicates++;dup.add(key);for(let k=0;k<3;k++){let a=t[k],b=t[(k+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(":");m.set(key,(m.get(key)||0)+1)}}return {boundary:[...m.values()].filter(x=>x===1).length,nonmanifold:[...m.values()].filter(x=>x>2).length,degenerate:ts.filter(t=>len(area(p,t))<1e-7).length,duplicates}}
 const topoBefore=topology(A,T),topoAfter=topology(P,U);if(topoAfter.boundary!==topoBefore.boundary||topoAfter.nonmanifold>topoBefore.nonmanifold||topoAfter.degenerate>topoBefore.degenerate||topoAfter.duplicates>topoBefore.duplicates)throw Error("Topology regression "+JSON.stringify({topoBefore,topoAfter}));
 for(let k=0;k<T.length;k++){if(dropped.includes(k)||[8,49].includes(k))continue;const a=area(A,T[k]),b=area(P,collapse[k]);if(len(a)>1e-7&&(len(b)<len(a)*.20||dot(unit(a),unit(b))<.25))throw Error("Triangle deformation "+k)}
 for(const [old,parts] of [[8,[[3,9,remove],[3,remove,4]]],[49,[[4,remove,31],[remove,9,31]]]])for(const t of parts)if(dot(unit(area(A,T[old])),unit(area(P,t)))<.5)throw Error("Nose flip");
 const E=[],ET=[];for(const pi of [3,4]){let p=ps[pi],a=rows(p.attributes.POSITION).map(p=>mul(p,1000)),i=rows(p.indices).flat(),off=E.length;E.push(...a);for(let j=0;j<i.length;j+=3)ET.push(i.slice(j,j+3).map(x=>x+off))}
 function eyeVisibility(p,t){let out=[];for(const [yaw,pitch] of views){const pr=camera(yaw,pitch),test=depthTester(p,t,pr),q={positive:0,negative:0};for(const tr of ET)for(const w of W){let v=interp(E,tr,w),dep=test(pr(v));if(dep>.25)q[v[0]>0?"positive":"negative"]++}out.push({yaw,pitch,hidden:q})}return out}
 const eyeBefore=eyeVisibility(A,T),eyeAfter=eyeVisibility(P,U);
 if(eyeAfter.some((q,i)=>Object.keys(q.hidden).some(k=>q.hidden[k]>eyeBefore[i].hidden[k])))throw Error("V74 eye visibility regressed");
 function normals(p,ts){let n=p.map(()=>[0,0,0]);for(const t of ts){let a=area(p,t);for(const i of t)n[i]=add(n[i],a)}return n.map(unit)}
 let aN=normals(A,T),bN=normals(P,U),newN=N.map((n,i)=>i===remove?bN[i]:len(sub(aN[i],bN[i]))>1e-7?unit(add(n,sub(bN[i],aN[i]))):n.slice());
 let C=data.COLOR_0.map(c=>c.slice());C[keep]=add(mul(C[keep],1-best.t),mul(C[remove],best.t));C[remove]=[.9843137264,.9764705882,.9764705882,1];
 // Update geometry and colors only. The reused vertex already has identical UV and rigid Head skinning.
 let blocks=[bin],off=bin.length;function append(data,oldId,position=false){let old=g.accessors[oldId],c=dims[old.type],z=sizes[old.componentType],buf=new Uint8Array(data.length*c*z),d=new DataView(buf.buffer),set={5121:"setUint8",5123:"setUint16",5125:"setUint32",5126:"setFloat32"}[old.componentType];for(let i=0;i<data.length;i++)for(let j=0;j<c;j++)d[set]((i*c+j)*z,data[i][j],true);let pad=(off+3)&~3;if(pad>off){blocks.push(new Uint8Array(pad-off));off=pad}let vi=g.bufferViews.length,b=g.bufferViews[old.bufferView];g.bufferViews.push({buffer:0,byteOffset:off,byteLength:buf.length,...(b.target?{target:b.target}:{})});blocks.push(buf);off+=buf.length;let a={...old,bufferView:vi,count:data.length};delete a.byteOffset;for(let k of ["min","max"])if(a[k]||position)a[k]=Array.from({length:c},(_,j)=>Math[k](...data.map(r=>old.componentType===5126?Math.fround(r[j]):r[j])));let id=g.accessors.length;g.accessors.push(a);return id}
 f.attributes.POSITION=append(P.map(p=>mul(p,.001)),f.attributes.POSITION,true);f.attributes.NORMAL=append(newN,f.attributes.NORMAL);f.attributes.COLOR_0=append(C,f.attributes.COLOR_0);f.indices=append(U.flat().map(x=>[x]),f.indices);
 if(protect!==JSON.stringify([g.nodes,g.skins,g.materials,g.textures,g.images,g.samplers,ps.slice(1),f.attributes.JOINTS_0,f.attributes.WEIGHTS_0,f.attributes.TEXCOORD_0]))throw Error("Protected structure changed");
 let pad=(off+3)&~3;if(pad>off){blocks.push(new Uint8Array(pad-off));off=pad}g.buffers[0].byteLength=off;g.extras={...(g.extras||{}),V75:{sourceV74GitBlob:"ffb501128e002f1d8a9709d673d058877f517d75",noseTipVertex:49,noseReliefMm:8,triangles:2100,nativeS2Validated:false}};
 let js=unescape(encodeURIComponent(JSON.stringify(g))),jp=(js.length+3)&~3,total=28+jp+off,out=new Uint8Array(total),ov=new DataView(out.buffer);ov.setUint32(0,0x46546c67,true);ov.setUint32(4,2,true);ov.setUint32(8,total,true);ov.setUint32(12,jp,true);ov.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jp);for(let i=0;i<js.length;i++)out[20+i]=js.charCodeAt(i);ov.setUint32(20+jp,off,true);ov.setUint32(24+jp,0x004e4942,true);let pos=28+jp;for(let b of blocks){out.set(b,pos);pos+=b.length}for(let i=0;i<bin.length;i++)if(out[28+jp+i]!==bin[i])throw Error("Original BIN changed");
 const report={version:"V75",sourceV74GitBlob:"ffb501128e002f1d8a9709d673d058877f517d75",...counts(),bytes:total,nose:{vertex:49,baseMm:base,newMm:P[49],forwardReliefMm:8},reallocation:{internalTrianglesBefore:cavity.length,internalTrianglesAfter:newCavity.length,outerTrianglesBefore:outer.length,outerTrianglesAfter:newOuter.length,contractedEdge:[45,49],contraction:best.t,minAreaRatio:best.minAreaRatio,minNormalDot:best.minDot},movedVertices:P.map((p,i)=>({i,from:A[i],to:p})).filter(x=>len(sub(x.from,x.to))>1e-6),normalChanges:newN.filter((n,i)=>len(sub(n,N[i]))>1e-7).length,cavityBefore,cavityAfter,topoBefore,topoAfter,eyeBefore,eyeAfter,unchanged:["all other primitives","all textures and materials","UVs, skin weights, joint hierarchy, inverse bind matrices","original BIN bytes"],limitations:["Nose relief and lip/chin transition are inferred sculpt choices, not measured against original sprite or high-poly surface.","Cavity visibility and eye occlusion use orthographic sample rays only, not textured or S2 rendering.","No native engine import tested."]};return {output:out,report}
}
module.exports=build;
if(require.main===module){const fs=require('node:fs'),path=require('node:path');const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('node build.cjs V74.glb V75.glb');const r=build(fs.readFileSync(input));fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,r.output);console.log(JSON.stringify(r.report,null,2));}
