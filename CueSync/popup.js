'use strict';
const $=id=>document.getElementById(id);
let tab,selected='',state=null,timer,scanning=false,pressing=false,optionsKey='',mode='files';
let localZip=null,reading=0,fileTarget,feedbackTimer,inflight=0;
const pages=['files','style'];
let styleDraft=null;
document.addEventListener('cuesync-theme',()=>{
 // Recalculate the preview position only. No calls to the video or storage for tracks.
 if(mode==='style' && state)paint(styleDraft||state.style);
});
function notice(msg){
 clearTimeout(feedbackTimer);
 $('notice').textContent=msg;$('notice').hidden=!msg;
 feedbackTimer=setTimeout(()=>{$('notice').hidden=true},3400);
}
const current=()=>state?.tracks[state.slot];
function clock(seconds){
 if(seconds==null||!Number.isFinite(seconds))return 'Live';
 const t=Math.max(0,Math.floor(seconds)),pad=n=>String(n).padStart(2,'0');
 return (t>=3600?Math.floor(t/3600)+':':'')+pad(Math.floor(t/60)%60)+':'+pad(t%60);
}
function error(text){$('error').textContent=text}
function message(data){
 return chrome.tabs.sendMessage(tab,{app:'cueSync',id:state?.locked||'',...data},{frameId:0});
}
function clearView(){
 document.body.classList.remove('compact');notice('');styleDraft=null;
 state=null;reading++;localZip=null;
 $('work').hidden=true;$('unlock').hidden=true;$('confirm').hidden=!selected;
 $('indicator').textContent=selected?'Confirm video':'Find video';
 $('welcome').hidden=!!selected;
 $('warning').textContent='';
 $('open').disabled=false;mode='files';
}
function disconnected(){
 clearInterval(timer);selected='';clearView();$('card').hidden=true;
 $('welcome').textContent='CueSync needs a regular web video tab. Browser settings, extension stores and protected pages cannot be scanned.';
}
function view(which){
 mode=which; document.body.classList.toggle('compact',mode!=='files');
 for(const key of pages){
  $(key+'Tab').setAttribute('aria-pressed',String(key===mode));
  $(key+'Page').hidden=key!==mode;
 }
 if(mode==='style'&&state)paint(styleDraft||state.style);
}
for(const k of pages)$(k+'Tab').onclick=()=>{
 error('');notice('');view(k);
};
function zipPanel(){
 const names=localZip?.names||state?.archive||[];
 const selectedEntry=$('entries').value;
 $('zipPanel').hidden=!names.length;
 $('zone').hidden=!!names.length;
 if(names.length){
  $('entries').replaceChildren(...names.map((name,i)=>new Option(name,i)));
  if(selectedEntry && names[selectedEntry])$('entries').value=selectedEntry;
  if(mode!=='files')view('files');
 }
}
function statusStyle(msg,kind=''){
 $('applied').textContent=msg;
 $('applied').className=kind;
}
function paint(style){
 const loaded=state.tracks.some(Boolean);
 const enabled=state.tracks.some(t=>t?.visible);
 $('styleEditor').hidden=!enabled;
 $('styleEmpty').hidden=enabled;
 $('applyStyle').disabled=!enabled;
 $('emptyTitle').textContent=loaded?'Your subtitles are hidden':state.legacy?'Another CueSync copy is active':'Add a subtitle file first';
 $('emptyHint').textContent=loaded?'Show your file on the video to change how it looks.':
  state.legacy?'Load your file here to style it in this copy of CueSync. Disable older copies and refresh the video tab to avoid conflicts.':
  'Drop your file here or browse for it. You can adjust the text once its filename appears.';
 $('styleOpen').textContent=loaded?'Show track '+(1+(current()?state.slot:state.tracks.findIndex(Boolean))):'Browse files';

 const who=state.tracks.map((t,i)=>t&&t.visible?i:-1).filter(i=>i>=0);
 for(const [i,color] of [style.primary,style.secondary].entries()){
  const track=state.tracks[i],demo=$('demo'+i);
  $('slot'+i).style.setProperty('--track',color);
  $('label'+i).textContent=track?.name||'';
  $('label'+i).title=track?.name||'';
  $('color'+i).hidden=!track?.visible;
  demo.hidden=!track?.visible;
  demo.textContent=track?.example||'';
  Object.assign(demo.style,{color,fontFamily:cueSyncDraw.faces[style.face],
   fontSize:Math.min(24,16*style.size/100)+'px',fontWeight:style.bold?'700':'400',
   textShadow:style.outline?'1px 1px 2px black,-1px -1px 1px black':'none',
   backgroundColor:'rgba(4,8,16,'+style.opacity/100+')'});
 }
 const height=Math.max(10,($('preview').clientHeight||125)-who.length*(Math.min(24,16*style.size/100)*1.35)-8);
 $('preview').style.paddingBottom=Math.max(6,Math.min(height,Math.round(style.lift*height/75)))+'px';
 for(const k of Object.keys(cueSyncDraw.defaults)){
  if(typeof style[k]==='boolean')$(k).checked=style[k];
  else if(String($(k).value)!==String(style[k]))$(k).value=style[k];
  const el=$(k);if(el.type==='range')el.style.setProperty('--fill',100*(el.valueAsNumber-Number(el.min))/(Number(el.max)-Number(el.min))+'%');
  if($(k+'Out'))$(k+'Out').textContent=style[k]+'%';
 }
}
function render(s){
 const changed=!state||s.locked!==state.locked||s.slot!==state.slot||s.tracks.some((t,i)=>
  t?.name!==state.tracks[i]?.name||t?.version!==state.tracks[i]?.version||t?.visible!==state.tracks[i]?.visible);
 if(changed){notice('');styleDraft=null;localZip=null;statusStyle('');}
 state=s;
 const item=current();
 $('welcome').hidden=$('confirm').hidden=true;
 $('work').hidden=$('unlock').hidden=false;
 $('indicator').textContent='Video locked';
 
 $('warning').textContent=s.warning;
 $('encoding').value=s.encoding;
 $('remember').disabled=s.private;$('remember').checked=s.remember;
 $('saveHelp').textContent=s.private?'Saving is unavailable here.':s.remember?'Keep files locally. Uncheck to forget this video.':'Save both tracks on this device.';
 for(let i=0;i<2;i++){
  const b=$('slot'+i),t=s.tracks[i];
  b.setAttribute('aria-pressed',String(s.slot===i));
  b.querySelector('strong').textContent=t?(t.visible?'':'Hidden · ')+t.name:'＋ Add file';
  b.title=t?.name||'Add subtitles';
 }
 $('panel').hidden=!item;
 $('status').textContent=item?item.count.toLocaleString()+(item.count===1?' line  ·  ':' lines  ·  ')+item.charset.toUpperCase():'';
 $('upload').classList.toggle('loaded',!!item);
 $('extras').hidden=!item;$('transcript').textContent=s.panel?'Close transcript':'Open transcript';
 $('check').hidden=!item?.check;$('check').textContent=item?.check||'';
 $('visible').checked=!!item?.visible;
 $('captionOptions').hidden=!s.tracks.some(Boolean)&&!s.legacy;
 $('exclusive').parentElement.hidden=!s.tracks.some(Boolean);
 $('hint').textContent=s.legacy?'Use Browse files in this popup.':'Or drop one file onto the video.';
 $('exclusive').checked=s.exclusive;
 $('legacy').hidden=!s.legacy;
 $('legacy').textContent=s.legacy?'Another copy of CueSync was detected. Disable older copies and refresh this tab.':'';
 paint(styleDraft||s.style);setDrag(false);zipPanel();
 if(changed||$('filesPage').hidden!==(mode!=='files'))view(mode);
}
async function scan(){
 if(scanning||pressing||inflight)return;
 scanning=true;
 try{
  const result=await message({type:'scan'});
  if(pressing||inflight)return;
  const {options,locked,hint,revision}=result;
  const active=options.find(o=>o.id===(locked||selected))||options[0];
  const next=active?.id||'';
  if(next!==selected)error('');
  selected=next;
  $('card').hidden=!active;
  if(!locked||locked!==selected){
   if(state)clearView();
   $('welcome').hidden=!!selected;
   $('indicator').textContent=selected?'Confirm video':'Find video';
   $('welcome').textContent=hint;
   $('confirm').hidden=!selected;
  }
  if(!active)return;
  $('title').title=$('title').textContent=active.title;
  $('site').textContent=active.site;
  $('state').textContent=active.paused?'Paused':'Playing';
  $('state').classList.toggle('paused',active.paused);
  $('info').textContent=clock(active.time)+' / '+clock(active.duration)+'  ·  '+active.width+' × '+active.height;
  const key=JSON.stringify(options.map(o=>[o.id,o.title]));
  if(key!==optionsKey){
   $('videos').replaceChildren(...options.map((o,i)=>new Option((i+1)+' · '+clock(o.duration)+' · '+o.title,o.id)));
   optionsKey=key;
  }
  $('videos').value=selected;$('videos').hidden=options.length<2||!!locked;
  if(locked===selected&&state?.revision!==revision)await send({type:'init',id:locked,slot:undefined});
 }finally{scanning=false}
}
async function send(data){
 inflight++;
 try{
  const s=await message({slot:state?.slot,...data});
  if(s.error){error(s.error);return false}
  if(s.changed||!s.locked){
   clearView();if(s.changed)error('Confirm the current video before continuing.');
   return false;
  }
  if(state&&s.locked===state.locked&&s.revision<state.revision)return true;
  error('');render(s);return true;
 }catch(e){error('Could not reach the player. Refresh the video tab and confirm it again.');return false}
 finally{inflight--}
}
$('videos').onchange=()=>{selected=$('videos').value;scan().catch(disconnected)};
for(const key of ['confirm','unlock'])$(key).onclick=async()=>{
 pressing=true;$(key).disabled=true;
 await send({type:key==='confirm'?'lock':'unlock',id:selected});
 $(key).disabled=false;pressing=false;await scan().catch(disconnected);
};
for(let i=0;i<2;i++)$('slot'+i).onclick=async()=>{
 if(state.slot!==i){reading++;$('open').disabled=false;localZip=null;await send({type:'select',slot:i})}
 if(!current())view('files');
};
function target(){return state?{id:state.locked,slot:state.slot}:null}
async function importFiles(files,dest,index=null){
 if(!dest||dest.id!==state?.locked||dest.slot!==state?.slot){error('Confirm your video and track first.');return}
 const token=++reading;
 $('open').disabled=true;$('pick').disabled=true;
 try{
  const file=index===null?await cueSyncFiles.read(files,state.encoding):await localZip.pick(index,state.encoding);
  if(token!==reading||dest.id!==state?.locked||dest.slot!==state.slot)return;
  error('');
  if(file.archive){localZip=file.archive;zipPanel();return}
  localZip=null;
  const stay=mode==='style';
  if(await send({type:'load',...dest,...file}))view(stay?'style':'files');
 }catch(e){error(e.message)}
 finally{if(token===reading)$('open').disabled=false;$('pick').disabled=false}
}
$('open').onclick=()=>{fileTarget=target();$('file').click()};
$('styleOpen').onclick=async()=>{
 if(!state)return;
 const i=current()?state.slot:state.tracks.findIndex(Boolean);
 if(i<0){$('open').click();return}
 if(i!==state.slot&&!await send({type:'select',slot:i}))return;
 await send({type:'visible',value:true});
};
$('file').onchange=()=>{
 const files=Array.from($('file').files);
 $('file').value='';
 if(files.length)importFiles(files,fileTarget);
};
$('encoding').onchange=()=>send({type:'encoding',value:$('encoding').value});
$('cancelZip').onclick=()=>{localZip=null;send({type:'cancelArchive'})};
$('pick').onclick=()=>{
 const index=Number($('entries').value);
 if(localZip)importFiles([],target(),index);
 else send({type:'pick',index});
};
function setDrag(over){
 $('zone').classList.toggle('drag',over);
 $('styleEmpty').classList.toggle('drag',over);
 $('prompt').textContent=over?'Release to load':current()?'Drop a replacement':'Drop subtitles here';
}
for(const event of ['dragenter','dragover','drop']){
 document.addEventListener(event,e=>{
  if(!e.dataTransfer?.types.includes('Files'))return;
  e.preventDefault();
  if(e.type==='drop'){
   setDrag(false);importFiles(Array.from(e.dataTransfer.files),target());
  }else{
   e.dataTransfer.dropEffect=state?'copy':'none';
   if(state){preferences(false);if(mode!=='style'||$('styleEmpty').hidden)view('files');setDrag(true)}
  }
 });
}
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)setDrag(false)});
window.addEventListener('blur',()=>setDrag(false));
$('transcript').onclick=async()=>{
 const open=!state.panel;
 if(await send({type:open?'panel':'closePanel'}))notice(open?'Transcript open.':'Transcript closed.');
};
$('export').onclick=async()=>{
 try{
  const data=await message({type:'export',slot:state.slot});
  if(!data.text)throw Error(data.error||'Confirm the video and try again.');
  const blob=new Blob(['\uFEFF',data.text],{type:'application/x-subrip;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=data.name.split(/[\\/]/).pop().replace(/\.[^.]+$/,'').replace(/[<>:"|?*]/g,'_').slice(0,130)+'.srt';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  notice(data.n+' lines exported'+(data.skipped?' · '+data.skipped+' before zero omitted':''));
 }catch(e){error(e.message)}
};
for(const k of ['visible','remember','exclusive'])$(k).onchange=()=>send({type:k,value:$(k).checked});
$('remove').onclick=()=>{reading++;localZip=null;$('open').disabled=false;send({type:'clear'})};
function readStyle(){
 const style={};
 for(const k of Object.keys(cueSyncDraw.defaults)){
  const el=$(k);style[k]=el.type==='checkbox'?el.checked:el.type==='range'?el.valueAsNumber:el.value;
 }
 return style;
}
function editStyle(){
 styleDraft=readStyle();paint(styleDraft);
 $('applyStyle').textContent='Apply to video';
 statusStyle('Preview only. Apply to update the video.');
}
for(const k of Object.keys(cueSyncDraw.defaults)){
 $(k).oninput=editStyle;
 $(k).onchange=editStyle;
}
$('defaultStyle').onclick=()=>{paint(cueSyncDraw.defaults);editStyle()};
$('applyStyle').onclick=async()=>{
 if(!state||!state.tracks.some(t=>t?.visible))return;
 const btn=$('applyStyle'),style=readStyle(),locked=state.locked;
 btn.disabled=true;btn.textContent='Applying…';inflight++;
 statusStyle('Checking the subtitles on the player…');
 try{
  // Run in the same extension world that owns the locked player.
  const request={app:'cueSync',type:'applyStyle',id:locked,style,sources:state.tracks.map(t=>t?.version??null)};
  let reply;
  try{
   const [entry]=await chrome.scripting.executeScript({
    target:{tabId:tab,frameIds:[0]},world:'ISOLATED',
    func:async payload=>globalThis.cueSyncStyleV17?await globalThis.cueSyncStyleV17(payload):null,
    args:[request]
   });
   reply=entry?.result;
  }catch{}
  if(!reply)reply=await message(request);
  if(reply?.changed||!state||state.locked!==locked)throw Error('The video changed. Confirm the player again.');
  if(reply?.error)throw Error(reply.error);
  if(!reply?.proof?.verified)throw Error('Could not verify the video overlay. Refresh the video page and confirm it again.');
  const latest=JSON.stringify(readStyle())===JSON.stringify(style);
  if(latest)styleDraft=null;
  render(reply);error('');
  const proof=reply.proof;
  statusStyle(!latest?'Another change is waiting. Click Apply again.':proof.message,latest?'ok':'');
 }catch(e){
  statusStyle(e.message||'The video did not respond. Refresh the page and try again.','fail');
 }finally{
  btn.disabled=!state?.tracks.some(t=>t?.visible);btn.textContent='Apply to video';inflight--;
 }
};
function preferences(open){
 $('settings').setAttribute('aria-expanded',String(open));
 $('prefs').hidden=!open;$('workflow').hidden=open;
 $('confirmClear').hidden=true;$('forgetAll').hidden=false;$('cleared').textContent='';
}
$('settings').onclick=()=>preferences($('prefs').hidden);
$('done').onclick=()=>preferences(false);
$('forgetAll').onclick=()=>{$('confirmClear').hidden=false;$('forgetAll').hidden=true};
$('cancelClear').onclick=()=>preferences(true);
$('clearNow').onclick=async()=>{
 try{
  if(state){
   const r=await message({type:'forgetAll'});
   if(!r.cleared)throw Error();
   await send({type:'init'});
  }else{
   const r=await chrome.runtime.sendMessage({app:'cueSyncMemory',op:'forgetAll'});
   if(!r?.ok)throw Error();
  }
  styleDraft=null;
  cueSyncTheme.reset();
  preferences(true);$('cleared').textContent='Saved tracks and settings cleared.';
 }catch{$('cleared').textContent='Could not clear local data. Please try again.'}
};
(async()=>{
 try{
  tab=(await chrome.tabs.query({active:true,currentWindow:true}))[0].id;
  await chrome.scripting.executeScript({target:{tabId:tab},files:['parse.js','zip.js','drop.js','timing.js','captions.js','draw.js','transcript.js','player.js']});
  await scan();
  timer=setInterval(()=>scan().catch(disconnected),1000);
 }catch{disconnected()}
})();
