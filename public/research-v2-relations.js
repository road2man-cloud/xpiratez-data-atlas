// Research DB relation reader. Only declared v.o2 mod-index rows enter this graph.
import {RESEARCH_TERMS,researchRelationIndex} from './research-relations.js';
const arr=x=>Array.isArray(x)?x:typeof x==='string'&&x?[x]:[];
const el=(parent,tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent.append(n);return n};
const cache=new WeakMap();
function indexFor(entries){
 if(cache.has(entries))return cache.get(entries);
 const rows=new Map(),rules=Object.create(null);
 for(const row of entries){if(typeof row.id!=='string'||!row.id||rows.has(row.id)||!row.fields||typeof row.fields!=='object')throw Error('연구 색인 ID 또는 원본 필드 불일치');rows.set(row.id,row);rules[row.id]=row.fields;}
 const index=researchRelationIndex(rules),result={rows,rules,index};cache.set(entries,result);return result;
}
export function mountResearchV2Relations(host,{id,entries,meta}){
 host.dataset.researchRelationsStatus='loading';
 try{
  if(meta?.schema!=='xpiratez-v2-mod-research/v1'||meta.sourceVersion!=='v.o2'||!Array.isArray(entries)||meta.count!==entries.length)throw Error('2.1 연구 전용 색인 불일치');
  const {rows,rules,index}=indexFor(entries),r=rules[id],reverse=index[id];
  if(!r||!reverse)throw Error('선택 연구 원본 미연결');
  host.replaceChildren();host.dataset.researchId=id;host.dataset.researchSourceCount=String(rows.size);
  const h=el(host,'h3','원본 연구 관계 · 선행과 후속');
  el(host,'p','2.1 모드 선언 연구 '+rows.size.toLocaleString('ko-KR')+'개 범위. 연구실 접근·무료 지급·lookup·재활성화는 서로 다릅니다. 미등록 ID는 원본 참조만 표시하며 다른 버전이나 엔진 보완 규칙으로 대체하지 않습니다.','relation-note');
  const chip=(parent,ref,role='target')=>{
   const row=rows.get(ref),n=el(parent,row?'a':'span',(row?.koName||row?.enName||ref)+' ('+ref+')'+(row?'':' · 색인 외'),'link-chip'+(row?'':' unresolved'));
   n.dataset.researchNode=ref;n.dataset.researchRole=role;n.dataset.sourceAvailable=String(!!row);if(row)n.href='./?'+new URLSearchParams({id:ref});return n;
  };
  const group=(parent,k,values)=>{
   const s=el(parent,'section');s.dataset.relation=k;el(s,'h4',RESEARCH_TERMS[k]);
   const list=el(s,'div',undefined,'relation-chips');
   for(const ref of values)chip(list,ref);
   if(!values.length)el(list,'span','이 색인 내 선언 관계 없음','note');return s;
  };
  const columns=el(host,'div',undefined,'research-relation-columns'),left=el(columns,'div'),right=el(columns,'div');
  el(left,'h3','좌측 · '+RESEARCH_TERMS.incomingTitle);el(right,'h3','우측 · '+RESEARCH_TERMS.outgoingTitle);
  for(const [k,v] of [['requires',arr(r.requires)],['dependencies',arr(r.dependencies)],['incomingUnlocks',reverse.incomingUnlocks],['lookupIncoming',reverse.lookupIncoming],['reenabledBy',reverse.reenabledBy]])group(left,k,v);
  for(const [k,v] of [['requiredBy',reverse.requiredBy],['conditionFor',reverse.conditionFor],['unlocks',arr(r.unlocks)]])group(right,k,v);
  el(host,'p','직접 해금(unlocks)은 조건 충족(dependencies)을 대체할 수 있지만 무조건 필요(requires)를 없애지 않습니다. 무료 지급은 연구실 직접 해금과 구분하며 후보 슬롯 전체의 지급을 보장하지 않습니다. 재활성화는 폐쇄 해제이지 연구 완료 지급이 아닙니다.','relation-note');
  const extra=el(host,'details',undefined,'research-extra');el(extra,'summary','무료 지급 · 연결 연구 · 방향성 배제');
  const free=el(extra,'section');free.dataset.relation='freeIncoming';el(free,'h4',RESEARCH_TERMS.freeIncoming);
  const grouped=new Map();
  for(const v of reverse.freeIncoming){const k=JSON.stringify([v.source,v.guard]);const x=grouped.get(k)||{...v,slots:0};x.slots++;grouped.set(k,x);}
  for(const v of grouped.values()){const p=el(free,'p');p.dataset.freeSource=v.source;p.dataset.freeGuard=v.guard||'';p.dataset.freeSlots=String(v.slots);chip(p,v.source,'source');if(v.guard){p.append(document.createTextNode(' · 보호 조건 '));chip(p,v.guard,'guard');}p.append(document.createTextNode(' · 원본 후보 슬롯 '+v.slots+'개 (중복은 가중치 또는 순차 위치)'));}
  if(!grouped.size)el(free,'p','이 색인 내 선언 관계 없음','note');
  group(extra,'getOneFree',arr(r.getOneFree));group(extra,'lookup',arr(r.lookup));
  const protectedGroup=el(extra,'section');protectedGroup.dataset.relation='getOneFreeProtected';el(protectedGroup,'h4',RESEARCH_TERMS.getOneFreeProtected);
  for(const [guard,targets] of Object.entries(r.getOneFreeProtected||{})){const p=el(protectedGroup,'p');p.dataset.protectedGuard=guard;chip(p,guard,'guard');p.append(document.createTextNode(' 보유 시: '));for(const target of arr(targets))chip(p,target);}
  if(!Object.keys(r.getOneFreeProtected||{}).length)el(protectedGroup,'p','이 색인 내 선언 관계 없음','note');
  const excludes=el(extra,'section');excludes.dataset.relation='disables';el(excludes,'h4',RESEARCH_TERMS.disables);
  for(const target of arr(r.disables)){
   const direction=target===id?'self':!rows.has(target)?'unknown':arr(rules[target]?.disables).includes(id)?'bidirectional':'oneway';
   const p=el(excludes,'p');p.dataset.exclusion=direction;p.dataset.exclusionTarget=target;
   chip(p,id,'source');p.append(document.createTextNode(direction==='bidirectional'?' ↔ ':' → '));chip(p,target);
   p.append(document.createTextNode(' · '+({self:'완료 후 자기 비활성화',bidirectional:'양방향 배제',oneway:'일방향 배제',unknown:'반대 방향 원본 미확인'}[direction])));
  }
  if(!arr(r.disables).length)el(excludes,'p','이 색인 내 선언 관계 없음','note');
  group(extra,'disabledBy',reverse.disabledBy);group(extra,'reenables',arr(r.reenables));
  el(extra,'p','위 배제는 원본 선언 방향입니다. 실제 폐쇄·재개방 시점 또는 영구 훈련 유지 여부는 시간순 행동 원장에서 별도 검증합니다.','relation-note');
  host.dataset.researchRelationsStatus='loaded';return true;
 }catch(e){host.textContent='연구 관계 표시 중단: '+e.message;host.dataset.researchRelationsStatus='rejected';return false;}
}
