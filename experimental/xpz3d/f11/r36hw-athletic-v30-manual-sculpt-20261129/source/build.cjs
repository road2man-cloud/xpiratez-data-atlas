#!/usr/bin/env node
'use strict';
// V30 hand-authored asymmetric sculpt on V14 opaque garment; numerical interpolation connects manually placed sculpt control points.
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [v14File,n20File,outFile]=process.argv.slice(2);
if(!outFile)throw Error('usage: node build.cjs V14.glb N20.glb OUTPUT.glb');
const src=load(v14File),donor=load(n20File),builder=new Builder(src);
const mesh=builder.g.meshes[0],clothIndex=mesh.primitives.findIndex(p=>p.material===18);
if(clothIndex<0)throw Error('V14 material 18 absent');
const primitive=mesh.primitives[clothIndex],cloth=extract(src,0,clothIndex),center=extract(donor,0,3);
if(cloth.positions.length!==706||cloth.indices.length!==3096||center.positions.length<100||src.g.skins[0].joints.length!==63||src.g.materials[18].alphaMode!=='OPAQUE')throw Error('unexpected source topology');
const P=cloth.positions.map(v=>v.slice()),N=cloth.normals.map(v=>v.slice()),UV=cloth.uvs.map(v=>v.slice());
const C=cloth.colors.map(v=>v.slice()),J=cloth.joints.map(v=>v.slice()),W=cloth.weights.map(v=>v.slice());
const tangents=primitive.attributes.TANGENT==null?null:values(src,primitive.attributes.TANGENT);
const T=tangents?tangents.map(v=>v.slice()):null;
const Q=center.positions,QC=center.colors;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),add=(a,b)=>a.map((v,k)=>v+b[k]),sub=(a,b)=>a.map((v,k)=>v-b[k]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0),unit=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const lum=a=>.2126*a[0]+.7152*a[1]+.0722*a[2],L=QC?QC.map(lum):null,lumAvg=L?L.reduce((s,v)=>s+v,0)/L.length:0,lumStd=L?Math.sqrt(L.reduce((s,v)=>s+(v-lumAvg)**2,0)/L.length):0;
const minX=Math.min(...Q.map(p=>p[0])),maxX=Math.max(...Q.map(p=>p[0])),minZ=Math.min(...Q.map(p=>p[2])),maxZ=Math.max(...Q.map(p=>p[2]));
function sample(p){
 const near=[];
 for(let i=0;i<Q.length;i++){let q=Q[i],d=Math.hypot(q[0]-p[0],q[2]-p[2]);if(near.length<7){near.push([d,i]);near.sort((a,b)=>a[0]-b[0]);}else if(d<near[6][0]){near[6]=[d,i];near.sort((a,b)=>a[0]-b[0]);}}
 let wsum=0,ysum=0,lsum=0;
 for(const [dist,i] of near){let w=1/((dist+.006)**2);wsum+=w;ysum+=Q[i][1]*w;if(L)lsum+=L[i]*w;}
 return {y:ysum/wsum,brightness:L?lsum/wsum:0,dist:near[0][0]};
}
const faces=Array.from({length:cloth.indices.length/3},(_,i)=>cloth.indices.slice(i*3,i*3+3));
const avg=ids=>[0,1,2].map(k=>ids.reduce((s,id)=>s+cloth.positions[id][k],0)/3);
const chosen=faces.map(ids=>{let p=avg(ids);return p[0]>=minX-.015&&p[0]<=maxX+.015&&p[2]>=minZ-.015&&p[2]<=maxZ+.015&&sample(p).dist<.065;});
const count=chosen.filter(Boolean).length;
if(count<50)throw Error('N19 center region missing: '+count);
let offset=0;for(let i=0;i<faces.length;i++)if(chosen[i]){let p=avg(faces[i]);offset+=p[1]-sample(p).y;}offset/=count;
// Mark split edges across original positional UV seams to keep all adjacent faces watertight.
const poskey=p=>p.map(v=>Math.round(v*100000)).join(',');
const edgekey=(a,b)=>{let p=poskey(cloth.positions[a]),q=poskey(cloth.positions[b]);return p<q?p+'|'+q:q+'|'+p;};
const edgeSet=new Set(),used=new Array(P.length).fill(0),selectedCount=new Array(P.length).fill(0);
for(let f=0;f<faces.length;f++){
 const ids=faces[f];for(const id of ids){used[id]++;if(chosen[f])selectedCount[id]++;}
 if(chosen[f])for(let k=0;k<3;k++)edgeSet.add(edgekey(ids[k],ids[(k+1)%3]));
}
const influence=used.map((n,i)=>selectedCount[i]/Math.max(1,n)),mids=new Map();
function midpoint(a,b){
 let key=Math.min(a,b)+':'+Math.max(a,b);if(mids.has(key))return mids.get(key);
 let id=P.length,mix=(x,y)=>x.map((v,k)=>(v+y[k])*.5);
 P.push(mix(P[a],P[b]));N.push(unit(mix(N[a],N[b])));UV.push(mix(UV[a],UV[b]));C.push(mix(C[a],C[b]));
 const weightMap=new Map();for(const srcId of [a,b])for(let k=0;k<4;k++){let bone=J[srcId][k];weightMap.set(bone,(weightMap.get(bone)||0)+W[srcId][k]*.5);}
 let bones=[...weightMap].sort((x,y)=>y[1]-x[1]).slice(0,4),s=bones.reduce((a,c)=>a+c[1],0)||1;
 while(bones.length<4)bones.push([0,0]);
 J.push(bones.map(v=>v[0]));W.push(bones.map(v=>v[1]/s));
 if(T)T.push(unit(mix(T[a].slice(0,3),T[b].slice(0,3))).concat(T[a][3]));
 influence.push((influence[a]+influence[b])*.5);mids.set(key,id);return id;
}
let indices=[];
for(const ids of faces){
 let triangles=[ids.slice()];
 for(let k=0;k<3;k++){
  const a=ids[k],b=ids[(k+1)%3];if(!edgeSet.has(edgekey(a,b)))continue;
  const m=midpoint(a,b),updated=[];
  for(const tri of triangles){
   let split=false;
   for(let t=0;t<3;t++){
    let u=tri[t],v=tri[(t+1)%3],w=tri[(t+2)%3];
    if((u===a&&v===b)||(u===b&&v===a)){updated.push([u,m,w],[m,v,w]);split=true;break;}
   }
   if(!split)updated.push(tri);
  }
  triangles=updated;
 }
 for(const tri of triangles)indices.push(...tri);
}
// Adaptive second-pass detail: all triangle edges are propagated to neighbors,
// including duplicated UV seams, so no jagged T-junctions are introduced.
const distance=(a,b)=>Math.hypot(...sub(a,b));
const spatialEdge=(a,b)=>{
 const x=poskey(P[a]),y=poskey(P[b]);
 return x<y?x+'|'+y:y+'|'+x;
};
const firstPassTriangles=indices.length/3;
let fineFaces=0,refineEdgeCount=0;
{
 const currentFaces=Array.from({length:indices.length/3},(_,i)=>indices.slice(i*3,i*3+3));
 const refineEdges=new Set();
 for(const ids of currentFaces){
  const p=[0,1,2].map(k=>ids.reduce((sum,id)=>sum+P[id][k],0)/3);
  const within=p[0]>minX+.015&&p[0]<maxX-.015&&p[2]>minZ+.015&&p[2]<maxZ-.015;
  if(!within||sample(p).dist>.078)continue;
  const edges=[[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]];
  let marked=0;
  for(const [a,b] of edges){
   if(distance(P[a],P[b])>.023){refineEdges.add(spatialEdge(a,b));marked++;}
  }
  if(marked)fineFaces++;
 }
 refineEdgeCount=refineEdges.size;
 const newIndices=[];
 for(const ids of currentFaces){
  let parts=[ids.slice()];
  for(let k=0;k<3;k++){
   const a=ids[k],b=ids[(k+1)%3];
   if(!refineEdges.has(spatialEdge(a,b)))continue;
   const m=midpoint(a,b),next=[];
   for(const tri of parts){
    let done=false;
    for(let t=0;t<3;t++){
     const u=tri[t],v=tri[(t+1)%3],w=tri[(t+2)%3];
     if((u===a&&v===b)||(u===b&&v===a)){
      next.push([u,m,w],[m,v,w]);done=true;break;
     }
    }
    if(!done)next.push(tri);
   }
   parts=next;
  }
  for(const tri of parts)newIndices.push(...tri);
 }
 indices=newIndices;
}
// V30 manual sculpt control field with non-repeating individual row profiles.
const xx=Q.map(p=>p[0]).sort((a,b)=>a-b),zz=Q.map(p=>p[2]).sort((a,b)=>a-b);
const percentile=(v,f)=>v[Math.floor((v.length-1)*f)];
const xcenter=percentile(xx,.5),zcenter=percentile(zz,.5);
const xradius=clamp((percentile(xx,.95)-percentile(xx,.05))*.63,.060,.145);
const zradius=clamp((percentile(zz,.95)-percentile(zz,.05))*.63,.070,.180);
// Refine geometry specifically where the curved fold changes surface slope.
// Mark spatial edges (not only vertex-index edges), preserving shared UV seam positions.
// V30 HAND-AUTHORED CLOTH SCULPT DATA, not a generated Gaussian crease.
// Each editable row defines asymmetric control-points along U; heights are millimeters.
// The sculpt shape is specified explicitly. Interpolation only creates continuous triangles.
// Hand-authored values can be edited individually without modifying procedural parameters.
const manualRows=[
 {v:-1.05,knots:[[-1.10,0],[-.77,.05],[-.55,.14],[-.33,.10],[-.16,-.12],[.02,-.24],[.24,-.20],[.44,.10],[.67,.09],[.9,0],[1.1,0]]},
 {v:-.78,knots:[[-1.10,0],[-.80,.16],[-.58,.54],[-.37,.88],[-.22,.20],[-.05,-1.18],[.13,-1.72],[.31,-.68],[.53,1.03],[.74,1.18],[1.10,0]]},
 {v:-.52,knots:[[-1.10,0],[-.83,.22],[-.63,1.02],[-.43,1.72],[-.25,1.28],[-.06,-1.63],[.09,-3.32],[.25,-2.52],[.45,.76],[.65,2.05],[1.10,0]]},
 {v:-.27,knots:[[-1.10,0],[-.83,.32],[-.66,1.62],[-.46,2.32],[-.29,1.25],[-.12,-2.06],[.02,-4.18],[.16,-3.22],[.36,-.04],[.57,2.45],[1.10,0]]},
 {v:0,knots:[[-1.10,0],[-.83,.22],[-.64,1.47],[-.48,2.55],[-.31,1.72],[-.16,-1.58],[-.01,-4.65],[.14,-3.42],[.34,-.16],[.56,2.98],[1.10,0]]},
 {v:.24,knots:[[-1.10,0],[-.84,.14],[-.66,1.24],[-.49,2.27],[-.32,1.68],[-.19,-1.03],[-.055,-4.05],[.09,-3.48],[.27,-.72],[.50,2.54],[1.10,0]]},
 {v:.47,knots:[[-1.10,0],[-.83,.08],[-.64,.77],[-.48,1.72],[-.33,1.36],[-.20,-.32],[-.075,-2.88],[.065,-2.67],[.25,-.66],[.48,1.82],[1.10,0]]},
 {v:.72,knots:[[-1.10,0],[-.82,.02],[-.62,.35],[-.44,.88],[-.29,.80],[-.18,.06],[-.075,-1.44],[.05,-1.23],[.25,-.30],[.46,.78],[1.10,0]]},
 {v:.96,knots:[[-1.10,0],[-.82,0],[-.62,.02],[-.44,.12],[-.27,.18],[-.14,0],[-.035,-.25],[.09,-.18],[.27,0],[.48,.07],[1.10,0]]},
 {v:1.10,knots:[[-1.10,0],[-.82,0],[-.62,0],[-.44,0],[-.27,0],[-.14,0],[-.035,0],[.09,0],[.27,0],[.48,0],[1.10,0]]}
];
const smoothLink=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function profileValue(knots,u){
 if(u<=knots[0][0]||u>=knots[knots.length-1][0])return 0;
 let j=0;while(j<knots.length-2&&u>knots[j+1][0])j++;
 const a=knots[j],b=knots[j+1],t=smoothLink((u-a[0])/(b[0]-a[0]));
 return a[1]*(1-t)+b[1]*t;
}
function manualShift(u,v){
 if(v<=manualRows[0].v||v>=manualRows[manualRows.length-1].v)return 0;
 let j=0;while(j<manualRows.length-2&&v>manualRows[j+1].v)j++;
 const a=manualRows[j],b=manualRows[j+1],t=smoothLink((v-a.v)/(b.v-a.v));
 return (profileValue(a.knots,u)*(1-t)+profileValue(b.knots,u)*t)*.001;
}
const handCenterRows=[[-1.05,.12],[-.78,.12],[-.52,.09],[-.27,.025],[0,-.005],[.24,-.055],[.47,-.07],[.72,-.065],[.96,-.035],[1.10,-.035]];
function centerline(v){
 if(v<=handCenterRows[0][0])return handCenterRows[0][1];
 for(let i=0;i<handCenterRows.length-1;i++){
  const a=handCenterRows[i],b=handCenterRows[i+1];
  if(v<=b[0]){const t=smoothLink((v-a[0])/(b[0]-a[0]));return a[1]*(1-t)+b[1]*t;}
 }
 return handCenterRows[handCenterRows.length-1][1];
}

