#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {main}=require('../../r36hw-v42-continuous-anatomy-20261130/source/render.cjs');
const [input,dir]=process.argv.slice(2);
if(!input||!dir)throw Error('usage: node render.cjs model.glb captures/');
main(input,dir);
const p=path.join(dir,'render.json'),r=JSON.parse(fs.readFileSync(p,'utf8'));
for(const item of r.images){
 const to=item.file.replace(/^V42_/,'V66_');
 fs.renameSync(path.join(dir,item.file),path.join(dir,to));item.file=to;
}
r.version='V66';r.renderer='Actual V66 GLB CPU static bind-pose shading, not S2 runtime';
fs.writeFileSync(p,JSON.stringify(r,null,2)+'\n');
