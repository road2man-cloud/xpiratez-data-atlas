#include "XPZV78PackagePlan.h"
#include <iostream>
#include <cstdlib>
#include <set>
#include <utility>
using namespace XPZV78;
static void Check(bool ok,const char* msg) {
 if(!ok){std::cerr<<msg<<"\n";std::exit(1);}
}
int main() {
 // Synthetic keys only; this test allocates no actual S2 DB IDs.
 using Key=std::pair<int,int>;
 std::set<Key> dbOccupied,resourceOccupied;
 auto db=[&](PackageKind k,int id){return !dbOccupied.count(Key(k,id));};
 auto res=[&](PackageKind k,int id){return !resourceOccupied.count(Key(k,id));};
 PackagePlan p={};
 Check(BuildPackagePlan(9,9,db,res,p),"separate DB tables");
 Check(p.entries[0].id==9&&p.entries[1].id==65545&&
       p.entries[2].id==9&&p.entries[3].id==9,"native resource key mapping");
 Check(std::string(PackageName(p.entries[0].kind))=="Geometries"&&
       std::string(PackageName(p.entries[2].kind))=="Binds"&&
       std::string(PackageName(p.entries[3].kind))=="Skeletons","resource names");
 for(unsigned i=0;i<4;++i)Check(p.entries[i].stream==i,"stream mapping");
 const PackagePlan good=p;
 for(const auto& e:good.entries) {
  resourceOccupied.insert(Key(e.kind,e.id));
  Check(!BuildPackagePlan(9,9,db,res,p),"reject occupied resource");
  Check(SamePackagePlan(p,good),"failed plan must not publish");
  resourceOccupied.clear();
 }
 for(auto k:{GeometryPackage,SkeletonPackage}) {
  dbOccupied.insert(Key(k,9));
  Check(!BuildPackagePlan(9,9,db,res,p),"reject occupied DB record");
  dbOccupied.clear();
 }
 Check(!BuildPackagePlan(65536,9,db,res,p),"reject overlapping part ID");
 Check(!BuildPackagePlan(0,9,db,res,p),"reject zero geometry ID");
 Check(!BuildPackagePlan(9,0,db,res,p),"reject zero skeleton ID");
 auto unknown=[](PackageKind,int){return false;};
 Check(!BuildPackagePlan(9,9,unknown,res,p),"fail closed unknown DB");
 Check(!BuildPackagePlan(9,9,db,unknown,p),"fail closed unknown resource");
 Check(BuildPackagePlan(65535,2147483647,db,res,p)&&p.entries[1].id==131071,
       "maximum supported packed geometry key");
 Check(!PackageName(static_cast<PackageKind>(99)),"reject unknown kind");
 std::cout<<"PACKAGE_PLAN_OK entries=4 packages=3 native_package_write=UNTESTED native_db_insert=UNTESTED\n";
}
