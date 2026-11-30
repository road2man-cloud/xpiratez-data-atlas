import {loadRuntime} from '../../db-runtime.js';
import {loadBranchSoldierResults} from '../../branch-soldier-catalog.js?v=20261128-economy-codec-108';
import {mountRouteTable} from '../../branch-soldier-atlas-career.js?v=20261130-single-table-repair-3';
const $=id=>document.getElementById(id);
async function init(){
 try{
 const [modern,catalog,registry]=await Promise.all([
 loadRuntime('../../data/soldiers-modern-index.json'),
 fetch('../../data/soldier-source-catalog.json').then(r=>{if(!r.ok)throw Error('출생 원본 HTTP '+r.status);return r.json()}),
 loadBranchSoldierResults()
 ]);
 $('originMaxima').classList.add('route-table-active');
 const params=new URLSearchParams(location.search);
  $('search').value=params.get('q')||params.get('populationRoute')||'';
 const table=mountRouteTable({modern,catalog,registry,isActive:()=>true,group:()=> 'routes'});
 $('search').addEventListener('input',()=>table.searchChanged());
 for(const [id,dir] of [['scrollStatsLeft',-1],['scrollStatsRight',1]])$(id).onclick=()=>$('originTableScroll').scrollBy({left:260*dir,behavior:'smooth'});
 }catch(e){$('catalogStatus').textContent='비교표 연결 실패: '+e.message;console.error(e);}
}
void init();
