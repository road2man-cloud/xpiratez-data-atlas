#include "XPZV78ResourcePlan.h"
#include <memory>
#include <iostream>
#include <cstdlib>
using namespace XPZV78;
static void Check(bool ok,const char* message) {
 if(!ok){std::cerr<<message<<"\n";std::exit(1);}
}
struct CloseFile { void operator()(std::FILE* f) const noexcept { if(f)std::fclose(f); } };
using File=std::unique_ptr<std::FILE,CloseFile>;
int main(int argc,char** argv) {
 Check(argc==4,"expected head body bind paths");
 File a(std::fopen(argv[1],"rb")),b(std::fopen(argv[2],"rb")),
      c(std::fopen(argv[3],"rb"));
 Check(a&&b&&c,"open");
 Part parts[2];std::vector<BindBone> bones;
 Check(ReadResourceInputs(a.get(),b.get(),c.get(),parts,bones),"combined input/slot contract");
 size_t entries=0;
 for(const auto& p:parts) {
  std::vector<LoadWeight> flat;
  Check(MakeLoadWeights(p,63,flat),"native weight plan");
  Check(flat.size()==p.vertices.size()*4,"weight count");
  for(size_t i=0;i<flat.size();++i) {
   Check(flat[i].vertex==static_cast<int>(i/4),"no gaps in native vertex order");
   Check(flat[i].bone==p.vertices[i/4].joints[i%4],"joint preserved");
   Check(flat[i].weight==p.vertices[i/4].weights[i%4],"weight preserved");
  }
  entries+=flat.size();
 }
 Check(entries==5904,"combined weight entries");
 int k0=-1,k1=-1;
 Check(GeometryResourceKeys(65535,k0,k1)&&k0==65535&&k1==131071,"max valid geometry key");
 Check(!GeometryResourceKeys(65536,k0,k1),"reject overlapping key");
 Check(!GeometryResourceKeys(0,k0,k1),"reject zero key");
 Check(!GeometryResourceKeys(-1,k0,k1),"reject negative key");
 std::rewind(a.get());std::rewind(b.get());std::rewind(c.get());
 Check(!ReadResourceInputs(b.get(),a.get(),c.get(),parts,bones),"reject reversed slots");
 std::vector<LoadWeight> bad;
 Part altered=parts[0];altered.vertices[0].joints[0]=63;
 Check(!MakeLoadWeights(altered,63,bad),"reject invalid joint");
 Check(!MakeLoadWeights(parts[0],62,bad),"reject mismatched skeleton");
 altered=parts[0];altered.vertices[0].weights[0]=2;
 Check(!MakeLoadWeights(altered,63,bad),"reject invalid weight");
 altered=parts[0];altered.indices.pop_back();
 Check(!ValidateResourcePart(altered),"reject incomplete triangle");
 altered=parts[0];altered.indices[0]=static_cast<uint16_t>(altered.vertices.size());
 Check(!ValidateResourcePart(altered),"reject out-of-range triangle");
 altered=parts[0];altered.header.material=1;
 Check(!ValidateResourcePart(altered),"reject incorrect slot dimensions");
 altered=parts[0];altered.vertices[0].uv[0]=20.f;
 Check(!ValidateResourcePart(altered),"reject UV overflow");
 altered=parts[0];altered.vertices[0].normal[0]=2.f;
 Check(!ValidateResourcePart(altered),"reject invalid normal");
 altered=parts[0];altered.vertices[0].pos[0]=100.f;
 Check(!ValidateResourcePart(altered),"reject invalid position");
 altered=parts[0];altered.header.magic[0]='?';
 Check(!ValidateResourcePart(altered),"reject bad header");
 altered=parts[0];altered.vertices.pop_back();
 Check(!ValidateResourcePart(altered),"reject mismatched vertex count");
 std::cout<<"RESOURCE_PLAN_OK parts=2 triangles=2100 bones=63 grouped_weight_records="<<entries
          <<" native_serialization=UNTESTED native_render=UNTESTED\n";
}
