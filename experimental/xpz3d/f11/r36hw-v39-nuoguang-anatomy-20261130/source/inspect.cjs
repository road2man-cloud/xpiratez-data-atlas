#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {load,extract}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const [nudeFile,suitFile,outFile]=process.argv.slice(2);
if(!outFile)throw Error('inspect.cjs N21.glb V38.glb report.json');
const files=[load(nudeFile),load(suitFile)];
const targets=[{name:'left-breast',x:-.16,z:1.35},{name:'right-breast',x:.16,z:1.35},{name:'center-pelvis',x:0,z:.88},{name:'lower-center',x:0,z:.82}];
const report={version:'V39 anatomy preparation',models:[]};
for(let modelIndex=0;modelIndex<files.length;modelIndex++){
 const q=files[modelIndex],g=q.g;
 const m={label:modelIndex?'V38 current suit':'N21 bare body',sha256:q.sha,materials:g.materials.map((x,i)=>({id:i,name:x.name,alpha:x.alphaMode,baseColor:x.pbrMetallicRoughness?.baseColorFactor})),skinJoints:g.skins?.[0]?.joints?.length,meshCount:g.meshes.length,primitives:[]};
 for(let pi=0;pi<g.meshes[0].primitives.length;pi++){
  const p=g.meshes[0].primitives[pi],v=extract(q,0,pi);
  const bounds=[0,1,2].map(a=>[Math.min(...v.positions.map(x=>x[a])),Math.max(...v.positions.map(x=>x[a]))]);
  const reg={id:pi,material:p.material,attributes:Object.keys(p.attributes),vertices:v.positions.length,triangles:v.indices.length/3,bounds:[...bounds],targets:{}};
  for(const t of targets){
   const samples=v.positions.map((x,i)=>({id:i,x,y:x[1],n:v.normals[i],dist:Math.hypot((x[0]-t.x)*1.0,(x[2]-t.z)*1.0),frontY:x[1]}));
   const relevant=samples.filter(x=>x.dist<.085);
   relevant.sort((a,b)=>a.frontY-b.frontY);
   const front=relevant.slice(0,15);
   const nearest=[...samples].sort((a,b)=>a.dist-b.dist).slice(0,8);
   reg.targets[t.name]={relevant:relevant.length,negativeNormalY:relevant.filter(x=>x.n[1]<-.2).length,positiveNormalY:relevant.filter(x=>x.n[1]>.2).length,
    front:front.map(o=>({id:o.id,y:+o.y.toFixed(4),normalY:+o.n[1].toFixed(3),dist:+o.dist.toFixed(4)})),
    nearest:nearest.map(o=>({id:o.id,y:+o.y.toFixed(4),normalY:+o.n[1].toFixed(3),dist:+o.dist.toFixed(4)}))};
  }
  m.primitives.push(reg);
 }
 report.models.push(m);
}
fs.mkdirSync(path.dirname(outFile),{recursive:true});
fs.writeFileSync(outFile,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({models:report.models.map(m=>({label:m.label,skinJoints:m.skinJoints,primitives:m.primitives.map(p=>({id:p.id,material:p.material,vertices:p.vertices,triangles:p.triangles,bounds:p.bounds,breastNearby:p.targets['left-breast'].relevant,pelvisNearby:p.targets['center-pelvis'].relevant}))}))},null,2));
