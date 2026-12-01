#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function build(bodyInput,headInput){
 const ids=["f492c6ecd35c882081f37361620d344ec1d15266","1eae92fa12dced89ca1b2d7f9fa625b25f01818a"];
 const clone=x=>JSON.parse(JSON.stringify(x)),align=n=>Math.ceil(n/4)*4;
 function parse(u){
  const d=new DataView(u.buffer,u.byteOffset,u.byteLength),jl=d.getUint32(12,true);
  if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==u.length||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(24+jl,true)!==0x004e4942||d.getUint32(20+jl,true)!==u.length-28-jl)throw Error("Invalid GLB");
  let j="";for(let i=20;i<20+jl;i+=8192)j+=String.fromCharCode(...u.subarray(i,Math.min(i+8192,20+jl)));
  const g=JSON.parse(decodeURIComponent(escape(j)));
  if(g.meshes.length!==1||g.skins.length!==1||g.buffers.length!==1||g.skins[0].joints.length!==63||g.animations?.length||g.extensionsUsed?.length)throw Error("Unexpected source structure");
  return{g,bin:u.subarray(28+jl),maps:{}};
 }
 const B=parse(bodyInput),H=parse(headInput);
 const b=B.g,h=H.g,headNames=["face","hair","eye_white","eye"],suitName="R36HW_V13_OPAQUE_WARM_OCHRE_ATHLETIC_WEAR";
 function name(s,p){return s.g.materials[p.material].name}
 const bodyPrims=b.meshes[0].primitives.filter(p=>["skin",suitName].includes(name(B,p)));
 const headPrims=h.meshes[0].primitives.filter(p=>headNames.includes(name(H,p)));
 if(bodyPrims.length!==2||headPrims.length!==4||b.meshes[0].primitives.length!==6||h.meshes[0].primitives.length!==4||new Set(bodyPrims.map(p=>name(B,p))).size!==2||new Set(headPrims.map(p=>name(H,p))).size!==4)throw Error("Unexpected primitive selection");
 const suit=b.materials[bodyPrims.find(p=>name(B,p)===suitName).material];
 if(suit.alphaMode!=="OPAQUE"||suit.pbrMetallicRoughness.baseColorFactor[3]!==1||suit.pbrMetallicRoughness.baseColorTexture)throw Error("Expected existing opaque garment");
 const jointNames=g=>g.skins[0].joints.map(i=>g.nodes[i].name);
 if(JSON.stringify(jointNames(b))!==JSON.stringify(jointNames(h)))throw Error("Joint order differs");
 function rows(s,i){
  const a=s.g.accessors[i],v=s.g.bufferViews[a.bufferView],d=new DataView(s.bin.buffer,s.bin.byteOffset,s.bin.byteLength);
  const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],z={5121:1,5123:2,5125:4,5126:4}[a.componentType],f={5121:"getUint8",5123:"getUint16",5125:"getUint32",5126:"getFloat32"}[a.componentType];
  if(!n||!z||a.sparse)throw Error("Unsupported accessor");
  return Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,j)=>d[f]((v.byteOffset||0)+(a.byteOffset||0)+i*(v.byteStride||z*n)+j*z,true)));
 }
 const used=new Set;
 for(const p of headPrims){const j=rows(H,p.attributes.JOINTS_0),w=rows(H,p.attributes.WEIGHTS_0);if(j.length!==w.length)throw Error("Joint weight count");j.forEach((a,i)=>a.forEach((k,l)=>{if(w[i][l]>1e-8)used.add(k)}))}
 if(used.size!==1||jointNames(h)[[...used][0]]!=="Head")throw Error("Unexpected head weights");
 function chain(g,index){
  const parents=new Map;g.nodes.forEach((n,i)=>(n.children||[]).forEach(j=>{if(parents.has(j))throw Error("Multiple parents");parents.set(j,i)}));
  const out=[],seen=new Set;
  while(index!==undefined){if(seen.has(index))throw Error("Node cycle");seen.add(index);const n=g.nodes[index];out.push([n.name,n.translation||[0,0,0],n.rotation||[0,0,0,1],n.scale||[1,1,1],n.matrix||null]);index=parents.get(index)}
  return out;
 }
 const meshNode=g=>{const a=g.nodes.map((n,i)=>[n,i]).filter(([n])=>n.mesh!==undefined);if(a.length!==1||a[0][0].mesh!==0||a[0][0].skin!==0)throw Error("Unexpected mesh node");return a[0][1]};
 const sameTransform=(a,c)=>JSON.stringify(a.map(n=>n.slice(1)))===JSON.stringify(c.map(n=>n.slice(1)));
 if(!sameTransform(chain(b,meshNode(b)),chain(h,meshNode(h))))throw Error("Mesh node transforms differ");
 const ib=rows(B,b.skins[0].inverseBindMatrices),ih=rows(H,h.skins[0].inverseBindMatrices);
 for(const k of used){if(JSON.stringify(ib[k])!==JSON.stringify(ih[k])||JSON.stringify(chain(b,b.skins[0].joints[k]))!==JSON.stringify(chain(h,h.skins[0].joints[k])))throw Error("Used joint bind or ancestor transforms differ")}
 const o={asset:{version:"2.0",generator:"XPZ3D F11 shared-head clothed assembly"},scene:b.scene??0,scenes:clone(b.scenes),nodes:clone(b.nodes),skins:clone(b.skins),meshes:[{name:"F11_V25_V78_CLOTHED",primitives:[]}],materials:[],textures:[],images:[],samplers:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],extras:{F11SharedAssembly:{bodyGitBlob:ids[0],headGitBlob:ids[1],scope:"opaque clothed full character; common head; no animation",bodyGeometry:"V25 unchanged",headGeometry:"V78 unchanged"}}};
 const parts=[];let size=0;
 function remap(s,k,i,fn){const m=s.maps[k]??(s.maps[k]=new Map());if(m.has(i))return m.get(i);if(!s.g[k]?.[i])throw Error("Invalid "+k);const v=fn(clone(s.g[k][i])),n=o[k].length;o[k].push(v);m.set(i,n);return n}
 function view(s,i){return remap(s,"bufferViews",i,v=>{if(v.buffer!==0||v.extensions)throw Error("Unsupported view");const start=v.byteOffset||0,end=start+v.byteLength;if(start<0||end>s.bin.length)throw Error("View bounds");size=align(size);parts.push({offset:size,data:s.bin.subarray(start,end)});v.byteOffset=size;size+=v.byteLength;return v})}
 function acc(s,i){return remap(s,"accessors",i,a=>{if(a.sparse||a.bufferView===undefined||a.extensions)throw Error("Unsupported accessor");a.bufferView=view(s,a.bufferView);return a})}
 function tex(s,i){return remap(s,"textures",i,t=>{if(t.extensions||t.source===undefined)throw Error("Unsupported texture");t.source=remap(s,"images",t.source,a=>{if(a.uri||a.bufferView===undefined||a.extensions)throw Error("Unsupported image");a.bufferView=view(s,a.bufferView);return a});if(t.sampler!==undefined)t.sampler=remap(s,"samplers",t.sampler,x=>x);return t})}
 const faceColor=h.materials.find(m=>m.name==="face").pbrMetallicRoughness.baseColorFactor;
 const garmentColor=[0.055,0.14,0.24,1];
 function mat(s,i){return remap(s,"materials",i,m=>{if(m.extensions)throw Error("Unsupported material");for(const t of [m.pbrMetallicRoughness?.baseColorTexture,m.pbrMetallicRoughness?.metallicRoughnessTexture,m.normalTexture,m.occlusionTexture,m.emissiveTexture])if(t){if(t.extensions)throw Error("Unsupported texture transform");t.index=tex(s,t.index)}
  if(s===B&&m.name==="skin")m.pbrMetallicRoughness.baseColorFactor=[...faceColor];
  if(s===B&&m.name===suitName){m.name="F11_OPAQUE_SLATE_BLUE_TRAINING_WEAR";m.pbrMetallicRoughness.baseColorFactor=[...garmentColor];m.alphaMode="OPAQUE"}
  return m})}
 for(const [s,ps] of [[H,headPrims],[B,bodyPrims]])for(const p of ps){if(p.targets||p.extensions||p.mode!==undefined&&p.mode!==4)throw Error("Unsupported primitive");o.meshes[0].primitives.push({attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,acc(s,v)])),indices:acc(s,p.indices),material:mat(s,p.material),mode:4})}
 o.skins[0].inverseBindMatrices=acc(B,b.skins[0].inverseBindMatrices);o.nodes[meshNode(b)].name="F11_V25_V78_CLOTHED";
 const counts=o.meshes[0].primitives.map(p=>({material:o.materials[p.material].name,triangles:o.accessors[p.indices].count/3,vertices:o.accessors[p.attributes.POSITION].count}));
 const triangles=counts.reduce((s,p)=>s+p.triangles,0),vertices=counts.reduce((s,p)=>s+p.vertices,0);
 if(triangles!==2448||vertices!==1719)throw Error("Unexpected combined topology");
 const packed=new Uint8Array(align(size));for(const c of parts)packed.set(c.data,c.offset);
 for(const c of parts)for(let i=0;i<c.data.length;i++)if(c.data[i]!==packed[c.offset+i])throw Error("Binary copy mismatch");
 o.buffers[0].byteLength=packed.length;
 const s=unescape(encodeURIComponent(JSON.stringify(o))),l=align(s.length),file=new Uint8Array(28+l+packed.length),fd=new DataView(file.buffer);
 for(const [i,v] of [[0,0x46546c67],[4,2],[8,file.length],[12,l],[16,0x4e4f534a],[20+l,packed.length],[24+l,0x004e4942]])fd.setUint32(i,v,true);
 file.fill(32,20,20+l);for(let i=0;i<s.length;i++)file[20+i]=s.charCodeAt(i);file.set(packed,28+l);
 return {file,report:{bodyGitBlob:ids[0],headGitBlob:ids[1],triangles,vertices,joints:63,skins:1,animations:0,bytes:file.length,counts,headWeightedJoints:[...used].map(k=>jointNames(h)[k]),headBindAndAncestorTransformsIdentical:true,meshNodeTransformsIdentical:true,retainedBufferViewsByteIdentical:true,garmentMaterial:"F11_OPAQUE_SLATE_BLUE_TRAINING_WEAR",garmentColorLinear:garmentColor,skinColorLinear:faceColor,geometryEdited:false,triangleBudget2100Met:false,renderTested:false,s2ImportTested:false,neckSeamWelded:false}};
}
if(require.main===module){const [body,head,output,report]=process.argv.slice(2);if(!body||!head||!output||!report)throw Error('Usage: node assemble-clothed-f11.cjs body.glb head.glb output.glb report.json');const inputs=[body,head].map(f=>fs.readFileSync(f)),expected=["f492c6ecd35c882081f37361620d344ec1d15266","1eae92fa12dced89ca1b2d7f9fa625b25f01818a"];inputs.forEach((x,i)=>{const sha=crypto.createHash('sha1').update('blob '+x.length+'\0').update(x).digest('hex');if(sha!==expected[i])throw Error('Unexpected input '+i)});const r=build(...inputs);for(const f of [output,report])fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(output,r.file);fs.writeFileSync(report,JSON.stringify(r.report,null,2)+'\n')}
module.exports={build};
