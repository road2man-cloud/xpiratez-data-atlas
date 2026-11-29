#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {main}=require('../../r36hw-v42-continuous-anatomy-20261130/source/render.cjs');
const [glb,out]=process.argv.slice(2);if(!glb||!out)throw Error('node render.cjs V49.glb captures/');
main(glb,out);
const rp=path.join(out,'render.json'),data=JSON.parse(fs.readFileSync(rp,'utf8'));
for(const a of data.images){const name=a.file.replace(/^V42_/,'V49_');fs.renameSync(path.join(out,a.file),path.join(out,name));a.file=name;}
data.version='V49';data.renderer='V49 actual GLB CPU bind-pose renderer; not native S2';
fs.writeFileSync(rp,JSON.stringify(data,null,2)+'\n');
console.log(data.images.map(x=>x.file).join(', '));
