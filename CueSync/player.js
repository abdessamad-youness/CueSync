(() => {
 'use strict';
 if(globalThis.cueSyncStyleV17)return;
 const ids=new WeakMap();
 const youtube=/(^|\.)youtube(?:-nocookie)?\.com$/.test(location.hostname);
 const defaults=cueSyncDraw.defaults;
 let session=null,serial=0,revision=0;
 const ad=v=>!!v.closest('.ad-showing,.ad-interrupting');
 function route(){
  const u=new URL(location.href);
  return youtube?u.pathname+'|'+(u.searchParams.get('v')||''):u.pathname+u.search+u.hash.split('?')[0].replace(/^#t=.*/,'');
 }
 function idOf(v){
  const key=route();
  let record=ids.get(v);
  if(!record||record.key!==key){
   record={key,id:String(++serial)};ids.set(v,record);
  }
  return record.id;
 }
 function describe(v){
  const main=youtube&&v.closest('#movie_player');
  const heading=main&&document.querySelector('ytd-watch-metadata h1,#above-the-fold h1')?.textContent.trim();
  const label=v.title||v.getAttribute('aria-label')||v.closest('figure')?.querySelector('figcaption')?.textContent.trim();
  const page=document.title.replace(/^\(\d+\)\s*/,'').replace(/\s*[-–]\s*YouTube$/i,'');
  return (heading||(main&&page)||label||page||'Untitled video').slice(0,200);
 }
 function scan(){
  const options=[];
  for(const v of document.querySelectorAll('video')){
   if(v.error||!v.readyState||!v.videoWidth||ad(v))continue;
   const r=v.getBoundingClientRect(),css=getComputedStyle(v);
   if(r.width<2||r.height<2||css.visibility==='hidden'||+css.opacity===0)continue;
   const area=Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left))*Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top));
   if(!area && v.paused && v!==session?.v)continue;
   const main=youtube&&v.closest('#movie_player');
   options.push({v,id:idOf(v),title:describe(v),site:location.hostname.replace(/^www\./,''),duration:v.duration,time:v.currentTime,
    paused:v.paused,width:v.videoWidth,height:v.videoHeight,score:(main?1e10:0)+area*(v.paused?1:3)});
  }
  return options.sort((a,b)=>b.score-a.score);
 }
 function fileKey(v){
  const ytID=new URL(location.href).searchParams.get('v');
  if(youtube && ytID && v.closest('#movie_player'))return 'youtube/'+ytID;
  const path=/^https?:/i.test(v.currentSrc)?new URL(v.currentSrc).pathname:'';
  return JSON.stringify([location.origin,route(),path,describe(v),Math.round(v.duration||0),Array.from(document.querySelectorAll('video')).indexOf(v)]);
 }
 function valid(s){
  if(!s||!s.v.isConnected||(s.captions&&!s.captions.owns()))return false;
  if(youtube && ad(s.v))return true;
  if(idOf(s.v)!==s.id)return false;
  const v=s.v;
  if(youtube||ad(v)||!v.readyState||!v.currentSrc)return true;
  if(v.currentSrc!==s.src){
   // Preserve a quality switch if the title and runtime still agree.
   if(describe(v)!==s.title||!Number.isFinite(v.duration)||Math.abs(v.duration-s.duration)>1.5){
    ids.delete(v);return false;
   }
   s.src=v.currentSrc;
  }
  return true;
 }
 function canLoad(s){return s===session && valid(s) && s.v.readyState>0 && !s.v.error && !ad(s.v)}
 async function memory(op,key,data={}){
  const reply=await chrome.runtime.sendMessage({app:'cueSyncMemory',op,key,...data});
  if(!reply?.ok)throw Error('Local storage unavailable.');
  return reply.value;
 }
 function persist(s,op){
  if(s.private || !s.ready)return;
  if((op==='save'||op==='tune')&&!s.remember)return;
  const params={};
  if(op==='style')params.style=s.style;
  if(op==='save')params.tracks=s.tracks.map(t=>t?.file||null);
  if(op==='save'||op==='tune')params.tune=s.tracks.map(t=>t?.tune||null);
  if(op==='save'&&!s.tracks.some(Boolean))op='delete';
  memory(op,s.key,params).then(()=>{
   if(session===s&&s.warning){s.warning='';revision++}
  }).catch(()=>{
   if(session===s){
    s.warning='Could not update saved data. Your current tracks still work in this tab.';
    if(op==='save')s.remember=false;
    revision++;
   }
  });
 }
 function unlock(){
  if(!session)return;
  const s=session;
  session=null;revision++;
  s.panel?.close();s.events.abort();s.drop?.stop();s.draw?.stop();s.captions?.stop();
  s.mutations?.disconnect();
 }
 function guard(){
  if(session&&!valid(session))unlock();
 }
 function redraw(s){revision++;s.draw?.refresh()}
 function install(s,slot,file){
  const other=s.tracks[1-slot]?.file;
  if(other&&other.cues.length===file.cues.length&&file.cues.every((c,i)=>{
   const b=other.cues[i];
   return b.a===c.a&&b.b===c.b&&b.text===c.text;
  }))throw Error('These subtitles are already in Track '+(2-slot)+'. Choose a different file.');
  s.tracks[slot]=cueSyncTiming.track(file);
  s.tracks[slot].version=revision+1;
  s.archive=null;s.ticket++;s.panel?.refresh();redraw(s);persist(s,'save');
 }
 async function dropped(s,files,notice){
  const slot=s.slot,ticket=++s.ticket;
  try{
   const file=await cueSyncFiles.read(files,s.encoding[slot]);
   if(ticket!==s.ticket||session!==s)return;
   if(!canLoad(s))throw Error('Confirm this video again before adding subtitles.');
   if(file.archive){
    s.archive=file.archive;revision++;
    notice('Open CueSync to pick a file from the ZIP.');
    return;
   }
   install(s,slot,file);
   notice('CueSync 1.8 · Track '+(slot+1)+' · '+file.name.slice(0,80));
  }catch(e){if(ticket===s.ticket&&session===s)notice(e.message,'error')}
 }
 async function lock(choice){
  if(choice.id===session?.id)return;
  unlock();
  const s=session={...choice,src:choice.v.currentSrc,key:fileKey(choice.v),slot:0,encoding:['auto','auto'],tracks:[null,null],
   style:{...defaults},exclusive:true,legacy:false,remember:false,private:!!chrome.extension?.inIncognitoContext,warning:'',events:new AbortController(),ticket:0,ready:false};
  const opts={signal:s.events.signal,capture:true};
  for(const event of ['popstate','hashchange','yt-navigate-finish','yt-page-data-updated'])window.addEventListener(event,guard,opts);
  window.addEventListener('pagehide',unlock,opts);
  s.v.addEventListener('loadedmetadata',guard,opts);
  s.mutations=new MutationObserver(guard);
  for(let parent=s.v.parentElement;parent;parent=parent.parentElement)s.mutations.observe(parent,{childList:true});
  if(!s.private){
   try{
    const record=await memory('read',s.key);
    if(record?.style)for(const k of Object.keys(defaults))if(k in record.style)s.style[k]=record.style[k];
    if(record?.tracks?.some(Boolean)){
     s.tracks=record.tracks.map((file,i)=>file?cueSyncTiming.track(file,record.tune?.[i]):null);
     s.remember=true;
     if(!s.tracks[0])s.slot=1;
    }
   }catch{s.warning='Memory unavailable. Changes will last for this tab only.';s.private=true}
  }
  if(session!==s||!valid(s)){guard();return}
  function conflict(){
   if(s===session&&!s.legacy){s.legacy=true;revision++}
  }
  s.captions=cueSyncCaptions.attach(s.v,youtube,guard,conflict);
  s.ready=true;
  s.drop=cueSyncDrop.attach(s.v,()=>canLoad(s),(files,notice)=>dropped(s,files,notice),conflict);
  s.panel=cueSyncTranscript.create(s,m=>{
   receive({id:s.id,slot:s.slot,...m}).catch(e=>s.drop.notice(e.message,'error'));
  },()=>canLoad(s));
  s.draw=cueSyncDraw.create(s.v,()=>{
   guard();
   return session===s?{tracks:s.tracks,style:s.style,ad:ad(s.v),exclusive:s.exclusive}:null;
  },s.captions);
  redraw(s);
 }
 function state(s){
  return {exclusive:s.exclusive,legacy:s.legacy,panel:s.panel.isOpen(),locked:s.id,slot:s.slot,encoding:s.encoding[s.slot],revision,style:s.style,warning:s.warning,
   private:s.private,remember:s.remember,archive:s.archive?.names||null,
   tracks:s.tracks.map(t=>t?{name:t.file.name,version:t.version||0,charset:t.file.charset,count:t.file.cues.length,example:t.file.cues[0].text.slice(0,84),check:cueSyncTiming.check(t,s.v.duration),visible:t.tune.visible}:null)};
 }
 async function receive(m){
  guard();
  if(m.type==='scan'){
   const options=scan().map(({v,...o})=>o);
   return {options,locked:session?.ready?session.id:'',revision,
    hint:options.length?'':document.querySelector('.ad-showing,.ad-interrupting')?'Waiting for the ad to finish.':
     document.querySelector('video')?'Start playback and bring the video into view.':
      document.querySelector('iframe')?'If the video is embedded, open it directly on the video site.':'Start a video on this page to continue.'};
  }
  if(m.type==='forgetAll'){
   if(chrome.extension?.inIncognitoContext)throw Error('Unavailable in private browsing.');
   await memory('forgetAll','');
   if(session){session.remember=false;session.style={...defaults};session.warning='';redraw(session)}
   return {cleared:true};
  }
  if(m.type==='lock'){
   const choice=scan().find(v=>v.id===m.id);
   if(!choice)return {changed:true};
   await lock(choice);
  }
  const s=session;
  if(!s?.ready||m.id!==s.id||!valid(s))return {changed:true};
  const t=s.tracks[s.slot];
  if(m.type==='unlock'){unlock();return {locked:''}}
  if(m.type==='select'){
   s.ticket++;s.slot=m.slot===1?1:0;s.archive=null;s.panel.refresh();revision++;
  }else if(m.slot!=null&&m.slot!==s.slot)throw Error('The selected track changed. Try again.');
  switch(m.type){
   case 'applyStyle':{
    if(!canLoad(s))throw Error('Wait for the video to load or the ad to finish, then click Apply again.');
    if(!s.tracks.some(Boolean))throw Error('No file is loaded here. Choose your subtitles with Browse files.');
    if(!s.tracks.some(t=>t?.tune.visible))throw Error('Show a track first to apply its appearance.');
    if(m.sources&&m.sources.some((v,i)=>v!==(s.tracks[i]?(s.tracks[i].version??0):null)))
     throw Error('The subtitle file changed. Check the filename and apply again.');
    const next=cueSyncDraw.validate(m.style);
    const prev=s.style;
    let proof;
    try{
     s.style=next;
     proof=s.draw.apply();
    }catch(err){
     s.style=prev;
     s.draw.cancelSample();
     throw err;
    }
    s.panel.syncStyle();revision++;
    if(!s.private){
     try{await memory('style',s.key,{style:next});s.warning=''}
     catch{s.warning='Updated in this tab. Local saving failed.'}
    }
    if(session!==s||!valid(s))return {changed:true};
    return {...state(s),proof};
   }
   case 'preview':s.draw.sample();break;
   case 'panel':s.panel.open();revision++;break;
   case 'closePanel':s.panel.close();revision++;break;
   case 'export':
    if(!t)throw Error('Load subtitles first.');
    return {...cueSyncTiming.srt(t),name:t.file.name};
   case 'load':
    if(!canLoad(s))return {changed:true};
    install(s,s.slot,{name:m.name,charset:m.charset,cues:m.cues});break;
   case 'pick':{
    if(!s.archive)throw Error('Drop the ZIP again.');
    const id=++s.ticket;
    const file=await s.archive.pick(m.index,s.encoding[s.slot]);
    if(id!==s.ticket||!canLoad(s))return {changed:true};
    install(s,s.slot,file);break;
   }
   case 'cancelArchive':s.archive=null;s.ticket++;revision++;break;
   case 'clear':
    s.ticket++;s.tracks[s.slot]=null;s.archive=null;s.panel.refresh();redraw(s);persist(s,'save');break;
   case 'style':
    for(const k of Object.keys(defaults))if(k in m.style)s.style[k]=m.style[k];
    redraw(s);
    s.panel.syncStyle();
    if(m.test && !s.tracks.some(tr=>cueSyncTiming.at(tr,s.v.currentTime)))s.draw.sample();
    persist(s,'style');break;
   case 'remember':
    if(s.private)throw Error('Saving is unavailable for this tab.');
    s.remember=!!m.value;revision++;persist(s,s.remember?'save':'delete');break;
   case 'encoding':s.encoding[s.slot]=m.value;revision++;break;
   case 'exclusive':s.exclusive=!!m.value;redraw(s);break;
   case 'visible':
    if(!t)throw Error('Load a subtitle file first.');
    t.tune.visible=!!m.value;
    s.draw.cancelSample();s.panel.refresh();redraw(s);persist(s,'tune');break;
  }
  return state(s);
 }
 globalThis.cueSyncStyleV17=async request=>{
  if(request.type!=='applyStyle')return {error:'Invalid appearance command.'};
  try{return await receive(request)}catch(e){return {error:e.message}}
 };
 chrome.runtime.onMessage.addListener((m,_,reply)=>{
  if(m.app!=='cueSync')return;
  receive(m).then(reply,e=>reply({error:e.message||'Try again.'}));
  return true;
 });
})();
