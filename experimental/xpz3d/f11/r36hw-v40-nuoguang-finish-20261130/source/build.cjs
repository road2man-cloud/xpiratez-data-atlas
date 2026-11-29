#!/usr/bin/env node
'use strict';
// V40: direct sculpt/color finish on actual V39 adult bare-body skin.
// Existing mesh primitives + original 63-joint rig, no added anatomical panels.
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [src,dst]=process.argv.slice(2);
if(!dst)throw Error('node build.cjs V39.glb V40.glb');
const q=load(src),b=new Builder(q),g=b.g,ps=g.meshes[0].primitives;
if(g.skins[0].joints.length!==63)throw Error('Unexpected rig');
const clamp=(x,a=0,c=1)=>Math.max(a,Math.min(c,x));
const smooth=(a,z,x)=>{let t=clamp((x-a)/(z-a));return t*t*(3-2*t)};
const bell=(x,c,r)=>Math.exp(-.5*Math.pow((x-c)/r,2));
const add=(a,c)=>a.map((x,i)=>x+c[i]),sub=(a,c)=>a.map((x,i)=>x-c[i]),mul=(a,s)=>a.map(x=>x*s);
const len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),dot=(a,c)=>a.reduce((s,x,i)=>s+x*c[i],0);
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const key=a=>a.map(v=>Math.round(v*1e6)).join(',');
const report={version:'V40',sourceSHA256:q.sha,sourceVersion:'V39',rigJoints:63,materialChanges:[],meshes:[]};
function colorsFor(m,pi){
 const P=m.positions,N=m.normals,C=m.colors||P.map(()=>[1,1,1,1]),output=C.map((c,i)=>{
 const x=P[i][0],y=P[i][1],z=P[i][2],old=c.length===4?c:[...c,1];
 let target;
 if(pi===1){const wave=.93+.08*Math.sin(21*x+5*z);target=[.25*wave,.31*wave,.12*wave];}
 else {
  const side=.99+.035*Math.sin(x*11+z*7),top=.99+.024*smooth(1.02,1.72,z);
  target=[.60*side*top,.43*side*top,.295*side*top];
 }
 let cNew=target.map((v,k)=>clamp(.89*v+.11*old[k],.03,1));
 if(pi===2||pi===6){
   for(const [side,cx,cz] of [[-1,-.130,1.321],[1,.127,1.318]]){
     if(Math.sign(x)!==side||N[i][1]>-.08)continue;
     const u=(x-cx)/.023,w=(z-cz)/.021,rad=Math.hypot(u,w);
     const areola=1-smooth(.60,1.20,rad),papilla=1-smooth(.18,.65,Math.hypot((x-cx)/.0075,(z-cz)/.007));
     if(areola>.004){
       const t=clamp(areola*.76+papilla*.18);
       const tone=[.37,.20,.16];
       cNew=cNew.map((v,k)=>v*(1-t)+tone[k]*t);
     }
   }
 }
 if(pi===3&&N[i][1]<-.2&&z>.816&&z<.993){
   const center=.0025-.010*smooth(.84,.965,z);
   const dx=x-center,gate=smooth(.816,.845,z)*(1-smooth(.966,.999,z));
   const folds=(bell(dx,-.016,.011)+bell(dx,.020,.012))*bell(z,.905,.084)*gate;
   const shade=bell(dx,.0015,.008)*bell(z,.898,.09)*gate;
   const mix=clamp(.19*folds+.28*shade);
   cNew=cNew.map((v,k)=>v*(1-mix)+[.40,.23,.22][k]*mix);
 }
 return [...cNew,old[3]];
 });
 return output;
}
function finish(pi){
 const p=ps[pi],m=extract(q,0,pi);
 const P=m.positions.map(a=>a.slice()),N=m.normals.map(a=>a.slice()),before=m.positions;
 const UV=m.uvs,indices=m.indices;
 const oldTan=p.attributes.TANGENT==null?null:values(q,p.attributes.TANGENT);
 const skin=pi===2||pi===3||pi===6;
 const targets=new Map();
 let chestTargets=0,pelvisTargets=0,smoothingTargets=0;
 for(let i=0;i<P.length;i++){
  const [x,y,z]=P[i],n=N[i],k=key(P[i]);
  let dy=0;
  if(pi===2||pi===6){
    for(const [cx,cz] of [[-.130,1.321],[.127,1.318]]){
      const rad=Math.hypot((x-cx)/.022,(z-cz)/.021);
      const areola=1-smooth(.75,1.25,rad),papilla=1-smooth(.0,1.0,Math.hypot((x-cx)/.009,(z-cz)/.009));
      const contour=bell(x,cx,.063)*bell(z,cz-.022,.075);
      const front=clamp((-n[1]-.1)/.65)*(1-smooth(.02,.10,y));
      const local=(-.006*contour-.003*areola-.0055*papilla)*front;
      if(local<-.00002){dy+=local;chestTargets++;}
    }
  }else if(pi===3&&n[1]<-.1&&Math.abs(x)<.105&&z>.827&&z<.988){
    const c=.003-.008*smooth(.83,.97,z),dx=x-c,vertical=bell(z,.909,.095)*smooth(.825,.85,z)*(1-smooth(.963,.987,z));
    const inner=bell(dx,-.019,.011)+bell(dx,.023,.011),cleft=bell(dx,.001,.009),hood=bell(dx,-.001,.015)*bell(z,.968,.022);
    const local=(-.0019*inner+.0018*cleft-.0022*hood)*vertical;
    // Slight smoothing away from central crease, locally suppress legacy sharp V.
    if(Math.abs(local)>.00004){dy+=local;pelvisTargets++;}
  }
  if(Math.abs(dy)>.00001&&n[1]<-.075){
    const offset=mul(n,-dy);targets.set(k,{position:add(before[i],offset),magnitude:len(offset)});
  }
 }
 // Protect duplicate-position seams and assess each changed group against
 // adjacent face orientation and area before accepting its displacement.
 const groups=new Map();
 for(let i=0;i<P.length;i++){const k=key(before[i]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);}
 const incident=Array.from({length:P.length},()=>[]),faces=[],refNormal=[];
 for(let t=0;t<indices.length;t+=3){
  const ids=indices.slice(t,t+3),idx=faces.length;faces.push(ids);
  const a=cross(sub(before[ids[1]],before[ids[0]]),sub(before[ids[2]],before[ids[0]]));
  refNormal.push({n:a,length:len(a)});
  for(const id of ids)incident[id].push(idx);
 }
 let moved=0,rejected=0,maxMove=0,meanMove=0;
 for(const [k,v] of [...targets.entries()].sort((a,c)=>c[1].magnitude-a[1].magnitude)){
  const ids=groups.get(k);if(!ids)continue;
  const start=before[ids[0]],delta=sub(v.position,start),adj=new Set(ids.flatMap(id=>incident[id]));
  let ok=false,target=start;
  for(const step of [1,.8,.6,.42,.28,.16,.08,.04,.015]){
   const test=add(start,mul(delta,step));for(const id of ids)P[id]=test;
   let good=true;
   for(const fid of adj){
    const tr=faces[fid],old=refNormal[fid],now=cross(sub(P[tr[1]],P[tr[0]]),sub(P[tr[2]],P[tr[0]]));
    const mag=len(now);if(old.length>1e-13&&(mag/(old.length||1)<.35||dot(now,old.n)/(mag*old.length||1)<.62)){good=false;break;}
   }
   if(good){ok=true;target=test;break;}
  }
  if(!ok){for(const id of ids)P[id]=start.slice();rejected++;continue;}
  const travel=len(sub(target,start));if(travel<1e-8)continue;
  moved+=ids.length;meanMove+=travel*ids.length;maxMove=Math.max(maxMove,travel);
 }
 let recomputed=0;
 if(moved){
   const sums=P.map(()=>[0,0,0]);
   for(const tr of faces){
    const n=cross(sub(P[tr[1]],P[tr[0]]),sub(P[tr[2]],P[tr[0]]));
    for(const id of tr)sums[id]=add(sums[id],n);
   }
   const welded=new Map();
   for(let i=0;i<P.length;i++){const k=key(P[i]);welded.set(k,add(welded.get(k)||[0,0,0],sums[i]));}
   for(let i=0;i<P.length;i++){
     let n=unit(welded.get(key(P[i]))||sums[i]);if(dot(n,N[i])<0)n=mul(n,-1);
     N[i]=unit(add(mul(n,.78),mul(N[i],.22)));recomputed++;
   }
 }
 const C=colorsFor({...m,positions:P,normals:N},pi);
 p.attributes.COLOR_0=b.addAccessor(C,'VEC4',5126,34962);
 if(moved){
   p.attributes.POSITION=b.addAccessor(P,'VEC3',5126,34962);
   p.attributes.NORMAL=b.addAccessor(N,'VEC3',5126,34962);
   if(oldTan){
     const tangent=oldTan.map((v,i)=>{
      const vec=sub(v.slice(0,3),mul(N[i],dot(v.slice(0,3),N[i])));
      return [...unit(vec),v[3]];
     });
     p.attributes.TANGENT=b.addAccessor(tangent,'VEC4',5126,34962);
   }
 }
 report.meshes.push({primitive:pi,material:p.material,vertices:P.length,triangles:indices.length/3,modifiedVertices:moved,rejectedGroups:rejected,maxMoveMeters:maxMove,meanMoveMeters:meanMove/(moved||1),chestTargets,pelvisTargets,recomputedNormals:recomputed});
}
for(const pi of [0,1,2,3,4,5,6])finish(pi);
// Remove the legacy near-white costume-like look while preserving materials/UV/skinning.
for(const id of [0,15]){
 const mat=b.g.materials[id],pbr=mat.pbrMetallicRoughness??(mat.pbrMetallicRoughness={});
 pbr.baseColorFactor=[1,1,1,1];
 pbr.metallicFactor=0;pbr.roughnessFactor=.91;
 report.materialChanges.push({id,operation:'matte skin PBR, authored vertex colors'});
}
const hair=b.g.materials[1];if(hair){
 const p=hair.pbrMetallicRoughness??(hair.pbrMetallicRoughness={});
 p.baseColorFactor=[1,1,1,1];p.metallicFactor=0;p.roughnessFactor=.89;
 report.materialChanges.push({id:1,operation:'muted olive-green hair PBR and vertex pigment'});
}
b.g.asset.generator='R36HW F11 V40 stylized adult anatomy retouch and skin palette';
b.g.extras={...(b.g.extras||{}),v40:{source:'V39',nippleAreola:'front facing paired breast skin',vulva:'existing integrated pelvic skin',palette:'sprite warm olive-brown',extraMeshes:0,rigJoints:63}};
fs.mkdirSync(path.dirname(dst),{recursive:true});
const result=b.save(dst);
report.outputSHA256=result.sha;report.outputBytes=result.bytes;
report.totalTriangles=ps.reduce((sum,p)=>sum+b.g.accessors[p.indices].count/3,0);
report.extraPrimitives=0;report.nativeS2Render=false;
const rp=path.resolve(path.dirname(dst),'../reports/build.json');fs.mkdirSync(path.dirname(rp),{recursive:true});
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
