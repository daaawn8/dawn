'use strict';
(()=>{
 const key='confessions.studio.v1';
 const groups=[
  ['企鹅',[
   ['djScale','整体大小',.8,1.18,1],['djY','上下位置',-8,7,0],
   ['bodyHeight','身体高度',.8,1.24,1],['bodyWidth','身体宽度',.82,1.2,1],
   ['headScale','头部大小',.86,1.12,1]
  ]],
  ['翅膀',[
   ['wingLength','翅膀长度',.8,1.2,1],['bend','翅尖上弯',-10,14,0],['scratch','搓碟幅度',.3,1.7,1]
  ]],
  ['舞台',[
   ['deskY','DJ 台上下',-6,5,0],['catsScale','双猫大小',.72,1.13,1],['catsY','双猫上下',-12,8,0],
   ['backScale','兔狗大小',.72,1.14,1],['backY','兔狗上下',-9,9,0],
   ['guestScale','访客大小',.72,1.14,1],['guestY','访客上下',-9,9,0]
  ]]
 ];
 const specs=groups.flatMap(g=>g[1]);
 const defaults=Object.fromEntries(specs.map(([k,,,,v])=>[k,v]));
 const clean=obj=>{
  const data={...defaults};
  for(const [k,,min,max,v] of specs){
   if(Number.isFinite(obj?.[k]))data[k]=+clamp(obj[k],min,max).toFixed(v?2:0);
  }
  return data
 };
 let saved;
 try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 const draft={version:1,desktop:clean(saved?.desktop),mobile:clean(saved?.mobile)};
 const mode=()=>mobile?'mobile':'desktop', current=()=>draft[mode()];
 const css=document.createElement('link');
 css.rel='stylesheet';css.href='./studio.css?v=1';css.onload=()=>resize();
 document.head.append(css);
 const panel=document.createElement('aside');
 panel.id='studio';panel.setAttribute('aria-label','舞厅调试');
 panel.innerHTML=`
 <header><b><i>✦</i> 舞厅调试</b><small id="memory"></small><input id="presetFile" type="file" accept=".json,application/json" hidden><button id="importPreset">导入</button><button id="fold" title="收起" aria-label="收起面板">−</button></header>
 <div class="tools">
  <div class="row"><div class="segment"><button id="wide">电脑</button><button id="slim">手机</button></div>
   <button id="zoom">企鹅特写</button><button id="compare">看原版</button></div>
  <div class="row">
   <select id="move" aria-label="预览动作"><option>日常搓碟</option><option>挥右翅</option><option>挥左翅</option><option>双翅举起</option><option>扶耳机搓碟</option></select>
   <select id="rate" aria-label="预览速度"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option></select>
   <button id="pauseMotion">暂停</button>
  </div>
  <div class="row timeline"><button id="prevFrame" aria-label="上一帧">◀</button><input type="range" id="scrub" aria-label="动画帧" min="0" value="0"><button id="nextFrame" aria-label="下一帧">▶</button><span id="counter"></span></div>
 </div>
 <nav>${groups.map(([name],i)=>`<button data-tab="${i}">${name}</button>`).join('')}</nav>
 <div class="fields"></div>
 <footer>
  <div class="row"><button id="resetView">重置本端</button><button id="undoView">撤销</button><button id="downloadPreset">导出</button><button id="copyPreset">复制全部参数</button></div>
  <div id="feedback" role="status"></div>
 </footer>
 <dialog><p>长按或全选，复制下方两端参数</p><textarea readonly aria-label="全部参数"></textarea><button>关闭</button></dialog>`;
 document.body.append(panel);
 const open=document.createElement('button');open.id='openStudio';open.textContent='✦ 调试';open.hidden=true;document.body.append(open);
 document.body.classList.add('editing');
 const hint='两端分别保存在本机 · 预览速度不影响歌曲';
 let timeout,compare=false,tab=0,revision=0;
 const history={desktop:[],mobile:[]};
 function message(msg){
  clearTimeout(timeout);$('feedback').textContent=msg;
  if(msg!==hint)timeout=setTimeout(()=>message(hint),3500)
 }
 function persist(){
  try{localStorage.setItem(key,JSON.stringify(draft));$('memory').textContent='已存本机'}
  catch{$('memory').textContent='未保存 · 请导出'}
 }
 function apply(){
  revision++;
  tuning=compare?null:current();
  $('compare').setAttribute('aria-pressed',compare);
  $('compare').textContent=compare?'回草稿':'看原版';
  $('wide').setAttribute('aria-pressed',!mobile);$('slim').setAttribute('aria-pressed',mobile);
  $('undoView').disabled=!history[mode()].length;
  layoutCast()
 }
 function checkpoint(){
  const h=history[mode()];h.push({...current()});if(h.length>60)h.shift()
 }
 function update(){compare=false;persist();apply()}
 function fields(){
  const area=panel.querySelector('.fields');area.replaceChildren();area.scrollTop=0;
  panel.querySelectorAll('[data-tab]').forEach((b,i)=>b.setAttribute('aria-pressed',i===tab));
  for(const [k,label,min,max,v] of groups[tab][1]){
   const row=document.createElement('label');
   row.innerHTML=`<span>${label}</span><input aria-label="${label}" type="range" min="${min}" max="${max}" step="${v ? 0.01 : 1}" value="${current()[k]}"><output></output>`;
   const slider=row.querySelector('input'),value=row.lastChild;
   const read=()=>{value.textContent=v?rd(+slider.value*100)+'%':(+slider.value>0?'+':'')+slider.value};
   let moving=false;
   slider.oninput=()=>{
    if(!moving){checkpoint();moving=true}
    current()[k]=+slider.value;read();update()
   };
   slider.onchange=slider.onblur=()=>moving=false;
   read();area.append(row);
  }
  const note=document.createElement('p');
  note.textContent=['上下位置负值向上，正值向下。身体高度以桌面附近为基准。','按原画面微调翅尖，数值为相对位移。搓碟幅度同时影响右侧唱片。','位置正值向下。点「加入舞池」后可查看访客效果。'][tab];
  area.append(note)
 }
 panel.querySelectorAll('[data-tab]').forEach((b,i)=>b.onclick=()=>{tab=i;fields()});
 $('resetView').onclick=()=>{checkpoint();draft[mode()]={...defaults};update();fields();message('已重置当前布局，可撤销')};
 $('undoView').onclick=()=>{const prev=history[mode()].pop();if(prev){draft[mode()]=prev;update();fields()}};
 $('compare').onclick=()=>{compare=!compare;apply();message(compare?'正在显示原版，调整任意滑块回到草稿':'已回到草稿')};
 const json=()=>JSON.stringify(draft,null,2);
 $('copyPreset').onclick=async()=>{
  const content=json();
  try{await navigator.clipboard.writeText(content);message('已复制电脑和手机参数，粘贴到聊天框即可')}
  catch{
   const d=panel.querySelector('dialog'),a=d.querySelector('textarea');
   a.value=content;d.showModal();a.focus();a.select();d.querySelector('button').onclick=()=>d.close()
  }
 };
 $('importPreset').onclick=()=>$('presetFile').click();
 $('presetFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
   if(file.size>16384)throw Error();
   const data=JSON.parse(await file.text());
   const sides=['desktop','mobile'];
   if(data.version!==1||sides.some(side=>specs.some(([k])=>!Number.isFinite(data[side]?.[k]))))throw Error();
   for(const side of sides){
    history[side].push({...draft[side]});draft[side]=clean(data[side])
   }
   update();fields();message('已导入两端参数，可在各端分别撤销')
  }catch{message('请选择从本编辑器导出的 JSON 文件')}
 };
 $('downloadPreset').onclick=()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json()],{type:'application/json'}));
  a.download='dance-floor.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 };
 function collapse(flag){
  panel.hidden=flag;open.hidden=!flag;document.body.classList.toggle('editing',!flag);resize()
 }
 open.onclick=()=>collapse(false);$('fold').onclick=()=>collapse(true);
 function device(next){
  if(next===mobile)return;
  mobile=next;smallSprites=mobile||compactDevice||innerWidth<=760||navigator.connection?.saveData;
  document.body.classList.toggle('portrait',mobile);
  const old=look;look=-1;choose(old);mirrorX=0;sizeRoom();
  compare=false;apply();fields();resize();clipStart()
 }
 $('wide').onclick=()=>device(false);$('slim').onclick=()=>device(true);
 // The inspector has its own silent 120 BPM timeline. It never seeks or
 // changes playbackRate on the visitor's audio element.
 let clip=0,elapsed=0,paused=false,frames=80,duration=2;
 function pause(flag){paused=flag;$('pauseMotion').textContent=flag?'继续':'暂停'}
 function clipStart(){
  clip=$('move').selectedIndex;elapsed=0;
  frames=clip===4?48:(clip?40:80)/(smallSprites?2:1);
  duration=clip===4?2*cueLift+cueHold:clip?1.38:2;
  $('scrub').max=frames-1;
  if(clip===4)requestSprite('cue',true);
  position()
 }
 function frameIndex(){return Math.min(frames-1,floor(elapsed/duration*frames+1e-7))}
 function position(){
  const n=frameIndex(),s=(n+1)+' / '+frames;
  if($('counter').textContent!==s){$('counter').textContent=s;$('scrub').value=n}
 }
 function seekFrame(n){
  pause(true);const next=(n+frames)%frames;
  const delta=(next/frames)*duration-elapsed;
  elapsed=next/frames*duration;beat=Math.max(0,beat+delta*2);t=Math.max(0,t+delta);position()
 }
 $('pauseMotion').onclick=()=>pause(!paused);
 $('move').onchange=clipStart;
 $('scrub').oninput=e=>seekFrame(+e.target.value);
 $('prevFrame').onclick=()=>seekFrame(frameIndex()-1);
 $('nextFrame').onclick=()=>seekFrame(frameIndex()+1);
 $('dj').onclick=()=>{$('move').selectedIndex=(clip+1)%5;clipStart()};
 $('zoom').onclick=()=>{studio.zoom=!studio.zoom;$('zoom').setAttribute('aria-pressed',studio.zoom);resize()};
 function focus(width,height,left,top){
  const r=stage.getBoundingClientRect(),b=board.getBoundingClientRect();
  const x=(r.left-b.left+r.width/2)/boardScale,y=(r.top-b.top+r.height*(F-45)/Y)/boardScale;
  boardScale=Math.min(width/(r.width/boardScale*195/W),height/(r.height/boardScale*130/Y));
  board.style.transform='translate('+(left+width/2-x*boardScale)+'px,'+(top+height/2-y*boardScale)+'px) scale('+boardScale+')'
 }
 // Each atlas tile is sampled in a shared 168 x 112 coordinate system.
 // Blend the head, torso and outer wing adjustments across soft boundaries.
 // Cache only the latest tile per layer, including while paused.
 const cache=new Map();
 function shape(args,scale,center,idx,part){
  const {bodyHeight:bh,bodyWidth:bw,headScale:hs,wingLength:wl,bend,scratch}=tuning;
  if(bh===1&&bw===1&&hs===1&&wl===1&&!bend&&scratch===1)return;
  const [im,x,y,w,h,dx,dy,dw,dh]=args;
  const full=part==='full',cx=(center-C)/scale;
  let layer=cache.get(part);
  if(!layer){
   const make=()=>{const c=document.createElement('canvas');c.width=208;c.height=148;return c.getContext('2d',{willReadFrequently:true})};
   layer={src:make(),dst:make()};cache.set(part,layer)
  }
  const id=[im.src,x,y,revision,cx].join('/');
  if(layer.id!==id){
   const {src,dst}=layer;
   src.clearRect(0,0,208,148);
   src.drawImage(im,x,y,w,h,full?20:28,full?20:35,dw/scale,dh/scale);
   const pixel=src.getImageData(0,0,208,148),result=dst.createImageData(208,148);
   const raw=new Uint32Array(pixel.data.buffer),out=new Uint32Array(result.data.buffer);
   const stroke=full?sin(idx*pi/20):sin(clamp((idx-15)/23,0,1)*tau);
   const lift=(bh-1)*26;
   for(let j=0;j<148;j++){
    const py=j-20,head=clamp((72-py-lift)/12,0,1);
    const height=py+lift*head+(92-py)*(1-1/bh)*(1-head);
    const sy=height+(46-height)*(1-1/hs)*head;
    const width=bw+(hs-bw)*head;
    for(let i=0;i<208;i++){
     const px=i-104-cx,d=abs(px);
     const wing=part==='body'?0:clamp((d-36)/25,0,1);
     const offset=wing*(bend+(scratch-1)*10*stroke*(px>0?1:-1));
     const u=rd(104+cx+px/width*(1-wing)+wing*Math.sign(px)*(36+(d-36)/wl));
     const v=rd(20+sy*(1-wing)+(py+lift*.65+offset)*wing);
     if(u>=0&&u<208&&v>=0&&v<148)out[j*208+i]=raw[v*208+u]
    }
   }
   dst.putImageData(result,0,0);layer.id=id
  }
  args.splice(0,9,layer.dst.canvas,0,0,208,148,C-104*scale,dy-(full?20:35)*scale,208*scale,148*scale)
 }
 studio={
  solo:true,zoom:false,focus,shape,
  tick(dt){
   if(paused || (clip===4 && !readySprite('cue')))return 0;
   const step=dt*Number($('rate').value);
   elapsed=(elapsed+step)%duration;position();return step
  },
  preview(im,scale,top){
   if(clip===4){
    const atlas=readySprite('cue');
    if(!atlas&&!bank.records.cue)requestSprite('cue',true);
    if(atlas){djCue(atlas,scale,top,elapsed);return true}
    if(bank.records.cue?.state==='failed')$('feedback').textContent='扶耳机素材加载失败，请重新选择动作';
   }
   const index=clip===4?0:(clip?80+40*(clip-1):0)+frameIndex()*(smallSprites?2:1);
   djLegacy(im,index,scale,top);return true
  },
  platter(idle){
   if(clip!==4)return idle;
   const u=clamp((elapsed-cueLift)/cueHold,0,1);
   return .5*(tuning?.scratch||1)*sin(tau*u*u*(3-2*u))
  }
 };
 message(hint);clipStart();fields();apply();persist();resize();
 new ResizeObserver(()=>resize()).observe(fit)
})();
