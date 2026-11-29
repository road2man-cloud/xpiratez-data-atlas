#!/usr/bin/env node
'use strict';
/* V39: integrated stylized adult anatomy on N21 bare body.
   Refines EXISTING skin primitives 3 and 6, no detached breast or pelvis panels.
   +X model left, -Y anterior, +Z superior. Zero anatomical meaning for clothing primitive.
   User provided pixel sprite and image are non-metric visual references. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [src,dst]=process.argv.slice(2);
if(!src||!dst)throw Error('node build.cjs N21_BARE.glb V39_BARE.glb');
const Q=load(src),g=Q.g,build=new Builder(Q),primitives=build.g.meshes[0].primitives;
if(g.skins[0].joints.length!==63||primitives.length<7)throw Error('Unexpected N21 adult body rig/layout');
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const bell=(x,c,s)=>Math.exp(-.5*Math.pow((x-c)/s,2));
const dist=a=>Math.hypot(...a),sub=(a,b)=>a.map((x,k)=>x-b[k]),add=(a,b)=>a.map((x,k)=>x+b[k]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0);
const unit=a=>mul(a,1/(dist(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const copy=a=>a.map(v=>Array.isArray(v)?v.slice():v);
const round=a=>a.map(x=>+x.toFixed(8));
const joints=g.skins[0].joints.length;
const painted={chest:{},pelvis:{}};
function subdivide(mesh,level){
 const m={P:copy(mesh.positions),N:copy(mesh.normals),UV:copy(mesh.uvs),C:mesh.colors?mesh.colors.map(c=>c.length===4?c.slice():[...c,1]):mesh.positions.map(()=>[1,1,1,1]),
 J:copy(mesh.joints),W:copy(mesh.weights),T:mesh.tangents?copy(mesh.tangents):null,I:mesh.indices.slice()};
 let boundaryCount=0;
 const initial=m.P.length;
 for(let pass=0;pass<level;pass++){
  const cache=new Map(),next=[];
  const mix=(a,b)=>a.map((v,k)=>(v+b[k])*.5);
  const midpoint=(a,b)=>{
   const key=Math.min(a,b)+':'+Math.max(a,b);if(cache.has(key))return cache.get(key);
   const id=m.P.length;cache.set(key,id);
   m.P.push(mix(m.P[a],m.P[b]));m.N.push(unit(mix(m.N[a],m.N[b])));
   m.UV.push(mix(m.UV[a],m.UV[b]));m.C.push(mix(m.C[a],m.C[b]));
   const jointWeight=new Map();for(const old of [a,b]){
    for(let k=0;k<4;k++)jointWeight.set(m.J[old][k],(jointWeight.get(m.J[old][k])||0)+m.W[old][k]*.5);
   }
   const items=[...jointWeight.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4),total=items.reduce((s,x)=>s+x[1],0)||1;
   m.J.push(Array.from({length:4},(_,k)=>items[k]?.[0]??0));
   m.W.push(Array.from({length:4},(_,k)=>(items[k]?.[1]??0)/total));
   if(m.T){const tangent=unit(mix(m.T[a].slice(0,3),m.T[b].slice(0,3)));m.T.push([...tangent,m.T[a][3]]);}
   return id;
  };
  for(let i=0;i<m.I.length;i+=3){
   const [a,b,c]=m.I.slice(i,i+3),ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
   next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);
  }
  m.I=next;
 }
 return {m,initial,final:m.P.length};
}
const coordKey=p=>p.map(x=>Math.round(x*1e6)).join(',');
function surfaceNormals(m){
 const result=m.P.map(()=>[0,0,0]);
 for(let t=0;t<m.I.length;t+=3){
  const [a,b,c]=m.I.slice(t,t+3),n=cross(sub(m.P[b],m.P[a]),sub(m.P[c],m.P[a]));
  for(const id of [a,b,c])result[id]=add(result[id],n);
 }
 const bucket=new Map();
 for(let id=0;id<m.P.length;id++){const k=coordKey(m.P[id]);bucket.set(k,add(bucket.get(k)||[0,0,0],result[id]));}
 for(let id=0;id<m.P.length;id++){
  let nn=unit(bucket.get(coordKey(m.P[id]))||result[id]);
  if(dot(nn,m.N[id])<0)nn=mul(nn,-1);
  // Avoid changing original non-front normals too strongly.
  const blend=.88;
  m.N[id]=unit(add(mul(nn,blend),mul(m.N[id],1-blend)));
  if(m.T){const old=m.T[id],axis=sub(old.slice(0,3),mul(m.N[id],dot(old.slice(0,3),m.N[id])));m.T[id]=[...unit(axis),old[3]];}
 }
}
function colorMove(c,mark,strength){
 const base=c.slice(),dst=mark;
 for(let j=0;j<3;j++)c[j]=clamp(base[j]*(1-strength)+dst[j]*strength,.03,1);
}
function shapeChest(p,n){
 const [x,y,z]=p,ax=Math.abs(x);
 if(ax<.035||ax>.36||z<1.20||z>1.50||n[1]>-.12||y>0.10)return null;
 const side=x<0?-1:1,centerX=side*(side<0?.164:.157),centerZ=side<0?1.354:1.348;
 const dx=x-centerX,dz=z-centerZ;
 const ellipse=Math.hypot(dx/.024,dz/.021),areola=Math.max(0,1-smooth(.72,1.26,ellipse));
 const nipple=Math.max(0,1-smooth(.2,1.15,Math.hypot(dx/.007,dz/.0072)));
 const breast=bell(dx,0,.109)*bell(dz,-.016,.106);
 const lower=bell(dx,0,.092)*bell(dz,-.080,.025);
 const move=-.0085*breast-.0017*areola-.0038*nipple+.0015*lower;
 const opacity=clamp((.0-n[1])/.35,0,1)*(1-smooth(.07,.13,y));
 return {move:move*opacity,
  areola:areola*opacity,nipple:nipple*opacity,breast:breast*opacity,
  center:[centerX,centerZ]};
}
function shapePelvis(p,n){
 const [x,y,z]=p,ax=Math.abs(x);
 if(ax>.13||z<.762||z>1.033||y>.065||n[1]>.18)return null;
 const gate=smooth(.776,.824,z)*(1-smooth(.989,1.028,z))*
  (1-smooth(.088,.135,ax));
 if(gate<.002)return null;
 const v=clamp((z-.79)/.215);
 const center=.004-.011*v+.005*Math.sin(Math.PI*v);
 const shifted=x-center;
 const outerL=bell(shifted,-.042,.023),outerR=bell(shifted,.043,.026);
 const labialL=bell(shifted,-.017,.010),labialR=bell(shifted,.022,.011);
 const cleft=bell(shifted,.003,.0085),upperHood=bell(shifted,-.001,.014)*bell(z,.961,.027);
 const lower=bell(z,.844,.13),ends=bell(z,.925,.095);
 const volume=(.0044*outerL+.0047*outerR+.0030*labialL+.0037*labialR-
   .0033*cleft+.0031*upperHood)*gate*lower*ends;
 const anterior=clamp((-n[1]+.06)/.65,0,1)*(1-smooth(-.015,.095,y));
 return {move:-volume*anterior,outer:(outerL+outerR)*gate*anterior,
 inner:(labialL+labialR)*gate*anterior,cleft:cleft*gate*anterior,
 hood:upperHood*gate*anterior,gate:gate*anterior};
}
function update(mesh,part){
 const m=subdivide(mesh,2).m,orig=m.P.map(x=>x.slice()),beforeNormals=m.N.map(x=>x.slice());
 let changed=0,maxMove=0,meanMove=0,areolaVertices=0,nippleVertices=0,labialVertices=0,cleftVertices=0;
 const shiftByPos=new Map(),colorByPos=new Map();
 const extras=part==='body'?shapeChest:shapePelvis;
 for(let i=0;i<m.P.length;i++){
  const d=extras(orig[i],beforeNormals[i]);
  if(!d)continue;
  const k=coordKey(orig[i]),isFront=part==='body'?beforeNormals[i][1]<-.12:beforeNormals[i][1]<.18;
  if(!isFront)continue;
  const step=clamp(d.move,-.017,.017);
  if(Math.abs(step)>.000012){
   const v=mul(beforeNormals[i],-step); // negative-Y body front, use the outward normal
   shiftByPos.set(k,{p:round(add(orig[i],v)),delta:Math.abs(step)});
  }
  if(part==='body'){
   areolaVertices+=d.areola>.32?1:0;nippleVertices+=d.nipple>.3?1:0;
   colorByPos.set(k,{kind:'breast',areola:d.areola,nipple:d.nipple,breast:d.breast});
  }else{
   labialVertices+=d.inner>.20?1:0;cleftVertices+=d.cleft>.2?1:0;
   colorByPos.set(k,{kind:'pelvis',outer:d.outer,inner:d.inner,cleft:d.cleft,hood:d.hood});
  }
 }
 // Apply edits to entire duplicate-position groups, with per-group
 // local backtracking against incident face area and orientation.
 const groups=new Map();
 for(let i=0;i<m.P.length;i++){
  const k=coordKey(orig[i]);if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(i);
 }
 const incident=Array.from({length:m.P.length},()=>[]);
 const faces=[],oldFaces=[];
 for(let t=0;t<m.I.length;t+=3){
  const ids=m.I.slice(t,t+3),faceId=faces.length;
  faces.push(ids);
  const n=cross(sub(orig[ids[1]],orig[ids[0]]),sub(orig[ids[2]],orig[ids[0]]));
  oldFaces.push({n,length:dist(n)});
  for(const id of ids)incident[id].push(faceId);
 }
 const targetGroups=[...shiftByPos.entries()].filter(([k])=>groups.has(k))
  .sort((a,b)=>b[1].delta-a[1].delta);
 let rejectedGroups=0,acceptedGroups=0;
 for(const [k,step] of targetGroups){
  const ids=groups.get(k),before=orig[ids[0]],delta=sub(step.p,before);
  const impacted=new Set(ids.flatMap(id=>incident[id]));
  let accepted=false,chosen=before;
  for(const factor of [1,.75,.56,.40,.28,.19,.12,.07,.035,.016]){
   const next=add(before,mul(delta,factor));
   for(const id of ids)m.P[id]=next;
   let valid=true;
   for(const f of impacted){
    const tri=faces[f],ref=oldFaces[f],n=cross(sub(m.P[tri[1]],m.P[tri[0]]),sub(m.P[tri[2]],m.P[tri[0]]));
    const area=dist(n),alignment=dot(n,ref.n)/(area*ref.length||1);
    if(area<1e-11||area/(ref.length||1)<.21||alignment<.40){valid=false;break;}
   }
   if(valid){accepted=true;chosen=next;break;}
  }
  if(!accepted){for(const id of ids)m.P[id]=before.slice();rejectedGroups++;continue;}
  const actual=dist(sub(chosen,before));
  if(actual<1e-7)continue;
  acceptedGroups++;changed+=ids.length;meanMove+=actual*ids.length;maxMove=Math.max(maxMove,actual);
 }
 for(let i=0;i<m.P.length;i++){
  const k=coordKey(orig[i]);
  const mask=colorByPos.get(k);
  if(!mask)continue;
  const c=m.C[i];
  if(part==='body'){
   // Warm chest shading with unambiguous pigmented areola and papilla.
   colorMove(c,[.43,.23,.21],clamp(mask.areola*.75+mask.nipple*.22,0,.85));
   colorMove(c,[.48,.255,.23],mask.nipple*.41);
  }else{
   colorMove(c,[.48,.24,.27],clamp(mask.inner*.50+mask.hood*.30,0,.75));
   colorMove(c,[.20,.105,.135],clamp(mask.cleft*.55,0,.60));
   colorMove(c,[.59,.33,.28],clamp(mask.outer*.12,0,.19));
  }
 }
 if(changed<3&&part!=='body')throw Error('No '+part+' surface generated: '+JSON.stringify({changed,areolaVertices,nippleVertices,labialVertices,cleftVertices}));
 surfaceNormals(m);
 const alignedFace=()=>{
  let min=1,inverted=0;
  for(let t=0;t<m.I.length;t+=3){
   const [a,b,c]=m.I.slice(t,t+3),ref=cross(sub(orig[b],orig[a]),sub(orig[c],orig[a])),now=cross(sub(m.P[b],m.P[a]),sub(m.P[c],m.P[a]));
   const den=dist(ref)*dist(now);if(den<1e-14)continue;
   const cos=dot(ref,now)/den;min=Math.min(min,cos);if(cos<.18)inverted++;
  }
  return {min,inverted};
 };
 const face=alignedFace();if(face.inverted>0)throw Error('Unsafe '+part+' triangles '+JSON.stringify(face));
 const stat={part,inputVertices:mesh.positions.length,outputVertices:m.P.length,inputTriangles:mesh.indices.length/3,outputTriangles:m.I.length/3,changedVertices:changed,acceptedGroups,rejectedGroups,maxMoveMeters:maxMove,meanMoveMeters:changed?meanMove/changed:0,areolaVertices,nippleVertices,labialVertices,cleftVertices,face,skinned:true};
 return {m,stat};
}
const result=[];
for(const [pi,type] of [[2,'body'],[3,'pelvis'],[6,'body']]){
 const old=extract(Q,0,pi);
 const p=primitives[pi],t=p.attributes.TANGENT==null?null:values(Q,p.attributes.TANGENT);
 const edited=update({...old,tangents:t},type),m=edited.m;
 p.attributes.POSITION=build.addAccessor(m.P,'VEC3',5126,34962);
 p.attributes.NORMAL=build.addAccessor(m.N,'VEC3',5126,34962);
 p.attributes.TEXCOORD_0=build.addAccessor(m.UV,'VEC2',5126,34962);
 p.attributes.COLOR_0=build.addAccessor(m.C,'VEC4',5126,34962);
 p.attributes.JOINTS_0=build.addAccessor(m.J,'VEC4',5123,34962);
 p.attributes.WEIGHTS_0=build.addAccessor(m.W,'VEC4',5126,34962);
 p.indices=build.addAccessor(m.I,'SCALAR',5125,34963);
 if(m.T)p.attributes.TANGENT=build.addAccessor(m.T,'VEC4',5126,34962);
 p.extras={...(p.extras||{}),v39Sculpt:type,v39Subdivide:2,v39Texture:'subtle per-vertex pigmentation'};
 result.push(edited.stat);
}
const total=primitives.reduce((s,p)=>s+build.g.accessors[p.indices].count/3,0);
build.g.asset.generator='R36HW F11 N21 anatomy-derived V39 adult figure';
build.g.extras={...(build.g.extras||{}),v39:{
 base:'N21',spriteReference:'body500_F11_pir.gif',closeReference:'image.png',
 chest:'integrated nipple/areola geometry and vertex pigmentation',
 pelvis:'integrated external vulva shape and vertex pigmentation',
 sourceSuit:'V38 visual reference only, no garment copied',skinnedRigJoints:63}};
fs.mkdirSync(path.dirname(dst),{recursive:true});const output=build.save(dst);
const report={version:'V39',sourceSHA256:Q.sha,outputSHA256:output.sha,outputBytes:output.bytes,
 source:'N21 nude body',sourceSuit:'V38 cloth not copied',totalTriangles:total,rigJoints:joints,
 anatomyMeshesAdded:0,skinPrimitivesRefined:[2,3,6],details:result,
 limitations:['Stylized adult digital sculpture, not high-resolution medical anatomy','Source N21 central V-shaped legacy topology may remain','No native S2 render or pose visual approval yet']};
const reportFile=path.resolve(path.dirname(dst),'../reports/build.json');
fs.mkdirSync(path.dirname(reportFile),{recursive:true});fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
