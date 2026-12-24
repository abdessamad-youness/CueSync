// Single-disk ZIP reader. Nothing is extracted to the filesystem.
(() => {
 'use strict';
 const check=(ok,explanation='Invalid or damaged ZIP file.')=>{if(!ok)throw Error(explanation)};
 const table=Uint32Array.from({length:256},(_,i)=>{
  for(let n=0;n<8;n++)i=i&1?0xedb88320^(i>>>1):i>>>1;
  return i;
 });
 function crc(bytes){
  let c=0xffffffff;
  for(const x of bytes)c=table[(c^x)&255]^(c>>>8);
  return (c^0xffffffff)>>>0;
 }
 async function expand(bytes,size){
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader=stream.getReader(),out=new Uint8Array(size);
  let length=0;
  try{
   for(;;){
    const {value,done}=await reader.read();
    if(done)break;
    if(length+value.length>size){await reader.cancel();throw Error()}
    out.set(value,length);length+=value.length;
   }
   check(length===size);
   return out;
  }catch{throw Error('Could not unpack this ZIP entry. Try extracting the subtitle manually.')}
 }
 function open(bytes,accepted,limit){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
  let end=bytes.length-22;
  for(;end>=Math.max(0,bytes.length-65557);end--){
   if(u32(end)===0x06054b50 && end+22+u16(end+20)===bytes.length)break;
  }
  check(end>=Math.max(0,bytes.length-65557));
  check(!u16(end+4)&&!u16(end+6)&&u16(end+8)===u16(end+10),'Multi-part archives are unsupported.');
  const count=u16(end+10),items=[];
  check(count<=250,'Choose a ZIP with 250 entries or fewer.');
  let offset=u32(end+16);
  check(offset+u32(end+12)<=end);
  for(let i=0;i<count;i++){
   check(offset+46<=end && u32(offset)===0x02014b50);
   const nameLen=u16(offset+28),next=offset+46+nameLen+u16(offset+30)+u16(offset+32);
   check(next<=end);
   const name=new TextDecoder().decode(bytes.subarray(offset+46,offset+46+nameLen));
   if(accepted.test(name) && !/(^|\/)(__MACOSX\/|\._)/i.test(name)){
    items.push({name:name.slice(-256),flags:u16(offset+8),method:u16(offset+10),crc:u32(offset+16),
     packed:u32(offset+20),size:u32(offset+24),at:u32(offset+42)});
   }
   offset=next;
  }
  check(items.length,'No subtitle files in this ZIP.');
  async function pick(index,encoding){
   const item=items[index];check(item);
   const {name,at,size,packed,method,flags}=item;
   check(!(flags&1),'Password-protected ZIP entries are unsupported.');
   check(size>0 && size<=limit,'Each subtitle must be nonempty and at most 8 MB.');
   check(at+30<=end && u32(at)===0x04034b50 && method===u16(at+8));
   check(method===0 || method===8,'Use a stored or Deflate ZIP archive.');
   const start=at+30+u16(at+26)+u16(at+28);
   check(start+packed<=u32(end+16));
   const part=bytes.subarray(start,start+packed);
   const data=method===0?part:await expand(part,size);
   check(data.length===size && crc(data)===item.crc);
   return cueSyncFiles.fromBytes(name,data,encoding);
  }
  return {names:items.map(i=>i.name),pick};
 }
 globalThis.cueSyncZip={open};
})();
