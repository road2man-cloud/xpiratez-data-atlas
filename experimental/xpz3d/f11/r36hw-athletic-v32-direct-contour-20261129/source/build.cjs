#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,patchfile,outfile]=process.argv.slice(2);
if(!outfile)throw Error('usage: node build.cjs V30.glb vertex_overrides.json V31.glb');
const src=load(input),patch=JSON.parse(fs.readFileSync(patchfile,'utf8'));
if(src.sha!==patch.sourceSHA256)throw Error('source SHA mismatch');
const builder=new Builder(src),g=builder.g,mesh=g.meshes[0];
const pi=mesh.primitives.findIndex(p=>p.material===patch.material);
if(pi!==patch.primitiveIndex)throw Error('primitive mismatch');
const prim=mesh.primitives[pi],cloth=extract(src,0,pi);
if(cloth.positions.length!==patch.sourceVertexCount)throw Error('vertex count mismatch');
if(g.materials[18].alphaMode!=='OPAQUE'||g.skins[0].joints.length!==63)throw Error('original material or rig changed');
const P=cloth.positions.map(a=>a.slice()),N=cloth.normals.map(a=>a.slice()),before=cloth.positions;
const T=prim.attributes.TANGENT==null?null:values(src,prim.attributes.TANGENT).map(a=>a.slice());
const add=(a,b)=>a.map((v,k)=>v+b[k]),sub=(a,b)=>a.map((v,k)=>v-b[k]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
const unit=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],key=p=>p.map(v=>Math.round(v*1e5)).join(',');
const edits=new Set();let moveMax=0,moveSum=0,frontEdits=0,rearEdits=0,otherEdits=0;
for(const row of patch.edits){
 if(!Array.isArray(row)||row.length!==4)throw Error('bad patch');
 const [id,x,y,z]=row;
 if(!Number.isInteger(id)||id<0||id>=P.length||edits.has(id)||![x,y,z].every(Number.isFinite))throw Error('bad id/xyz');
 const d=Math.hypot(x-before[id][0],y-before[id][1],z-before[id][2]);
 if(d>.0045)throw Error('large delta '+id);
 if(cloth.normals[id][1]>.28)frontEdits++;else if(cloth.normals[id][1]<-.46)rearEdits++;else otherEdits++;
 P[id]=[x,y,z];edits.add(id);moveMax=Math.max(moveMax,d);moveSum+=d;
}
if(edits.size<300||frontEdits<100||rearEdits<200)throw Error('V32 edits incomplete '+JSON.stringify({n:edits.size,frontEdits,rearEdits,otherEdits}));
const groups=new Map();
for(let i=0;i<before.length;i++){const k=key(before[i]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);}
let seamError=0;
for(const ids of groups.values())for(const id of ids)seamError=Math.max(seamError,Math.hypot(...sub(P[id],P[ids[0]])));
if(seamError>1e-6)throw Error('UV seam crack '+seamError);
const acc=new Map();let distorted=0,minAlignment=1;
for(let j=0;j<cloth.indices.length;j+=3){
 const ids=cloth.indices.slice(j,j+3),[a,b,c]=ids;
 let face=cross(sub(P[b],P[a]),sub(P[c],P[a])),prior=cross(sub(before[b],before[a]),sub(before[c],before[a]));
 const den=Math.hypot(...face)*Math.hypot(...prior);
 if(den>1e-12){const alignment=dot(face,prior)/den;minAlignment=Math.min(minAlignment,alignment);if(alignment<.55)distorted++;}
 if(dot(face,cloth.normals[a])<0)face=mul(face,-1);
 const norm=unit(face);
 for(let k=0;k<3;k++){
  const id=ids[k],p=ids[(k+2)%3],q=ids[(k+1)%3];
  const theta=Math.acos(Math.max(-1,Math.min(1,dot(unit(sub(P[p],P[id])),unit(sub(P[q],P[id]))))));
  const kk=key(P[id]);acc.set(kk,add(acc.get(kk)||[0,0,0],mul(norm,theta)));
 }
}
if(distorted)throw Error('distorted faces '+distorted);
// Include one-ring neighbors of edited triangles in normal correction.
const normalZone=new Set(edits);
for(let j=0;j<cloth.indices.length;j+=3){
 const ids=cloth.indices.slice(j,j+3);
 if(ids.some(id=>edits.has(id)))for(const id of ids)normalZone.add(id);
}
let normalUpdated=0;
for(const ids of groups.values()){
 if(!ids.some(id=>normalZone.has(id)))continue;
 const old=unit(ids.reduce((a,i)=>add(a,cloth.normals[i]),[0,0,0]));
 const smooth=unit(acc.get(key(P[ids[0]]))||old);
 const normal=unit(add(mul(old,.3),mul(smooth,.7)));
 for(const id of ids){
  N[id]=normal.slice();normalUpdated++;
  if(T){const t=T[id],v=t.slice(0,3);T[id]=unit(sub(v,mul(normal,dot(normal,v)))).concat(t[3]);}
 }
}
prim.attributes.POSITION=builder.addAccessor(P,'VEC3',5126,34962);
prim.attributes.NORMAL=builder.addAccessor(N,'VEC3',5126,34962);
if(T)prim.attributes.TANGENT=builder.addAccessor(T,'VEC4',5126,34962);
g.asset.generator='R36HW F11 V32 front-sculpt and V14 rear restoration';
g.extras={...(g.extras||{}),athleticSuitV32:{base:'V31',bakedXYZ:true,opaque:true,addedPanels:0,rearContourFrom:'V14',manualFrontDraping:true}};
fs.mkdirSync(path.dirname(outfile),{recursive:true});const saved=builder.save(outfile);
const report={version:'V32',sourceSha256:src.sha,outputSHA256:saved.sha,outputBytes:saved.bytes,garmentVertices:P.length,editedVertices:edits.size,frontEdits,rearEdits,otherEdits,meanEditMeters:moveSum/edits.size,maxEditMeters:moveMax,seamError,distorted,minAlignment,normalUpdated,triangles:mesh.primitives.reduce((a,p)=>a+g.accessors[p.indices].count/3,0),manualFrontStrokes:patch.manualFrontStrokes.length,sculptMethod:'absolute baked XYZ front detail and V14 rear curvature recovery',preservedMaterial:true,preservedJoints:63,noExtraPanels:true,renderedInS2:false,visualAcceptance:false};
const rp=path.resolve(path.dirname(outfile),'../reports/build.json');fs.mkdirSync(path.dirname(rp),{recursive:true});fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
