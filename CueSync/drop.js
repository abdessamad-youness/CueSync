// Installed in the extension's isolated world and enabled only for the locked video.
(() => {
 if(globalThis.cueSyncDrop) return;
 function attach(target,valid,onFile,onConflict){
  let panel,badge,hideTimer,dragging=false;
  const events=new AbortController();
  // Older CueSync builds register their own window-level drag listeners.
  // During a competing drag create a visible, dedicated form control on
  // the locked video. Previous builds leave drops on form controls alone.
  let surface=null,surfaceTimer;
  function releaseSurface(){
   clearTimeout(surfaceTimer);surface?.remove();surface=null;
  }
  function keepSurface(){
   clearTimeout(surfaceTimer);surfaceTimer=setTimeout(releaseSurface,1300);
  }
  function legacyDrag(node){
   if(node===panel||node.localName!=='div'||node.id||node.className||node.childNodes.length)return false;
   const css=node.style;
   if(css.position!=='fixed'||css.display!=='grid'||css.pointerEvents!=='none'||
      css.zIndex!=='2147483647'||css.boxSizing!=='border-box'||css.placeItems!=='center'||
      css.backgroundColor!=='rgba(7, 20, 43, 0.6)'||!css.boxShadow.includes('101, 236, 208'))return false;
   const a=target.getBoundingClientRect(),b=node.getBoundingClientRect();
   return ['x','y','width','height'].every(k=>Math.abs(a[k]-b[k])<2);
  }
  const watch=new MutationObserver(records=>{
   if(surface||!records.some(r=>r.type==='attributes'?legacyDrag(r.target):Array.from(r.addedNodes).some(legacyDrag))||!valid())return;
   const fs=document.fullscreenElement;
   if(fs===target||fs&&!fs.contains(target))return;
   const r=target.getBoundingClientRect(),base=fs?fs.getBoundingClientRect():{left:0,top:0};
   surface=document.createElement('input');
   surface.type='button';surface.tabIndex=-1;
   surface.value='CueSync 1.8   •   Drop subtitles here';
   surface.style.cssText='all:initial;display:block!important;position:fixed!important;box-sizing:border-box!important;z-index:2147483647!important;pointer-events:auto!important;background:#0c1b31ed!important;border:3px solid #6cedcd!important;color:#6cedcd!important;text-align:center!important;cursor:copy!important;font:bold 16px system-ui!important;';
   Object.assign(surface.style,{left:r.left-base.left+'px',top:r.top-base.top+'px',width:r.width+'px',height:r.height+'px'});
   (fs||document.documentElement).append(surface);
   keepSurface();onConflict();
  });
  function observe(){
   watch.disconnect();releaseSurface();
   watch.observe(document.documentElement,{childList:true});
   const fs=document.fullscreenElement;
   if(fs&&fs!==target&&fs.contains(target))watch.observe(fs,{childList:true});
  }
  observe();
  document.addEventListener('fullscreenchange',observe,{signal:events.signal});
  function dismiss(){
   clearTimeout(hideTimer);
   panel?.remove();
   dragging=false;
  }
  function notice(text,kind='success'){
   clearTimeout(hideTimer);
   dragging=kind==='drag';
   const fullscreen=document.fullscreenElement;
   if(fullscreen===target || (fullscreen && !fullscreen.contains(target)))return;
   const parent=fullscreen||document.documentElement;
   if(!panel){
    panel=document.createElement('div');
    panel.style.cssText='all:initial;display:grid!important;position:fixed!important;pointer-events:none!important;z-index:2147483647!important;place-items:center;box-sizing:border-box;';
    badge=document.createElement('span');
    badge.setAttribute('role','status');
    badge.style.cssText='font:600 15px/1.45 system-ui,sans-serif;background:#0b1729f5;border-radius:12px;padding:12px 18px;max-width:88%;overflow-wrap:anywhere;box-shadow:0 5px 25px #0006;text-align:center;';
    panel.attachShadow({mode:'closed'}).append(badge);
   }
   const r=target.getBoundingClientRect();
   const base=fullscreen?fullscreen.getBoundingClientRect():{left:0,top:0};
   Object.assign(panel.style,{left:r.left-base.left+'px',top:r.top-base.top+'px',width:r.width+'px',height:r.height+'px',
    background:dragging?'#07142b99':'transparent',boxShadow:dragging?'inset 0 0 0 3px #65ecd0':'none'});
   badge.style.color=kind==='error'?'#ffb8b3':'#80f0d9';
   badge.textContent=text;
   if(panel.parentNode!==parent)parent.append(panel);
   hideTimer=setTimeout(dismiss,dragging?900:kind==='error'?3800:1900);
  }
  function overVideo(e){
   if(!e.isTrusted || !e.dataTransfer?.types.includes('Files'))return false;
   const r=target.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom)return false;
   if(e.target instanceof HTMLVideoElement && e.target!==target)return false;
   if(e.target!==surface&&e.target.closest?.('input,textarea,[contenteditable="true"]'))return false;
   return true;
  }
  function handle(e){
   if(!overVideo(e)){
    releaseSurface();if(dragging)dismiss();
    return;
   }
   if(surface){
    if(e.type==='drop')releaseSurface();
    else keepSurface();
   }
   if(!valid()){
    if(e.type==='drop')notice('Confirm the current video in CueSync first.','error');
    else e.dataTransfer.dropEffect='none';
    return;
   }
   // Filenames only become available on drop. Leave unrelated uploads to the site.
   if(e.type==='drop' && !Array.from(e.dataTransfer.files).some(f=>/\.(srt|vtt|ass|ssa|txt|zip)$/i.test(f.name))){
    dismiss();return;
   }
   e.preventDefault();
   e.stopImmediatePropagation();
   if(e.type==='drop'){
    const files=Array.from(e.dataTransfer.files);
    dismiss();
    onFile(files,notice);
   }else{
    e.dataTransfer.dropEffect='copy';
    if(!surface)notice('CueSync 1.8 · Drop subtitles here','drag');
   }
  }
  const opts={capture:true,signal:events.signal};
  for(const type of ['dragenter','dragover','drop'])window.addEventListener(type,handle,opts);
  for(const type of ['dragleave','dragend'])window.addEventListener(type,e=>{
   if(!e.relatedTarget){
    if(dragging)dismiss();
    if(e.type==='dragend')releaseSurface();
   }
  },opts);
  return {notice,stop(){ events.abort();watch.disconnect();releaseSurface();dismiss(); }};
 }
 globalThis.cueSyncDrop={attach};
})();
