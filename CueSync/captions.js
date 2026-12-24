(() => {
 'use strict';
 // Coordinate copies in different extension worlds without exposing file data.
 const owner='data-cuesync-session',scope='data-cuesync-captions',old='data-cuesync-older';
 function attach(video,youtube,onLost,onLegacy){
  const key=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16)).join('-');
  const other=new Set();
  let active=false,player=null,fs=null,found=false,stopped=false,native=false;
  const html=document.documentElement;
  const attrs=(el,attr,value)=>{
   if(!el)return;
   if(value){if(el.getAttribute(attr)!==key)el.setAttribute(attr,key)}
   else if(el.getAttribute(attr)===key)el.removeAttribute(attr);
  };
  const owns=()=>video.getAttribute(owner)===key;
  const watchOwner=new MutationObserver(()=>{if(!owns())onLost()});
  attrs(video,owner,true);
  watchOwner.observe(video,{attributes:true,attributeFilter:[owner]});
  // CSS only. Never toggle YouTube's CC setting or change the site's text track modes.
  const sheet=new CSSStyleSheet();
  const target='['+scope+'="'+key+'"]';
  sheet.replaceSync(`
   ${target} :is(.ytp-caption-window-container,.ytp-caption-window,.caption-window,.ytp-caption-segment){
    opacity:0!important; visibility:hidden!important; pointer-events:none!important
   }
   video${target}::-webkit-media-text-track-container { display:none!important }
   video${target}::cue { color:transparent!important; background-color:transparent!important; text-shadow:none!important }
   [${old}="${key}"] { clip-path:inset(100%)!important; pointer-events:none!important }
  `);
  function isEarlierOverlay(node,rect){
   if(!node.matches('cuesync-overlay,div')||node.getAttribute(owner)===key)return false;
   // 1.0–1.4 used unlabelled shadow hosts. Match their specific inline layout,
   // attachment point and alignment to this video. Leave ordinary page divs alone.
   const css=node.style;
   if(node.childNodes.length||node.id||node.className||(css.all!=='initial'&&css.colorScheme!=='initial')||css.position!=='fixed'||
      css.zIndex!=='2147483647'||css.pointerEvents!=='none'||css.textAlign!=='center'||
      css.transform!=='translateY(-100%)'||css.display!=='block'||!css.width.endsWith('px'))return false;
   if(Math.abs(parseFloat(css.width)-rect.width*.92)>1.5)return false;
   const base=node.parentElement===fs?fs.getBoundingClientRect():{left:0,top:0};
   const left=parseFloat(css.left),bottom=parseFloat(css.top);
   return [base,{left:0,top:0}].some(offset=>
    Math.abs(left+offset.left-rect.left-rect.width*.04)<1.5&&
    bottom+offset.top>=rect.top-1&&bottom+offset.top<=rect.bottom+1);
  }
  function scan(){
   if(stopped||!owns()||!active&&found)return;
   const parents=fs&&fs!==html&&fs!==video?[html,fs]:[html];
   const candidates=parents.flatMap(parent=>Array.from(parent.children)).filter(el=>
    el.getAttribute(owner)!==key&&(el.localName==='cuesync-overlay'||(el.localName==='div'&&el.style.zIndex==='2147483647')));
   const rect=candidates.length?video.getBoundingClientRect():null;
   // Earlier versions can take another video tick to reposition their overlay
   // after a resize. Its identity stays the same until that player unlocks.
   const current=new Set(candidates.filter(node=>other.has(node)||isEarlierOverlay(node,rect)));
   if(current.size&&!found){found=true;onLegacy()}
   if(!active)return;
   for(const prev of other)if(!current.has(prev)){attrs(prev,old,false);other.delete(prev)}
   for(const node of current){attrs(node,old,true);other.add(node)}

  }
  const watchChildren=new MutationObserver(scan);
  function release(){
   active=false;
   watchChildren.disconnect();
   attrs(video,scope,false);attrs(player,scope,false);player=null;fs=null;
   for(const node of other)attrs(node,old,false);
   other.clear();
   if(document.adoptedStyleSheets.includes(sheet))
    document.adoptedStyleSheets=document.adoptedStyleSheets.filter(s=>s!==sheet);
  }
  function listen(){
   fs=document.fullscreenElement;
   watchChildren.disconnect();
   watchChildren.observe(html,{childList:true});
   if(fs&&fs!==video&&fs!==html)watchChildren.observe(fs,{childList:true});
   scan();
  }
  function sync(enabled,force=false){
   if(stopped||!owns())return;
   if(!enabled){
    const changed=active;
    if(changed)release();
    if(!found&&(force||changed||fs!==document.fullscreenElement))listen();
    return;
   }
   if(active&&!force&&fs===document.fullscreenElement)return;
   active=true;
   if(!document.adoptedStyleSheets.includes(sheet))document.adoptedStyleSheets.push(sheet);
   const next=youtube?video.closest('#movie_player,.html5-video-player'):null;
   if(next!==player){attrs(player,scope,false);player=next}
   attrs(player,scope,true);
   attrs(video,scope,!native);
   listen();
  }
  return {
   sync,owns,key,
   useNative(value){
    if(native===value)return;
    native=value;
    if(active&&owns())attrs(video,scope,!native);
   },
   stop(){
    stopped=true;
    watchOwner.disconnect();
    release();
    attrs(video,owner,false);
   }
  };
 }
 globalThis.cueSyncCaptions={attach};
})();
