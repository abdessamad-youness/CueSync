(() => {
 'use strict';
 const limit=8*1024*1024;
 const accepted=/\.(srt|vtt|ass|ssa|txt)$/i;
 const named={lt:'<',gt:'>',amp:'&',nbsp:' ',quot:'"',apos:"'"};
 function clean(body){
  return body.replace(/<br\s*\/?>/gi,'\n')
   .replace(/<\/?(?:i|b|u|s|em|strong|span|font|ruby|rt|lang|v|c)(?:[.\s][^>\n]{0,512})?>|<[\d:.]+>/gi,'')
   .replace(/\{\\[^}]{0,1024}\}/g,'').replace(/\\[Nn]/g,'\n').replace(/\\h/g,' ')
   .replace(/&(lt|gt|amp|nbsp|quot|apos|#x[0-9a-f]{1,6}|#\d{1,7});/gi,(original,key)=>{
    if(key[0]!=='#')return named[key.toLowerCase()];
    const code=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));
    return code>0 && code<=0x10ffff && !(code>=0xd800 && code<=0xdfff)?String.fromCodePoint(code):original;
   }).trim();
 }
 function clock(s=''){
  const m=s.trim().match(/^(?:(\d{1,5}):)?([0-5]?\d):([0-5]\d)(?:[.,](\d{1,6}))?$/);
  if(!m)return NaN;
  return Math.round(((+m[1]||0)*3600+(+m[2])*60+(+m[3])+Number('0.'+(m[4]||0)))*1000)/1000;
 }
 function parse(raw){
  const cues=[];
  function add(a,b,body){
   if(!(a>=0 && b>a))return;
   const text=clean(body);
   if(!text)return;
   if(cues.length>=50000)throw Error('This file exceeds 50,000 subtitle lines.');
   if(text.length>24000)throw Error('A subtitle line is too long. Check the file format.');
   cues.push({a,b,text});
  }
  const lines=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n');
  let cols=['layer','start','end','style','name','marginl','marginr','marginv','effect','text'];
  const timing=/^\s*([\d:.,]{4,24})\s*-->\s*([\d:.,]{4,24})(?=\s|$)/;
  const vtt=/^WEBVTT/.test(lines[0]);
  for(let i=0;i<lines.length;i++){
   const line=lines[i];
   if(vtt && /^(NOTE|STYLE|REGION)(?:\s|$)/.test(line)){
    while(lines[i+1]?.trim())i++;
    continue;
   }
   const m=line.match(timing);
   if(m){
    const body=[];
    while(i+1<lines.length && lines[i+1].trim() && !timing.test(lines[i+1])){
     if(/^\d+$/.test(lines[i+1]) && timing.test(lines[i+2]||''))break;
     body.push(lines[++i]);
    }
    add(clock(m[1]),clock(m[2]),body.join('\n'));
   }else if(/^Format:/i.test(line)){
    const fields=line.slice(7).toLowerCase().split(',').map(x=>x.trim());
    if(fields.includes('start') && fields.includes('end') && fields.includes('text'))cols=fields;
   }else if(/^Dialogue:/i.test(line)){
    const p=line.slice(9).split(','),t=cols.indexOf('text');
    if(p.length<cols.length)continue;
    const rest=p.length-cols.length+1;
    const val=k=>{const j=cols.indexOf(k);return p[j>t?j+rest-1:j]};
    add(clock(val('start')),clock(val('end')),p.slice(t,t+rest).join(','));
   }
  }
  if(!cues.length)throw Error('No readable subtitles. Check the format and timestamps.');
  return cues.sort((a,b)=>a.a-b.a);
 }
 function decode(bytes,mode){
  let charset=mode;
  if(mode==='auto'){
   if(bytes[0]===255 && bytes[1]===254)charset='utf-16le';
   else if(bytes[0]===254 && bytes[1]===255)charset='utf-16be';
   else{
    try{return {raw:new TextDecoder('utf-8',{fatal:true}).decode(bytes),charset:'utf-8'}}catch{}
    // A legacy Arabic stream typically has whole words made up of high bytes.
    // Avoid guessing for ambiguous files. The user can always override.
    const sample=new TextDecoder('windows-1256').decode(bytes.subarray(0,32768));
    let body=sample.replace(/^[\s\d:.,>\-]+$/gm,'').replace(/<[^>\n]{1,128}>/g,'');
    try{body=parse(sample).map(c=>c.text).join(' ')}catch{}
    const ar=(body.match(/[\u0621-\u064a]/g)||[]).length;
    const latin=(body.match(/[A-Za-z]/g)||[]).length;
    if(ar>=3 && /[\u0621-\u064a]{2}/.test(body) && ar>=latin*.3)charset='windows-1256';
    else if(latin>=3 && ar<latin*.2)charset='windows-1252';
    else throw Error('Unknown encoding. Choose Arabic 1256 or another encoding and load the file again.');
   }
  }
  try{return {raw:new TextDecoder(charset,{fatal:true}).decode(bytes),charset}}
  catch{throw Error('Choose a different encoding, then load the file again.')}
 }
 function fromBytes(name,bytes,encoding='auto'){
  const {raw,charset}=decode(bytes,encoding);
  return {name,charset,cues:parse(raw)};
 }
 async function read(files,encoding='auto'){
  if(files.length!==1)throw Error('Choose one file for the selected track.');
  const file=files[0],zip=/\.zip$/i.test(file.name);
  if(!zip && !accepted.test(file.name))throw Error('Use an SRT, VTT, ASS, SSA or ZIP file.');
  if(file.size>limit)throw Error('Choose a file up to 8 MB.');
  if(!file.size)throw Error('This file is empty.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(!zip)return fromBytes(file.name,bytes,encoding);
  const archive=cueSyncZip.open(bytes,accepted,limit);
  if(archive.names.length===1)return archive.pick(0,encoding);
  return {archive};
 }
 globalThis.cueSyncFiles={read,fromBytes,parse};
})();
