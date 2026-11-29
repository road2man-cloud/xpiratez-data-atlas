#!/usr/bin/env node
'use strict';
/**
 * V48 — pack only live glTF 2.0 accessors and bufferViews from the V47 GLB.
 *
 * V38 -> V44 -> V45 -> V46 -> V47 geometry is preserved BIT FOR BIT.
 * Unlike glb_io.Builder, this writer does not append each prior GLB binary.
 *
 * Usage: node build.cjs input-V47.glb output-V48.glb
 * No python, npm packages or external programs.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {load} = require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [input, output] = process.argv.slice(2);
if (!input || !output) throw Error('node build.cjs V47.glb V48.glb');

const q = load(input);
const g = JSON.parse(JSON.stringify(q.g));
const original = q.g;
if (g.buffers?.length !== 1 || g.buffers[0].uri)
  throw Error('V48 supports exactly one embedded GLB buffer; will not silently rewrite external data');
if (g.meshes?.[0]?.primitives?.[5]?.attributes?.POSITION == null ||
    g.skins?.[0]?.joints?.length !== 63)
  throw Error('Expected V47 F11 skinned base with 63 joints');

// Some compression extensions store offsets outside the ordinary glTF
// accessor/view graph. Fail instead of accidentally dropping their data.
const unsupported = new Set([
  'EXT_meshopt_compression', 'KHR_binary_glTF', 'EXT_structural_metadata',
  'EXT_mesh_features', 'EXT_instance_features'
]);
const risky = (g.extensionsUsed || []).filter(x => unsupported.has(x));
if (risky.length) throw Error('Unsupported packed-buffer extension: ' + risky.join(', '));

const activeAccessors = new Set(), setAccessor = [];
function markAccessor(index, setter, label) {
  if (!Number.isInteger(index) || index < 0 || index >= original.accessors.length)
    throw Error('Invalid accessor ' + index + ' at ' + label);
  activeAccessors.add(index);
  setAccessor.push({index, setter, label});
}
for (const [mi, mesh] of (g.meshes || []).entries()) {
  for (const [pi, p] of mesh.primitives.entries()) {
    for (const [semantic, id] of Object.entries(p.attributes || {}))
      markAccessor(id, next => {p.attributes[semantic] = next;}, 'mesh ' + mi + '/' + pi + ':' + semantic);
    if (p.indices != null)
      markAccessor(p.indices, next => {p.indices = next;}, 'indices ' + mi + '/' + pi);
    for (const [ti, target] of (p.targets || []).entries())
      for (const [semantic, id] of Object.entries(target))
        markAccessor(id, next => {target[semantic] = next;}, 'target ' + mi + '/' + pi + '/' + ti + ':' + semantic);
  }
}
for (const [si, skin] of (g.skins || []).entries())
  if (skin.inverseBindMatrices != null)
    markAccessor(skin.inverseBindMatrices, next => {skin.inverseBindMatrices = next;}, 'skin '+si);
for (const [ai, animation] of (g.animations || []).entries())
  for (const [si, sampler] of (animation.samplers || []).entries()) {
    markAccessor(sampler.input, next => {sampler.input = next;}, 'animation '+ai+'/'+si+' input');
    markAccessor(sampler.output, next => {sampler.output = next;}, 'animation '+ai+'/'+si+' output');
  }
for (const [ni, node] of (g.nodes || []).entries()) {
  const attrs = node.extensions?.EXT_mesh_gpu_instancing?.attributes;
  if (attrs) for (const [semantic,id] of Object.entries(attrs))
    markAccessor(id,next=>{attrs[semantic]=next;},'node '+ni+' instancing '+semantic);
}
if (!activeAccessors.size) throw Error('No live accessors found');

const accessionOrder = [...activeAccessors].sort((a,b)=>a-b);
const oldToNewAccessor = new Map(accessionOrder.map((id,i)=>[id,i]));
for (const item of setAccessor) item.setter(oldToNewAccessor.get(item.index));
g.accessors = accessionOrder.map(id => JSON.parse(JSON.stringify(original.accessors[id])));

// All live raw bufferView references are discovered AFTER orphan accessors are
// removed, covering images, sparse accessor indices/values, and extensions
// with the normal "bufferView" property.
const activeViews = new Set(), setView = [];
function walk(node, visited = new Set()) {
  if (!node || typeof node !== 'object') return;
  if (visited.has(node)) return;
  visited.add(node);
  if (Array.isArray(node)) {for(const item of node)walk(item, visited);return;}
  for (const [key,val] of Object.entries(node)) {
    if (key === 'bufferView' && Number.isInteger(val)) {
      if (val < 0 || val >= original.bufferViews.length)
        throw Error('Invalid bufferView reference ' + val);
      activeViews.add(val);
      setView.push({node,key,old:val});
    } else if (key === 'bufferViews' && Array.isArray(val) && val.every(Number.isInteger)) {
      // Some vendor extensions encode a list of raw views in this field.
      for(let i=0;i<val.length;i++){
        if(val[i]<0||val[i]>=original.bufferViews.length)throw Error('Invalid bufferViews list');
        activeViews.add(val[i]);setView.push({node:val,key:i,old:val[i]});
      }
    } else if (key !== 'bufferViews') walk(val, visited);
  }
}
walk(g);
if (!activeViews.size) throw Error('No live bufferViews found');
const viewOrder = [...activeViews].sort((a,b)=>a-b);
const oldToNewView = new Map(viewOrder.map((id,i)=>[id,i]));
for(const ref of setView)ref.node[ref.key]=oldToNewView.get(ref.old);

// For each live bufferView, copy its RAW bytes unchanged. Preserving the full
// view also preserves interleaved byteStride, buffer offsets inside accessors,
// binary PNG/JPEG and sparse accessor data.
const newViews=[], chunks=[];
let offset=0, copied=0;
const hashes=[];
for (const oldId of viewOrder) {
  const view = original.bufferViews[oldId];
  if (view.buffer !== 0) throw Error('View '+oldId+' refers to unsupported buffer '+view.buffer);
  const begin=view.byteOffset||0, size=view.byteLength||0;
  if (!Number.isSafeInteger(begin)||!Number.isSafeInteger(size)||size<0||begin<0||
      begin+size>q.bin.length) throw Error('View bounds invalid: '+oldId);
  const pad=(4-offset%4)%4;
  if (pad){chunks.push(Buffer.alloc(pad));offset+=pad;}
  const bytes=q.bin.subarray(begin,begin+size);
  const h=crypto.createHash('sha256').update(bytes).digest('hex');
  hashes.push(h);
  const next={...view,buffer:0,byteOffset:offset,byteLength:size};
  chunks.push(bytes);offset+=size;copied+=size;
  newViews.push(next);
}
g.bufferViews=newViews;
const pad=(4-offset%4)%4;
if(pad){chunks.push(Buffer.alloc(pad));offset+=pad;}
const bin=Buffer.concat(chunks,offset);
g.buffers[0].byteLength=bin.length;
g.asset.generator='R36HW F11 V48 live-buffer GLB packer';
g.extras={...(g.extras||{}),V48:{
  sourceV47SHA256:q.sha,
  geometryChanged:false,
  method:'live accessor + bufferView graph, byte-exact payload repack',
  sourceRigJoints:63,
  sourceMainPrimitive:5
}};

// Create a fresh GLB — never reusing Builder(q).parts, which would retain the
// obsolete binary of all previous generations.
const json=Buffer.from(JSON.stringify(g),'utf8');
const jsonPad=Buffer.alloc((4-json.length%4)%4,0x20);
const fileLength=12+8+json.length+jsonPad.length+8+bin.length;
const raw=Buffer.allocUnsafe(fileLength);
raw.write('glTF',0,'ascii');raw.writeUInt32LE(2,4);
raw.writeUInt32LE(fileLength,8);raw.writeUInt32LE(json.length+jsonPad.length,12);
raw.write('JSON',16,'ascii');json.copy(raw,20);jsonPad.copy(raw,20+json.length);
const binChunkPos=20+json.length+jsonPad.length;
raw.writeUInt32LE(bin.length,binChunkPos);raw.write('BIN\0',binChunkPos+4,'binary');
bin.copy(raw,binChunkPos+8);
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,raw);

// Re-open the serialized artifact. Check every referenced byte span (including
// embedded images), without float-rounding numerical vertex attributes.
const saved=load(output);
if(saved.g.accessors.length!==accessionOrder.length ||
   saved.g.bufferViews.length!==viewOrder.length ||
   saved.g.meshes[0].primitives.length!==original.meshes[0].primitives.length ||
   saved.g.skins[0].joints.length!==63)throw Error('Packed GLB structure mismatch');
for (let i=0;i<newViews.length;i++) {
  const v=newViews[i],slice=saved.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);
  const h=crypto.createHash('sha256').update(slice).digest('hex');
  if(h!==hashes[i])throw Error('Payload mismatch for source bufferView '+viewOrder[i]);
}
function primitiveMetrics(doc){
  return doc.meshes.map(mesh=>mesh.primitives.map(p=>({
    mode:p.mode??4,material:p.material,
    count:doc.accessors[p.attributes.POSITION].count,
    triangles:p.indices!=null?doc.accessors[p.indices].count/3:null,
    joints:p.attributes.JOINTS_0!=null?doc.accessors[p.attributes.JOINTS_0].count:null
  })));
}
const before=primitiveMetrics(original),after=primitiveMetrics(saved.g);
if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Primitive semantic metrics changed');
const sourceBytes=q.raw.length;
if(raw.length>=sourceBytes) throw Error('Compaction failed: output is not smaller than V47 input');
const report={
  version:'V48',
  inputV47SHA256:q.sha,outputSHA256:saved.sha,
  originalBytes:sourceBytes,outputBytes:raw.length,
  bytesSaved:sourceBytes-raw.length,
  percentSaved:+((1-raw.length/sourceBytes)*100).toFixed(3),
  originalBinaryBytes:q.bin.length,packedBinaryBytes:bin.length,
  oldAccessorCount:original.accessors.length,liveAccessorCount:g.accessors.length,
  removedAccessors:original.accessors.length-g.accessors.length,
  oldBufferViewCount:original.bufferViews.length,liveBufferViewCount:g.bufferViews.length,
  removedBufferViews:original.bufferViews.length-g.bufferViews.length,
  viewPayloadsCompared:hashes.length,
  payloadBytesCopied:copied,
  sceneCount:(g.scenes||[]).length,primitiveCount:before.reduce((s,x)=>s+x.length,0),
  rigJoints:63,mainPrimitiveTriangles:before[0][5].triangles,
  geometryChanged:false,skinsChanged:false,
  note:'Only unreachable binary/accessors are removed. Every retained bufferView SHA256 matches the original source.'
};
const reportFile=path.resolve(path.dirname(output),'../reports/build.json');
fs.mkdirSync(path.dirname(reportFile),{recursive:true});
fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
