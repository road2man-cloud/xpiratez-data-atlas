#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {main}=require('../../r36hw-v42-continuous-anatomy-20261130/source/render.cjs');
const [file,dir]=process.argv.slice(2);
if(!file||!dir)throw Error('usage: node render.cjs V51.glb captures/');
main(file,dir);
const rp=path.join(dir,'render.json'),report=JSON.parse(fs.readFileSync(rp,'utf8'));
for(const item of report.images){
 const next=item.file.replace(/^V42_/,'V51_');
 fs.renameSync(path.join(dir,item.file),path.join(dir,next));
 item.file=next;
}
report.version='V51';report.renderer='Actual V51 GLB CPU shaded bind pose (no alpha blending / not native S2)';
fs.writeFileSync(rp,JSON.stringify(report,null,2)+'\n');
console.log(report.images.map(x=>x.file).join(', '));
