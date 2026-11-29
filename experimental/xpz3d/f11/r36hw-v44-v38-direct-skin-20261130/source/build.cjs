#!/usr/bin/env node
'use strict';
// V44: V38 garment's smooth single skinned surface is the DIRECT geometry donor.
// Sculpt exposed adult anatomy in that same primitive, without N21/V39-V43 patches.
// Parameters are artistic, sprite-relative, not measurements.
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node build.cjs V38.glb V44.glb');
const q=load(input),b=new Builder(q),g=b.g,mesh=g.meshes[0];
const pi=mesh.primitives.findIndex(p=>p.material===18),prim=mesh.primitives[pi];
if(pi!==5||g.skins?.[0]?.joints?.length!==63||g.materials[18].alphaMode!=='OPAQUE')
 throw Error('V38 F11 smooth source layout or 63-joint rig changed');
const source=extract(q,0,pi);
if(source.positions.length!==3257||source.indices.length!==5832*3)
 throw Error('V38 geometry changed: refusing to copy another model');
const clamp=(x,a=0,z=1)=>Math.max(a,Math.min(z,x));
const smooth=(a,z,x)=>{const t=clamp((x-a)/(z-a));return t*t*(3-2*t)};
const bell=(x,c,r)=>Math.exp(-.5*((x-c)/r)**2);
const add=(a,c)=>a.map((x,i)=>x+c[i]);
const sub=(a,c)=>a.map((x,i)=>x-c[i]);
const mul=(a,s)=>a.map(x=>x*s);
const len=a=>Math.hypot(...a);
const unit=a=>mul(a,1/(len(a)||1));
const dot=(a,c)=>a.reduce((s,v,i)=>s+v*c[i],0);
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const m={P:source.positions.map(x=>x.slice()),N:source.normals.map(x=>x.slice()),
 C:(source.colors||source.positions.map(()=>[1,1,1,1])).map(x=>x.length===4?x.slice():[...x,1]),
 U:source.uvs.map(x=>x.slice()),J:source.joints.map(x=>x.slice()),W:source.weights.map(x=>x.slice()),
 T:prim.attributes.TANGENT==null?null:values(q,prim.attributes.TANGENT),I:source.indices.slice()};
