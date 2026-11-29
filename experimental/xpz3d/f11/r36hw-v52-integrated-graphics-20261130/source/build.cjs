#!/usr/bin/env node
'use strict';
/**
 * F11 V52 - integrated graphical relief, no alpha-sorted overlay.
 * Input V48 compact (published); keep mesh topology, 63 joints and source UVs.
 * Alter only a feathered anterior pelvic area of existing primitive 5.
 *
 * Art direction: asymmetry, angular fold transitions, narrow center contour,
 * restrained deterministic microfacet color/normal detail. Non-metric reference.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('usage: node build.cjs V48_COMPACT_ANATOMY.glb V52_RAW.glb');
const q=load(input),b=new Builder(q),g=b.g,prim=g.meshes?.[0]?.primitives?.[5];
if(!prim||g.skins?.[0]?.joints?.length!==63||prim.attributes.COLOR_0==null)
 throw Error('V52 requires published V48 63-joint colorized skin body primitive 5');
const base=extract(q,0,5);
if(base.positions.length<200000||base.indices.length<1400000)
 throw Error('Refusing source without V48 continuous figure topology');
const P0=base.positions,P=base.positions.map(p=>p.slice()),
 N0=base.normals,N=base.normals.map(v=>v.slice()),
 C=base.colors.map(v=>v.length===4?v.slice():[...v,1]),I=base.indices;
const T=prim.attributes.TANGENT==null?null:values(q,prim.attributes.TANGENT);
const clamp=(v,a=0,z=1)=>Math.max(a,Math.min(z,v));
const smooth=(a,z,v)=>{const t=clamp((v-a)/(z-a));return t*t*(3-2*t)};
const bell=(x,c,r)=>Math.exp(-.5*((x-c)/r)**2);
const add=(a,c)=>a.map((v,i)=>v+c[i]),sub=(a,c)=>a.map((v,i)=>v-c[i]),
 mul=(a,t)=>a.map(v=>v*t),dot=(a,c)=>a.reduce((n,v,i)=>n+v*c[i],0),
 len=v=>Math.hypot(...v),unit=v=>mul(v,1/(len(v)||1));
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const mix=(a,c,t)=>a.map((v,i)=>v*(1-t)+c[i]*t);
const wedge=(x,c,r)=>Math.pow(Math.max(0,1-Math.abs(x-c)/r),1.25);
const posKey=p=>p.map(v=>Math.round(v*1e6)).join(':');
function hash(x,z){
 let v=Math.imul(x,374761393)^Math.imul(z,668265263);
 v=Math.imul(v^(v>>>13),1274126177);
 return ((v^(v>>>16))>>>0)/4294967295;
}
function noise(x,z){
 const ix=Math.floor(x),iz=Math.floor(z),a=x-ix,b=z-iz;
 const f=a*a*(3-2*a),g=b*b*(3-2*b);
 return (1-g)*((1-f)*hash(ix,iz)+f*hash(ix+1,iz))+
 g*((1-f)*hash(ix,iz+1)+f*hash(ix+1,iz+1));
}
function describe(x,y,z,n){
 const ax=Math.abs(x);
 if(z<.793||z>1.039||ax>.145||y>.092||n[1]>-.09)return null;
 const frontal=clamp((-n[1]-.07)/.57)*(1-smooth(.053,.10,y));
 const gate=frontal*smooth(.796,.843,z)*(1-smooth(.976,1.037,z))*
  (1-smooth(.076,.140,ax));
 if(gate<.0002)return null;
 const h=clamp((z-.805)/.214),axis=.0036-.0106*h+.0038*Math.sin(2.28*Math.PI*h+.26);
 const d=x-axis;
 // Faceted wedge profiles with unequal left/right shape, not Gaussian-only smoothing.
 const left=wedge(d,-.026-.004*bell(z,.879,.058),.022)*bell(z,.902,.101);
 const right=wedge(d,.029+.004*bell(z,.919,.059),.025)*bell(z,.909,.103);
 const innerL=wedge(d,-.0124+.002*h,.010)*bell(z,.900,.083);
 const innerR=wedge(d,.014+.002*h,.011)*bell(z,.912,.087);
 const central=wedge(d,.0012+.0024*Math.sin(3.1*Math.PI*h),.0074+.0016*bell(z,.860,.039))*bell(z,.907,.087);
 const upper=bell(d,.0008,.011)*bell(z,.959,.024);
 const lower=bell(d,-.002,.021)*bell(z,.838,.033);
 const geometry=(.0014*left+.0019*right+.0011*innerL+.0013*innerR-
                 .0013*central+.0007*upper+.00035*lower)*gate;
 const roughen=(noise(x*310+9,z*240+4)-.5)*.00011*
  (left+right+innerL+innerR+central)*gate;
 const move=clamp(geometry+roughen,-.0020,.0045);
 const facet=clamp((innerL+innerR)*.39+central*.60+(left+right)*.17,0,.83)*gate;
 return {gate,d,move,facet,left,right,innerL,innerR,central,upper,lower};
}
const groups=new Map();
for(let i=0;i<P0.length;i++){
 const p=P0[i];
 if(p[2]<.793||p[2]>1.039||Math.abs(p[0])>.145||p[1]>.092)continue;
 const k=posKey(p);
 if(!groups.has(k))groups.set(k,[]);
 groups.get(k).push(i);
}
const profile=new Map(),delta=new Float64Array(P.length),mask=new Float64Array(P.length);
let eligible=0,centerVertices=0,foldVertices=0,maxCandidateMove=0;
for(const ids of groups.values()){
 const p=P0[ids[0]];
 const n=unit(ids.reduce((v,i)=>add(v,N0[i]),[0,0,0]));
 const d=describe(p[0],p[1],p[2],n);
 if(!d)continue;
 eligible+=ids.length;
 if(d.central*d.gate>.15)centerVertices+=ids.length;
 if((d.left+d.right)*d.gate>.12)foldVertices+=ids.length;
 maxCandidateMove=Math.max(maxCandidateMove,Math.abs(d.move));
 const dye=clamp(d.gate*(.20*(d.left+d.right)+.28*(d.innerL+d.innerR)+.39*d.central),0,.75);
 for(const i of ids){
  const rgb=C[i].slice(0,3);
  const first=mix(rgb,[.452,.263,.227],clamp((d.left+d.right)*d.gate*.32));
  const second=mix(first,[.375,.198,.185],clamp((d.innerL+d.innerR)*d.gate*.37));
  const third=mix(second,[.265,.132,.139],clamp(d.central*d.gate*.53));
  const mote=(noise(p[0]*390+31,p[2]*295+2)-.5)*.026*d.gate;
  for(let k=0;k<3;k++)C[i][k]=clamp(third[k]+mote,0,1);
  // Alpha remains 1: new anatomy is integrated into the opaque original skin.
  C[i][3]=1;
  delta[i]=d.move;mask[i]=d.gate;
  profile.set(i,{...d,n});
 }
}
if(eligible<500||centerVertices<30||foldVertices<100)
 throw Error('No useful V48 pelvis sculpt region: '+JSON.stringify({eligible,centerVertices,foldVertices}));
// Per-position local safeguard: preserve full relief on healthy triangles while
// damping only the UV-welded vertices contributing to unsafe skinny faces.
const localGain=new Float64Array(P.length);
for(const id of profile.keys())localGain[id]=1;
function position(id,factor){
 if(!profile.has(id))return P0[id];
 const n=profile.get(id).n;
 const forward=unit([n[0]*.22,-1,n[2]*.16]);
 return add(P0[id],mul(forward,delta[id]*factor*localGain[id]));
}
// Only scan triangles whose vertices can actually move. This greatly reduces
// the work in each safety iteration on the 496k-face full-body input.
const activeFaces=[];
for(let j=0;j<I.length;j+=3){
 const a=I[j],c=I[j+1],d=I[j+2];
 if(!profile.has(a)&&!profile.has(c)&&!profile.has(d))continue;
 const normal=cross(sub(P0[c],P0[a]),sub(P0[d],P0[a]));
 const area=len(normal);
 if(area<1e-11)continue;
 activeFaces.push({ids:[a,c,d],normal,area});
}
function safe(factor,collect=false){
 let tested=0,fail=0,minDot=1,minRatio=Infinity;
 const offenders=collect?new Set():null;
 for(const face of activeFaces){
  const [a,c,d]=face.ids,old=face.normal,l=face.area;
  const next=cross(sub(position(c,factor),position(a,factor)),sub(position(d,factor),position(a,factor)));
  const newL=len(next),dp=newL<1e-12?-1:dot(old,next)/(l*newL),ratio=newL/l;
  if(dp<.44||ratio<.20){
   fail++;
   if(collect)for(const id of face.ids)if(profile.has(id))offenders.add(posKey(P0[id]));
  }
  minDot=Math.min(minDot,dp);minRatio=Math.min(minRatio,ratio);tested++;
 }
 return {factor,tested,fail,minFaceAlignment:minDot,minAreaRatio:minRatio,offenders};
}
if(safe(0,false).fail)throw Error('V48 baseline already unsafe: refusing to distort it');
let trial=null,localIterations=0,dampedGroups=new Set(),zeroedGroups=0,freezePasses=0;
for(let pass=0;pass<20;pass++){
 const result=safe(1,true);
 if(result.fail===0){trial=result;break;}
 localIterations++;
 for(const k of result.offenders){
  dampedGroups.add(k);
  for(const id of groups.get(k)||[])if(profile.has(id))localGain[id]*=.44;
 }
}
// The original V48 mesh has some very narrow triangles. If dampening alone
// cannot stabilize all of them, iteratively freeze ONLY the incident UV-welded
// vertex groups. Newly exposed neighbours are handled in subsequent passes.
// A single freeze pass was insufficient and previously caused V52 to abort.
if(trial==null){
 for(let pass=0;pass<48;pass++){
  const result=safe(1,true);
  if(result.fail===0){trial=result;break;}
  freezePasses++;
  let frozenThisPass=0;
  for(const k of result.offenders){
   for(const id of groups.get(k)||[]){
    if(profile.has(id)&&localGain[id]!==0){
     localGain[id]=0;frozenThisPass++;
    }
   }
   if(frozenThisPass) dampedGroups.add(k);
  }
  zeroedGroups+=frozenThisPass;
  if(frozenThisPass===0)break;
 }
 if(trial==null){
  const final=safe(1,false);
  if(final.fail)throw Error('V52 local-freeze did not converge, remaining faces '+final.fail);
  trial=final;
 }
}
const chosen=1;
const gains=Array.from(profile.keys(),id=>localGain[id]);
const gainStats={full:0,soft:0,veryLow:0,frozen:0};
let gainSum=0,minLocalGain=1;
for(const v of gains){
 gainSum+=v;minLocalGain=Math.min(minLocalGain,v);
 if(v>=.9999)gainStats.full++;
 else if(v>=.20)gainStats.soft++;
 else if(v>0)gainStats.veryLow++;
 else gainStats.frozen++;
}
const meanLocalGain=gainSum/(gains.length||1);
trial={...trial,offenders:undefined,activeFaces:activeFaces.length,freezePasses,localIterations,dampedGroups:dampedGroups.size,
 zeroedGroups,minLocalGain,meanLocalGain,gainStats};
let moved=0,maxMove=0;
for(const i of profile.keys()){
 P[i]=position(i,chosen);
 const m=len(sub(P[i],P0[i]));
 if(m>1e-7){moved++;maxMove=Math.max(maxMove,m);}
}
// Rebuild only local normals, preserving all other body normals.
const sums=new Float64Array(P.length*3),touched=new Uint8Array(P.length);
for(let j=0;j<I.length;j+=3){
 const a=I[j],c=I[j+1],d=I[j+2];
 if(!profile.has(a)&&!profile.has(c)&&!profile.has(d))continue;
 let fn=cross(sub(P[c],P[a]),sub(P[d],P[a]));
 const original=unit(add(add(N0[a],N0[c]),N0[d]));
 if(dot(fn,original)<0)fn=mul(fn,-1);
 for(const id of [a,c,d]){touched[id]=1;for(let k=0;k<3;k++)sums[id*3+k]+=fn[k];}
}
const bySurface=new Map();
for(let i=0;i<P.length;i++)if(touched[i]){
 const k=posKey(P[i]),v=[sums[3*i],sums[3*i+1],sums[3*i+2]];
 bySurface.set(k,add(bySurface.get(k)||[0,0,0],v));
}
let normalsChanged=0,facetedNormals=0;
for(let i=0;i<P.length;i++){
 if(!touched[i])continue;
 const old=N0[i],smoothNormal=unit(bySurface.get(posKey(P[i]))||old);
 const oriented=dot(smoothNormal,old)>=0?smoothNormal:mul(smoothNormal,-1);
 const meta=profile.get(i);
 let n=mix(old,oriented,meta?clamp(.35+.4*meta.gate,0,.75):.13);
 if(meta&&meta.facet>.055){
  // Piecewise-planar micro normal: quantized XY fold slope, never a global flat shader.
  const x=P0[i][0],z=P0[i][2],stepX=.0055,stepZ=.007;
  const qx=Math.round(x/stepX)*stepX,qz=Math.round(z/stepZ)*stepZ;
  const pm=describe(qx-.0007,P0[i][1],qz,meta.n);
  const pp=describe(qx+.0007,P0[i][1],qz,meta.n);
  const zm=describe(qx,P0[i][1],qz-.0007,meta.n);
  const zp=describe(qx,P0[i][1],qz+.0007,meta.n);
  if(pm&&pp&&zm&&zp){
   const gx=(pp.move-pm.move)/.0014, gz=(zp.move-zm.move)/.0014;
   const shadingNormal=unit([gx*.35,-1,gz*.35]);
   n=mix(n,shadingNormal,clamp(meta.facet*.58,0,.41));
   facetedNormals++;
  }
 }
 n=unit(n);if(dot(n,old)<0)n=mul(n,-1);
 N[i]=n;normalsChanged++;
 if(T){
  const tangent=T[i],axis=sub(tangent.slice(0,3),mul(n,dot(tangent.slice(0,3),n)));
  T[i]=[...unit(axis),tangent[3]];
 }
}
const attrs=prim.attributes;
attrs.POSITION=b.addAccessor(P,'VEC3',5126,34962);
attrs.NORMAL=b.addAccessor(N,'VEC3',5126,34962);
attrs.COLOR_0=b.addAccessor(C,'VEC4',5126,34962);
if(T)attrs.TANGENT=b.addAccessor(T,'VEC4',5126,34962);
prim.extras={...(prim.extras||{}),v52IntegratedGraphicDetail:true,
 inputPrimitive:5,globalSubdivision:false,hasTransparentOverlay:false};
g.asset.generator='R36HW F11 V52 integrated faceted skin';
g.extras={...(g.extras||{}),V52:{sourceSHA256:q.sha,sourceVersion:'V48 compact body',
 modifiedPrimitive:5,addedPrimitives:0,rigJoints:63,
 method:'local geometric wedge relief, stepped normals and vertex pigment; no alpha overlay'}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const file=b.save(output);
const report={version:'V52',sourceSHA256:q.sha,rawOutputSHA256:file.sha,rawOutputBytes:file.bytes,
 sourceVertices:P0.length,sourceTriangles:I.length/3,
 outputVertices:P.length,outputTriangles:I.length/3,
 eligibleVertices:eligible,movedVertices:moved,centerVertices,foldVertices,
 normalsChanged,facetedNormals,maxCandidateMove,maxMoveMeters:maxMove,
 selectedStrength:chosen,faceSafety:trial,
 preservedSkinJoints:g.skins[0].joints.length,changedPrimitives:[5],addedPrimitives:0,
 alphaBlendingRequired:false,baseMaterialUnchanged:true,
 limitations:['Native S2 posed render is not included','Non-metric graphical reference proportions']};
const rp=path.resolve(path.dirname(output),'../reports/sculpt.json');
fs.mkdirSync(path.dirname(rp),{recursive:true});
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
