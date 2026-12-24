(() => {
 'use strict';
 const faces={sans:'Arial, sans-serif',serif:'Georgia, serif',mono:'Consolas, monospace',system:'system-ui, sans-serif'};
 const defaults={size:100,lift:10,opacity:74,face:'sans',primary:'#ffffff',secondary:'#ffe18a',bold:true,outline:true};
 function validate(raw){
  const style={...defaults};
  for(const k of ['primary','secondary']){
   if(!/^#[0-9a-f]{6}$/i.test(raw[k]))throw Error('Select a valid subtitle color.');
   style[k]=raw[k];
  }
  for(const [k,min,max] of [['size',60,180],['lift',2,75],['opacity',0,100]]){
   if(!Number.isFinite(raw[k])||raw[k]<min||raw[k]>max)throw Error('Check the appearance values.');
   style[k]=raw[k];
  }
  style.face=Object.hasOwn(faces,raw.face)?raw.face:'sans';
  style.bold=!!raw.bold;style.outline=!!raw.outline;
  return style;
 }
 const nativeTracks=new WeakMap();
 function create(video,read,captions){
  let native,timeout,raf,previous='',geometry='',appearance='',sampleEnd=0,sampleTimer,example=null;
  const listeners=new AbortController();
  const host=document.createElement('cuesync-overlay');
  host.style.cssText='all:initial;visibility:visible!important;opacity:1!important;filter:none!important;box-sizing:content-box!important;min-height:0!important;height:auto!important;min-width:0!important;animation:none!important;transition:none!important;position:fixed!important;inset:auto!important;margin:0!important;padding:0!important;border:0!important;max-width:none!important;max-height:none!important;background:transparent!important;color:white!important;overflow:visible!important;pointer-events:none!important;z-index:2147483647!important;display:block!important;text-align:center!important;transform:translateY(-100%)!important;';
  host.setAttribute('data-cuesync-session',captions.key);
  const root=host.attachShadow({mode:'closed'});
  function makeLabels(){
   root.replaceChildren();
   return [0,1].map(()=>{
   const row=document.createElement('div'),span=document.createElement('span');
   row.style.cssText='line-height:1.46;overflow-wrap:anywhere';
   span.dir='auto';
   span.style.cssText='white-space:pre-line;unicode-bidi:plaintext;padding:.1em .28em;border-radius:.14em;box-decoration-break:clone;-webkit-box-decoration-break:clone;';
   row.append(span);root.append(row);return span;
  });
  }
  let labels=makeLabels();
  function disableNative(){
   if(!native)return;
   while(native.cues?.length)native.removeCue(native.cues[0]);
   native.mode='disabled';native=null;captions.useNative(false);previous='';
  }
  function detach(){
   if(host.hasAttribute('popover')){try{host.hidePopover()}catch{}host.removeAttribute('popover')}
   host.remove();previous='';
  }
  function attach(fs){
   const parent=fs&&fs!==video?fs:document.documentElement;
   if(host.parentNode!==parent)parent.append(host);
   if(fs===video){
    try{
     host.popover='manual';
     if(!host.matches(':popover-open'))host.showPopover();
     return host.matches(':popover-open');
    }catch{return false}
   }
   if(host.hasAttribute('popover')){try{host.hidePopover()}catch{}host.removeAttribute('popover')}
   return true;
  }
  function update(force=false){
   clearTimeout(timeout);
   const state=read();
   if(!state)return;
   const {tracks,style,ad}=state,fs=document.fullscreenElement;
   const playing=tracks.some(Boolean)&&!video.paused&&!video.ended&&!document.hidden;
   if(playing)timeout=setTimeout(update,Math.max(12,Math.round(28/Math.max(1,video.playbackRate))));
   const show=!ad && (!document.hidden||fs) && (!fs||fs.contains(video));
   // The automatic sample must yield to dialogue, including on seek.
   const dialogue=!show||video.ended?['','']:tracks.map(t=>cueSyncTiming.at(t,video.currentTime));
   if(example&&dialogue.some(Boolean)){clearTimeout(sampleTimer);example=null;sampleEnd=0}
   const sample=show&&performance.now()<sampleEnd;
   captions.sync(state.exclusive&&!ad&&!video.ended&&(sample||tracks.some(t=>t?.tune.visible)),force);
   const texts=sample?(example||['Subtitle preview','معاينة الترجمة']):dialogue;
   if(texts[0]&&texts[1]&&cueSyncTiming.sameLine(texts[0],texts[1]))texts[1]='';
   const text=texts.filter(Boolean).join('\n');
   if(!text){disableNative();if(host.isConnected)detach();return}
   const key=JSON.stringify(texts);
   if(!force && host.isConnected && previous===key)return;
   if(!attach(fs)){
    detach();
    if(!native){
     captions.useNative(true);
     native=nativeTracks.get(video)||video.addTextTrack('subtitles','CueSync');
     nativeTracks.set(video,native);native.mode='showing';
    }
    if(native.cues?.[0]?.text!==text){
     while(native.cues?.length)native.removeCue(native.cues[0]);
     native.addCue(new VTTCue(0,Infinity,text.replaceAll('&','&amp;').replaceAll('<','&lt;')));
    }
    return;
   }
   disableNative();
   previous=key;
   const r=video.getBoundingClientRect();
   const base={left:0,top:0};
   const rect=[r.left-base.left,r.top-base.top,r.width,r.height,style.size,style.lift].join('/');
   if(rect!==geometry){
    geometry=rect;
    host.style.setProperty('left',r.left-base.left+r.width*.04+'px','important');
    host.style.setProperty('width',r.width*.92+'px','important');
    host.style.setProperty('top',r.top-base.top+r.height*(1-style.lift/100)+'px','important');
    const px=Math.max(10,Math.min(r.width*.036,r.height*.065)*style.size/100);
    for(const el of labels){
     el.parentNode.style.setProperty('font-size',px+'px','important');
     el.style.setProperty('font-size',px+'px','important');
    }
   }
   const sk=JSON.stringify(style);
   for(const [i,label] of labels.entries()){
    if(label.textContent!==texts[i])label.textContent=texts[i];
    label.parentNode.style.display=texts[i]?'block':'none';
    if(force||appearance!==sk){
     label.style.setProperty('-webkit-text-fill-color',i?style.secondary:style.primary,'important');
     Object.assign(label.style,{fontFamily:faces[style.face]||faces.sans,fontWeight:style.bold?'700':'400',
      backgroundColor:'rgba(4,8,16,'+style.opacity/100+')',color:i?style.secondary:style.primary,
      textShadow:style.outline?'-1px -1px 1px #000,1px -1px 1px #000,-1px 1px 1px #000,1px 1px 1px #000':'none'});
    }
   }
   appearance=sk;
  }
  function refresh(){update(true)}
  function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;refresh()})}
  function sample(lines=null){
   example=lines;
   clearTimeout(sampleTimer);sampleEnd=performance.now()+2800;refresh();
   sampleTimer=setTimeout(()=>{sampleEnd=0;refresh()},2800);
  }
  // A successful receipt is based on the actual subtitle elements in the player.
  function apply(){
   const {tracks,style,ad}=read();
   if(ad||document.hidden)throw Error('Bring the video into view and wait for the movie to start.');
   const vr=video.getBoundingClientRect();
   if(vr.width<2||vr.height<2||vr.bottom<=0||vr.right<=0||vr.top>=innerHeight||vr.left>=innerWidth)
    throw Error('Scroll the locked video into view and try again.');
   clearTimeout(sampleTimer);sampleEnd=0;example=null;
   // Recreate the text nodes even while paused or reapplying the same settings.
   detach();disableNative();geometry='';appearance='';labels=makeLabels();
   if(!tracks.some(t=>t?.tune.visible))throw Error('Choose a visible subtitle file first.');
   const active=!video.ended&&tracks.some(t=>cueSyncTiming.at(t,video.currentTime));
   if(active)refresh();
   else sample(tracks.map(t=>t?.tune.visible?'CueSync · '+t.file.cues[0].text.slice(0,70):''));
   if(native)throw Error('This fullscreen mode uses browser styling. Exit fullscreen and apply again.');
   const hr=host.getBoundingClientRect(),hs=getComputedStyle(host);
   const visible=labels.filter(el=>el.textContent);
   if(!host.isConnected||!visible.length||hs.display==='none'||hs.visibility!=='visible'||Number(hs.opacity)===0||
      !hr.width||!hr.height||hr.bottom<=vr.top||hr.top>=vr.bottom||hr.bottom<=0||hr.top>=innerHeight||
      hr.right<=0||hr.left>=innerWidth||hr.left>=vr.right||hr.right<=vr.left)
    throw Error('The video overlay is hidden. Bring the player into view and try again.');
   const expectedSize=Math.max(10,Math.min(vr.width*.036,vr.height*.065)*style.size/100);
   const expectedBottom=vr.top+vr.height*(1-style.lift/100);
   // A transformed player can establish a separate coordinate space for fixed elements.
   if(Math.abs(hr.bottom-expectedBottom)>1 || Math.abs(hr.left-(vr.left+vr.width*.04))>1){
    host.style.setProperty('top',(parseFloat(host.style.top)+expectedBottom-hr.bottom)+'px','important');
    host.style.setProperty('left',(parseFloat(host.style.left)+vr.left+vr.width*.04-hr.left)+'px','important');
   }
   if(Math.abs(host.getBoundingClientRect().bottom-expectedBottom)>2)throw Error('This player overrode subtitle position. Exit fullscreen and retry.');
   for(const [i,el] of labels.entries()){
    if(!el.textContent)continue;
    const css=getComputedStyle(el),box=el.getBoundingClientRect();
    const hex=i?style.secondary:style.primary;
    const rgb='rgb('+hex.slice(1).match(/../g).map(c=>parseInt(c,16)).join(', ')+')';
    const alpha=css.backgroundColor.startsWith('rgba(')?parseFloat(css.backgroundColor.split(',').at(-1)):1;
    if(!box.width||!box.height||Math.abs(parseFloat(css.fontSize)-expectedSize)>.15||css.color!==rgb||
     css.webkitTextFillColor!==rgb||Math.abs(alpha-style.opacity/100)>.005||css.fontFamily!==faces[style.face]||
     css.fontWeight!==(style.bold?'700':'400')||(css.textShadow==='none')===style.outline)
     throw Error('The player did not render the requested style. Refresh the page and try again.');
   }
   const message=!active?'Style applied. Showing a sample during this gap.':
    'Applied to the video · '+Math.round(expectedSize)+' px · '+style.lift+'% above the bottom.';
   return {verified:true,message};
  }
  const opts={signal:listeners.signal};
  for(const e of ['play','pause','ended','seeking','seeked','ratechange','loadedmetadata','emptied','playing'])video.addEventListener(e,refresh,opts);
  for(const e of ['resize','scroll'])window.addEventListener(e,schedule,{...opts,capture:true,passive:true});
  for(const e of ['fullscreenchange','visibilitychange'])document.addEventListener(e,refresh,opts);
  const resize=new ResizeObserver(schedule);resize.observe(video);
  const changes=new MutationObserver(schedule);
  for(let el=video;el;el=el.parentElement)changes.observe(el,{attributes:true,attributeFilter:['class','style','hidden']});
  return {refresh,sample,apply,cancelSample(){sampleEnd=0;clearTimeout(sampleTimer);refresh()},stop(){
   clearTimeout(timeout);clearTimeout(sampleTimer);cancelAnimationFrame(raf);listeners.abort();resize.disconnect();changes.disconnect();
   detach();disableNative();
  }};
 }
 globalThis.cueSyncDraw={create,defaults,faces,validate};
})();
