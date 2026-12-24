(() => {
 'use strict';
 const T=cueSyncTiming;
 function stamp(sec){return T.stamp(sec).replace(',','.').replace(/^00:/,'')}
 function create(s,action,canUse){
  const v=s.v;
  let host,root,rows,follow=true,first=0,lastKey='',pauseEach=false,repeating=false,stopAt=null;
  let watch,flashTimer,autoTimer,prior=null,query='',seekTarget=null,pausedLine=-1;
  const opts={signal:s.events.signal};
  const tr=()=>s.tracks[s.slot];
  const position=()=>T.position(tr(),v.currentTime);
  function node(tag,text,cls){
   const el=document.createElement(tag);
   if(text!=null)el.textContent=text;
   if(cls)el.className=cls;
   return el;
  }
  function button(name,handler){
   const el=node('button',name);el.type='button';
   el.onclick=e=>{e.stopPropagation();try{handler()}catch(err){feedback(err.message)}};
   return el;
  }
  const ui={};
  function feedback(msg){
   if(!host)return;
   clearTimeout(flashTimer);ui.status.textContent=msg;
   flashTimer=setTimeout(()=>{if(host)ui.status.textContent=''},3200);
  }
  function navigation(which){
   if(!tr()||!canUse())throw Error('Wait until the video is ready.');
   const pos=position();
   let i=typeof which==='number'?which:pos.i;
   if(which==='prev')i=pos.finished?pos.i:pos.i-1;
   if(which==='next')i=pos.active?pos.i+1:pos.i;
   if(which==='repeat'&&pausedLine>=0)i=pausedLine;
   const c=T.times(tr(),i);
   if(!c||c.a>=v.duration||c.b<=0)throw Error('No playable line in that direction.');
   pausedLine=-1;prior=null;stopAt=null;
   seekTarget=i;
   v.currentTime=Math.max(0,c.a);
   if(repeating||pauseEach)stopAt=c;
   v.play().catch(()=>feedback('Press Play on the video to continue.'));
   paint(true);
  }
  function monitor(){
   clearTimeout(autoTimer);
   if(!host||!tr()||(!pauseEach&&!repeating)||v.paused||v.ended||!canUse())return;
   if(!v.seeking){
    const now=v.currentTime;
    if(!stopAt){
     const p=position();
     if(!p.finished)stopAt=p;
    }
    if(stopAt && now>=stopAt.b && prior!==null && prior<stopAt.b){
     const i=stopAt.i;stopAt=null;prior=null;
     if(repeating){
      try{navigation(i)}catch{repeating=false;paint(true)}
     }else{
      pausedLine=i;v.pause();paint(true);return;
     }
    }
    prior=now;
   }
   autoTimer=setTimeout(monitor,20);
  }
  v.addEventListener('seeking',()=>{
   prior=null;pausedLine=-1;
   if(seekTarget===null)stopAt=null;
  },opts);
  v.addEventListener('seeked',()=>{seekTarget=null;monitor();paint(true)},opts);
  v.addEventListener('play',()=>{pausedLine=-1;monitor()},opts);
  function attach(){
   if(!host)return;
   const fs=document.fullscreenElement;
   const parent=fs&&fs!==v&&fs.contains(v)?fs:document.documentElement;
   if(host.parentNode!==parent)parent.append(host);
   if(fs===v){
    try{host.popover='manual';if(!host.matches(':popover-open'))host.showPopover()}catch{}
   }else if(host.hasAttribute('popover')){try{host.hidePopover()}catch{}host.removeAttribute('popover')}
  }
  document.addEventListener('fullscreenchange',attach,opts);
  function showList(){
   if(!host||!tr())return;
   const data=T.find(tr(),query,first,v.currentTime);
   rows.replaceChildren();
   for(const entry of data.list){
    const b=button(null,()=>navigation(entry.i));
    b.className='cue';b.dataset.line=entry.i;
    const text=node('span',entry.text);
    text.dir='auto';
    b.append(node('time',stamp(T.mapped(tr(),entry.a))),text);
    rows.append(b);
   }
   if(!data.list.length)rows.append(node('p','No matching lines.'));
   ui.back.disabled=!first;ui.more.disabled=first+75>=data.total;
   ui.pages.textContent=data.total?(first+1)+'–'+(first+data.list.length)+' of '+data.total:'0 results';
   lastKey='';rows.scrollTop=0;
  }
  function paint(force=false){
   if(!host)return;
   const track=tr();
   if(!track){close();return}
   const pos=position();
   const key=[pos.i,pos.active,track.tune.delay,track.tune.scale,pauseEach,repeating,s.slot,follow,v.paused].join('/');
   if(!force&&key===lastKey)return;
   if(follow&&!query&&first!==Math.floor(pos.i/75)*75){first=Math.floor(pos.i/75)*75;showList()}
   lastKey=key;
   ui.title.textContent='Track '+(s.slot+1)+' · '+track.file.name;
   ui.loop.setAttribute('aria-pressed',String(repeating));
   ui.pause.setAttribute('aria-pressed',String(pauseEach));
   ui.follow.setAttribute('aria-pressed',String(follow));
   ui.play.textContent=v.paused?'Play':'Pause';
   const active=new Set(T.active(track,v.currentTime));
   for(const row of rows.children){
    const index=Number(row.dataset.line);
    if(!Number.isInteger(index))continue;
    row.setAttribute('aria-current',String(active.has(index)));
    if(index===pos.i&&follow){
     const top=row.offsetTop,bottom=top+row.offsetHeight;
     if(top<rows.scrollTop||bottom>rows.scrollTop+rows.clientHeight)rows.scrollTop=top-rows.clientHeight*.3;
    }
   }
  }
  function syncStyle(){
   if(!host)return;
   ui.color.value=s.slot?s.style.secondary:s.style.primary;
   ui.size.value=s.style.size;ui.lift.value=s.style.lift;
  }
  function refresh(){
   if(!host)return;
   stopAt=null;prior=null;pausedLine=-1;seekTarget=null;
   if(!tr()){close();return}
   if(ui.track!==tr()){
    ui.track=tr();query='';ui.search.value='';follow=true;first=Math.floor(position().i/75)*75;
    pauseEach=false;repeating=false;
   }
   syncStyle();showList();paint(true);monitor();
  }
  function close(){
   clearTimeout(autoTimer);clearTimeout(flashTimer);clearInterval(watch);
   host?.remove();host=null;pauseEach=false;repeating=false;prior=null;stopAt=null;
  }
  function open(){
   if(host)return;
   if(!tr())throw Error('Load subtitles to open the transcript.');
   host=node('div');
   host.style.cssText='all:initial;position:fixed!important;inset:0 0 0 auto!important;margin:0!important;width:min(360px,96vw)!important;height:100dvh!important;padding:0!important;border:0!important;display:block!important;z-index:2147483647!important;box-shadow:0 0 30px #04091670!important;';
   root=host.attachShadow({mode:'closed'});
   const css=node('style',[
    '*{box-sizing:border-box} main{height:100%;padding:14px;background:#101827;color:white;font:14px/1.4 system-ui;display:flex;flex-direction:column;gap:9px;color-scheme:dark}',
    'header,footer,div{display:flex;align-items:center;justify-content:space-between;gap:6px} small{color:#70ecd2;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;display:block}',
    'button,input{font:inherit;font-size:13px;color:#f5fbff;background:#1b293c;border:1px solid #3b4b5e;padding:7px 9px;border-radius:7px;min-width:0}button{cursor:pointer}button:hover,button:focus-visible{border-color:#75e9d2}button:disabled{opacity:.5}',
    'button[aria-current=true],button[aria-pressed=true]{border-color:#65ecd0;background:#183d43;color:#a5ffec}div button{flex:1} output{width:90px;text-align:center}',
    'section{position:relative;flex:1;overflow:auto;overscroll-behavior:contain;min-height:0}.cue{margin:0 0 5px;display:flex;gap:8px;align-items:baseline;width:100%;text-align:left;background:#142135;overflow-wrap:anywhere}.cue span{flex:1;text-align:start;white-space:pre-line}time{font-size:11px;color:#8bdac9;font-variant-numeric:tabular-nums}p{margin:0;font-size:12px;color:#fcd892}p:empty{display:none}'
   ].join(''));
   const box=node('main'),heading=node('header'),actions=node('div'),modes=node('div'),foot=node('footer');
   const side=button('Move left',()=>{
    const left=side.textContent==='Move left';side.textContent=left?'Move right':'Move left';
    host.style.setProperty('inset',left?'0 auto 0 0':'0 0 0 auto','important');
   });
   heading.append(node('b','CueSync'),side,button('Close',()=>action({type:'closePanel'})));
   ui.title=node('small');ui.status=node('p');ui.status.setAttribute('role','status');
   ui.play=button('Play',()=>{if(v.paused)v.play().catch(()=>feedback('Use the player to start playback.'));else v.pause()});
   actions.append(button('Previous',()=>navigation('prev')),ui.play,button('Replay',()=>navigation('repeat')),button('Next',()=>navigation('next')));
   ui.loop=button('Loop line',()=>{
    repeating=!repeating;pauseEach=false;stopAt=null;prior=null;paint(true);
    if(repeating){navigation('repeat');monitor()}
   });
   ui.pause=button('Auto-pause',()=>{pauseEach=!pauseEach;repeating=false;stopAt=null;prior=null;paint(true);monitor()});
   ui.follow=button('Follow',()=>{follow=!follow;if(follow){query='';ui.search.value='';showList()}paint(true)});
   modes.append(ui.loop,ui.pause,ui.follow);
   ui.search=node('input');ui.search.type='search';ui.search.placeholder='Search transcript';ui.search.maxLength=150;
   ui.search.oninput=()=>{query=ui.search.value;first=0;follow=false;showList();paint(true)};
   rows=node('section');
   for(const ev of ['wheel','touchstart'])rows.addEventListener(ev,()=>{follow=false;paint(true)},{passive:true});
   ui.back=button('Back',()=>{first=Math.max(0,first-75);follow=false;showList();paint(true)});
   ui.more=button('More',()=>{first+=75;follow=false;showList();paint(true)});
   ui.pages=node('span');foot.append(ui.back,ui.pages,ui.more);
   const details=node('details'),looks=node('summary','Appearance on video');
   looks.style.cssText='cursor:pointer;color:#80ecd3';
   const addControl=(k,caption,type,min,max)=>{
    const wrap=node('div'),el=ui[k]=node('input');
    el.type=type;el.setAttribute('aria-label',caption);
    if(type==='range'){el.min=min;el.max=max;el.style.width='180px'}
    el.oninput=()=>{
     const prop=k==='color'?(s.slot?'secondary':'primary'):k;
     action({type:'style',style:{[prop]:type==='range'?el.valueAsNumber:el.value}});
    };
    wrap.append(node('span',caption),el);details.append(wrap);
   };
   details.append(looks);
   addControl('size','Size','range',60,180);addControl('lift','Height','range',2,75);
   addControl('color','Track color','color');
   details.append(button('Preview on video',()=>action({type:'preview'})));
   box.append(heading,ui.title,actions,modes,details,ui.status,ui.search,rows,foot);
   root.append(css,box);attach();refresh();
   watch=setInterval(()=>{if(canUse())paint()},180);
  }
  return {open,close,refresh,syncStyle,isOpen:()=>!!host};
 }
 globalThis.cueSyncTranscript={create};
})();
