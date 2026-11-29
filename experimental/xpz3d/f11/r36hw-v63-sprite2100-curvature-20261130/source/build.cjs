#!/usr/bin/env node
'use strict';
/**
 * F11 V63: refinement of the actual published V62 2,062-triangle model.
 * + up to eighteen curvature samples in both calves and thighs, projected
 *    against the high-resolution V60 surface (two triangles per sample);
 * + harmonize bilateral anatomy tip depth/color without detached geometry;
 * + preserve 63-joint skin, source silhouette edges, central opening.
 * No Python or program execution on the user's local machine.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,values,extract,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [lowFile,highFile,v62Report,output]=process.argv.slice(2);
if(!lowFile||!highFile||!v62Report||!output)
 throw Error('usage: node build.cjs V62.glb V60.glb V62_sculpt.json V63_RAW.glb');
const low=load(lowFile),high=load(highFile);
const oldReport=JSON.parse(fs.readFileSync(v62Report,'utf8'));
if(low.g.skins?.[0]?.joints?.length!==63||high.g.skins?.[0]?.joints?.length!==63||
   low.g.meshes?.[0]?.primitives?.length!==6 || oldReport.anatomicalPatches?.length!==8)
 throw Error('V63 requires published skinned V62/V60 data and eight anatomy patches');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(v,k)=>v.map(x=>x*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),length=v=>Math.hypot(...v);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>mul(v,1/(length(v)||1)),mean=(a,b)=>mul(add(a,b),.5);
const geom=extract(low,0,5),P=geom.positions.map(p=>p.slice()),
 N=geom.normals.map(p=>p.slice()),UV=geom.uvs.map(p=>p.slice()),
 C=(geom.colors||[]).map(p=>p.slice()),J=geom.joints.map(p=>p.slice()),
 W=geom.weights.map(p=>p.slice()),I=geom.indices;
if(!C.length || P.length!==oldReport.primitives[5].vertices ||
   I.length/3!==oldReport.primitives[5].triangles)throw Error('Unexpected V62 body geometry');
const V62_TOTAL=low.g.meshes.flatMap(m=>m.primitives).reduce(
 (s,p)=>s+low.g.accessors[p.indices].count/3,0);
if(V62_TOTAL!==2062)throw Error('Unrecognized V62 baseline triangle count '+V62_TOTAL);
const featureCount=oldReport.anatomicalPatches.length;
const featureStart=P.length-7*featureCount;
if(featureStart<100)throw Error('Unable to derive eight attached patch vertex groups');
const adjusted=new Set(),pairs=[];
for(let i=0;i<featureCount;i+=2){
 const a=oldReport.anatomicalPatches[i],b=oldReport.anatomicalPatches[i+1];
 const groupA=featureStart+i*7,groupB=featureStart+(i+1)*7;
 if(!a.name.includes('left') || !b.name.includes('right') ||
    a.name.replace('left','')!==b.name.replace('right',''))
  throw Error('V62 patch order does not match bilateral pair '+i);
 const before=P[groupA+6][1]-P[groupB+6][1];
 // Do not force a fictitious mirror body. Only reduce up to 18 mm of a
 // pairing mismatch; outer rings barely move, and shared face boundaries do not.
 const shift=clamp(-before*.41,-.009,.009);
 for(let k=0;k<7;k++){
  const factor=k<3?.13:k<6?.53:1;
  P[groupA+k][1]+=shift*factor;
  P[groupB+k][1]-=shift*factor;
  adjusted.add(groupA+k);adjusted.add(groupB+k);
  // Gentle color parity for matching anatomy patches, not for whole skin.
  for(let c=0;c<3;c++){
   const midpoint=(C[groupA+k][c]+C[groupB+k][c])*.5;
   C[groupA+k][c]=.72*C[groupA+k][c]+.28*midpoint;
   C[groupB+k][c]=.72*C[groupB+k][c]+.28*midpoint;
  }
 }
 const after=P[groupA+6][1]-P[groupB+6][1];
 pairs.push({left:a.name,right:b.name,tipYDifferenceBeforeMm:+(Math.abs(before)*1000).toFixed(2),
  tipYDifferenceAfterMm:+(Math.abs(after)*1000).toFixed(2),
  appliedShiftEachMm:+(Math.abs(shift)*1000).toFixed(2)});
}
const highPrim=high.g.meshes[0].primitives[5];
const HP=values(high,highPrim.attributes.POSITION);
const CELL=.023;
const coord=p=>p.map(v=>Math.floor(v/CELL));
const key=(x,y,z)=>x+':'+y+':'+z;
const grid=new Map();
for(let i=0;i<HP.length;i++){
 const q=coord(HP[i]),k=key(q[0],q[1],q[2]);
 let bucket=grid.get(k);
 if(!bucket)grid.set(k,bucket=[]);
 bucket.push(i);
}
function closestHigh(p){
 const q=coord(p);let best=-1,d2=Infinity;
 for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)for(let z=-2;z<=2;z++){
  const bucket=grid.get(key(q[0]+x,q[1]+y,q[2]+z));
  if(!bucket)continue;
  for(const j of bucket){
   const h=HP[j],d=(h[0]-p[0])**2+(h[1]-p[1])**2+(h[2]-p[2])**2;
   if(d<d2){d2=d;best=j;}
  }
 }
 return best<0?null:{pos:HP[best],distance:Math.sqrt(d2),index:best};
}
function skinFromThree(ids){
 const totals=new Map();
 for(const id of ids)for(let k=0;k<4;k++){
  const n=J[id][k],weight=W[id][k]/3;
  if(weight>0)totals.set(n,(totals.get(n)||0)+weight);
 }
 const top=[...totals].sort((a,b)=>b[1]-a[1]).slice(0,4);
 while(top.length<4)top.push([0,0]);
 const total=top.reduce((s,x)=>s+x[1],0)||1;
 return {j:top.map(p=>p[0]),w:top.map(p=>p[1]/total)};
}
const candidates=[];
for(let f=0;f<I.length;f+=3){
 const ids=I.slice(f,f+3),pts=ids.map(i=>P[i]);
 const center=mul(add(add(pts[0],pts[1]),pts[2]),1/3);
 const z=center[2],x=center[0],y=center[1];
 // Both legs, from just above ankle to the inner-thigh transition. Preserve
 // the pelvic / chest detail patches and all outer silhouette edge positions.
 if(z<.27||z>.82||Math.abs(x)<.055||Math.abs(x)>.24||y>-.005)continue;
 const face=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]));
 const area=length(face)/2;if(area<.000065)continue;
 const normal=unit(face);
 const sample=closestHigh(center);
 if(!sample||sample.distance>.027)continue;
 const displacement=dot(sub(sample.pos,center),normal);
 if(Math.abs(displacement)<.00042)continue;
 // Face-height dependent movement limit, keeping subtriangle tilt bounded.
 const maxShift=Math.min(.0065,.20*Math.sqrt(area));
 const shift=clamp(displacement*.75,-maxShift,maxShift);
 if(Math.abs(shift)<.00028)continue;
 const tag=(x<0?'left':'right')+'-'+(z<.54?'calf':'thigh');
 candidates.push({f,ids,center,area,normal,sampleDistance:sample.distance,
  signedOffset:shift,tag,score:area*(1+Math.abs(shift)*180)});
}
candidates.sort((a,b)=>b.score-a.score);
const quotas={'left-calf':5,'right-calf':5,'left-thigh':4,'right-thigh':4};
const used=new Set(),chosen=[];
function nonAdjacent(candidate,radius){
 for(const picked of chosen){
  if(candidate.ids.some(id=>picked.ids.includes(id)))return false;
  if(length(sub(candidate.center,picked.center))<radius)return false;
 }
 return true;
}
for(const [zone,quota] of Object.entries(quotas)){
 for(const candidate of candidates){
  if(chosen.filter(c=>c.tag===zone).length>=quota)break;
  if(candidate.tag!==zone||used.has(candidate.f)||!nonAdjacent(candidate,.025))continue;
  chosen.push(candidate);used.add(candidate.f);
 }
}
for(const candidate of candidates){
 if(chosen.length>=18)break;
 if(used.has(candidate.f)||!nonAdjacent(candidate,.016))continue;
 chosen.push(candidate);used.add(candidate.f);
}
if(chosen.length<10)throw Error('Insufficient V63 source-guided leg curvature targets '+chosen.length);
const byFace=new Map(chosen.map(c=>[c.f,c]));
const revised=[];const changes=[];
for(let f=0;f<I.length;f+=3){
 const c=byFace.get(f);
 if(!c){revised.push(I[f],I[f+1],I[f+2]);continue;}
 const [a,b,d]=c.ids;
 const pos=add(c.center,mul(c.normal,c.signedOffset));
 const avg=rows=>rows[a].map((v,k)=>(v+rows[b][k]+rows[d][k])/3);
 const sk=skinFromThree([a,b,d]);
 const id=P.length;
 P.push(pos);N.push(unit(avg(N)));UV.push(avg(UV));C.push(avg(C));
 J.push(sk.j);W.push(sk.w);
 adjusted.add(id);
 revised.push(a,b,id,b,d,id,d,a,id);
 changes.push({zone:c.tag,centroidXZ:[c.center[0],c.center[2]],
   addedVertex:id,referenceNormalOffsetMm:+(c.signedOffset*1000).toFixed(3),
   v60NearestDistanceMm:+(c.sampleDistance*1000).toFixed(2),
   oldFaceAreaSqm:c.area});
}
const allTotal=V62_TOTAL+chosen.length*2;
if(allTotal>2100||allTotal<2080)throw Error('V63 strict polygon budget failed '+allTotal);
const localSum=Array.from({length:P.length},()=>[0,0,0]);
for(let i=0;i<revised.length;i+=3){
 const [a,b,d]=revised.slice(i,i+3);
 const n=cross(sub(P[b],P[a]),sub(P[d],P[a]));
 if(length(n)<1e-12)throw Error('V63 degenerate new body face at '+i/3);
 for(const id of [a,b,d])if(adjusted.has(id))localSum[id]=add(localSum[id],n);
}
let maxNormalTurn=0;
for(const id of adjusted){
 const geometric=unit(localSum[id]),oldNormal=unit(N[id]);
 if(length(localSum[id])<1e-10)continue;
 const target=dot(geometric,oldNormal)<0?mul(geometric,-1):geometric;
 // Restrained angular correction: blend preserves source normals and shape.
 const candidate=unit(add(mul(oldNormal,.66),mul(target,.34)));
 const angle=Math.acos(clamp(dot(oldNormal,candidate),-1,1));
 maxNormalTurn=Math.max(angle,maxNormalTurn);
 N[id]=candidate;
}
const builder=new Builder(low),prim=builder.g.meshes[0].primitives[5];
prim.indices=builder.addAccessor(revised,'SCALAR',5123,34963);
prim.attributes.POSITION=builder.addAccessor(P,'VEC3',5126,34962);
prim.attributes.NORMAL=builder.addAccessor(N,'VEC3',5126,34962);
prim.attributes.TEXCOORD_0=builder.addAccessor(UV,'VEC2',5126,34962);
prim.attributes.COLOR_0=builder.addAccessor(C,'VEC4',5126,34962);
prim.attributes.JOINTS_0=builder.addAccessor(J,'VEC4',5123,34962);
prim.attributes.WEIGHTS_0=builder.addAccessor(W,'VEC4',5126,34962);
delete prim.attributes.TANGENT;
prim.extras={...(prim.extras||{}),V63Curvature:true};
builder.g.asset.generator='F11 V63 source-guided leg curvature and bilateral surface parity';
builder.g.extras={...(builder.g.extras||{}),V63:{
  sourceV62SHA256:low.sha,referenceV60SHA256:high.sha,
  triangleCount:allTotal,limit:2100,rigJoints:63,
  legCurvatureRefinements:chosen.length,
  patchPairsSymmetrized:pairs.length,
  indicesOfOriginalV62BoundaryVerticesUnchanged:true,
  originalCentralOpeningUnbridged:true,
  nativeS2Validated:false}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=builder.save(output);
const report={version:'V63',sourceV62SHA256:low.sha,referenceV60SHA256:high.sha,
 rawOutputSHA256:saved.sha,rawBytes:saved.bytes,
 sourceV62WholeTriangles:V62_TOTAL,wholeCharacterTriangles:allTotal,triangleBudget:2100,
 newTriangles:2*chosen.length,newVertices:chosen.length,wholeCharacterVertices:
 low.g.meshes.flatMap(m=>m.primitives).reduce((s,p)=>s+low.g.accessors[p.attributes.POSITION].count,0)+chosen.length,
 rigJoints:63,changedPrimitive:5,originalPrimitiveCount:6,
 bilateralSurfacePairs:pairs,legRefinementCenters:changes,maxNormalTurnDegrees:maxNormalTurn*180/Math.PI,
 limitations:['Bind pose, not native S2 rig animation',
 'Projected midpoint follows nearest V60 surface vertex, not a native game render',
 'The source sprite silhouette remains a 2D reference']};
const outReport=path.resolve(path.dirname(output),'../reports/sculpt.json');
fs.mkdirSync(path.dirname(outReport),{recursive:true});
fs.writeFileSync(outReport,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:'V63',wholeCharacterTriangles:allTotal,
 addedLegCurvatureTriangles:2*chosen.length,legSites:changes.map(c=>c.zone),
 bilateralPairs:pairs,rawSHA256:saved.sha}));