const startTriangles=m.I.length/3;
// Midpoint subdivision keeps the existing full-body topology continuous, no inserted patch borders.
// Two passes: 5832 -> 93312 triangles, including all seams, skin weights and texture coordinates.
for(let pass=0;pass<2;pass++){
 const edges=new Map(),tris=[];
 function middle(a,c){
  const key=a<c?a+':'+c:c+':'+a;
  if(edges.has(key))return edges.get(key);
  const id=m.P.length;edges.set(key,id);
  const mean=(v,w)=>v.map((x,k)=>(x+w[k])*.5);
  m.P.push(mean(m.P[a],m.P[c]));
  m.N.push(unit(mean(m.N[a],m.N[c])));
  m.U.push(mean(m.U[a],m.U[c]));
  m.C.push(mean(m.C[a],m.C[c]));
  if(m.T){const t=unit(mean(m.T[a].slice(0,3),m.T[c].slice(0,3)));m.T.push([...t,m.T[a][3]]);}
  const jw=new Map();
  for(const old of [a,c])for(let k=0;k<4;k++){
   const j=m.J[old][k];jw.set(j,(jw.get(j)||0)+m.W[old][k]*.5);
  }
  const best=[...jw.entries()].sort((x,y)=>y[1]-x[1]).slice(0,4);
  const total=best.reduce((n,x)=>n+x[1],0)||1;
  m.J.push(Array.from({length:4},(_,k)=>best[k]?.[0]||0));
  m.W.push(Array.from({length:4},(_,k)=>(best[k]?.[1]||0)/total));
  return id;
 }
 for(let j=0;j<m.I.length;j+=3){
  const [a,c,d]=m.I.slice(j,j+3),ac=middle(a,c),cd=middle(c,d),da=middle(d,a);
  tris.push(a,ac,da,ac,c,cd,da,cd,d,ac,cd,da);
 }
 m.I=tris;
}
// Use the same coordinate for UV duplicates to avoid any visible seam crack.
const byPosition=new Map();
const coord=p=>p.map(v=>Math.round(v*1e6)).join(',');
for(let i=0;i<m.P.length;i++){
 const k=coord(m.P[i]);if(!byPosition.has(k))byPosition.set(k,[]);
 byPosition.get(k).push(i);
}
const shape={chest:0,areola:0,nipple:0,pelvis:0,inner:0};
let maxDisplacement=0,changed=0;
for(const ids of byPosition.values()){
 const p=m.P[ids[0]];
 const n=unit(ids.reduce((a,i)=>add(a,m.N[i]),[0,0,0]));
 const [x,y,z]=p,absX=Math.abs(x);
 // Negative Y is the anterior direction in F11 bind pose.
 const front=clamp((-n[1]+.10)/.55)*(1-smooth(.045,.11,y));
 let protrude=0,areola=0,papilla=0,labia=0,inner=0,cleft=0;
 if(front>.02&&z>1.16&&z<1.54&&absX>.035&&absX<.32){
  const cx=x<0?-.160:.157,cz=x<0?1.354:1.348;
  const dx=x-cx,dz=z-cz;
  const breast=bell(dx,0,.087)*bell(dz,-.008,.087);
  const lower=bell(dx,0,.083)*bell(dz,-.07,.021);
  const radius=Math.hypot(dx/.022,dz/.019);
  areola=1-smooth(.76,1.25,radius);
  papilla=1-smooth(.20,1.0,Math.hypot(dx/.0072,dz/.0076));
  protrude+=(.006*breast-.0015*lower+.0023*areola+.0075*papilla)*front;
  shape.chest+=breast*front>.15?ids.length:0;
  shape.areola+=areola*front>.15?ids.length:0;
  shape.nipple+=papilla*front>.15?ids.length:0;
 }
 if(front>.02&&z>.78&&z<1.035&&absX<.14){
  const height=clamp((z-.79)/.24);
  const gate=smooth(.782,.823,z)*(1-smooth(1.0,1.038,z))*(1-smooth(.102,.139,absX));
  const center=.004-.011*height+.003*Math.sin(Math.PI*height);
  const dx=x-center;
  const outer=(.0046*bell(dx,-.044,.025)+.0049*bell(dx,.046,.024))*bell(z,.904,.097);
  labia=(.0058*bell(dx,-.020,.011)+.0061*bell(dx,.021,.011))*bell(z,.909,.074);
  inner=(.0027*bell(dx,-.010,.0058)+.0030*bell(dx,.010,.0062))*bell(z,.915,.063);
  cleft=.0053*bell(dx,.0008,.007)*bell(z,.904,.076);
  const hood=.0045*bell(dx,-.001,.016)*bell(z,.963,.027);
  protrude+=(outer+labia+inner-cleft+hood)*gate*front;
  shape.pelvis+=gate*front>.25?ids.length:0;
  shape.inner+=inner*gate*front>.0003?ids.length:0;
  labia=(outer+labia+inner)*gate*front;
  inner*=gate*front;
  cleft*=gate*front;
 }
 // Vertex colors are deliberately coherent across the former garment surface.
 // The old opaque garment's texture and its opaque textile material are not retained.
 const radial=clamp(.50+.045*(z-1)-.035*absX);
 const skin=[.57+.014*radial,.392+.014*radial,.261+.008*radial];
 const mix=(c,t,strength)=>c.map((v,k)=>v*(1-strength)+t[k]*strength);
 let shade=skin;
 shade=mix(shade,[.36,.207,.184],clamp(areola*front*.72+papilla*front*.14));
 shade=mix(shade,[.30,.155,.142],clamp(papilla*front*.35));
 shade=mix(shade,[.42,.215,.205],clamp(labia*51+inner*36,0,.64));
 shade=mix(shade,[.24,.115,.126],clamp(cleft*65,0,.57));
 for(const i of ids){
  m.C[i]=[...shade,1];
  if(Math.abs(protrude)>.000001){
   // Displace toward viewer along XZ silhouette-preserving normal.
   const forward=unit([n[0]*.35,-1,n[2]*.25]);
   m.P[i]=add(m.P[i],mul(forward,protrude));
  }
 }
 if(Math.abs(protrude)>.000001){changed+=ids.length;maxDisplacement=Math.max(maxDisplacement,Math.abs(protrude));}
}
// Recompute normals as area-weighted face normals, averaging shared positions for smooth seams.
const normals=m.P.map(()=>[0,0,0]);
let inverted=0,minAlignment=1;
for(let k=0;k<m.I.length;k+=3){
 const [a,c,d]=m.I.slice(k,k+3),p=m.P;
 const v=cross(sub(p[c],p[a]),sub(p[d],p[a]));
 if(len(v)<1e-11)continue;
 const reference=m.N[a];const agreement=dot(unit(v),reference);
 if(agreement<-.8)inverted++;
 for(const i of [a,c,d])normals[i]=add(normals[i],v);
}
const groupNormals=new Map();
for(let i=0;i<m.P.length;i++){
 const key=coord(m.P[i]);groupNormals.set(key,add(groupNormals.get(key)||[0,0,0],normals[i]));
}
for(let i=0;i<m.P.length;i++){
 const nn=unit(groupNormals.get(coord(m.P[i]))||normals[i]);
 m.N[i]=dot(nn,m.N[i])<0?mul(nn,-1):nn;
 if(m.T){const t=m.T[i],axis=sub(t.slice(0,3),mul(m.N[i],dot(t.slice(0,3),m.N[i])));m.T[i]=[...unit(axis),t[3]];}
}
// Skin vertex colors should not be tinted by legacy textile color/normal textures.
const textile=g.materials[18];
const pbr=textile.pbrMetallicRoughness||{};
delete pbr.baseColorTexture;delete textile.normalTexture;delete textile.occlusionTexture;
pbr.baseColorFactor=[1,1,1,1];pbr.metallicFactor=0;pbr.roughnessFactor=.94;
textile.name='R36HW_V44_V38_DIRECT_ADULT_SKIN';
textile.pbrMetallicRoughness=pbr;textile.doubleSided=false;
const attrs=prim.attributes;
attrs.POSITION=b.addAccessor(m.P,'VEC3',5126,34962);
attrs.NORMAL=b.addAccessor(m.N,'VEC3',5126,34962);
attrs.COLOR_0=b.addAccessor(m.C,'VEC4',5126,34962);
attrs.TEXCOORD_0=b.addAccessor(m.U,'VEC2',5126,34962);
attrs.JOINTS_0=b.addAccessor(m.J,'VEC4',5123,34962);
attrs.WEIGHTS_0=b.addAccessor(m.W,'VEC4',5126,34962);
if(m.T)attrs.TANGENT=b.addAccessor(m.T,'VEC4',5126,34962);
prim.indices=b.addAccessor(m.I,'SCALAR',5125,34963);
prim.extras={...(prim.extras||{}),v44Base:'V38 smooth continuous mesh',v44Sculpt:'native chest and pelvis shape'};
g.asset.generator='R36HW V44 V38 direct adult skin surface';
g.extras={...(g.extras||{}),V44:{source:'V38 GLB, not N21/V39/V42/V43',sprite:'body500_F11_pir.gif',
 oldTextileRemoved:true,meshPrimitive:pi,addedPrimitives:0,skinJoints:63,
 anatomicalGeometry:'subdivided directly on original smooth V38 skinned surface'}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const file=b.save(output);
const report={version:'V44',sourceSHA256:q.sha,outputSHA256:file.sha,outputBytes:file.bytes,
 source:'V38 original smooth continuous garment silhouette',originalVertices:source.positions.length,
 outputVertices:m.P.length,originalTriangles:startTriangles,outputTriangles:m.I.length/3,
 modifiedVertices:changed,maxDisplacementMeters:maxDisplacement,sculptedRegionVertices:shape,
 preservedRigJoints:g.skins[0].joints.length,addedPrimitives:0,donorN21Copied:false,
 originalMaterial18:textile.name,notes:['V38 geometry is used directly; old garment texture removed',
 'Two global midpoint subdivision passes avoid T junctions',
 'Native S2 visual and animation QA not yet performed']};
const reportFile=path.resolve(path.dirname(output),'../reports/build.json');
fs.mkdirSync(path.dirname(reportFile),{recursive:true});
fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
