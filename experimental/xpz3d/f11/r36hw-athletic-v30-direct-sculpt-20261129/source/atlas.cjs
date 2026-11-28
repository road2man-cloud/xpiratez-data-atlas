#!/usr/bin/env node
'use strict';
// Export the actual V28 clothing mesh vertices for direct, per-vertex authored sculpting.
const fs=require('node:fs'),path=require('node:path');
const {load,extract}=require('../../r36kz-chest-center-shape-20261128/source/glb_io.cjs');
const file=process.argv[2],dest=process.argv[3];if(!dest)throw Error('usage: node atlas.cjs V28.glb ATLAS.json');
const g=load(file),mesh=g.g.meshes[0];
const k=mesh.primitives.findIndex(p=>p.material===18);
if(k<0)throw Error('material 18 missing');
const cloth=extract(g,0,k);
const P=cloth.positions,N=cloth.normals,I=cloth.indices;
const region=P.map((p,i)=>({i,p,n:N[i]})).filter(x=>Math.abs(x.p[0])<.13&&x.p[2]>.70&&x.p[2]<1.01);
const faceIds=I.reduce((a,_,i)=>{if(i%3===0){const tri=I.slice(i,i+3);if(tri.every(id=>Math.abs(P[id][0])<.16&&P[id][2]>.69&&P[id][2]<1.02))a.push(tri);}return a;},[]);
const q={model:'V28',totalVertices:P.length,material:18,regionCount:region.length,vertices:region.map(v=>({id:v.i,p:v.p.map(x=>+x.toFixed(6)),n:v.n.map(x=>+x.toFixed(5))})),faces:faceIds};
fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(q)+'\n');
console.log(JSON.stringify({regionCount:region.length,faces:faceIds.length,output:dest}));
