#include "XPZV78BindInput.h"
#include <array>
#include <algorithm>
#include <fstream>
#include <iterator>
#include <iostream>
#include <stdexcept>
using namespace XPZV78;
using Mat=std::array<double,16>;
static void need(bool ok,const char* m){if(!ok)throw std::runtime_error(m);}
static Mat mult(const Mat& a,const Mat& b){
 Mat r{};for(int i=0;i<4;++i)for(int j=0;j<4;++j)for(int k=0;k<4;++k)r[i*4+j]+=a[i*4+k]*b[k*4+j];return r;
}
static Mat local(const BindBone& b){
 const double x=b.rot[0],y=b.rot[1],z=b.rot[2],w=b.rot[3];
 return {1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),b.pos[0],
  2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),b.pos[1],
  2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y),b.pos[2],0,0,0,1};
}
static double identityError(const Mat& m){double e=0;for(int i=0;i<16;++i)e=std::max(e,std::abs(m[i]-(i%5==0?1.:0.)));return e;}
int main(int argc,char** argv){
 need(argc==2,"expected XSB1");
 std::FILE* f=std::fopen(argv[1],"rb");std::vector<BindBone> bones;
 bool ok=f&&ReadBindInput(f,bones);if(f)std::fclose(f);need(ok,"bind input rejected");
 std::vector<Mat> global(63);double maxError=0;
 for(size_t i=0;i<bones.size();++i){
  const auto& b=bones[i];Mat a=local(b),inv{};
  std::copy(b.inverse,b.inverse+16,inv.begin());
  global[i]=b.parent<0?a:mult(global[b.parent],a);
  double e=identityError(mult(global[i],inv));need(e<1e-5,"rest identity mismatch");
  maxError=std::max(maxError,e);
  std::cout<<i<<" "<<b.name<<" restResidual="<<e<<"\n";
 }
 std::ifstream stream(argv[1],std::ios::binary);std::vector<unsigned char> bytes((std::istreambuf_iterator<char>(stream)),{});
 auto rejected=[&](std::vector<unsigned char> data){
  std::FILE* tmp=std::tmpfile();need(tmp!=nullptr,"tmpfile");
  need(std::fwrite(data.data(),1,data.size(),tmp)==data.size(),"write");
  std::rewind(tmp);std::vector<BindBone> out;bool accepted=ReadBindInput(tmp,out);std::fclose(tmp);
  need(!accepted&&out.empty(),"invalid input accepted");
 };
 auto put=[&](size_t off,uint32_t v){auto b=bytes;for(int k=0;k<4;++k)b[off+k]=static_cast<unsigned char>(v>>(8*k));rejected(b);};
 put(0,0);put(4,62);put(8,171);put(12,1);put(16+64,0);put(16+172+64,1);
 put(16+68,0x7fc00000u);put(16+80,0x7f800000u);put(16+96,0x40000000u);put(16+108+60,0);
 auto trunc=bytes;trunc.pop_back();rejected(trunc);auto extra=bytes;extra.push_back(0);rejected(extra);
 std::cout<<"63 rest matrices passed; maxResidual="<<maxError<<"; 12 malformed inputs rejected\n";
}
