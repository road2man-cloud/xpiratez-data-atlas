#!/usr/bin/env node
'use strict';
/* V50: continuous skinned base + localized graphical detail shell.
   The source is the real V49 model (if available), otherwise the published V48.
   All new JOINTS_0/WEIGHTS_0 are interpolated as joint-weight pairs, not IDs.
   A feathered perimeter prevents a visually hard, rectangular overlay boundary. */
const fs=require('node:fs'),path=require('node:path');
const {load,extract,values,Builder}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('node build.cjs V49-or-V48.glb V50.glb');
const q=load(input),b=new Builder(q),g=b.g,mesh=g.meshes[0],bodyPrim=mesh.primitives[5];
if(!bodyPrim||g.skins?.[0]?.joints?.length!==63)throw Error('Expected 63-joint F11 body primitive 5');
const src=extract(q,0,5);
if(src.positions.length<200000||src.indices.length<1400000)throw Error('Expected V48/V49 refined main mesh');
if(!src.colors)throw Error('Expected vertex colors on source skin');
const clamp=(v,a=0,z=1)=>Math.max(a,Math.min(z,v));
const smooth=(a,z,x)=>{const t=clamp((x-a)/(z-a));return t*t*(3-2*t)};
const bell=(x,c,r)=>Math.exp(-.5*((x-c)/r)**2);
const add=(a,c)=>a.map((x,i)=>x+c[i]),sub=(a,c)=>a.map((x,i)=>x-c[i]);
const mul=(a,s)=>a.map(x=>x*s),dot=(a,c)=>a.reduce((s,x,i)=>s+x*c[i],0);
const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];
const norm=v=>Math.hypot(...v),unit=v=>mul(v,1/(norm(v)||1));
const xyz=p=>p.map(v=>Math.round(v*1e6)).join(',');
const sourceT=bodyPrim.attributes.TANGENT==null?null:values(q,bodyPrim.attributes.TANGENT);
const X={P:[],N:[],C:[],U:[],J:[],W:[],T:[],I:[]},cache=new Map();
const influence=(nodes)=>{
 const w=new Map();
 for(const [i,f] of nodes)for(let k=0;k<4;k++){
  const weight=src.weights[i][k]*f;if(weight<=0)continue;
  const joint=src.joints[i][k];
  w.set(joint,(w.get(joint)||0)+weight);
 }
 const top=[...w.entries()].sort((a,c)=>c[1]-a[1]).slice(0,4);
 const sum=top.reduce((s,v)=>s+v[1],0)||1;
 return {joint:Array.from({length:4},(_,k)=>top[k]?.[0]??0),
 weight:Array.from({length:4},(_,k)=>(top[k]?.[1]??0)/sum)};
};
const sample=(nodes,signature)=>{
 if(cache.has(signature))return cache.get(signature);
 let p=[0,0,0],n=[0,0,0],uv=[0,0],color=[0,0,0,0],t=[0,0,0];
 for(const [i,w] of nodes){
  p=add(p,mul(src.positions[i],w));
  n=add(n,mul(src.normals[i],w));
  uv=add(uv,mul(src.uvs[i],w));
  const c=src.colors[i];
  color=add(color,mul(c.length===4?c:[...c,1],w));
  if(sourceT)t=add(t,mul(sourceT[i].slice(0,3),w));
 }
 n=unit(n);
 const [x,y,z]=p,ax=Math.abs(x);
 const anterior=clamp((-n[1]-.04)/.55)*(1-smooth(.04,.095,y));
 const taper=smooth(.793,.837,z)*(1-smooth(.979,1.03,z))*(1-smooth(.073,.123,ax));
 const envelope=anterior*taper;
 const h=clamp((z-.805)/.205),center=.0035-.010*h+.0038*Math.sin(2.25*Math.PI*h+.25),dx=x-center;
 const left=bell(dx,-.026-.003*bell(z,.884,.06),.0115)*bell(z,.905,.092);
 const right=bell(dx,.028+.004*bell(z,.922,.06),.0125)*bell(z,.907,.097);
 const innerL=bell(dx,-.0125+.002*h,.0056)*bell(z,.901,.075);
 const innerR=bell(dx,.014+.002*h,.0064)*bell(z,.913,.080);
 const crease=bell(dx,.0004+.0022*Math.sin(3*Math.PI*h),.0049+.002*bell(z,.863,.04))*bell(z,.903,.083);
 // A single narrow face detail layer: subtle height deviations and diffuse pigment.
 const relief=(.0017*left+.0020*right+.0010*innerL+.0012*innerR-.00125*crease)*envelope;
 const coverage=clamp(envelope*(.09+.20*(left+right)+.20*(innerL+innerR)+.32*crease),0,.48);
 const pigment=[.34,.19,.18];
 const visual=clamp((innerL+innerR)*.22+crease*.38,0,.45)*envelope;
 const rgb=color.slice(0,3).map((v,k)=>v*(1-visual)+pigment[k]*visual);
 // Keep the entire micro shell anterior to the underlying base to prevent z-fighting.
 // Recessed appearance is produced by relative depth and pigment, never by burying the shell.
 const offset=Math.max(.00025*envelope,.00068*envelope+relief);
 // Follow the local anterior direction; avoid pushing the shell behind the base.
 const forward=unit([n[0]*.2,-1,n[2]*.16]);
 const target=add(p,mul(forward,offset));
 const binding=influence(nodes);
 const id=X.P.length;
 X.P.push(target);X.N.push(n);X.C.push([...rgb,coverage]);
 X.U.push(uv);X.J.push(binding.joint);X.W.push(binding.weight);
 const tangent=sourceT?unit(sub(t,mul(n,dot(t,n)))):[1,0,0];
 X.T.push([...tangent,1]);
 cache.set(signature,id);return id;
};
const edgeKey=(a,c)=>a<c?a+':'+c:c+':'+a;
const corner=i=>sample([[i,1]],'c'+i);
const mid=(a,c)=>sample([[a,.5],[c,.5]],'m'+edgeKey(a,c));
let selectedFaces=0;
for(let k=0;k<src.indices.length;k+=3){
 const [a,c,d]=src.indices.slice(k,k+3);
 const pos=[a,c,d].map(i=>src.positions[i]);
 const avg=mul(add(add(pos[0],pos[1]),pos[2]),1/3);
 const avgn=unit(mul(add(add(src.normals[a],src.normals[c]),src.normals[d]),1/3));
 if(avg[2]<.804||avg[2]>1.018||Math.abs(avg[0])>.115||avg[1]>.065||avgn[1]>-.14)continue;
 const area=norm(cross(sub(pos[1],pos[0]),sub(pos[2],pos[0])));
 if(area<1e-11)continue;
 selectedFaces++;
 const ia=corner(a),ib=corner(c),ic=corner(d),
       iab=mid(a,c),ibc=mid(c,d),ica=mid(d,a);
 X.I.push(ia,iab,ica,iab,ib,ibc,ica,ibc,ic,iab,ibc,ica);
}
if(selectedFaces<100)throw Error('Source pelvis sampling failed; selected '+selectedFaces+' faces');
let nonzero=0,alphaMax=0,boundaryAlpha=0;
for(let i=0;i<X.P.length;i++){
 const a=X.C[i][3];if(a>.015)nonzero++;
 alphaMax=Math.max(alphaMax,a);
}
if(nonzero<40)throw Error('Detail overlay fully transparent or projection wrong');
const sourceMaterial=g.materials[bodyPrim.material];
const material=JSON.parse(JSON.stringify(sourceMaterial));
material.name='R36HW_V50_LOCAL_GRAPHICAL_DETAIL';
material.alphaMode='BLEND';material.doubleSided=true;
material.pbrMetallicRoughness={...(material.pbrMetallicRoughness||{}),baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.96};
delete material.pbrMetallicRoughness.baseColorTexture;
delete material.normalTexture;delete material.occlusionTexture;
const matId=g.materials.push(material)-1;
const oldPrimitiveCount=mesh.primitives.length;
mesh.primitives.push({attributes:{
 POSITION:b.addAccessor(X.P,'VEC3',5126,34962),
 NORMAL:b.addAccessor(X.N,'VEC3',5126,34962),
 COLOR_0:b.addAccessor(X.C,'VEC4',5126,34962),
 TEXCOORD_0:b.addAccessor(X.U,'VEC2',5126,34962),
 JOINTS_0:b.addAccessor(X.J,'VEC4',5123,34962),
 WEIGHTS_0:b.addAccessor(X.W,'VEC4',5126,34962),
 TANGENT:b.addAccessor(X.T,'VEC4',5126,34962)
 },indices:b.addAccessor(X.I,'SCALAR',5125,34963),material:matId,mode:4,
 extras:{graphicalDetail:true,basePrimitive:5,source:'V48 or V49',feathered:true}});
g.asset.generator='F11 V50 reference-guided graphical detail overlay';
g.extras={...(g.extras||{}),V50:{sourceSHA256:q.sha,rigJoints:63,baseMeshUntouched:true,detailPrimitive:oldPrimitiveCount}};
fs.mkdirSync(path.dirname(output),{recursive:true});
const saved=b.save(output);
const report={version:'V50',sourceSHA256:q.sha,outputSHA256:saved.sha,outputBytes:saved.bytes,
 rigJoints:63,basePrimitiveUnchanged:true,oldPrimitiveCount,addedPrimitives:1,
 overlayVertices:X.P.length,overlayTriangles:X.I.length/3,selectedSourceFaces:selectedFaces,
 visibleAlphaVertices:nonzero,maxVertexAlpha:alphaMax,materialAlphaMode:'BLEND',
 limitations:['Overlapping detail triangles have independently subdivided UV seams','Native S2 BLEND support and sorting unverified','CPU renderer ignores alpha: use 3D viewer to inspect overlay']};
const reportPath=path.resolve(path.dirname(output),'../reports/build.json');
fs.mkdirSync(path.dirname(reportPath),{recursive:true});
fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
