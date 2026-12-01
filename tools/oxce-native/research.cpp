// SPDX-License-Identifier: GPL-3.0-or-later
// Adapter for verbatim OXCE 8.7.1 research-state functions.
// Not the full game: supplied single-base snapshot; no clock, events,
// missions, corpse conversion or random events. Fixed item transfers may
// be conditionally collected between labs by the shared witness ledger.
#include <algorithm>
#include <bitset>
#include <chrono>
#include <deque>
#include <functional>
#include <iomanip>
#include <iostream>
#include <iterator>
#include <limits>
#include <map>
#include <set>
#include <sstream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>
using namespace std;
namespace OpenXcom {
using Bits=bitset<4096>;
struct RuleResearch {
 static constexpr int RESEARCH_STATUS_NEW=0, RESEARCH_STATUS_DISABLED=2;
 string name,item; int cost=0; bool repeat=false,sequential=false,need=false,destroy=false,returns=false,opaque=false;
 vector<const RuleResearch*> deps,requires_,unlocks,disables,reenables,free;
 vector<pair<const RuleResearch*,vector<const RuleResearch*>>> protectedFree;
 const RuleResearch* lookup=nullptr; Bits functions;
 map<string,int> rewards;
 const string& getName()const{return name;}
 int getCost()const{return cost;} int getPoints()const{return 0;}
 bool isRepeatable()const{return repeat;} bool sequentialGetOneFree()const{return sequential;}
 bool needItem()const{return need;} const string& getNeededItem()const{return item;}
 const auto& getDependencies()const{return deps;} const auto& getRequirements()const{return requires_;}
 const auto& getUnlocked()const{return unlocks;} const auto& getDisabled()const{return disables;}
 const auto& getReenabled()const{return reenables;} const auto& getGetOneFree()const{return free;}
 const auto& getGetOneFreeProtected()const{return protectedFree;}
 const RuleResearch* getLookup()const{return lookup;}
 Bits getRequireBaseFunc()const{return functions;}
};
struct Mod {
 map<string,RuleResearch> storage; map<string,RuleResearch*> index; map<string,size_t> functionIds;
 const auto& getResearchMap()const{return index;}
 RuleResearch* rule(const string& id)const{return index.at(id);}
 size_t function(const string& id){auto p=functionIds.emplace(id,functionIds.size());if(p.first->second>=4096)throw runtime_error("base function limit");return p.first->second;}
};
struct Storage {
 map<string,int> quantities;
 int getItem(const string& id)const{auto it=quantities.find(id);return it==quantities.end()?0:it->second;}
};
struct ResearchProject {const RuleResearch* rule;const RuleResearch* getRules()const{return rule;}};
struct Base {
 Storage stock; Bits functions; vector<ResearchProject> ongoing; vector<ResearchProject*> view;
 Storage* getStorageItems(){return &stock;}
 Bits getProvidedBaseFunc(Bits)const{return functions;}
 const vector<ResearchProject*>& getResearch(){view.clear();for(auto& p:ongoing)view.push_back(&p);return view;}
};
enum class DiscoverySourceType {FREE_AFTER,FREE_FROM};
struct ResearchDiaryEntry {
 struct {DiscoverySourceType type;const RuleResearch* research=nullptr;string name;} source;
 const RuleResearch* topic;
 explicit ResearchDiaryEntry(const RuleResearch* r):topic(r){} void setDate(int){}
};
struct RNG {
 inline static size_t pick=0,count=1;
 inline static bool used=false;
 static size_t generate(size_t low,size_t high){used=true;count=high-low+1;if(pick>=count)throw runtime_error("invalid RNG ticket");return low+pick;}
 static void reset(size_t i=0){pick=i;count=1;used=false;}
};
struct SavedGame {
 bool _debug=false; int _time=0;
 vector<const RuleResearch*> _discovered; map<string,int> _researchRuleStatus;
 // Diary/score/popped are bookkeeping outside the adapter.
 vector<const RuleResearch*> autoCompletions;
 void addResearchDiaryEntry(ResearchDiaryEntry* e){autoCompletions.push_back(e->topic);delete e;}
 void addResearchScore(int){} void removePoppedResearch(const RuleResearch*){}
 void setResearchRuleStatus(const string&,int);
 const RuleResearch* selectGetOneFree(const RuleResearch*);
 void removeDiscoveredResearch(const RuleResearch*);
 void addFinishedResearch(const RuleResearch*,const Mod*,Base*,bool score=false);
 void getAvailableResearchProjects(vector<RuleResearch*>&,const Mod*,Base*,bool considerDebugMode=false)const;
 bool isResearchRuleStatusDisabled(const string&)const;
 bool hasUndiscoveredGetOneFree(const RuleResearch*,bool)const;
 bool hasUndiscoveredProtectedUnlock(const RuleResearch*)const;
 bool isResearched(const RuleResearch*,bool)const;
 bool isResearched(const vector<const RuleResearch*>&,bool,bool skipDisabled=false)const;
};
#include "savedgame-research.inc"
void addResearchDiaryEntryForBase(const RuleResearch*,DiscoverySourceType,Base*,const RuleResearch*){}
const RuleResearch* finishLab(SavedGame* saveGame,const Mod* mod,Base* xbase,const RuleResearch* research){
 const RuleResearch* bonus=nullptr;
 #include "geoscape-research.inc"
 (void)newResearch;
 return bonus;
}
struct World {SavedGame save; Base base;};
struct Action {string id,bonus;size_t ticket;bool repeated,conditional;vector<string> rewardSources;};
struct Node {World world;vector<Action> steps;};
vector<RuleResearch*> available(World& w,const Mod& mod){
 vector<RuleResearch*> out;w.save.getAvailableResearchProjects(out,&mod,&w.base);
 // Native NewResearchListState filters requires. This bounded adapter also
 // excludes zero-cost manual actions and opaque lab side effects.
 out.erase(remove_if(out.begin(),out.end(),[](auto* r){return r->getName()=="STR_UNAVAILABLE"||r->getCost()<=0||!r->getRequirements().empty()||r->opaque;}),out.end());
 return out;
}
vector<const RuleResearch*> draws(World& w,const RuleResearch* r){
 RNG::reset();auto* first=w.save.selectGetOneFree(r);
 size_t n=RNG::used?RNG::count:1;vector<const RuleResearch*> out{first};
 for(size_t i=1;i<n;i++){RNG::reset(i);out.push_back(w.save.selectGetOneFree(r));}
 return out;
}
// Called only with a member of the native frontier of this exact snapshot.
bool complete(World& w,const Mod& mod,const RuleResearch* r,const vector<const RuleResearch*>& choices,size_t i,Action& action){
 if(i>=choices.size())return false;
 auto* chosen=choices[i];
 if((chosen&&chosen->opaque)||(chosen&&chosen->lookup&&chosen->lookup->opaque)||(r->lookup&&r->lookup->opaque))return false;
 // Explicit scope: retainCorpses=false, no external specimen injection.
 if(r->need&&r->destroy&&!r->returns){if(w.base.stock.getItem(r->item)<1)return false;--w.base.stock.quantities[r->item];}
 const auto before=w.save._discovered;
 bool repeated=w.save.isResearched(r,false);
 w.save.autoCompletions.clear();
 RNG::reset(i);auto* actual=finishLab(&w.save,&mod,&w.base,r);
 if(actual!=chosen)throw runtime_error("free ticket changed during completion");
 // Reject newly discovered opaque automatic topics as well as explicit
 // sources; their omitted effects cannot support a published witness.
 for(auto* discovered:w.save._discovered)
  if(discovered->opaque&&find(before.begin(),before.end(),discovered)==before.end())return false;
 for(auto* discovered:w.save.autoCompletions)if(discovered->opaque)return false;
 w.save.autoCompletions.clear();
 action={r->name,actual?actual->name:"",i,repeated,choices.size()>1,{}};
 // OXCE SavedGame::handlePrimaryResearchSideEffects schedules transfers
 // only for the primary topic and direct free draw, AFTER the research
 // completion/zero-cost cascade. Never credit a lookup or auto topic.
 // We model delivery between lab actions, not instantaneous availability
 // inside the completion cascade. The bridge must replay an explicit
 // indexed collectItemReward receipt for each listed primary topic.
 for(const auto* source:{r,actual}){
  if(!source||source->rewards.empty()||find(action.rewardSources.begin(),action.rewardSources.end(),source->name)!=action.rewardSources.end())continue;
  for(const auto& [item,count]:source->rewards){
   auto& n=w.base.stock.quantities[item];
   if(count<1||n>numeric_limits<int>::max()-count)return false;
   n+=count;
  }
  action.rewardSources.push_back(source->name);
 }
 return true;
}
vector<string> known(const World& w){vector<string> out;for(auto* r:w.save._discovered)out.push_back(r->name);sort(out.begin(),out.end());return out;}
vector<string> closed(const World& w){vector<string> out;for(auto& [id,v]:w.save._researchRuleStatus)if(v==RuleResearch::RESEARCH_STATUS_DISABLED)out.push_back(id);return out;}
string key(const World& w){
 ostringstream s;for(auto& x:known(w))s<<quoted(x)<<' ';s<<'|';for(auto& x:closed(w))s<<quoted(x)<<' ';s<<'|';
 for(auto& [id,n]:w.base.stock.quantities)if(n)s<<quoted(id)<<':'<<n<<';';return s.str();
}
bool active(const World& w,const RuleResearch* goal){return w.save.isResearched(goal,false)&&!w.save.isResearchRuleStatusDisabled(goal->name);}
void strings(const vector<string>& xs){cout<<'[';bool first=true;for(auto& x:xs){if(!first)cout<<',';first=false;cout<<quoted(x);}cout<<']';}
void result(const string& status,const Node& n,size_t tried,size_t states){
 cout<<"{\"status\":"<<quoted(status)<<",\"attempted\":"<<tried<<",\"states\":"<<states<<",\"steps\":[";
 bool first=true;for(auto& a:n.steps){if(!first)cout<<',';first=false;cout<<"{\"id\":"<<quoted(a.id)<<",\"bonus\":"<<quoted(a.bonus)<<",\"ticket\":"<<a.ticket<<",\"repeated\":"<<(a.repeated?"true":"false")<<",\"conditional\":"<<(a.conditional?"true":"false")<<",\"rewardSources\":";strings(a.rewardSources);cout<<'}';}
 cout<<"],\"researched\":";strings(known(n.world));cout<<",\"disabled\":";strings(closed(n.world));
 cout<<",\"items\":{";bool itemFirst=true;
 for(auto& [id,n]:n.world.base.stock.quantities){if(!n)continue;if(!itemFirst)cout<<',';itemFirst=false;cout<<quoted(id)<<':'<<n;}
 cout<<"}}\n";
}
// Related topics are ranking hints, never availability rules.
using Distances=map<const RuleResearch*,size_t>;
Distances goalDistances(const Mod& mod,const RuleResearch* goal){
 map<const RuleResearch*,vector<const RuleResearch*>> incoming;
 auto edge=[&](const RuleResearch* from,const RuleResearch* to){if(from&&to&&from!=to)incoming[to].push_back(from);};
 for(const auto& [id,r]:mod.index){
  for(auto* d:r->deps)edge(d,r);
  for(auto* d:r->requires_)edge(d,r);
  for(auto* t:r->unlocks)edge(r,t);
  for(auto* t:r->reenables)edge(r,t);
  for(auto* t:r->free)edge(r,t);
  edge(r,r->lookup);
  for(const auto& [guard,awards]:r->protectedFree)for(auto* t:awards){edge(r,t);edge(guard,t);}
 }
 Distances ds{{goal,0}};deque<const RuleResearch*> todo{goal};
 while(!todo.empty()){
  auto* t=todo.front();todo.pop_front();
  for(auto* source:incoming[t])if(ds.emplace(source,ds.at(t)+1).second)todo.push_back(source);
 }
 return ds;
}
void plan(World initial,const Mod& mod,const string& target,size_t limit,size_t depth,size_t ms){
 const auto deadline=chrono::steady_clock::now()+chrono::milliseconds(ms);
 auto expired=[&](){return chrono::steady_clock::now()>=deadline;};
 const auto* goal=mod.rule(target);const auto ds=goalDistances(mod,goal);const size_t far=ds.size()+1;
 auto distance=[&](const RuleResearch* r){auto it=ds.find(r);return it==ds.end()?far:it->second;};
 auto priority=[&](const Node& n){
  long long score=0;
  for(auto* r:n.world.save._discovered){auto d=distance(r);if(d<far&&!n.world.save.isResearchRuleStatusDisabled(r->name))score+=static_cast<long long>(100/(1+d)+1);}
  return static_cast<long long>(n.steps.size())*4-score;
 };
 Node start{initial,{}},best=start;size_t tried=0,totalStates=0;bool cut=false;
 // Return an actual reached snapshot, never a predicted completion set.
 // Prefer newly active relevant research, then shorter productive paths.
 auto gain=[&](const Node& n){
  size_t weight=0;
  for(auto* r:n.world.save._discovered)
   if(!active(initial,r)&&active(n.world,r)&&r->name!="STR_UNAVAILABLE"){
    auto d=distance(r);weight+=d<far?100/(1+d)+2:1;
   }
  return weight;
 };
 size_t bestGain=0;
 if(active(initial,goal)){result("replayed",start,0,1);return;}
 for(bool focused:{true,false}){
  size_t stop=focused?limit-limit/4:limit;
  if(tried>=stop||expired())continue;
  multimap<long long,Node> queue;queue.emplace(priority(start),start);
  map<string,size_t> seen{{key(initial),0}};totalStates++;
  while(!queue.empty()&&tried<stop&&!expired()){
   auto it=queue.begin();Node n=std::move(it->second);queue.erase(it);
   if(seen.at(key(n.world))<n.steps.size())continue;
   if(n.steps.size()>=depth){cut=true;continue;}
   struct Choice{RuleResearch* rule;vector<const RuleResearch*> tickets;size_t rank;};
   vector<Choice> candidates;
   for(auto* r:available(n.world,mod)){
    auto tickets=draws(n.world,r);auto rank=distance(r);
    for(auto* t:tickets)rank=min(rank,distance(t));
    if(focused&&rank==far)continue;
    candidates.push_back({r,std::move(tickets),rank});
   }
   stable_sort(candidates.begin(),candidates.end(),[](const Choice& a,const Choice& b){return a.rank<b.rank;});
   for(const auto& c:candidates){
    if(tried>=stop||expired())break;
    vector<size_t> order;for(size_t i=0;i<c.tickets.size();i++)order.push_back(i);
    stable_sort(order.begin(),order.end(),[&](size_t a,size_t b){return distance(c.tickets[a])<distance(c.tickets[b]);});
    for(size_t i:order){
     if(tried>=stop||expired())break;
     ++tried;Node next=n;Action action;
     if(!complete(next.world,mod,c.rule,c.tickets,i,action))continue;
     next.steps.push_back(std::move(action));
     if(active(next.world,goal)){result("replayed",next,tried,totalStates);return;}
     const auto g=gain(next);
     if(g>bestGain||(g&&g==bestGain&&next.steps.size()<best.steps.size())){best=next;bestGain=g;}
     auto k=key(next.world);auto prev=seen.find(k);
     if(prev!=seen.end()&&prev->second<=next.steps.size())continue;
     if(prev==seen.end()){seen.emplace(std::move(k),next.steps.size());totalStates++;}
     else prev->second=next.steps.size();
     queue.emplace(priority(next),std::move(next));
    }
   }
  }
  if(tried>=stop)cut=true;
 }
 result(cut||expired()?"bounded-unresolved":"subset-exhausted",best,tried,totalStates);
}
}
int main(){
 using namespace OpenXcom;
 try{
  Mod mod;World world;string line;bool sealed=false;
  while(getline(cin,line)){
   if(line.empty())continue;
   istringstream s(line);string cmd,id,a,b;s>>cmd;
   if(cmd=="R"){
    if(sealed)throw runtime_error("late rule");
    RuleResearch r;s>>quoted(r.name)>>r.cost>>r.repeat>>r.sequential>>r.need>>r.destroy>>r.returns>>r.opaque>>quoted(r.item);
    if(!s||r.name.empty()||r.cost<0)throw runtime_error("bad rule");
    const string name=r.name;auto p=mod.storage.emplace(name,std::move(r));if(!p.second)throw runtime_error("duplicate rule");mod.index.emplace(name,&p.first->second);
   }else if(cmd=="E"||cmd=="P"||cmd=="F"||cmd=="G"){
    if(sealed)throw runtime_error("late edge");s>>quoted(id)>>quoted(a);
    auto* r=mod.rule(id);
    if(cmd=="G"){int n;s>>n;if(!s||n<=0||!r->rewards.emplace(a,n).second)throw runtime_error("bad item grant");}
    else if(cmd=="F")r->functions.set(mod.function(a));
    else if(cmd=="P"){s>>quoted(b);auto* guard=mod.rule(a);auto it=find_if(r->protectedFree.begin(),r->protectedFree.end(),[&](auto& x){return x.first==guard;});if(it==r->protectedFree.end()){r->protectedFree.push_back({guard,{}});it=prev(r->protectedFree.end());}it->second.push_back(mod.rule(b));}
    else{s>>quoted(b);auto* t=mod.rule(b);if(a=="dependencies")r->deps.push_back(t);else if(a=="requires")r->requires_.push_back(t);else if(a=="unlocks")r->unlocks.push_back(t);else if(a=="disables")r->disables.push_back(t);else if(a=="reenables")r->reenables.push_back(t);else if(a=="getOneFree")r->free.push_back(t);else if(a=="lookup"){if(r->lookup)throw runtime_error("multiple lookup");r->lookup=t;}else throw runtime_error("unknown edge");}
   }else if(cmd=="K"||cmd=="D"||cmd=="I"||cmd=="B"||cmd=="O"){
    sealed=true;s>>quoted(id);
    if(cmd=="K"){if(!world.save.isResearched(mod.rule(id),false)){world.save._discovered.push_back(mod.rule(id));sortReserchVector(world.save._discovered);}}
    else if(cmd=="D"){world.save.removeDiscoveredResearch(mod.rule(id));world.save.setResearchRuleStatus(id,RuleResearch::RESEARCH_STATUS_DISABLED);}
    else if(cmd=="I"){int n;s>>n;if(!s||n<0)throw runtime_error("bad stock");world.base.stock.quantities[id]=n;}
    else if(cmd=="B")world.base.functions.set(mod.function(id));
    else world.base.ongoing.push_back({mod.rule(id)});
   }else if(cmd=="TRACE"){
    sealed=true;size_t n;s>>n;
    if(!s||n<1||n>512)throw runtime_error("invalid trace length");
    Node node{world,{}};
    for(size_t i=0;i<n;i++){
     if(!getline(cin,line))throw runtime_error("missing trace action");
     istringstream row(line);string tag,id,bonus,extra;row>>tag>>quoted(id)>>quoted(bonus);
     if(!row||tag!="L"||row>>extra)throw runtime_error("invalid trace action");
     const auto* rule=mod.rule(id);
     auto labs=available(node.world,mod);
     if(find(labs.begin(),labs.end(),rule)==labs.end()){result("trace-rejected",node,i+1,1);return 0;}
     auto tickets=draws(node.world,rule);
     auto ticket=find_if(tickets.begin(),tickets.end(),[&](auto* t){return t?t->name==bonus:bonus.empty();});
     Action action;
     if(ticket==tickets.end()||!complete(node.world,mod,rule,tickets,distance(tickets.begin(),ticket),action)){
      result("trace-rejected",node,i+1,1);return 0;
     }
     node.steps.push_back(std::move(action));
    }
    result("trace-replayed",node,n,1);return 0;
   }else if(cmd=="PLAN"){
    sealed=true;size_t limit,depth;s>>quoted(id)>>limit>>depth;
    if(!s||limit>20000||depth>128)throw runtime_error("invalid planning budget");
    size_t ms=30000;
    s>>ws;
    if(!s.eof()){s>>ms;if(!s||ms<1||ms>120000)throw runtime_error("invalid time budget");}
    plan(world,mod,id,limit,depth,ms);return 0;
   }else throw runtime_error("unknown command");
   if(!s)throw runtime_error("invalid command");
   string extra;if(s>>extra)throw runtime_error("unexpected field");
  }
  throw runtime_error("missing PLAN");
 }catch(const exception& e){cerr<<"native research adapter: "<<e.what()<<'\n';return 2;}
}