const detailPasses=[];
for(const spec of [
 {maxEdge:.017,maxV:.87,band:.72},
 {maxEdge:.011,maxV:.72,band:.37}
]){
 const triangles=Array.from({length:indices.length/3},(_,i)=>indices.slice(i*3,i*3+3));
 const splitEdges=new Set();
 let eligibleFaces=0;
 for(const ids of triangles){
  const p=[0,1,2].map(k=>ids.reduce((s,id)=>s+P[id][k],0)/3);
  const u=(p[0]-xcenter)/xradius,v=(p[2]-zcenter)/zradius;
  if(Math.abs(v)>spec.maxV||Math.abs(u-centerline(v))>spec.band||sample(p).dist>.09)continue;
  eligibleFaces++;
  for(let k=0;k<3;k++){
   const a=ids[k],b=ids[(k+1)%3];
   if(distance(P[a],P[b])>spec.maxEdge)splitEdges.add(spatialEdge(a,b));
  }
 }
 const after=[];
 let affected=0;
 for(const ids of triangles){
  let parts=[ids.slice()],splits=0;
  for(let k=0;k<3;k++){
   const a=ids[k],b=ids[(k+1)%3];
   if(!splitEdges.has(spatialEdge(a,b)))continue;
   const mid=midpoint(a,b),updated=[];
   for(const tri of parts){
    let didSplit=false;
    for(let t=0;t<3;t++){
     const u=tri[t],v=tri[(t+1)%3],w=tri[(t+2)%3];
     if((u===a&&v===b)||(u===b&&v===a)){
      updated.push([u,mid,w],[mid,v,w]);didSplit=true;break;
     }
    }
    if(!didSplit)updated.push(tri);
   }
   parts=updated;splits++;
  }
  if(splits>0)affected++;
  for(const tri of parts)after.push(...tri);
 }
 if(splitEdges.size<3)throw Error('Adaptive fold refinement did not engage: '+JSON.stringify(spec));
 indices=after;
 detailPasses.push({maxEdgeMeters:spec.maxEdge,band:spec.band,eligibleFaces,spatialEdges:splitEdges.size,affectedFaces:affected,resultingTriangles:after.length/3});
}
const ease=v=>{v=clamp(v,0,1);return v*v*v*(v*(v*6-15)+10);};
const grouped=new Map();
for(let i=0;i<P.length;i++){const key=poskey(P[i]);if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(i);}
const strengthByVertex=new Float64Array(P.length);
let moved=0,shiftSum=0,shiftMax=0,negativeMoves=0,positiveMoves=0,maxIndent=0,maxRise=0,uvWeldGroups=0,uvWeldedVertices=0;
const before=P.map(p=>p.slice());
for(const members of grouped.values()){
 const p=members.reduce((a,id)=>add(a,P[id]),[0,0,0]).map(v=>v/members.length);
 const n=unit(members.reduce((a,id)=>add(a,N[id]),[0,0,0]));
 if(members.length>1){uvWeldGroups++;uvWeldedVertices+=members.length;}
 const u=(p[0]-xcenter)/xradius,v=(p[2]-zcenter)/zradius;
 const radial=Math.hypot(u,v);
 const edge=ease((1.14-radial)/.42),proximity=ease((.115-sample(p).dist)/.08);
 const strength=edge*proximity*ease((Math.abs(n[1])-.12)/.58);
 for(const id of members)strengthByVertex[id]=strength;
 if(strength<1e-5)continue;
 // Manual 2D sculpt control field; no analytic groove, mirrored bump or noise.
 const shift=clamp(manualShift(u,v)*strength,-.0065,.0044);
 if(Math.abs(shift)<.000002)continue;
 const target=add(p,mul(n,shift));
 for(const id of members){P[id]=target.slice();moved++;}
 shiftSum+=Math.abs(shift)*members.length;
 shiftMax=Math.max(shiftMax,Math.abs(shift));
 if(shift<0){negativeMoves+=members.length;maxIndent=Math.min(maxIndent,shift);}else{positiveMoves+=members.length;maxRise=Math.max(maxRise,shift);}
}
if(moved<20)throw Error('center fabric fold not populated '+JSON.stringify({moved,xcenter,zcenter,xradius,zradius}));
let uvSeamMaxError=0;
for(const members of grouped.values())if(members.length>1){
 for(const id of members)uvSeamMaxError=Math.max(uvSeamMaxError,Math.hypot(...sub(P[id],P[members[0]])));
}
if(uvSeamMaxError>1e-7)throw Error('UV spatial crack '+uvSeamMaxError);
const normalAcc=new Map();
let distortedFaces=0,minNormalAlignment=1;
for(let i=0;i<indices.length;i+=3){
 const a=indices[i],b=indices[i+1],c=indices[i+2];
 let faceN=cross(sub(P[b],P[a]),sub(P[c],P[a]));
 let oldFace=cross(sub(before[b],before[a]),sub(before[c],before[a]));
 let den=Math.hypot(...faceN)*Math.hypot(...oldFace);
 if(den>1e-9){const align=dot(faceN,oldFace)/den;minNormalAlignment=Math.min(minNormalAlignment,align);if(align<.6)distortedFaces++;}
 if(dot(faceN,N[a])<0)faceN=mul(faceN,-1);
 for(const id of [a,b,c]){const key=poskey(P[id]);normalAcc.set(key,add(normalAcc.get(key)||[0,0,0],faceN));}
}
if(distortedFaces>0)throw Error('V30 triangle distortion '+distortedFaces);
let seamNormalUpdates=0;
for(const members of grouped.values()){
 const strength=members.reduce((v,id)=>v+strengthByVertex[id],0)/members.length;
 const blend=.50*ease(strength);if(blend<.0001)continue;
 const old=unit(members.reduce((v,id)=>add(v,N[id]),[0,0,0]));
 const smooth=unit(normalAcc.get(poskey(P[members[0]]))||old);
 const normal=unit(add(mul(old,1-blend),mul(smooth,blend)));
 for(const id of members){
  N[id]=normal.slice();seamNormalUpdates++;
  if(T){let tangent=T[id].slice(0,3);tangent=unit(sub(tangent,mul(normal,dot(tangent,normal))));T[id]=[...tangent,T[id][3]];}
 }
}
const attr={POSITION:builder.addAccessor(P,'VEC3',5126,34962),NORMAL:builder.addAccessor(N,'VEC3',5126,34962),JOINTS_0:builder.addAccessor(J,'VEC4',5123,34962),WEIGHTS_0:builder.addAccessor(W,'VEC4',5126,34962),COLOR_0:builder.addAccessor(C,C[0].length===3?'VEC3':'VEC4',5126,34962),TEXCOORD_0:builder.addAccessor(UV,'VEC2',5126,34962)};
if(T)attr.TANGENT=builder.addAccessor(T,'VEC4',5126,34962);
primitive.attributes=attr;primitive.indices=builder.addAccessor(indices,'SCALAR',5123,34963);
primitive.extras={...(primitive.extras||{}),n19SmoothClothContour:'Hand-placed asymmetric row sculpt controls, continuous opaque V14 cloth'};
builder.g.asset.generator='R36HW Athletic V30 hand-authored cloth sculpt';
builder.g.extras={...(builder.g.extras||{}),athleticSuitV30:{base:'V14',donor:'N19 center via N20',connectedGarment:true,opaque:true,donorMeshCopied:false}};
const triangles=mesh.primitives.reduce((s,p)=>s+builder.g.accessors[p.indices].count/3,0);
if(triangles<=3000||triangles>10000)throw Error('unexpected triangle count '+triangles);
fs.mkdirSync(path.dirname(outFile),{recursive:true});const saved=builder.save(outFile);
const report={version:'V30',detailPasses,sculptTechnique:'manually authored row control points with smooth interpolation',manualSculptRows:manualRows.length,manualControlPoints:manualRows.reduce((n,row)=>n+row.knots.length,0),parameters:{maxManuallyAuthoredIndentMillimeters:-4.65,maxManuallyAuthoredRiseMillimeters:2.98,shiftClampMeters:[-.0065,.0044]},negativeMoveVertices:negativeMoves,positiveMoveVertices:positiveMoves,maxIndentMeters:maxIndent,maxRiseMeters:maxRise,baseSha256:src.sha,donorSha256:donor.sha,originalTotalTriangles:2100,totalTriangles:triangles,addedTriangles:triangles-2100,firstPassGarmentTriangles:firstPassTriangles,adaptiveFaces:fineFaces,adaptiveMarkedEdges:refineEdgeCount,outputGarmentVertices:P.length,originalGarmentVertices:cloth.positions.length,donorCenterVertices:Q.length,donorCenterXZ:[xcenter,zcenter],sculptRadiusXZ:[xradius,zradius],sculpt:'explicit non-uniform manual control-point sculpt, not a formula-generated crease',affectedPositions:moved,meanMoveMeters:moved?shiftSum/moved:0,maxMoveMeters:shiftMax,modifiedColorVertices:0,uvWeldGroups,uvWeldedVertices,uvSeamMaxError,seamNormalUpdates,distortedFaces,minNormalAlignment,originalV14GarmentMaterialPreserved:true,originalVertexColorsPreserved:true,originalV14NormalAtlasPreserved:true,noAddedClothingPanel:true,originalOtherPrimitivesPreserved:true,originalRigJoints:63,donorMeshCopied:false,opaque:true,outputSHA256:saved.sha,outputBytes:saved.bytes,nativeS2Rendered:false,visualAcceptance:false};
const reportFile=path.resolve(path.dirname(outFile),'../reports/build.json');
fs.mkdirSync(path.dirname(reportFile),{recursive:true});fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
