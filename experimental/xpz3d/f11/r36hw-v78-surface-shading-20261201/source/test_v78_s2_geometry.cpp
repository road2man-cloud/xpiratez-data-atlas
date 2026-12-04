#include "XPZV78GeometryInput.h"
#include <iostream>
#include <stdexcept>
#include <fstream>
#include <iterator>
using namespace XPZV78;
int main(int argc,char** argv){
 if(argc!=3)throw std::runtime_error("expected two XSV1 parts");
 uint32_t total=0,verts=0;
 for(int i=1;i<argc;++i){
  std::FILE* f=std::fopen(argv[i],"rb");Part p;
  bool ok=f&&ReadPart(f,p);if(f)std::fclose(f);
  if(!ok||p.header.material!=static_cast<uint32_t>(i-1))throw std::runtime_error("invalid part");
  total+=p.header.triangles;verts+=p.header.vertices;
  std::ifstream stream(argv[i],std::ios::binary);
  std::vector<unsigned char> bytes((std::istreambuf_iterator<char>(stream)),{});
  // Test representative new format failures; do not rerun the XPZC suite.
  for(int mutation=0;mutation<5;++mutation){
   auto bad=bytes;
   if(mutation==0)bad[0]=0;
   if(mutation==1)bad.pop_back();
   if(mutation==2)bad.push_back(0);
   if(mutation==3)bad[16+72]=63;
   if(mutation==4){bad[bad.size()-1]=255;bad[bad.size()-2]=255;}
   std::FILE* tmp=std::tmpfile();if(!tmp)throw std::runtime_error("tmpfile");
   if(std::fwrite(bad.data(),1,bad.size(),tmp)!=bad.size()){std::fclose(tmp);throw std::runtime_error("write");}
   std::rewind(tmp);Part rejected;bool accepted=ReadPart(tmp,rejected);std::fclose(tmp);
   if(accepted||!rejected.vertices.empty())throw std::runtime_error("invalid data accepted");
  }
 }
 if(total!=2100||verts!=1476)throw std::runtime_error("unexpected totals");
 std::cout<<"XSV1 input accepted: "<<total<<" triangles, "<<verts<<" stored vertices; 10 malformed inputs rejected\n";
}
