#!/usr/bin/env node
'use strict';
function build(u){
 const d=new DataView(u.buffer,u.byteOffset,u.byteLength),l=d.getUint32(12,true);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==u.length||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(24+l,true)!==0x004e4942||d.getUint32(20+l,true)!==u.length-28-l)throw Error('Invalid GLB');
 const str=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return decodeURIComponent(escape(s))},g=JSON.parse(str(u.subarray(20,20+l))),bin=u.subarray(28+l),clone=x=>JSON.parse(JSON.stringify(x)),align=n=>Math.ceil(n/4)*4;
 if(g.meshes.length!==1||g.skins.length!==1||g.skins[0].joints.length!==63||!g.extras?.V78||g.animations?.length)throw Error('Expected V78');
 const names=['face','hair','eye_white','eye'],ps=g.meshes[0].primitives.filter(p=>names.includes(g.materials[p.material].name));
 if(ps.length!==4||new Set(ps.map(p=>g.materials[p.material].name)).size!==4)throw Error('Head primitives mismatch');
 const o={asset:{version:'2.0',generator:'XPZ3D F11 shared head V78'},scene:g.scene??0,scenes:clone(g.scenes),nodes:clone(g.nodes),skins:clone(g.skins),meshes:[{name:'F11_SHARED_HEAD_V78',primitives:[]}],materials:[],textures:[],images:[],samplers:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],extras:{scope:'head only; no body or animation',source:'R36HW F11 V78'}};
 const maps={},parts=[];let size=0;
 function remap(k,i,fn){const m=maps[k]??(maps[k]=new Map());if(m.has(i))return m.get(i);if(!g[k]?.[i])throw Error('Invalid '+k);const v=fn(clone(g[k][i])),n=o[k].length;o[k].push(v);m.set(i,n);return n}
 function view(i){return remap('bufferViews',i,v=>{if(v.buffer!==0||v.extensions)throw Error('Unsupported view');const a=v.byteOffset||0,b=a+v.byteLength;if(a<0||b>bin.length)throw Error('Out of range');size=align(size);parts.push([size,bin.subarray(a,b)]);v.byteOffset=size;size+=v.byteLength;return v})}
 function acc(i){return remap('accessors',i,a=>{if(a.sparse||a.bufferView===undefined||a.extensions)throw Error('Unsupported accessor');a.bufferView=view(a.bufferView);return a})}
 function tex(i){return remap('textures',i,t=>{if(t.extensions||t.source===undefined)throw Error('Unsupported texture');t.source=remap('images',t.source,a=>{if(a.uri||a.bufferView===undefined||a.extensions)throw Error('Unsupported image');a.bufferView=view(a.bufferView);return a});if(t.sampler!==undefined)t.sampler=remap('samplers',t.sampler,x=>x);return t})}
 function mat(i){return remap('materials',i,m=>{if(m.extensions)throw Error('Unsupported material');for(const t of [m.pbrMetallicRoughness?.baseColorTexture,m.pbrMetallicRoughness?.metallicRoughnessTexture,m.normalTexture,m.occlusionTexture,m.emissiveTexture])if(t){if(t.extensions)throw Error('Unsupported texture extension');t.index=tex(t.index)}return m})}
 for(const p of ps){if(p.targets||p.extensions||p.mode!==undefined&&p.mode!==4)throw Error('Unsupported primitive');o.meshes[0].primitives.push({attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,acc(v)])),indices:acc(p.indices),material:mat(p.material),mode:4})}
 for(const s of o.skins)if(s.inverseBindMatrices!==undefined)s.inverseBindMatrices=acc(s.inverseBindMatrices);
 for(const n of o.nodes)if(n.mesh!==undefined){if(n.mesh!==0||n.skin!==0)throw Error('Unexpected mesh');n.name='F11_SHARED_HEAD_V78'}
 const triangles=o.meshes[0].primitives.reduce((n,p)=>n+o.accessors[p.indices].count/3,0),vertices=o.meshes[0].primitives.reduce((n,p)=>n+o.accessors[p.attributes.POSITION].count,0);
 if(triangles!==190||vertices!==146)throw Error('Unexpected topology');
 const b=new Uint8Array(align(size));for(const [offset,data] of parts)b.set(data,offset);o.buffers[0].byteLength=b.length;
 const j=unescape(encodeURIComponent(JSON.stringify(o))),n=align(j.length),f=new Uint8Array(28+n+b.length),fd=new DataView(f.buffer);fd.setUint32(0,0x46546c67,true);fd.setUint32(4,2,true);fd.setUint32(8,f.length,true);fd.setUint32(12,n,true);fd.setUint32(16,0x4e4f534a,true);f.fill(32,20,20+n);for(let i=0;i<j.length;i++)f[20+i]=j.charCodeAt(i);fd.setUint32(20+n,b.length,true);fd.setUint32(24+n,0x004e4942,true);f.set(b,28+n);
 return {file:f,report:{triangles,vertices,joints:63,animations:0,bytes:f.length,materials:o.materials.map(m=>m.name),bodyPrimitives:0,retainedViews:o.bufferViews.length,engineImportTested:false}};
}
if(require.main===module){const fs=require('node:fs'),path=require('node:path');const [input,output,report]=process.argv.slice(2);if(!input||!output||!report)throw Error('Usage: node extract-shared-head.cjs input.glb output.glb report.json');const u=fs.readFileSync(input);const sha=require('node:crypto').createHash('sha1').update('blob '+u.length+'\0').update(u).digest('hex');if(sha!=='b74e9a6ad0ff436337333b07595967eefab26e94')throw Error('Unexpected source blob');const r=build(u);for(const f of [output,report])fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(output,r.file);fs.writeFileSync(report,JSON.stringify({sourceGitBlob:sha,...r.report},null,2)+'\n');}
module.exports={build};
