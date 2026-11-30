// Public navigation, assets and no-save/no-training-DB regression gate.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../public');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const home=read('index.html');
const expected=['starting','captains','soldiers','crafts','craft-weapons','facilities','armors','items','research','manufacture','events','forces','weapons','reference'];
const nav=[...home.matchAll(/<a\s+href="\.\/([a-z-]+)\/(?:\?[^\"]*)?"/g)].map(m=>m[1]);
assert.deepEqual([...new Set(nav)].sort(),[...expected,'search'].sort());
assert.equal(home.split('class="card" href="./soldiers/').length-1,1);
assert(!home.includes('href="./trainings/'),'Retired training DB entrance must not return');
const redirect=read('soldiers/index.html'),retired=read('trainings/index.html'),modern=read('soldiers/modern/index.html');
assert(redirect.includes('location.replace(target.href)'));
assert(retired.includes('location.replace(target.href)')&&!retired.includes('id="trainingTable"'));
assert(modern.includes('id="originTable"')&&modern.includes('id="metric"')&&modern.includes('id="routeStatus"'));
assert.equal((modern.match(/<table\b/g)||[]).length,1,'Soldier DB must have one comparison table');
assert(modern.includes('value="combined"')&&modern.includes('value="complete"')&&modern.includes('value="conditional"'));
for(const removed of ['catalogMetric','originDetails','allOriginCapFrontier','integratedCaps','chortTarget','researchReference'])assert(!modern.includes('id="'+removed+'"'),'Retired soldier panel: '+removed);
assert(!modern.includes('id="legacyMaximaArchive"')&&!modern.includes('id="maximaTable"'));
assert(!modern.includes('type="file"')&&!modern.includes('modernSaveFile')&&!modern.includes('transformationPlanner'));
assert(!fs.existsSync(path.join(root,'soldiers/app.js'))&&!fs.existsSync(path.join(root,'trainings/app-2.1.js')));
const modernApp=read('soldiers/modern/comparison-main.js');
assert(modern.includes('src="comparison-main.js?')&&modernApp.includes('mountRouteTable')&&modernApp.includes('loadOriginRows'));
assert(read('branch-soldier-atlas-career.js').includes('repairLogicalResearchRoute'));
assert(!modernApp.includes('initModernSaveControls'));
assert(!modernApp.includes('../../items/#item=')&&!modernApp.includes('function dbLink('));
const errors=[];let linkCount=0,jsCount=0;
const pages=['index.html',...expected.map(x=>x+'/index.html'),'soldiers/modern/index.html','trainings/index.html','career/index.html'];
const readerPages=['index.html',...expected.filter(x=>x!=='soldiers').map(x=>x+'/index.html'),'soldiers/modern/index.html'];
for(const file of readerPages){
  const html=read(file);
  const prefix=file==='index.html'?'':file==='soldiers/modern/index.html'?'../../':'../';
  assert(html.includes(prefix+'atlas-reader-guide.css'),file+' missing shared readable typography');
  if(file!=='soldiers/modern/index.html')assert(html.includes(prefix+'atlas-reader-guide.js'),file+' missing purpose-based categories');
}
assert(read('atlas-reader-guide.js').includes('출생 방법 → 준비물 → 연구·이벤트 조건'));
assert(read('soldiers/modern/acquisition-condition-tree.js').includes('guide-technical-evidence'));
execFileSync(process.execPath,['--check',path.join(root,'atlas-reader-guide.js')],{stdio:'pipe'});
const selectors={starting:'cards',captains:'matrixTable',soldiers:'originTable',crafts:'craftTable','craft-weapons':'weaponTable',facilities:'facilityTable',armors:'armorTable',items:'tbody',research:'tbody',manufacture:'manufactureTable',events:'eventTable',forces:'forceTable',weapons:'weaponTable',reference:'modes'};
for(const rel of pages){
  const html=read(rel),file=path.join(root,rel),slug=rel.split('/')[0];
  const isRedirect=rel==='soldiers/index.html'||rel==='trainings/index.html'||rel==='career/index.html';
  if(!isRedirect&&selectors[slug]&&!html.includes('id="'+selectors[slug]+'"'))errors.push(rel+' missing primary table');
  if(rel!=='index.html'&&!isRedirect&&rel!=='career/index.html'&&!html.includes('id="search"'))errors.push(rel+' missing search');
  if(/<input\b[^>]*\btype=["']file["']/i.test(html))errors.push(rel+' forbidden local file-upload UI');
  for(const [,href] of html.matchAll(/\b(?:src|href)="([^\"]+)"/g)){
    if(/^(?:https?:|data:|mailto:|tel:|javascript:|#|\/\/)/i.test(href))continue;
    const value=href.split(/[?#]/)[0];if(!value)continue;
    const resolved=path.resolve(path.dirname(file),decodeURIComponent(value));
    if(resolved!==root&&!resolved.startsWith(root+path.sep)){errors.push(rel+' escapes public');continue;}
    const target=value.endsWith('/')?path.join(resolved,'index.html'):resolved;
    if(!fs.existsSync(target))errors.push(rel+' missing '+href);else linkCount++;
  }
}
for(const dir of [...expected,'trainings','soldiers/modern'])for(const f of fs.readdirSync(path.join(root,dir)).filter(f=>f.endsWith('.js'))){
  jsCount++;try{execFileSync(process.execPath,['--check',path.join(root,dir,f)],{stdio:'pipe'});}catch(e){errors.push(dir+'/'+f+' '+e.stderr?.toString().slice(0,180));}
}
execFileSync(process.execPath,['--check',path.join(root,'research-relations.js')],{stdio:'pipe'});
for(const name of ['soldiers-modern-index.json','soldier-origin-candidates.json','soldier-source-catalog.json','facilities-index.json','weapons-index.json'])
  if(!fs.existsSync(path.join(root,'data',name)))errors.push('Missing '+name);
for(const name of ['items-index.json','research-index.json','schema.json','entities.json','catalog-ids.json','research-insight-index.json']){
  if(!fs.existsSync(path.join(root,'items/data',name)))errors.push('Missing canonical '+name);
  if(fs.existsSync(path.join(root,'data',name)))errors.push('Duplicate canonical '+name);
}
assert.deepEqual(errors,[],errors.join('\n'));
console.log('PASS assets: '+expected.length+' active DB entrances, retired training redirect, no file-input UI, '+linkCount+' links, '+jsCount+' JavaScript sources');
