#include "XPZV78OverlayPlan.h"
#include <cstdlib>
#include <iostream>
#include <memory>
#include <limits>
using namespace XPZV78;
struct CloseFile{void operator()(std::FILE* f)const noexcept{if(f)std::fclose(f);}};
static void Check(bool ok,const char* msg){if(!ok){std::cerr<<msg<<"\n";std::exit(1);}}
int main(int argc,char** argv) {
 Check(argc==3,"expected two geometry inputs");
 std::unique_ptr<std::FILE,CloseFile> a(std::fopen(argv[1],"rb")),b(std::fopen(argv[2],"rb"));
 Part p[2];Check(ReadPart(a.get(),p[0])&&ReadPart(b.get(),p[1]),"read existing geometry");
 auto syntheticFree=[](PackageKind,int){return true;};
 PackagePlan keys;
 Check(BuildPackagePlan(9,17,syntheticFree,syntheticFree,keys),"synthetic IDs");
 OverlayPlan o;
 Check(MakeOverlayPlan(keys,p,o)&&ValidOverlayPlan(o),"valid overlay");
 Check(o.geometryId==9&&o.skeletonId==17,"preserve explicit IDs");
 for(int k=0;k<3;++k) {
  float lo=100,hi=-100;
  for(const auto& part:p)for(uint16_t i:part.indices){
   float x=part.vertices[i].pos[k];if(x<lo)lo=x;if(x>hi)hi=x;
  }
  Check(o.size[k]==hi-lo&&o.center[k]==(hi+lo)*0.5f,"full extent bounds");
 }
 PackagePlan bad=keys;bad.entries[1].id=9;
 Check(!MakeOverlayPlan(bad,p,o),"reject aliased geometry key");
 bad=keys;bad.entries[3].stream=0;
 Check(!MakeOverlayPlan(bad,p,o),"reject wrong stream");
 OverlayPlan invalid=o;invalid.geometryId=65536;
 Check(!ValidOverlayPlan(invalid),"reject bad geometry id");
 invalid=o;invalid.skeletonId=0;Check(!ValidOverlayPlan(invalid),"reject bad skeleton id");
 invalid=o;invalid.size[1]=0;Check(!ValidOverlayPlan(invalid),"reject empty extent");
 invalid=o;invalid.center[1]=std::numeric_limits<float>::quiet_NaN();
 Check(!ValidOverlayPlan(invalid),"reject nonfinite center");
 invalid=o;invalid.size[0]=201;Check(!ValidOverlayPlan(invalid),"reject excessive extent");
 std::cout<<"OVERLAY_PLAN_OK geometry_table=10 skeleton_table=13 center="
          <<o.center[0]<<","<<o.center[1]<<","<<o.center[2]<<" size="
          <<o.size[0]<<","<<o.size[1]<<","<<o.size[2]
          <<" native_db_write=UNTESTED native_model=UNTESTED\n";
}
