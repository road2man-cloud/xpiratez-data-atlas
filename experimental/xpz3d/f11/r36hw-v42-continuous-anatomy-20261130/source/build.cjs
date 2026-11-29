#!/usr/bin/env node
'use strict';
/* V42: replace the old garment-shaped front pelvis topology by a smooth
   skin surface in the SAME skinned primitive. Adds anatomically recognizable
   nipple rings to SAME breast primitive 2. No clothing/skin overlay primitive. */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!output)throw Error('usage: node build.cjs V40.glb V42.glb');
const q=load(input),b=new Builder(q),g=b.g,pr=g.meshes[0].primitives;
if(g.skins[0].joints.length!==63)throw Error('63-joint F11 rig required');
const clamp=(x,a=0,z=1)=>Math.max(a,Math.min(z,x));
const smooth=(a,z,x)=>{const t=clamp((x-a)/(z-a));return t*t*(3-2*t)};
const bell=(x,c,r)=>Math.exp(-.5*((x-c)/r)**2);
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(x=>x*s);
const norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1)),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const copy=a=>a.map(x=>Array.isArray(x)?x.slice():x);
const meshes={};
for(const pi of [2,3,6]){
 const m=extract(q,0,pi),p=pr[pi];
 meshes[pi]={P:copy(m.positions),N:copy(m.normals),C:m.colors?copy(m.colors).map(x=>x.length===4?x:[...x,1]):m.positions.map(()=>[.6,.43,.3,1]),
 UV:copy(m.uvs),J:copy(m.joints),W:copy(m.weights),I:m.indices.slice(),T:p.attributes.TANGENT==null?null:values(q,p.attributes.TANGENT)};
}
const report={version:'V42',sourceSHA256:q.sha,source:'V40 nude sprite finish',actions:[],jointCount:63,addedPrimitives:0};
function nearestOriginal(m,p,frontOnly=true){
 let best=null;
 for(let i=0;i<m.P.length;i++){
  if(frontOnly&&m.N[i][1]>-.1)continue;
  const delta=sub(m.P[i],p),score=delta[0]**2+delta[2]**2+delta[1]**2*.02;
  if(!best||score<best.score)best={i,score};
 }
 return best?.i??0;
}
function copyAttributes(m,from,p,n,c,uv){
 m.P.push(p);m.N.push(n);m.C.push(c);m.UV.push(uv??m.UV[from].slice());
 m.J.push(m.J[from].slice());m.W.push(m.W[from].slice());
 if(m.T)m.T.push(m.T[from].slice());
 return m.P.length-1;
}
function sampleBodyFrontY(body,x,z){
 const candidates=[];
 for(let i=0;i<body.P.length;i++){
  if(body.N[i][1]>-.2)continue;
  const p=body.P[i],d=Math.hypot(x-p[0],z-p[2]);
  if(candidates.length<6){candidates.push({i,d});candidates.sort((a,b)=>a.d-b.d);}
  else if(d<candidates[5].d){candidates[5]={i,d};candidates.sort((a,b)=>a.d-b.d);}
 }
 if(candidates.length<3)return -.080;
 let num=0,den=0;for(const a of candidates){const w=1/(a.d+.011)**2;num+=body.P[a.i][1]*w;den+=w;}
 return num/den;
}
function makePelvis(){
 const m=meshes[3],body=meshes[6],oldIndices=m.I.slice();
 const preserve=[];
 let removed=0;
 for(let j=0;j<m.I.length;j+=3){
  const ids=m.I.slice(j,j+3);
  const n=ids.reduce((sum,i)=>sum+m.N[i][1],0)/3;
  const z=ids.reduce((sum,i)=>sum+m.P[i][2],0)/3;
  if(n<-.18&&z>.79&&z<1.04){removed++;continue;}
  preserve.push(...ids);
 }
 const Nx=49,Nv=35,grid=[];
 const idx=(i,j)=>grid[j*Nx+i];
 const newIndices=[];
 for(let row=0;row<Nv;row++){
  for(let col=0;col<Nx;col++){
   const u=col/(Nx-1),v=row/(Nv-1);
   // Hand-adjusted skin silhouette: narrow waist, softly tapered upper thighs.
   const halfWidth=.146-.026*smooth(.70,.98,v)+.006*bell(v,.43,.24);
   const x=(2*u-1)*halfWidth,ax=Math.abs(x);
   const base=.778+.014*smooth(.03,.148,ax);
   const top=1.043-.003*smooth(.105,.150,ax);
   const z=base+(top-base)*v;
   const origin=sampleBodyFrontY(body,x,z);
   const upper=smooth(.962,1.041,z),lower=1-smooth(.780,.825,z);
   const clean=-.082-.011*bell(z,.903,.12)+.024*(ax/.146)**2;
   const blend=clamp(upper+lower*.90-upper*lower*.90);
   const y0=clean*(1-blend)+origin*blend;
   const t=clamp((z-.78)/.265),center=.008-.019*t+.004*Math.sin(t*Math.PI),
    shifted=x-center,gate=smooth(.778,.831,z)*(1-smooth(1.002,1.042,z))*(1-smooth(.102,.147,ax));
   const outer=(.0065*bell(shifted,-.051,.031)+.007*bell(shifted,.052,.029))*bell(z,.89,.12);
   const major=(.0080*bell(shifted,-.023,.014)+.0088*bell(shifted,.025,.015))*bell(z,.903,.082);
   const minor=(.004*bell(shifted,-.011,.0065)+.0048*bell(shifted,.014,.007))*bell(z,.909,.068);
   const cleft=.0048*bell(shifted,.0025,.0085)*bell(z,.900,.084);
   const hood=.008*bell(shifted,-.001,.019)*bell(z,.966,.031);
   const depth=(-outer-major-minor+cleft-hood)*gate;
   const y=y0+depth;
   const tint=clamp((major*.6+minor+hood+cleft)*65,0,.7);
   const baseSkin=[.59,.42,.29],pink=[.38,.205,.195],inner=[.22,.115,.12];
   let c=baseSkin.map((v,k)=>v*(1-tint)+pink[k]*tint);
   const centerTint=clamp(cleft*85*gate,0,.55);
   c=c.map((v,k)=>v*(1-centerTint)+inner[k]*centerTint);
   const target=[x,y,z],from=nearestOriginal(m,target,true),n=[0,-1,0];
   const id=copyAttributes(m,from,target,n,[...c,1],[u,v]);
   grid.push(id);
  }
 }
 for(let j=0;j<Nv-1;j++)for(let i=0;i<Nx-1;i++){
  const a=idx(i,j),b=idx(i+1,j),c=idx(i,j+1),d=idx(i+1,j+1);
  // XY parameterization: x horizontal, z up; normal points toward -Y.
  newIndices.push(a,b,c,b,d,c);
 }
 m.I=[...preserve,...newIndices];
 report.actions.push({name:'Replace original garment-like pelvic front triangles',primitive:3,removedFrontTriangles:removed,addedFrontTriangles:newIndices.length/3,gridVertices:grid.length,totalTriangles:m.I.length/3,
  visualGoal:'smooth pubic mound, asymmetric external labia, central cleft and upper hood, without shorts-like V'}); 
}
// Probe the actual frontmost skin triangle at a fixed X/Z.
function frontmostY(mesh,x,z){
 let front=Infinity;
 for(let t=0;t<mesh.I.length;t+=3){
  const ids=mesh.I.slice(t,t+3),p=ids.map(i=>mesh.P[i]),ny=ids.reduce((s,id)=>s+mesh.N[id][1],0)/3;
  if(ny>-.15)continue;
  const den=(p[1][2]-p[2][2])*(p[0][0]-p[2][0])+(p[2][0]-p[1][0])*(p[0][2]-p[2][2]);
  if(Math.abs(den)<1e-10)continue;
  const u=((p[1][2]-p[2][2])*(x-p[2][0])+(p[2][0]-p[1][0])*(z-p[2][2]))/den;
  const v=((p[2][2]-p[0][2])*(x-p[2][0])+(p[0][0]-p[2][0])*(z-p[2][2]))/den;
  const w=1-u-v;if(Math.min(u,v,w)<-.001)continue;
  front=Math.min(front,u*p[0][1]+v*p[1][1]+w*p[2][1]);
 }
 if(Number.isFinite(front))return front;
 const nearest=mesh.P.map((p,i)=>({i,d:Math.hypot(p[0]-x,p[2]-z)}))
  .filter(o=>mesh.N[o.i][1]<-.20).sort((a,b)=>a.d-b.d).slice(0,6);
 return nearest.length?Math.min(...nearest.map(o=>mesh.P[o.i][1])):-.09;
}
function capBreasts(){
 const m=meshes[2],shell={P:m.P.slice(),N:m.N.slice(),I:m.I.slice()},ringCount=24,
   plans=[[-.124,1.321],[.124,1.320]];
 let caps=0;
 for(const [cx,cz] of plans){
  const radii=[.021,.016,.011,.007,.002],lifts=[-.001,.002,.006,.012,.018];
  const ids=[];
  for(let ring=0;ring<radii.length;ring++){
   const list=[];
   for(let j=0;j<ringCount;j++){
    const angle=2*Math.PI*j/ringCount;
    const x=cx+radii[ring]*Math.cos(angle),z=cz+radii[ring]*Math.sin(angle);
    const reference=[x,-.10,z];
    const from=nearestOriginal(m,reference,true);
    // Blend the closest front of the breast and skin surface to avoid floating caps.
    const baseY=frontmostY(shell,x,z);
    const y=baseY-lifts[ring];
    const ratio=ring/(radii.length-1);
    const pigment=ring===0?[.59,.42,.29]:ring===1?[.44,.24,.19]:ring===2?[.38,.21,.17]:[.33,.17,.15];
    const n=unit([Math.cos(angle)*ratio,-1,Math.sin(angle)*ratio]);
    const id=copyAttributes(m,from,[x,y,z],n,[...pigment,1],[.5+Math.cos(angle)*radii[ring]*10,.5+Math.sin(angle)*radii[ring]*10]);
    list.push(id);
   }
   ids.push(list);
  }
  for(let ring=0;ring<radii.length-1;ring++)for(let j=0;j<ringCount;j++){
   const a=ids[ring][j],b=ids[ring][(j+1)%ringCount],c=ids[ring+1][j],d=ids[ring+1][(j+1)%ringCount];
   m.I.push(a,b,c,b,d,c);
  }
  const origin=[cx,frontmostY(shell,cx,cz)-.019,cz],from=nearestOriginal(m,origin,true);
  const mid=copyAttributes(m,from,origin,[0,-1,0],[.31,.16,.14,1],[.5,.5]);
  for(let j=0;j<ringCount;j++)m.I.push(ids.at(-1)[j],ids.at(-1)[(j+1)%ringCount],mid);
  caps++;
 }
 report.actions.push({name:'Integrate explicit nipple and areola rings into existing skinned breast primitive',primitive:2,caps,addedTriangles:caps*(4*ringCount*2+ringCount),colors:'subtle warm brown areola, darker papilla'});
}
function regenerateNormals(m){
 const out=m.P.map(()=>[0,0,0]);
 for(let i=0;i<m.I.length;i+=3){
  const [a,b,c]=m.I.slice(i,i+3),face=cross(sub(m.P[b],m.P[a]),sub(m.P[c],m.P[a]));
  for(const id of [a,b,c])out[id]=add(out[id],face);
 }
 const spatial=new Map();
 for(let i=0;i<m.P.length;i++){
  const k=m.P[i].map(x=>Math.round(x*1e6)).join(',');
  spatial.set(k,add(spatial.get(k)||[0,0,0],out[i]));
 }
 for(let i=0;i<m.P.length;i++){
  const k=m.P[i].map(x=>Math.round(x*1e6)).join(',');
  const nn=unit(spatial.get(k)||out[i]);
  m.N[i]=dot(nn,m.N[i])<0?mul(nn,-1):nn;
  if(m.T){const old=m.T[i],t=unit(sub(old.slice(0,3),mul(m.N[i],dot(old.slice(0,3),m.N[i]))));m.T[i]=[...t,old[3]];}
 }
}
makePelvis();capBreasts();
for(const pi of [2,3]){
 const m=meshes[pi],prim=pr[pi];regenerateNormals(m);
 prim.attributes.POSITION=b.addAccessor(m.P,'VEC3',5126,34962);
 prim.attributes.NORMAL=b.addAccessor(m.N,'VEC3',5126,34962);
 prim.attributes.COLOR_0=b.addAccessor(m.C,'VEC4',5126,34962);
 prim.attributes.TEXCOORD_0=b.addAccessor(m.UV,'VEC2',5126,34962);
 prim.attributes.JOINTS_0=b.addAccessor(m.J,'VEC4',5123,34962);
 prim.attributes.WEIGHTS_0=b.addAccessor(m.W,'VEC4',5126,34962);
 prim.indices=b.addAccessor(m.I,'SCALAR',5125,34963);
 if(m.T)prim.attributes.TANGENT=b.addAccessor(m.T,'VEC4',5126,34962);
 prim.extras={...(prim.extras||{}),v41AnatomyRebuilt:true,adultNeutralArt:true};
}
const skinMat=b.g.materials[15],pbr=skinMat.pbrMetallicRoughness||{};
delete pbr.baseColorTexture;delete skinMat.normalTexture;delete skinMat.occlusionTexture;
pbr.baseColorFactor=[1,1,1,1];pbr.metallicFactor=0;pbr.roughnessFactor=.89;
skinMat.pbrMetallicRoughness=pbr;
b.g.asset.generator='F11 V42 cohesive adult skin topology, explicit nipples and external vulva';
b.g.extras={...(b.g.extras||{}),V42:{source:'V40',pelvisPrimitiveRebuilt:3,nipplePrimitiveExtended:2,newGarmentPrimitive:0,
 visualReference:'body500_F11_pir.gif and uploaded pelvis closeup',s2RuntimeVerified:false}};
fs.mkdirSync(path.dirname(output),{recursive:true});const saved=b.save(output);
report.outputSHA256=saved.sha;report.outputBytes=saved.bytes;
report.totalTriangles=pr.reduce((s,p)=>s+b.g.accessors[p.indices].count/3,0);
report.unchangedJoints=b.g.skins[0].joints.length;
report.limitations=['Pelvic front rebuilt in the original primitive but the interface with the separate thigh primitive needs native-pose review','Nipple ring geometry is integral to breast primitive yet may require calibration against real-time S2 shading','CPU preview is not the native S2 renderer'];
const rp=path.resolve(path.dirname(output),'../reports/build.json');fs.mkdirSync(path.dirname(rp),{recursive:true});
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
