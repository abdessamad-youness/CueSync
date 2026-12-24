(() => {
 'use strict';
 function initial(){return {delay:0,scale:1,mark:null,visible:true}}
 function track(file,prefs){
  const ends=[];
  let end=0;
  for(const cue of file.cues){end=Math.max(end,cue.b);ends.push(end)}
  return {file,ends,tune:{...initial(),...prefs}};
 }
 // All consumers (overlay, transport, transcript and export) use the same clock.
 function mapped(track,t){return Math.round(1000*(t*track.tune.scale+track.tune.delay))/1000}
 function times(track,i){
  const c=track.file.cues[i];
  return c?{i,a:mapped(track,c.a),b:mapped(track,c.b),text:c.text}:null;
 }
 function upper(track,now){
  now=Math.round(now*1000)/1000;
  const {cues}=track.file;
  let l=0,r=cues.length;
  while(l<r){
   const m=(l+r)>>1;
   if(mapped(track,cues[m].a)<=now)l=m+1;
   else r=m;
  }
  return l;
 }
 function active(track,now){
  now=Math.round(now*1000)/1000;
  if(!track)return [];
  const {file:{cues},ends}=track;
  const indices=[];
  for(let i=upper(track,now)-1;i>=0 && mapped(track,ends[i])>now;i--){
   if(mapped(track,cues[i].b)>now)indices.push(i);
   if(indices.length===10)break;
  }
  return indices;
 }
 function lineKey(s){return s.normalize('NFC').replace(/[\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim()}
 function sameLine(a,b){return a===b||lineKey(a)===lineKey(b)}
 function at(track,now){
  if(!track?.tune.visible)return '';
  const lines=active(track,now).reverse().map(i=>track.file.cues[i].text);
  if(lines.length<2)return lines[0]||'';
  const seen=new Set();
  return lines.filter(line=>{
   const key=lineKey(line);
   if(seen.has(key))return false;
   seen.add(key);return true;
  }).join('\n');
 }
 function position(track,now){
  if(!track)return null;
  const index=active(track,now)[0];
  const end=track.file.cues.length-1;
  const next=upper(track,now);
  const i=index??Math.min(next,end);
  const c=times(track,i);
  return {...c,text:c.text.slice(0,180),active:index!==undefined,finished:index===undefined && next>end};
 }
 function stamp(sec){
  const ms=Math.max(0,Math.round(sec*1000));
  const pad=(v,n=2)=>String(v).padStart(n,'0');
  return pad(Math.floor(ms/3600000))+':'+pad(Math.floor(ms/60000)%60)+':'+pad(Math.floor(ms/1000)%60)+','+pad(ms%1000,3);
 }
 function srt(track){
  const lines=[];
  let n=0,skipped=0;
  for(const c of track.file.cues){
   const a=Math.max(0,mapped(track,c.a)),b=mapped(track,c.b);
   if(b<=a){skipped++;continue}
   const body=c.text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/\n+/g,'\r\n');
   lines.push(++n+'\r\n'+stamp(a)+' --> '+stamp(b)+'\r\n'+body+'\r\n');
  }
  if(!n)throw Error('All lines end before the video starts. Check the delay.');
  return {text:lines.join('\r\n'),skipped,n};
 }
 function find(track,query,start,now){
  if(!track)return {list:[],total:0};
  const q=String(query||'').trim().toLowerCase();
  const list=[],pos=position(track,now);
  const first=start==null&&!q?Math.floor(pos.i/75)*75:Math.max(0,start||0);
  const cues=track.file.cues;
  let total=0;
  for(let i=q?0:first;i<cues.length;i++){
   const {text,a}=cues[i];
   if(q && !text.toLowerCase().includes(q))continue;
   if(q && total++<first)continue;
   if(list.length<75)list.push({i,a,text:text.slice(0,220)});
   else if(!q)break;
  }
  return {list,total:q?total:cues.length,start:first,focus:pos.i};
 }
 function check(track,duration){
  const {cues}=track.file;
  const first=mapped(track,cues[0].a),last=mapped(track,track.ends.at(-1));
  if(!Number.isFinite(duration)||!duration)return '';
  if(first>=duration||last<=0)return 'No dialogue falls within the video. Check that the file matches this video.';
  if(last>duration+Math.max(10,duration*.03))return 'Subtitles extend beyond this video. Check the video release.';
  if(duration>=180 && cues.length>8 && last<duration*.65)return 'Subtitles end well before the video. This may be a partial file.';
  return '';
 }
 globalThis.cueSyncTiming={track,at,sameLine,find,active,position,times,upper,mapped,srt,stamp,check};
})();
