#!/usr/bin/env node
'use strict';
// V43: corrective seam-blend pass on the existing V42 skinned bare-body GLB.
// No garment/overlay geometry. Pelvis silhouette features remain in the V42 source.
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!output)throw Error('node build.cjs V42.glb V43.glb');
const q=load(input),b=new Builder(q),g=b.g;
if(g.skins?.[0]?.joints?.length!==63)throw Error('Expected F11 63 joint skin');
const ps=g.meshes[0].primitives,skin=extract(q,0,3),body=extract(q,0,6);
const P=skin.positions.map(x=>x.slice()),N=skin.normals.map(x=>x.slice());
const C=(skin.colors||P.map(()=>[1,1,1,1])).map(v=>v.length===4?v.slice():[...v,1]);
const I=skin.indices;
const smooth=(a,z,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(z-a)));return t*t*(3-2*t)};
const norm=v=>Math.hypot(...v),sub=(a,c)=>a.map((v,i)=>v-c[i]);
const dot=(a,c)=>a.reduce((s,v,i)=>s+v*c[i],0);
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
// Boundary of the grid can be distinguished from old vertices by V42's appended 49x35 grid.
const count=49*35,start=P.length-count;
if(start<0)throw Error('Missing V42 pelvic topology grid');
const base=P.map(v=>v.slice()),edits=[];
for(let row=0;row<35;row++)for(let col=0;col<49;col++){
 const i=start+row*49+col,p=base[i];if(!p)throw Error('Unexpected V42 grid indexing');
 const side=Math.min(col,48-col),vertical=Math.min(row,34-row);
 // The central anatomical relief is kept intact: edit the outermost boundary band.
 const edgeStrength=Math.max(1-smooth(0,7,side),1-smooth(0,5,vertical));
 const blend=edgeStrength*.72;if(blend<.005)continue;
 // Find front-facing existing body skin nearby in XZ; do not project to back/legs.
 const near=[];
 for(let j=0;j<body.positions.length;j++){
  const v=body.positions[j];if(body.normals[j][1]>-.10)continue;
  const d=Math.hypot((p[0]-v[0]),(p[2]-v[2]));
  if(d>.105)continue;
  const score=d*d+.0015*Math.abs(p[1]-v[1]);
  if(near.length<6){near.push({j,score});near.sort((a,b)=>a.score-b.score);}
  else if(score<near[5].score){near[5]={j,score};near.sort((a,b)=>a.score-b.score);}
 }
 if(near.length<3)continue;
 let y=0,den=0;
 for(const {j,score} of near){const w=1/(score+.00012);y+=body.positions[j][1]*w;den+=w;}
 y/=den;
 // Limit displacement to prevent folding or detachment in adjacent animations.
 const delta=Math.max(-.010,Math.min(.010,(y-p[1])*blend));
 if(Math.abs(delta)<.00001)continue;
 P[i][1]+=delta;edits.push({index:i,move:delta});
}
// Restore normals on the rebuilt surface only, preserving skinning and untouched primitives.
const sums=P.map(()=>[0,0,0]);
for(let k=0;k<I.length;k+=3){
 const [a,c,d]=I.slice(k,k+3),n=cross(sub(P[c],P[a]),sub(P[d],P[a]));
 for(const id of [a,c,d])for(let j=0;j<3;j++)sums[id][j]+=n[j];
}
for(let i=start;i<P.length;i++){
 const n=sums[i],len=norm(n);if(len<1e-12)continue;
 const v=n.map(x=>x/len);N[i]=dot(v,N[i])>=0?v:v.map(x=>-x);
}
// Seam pigmentation: fade procedural rosy pelvic edge back toward adjacent warm skin.
const target=[.59,.42,.29];let recolored=0;
for(let row=0;row<35;row++)for(let col=0;col<49;col++){
 const i=start+row*49+col,side=Math.min(col,48-col),vertical=Math.min(row,34-row);
 const t=.72*Math.max(1-smooth(0,8,side),1-smooth(0,6,vertical));
 if(t<.001)continue;
 for(let j=0;j<3;j++)C[i][j]=C[i][j]*(1-t)+target[j]*t;
 recolored++;
}
const prim=ps[3];
prim.attributes.POSITION=b.addAccessor(P,'VEC3',5126,34962);
prim.attributes.NORMAL=b.addAccessor(N,'VEC3',5126,34962);
prim.attributes.COLOR_0=b.addAccessor(C,'VEC4',5126,34962);
prim.extras={...(prim.extras||{}),v43SeamBlend:true};
g.asset.generator='R36HW F11 V43 V42-derived seam blending';
g.extras={...(g.extras||{}),V43:{source:'V42 continuous anatomy',sprite:'body500_F11_pir.gif',garmentCopied:false,rigJoints:63}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const o=b.save(output),report={version:'V43',sourceSha256:q.sha,outputSha256:o.sha,outputBytes:o.bytes,
 modifiedPelvisVertices:edits.length,maxDisplacementMeters:Math.max(0,...edits.map(x=>Math.abs(x.move))),
 recoloredBoundaryVertices:recolored,bodyPrimitiveUnchanged:true,skinJoints:63,addedPrimitives:0,
 limitations:['Boundary displacement is capped and does not stitch independent primitives','V42 center and nipple geometry retained','S2 native visual/animation QA pending']};
const rp=path.join(path.dirname(output),'..','reports','build.json');
fs.mkdirSync(path.dirname(rp),{recursive:true});fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
