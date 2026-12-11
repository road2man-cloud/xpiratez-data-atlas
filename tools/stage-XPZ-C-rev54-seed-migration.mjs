// Materialize the already implemented migration on the actual canonical pack.
// No route production, no replay certification, and no publication to main.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {canonicalSeedAttemptIdentity,migrateSeedAttemptState} from './canonical-seed-attempt-identity.mjs';
import {prepareForwardData} from '../public/research-v2/forward/forward-core.js';
import {RESEARCH_SEED_PACK as original} from '../public/soldiers/modern/precomputed-research-seeds-v10.js';
const [output,reportPath]=process.argv.slice(2);
assert(output&&reportPath);
const root=new URL('../public/',import.meta.url);
const seedPath=new URL('soldiers/modern/precomputed-research-seeds-v10.js',root);
const modernBytes=readFileSync(new URL('data/soldiers-modern-index.json.gz',root));
const catalogBytes=readFileSync(new URL('data/soldier-source-catalog.json',root));
const originalBytes=readFileSync(seedPath);
const sha=x=>createHash('sha256').update(x).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
assert.equal(blob(originalBytes),'7a78b9a5eb67786dc722896cba568bc446658f95');
assert.equal(blob(modernBytes),'256b053b36e95e8eb0c73038662e722bb8b6449a');
assert.equal(blob(catalogBytes),'4e761bbc46bfe65d1743d468dc3a44c696f809b7');
const data=prepareForwardData(JSON.parse(gunzipSync(modernBytes)),JSON.parse(catalogBytes));
assert.equal(original.schema,'ATLAS_CANONICAL_RESEARCH_SEEDS_V10');
assert.equal(original.sourceVersion,'v.o2');
assert.equal(original.sourceMetadataSha256,data.meta.source.metadataSha256);
// Exact current production main() settings; native build is normally enabled.
// Identity only: no search or native binary invocation in this materializer.
const budget=4_000_000;
const researchLimits={maxTargets:96,maxMs:180000,maxActions:512,maxPackChars:budget,nativeEnabled:true};
const supplyLimits={maxTargets:4,maxMs:25000,maxActions:512,maxPackChars:budget};
const before=original.seedExpansion||{};
const researchIdentity=canonicalSeedAttemptIdentity(original,data,'research',researchLimits);
const r=migrateSeedAttemptState(before,'research',researchIdentity);
const supplyIdentity=canonicalSeedAttemptIdentity(original,data,'supply',supplyLimits);
const s=migrateSeedAttemptState(r.expansion,'supply',supplyIdentity);
const candidate={...original,seedExpansion:s.expansion};
const oldRest={...original},newRest={...candidate};delete oldRest.seedExpansion;delete newRest.seedExpansion;
assert.deepEqual(newRest,oldRest);
const oldOther={...before},newOther={...s.expansion};
for(const k of ['attempts','supplyAttempts','researchAttemptIdentity','supplyAttemptIdentity','retiredAttemptHistory']){delete oldOther[k];delete newOther[k];}
assert.deepEqual(newOther,oldOther);
assert.equal(canonicalSeedAttemptIdentity(candidate,data,'research',researchLimits),researchIdentity);
assert.equal(canonicalSeedAttemptIdentity(candidate,data,'supply',supplyLimits),supplyIdentity);
assert.deepEqual(migrateSeedAttemptState(s.expansion,'research',researchIdentity).expansion,s.expansion);
assert.deepEqual(migrateSeedAttemptState(s.expansion,'supply',supplyIdentity).expansion,s.expansion);
const candidateText='// Canonical seed routes; replay every action before use.\nexport const RESEARCH_SEED_PACK='+JSON.stringify(candidate)+';\n';
const jsonDigest=x=>sha(JSON.stringify(x??null));
const attempts=x=>({records:Object.keys(x||{}).length,tries:Object.values(x||{}).reduce((n,v)=>n+(Number.isFinite(v?.tries)?v.tries:0),0)});
const report={schema:'XPZ_C_REV54_ACTUAL_SEED_MIGRATION_V1',sourceCommit:process.env.GITHUB_SHA??null,sourceSeedBlob:blob(originalBytes),sourceSeedSha256:sha(originalBytes),candidateSeedBlob:blob(Buffer.from(candidateText)),candidateSeedSha256:sha(candidateText),sourceMetadataSha256:original.sourceMetadataSha256,sourceModernBlob:blob(modernBytes),sourceCatalogBlob:blob(catalogBytes),rows:Object.keys(original.rows||{}).length,prefixTargets:Object.keys(original.prefixIndex?.rows||{}).length,rowsSha256:jsonDigest(original.rows),prefixIndexSha256:jsonDigest(original.prefixIndex),nativeSearchSha256:jsonDigest(before.nativeSearch),research:{identity:researchIdentity,before:attempts(before.attempts),after:attempts(s.expansion.attempts),migrated:r.migrated,limits:researchLimits},supply:{identity:supplyIdentity,before:attempts(before.supplyAttempts),after:attempts(s.expansion.supplyAttempts),migrated:s.migrated,limits:supplyLimits},retired:s.expansion.retiredAttemptHistory??{},serializedCharsBefore:JSON.stringify(original).length,serializedCharsAfter:JSON.stringify(candidate).length,packCharBudget:budget,rowsPreserved:true,prefixIndexPreserved:true,nativeHistoryPreserved:true,idempotent:true,newResearchProduced:0,fullReplayPerformed:false,actualGameCertified:false,officialDeployment:false,ok:true,next:'A review only: adopt scoped producer and migrated seed pack on identical inputs or remigrate changed inputs. Do not label old successful routes as newly certified. Resolve final integration and use official Pages workflow after approval.'};
writeFileSync(output,candidateText);writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
