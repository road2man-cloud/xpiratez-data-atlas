#!/usr/bin/env node
'use strict';
/**
 * F11 V64. Correct a V63 skin-relative anatomy regression, and use the
 * high-resolution V60 outline to adjust existing low-poly leg silhouette
 * vertices, strictly retaining the V63 2,098 triangle count.
 *
 * Changes only body POSITION/NORMAL/COLOR_0; triangle indices, UVs, all
 * JOINTS/WEIGHTS, all 63 skeleton joints, and five other mesh primitives
 * are reused without modification. Node.js / GitHub Actions only.
 */
const fs=require('node:fs'),path=require('node:path');
const {load,values,extract,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [v63File,v62File,v60File,patchReportPath,output]=process.argv.slice(2);
if(!v63File||!v62File||!v60File||!patchReportPath||!output)
 throw Error('usage: node build.cjs V63.glb V62.glb V60.glb V62_sculpt.json V64_RAW.glb');
const v63=load(v63File),v62=load(v62File),v60=load(v60File);
const report62=JSON.parse(fs.readFileSync(patchReportPath,'utf8'));
const clone=a=>a.map(v=>v.slice());
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]);
const scale=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>Math.hypot(...a),unit=a=>scale(a,1/(norm(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
const g=v63.g;
if(g.skins?.[0]?.joints?.length!==63||v62.g.skins?.[0]?.joints?.length!==63||
   v60.g.skins?.[0]?.joints?.length!==63||
   g.meshes?.[0]?.primitives?.length!==6)
 throw Error('Expected skinned F11 V63/V62/V60 versions with six primitives');
const facesAll=q=>q.g.meshes.reduce((s,m)=>s+m.primitives.reduce((t,p)=>t+q.g.accessors[p.indices].count/3,0),0);
if(facesAll(v63)!==2098)throw Error('V64 accepts the 2098-triangle published V63 input only');
const current=extract(v63,0,5),ref62=extract(v62,0,5);
const P0=clone(current.positions),P=clone(current.positions),N=clone(current.normals),
 C=clone(current.colors),I=current.indices;
if(!C.length||ref62.positions.length!==933||P.length!==951||
   I.length!==1888*3||report62.anatomicalPatches?.length!==8)
 throw Error('Incorrect V63/V62 main primitive size or anatomical patch registry');
const sourceFeatureStart=ref62.positions.length-7*report62.anatomicalPatches.length;
if(sourceFeatureStart!==877)throw Error('Unexpected 8-feature V62 append offset');
const affected=new Set(),features=[];
const nominal={nipple:.0085,hood:.0035,upper:.0059,lower:.0035};
for(let n=0;n<8;n++){
 const meta=report62.anatomicalPatches[n],name=meta.name;
 const baseId=sourceFeatureStart+n*7;
 const category=name.startsWith('nipple')?'nipple':name.startsWith('hood')?'hood':
   name.endsWith('lower')?'lower':'upper';
 const reference=nominal[category];
 const baseY=meta.basePoint[1];
 const tipId=baseId+6;
 const oldRelief=baseY-P0[tipId][1];
 // V63 equalized global Y coordinates. This can push the raised center of
 // the left labial patch *behind* its own surrounding skin. Geometry must
 // instead be governed by relief relative to each independent source face.
 for(let k=0;k<7;k++){
  const id=baseId+k,source=ref62.positions[id];
  if(Math.hypot(P[id][0]-source[0],P[id][2]-source[2])>.00001)
   throw Error('V63 anatomy correspondence changed at vertex '+id);
  // Reset V63 global-depth adjustment. Preserve original surface-connected
  // ring shape; apply any *additional* relief only within interior rings.
  P[id][1]=source[1];
  const increment=reference-(baseY-ref62.positions[tipId][1]);
  if(k>=3&&k<6)P[id][1]-=.33*increment;
  if(k===6)P[id][1]-=increment;
  affected.add(id);
  // Preserve the modest V63 pigment blending but soften anomalously dark
  // center highlights using the original surface's own color palette.
  if(k===6)for(let j=0;j<3;j++)
   C[id][j]=clamp(.72*C[id][j]+.28*ref62.colors[id][j],0,1);
 }
 const newRelief=baseY-P[tipId][1];
 if(Math.abs(newRelief-reference)>.00013)throw Error('Surface-relative tip target not met for '+name);
 features.push({name,referenceBaseY:baseY,oldReliefMm:+(oldRelief*1000).toFixed(3),
   newReliefMm:+(newRelief*1000).toFixed(3),
   targetReliefMm:reference*1000,
   movedTipYmm:+((P[tipId][1]-P0[tipId][1])*1000).toFixed(3),
   keptBoundaryIndices:true});
}
// Refine existing outer leg silhouette vertices (no new triangles):
// compare matched height slices against the actual V60 body extreme x values.
const highPrim=v60.g.meshes[0].primitives[5],
 HP=values(v60,highPrim.attributes.POSITION);
const zMin=.265,zMax=.830,step=.025,bandCount=Math.ceil((zMax-zMin)/step);
const empty=()=>({left:Infinity,right:-Infinity,leftCount:0,rightCount:0});
const hBands=Array.from({length:bandCount},empty);
const lBands=Array.from({length:bandCount},empty);
const which=p=>Math.floor((p[2]-zMin)/step);
function valid(p){return p[2]>=zMin&&p[2]<zMax&&Math.abs(p[0])>.047&&Math.abs(p[0])<.27&&p[1]>-.24&&p[1]<.24;}
function accumulate(bands,p){
 if(!valid(p))return;
 const b=which(p),s=bands[b];
 if(!s)return;
 if(p[0]<0){s.left=Math.min(s.left,p[0]);s.leftCount++;}
 else{s.right=Math.max(s.right,p[0]);s.rightCount++;}
}
for(const p of HP)accumulate(hBands,p);
for(let i=0;i<sourceFeatureStart;i++)accumulate(lBands,P0[i]);
const proposals=new Map(),records=[];
for(let b=0;b<bandCount;b++){
 const high=hBands[b],low=lBands[b];
 for(const side of ['left','right']){
  const wanted=high[side],was=low[side],hits=side==='left'?'leftCount':'rightCount';
  if(low[hits]<2||high[hits]<10||!Number.isFinite(wanted)||!Number.isFinite(was))continue;
  const delta=wanted-was;
  // Do not chase a different model part, stray UV island or swinging hand.
  if(Math.abs(delta)>.025||Math.abs(delta)<.00025)continue;
  const planned=clamp(delta*.62,-.0026,.0026);
  const ids=[];
  for(let i=0;i<sourceFeatureStart;i++){
   const p=P0[i],x=p[0];
   if(!valid(p)||which(p)!==b)continue;
   if(side==='left'&&x>=0||side==='right'&&x<=0)continue;
   const distance=side==='left'?x-was:was-x;
   if(distance<-.0003||distance>.010)continue;
   const strength=1-clamp(distance/.010,0,1);
   if(strength<=.06)continue;
   proposals.set(i,[planned*strength,0,0]);ids.push(i);
  }
  if(ids.length)records.push({band:b,side,zRange:[zMin+b*step,zMin+(b+1)*step],
   highOutlineX:wanted,lowOutlineXBefore:was,candidateCount:ids.length,
   initialOffsetMm:+(planned*1000).toFixed(3),ids});
 }
}
if(proposals.size<4)throw Error('Not enough V64 outline changes on actual 2098-triangle model: '+proposals.size);
const faceBase=Array.from({length:I.length/3},(_,k)=>{
 const ids=I.slice(k*3,k*3+3),[a,b,c]=ids;
 const normal=cross(sub(P0[b],P0[a]),sub(P0[c],P0[a]));
 return {ids,normal,area:norm(normal)};
});
let iterations=0,failuresBeforeDamping=0,dampedVertices=0;
const gain=new Map([...proposals.keys()].map(id=>[id,1]));
function at(id){
 const d=proposals.get(id);return d?add(P[id],scale(d,gain.get(id))):P[id];
}
function failures(collect){
 const bad=new Set();let fail=0,minArea=Infinity,minAlignment=1;
 for(const face of faceBase){
  if(!face.ids.some(id=>proposals.has(id)))continue;
  if(face.area<1e-11)continue;
  const [a,b,c]=face.ids;
  const moved=cross(sub(at(b),at(a)),sub(at(c),at(a))),area=norm(moved);
  const ratio=area/face.area,alignment=area>1e-11?dot(moved,face.normal)/(area*face.area):-1;
  minArea=Math.min(minArea,ratio);minAlignment=Math.min(minAlignment,alignment);
  if(ratio<.45||alignment<.74){
   fail++;
   if(collect)for(const id of face.ids)if(proposals.has(id))bad.add(id);
  }
 }
 return {fail,bad,minArea,minAlignment};
}
failuresBeforeDamping=failures(false).fail;
for(;iterations<12;iterations++){
 const check=failures(true);
 if(check.fail===0)break;
 for(const id of check.bad){gain.set(id,gain.get(id)*.5);dampedVertices++;}
}
let state=failures(true);
if(state.fail){
 for(const id of state.bad)gain.set(id,0);
 state=failures(true);
}
if(state.fail)throw Error('V64 outline correction violates face orientation/area: '+state.fail);
const offsets=[];
for(const [id,shift] of proposals){
 const actual=scale(shift,gain.get(id));
 if(norm(actual)<1e-8)continue;
 P[id]=add(P[id],actual);
 affected.add(id);
 offsets.push({id,side:P0[id][0]<0?'left':'right',z:P0[id][2],dxMm:+(actual[0]*1000).toFixed(3)});
}
if(offsets.length<2)throw Error('Outline corrections all damped out');
const improvedBands=records.map(a=>{
 const vals=a.ids.map(i=>P[i][0]);
 const after=a.side==='left'?Math.min(...vals):Math.max(...vals);
 return {band:a.band,side:a.side,count:a.candidateCount,highX:a.highOutlineX,
  sourceX:a.lowOutlineXBefore,newX:after,
  residualBeforeMm:+(Math.abs(a.highOutlineX-a.lowOutlineXBefore)*1000).toFixed(3),
  residualAfterMm:+(Math.abs(a.highOutlineX-after)*1000).toFixed(3)};
});
// Restrained per-vertex smooth normals on only the modified body vertices.
const accum=new Map([...affected].map(id=>[id,[0,0,0]]));
for(const face of faceBase){
 if(!face.ids.some(id=>affected.has(id)))continue;
 const [a,b,c]=face.ids;
 const n=cross(sub(P[b],P[a]),sub(P[c],P[a]));
 for(const id of [a,b,c])if(affected.has(id))accum.set(id,add(accum.get(id),n));
}
let normalUpdated=0,maxNormalTurn=0;
for(const id of affected){
 const sum=accum.get(id);if(norm(sum)<1e-10)continue;
 const original=unit(N[id]);let geometric=unit(sum);
 if(dot(original,geometric)<0)geometric=scale(geometric,-1);
 let proposed=unit(mix(original,geometric,.22));
 const angle=Math.acos(clamp(dot(original,proposed),-1,1));
 if(angle>Math.PI/9)proposed=unit(mix(original,proposed,(Math.PI/9)/angle));
 maxNormalTurn=Math.max(maxNormalTurn,Math.acos(clamp(dot(original,proposed),-1,1)));
 N[id]=proposed;normalUpdated++;
}
const builder=new Builder(v63),prim=builder.g.meshes[0].primitives[5];
prim.attributes.POSITION=builder.addAccessor(P,'VEC3',5126,34962);
prim.attributes.NORMAL=builder.addAccessor(N,'VEC3',5126,34962);
prim.attributes.COLOR_0=builder.addAccessor(C,'VEC4',5126,34962);
prim.extras={...(prim.extras||{}),V64RelativeReliefAndLegOutline:true};
builder.g.asset.generator='F11 V64 skin-relative relief restoration and high-res-guided leg outline';
builder.g.extras={...(builder.g.extras||{}),V64:{sourceV63SHA256:v63.sha,
 referenceV62SHA256:v62.sha,referenceV60SHA256:v60.sha,
 triangleLimit:2100,triangles:2098,rigJoints:63,
 bodyIndicesUnchanged:true,uvsUnchanged:true,skinWeightsUnchanged:true,
 refittedPatches:features.length,silhouetteVerticesMoved:offsets.length,
 nativeS2Validated:false}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=builder.save(output);
const meanResidual=field=>improvedBands.reduce((s,b)=>s+b[field],0)/(improvedBands.length||1);
const report={version:'V64',sourceV63SHA256:v63.sha,
 referenceV62SHA256:v62.sha,referenceV60SHA256:v60.sha,
 rawOutputSHA256:saved.sha,rawBytes:saved.bytes,
 wholeCharacterTriangles:facesAll(v63),triangleBudget:2100,
 wholeCharacterVertices:g.meshes.reduce((s,m)=>s+m.primitives.reduce((x,p)=>x+g.accessors[p.attributes.POSITION].count,0),0),
 rigJoints:63,primitiveCount:6,
 unchangedIndices:true,unchangedUVs:true,unchangedSkinWeights:true,
 refittedSurfacePatches:features,
 silhouetteMovedVertices:offsets.length,silhouetteOffsets:offsets,
 targetBands:improvedBands.length,bands:improvedBands,
 meanOutlineResidualBeforeMm:+meanResidual('residualBeforeMm').toFixed(3),
 meanOutlineResidualAfterMm:+meanResidual('residualAfterMm').toFixed(3),
 safety:{failuresBeforeDamping,failuresAfter:state.fail,iterations,dampedVertices,
  minAreaRatio:state.minArea,minNormalAlignment:state.minAlignment},
 normalVerticesUpdated:normalUpdated,maxNormalTurnDegrees:maxNormalTurn*180/Math.PI,
 knownLimits:['This pass restores positive skin-relative relief; it does not force absolute global-Y symmetry where source surfaces differ',
 'V60 high-resolution outline is a surrogate; the 320x200 sprite remains the target silhouette reference',
 'S2 engine rig deformation and texture appearance have not been tested']};
const reportPath=path.resolve(path.dirname(output),'../reports/sculpt.json');
fs.mkdirSync(path.dirname(reportPath),{recursive:true});
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:'V64',wholeCharacterTriangles:report.wholeCharacterTriangles,
 refittedPatches:features.length,outlineVerticesMoved:offsets.length,
 meanResidualBeforeMm:report.meanOutlineResidualBeforeMm,
 meanResidualAfterMm:report.meanOutlineResidualAfterMm,
 rawSHA256:saved.sha}));
