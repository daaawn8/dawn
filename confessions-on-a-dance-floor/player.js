'use strict';
const song=$('song'),seek=$('seek'),wave=ctx('wave'),stage=$('club').parentElement;
const collection={key:'name',title:'我的歌单'};
const tracks=[
 {key:'disco',src:'./disco.mp3',title:'Sweetheart Disco',grid:{bpm:120,phase:.035}},
 {key:'duckwalk',src:'./duckwalk.mp3',title:'Duck Walk',grid:{bpm:96,phase:.035}},
 {key:'afterhours',src:'./Danceteria%20Afterhours.mp3',title:'Danceteria Afterhours',grid:{bpm:120.01,phase:.38}}
];
for(const item of [collection,...tracks]){
 try{item.title=localStorage.getItem('confessions.'+item.key)||item.title}catch{}
}
// Only File objects picked in this tab are removable. Built-in assets
// are served read-only and are never sent to a write API.
const localImports=new WeakSet();
// Keep the short loops seekable even on hosts without HTTP range support.
// Stream the longer track only when selected.
for(const item of compactDevice?[]:tracks.slice(0,2)){
 item.ready=fetch(item.src).then(response=>{
  if(!response.ok)throw Error();
  return response.blob()
 }).then(data=>{item.src=URL.createObjectURL(data)}).catch(()=>{});
}
let gain=null;
let track=0,noticeTimer,drag=null,scrubbing=false,ac=null,meter=null,bins;
function notice(msg){
 $('status').textContent=msg;clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>$('status').textContent='',2200)
}
function meterStart(){
 try{
  if(!ac&&window.AudioContext){
   ac=new AudioContext();meter=ac.createAnalyser();meter.fftSize=512;meter.smoothingTimeConstant=.38;
   bins=new Uint8Array(meter.frequencyBinCount);
   const src=ac.createMediaElementSource(song);src.connect(meter);
   gain=ac.createGain();meter.connect(gain);gain.connect(ac.destination);
   song.volume=1;setVolume()
  }
  if(ac?.state==='suspended')ac.resume().catch(()=>{})
 }catch(e){meter=null}
}
function start(){
 const serial=loadSerial;
 meterStart();song.play().catch(err=>{
  if(serial!==loadSerial||err.name==='AbortError')return;
  // A strict mobile browser may not carry the picker gesture through
  // asynchronous tag reads. Keep the imported track selected, paused,
  // and playable with the existing button; don't call it a bad file.
  if(err.name==='NotAllowedError'&&localImports.has(tracks[track])){
   wantsPlay=false;updatePlay();notice('歌曲已添加，点 ▶ 播放');return
  }
  notice('无法播放这首歌，试试换一首')
 })
}
function toggle(){if(!song.getAttribute('src')){meterStart();wantsPlay=!wantsPlay;return}song.paused?start():song.pause()}
function updatePlay(){
 const playing=!song.paused;
 $('play').querySelector('path').setAttribute('d',playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9Z');
 $('play').title=playing?'暂停':'播放';$('play').setAttribute('aria-label',$('play').title);
}
let loadSerial=0,wantsPlay=false,pendingSeek=null;
async function loadTrack(index,play){
 const serial=++loadSerial;
 song.pause();song.removeAttribute('src');song.load();
 track=index;wantsPlay=play;pendingSeek=null;
 seek.value=0;lastTrack=-1;
 updateSelection();
 const item=tracks[index];
 if(item.ready)await item.ready;
 if(serial!==loadSerial)return;
 song.src=item.src;song.loop=tracks.length===1;
 if(wantsPlay)start()
}
function change(to){
 const index=(to+tracks.length)%tracks.length;
 meterStart();
 loadTrack(index,true);
 if(listPanel.hidden)notice(tracks[index].title)
}
const rejection=$('rejectedTrack');
let rejectionTimer,importQueue=Promise.resolve();
function clearRejection(){clearTimeout(rejectionTimer);rejection.hidden=true}
function rejectTrack(){
 clearTimeout(rejectionTimer);rejection.hidden=false;
 rejectionTimer=setTimeout(clearRejection,2000)
}
// Dismissing the badge must not also activate underlying stage or menu handlers.
rejection.onpointerdown=e=>{e.stopPropagation();e.preventDefault()};
rejection.onclick=e=>{e.stopPropagation();clearRejection()};
function files(list){
 // Snapshot before the input is reset and check names before any async IO.
 const sounds=Array.from(list).filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|ogg|flac|aac|wav|opus)$/i.test(f.name));
 if(!sounds.length)return notice('请选择音频文件');
 const candidates=sounds.filter(f=>!importFilter.blockedName(f.name));
 if(candidates.length!==sounds.length)rejectTrack();
 if(!candidates.length)return;
 // Local tag reads are serialized. Rejected files never get an object URL,
 // alter the active track, or enter the removable set / playlist.
 const run=async()=>{
  const allowed=[];
  for(const f of candidates){
   if(await importFilter.blockedTags(f)){rejectTrack();continue}
   allowed.push(f)
  }
  if(!allowed.length)return;
  const first=tracks.length;
  for(const f of allowed){
   const item={file:f,src:URL.createObjectURL(f),title:f.name.replace(/\.[^.]+$/,'')||f.name};
   localImports.add(item);tracks.push(item)
  }
  renderList();change(first);
  if(!listPanel.hidden)revealList()
 };
 importQueue=importQueue.then(run,run).catch(()=>notice('暂时无法添加这个文件'))
}
function removeLocal(item){
 const i=tracks.indexOf(item);
 if(i<0||!localImports.has(item))return;
 const playing=!song.paused, current=i===track;
 const scroll=$('songs').scrollTop;
 localImports.delete(item);
 tracks.splice(i,1);
 if(current){
  loadTrack(i%tracks.length,playing)
 }else if(i<track){
  track--;if(lastTrack>i)lastTrack--
 }
 URL.revokeObjectURL(item.src);
 renderList();$('songs').scrollTop=scroll;
 const rows=$('songs').children;
 rows[Math.min(i,rows.length-1)].querySelector('.selectTrack').focus({preventScroll:true})
}
$('addMusic').onclick=$('disc').onclick=()=>$('files').click();
$('files').onchange=e=>{files(e.target.files);e.target.value=''};
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{e.preventDefault();files(e.dataTransfer.files)});
song.onplay=updatePlay;
song.onpause=()=>{
 updatePlay();catJump=bunnyJump=dogJump=arrival=0;pose=-1
};
song.onplaying=()=>analyse(tracks[track]);
song.onended=()=>change(track+1);
song.onerror=()=>notice('无法播放这首歌，试试换一首');
$('play').onclick=toggle;
$('prev').onclick=()=>change(track-1);
$('next').onclick=()=>change(track+1);
const volume=$('volume'),volumePanel=$('volumePanel'),listPanel=$('playlist');
function setVolume(){
 const value=Number(volume.value);
 volumePanel.style.setProperty('--level',value+'%');
 volume.setAttribute('aria-valuetext',value===0?'静音':value+'%');
 $('waves').setAttribute('d',value===0?'M16 9l6 6M22 9l-6 6':value<=50?'M16 8q4 4 0 8':'M16 8q4 4 0 8M19 5q6 7 0 14');
 if(gain)gain.gain.setTargetAtTime(value/100,ac.currentTime,.009);
 else song.volume=value/100;
 song.muted=value===0
}
volume.oninput=setVolume;
setVolume();
function audioPanel(which){
 if(which!=='music')$('fit').style.minHeight='';
 if(which){closet(false);lightMenu(false)}
 for(const [id,panel] of [['speaker',volumePanel],['music',listPanel]]){
  const open=which===id;
  $(id).setAttribute('aria-expanded',open);panel.hidden=!open
 }
}
$('speaker').onclick=()=>{
 audioPanel(volumePanel.hidden?'speaker':null);
 if(!volumePanel.hidden)volume.focus({preventScroll:true})
};
const pen='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 16 12-12 5 5-12 12-6 1zm14-14 1-1q1-1 2 0l3 3q1 1 0 2l-1 1zM5 16l-1 4 4-1z" fill-rule="evenodd"/></svg>';
const tick='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 12 3-3 5 5 9-10 3 3-12 13z"/></svg>';
function rowFor(item,index){
 const row=document.createElement('div'),label=document.createElement('button'),name=document.createElement('span'),edit=document.createElement('button');
 const header=index===undefined;
 row.className='songRow';edit.className='edit';label.append(name);row.append(label,edit);
 let remove;
 if(localImports.has(item)){
  remove=document.createElement('button');
  remove.type='button';remove.className='removeLocal';
  remove.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h8v2h5v3H3V5h5zm-3 7h14l-1 11H6zm4 1v8h2v-8zm4 0v8h2v-8z" fill-rule="evenodd"/></svg>';
  remove.onclick=()=>removeLocal(item);
  row.classList.add('local');row.append(remove)
 }
 function refresh(){
  if(remove)remove.setAttribute('aria-label','从本页移除 '+item.title);
  name.textContent=item.title;edit.innerHTML=pen;
  edit.setAttribute('aria-label',header?'修改歌单名称':'重命名 '+item.title);
  if(header)listPanel.setAttribute('aria-label',item.title)
 }
 refresh();
 function rename(){
  const field=document.createElement('input');
  field.value=item.title;field.maxLength=60;
  field.setAttribute('aria-label',header?'歌单名称':'歌曲名称');
  label.replaceWith(field);edit.innerHTML=tick;edit.setAttribute('aria-label','保存名称');
  function finish(save){
   if(!field.isConnected)return;
   field.onblur=null;edit.onblur=null;
   const text=field.value.trim();
   if(save&&text){
    item.title=text;
    if(item.key)try{localStorage.setItem('confessions.'+item.key,text)}catch{}
   }
   field.replaceWith(label);edit.onclick=rename;refresh();updateTime()
  }
  edit.onclick=()=>{finish(true);edit.focus({preventScroll:true})};
  field.onblur=e=>{if(e.relatedTarget!==edit)finish(true)};
  edit.onblur=e=>{if(e.relatedTarget!==field)finish(true)};
  field.onkeydown=e=>{
   if(e.isComposing||!['Enter','Escape'].includes(e.key))return;
   e.stopPropagation();e.preventDefault();finish(e.key==='Enter');label.focus({preventScroll:true})
  };
  field.focus();field.select()
 }
 edit.onpointerdown=e=>{if(row.querySelector('input'))e.preventDefault()};
 edit.onclick=rename;
 if(header)label.onclick=rename;
 else{
  label.className='selectTrack';label.dataset.index=index;
  label.onclick=()=>{if(index===track&&!song.error){if(song.paused)toggle()}else change(index)}
 }
 return row
}
function updateSelection(){
 for(const el of $('songs').querySelectorAll('.selectTrack'))el.setAttribute('aria-current',Number(el.dataset.index)===track)
}
function renderList(){
 $('listName').replaceChildren(rowFor(collection));
 $('songs').replaceChildren(...tracks.map(rowFor));
 updateSelection()
}
function revealList(){
 requestAnimationFrame(()=>{
  if(listPanel.hidden)return;
  const scroller=$('songs'),selected=scroller.children[track];
  if(selected)scroller.scrollTop+=(selected.getBoundingClientRect().top-scroller.getBoundingClientRect().top)/boardScale;
  $('fit').style.minHeight=Math.ceil(listPanel.getBoundingClientRect().bottom+window.scrollY+20)+'px';
  const overflow=listPanel.getBoundingClientRect().bottom+12-window.innerHeight;
  if(overflow>0)window.scrollBy(0,Math.ceil(overflow))
 })
}
$('music').onclick=()=>{
 audioPanel(listPanel.hidden?'music':null);
 if(!listPanel.hidden)revealList()
};
renderList();
loadTrack(0,false);
// Renaming replaces the clicked label or SVG during the event.
document.addEventListener('click',e=>{
 if(!e.composedPath().some(node=>node.classList?.contains('dial'))&&e.target!==$('files'))audioPanel(null)
});
document.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')&&!e.target.closest('.dial'))audioPanel(null)});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(!volumePanel.hidden)$('speaker').focus();
 if(!listPanel.hidden)$('music').focus();
 audioPanel(null)
});
// Match the heart's inset on the canvas. Pointer capture keeps the drag
// active outside the waveform. Only seek the decoder on release.
function stamp(s){return floor(s/60)+':'+String(floor(s%60)).padStart(2,'0')}
function durationKnown(){return Number.isFinite(song.duration)&&song.duration>0}
function updateTime(){
 if(!durationKnown())return;
 const time=scrubbing!==false?song.duration*Number(seek.value)/1000:song.currentTime;
 const shown=stamp(time)+' / '+stamp(song.duration);
 seek.setAttribute('aria-valuetext',shown);
 $('timeHint').textContent=shown;
 seek.title=tracks[track].title+'  '+shown
}
function seekTo(fraction){
 if(durationKnown())song.currentTime=song.duration*fraction;
 else pendingSeek=fraction;
 updateTime()
}
song.onloadedmetadata=()=>{
 if(pendingSeek!==null){const target=pendingSeek;pendingSeek=null;seekTo(target)}
 updateTime()
};
song.ontimeupdate=updateTime;
function previewSeek(e){
 const rect=seek.getBoundingClientRect(),pad=8*rect.width/Math.max(17,wave.canvas.width);
 seek.value=1000*clamp((e.clientX-rect.left-pad)/(rect.width-2*pad),0,1);
 updateTime();paintWave()
}
seek.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return;
 e.preventDefault();seek.focus({preventScroll:true});seek.setPointerCapture(e.pointerId);
 scrubbing=e.pointerId;$('timeHint').hidden=false;previewSeek(e)
};
seek.onpointermove=e=>{if(e.pointerId===scrubbing)previewSeek(e)};
seek.onpointerup=e=>{
 if(scrubbing!==e.pointerId)return;
 previewSeek(e);scrubbing=false;$('timeHint').hidden=true;
 seekTo(Number(seek.value)/1000)
};
seek.onpointercancel=seek.onlostpointercapture=e=>{
 if(e.pointerId===scrubbing){scrubbing=false;$('timeHint').hidden=true;paintWave()}
};
seek.oninput=()=>{if(scrubbing===false)seekTo(Number(seek.value)/1000)};
function paintWave(){
 const c=wave.canvas,w=rd(c.clientWidth/1.6),h=rd(c.clientHeight/1.6),m=rd(h/2);
 if(w<1||h<1)return;
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 if(scrubbing===false&&durationKnown()&&pendingSeek===null)seek.value=1000*song.currentTime/song.duration;
 const x=8+rd((w-16)*seek.value/1000);
 rect(wave,0,0,w,h,'#211134');
 for(let i=3;i<w-2;i+=3){
  const j=rd(i/w*170),v=(.25+.75*seed(j+track*100))*(.78+.22*sin(j*.46));
  let a=rd((m-2)*v);
  rect(wave,i,m-a,2,2*a+1,i<x?'#ff88ca':'#9073c9');
  rect(wave,i,m-a,2,1,i<x?'#fff7c6':'#90f9e6');
  rect(wave,i,m+a,2,1,i<x?'#ffe7ee':'#bf93ff')
 }
 rect(wave,x,1,1,h-2,white);heart(wave,x-7,m-7,1,hot,white,white)
}
function pos(e){
 let b=G.canvas.getBoundingClientRect();
 return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*Y/b.height]
}
function switchLight(){
 choose((requested+1)%styles.length);shine=1.6;burst(C+mirrorX,by,24)
}
const ball=$('ball');
ball.onpointerdown=e=>{
 if(drag)return;
 ball.setPointerCapture(e.pointerId);drag={id:e.pointerId,start:e.clientX,x:mirrorX,moved:false}
};
ball.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const delta=e.clientX-drag.start;
 if(abs(delta)>3)drag.moved=true;
 if(!drag.moved)return;
 let next=clamp(drag.x+delta*W/G.canvas.getBoundingClientRect().width,-C*.51,C*.51);
 spin+=(next-mirrorX)*.019;mirrorX=next;shine=.55
};
ball.onlostpointercapture=ball.onpointercancel=()=>drag=null;
ball.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 if(!drag.moved)switchLight();else burst(C+mirrorX,by,10);drag=null
};
ball.onclick=e=>{if(!e.detail)switchLight()};
$('cats').onclick=()=>{catJump=1;burst(catX,feet-57,16)};
$('bunny').onclick=()=>{bunnyJump=1;burst(animalX,animalY-58)};
$('puppy').onclick=()=>{dogJump=1;burst(W-animalX,animalY-51)};
stage.addEventListener('click',e=>{if(e.target===stage)burst(...pos(e),9)});
document.addEventListener('keydown',e=>{
 if(e.target.closest('#studio')||e.target.matches('button,input')||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  if(song.duration)song.currentTime=clamp(song.currentTime+(e.key==='ArrowRight'?5:-5),0,song.duration)
 }
});
const fit=$('fit'),board=fit.querySelector('main');
function resize(){
 fit.style.minHeight='';
 const style=getComputedStyle(fit),left=parseFloat(style.paddingLeft),top=parseFloat(style.paddingTop);
 const width=fit.clientWidth-left-parseFloat(style.paddingRight);
 const height=fit.clientHeight-top-parseFloat(style.paddingBottom);
 const w=board.offsetWidth,h=board.offsetHeight;
 boardScale=Math.max(.01,Math.min(width/w,height/h,mobile?1.65:1.25));
 const x=left+(width-w*boardScale)/2,y=top+(height-h*boardScale)/2;
 board.style.transform='translate('+x+'px,'+y+'px) scale('+boardScale+')';
 if(studio?.zoom)studio.focus(width,height,left,top);
 board.style.visibility='visible';
 layoutCast();paintWave();
 if(!listPanel.hidden)revealList()
}
let resizePending=false;
window.addEventListener('resize',()=>{if(!resizePending){resizePending=true;requestAnimationFrame(()=>{resizePending=false;resize()})}});
sizeRoom();resize();
let prevTime=0,oldFrame=-1,t=0,steps=0,lastDisc=-1,lastWave=-1;
document.addEventListener('visibilitychange',()=>{prevTime=0;oldFrame=-1;lastDisc=lastWave=-1;});
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden)return;
 if(now-prevTime<1000/(smallSprites?24:32)-1)return;
 let dt=prevTime?Math.min(.12,(now-prevTime)/1000):.04;prevTime=now;if(studio)dt=studio.tick(dt);t+=dt;
 let playing=!song.paused&&song.readyState>=2;
 if(playing&&meter)meter.getByteFrequencyData(bins);
 let bass=playing&&meter?(bins[0]+bins[1]+bins[2])/765:0;
 if(studio){beat+=2*dt;steps+=2*dt;bass=0}
 else steps+=stepClock(playing);
 pulse=clamp(Math.max(Math.pow(.5+.5*cos(beat*tau),3)*.75,bass),0,1);
 const motion=dt*(playing?tempo/120:1);
 catJump-=motion/.56;dogJump-=motion/.56;bunnyJump-=motion/.56;arrival-=motion/.6;shine-=dt;
 if(pose>=0){pose+=dt/1.38;if(pose>=1)pose=-1}
 if(!drag&&abs(mirrorX)>.05){
  mirrorX*=Math.exp(-5*dt);if(abs(mirrorX)<.1)mirrorX=0
 }
 if(drag||mirrorX!==0||ball.style.left!=='50%')place('ball',C+mirrorX,by-abs(mirrorX)*.095,radius*2+10,radius*2+10);
 drawRoom(t);drawDancers(t);glitter(dt);
 const df=floor(t*(smallSprites?12:32)),wf=floor(t*(smallSprites?10:32));
 if(df!==lastDisc){turnDisc(t);lastDisc=df}
 if(wf!==lastWave){paintWave();lastWave=wf}
 const f=floor(t*(smallSprites?5:8));
 if(f!==oldFrame){
  wallpaper(f);trinkets(f);if($('march').clientWidth)parade(steps);oldFrame=f
 }
}
frame(100);
