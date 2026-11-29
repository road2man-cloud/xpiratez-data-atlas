#!/usr/bin/env node
'use strict';
/**
 * F11 V51: deliberately faceted, image-guided *graphical* relief shell.
 * Produces a small locally subdivided mesh, not a full-body remesh.
 * Based on the published V48 compact GLB (V38 lineage), no V49/V50 dependency.
 *
 * Shape: asymmetric ridges, narrow central contour, different upper/lower turns.
 * Use: node build.cjs V48_COMPACT_ANATOMY.glb V51_FACETED_DETAIL.glb
 */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('usage: node build.cjs V48.glb V51.glb');
const source=load(input),builder=new Builder(source),g=builder.g,bodyPrim=g.meshes?.[0]?.primitives?.[5];
if(!bodyPrim||g.skins?.[0]?.joints?.length!==63||bodyPrim.attributes.JOINTS_0==null)
 throw Error('Input must be the V48-style 63-joint skinned body');
const body=extract(source,0,5);
if(body.positions.length<200000||body.indices.length<1400000||!body.colors)
 throw Error('V51 requires V48 full-detail body primitive 5');

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const bell=(x,c,r)=>Math.exp(-.5*((x-c)/r)**2);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(v,s)=>v.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>mul(v,1/(Math.hypot(...v)||1));
const mix=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t);
function hash(i,j){
 let n=(Math.imul(i,374761393)+Math.imul(j,668265263))|0;
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
}
function noise2(x,z){
 const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j;
 const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
 return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+
 v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1));
}
// 2D triangle lookup in (X,Z), with minimum Y selecting the visible anterior skin.
const MINX=-.11,MAXX=.11,MINZ=.793,MAXZ=1.026,SIZE=.011;
const NX=Math.ceil((MAXX-MINX)/SIZE),NZ=Math.ceil((MAXZ-MINZ)/SIZE);
const buckets=new Map(),cell=(i,j)=>i+':'+j;
let candidateTriangles=0;
for(let k=0;k<body.indices.length;k+=3){
 const ids=body.indices.slice(k,k+3),p=ids.map(i=>body.positions[i]);
 const lx=Math.min(...p.map(v=>v[0])),rx=Math.max(...p.map(v=>v[0]));
 const lz=Math.min(...p.map(v=>v[2])),rz=Math.max(...p.map(v=>v[2]));
 if(rx<MINX||lx>MAXX||rz<MINZ||lz>MAXZ)continue;
 if(Math.min(...p.map(v=>v[1]))>.09)continue;
 const det=(p[1][2]-p[2][2])*(p[0][0]-p[2][0])+
           (p[2][0]-p[1][0])*(p[0][2]-p[2][2]);
 if(Math.abs(det)<1e-11)continue;
 const i0=clamp(Math.floor((lx-MINX)/SIZE),0,NX-1),i1=clamp(Math.floor((rx-MINX)/SIZE),0,NX-1);
 const j0=clamp(Math.floor((lz-MINZ)/SIZE),0,NZ-1),j1=clamp(Math.floor((rz-MINZ)/SIZE),0,NZ-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
  const id=cell(i,j);if(!buckets.has(id))buckets.set(id,[]);
  buckets.get(id).push(k);
 }
 candidateTriangles++;
}
function project(x,z){
 const cx=Math.floor((x-MINX)/SIZE),cz=Math.floor((z-MINZ)/SIZE);
 const bucket=buckets.get(cell(cx,cz))||[];
 let best=null;
 for(const off of bucket){
  const ids=body.indices.slice(off,off+3),[a,b,c]=ids.map(i=>body.positions[i]);
  const den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
  if(Math.abs(den)<1e-12)continue;
  const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den;
  const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den;
  const w=1-u-v;if(Math.min(u,v,w)<-1e-6)continue;
  const yy=u*a[1]+v*b[1]+w*c[1];
  if(yy>.065)continue;
  if(!best||yy<best.y)best={ids,bary:[u,v,w],y:yy};
 }
 return best;
}
const baryVec=(arr,hit)=>{
 const first=arr[hit.ids[0]];
 return first.map((_,j)=>hit.ids.reduce((s,id,i)=>s+arr[id][j]*hit.bary[i],0));
};
function skinAt(hit){
 const influences=new Map();
 for(let t=0;t<3;t++){
  const i=hit.ids[t],f=hit.bary[t];
  for(let j=0;j<4;j++){
   const wt=body.weights[i][j]*f;if(wt<=0)continue;
   const joint=body.joints[i][j];
   influences.set(joint,(influences.get(joint)||0)+wt);
  }
 }
 const list=[...influences.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
 const sum=list.reduce((s,a)=>s+a[1],0)||1;
 return {j:Array.from({length:4},(_,k)=>list[k]?.[0]??0),
         w:Array.from({length:4},(_,k)=>(list[k]?.[1]??0)/sum)};
}
const W=93,H=117,grid=[],faceRecords=[];
let validSamples=0,highestLift=0,lowestLift=Infinity;
for(let iz=0;iz<H;iz++){
 const v=iz/(H-1),z=.817+v*.196;
 const center=.0038-.0105*v+.0035*Math.sin(2.32*Math.PI*v+.26);
 const halfWidth=.063-.007*v+.0025*Math.sin(Math.PI*v);
 for(let ix=0;ix<W;ix++){
  const u=ix/(W-1),x=center+(2*u-1)*halfWidth;
  const hit=project(x,z);
  if(!hit){grid.push(null);continue;}
  validSamples++;
  const y=hit.y,h=v,d=x-center;
  const left=bell(d,-.025-.003*bell(z,.882,.054),.011)*bell(z,.900,.089);
  const right=bell(d,.026+.004*bell(z,.921,.059),.012)*bell(z,.909,.097);
  const innerLeft=bell(d,-.0115+.002*h,.0055)*bell(z,.902,.069);
  const innerRight=bell(d,.0138+.0015*h,.0060)*bell(z,.914,.078);
  const crease=Math.exp(-Math.abs(d-.0018*Math.sin(2.8*Math.PI*h))/
      (.0036+.0019*bell(z,.859,.039)))*bell(z,.904,.085);
  const top=bell(d,.0002,.012)*bell(z,.962,.023);
  const bottom=bell(d,-.001,.019)*bell(z,.840,.029);
  const pix=noise2(x*270+4.2,z*210)-.5;
  const micro=(.00019*pix+.000095*Math.sin(13*x*270+59*z))*clamp(left+right+innerLeft+innerRight+crease,0,1);
  const relief=.00075+.0027*left+.0033*right+.0017*innerLeft+
   .0021*innerRight-.0014*crease+.0010*top+.0006*bottom+micro;
  // Always stay outside the skin; recess is relative to adjacent ridges, not a negative shell.
  const lift=Math.max(.00035,relief);
  highestLift=Math.max(highestLift,lift);lowestLift=Math.min(lowestLift,lift);
  const edge=(smooth(0,.12,u)*(1-smooth(.88,1,u)))*
             (smooth(0,.11,v)*(1-smooth(.89,1,v)));
  const opacity=clamp(edge*(.23+.30*(left+right)+.18*(innerLeft+innerRight)+.24*crease),0,.70);
  const baseColor=baryVec(body.colors,hit);
  let rgb=baseColor.slice(0,3);
  rgb=mix(rgb,[.425,.243,.21],clamp((left+right)*.23,0,.4));
  rgb=mix(rgb,[.365,.197,.178],clamp((innerLeft+innerRight)*.31,0,.47));
  rgb=mix(rgb,[.272,.143,.143],clamp(crease*.48,0,.53));
  const mottling=(noise2(x*390+11,z*295+4)-.5)*.035*edge;
  rgb=rgb.map(c=>clamp(c+mottling,0,1));
  const bind=skinAt(hit);
  grid.push({p:[x,y-lift,z],normal:unit(baryVec(body.normals,hit)),
   color:[...rgb,opacity],uv:[u,v],j:bind.j,w:bind.w,edge,
   facet:clamp((innerLeft+innerRight)*.53+crease*.67,0,.82),y});
 }
}
// Face subdivision is restricted to the sculpted strip. Skip unsafe bridges over gaps.
let triangles=0,skippedBridge=0,skippedMissing=0;
for(let z=0;z<H-1;z++)for(let x=0;x<W-1;x++){
 const a=z*W+x,b=a+1,c=a+W,d=c+1;
 if(!grid[a]||!grid[b]||!grid[c]||!grid[d]){skippedMissing++;continue;}
 const values=[grid[a].y,grid[b].y,grid[c].y,grid[d].y];
 if(Math.max(...values)-Math.min(...values)>.024){skippedBridge++;continue;}
 faceRecords.push([a,b,c],[b,d,c]);triangles+=2;
}
const coverage=validSamples/(W*H);
// The crotch-to-thigh transition has a real central gap on the V38 surface;
// no false geometry is synthesized to fill missing triangles. Fail only when
// the projection genuinely lacks enough data to form a useful micro-mesh.
if(coverage<.45||triangles<5000)
 throw Error('V51 front projection incomplete: '+JSON.stringify({coverage,validSamples,triangles,skippedBridge,skippedMissing}));

// Separate face corners permit angular normal transitions at the strong folds.
const O={P:[],N:[],C:[],UV:[],J:[],W:[],I:[]};
let angularFaces=0,skinError=0,visible=0;
const accumulated=grid.map(()=>[0,0,0]);
for(const ids of faceRecords){
 const [a,b,c]=ids,n=cross(sub(grid[b].p,grid[a].p),sub(grid[c].p,grid[a].p));
 for(const i of ids)accumulated[i]=add(accumulated[i],n);
}
const smoothN=grid.map((item,i)=>item?unit(accumulated[i]):[0,-1,0]);
for(const ids of faceRecords){
 const [a,b,c]=ids,raw=cross(sub(grid[b].p,grid[a].p),sub(grid[c].p,grid[a].p));
 const normal=unit(raw),faceted=ids.reduce((s,i)=>s+grid[i].facet,0)/3;
 if(faceted>.2)angularFaces++;
 for(const id of ids){
  const v=grid[id],bias=clamp(faceted*.70,0,.57);
  const n=unit(add(mul(smoothN[id],1-bias),mul(normal,bias)));
  O.P.push(v.p);O.N.push(n);O.C.push(v.color);O.UV.push(v.uv);
  O.J.push(v.j);O.W.push(v.w);
  skinError=Math.max(skinError,Math.abs(v.w.reduce((s,k)=>s+k,0)-1));
  if(v.color[3]>.05)visible++;
  O.I.push(O.P.length-1);
 }
}
if(visible<100||angularFaces<100)throw Error('V51 micro faceting too weak');
const material=JSON.parse(JSON.stringify(g.materials[bodyPrim.material]));
material.name='R36HW_V51_FACETED_GRAPHICAL_MICRO_MESH';
material.alphaMode='BLEND';material.doubleSided=false;
delete material.normalTexture;delete material.occlusionTexture;
material.pbrMetallicRoughness={baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.94};
const matIdx=g.materials.push(material)-1,originalPrimitives=g.meshes[0].primitives.length;
g.meshes[0].primitives.push({attributes:{
 POSITION:builder.addAccessor(O.P,'VEC3',5126,34962),
 NORMAL:builder.addAccessor(O.N,'VEC3',5126,34962),
 COLOR_0:builder.addAccessor(O.C,'VEC4',5126,34962),
 TEXCOORD_0:builder.addAccessor(O.UV,'VEC2',5126,34962),
 JOINTS_0:builder.addAccessor(O.J,'VEC4',5123,34962),
 WEIGHTS_0:builder.addAccessor(O.W,'VEC4',5126,34962)
},indices:builder.addAccessor(O.I,'SCALAR',5125,34963),material:matIdx,mode:4,
 extras:{v51Graphical:true,underlyingPrimitive:5,adaptiveFaceting:true}});
g.asset.generator='R36HW F11 V51 local faceted graphical detail';
g.extras={...(g.extras||{}),V51:{inputSHA256:source.sha,baseBodyUnchanged:true,
 sourceLineage:'V38-V44-V45-V46-V47-V48',rigJoints:63,graphicalPrimitive:originalPrimitives}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const written=builder.save(output);
const report={version:'V51',inputSHA256:source.sha,outputSHA256:written.sha,
 outputBytes:written.bytes,baseBodyUnchanged:true,rigJoints:63,
 sampledGrid:[W,H],validSamples,coverage,visibleOverlayVertices:visible,addedTriangles:triangles,
 addedVertices:O.P.length,facetedTriangles:angularFaces,skippedMissing,skippedBridge,
 sourceCandidateTriangles:candidateTriangles,minLiftMeters:lowestLift,maxLiftMeters:highestLift,
 maxSkinWeightSumError:skinError,addedPrimitives:1,
 notes:['Single constrained local graphical shell: no body global subdivision',
 'Real skinned surface sampled via barycentric X-Z projection',
 'Non-symmetric folds plus piecewise narrow creases and deterministic micro noise',
 'Native S2 alpha sorting and animation not yet confirmed']};
const rp=path.resolve(path.dirname(output),'../reports/build.json');
fs.mkdirSync(path.dirname(rp),{recursive:true});fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
