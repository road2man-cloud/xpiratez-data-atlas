// SPDX-License-Identifier: GPL-3.0-or-later
// Adapter for verbatim OXCE 8.7.1 research-state functions.
// Not the full game: supplied single-base snapshot; no clock, events,
// missions, corpse return or spawned rewards. Forward frontier only.
#include <algorithm>
#include <bitset>
#include <deque>
#include <functional>
#include <iomanip>
#include <iostream>
#include <iterator>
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
struct Action {string id,bonus;size_t ticket;bool repeated,conditional;};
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
 action={r->name,actual?actual->name:"",i,repeated,choices.size()>1};return true;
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
 bool first=true;for(auto& a:n.steps){if(!first)cout<<',';first=false;cout<<"{\"id\":"<<quoted(a.id)<<",\"bonus\":"<<quoted(a.bonus)<<",\"ticket\":"<<a.ticket<<",\"repeated\":"<<(a.repeated?"true":"false")<<",\"conditional\":"<<(a.conditional?"true":"false")<<'}';}
 cout<<"],\"researched\":";strings(known(n.world));cout<<",\"disabled\":";strings(closed(n.world));
 cout<<",\"items\":{";bool itemFirst=true;
 for(auto& [id,n]:n.world.base.stock.quantities){if(!n)continue;if(!itemFirst)cout<<',';itemFirst=false;cout<<quoted(id)<<':'<<n;}
 cout<<"}}\n";
}
// Native forward BFS. No dependency recursion. Immediate goal effects rank
// actions only AFTER the original availability function has admitted them.
void plan(World initial,const Mod& mod,const string& target,size_t limit,size_t depth){
 const auto* goal=mod.rule(target);deque<Node> queue;queue.push_back({initial,{}});
 set<string> seen{key(initial)};size_t tried=0;bool cut=false;Node start{initial,{}};
 while(!queue.empty()){
  Node n=std::move(queue.front());queue.pop_front();
  if(active(n.world,goal)){result("replayed",n,tried,seen.size());return;}
  if(n.steps.size()>=depth){cut=true;continue;}
  auto labs=available(n.world,mod);
  auto rank=[&](const RuleResearch* r){if(r==goal)return 0;auto ds=draws(n.world,r);if(find(ds.begin(),ds.end(),goal)!=ds.end()||find(r->unlocks.begin(),r->unlocks.end(),goal)!=r->unlocks.end()||r->lookup==goal)return 1;return 2;};
  stable_sort(labs.begin(),labs.end(),[&](auto* a,auto* b){return rank(a)<rank(b);});
  for(auto* r:labs){
   auto choices=draws(n.world,r);
   for(size_t i=0;i<choices.size();i++){
    if(tried>=limit){result("bounded-unresolved",start,tried,seen.size());return;}++tried;
    Node next=n;Action action;if(!complete(next.world,mod,r,choices,i,action))continue;
    next.steps.push_back(std::move(action));
    if(active(next.world,goal)){result("replayed",next,tried,seen.size());return;}
    if(seen.insert(key(next.world)).second)queue.push_back(std::move(next));
   }
  }
 }
 result(cut?"bounded-unresolved":"subset-exhausted",start,tried,seen.size());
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
   }else if(cmd=="E"||cmd=="P"||cmd=="F"){
    if(sealed)throw runtime_error("late edge");s>>quoted(id)>>quoted(a);
    auto* r=mod.rule(id);
    if(cmd=="F")r->functions.set(mod.function(a));
    else if(cmd=="P"){s>>quoted(b);auto* guard=mod.rule(a);auto it=find_if(r->protectedFree.begin(),r->protectedFree.end(),[&](auto& x){return x.first==guard;});if(it==r->protectedFree.end()){r->protectedFree.push_back({guard,{}});it=prev(r->protectedFree.end());}it->second.push_back(mod.rule(b));}
    else{s>>quoted(b);auto* t=mod.rule(b);if(a=="dependencies")r->deps.push_back(t);else if(a=="requires")r->requires_.push_back(t);else if(a=="unlocks")r->unlocks.push_back(t);else if(a=="disables")r->disables.push_back(t);else if(a=="reenables")r->reenables.push_back(t);else if(a=="getOneFree")r->free.push_back(t);else if(a=="lookup"){if(r->lookup)throw runtime_error("multiple lookup");r->lookup=t;}else throw runtime_error("unknown edge");}
   }else if(cmd=="K"||cmd=="D"||cmd=="I"||cmd=="B"||cmd=="O"){
    sealed=true;s>>quoted(id);
    if(cmd=="K"){if(!world.save.isResearched(mod.rule(id),false)){world.save._discovered.push_back(mod.rule(id));sortReserchVector(world.save._discovered);}}
    else if(cmd=="D"){world.save.removeDiscoveredResearch(mod.rule(id));world.save.setResearchRuleStatus(id,RuleResearch::RESEARCH_STATUS_DISABLED);}
    else if(cmd=="I"){int n;s>>n;if(!s||n<0)throw runtime_error("bad stock");world.base.stock.quantities[id]=n;}
    else if(cmd=="B")world.base.functions.set(mod.function(id));
    else world.base.ongoing.push_back({mod.rule(id)});
   }else if(cmd=="PLAN"){
    sealed=true;size_t limit,depth;s>>quoted(id)>>limit>>depth;
    if(!s||limit>20000||depth>128)throw runtime_error("invalid planning budget");
    plan(world,mod,id,limit,depth);return 0;
   }else throw runtime_error("unknown command");
   if(!s)throw runtime_error("invalid command");
   string extra;if(s>>extra)throw runtime_error("unexpected field");
  }
  throw runtime_error("missing PLAN");
 }catch(const exception& e){cerr<<"native research adapter: "<<e.what()<<'\n';return 2;}
}
