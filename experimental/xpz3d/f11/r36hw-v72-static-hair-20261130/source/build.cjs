#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
function buildV72(input){
 const dv=new DataView(input.buffer,input.byteOffset,input.byteLength),jl=dv.getUint32(12,true);
 if(dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==input.length||dv.getUint32(16,true)!==0x4e4f534a||dv.getUint32(24+jl,true)!==0x004e4942)throw Error("Invalid GLB");
 let raw="";for(let i=20;i<20+jl;i+=8192)raw+=String.fromCharCode(...input.subarray(i,Math.min(i+8192,20+jl)));
 const g=JSON.parse(decodeURIComponent(escape(raw))),bin=input.slice(28+jl,28+jl+dv.getUint32(20+jl,true));
 const mesh=g.meshes[0],hp=mesh.primitives[1],mat=g.materials[hp.material],sampler=g.samplers[g.textures[mat.pbrMetallicRoughness.baseColorTexture.index].sampler];
 if(g.meshes.length!==1||mesh.primitives.length!==6||g.skins[0].joints.length!==63||g.animations?.length||g.buffers.length!==1||g.buffers[0].byteLength!==bin.length||mat.name!=="hair"||!mat.doubleSided||sampler.wrapS!==10497)throw Error("Unexpected V69 static hair configuration");
 const originalRig=JSON.stringify([g.nodes,g.skins,g.materials,g.textures,g.images,g.samplers,mesh.primitives.filter((_,i)=>i!==1)]);
 const colsBy={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},sizes={5121:1,5123:2,5125:4,5126:4},getter={5121:"getUint8",5123:"getUint16",5125:"getUint32",5126:"getFloat32"};
 function vals(id){const a=g.accessors[id],v=g.bufferViews[a.bufferView],c=colsBy[a.type],size=sizes[a.componentType],stride=v.byteStride||c*size,off=(v.byteOffset||0)+(a.byteOffset||0),d=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);if(!size||!c||a.sparse)throw Error("Unsupported accessor "+id);return Array.from({length:a.count},(_,i)=>Array.from({length:c},(_,k)=>d[getter[a.componentType]](off+i*stride+k*size,true)))}
 const attrs=Object.fromEntries(Object.entries(hp.attributes).map(([name,id])=>[name,vals(id)])),I=vals(hp.indices).flat(),P=attrs.POSITION,N=attrs.NORMAL,U=attrs.TEXCOORD_0;
 if(P.length!==40||I.length!==171)throw Error("Unexpected hair geometry");
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const faceN=ids=>cross(sub(P[ids[1]],P[ids[0]]),sub(P[ids[2]],P[ids[0]]));
 const key=ids=>ids.slice().sort((a,b)=>a-b).join(":");
 const tri=Array.from({length:I.length/3},(_,i)=>I.slice(i*3,i*3+3)),groups=new Map();
 tri.forEach((ids,i)=>{const k=key(ids),rows=groups.get(k)||[];rows.push({i,ids});groups.set(k,rows)});
 const dups=[...groups.values()].filter(x=>x.length>1);
 if(dups.length!==6||dups.some(a=>a.length!==2||dot(unit(faceN(a[0].ids)),unit(faceN(a[1].ids)))>-.999999))throw Error("Unexpected duplicate face pattern");
 const baseFaces=[...groups.values()].map(rows=>({ids:rows[0].ids.slice(),oldFace:rows[0].i,duplicate:rows.length===2}));
 const ribbons=baseFaces.filter(x=>x.duplicate),components=[],unvisited=new Set(ribbons);
 while(unvisited.size){const seed=unvisited.values().next().value,component=[seed];unvisited.delete(seed);for(let i=0;i<component.length;i++)for(const f of [...unvisited])if(f.ids.some(v=>component[i].ids.includes(v))){component.push(f);unvisited.delete(f)}components.push(component)}
 if(components.length!==3||components.some(a=>a.length!==2))throw Error("Unexpected ribbon topology");
 const edgeDirection=(ids,a,b)=>{for(let i=0;i<3;i++){if(ids[i]===a&&ids[(i+1)%3]===b)return 1;if(ids[i]===b&&ids[(i+1)%3]===a)return -1}return 0};
 const reverse=ids=>[ids[0],ids[2],ids[1]];
 const corrected=[];
 for(const comp of components){
  const shared=comp[0].ids.filter(v=>comp[1].ids.includes(v));
  if(shared.length!==2)throw Error("Invalid ribbon adjacency");
  if(edgeDirection(comp[0].ids,...shared)===edgeDirection(comp[1].ids,...shared))comp[1].ids=reverse(comp[1].ids);
  let score=0;for(const f of comp){const n=unit(faceN(f.ids));for(const v of f.ids)score+=dot(n,N[v]);}
  if(score<0)for(const f of comp)f.ids=reverse(f.ids);
  const ids=[...new Set(comp.flatMap(f=>f.ids))],normals=new Map(ids.map(i=>[i,[0,0,0]]));
  for(const f of comp){const n=unit(faceN(f.ids));for(const i of f.ids)normals.set(i,add(normals.get(i),n));}
  for(const i of ids){if(len(normals.get(i))<1e-8)throw Error("Cancelled ribbon normal");N[i]=unit(normals.get(i));corrected.push(i)}
 }
 const oldVertexCount=P.length,originalU=U.map(u=>u.slice()),duplicateVertices=new Map(),seams=[];
 function newIndex(i,shift){if(!shift)return i;const k=i+":"+shift;if(duplicateVertices.has(k))return duplicateVertices.get(k);const id=P.length;for(const [name,rows] of Object.entries(attrs)){const row=rows[i].slice();if(name==="TEXCOORD_0")row[0]+=shift;rows.push(row)}duplicateVertices.set(k,id);return id}
 const span=values=>Math.max(...values)-Math.min(...values);
 for(const f of baseFaces){
  if(f.duplicate)continue;
  const us=f.ids.map(i=>U[i][0]),before=span(us);
  if(before<=.5)continue;
  const shifts=us.map(u=>u<.5?1:0),after=span(us.map((u,k)=>u+shifts[k]));
  if(after>=before||after>.5)continue;
  const ids=f.ids.slice();f.ids=f.ids.map((v,k)=>newIndex(v,shifts[k]));
  seams.push({oldFace:f.oldFace,oldIndices:ids,newIndices:f.ids.slice(),uSpanBefore:before,uSpanAfter:after});
 }
 const outI=baseFaces.flatMap(x=>x.ids);
 if(outI.length!==153||seams.length===0||P.length<=oldVertexCount)throw Error("No productive hair changes");
 const posKey=p=>p.map(v=>Math.round(v*1e7)).join(":");
 function topology(indices,positions,weld=false){
  const e=new Map(),faces=new Set();let duplicate=0,degenerate=0,winding=0;
  for(let i=0;i<indices.length;i+=3){const q=indices.slice(i,i+3),ids=q.map(v=>weld?posKey(positions[v]):String(v));if(new Set(ids).size<3||len(cross(sub(positions[q[1]],positions[q[0]]),sub(positions[q[2]],positions[q[0]])))<1e-10)degenerate++;const f=ids.slice().sort().join("|");if(faces.has(f))duplicate++;faces.add(f);
   for(let k=0;k<3;k++){const a=ids[k],b=ids[(k+1)%3],key=[a,b].sort().join("|");const row=e.get(key)||[];row.push(a<b?1:-1);e.set(key,row);}
  }
  for(const a of e.values())if(a.length===2&&a[0]===a[1])winding++;
  return {triangles:indices.length/3,duplicateFaces:duplicate,nonManifoldEdges:[...e.values()].filter(a=>a.length>2).length,boundaryEdges:[...e.values()].filter(a=>a.length===1).length,windingConflicts:winding,degenerateFaces:degenerate};
 }
 const beforeTopology=topology(I,P,true),afterTopology=topology(outI,P,true);
 if(afterTopology.duplicateFaces||afterTopology.nonManifoldEdges||afterTopology.degenerateFaces||afterTopology.windingConflicts)throw Error("Hair repair incomplete "+JSON.stringify(afterTopology));
 // Keep the surface exactly the same: the set of geometric triangles must
 // match despite deduplication, winding normalization and seam vertex splits.
 const geometrySet=idx=>[...new Set(Array.from({length:idx.length/3},(_,i)=>idx.slice(3*i,3*i+3).map(v=>posKey(P[v])).sort().join("|")))].sort();
 if(JSON.stringify(geometrySet(I))!==JSON.stringify(geometrySet(outI)))throw Error("Hair silhouette geometry changed");
 for(const [k,i] of duplicateVertices){const old=Number(k.split(":")[0]);for(const name of Object.keys(attrs))if(name!=="TEXCOORD_0"&&JSON.stringify(attrs[name][i])!==JSON.stringify(attrs[name][old]))throw Error("Seam duplicate attribute mismatch")}
 const blocks=[bin];let offset=bin.length;
 function append(rows,type,component,target,bounds=false){
  const c=colsBy[type],size=sizes[component],bytes=new Uint8Array(rows.length*c*size),d=new DataView(bytes.buffer),setter={5123:"setUint16",5125:"setUint32",5126:"setFloat32",5121:"setUint8"}[component];
  for(let i=0;i<rows.length;i++)for(let j=0;j<c;j++)d[setter]((i*c+j)*size,rows[i][j],true);
  const aligned=(offset+3)&~3;if(aligned>offset){blocks.push(new Uint8Array(aligned-offset));offset=aligned}
  const idv=g.bufferViews.length;g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});blocks.push(bytes);offset+=bytes.length;
  const a={bufferView:idv,componentType:component,count:rows.length,type};
  if(bounds){a.min=Array.from({length:c},(_,k)=>Math.min(...rows.map(r=>Math.fround(r[k]))));a.max=Array.from({length:c},(_,k)=>Math.max(...rows.map(r=>Math.fround(r[k]))))}
  const id=g.accessors.length;g.accessors.push(a);return id;
 }
 for(const name of Object.keys(hp.attributes)){const orig=g.accessors[hp.attributes[name]];hp.attributes[name]=append(attrs[name],orig.type,orig.componentType,34962,name==="POSITION"||name==="NORMAL")}
 hp.indices=append(outI.map(v=>[v]),"SCALAR",5123,34963);
 hp.extras={...(hp.extras||{}),ranges:[{name:"Scalp and fringe",startTriangle:0,triangles:45},...components.map((_,i)=>({name:"Two-sided ribbon "+(i+1),startTriangle:45+2*i,triangles:2}))],v72HairRepair:true};
 if(JSON.stringify([g.nodes,g.skins,g.materials,g.textures,g.images,g.samplers,mesh.primitives.filter((_,i)=>i!==1)])!==originalRig)throw Error("Protected mesh or rig changed");
 const triangles=mesh.primitives.reduce((s,p)=>s+g.accessors[p.indices].count/3,0),vertices=mesh.primitives.reduce((s,p)=>s+g.accessors[p.attributes.POSITION].count,0);
 if(triangles!==2092||triangles>2100)throw Error("Invalid final triangle budget");
 // GLB BIN chunk must be four-byte aligned even for 16-bit index arrays.
 const aligned=(offset+3)&~3;if(aligned>offset){blocks.push(new Uint8Array(aligned-offset));offset=aligned}
 g.buffers[0].byteLength=offset;
 g.extras={...(g.extras||{}),V72:{sourceV69GitBlob:"f7006628c443c52fab68ade6b3cf446d93c152f7",triangles,vertices,joints:63,animationCount:0,scope:"hair only",nativeS2Validated:false}};
 const js=unescape(encodeURIComponent(JSON.stringify(g))),jp=(js.length+3)&~3,total=28+jp+offset,output=new Uint8Array(total),ov=new DataView(output.buffer);
 ov.setUint32(0,0x46546c67,true);ov.setUint32(4,2,true);ov.setUint32(8,total,true);ov.setUint32(12,jp,true);ov.setUint32(16,0x4e4f534a,true);output.fill(32,20,20+jp);
 for(let i=0;i<js.length;i++)output[20+i]=js.charCodeAt(i);ov.setUint32(20+jp,offset,true);ov.setUint32(24+jp,0x004e4942,true);let at=28+jp;for(const b of blocks){output.set(b,at);at+=b.length}
 for(let i=0;i<bin.length;i++)if(output[28+jp+i]!==bin[i])throw Error("Original BIN data changed");
 return {output,report:{version:"V72",sourceV69GitBlob:"f7006628c443c52fab68ade6b3cf446d93c152f7",bytes:total,triangles,triangleLimit:2100,remainingTriangles:2100-triangles,vertices,joints:63,animationCount:0,hair:{verticesBefore:oldVertexCount,verticesAfter:P.length,removedBackfaces:6,correctedRibbonNormals:corrected.length,seamDuplicatedVertices:duplicateVertices.size,correctedUVFaces:seams.length,beforeTopology,afterTopology,seams,geometryTriangleSetUnchanged:true},unchanged:["all five other primitives","joint hierarchy","inverse bind matrices","materials and textures","original BIN payload","hair geometric surface"],limitations:["No animation is embedded; S2 owns movement.","UV wrapping is repaired for hair texture's existing REPEAT sampler; appearance in native S2 is not yet checked.","Hair remains an open surface with legitimate boundary edges; no attempt to make it watertight.","GLB retains superseded hair accessor bytes for provenance; not a size-optimization pass."]}};
}
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('node build.cjs V69.glb V72.glb');const r=buildV72(fs.readFileSync(input));fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,r.output);console.log(JSON.stringify(r.report,null,2));
