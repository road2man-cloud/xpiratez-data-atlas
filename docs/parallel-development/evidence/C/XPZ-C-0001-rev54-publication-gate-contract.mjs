// C rev54: read-only publication gate contract audit, exact pinned source and historical CI.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const repo='road2man-cloud/xpiratez-data-atlas',main='3fc950addc5760a9beef8e44ac138bcdeb4778a5',a='ba7b60805fe0bb059717d239ad7507fd4175cd45',fast='279ff24c01ef2186171f51dfbadb65805881e1bc',c='2740c0676942e23b99ce5bb779be4c48f7468ad4',pages='28cfd2f026123f4915c057dd7b8726eb11aa221b';
const opts={maxBuffer:128*1024*1024,timeout:60000,env:{...process.env,GIT_NO_LAZY_FETCH:'1'},stdio:['pipe','pipe','pipe']};
const git=x=>execFileSync('git',x,opts),gh=x=>execFileSync('gh',x,opts);
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const input=new Map();
const read=(ref,p)=>{const k=ref+':'+p;if(!input.has(k)){const b=git(['show',k]);const pin=git(['rev-parse',k]).toString().trim();assert.equal(hash(b),pin);input.set(k,{path:p,ref,blob:pin,text:b.toString()})}return input.get(k).text};
const refs=()=>Object.fromEntries(git(['ls-remote','origin','refs/heads/main','refs/heads/gh-pages','refs/heads/worker/c-0001','refs/heads/worker/a-0003-effective-identity','refs/heads/worker/a-0003-forward-fast-20261208']).toString().trim().split(/\r?\n/).map(l=>l.split(/\s+/).reverse()));
const before=refs();for(const [k,v] of Object.entries({'main':main,'gh-pages':pages,'worker/c-0001':c,'worker/a-0003-effective-identity':a,'worker/a-0003-forward-fast-20261208':fast}))assert.equal(before['refs/heads/'+k],v,k);
const checks=[],result={schema:'XPZ_C_REV54_PUBLICATION_GATE_CONTRACT_V1',main,a,fast,c,pages,refsBefore:before,checks,productionChanged:false,newBrowserTrials:0,ciRerun:false,finalAdmission:false,actualGameCertified:false};
const check=x=>{checks.push(x);console.log('PASS '+x)};
const workflow='.github/workflows/pages.yml',htmlPath='public/soldiers/modern/index.html',legacyPath='public/soldiers/modern/app.js',entryPath='public/soldiers/modern/comparison-main.js',careerPath='public/branch-soldier-atlas-career.js';
const completion='tools/check-atlas-completion-browser.mjs',old='tools/check-soldier-modern-browser.mjs',birth='tools/test-parallel-XPZ-A-0003-birth-table.mjs',tech='tools/check-acquisition-tech-view-browser.mjs',reader='tools/check-atlas-reader-guide-browser.mjs',origin='tools/check-origin-complete-condition-tree-browser.mjs',research='tools/check-research-tech-browser.mjs';
const gates=txt=>Array.from(txt.split('- name: Browser smoke')[1].split('- name: Publish public tree')[0].matchAll(/^\s*node (tools\/[^\s]+\.mjs)([^\r\n]*)/gm),m=>({path:m[1],args:m[2].trim()}));
const lineMatches=(s,re)=>s.split(/\r?\n/).map((text,i)=>({line:i+1,text:text.trim()})).filter(x=>re.test(x.text));
const domIds=html=>new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]));
const getEntry=html=>html.match(/<script type="module" src="([^"]+)"/)?.[1];
const planPath='XPZ-C-0001-rev54-forward-fast-cache-delta-result.json',planBytes=fs.readFileSync(planPath);
assert.equal(hash(planBytes),'ba45859b50b0fb3424b7618e471faf17eb8b5071');const plan=JSON.parse(planBytes);
function rollout(p,txt){let lines=txt.split('\n');const groups=new Map();for(const x of plan.rewrites.filter(e=>e.from===p)){const k=JSON.stringify([x.line,x.old,x.new]);groups.set(k,(groups.get(k)||0)+1)}for(const [k,n] of groups){const [l,from,to]=JSON.parse(k);assert.equal(lines[l-1].split(from).length-1,n);lines[l-1]=lines[l-1].split(from).join(to)}const s=lines.join('\n');assert.equal(hash(Buffer.from(s)),plan.blobs.find(x=>x.path===p).rollout,p);return s;}
function gatePreflight(gate,pageHtml,appSource){
 const block=gate.slice(gate.indexOf('const keys='),gate.indexOf('const mime='));
 assert(block.startsWith('const keys=')&&block.includes('assert(keys.every(Boolean)'));
 const keys=JSON.parse(JSON.stringify(vm.runInNewContext(block.slice(0,block.indexOf('assert(keys.every(Boolean)'))+';keys',{pageHtml,appSource})));
 let error=null;try{vm.runInNewContext(block,{pageHtml,appSource,assert})}catch(e){error=e.message}
 return {keys,ok:error===null,error,entry:getEntry(pageHtml)};
}
try{
 const mw=read(main,workflow),aw=read(a,workflow),mGates=gates(mw),aGates=gates(aw);assert.deepEqual(mGates,aGates);assert.equal(aGates.length,11);
 const gateAudit=aGates.map(({path,args},i)=>{const m=read(main,path),s=read(a,path);return {order:i+1,path,args,mainBlob:input.get(main+':'+path).blob,aBlob:input.get(a+':'+path).blob,changed:m!==s,mainMjsMime:/['"]\.mjs['"]\s*:\s*['"](?:text|application)\/javascript/.test(m),aMjsMime:/['"]\.mjs['"]\s*:\s*['"](?:text|application)\/javascript/.test(s),usesModern:/soldiers\/modern/.test(s),legacyOriginDetails:lineMatches(s,/#originDetails/).length,legacyGrouping:lineMatches(s,/#catalogGrouping/).length}});
 result.gateAudit=gateAudit;result.missingMjsCandidate=gateAudit.filter(x=>!x.aMjsMime).map(x=>x.path);assert.equal(result.missingMjsCandidate.length,5);assert(!aGates.some(x=>x.path===birth));check('all 11 Pages browser commands enumerated; 5 remaining MIME maps lack MJS; focused birth test not in publish gate');
 const mh=read(main,htmlPath),ah=read(a,htmlPath),ma=read(main,legacyPath),aa=read(a,legacyPath),ct=read(a,tech),mt=read(main,tech);
 const actualRolloutHtml=rollout(htmlPath,ah),actualRolloutApp=rollout(legacyPath,aa);
 const preflight=[{target:'main',...gatePreflight(mt,mh,ma)},{target:'A hardened',...gatePreflight(ct,ah,aa)},{target:'C hypothetical cache rollout',...gatePreflight(ct,actualRolloutHtml,actualRolloutApp)}];result.acquisitionPreflight=preflight;
 assert(preflight.every(x=>!x.ok&&x.keys[0]===null&&x.entry.startsWith('comparison-main.js?v=')&&x.error.includes('Entry script, tech viewer JS and CSS')));
 check('actual acquisition-tech gate preflight assertion executed and fails on main, A and exact C rollout before browser launch');
 const ids=domIds(ah),modern=read(a,old),birthSource=read(a,birth),entry=read(a,entryPath),career=read(a,careerPath),completionSource=read(a,completion);
 assert(modern.includes('/0\uac1c \uc644\uacb0 \uc870\ud569/')&&modern.includes("page.locator('#catalogGrouping').selectOption("));
 assert(birthSource.includes("input[type=file],#catalogGrouping,#legacyMaximaArchive").valueOf());
 assert(!ids.has('catalogGrouping')&&!ids.has('originDetails')&&!ids.has('researchDialog'));assert(ids.has('routeStatus')&&ids.has('routeResearchDialog')&&ids.has('routeResearchContent'));
 assert(completionSource.includes("await scope.selectOption('birth')")&&completionSource.includes("await readCount('original-admission-count')"));
 result.legacyGate={firstObsoleteAssertion:lineMatches(modern,/0\uac1c \uc644\uacb0 \uc870\ud569/),missingLiteralDomIds:['catalogGrouping','originDetails','researchDialog','catalogMetric','originDetails','bsTargetPanel','chortTarget','integratedCaps'].filter((x,i,arr)=>arr.indexOf(x)===i&&!ids.has(x)),birthExplicitAbsence:lineMatches(birthSource,/#catalogGrouping/),currentMount:lineMatches(entry,/mountRouteTable|mountTerminalCareerDetails/),currentDetail:lineMatches(career,/function showBirthResearch|mountProfileResearchChronology\(host|function showResearch\(|researchDialog:'routeResearchDialog'/),legacyDetailGatePaths:gateAudit.filter(x=>x.legacyOriginDetails>0).map(x=>({path:x.path,lines:x.legacyOriginDetails}))};
 assert(result.legacyGate.legacyDetailGatePaths.length===4);check('legacy Soldier gate requires the same grouping control that the newer passing birth gate explicitly forbids; four gate scripts reference old originDetails');
 const researchHtml=read(a,'public/research/index.html'),researchScript=researchHtml.match(/<script>([\s\S]*?)<\/script>/)[1],researchGate=read(a,research);
 assert(researchGate.includes("base+'/research/#research=STR_SDD_CONTROL'"));assert(researchGate.includes('#researchTechDialog'));const fakeBase='https://atlas.invalid/';
 function redirect(href){let target=null;vm.runInNewContext(researchScript,{URL,URLSearchParams,location:{href,replace:v=>{target=v}}});return target||href}
 const oldURL=fakeBase+'research/#research=STR_SDD_CONTROL',explicitURL=fakeBase+'research/?version=legacy#research=STR_SDD_CONTROL';
 result.researchNavigation={currentTestURL:oldURL,actualRedirect:redirect(oldURL),explicitLegacy:redirect(explicitURL),legacyDialogIdInV2:domIds(read(a,'public/research-v2/index.html')).has('researchTechDialog')};
 assert.equal(result.researchNavigation.actualRedirect,fakeBase+'research-v2/?id=STR_SDD_CONTROL');assert.equal(result.researchNavigation.explicitLegacy,explicitURL);assert.equal(result.researchNavigation.legacyDialogIdInV2,false);
 check('exact Research redirect script executed: unversioned legacy test navigates to v2; explicit legacy retains correct version');
 const historical=[
 {id:47553034462,job:145776831406,kind:'old modern failure',expected:'0\uac1c \uc644\uacb0 \uc870\ud569',status:'failure'},
 {id:47573120069,job:145840271944,kind:'completion and terminal',expected:'A0003_SCOPE_CHECK',status:'success'},
 {id:47576151847,job:145849814549,kind:'birth controls',expected:'A0003_BIRTH_TABLE',status:'success'},
 {id:47573120080,job:145840271928,kind:'source identity',expected:'A0003_SOURCE_REJECT',status:'success'},
 {id:47577393435,job:145853736196,kind:'candidate integrity',expected:'A0003_CANDIDATE_REJECT',status:'success'}];
 result.historical=[];
 for(const h of historical){const meta=JSON.parse(gh(['run','view',String(h.id),'--repo',repo,'--json','headSha,status,conclusion,jobs']));const job=meta.jobs.find(x=>x.databaseId===h.job);assert.equal(job.conclusion,h.status);const log=gh(['run','view',String(h.id),'--repo',repo,'--job',String(h.job),'--log']).toString().replace(/\x1b\[[0-9;]*m/g,'');const selected=log.split(/\r?\n/).filter(l=>l.includes(h.expected)&&(!l.includes('Run node')&&!l.includes('CHECK_SCRIPT'))).slice(0,10);assert(selected.length,h.kind);result.historical.push({...h,headSha:meta.headSha,selectedLog:selected});}
 assert(result.historical[1].selectedLog.some(l=>l.includes('"originalAdmissions":173')&&l.includes('"combined":20625')));
 assert(result.historical[2].selectedLog.some(l=>l.includes('"verifiedCells":1872')));
 check('five exact historical A CI jobs/logs verified and reused; no tests rerun');
 const oldIntegrity=read(a,'tools/test-parallel-XPZ-A-0003-candidate-integrity.mjs'),sourceIntegrity=read(a,'tools/test-parallel-XPZ-A-0003-source-identity.mjs');
 result.coverage=[
 {area:'complete versus current replay, 72 origins, terminal and captain detail',status:'historical PASS, final pin unverified',evidence:[47573120069]},
 {area:'birth stats 12x72 min/max plus total, paging sorting selection and mobile',status:'historical PASS, current workflow still omits focused test',evidence:[47576151847]},
 {area:'source version/hash and origin archive hash',status:'historical PASS',evidence:[47573120080]},
 {area:'candidate stats tamper and impossible difficulty',status:'historical PASS',evidence:[47577393435]},
 {area:'branch closure tamper with recomputed resultHash',status:'unmapped old browser assertion; requires explicit replacement or proof not consumed'},
 {area:'corrupted dependency and iterative pruning proofs',status:'unmapped old browser assertions; retired app consumed these; modern primary init does not directly fetch them; static producer checks remain'},
 {area:'birth acquisition graph, 22 start choices, education, alternate routes, tradeoffs, original detail UI',status:'not certified by focused birth/terminal tests; map to live endpoints before changing gates'},
 {area:'legacy Research graph',status:'deterministic redirect mismatch; explicit version required'},
 {area:'acquisition viewer cache gate',status:'deterministic failing legacy entry preflight; use actual entry/import closure rather than app.js or skip'}];
 assert(oldIntegrity.includes('candidate-stats')&&oldIntegrity.includes('candidate-context'));assert(sourceIntegrity.includes('catalog-version')&&sourceIntegrity.includes('origin-proof'));
 assert(modern.includes('edge.closedInStep=!edge.closedInStep')&&modern.includes("corruptedDependency.route")&&modern.includes("corruptedIterative.route"));
 assert(aa.includes('soldier-route-dependency-audit.json')&&aa.includes('soldier-route-iterative-audit.json'));
 assert(!entry.includes('soldier-route-dependency-audit.json')&&!entry.includes('soldier-route-iterative-audit.json'));
 result.integritySourceEvidence={old:lineMatches(modern,/edge.closedInStep=!|corruptedDependency.route|corruptedIterative.route/),currentArchive:lineMatches(entry,/c.resultHash!==|auditOriginCampaignContext\(c.steps/),legacyBranchReplay:lineMatches(aa,/researchBranchEvidence\(replay,DATA.researchRules\)/)};
 result.ok=true;
}catch(e){result.ok=false;result.error=String(e.stack??e)}
finally{result.refsAfter=refs();result.refsUnchanged=JSON.stringify(before)===JSON.stringify(result.refsAfter);result.inputPins=[...input.values()].map(({text,...x})=>x);console.log('RESULT '+JSON.stringify(result));}
