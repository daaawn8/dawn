'use strict';
// Private to the tab: inspect names and structured metadata, never sample
// the recording or send a file anywhere. No title catalogue or fuzzy match.
const importFilter=(()=>{
 const KiB=1024, maxText=64*KiB, maxPacket=2*1024*KiB;
 const artistName=value=>{
  let v=String(value||'').normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,'').toLowerCase();
  if(/(?:^|[^a-z0-9])taylor[\s._\-/·•,–—]*swift(?:$|[^a-z0-9])/.test(v))return true;
  const compact=v.replace(/[\s·・‧.．•_\-–—]/g,'');
  return /(?:泰勒|泰萊|泰莱)(?:斯威夫特|史威夫特|絲威夫特|丝威夫特|斯威佛特|絲薇芙特)|泰勒[絲丝]/.test(compact)||
   /(?:^|[\s_.()[\]·,，\-])霉霉(?:$|[\s_.()[\]·,，\-])/.test(v)
 };
 const decoders=new Map();
 function decode(data,enc='utf-8'){
  try{if(!decoders.has(enc))decoders.set(enc,new TextDecoder(enc));return decoders.get(enc).decode(data)}catch{return ''}
 }
 const four=(b,p=0,n=4)=>String.fromCharCode(...b.subarray(p,p+n));
 const be=(b,p)=>b[p]*16777216+b[p+1]*65536+b[p+2]*256+b[p+3];
 const le=(b,p)=>b[p]+b[p+1]*256+b[p+2]*65536+b[p+3]*16777216;
 const sync=(b,p)=>[b[p],b[p+1],b[p+2],b[p+3]].reduce((v,x)=>v*128+(x&127),0);
 const hasText=(b)=>artistName(decode(b))||artistName(decode(b,'windows-1252'))||artistName(decode(b,'gb18030'));
 async function bytes(blob){
  if(blob.arrayBuffer)return new Uint8Array(await blob.arrayBuffer());
  return new Uint8Array(await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsArrayBuffer(blob)}))
 }
 function reader(file){
  let start=-1,cache=new Uint8Array(0),reads=0,spent=0;
  return {size:file.size,async read(p,n){
   if(!Number.isSafeInteger(p)||!Number.isSafeInteger(n)||p<0||n<0||p>file.size||n>maxPacket)throw Error('range');
   n=Math.min(n,file.size-p);
   if(p>=start&&p+n<=start+cache.length)return cache.subarray(p-start,p-start+n);
   const len=Math.min(file.size-p,Math.max(8*KiB,n));
   if(++reads>512||(spent+=len)>8*1024*KiB)throw Error('metadata budget');
   cache=await bytes(file.slice(p,p+len));start=p;return cache.subarray(0,n)
  }}
 }
 function stripUnsync(b){
  const out=new Uint8Array(b.length);let j=0;
  for(let i=0;i<b.length;i++){out[j++]=b[i];if(b[i]===255&&b[i+1]===0)i++}
  return out.subarray(0,j)
 }
 function mem(b){return {size:b.length,read:async(p,n)=>b.subarray(p,p+n)}}
 function idText(b){
  if(b.length<2)return false;
  const v=b.subarray(1);
  if(b[0]===0)return hasText(v);
  if(b[0]===1)return artistName(decode(v,v[0]===254&&v[1]===255?'utf-16be':'utf-16le'));
  return artistName(decode(v,b[0]===2?'utf-16be':'utf-8'))
 }
 const idKeys=new Set(['TPE1','TPE2','TIT2','TALB','TOPE','TP1','TP2','TT2','TAL','TOA']);
 async function id3(r,lo,hi){
  const hdr=await r.read(lo,10),ver=hdr[3],flags=hdr[5];
  if(hdr.length<10||four(hdr,0,3)!=='ID3'||ver<2||ver>4)return false;
  let p=lo+10,end=Math.min(hi,p+sync(hdr,6));
  if((flags&128)&&ver<4){
   if(end-p>maxPacket)return false;
   const plain=stripUnsync(await r.read(p,end-p));r=mem(plain);p=0;end=plain.length
  }
  if(ver===2&&flags&64)return false;
  if(ver>=3&&flags&64){const b=await r.read(p,4);if(b.length!==4)return false;p+=ver===4?sync(b,0):4+be(b,0)}
  const h=ver===2?6:10;
  for(let i=0;i<512&&p+h<=end;i++){
   const b=await r.read(p,h),id=four(b,0,ver===2?3:4);
   if(!/^[A-Z0-9]{3,4}$/.test(id))break;
   const n=ver===2?b[3]*65536+b[4]*256+b[5]:ver===3?be(b,4):sync(b,4);
   const f=ver===2?0:b[9];p+=h;
   if(p+n>end)break;
   if(idKeys.has(id)&&n>0&&((ver!==3||!(f&192))&&(ver!==4||!(f&12)))){
    let data=await r.read(p,Math.min(n,maxText));
    if(ver===4&&((flags&128)||(f&2)))data=stripUnsync(data);
    const prefix=ver===4?((f&64)?1:0)+((f&1)?4:0):ver===3&&(f&32)?1:0;
    if(idText(data.subarray(prefix)))return true
   }
   p+=n
  }
  return false
 }
 const vorbisKeys=new Set(['ARTIST','ALBUMARTIST','ALBUM ARTIST','TITLE','ALBUM','PERFORMER']);
 async function comments(r,p,end){
  if(p+4>end)return false;
  let b=await r.read(p,4);p+=4+le(b,0);if(p+4>end)return false;
  b=await r.read(p,4);const count=Math.min(4096,le(b,0));p+=4;
  for(let i=0;i<count&&p+4<=end;i++){
   const n=le(await r.read(p,4),0);p+=4;if(p+n>end)break;
   const key=await r.read(p,Math.min(n,64));const split=key.indexOf(61);
   if(split>0&&vorbisKeys.has(four(key,0,split).toUpperCase())&&artistName(decode(await r.read(p+split+1,Math.min(n-split-1,maxText)))))return true;
   p+=n
  }
  return false
 }
 async function flac(r,lo){
  let p=lo+4;
  for(let i=0;i<256&&p+4<=r.size;i++){
   const h=await r.read(p,4),n=h[1]*65536+h[2]*256+h[3];p+=4;
   if(p+n>r.size)break;
   if((h[0]&127)===4&&await comments(r,p,p+n))return true;
   if(h[0]&128)break;p+=n
  }
  return false
 }
 async function ogg(r){
  // Lacing reconstructs comment packets even when they cross page boundaries.
  const streams=new Map();let p=0;
  for(let page=0;page<96&&p+27<=r.size&&p<maxPacket+65536;page++){
   const h=await r.read(p,27);if(four(h)!=='OggS'||h[4]!==0)break;
   const num=h[26],serial=le(h,14);p+=27;if(p+num>r.size)break;
   const lace=await r.read(p,num);p+=num;
   const st=streams.get(serial)||{parts:[],length:0,packets:0,skip:false};streams.set(serial,st);
   for(const n of lace){
    if(p+n>r.size)return false;
    if(st.packets<3&&!st.skip){
     st.length+=n;
     if(st.length>maxPacket){st.skip=true;st.parts=[]}
     else if(n)st.parts.push(await r.read(p,n))
    }
    p+=n;
    if(n===255)continue;
    if(!st.skip&&st.parts.length&&st.packets<3){
     const packet=new Uint8Array(st.length);let at=0;for(const part of st.parts){packet.set(part,at);at+=part.length}
     const off=four(packet,0,8)==='OpusTags'?8:packet[0]===3&&four(packet,1,6)==='vorbis'?7:0;
     if(off)return comments(mem(packet),off,packet.length)
    }
    st.parts=[];st.length=0;st.skip=false;st.packets++
   }
   if([...streams.values()].every(s=>s.packets>=3))break
  }
  return false
 }
 async function riff(r){
  async function chunks(p,end,info){
   for(let i=0;i<512&&p+8<=end;i++){
    const h=await r.read(p,8),id=four(h),n=le(h,4);p+=8;if(p+n>end)break;
    if(info&&['IART','INAM','IPRD'].includes(id)&&hasText(await r.read(p,Math.min(n,maxText))))return true;
    if(!info&&id.toLowerCase()==='id3 '&&await id3(r,p,p+n))return true;
    if(!info&&id==='LIST'&&n>=4&&four(await r.read(p,4))==='INFO'&&await chunks(p+4,p+n,true))return true;
    p+=n+(n%2)
   }
   return false
  }
  return chunks(12,r.size,false)
 }
 async function mp4(r){
  let count=0;
  async function atoms(lo,end,depth,key=''){
   for(let p=lo;p+8<=end&&depth<8&&++count<=4096;){
    const h=await r.read(p,Math.min(16,end-p));let n=be(h,0),head=8;const id=four(h,4);
    if(n===1){if(h.length<16)break;n=be(h,8)*4294967296+be(h,12);head=16}
    if(n===0)n=end-p;if(!Number.isSafeInteger(n)||n<head||p+n>end)break;
    const start=p+head,stop=p+n;
    if(['moov','udta','ilst'].includes(id)&&await atoms(start,stop,depth+1))return true;
    if(id==='meta'&&start+4<=stop&&await atoms(start+4,stop,depth+1))return true;
    if(['©ART','aART','©nam','©alb'].includes(id)&&await atoms(start,stop,depth+1,id))return true;
    if(id==='data'&&key&&stop>=start+8){
     const type=be(await r.read(start,4),0)&0xffffff;
     if((type===1||type===2||type===0)&&artistName(decode(await r.read(start+8,Math.min(stop-start-8,maxText)),type===2?'utf-16be':'utf-8')))return true
    }
    p=stop
   }
   return false
  }
  return atoms(0,r.size,0)
 }
 async function blockedTags(file){
  try{
   const r=reader(file),first=await r.read(0,12);let lo=0;
   if(four(first,0,3)==='ID3'&&first.length>=10){
    if(await id3(r,0,r.size))return true;
    lo=10+sync(first,6)+(first[3]===4&&first[5]&16?10:0)
   }
   const h=lo>0&&lo+4<=r.size?await r.read(lo,12):first;
   if(four(h)==='fLaC'&&await flac(r,lo))return true;
   if(four(first)==='OggS'&&await ogg(r))return true;
   if(four(first)==='RIFF'&&four(first,8)==='WAVE'&&await riff(r))return true;
   if(['ftyp','moov','mdat','free','wide'].includes(four(first,4))&&await mp4(r))return true;
   if(r.size>=128){
    const tail=await r.read(r.size-128,128);
    if(four(tail,0,3)==='TAG')return [3,33,63].some(i=>hasText(tail.subarray(i,i+30)))
   }
  }catch{/* Unreadable or unsupported metadata must not block unrelated music. */}
  return false
 }
 return Object.freeze({blockedName:artistName,blockedTags})
})();
