#include "XPZCStaticPacket.h"
#include <fstream>
#include <iterator>
#include <iostream>
#include <limits>
#include <stdexcept>
using namespace XPZ3DR138E;
using Bytes=std::vector<unsigned char>;
static void require(bool ok,const char* msg){if(!ok)throw std::runtime_error(msg);}
static void put(Bytes& b,size_t at,uint32_t v){require(at+4<=b.size(),"fixture offset");for(unsigned i=0;i<4;++i)b[at+i]=static_cast<unsigned char>(v>>(8*i));}
static bool parse(const Bytes& bytes){
 std::FILE* f=std::tmpfile();require(f!=nullptr,"tmpfile");
 require(std::fwrite(bytes.data(),1,bytes.size(),f)==bytes.size(),"fixture write");
 std::rewind(f);StaticPacket p{};const char* reason=nullptr;bool ok=ReadStaticPacket(f,p,reason);std::fclose(f);
 if(ok)require(p.header.triangles==2100&&p.parts.size()==p.header.groups,"decoded totals");
 else require(p.parts.empty(),"partial output escaped");
 return ok;
}
int main(int argc,char** argv){
 require(argc==2,"packet argument");
 std::ifstream in(argv[1],std::ios::binary);require(bool(in),"input file");
 Bytes valid((std::istreambuf_iterator<char>(in)),{});require(parse(valid),"actual packet rejected");
 unsigned rejected=0;
 auto mutate=[&](size_t offset,uint32_t v){auto b=valid;put(b,offset,v);require(!parse(b),"invalid mutation accepted");++rejected;};
 mutate(0,0);mutate(4,3);mutate(8,0);mutate(8,49);mutate(12,2099);mutate(12,2101);
 for(size_t i=16;i<32;i+=4)mutate(i,1);
 mutate(32,6);mutate(36,0);mutate(36,0xffffffffu);mutate(36,2101);mutate(40,0);mutate(40,0xffffffffu);mutate(44,0x01000000u);
 mutate(48,0x7fc00000u);mutate(48,0x7f800000u);mutate(48,0xff800000u);mutate(48,0x42c80000u);mutate(48,0xc2c80000u);
 for(size_t n:{size_t(0),size_t(31),size_t(32),size_t(47),size_t(48),valid.size()-1}){Bytes b(valid.begin(),valid.begin()+n);require(!parse(b),"truncated fixture accepted");++rejected;}
 auto extra=valid;extra.push_back(0);require(!parse(extra),"trailing data accepted");++rejected;
 std::cout<<"Actual XPZC accepted; "<<rejected<<" malformed fixture cases rejected\n";
}
