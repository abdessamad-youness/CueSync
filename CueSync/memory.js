// Runs on the extension origin only. The website never owns the database.
(() => {
 'use strict';
 function db(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('CueSyncLocal',1);
   req.onupgradeneeded=()=>{
    req.result.createObjectStore('items');
    req.result.createObjectStore('index');
   };
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error);
  });
 }
 async function transaction(run){
  const store=await db();
  try{
   return await new Promise((resolve,reject)=>{
    const tx=store.transaction(['items','index'],'readwrite');
    let value;
    tx.oncomplete=()=>resolve(value);
    tx.onabort=()=>reject(tx.error||Error('Storage unavailable'));
    const a=tx.objectStore('items'),b=tx.objectStore('index');
    try{run(a,b,v=>{value=v})}catch(e){tx.abort();reject(e)}
   });
  }finally{store.close()}
 }
 const budget=48*1024*1024;
 async function action(m){
  // Only retain a digest of the media identifier. No browsing log or full URLs.
  const key=m.key?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(m.key))),n=>n.toString(16).padStart(2,'0')).join(''):'';
  if(m.op==='forgetAll')return transaction((data,index)=>{data.clear();index.clear()});
  if(m.op==='style')return transaction(data=>data.put(m.style,'style'));
  if(!key)throw Error('Missing video');
  if(m.op==='read')return transaction((data,index,finish)=>{
   const reply={};
   for(const k of ['style',key,'tune'+key]){
    data.get(k).onsuccess=e=>{reply[k===key?'tracks':k==='style'?'style':'tune']=e.target.result};
   }
   finish(reply);
  });
  if(m.op==='delete')return transaction((data,index)=>{
   data.delete(key);data.delete('tune'+key);index.delete(key);
  });
  if(m.op==='tune')return transaction((data,index)=>{
   index.get(key).onsuccess=e=>{if(e.target.result)data.put(m.tune,'tune'+key)};
  });
  if(m.op==='save'){
   const size=new Blob([JSON.stringify(m.tracks)]).size;
   if(size>budget)throw Error('Record too large');
   return transaction((data,index)=>{
    index.getAll().onsuccess=e=>{
     const all=e.target.result.filter(x=>x.key!==key).sort((x,y)=>x.time-y.time);
     let usage=all.reduce((n,x)=>n+x.size,size);
     while(all.length && (usage>budget || all.length>=20)){
      const old=all.shift();
      data.delete(old.key);data.delete('tune'+old.key);index.delete(old.key);
      usage-=old.size;
     }
     data.put(m.tracks,key);data.put(m.tune,'tune'+key);
     index.put({key,size,time:Date.now()},key);
    };
   });
  }
  throw Error('Unknown operation');
 }
 let queue=Promise.resolve();
 chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m.app!=='cueSyncMemory'||sender.id!==chrome.runtime.id)return;
  queue=queue.then(()=>action(m)).then(value=>reply({ok:true,value}),()=>reply({ok:false})).catch(()=>{});
  return true;
 });
})();
