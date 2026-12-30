'use strict';

const tracks = [
  {title:'Agony', artist:'Yung Lean', vinyl:'black', label:'ice', start:47, light:8},
  {title:'360', artist:'Charli xcx', vinyl:'green', label:'ink', mark:'#8ace00', start:-32, light:-7},
  {title:'Track 10', artist:'Charli xcx', vinyl:'black', label:'paper', start:123, light:13}
];

function layout(w,h){
  const vertical = w/h < 1.08;
  const s = vertical ? Math.min(w*.92/466, h*.523/366) : Math.min(w*.556/466, h*.77/366);
  const x = vertical ? w/2 : .66*w;
  const y = vertical ? Math.min(h*.682, h*.56 + s*96) : h/2;
  const r = 150*s, dx = x-233*s, dy = y-183*s;
  const spindle = [x-59*s, y-14*s];
  const row = Math.max(.1*r, Math.min(.68*r, dy-1.18*r-74));
  const origin = i => vertical
    ? [w/2+(i-1)*Math.min(.385*w,1.44*r),row]
    : [r*.215,h/2+(i-1)*Math.min(h*.389,r*1.41)];
  function lift(i){
    const [a,b] = origin(i);
    return vertical ? [a,b+.14*r] : [a+.195*r,b-.024*r];
  }
  function caption(i){
    const [a,b] = lift(i);
    return vertical ? [w/2,(b+1.024*r+dy)/2] : [(a+r+dx)/2,b];
  }
  return {s,x,y,r,dx,dy,spindle,origin,lift,caption,vertical};
}

const stage = document.querySelector('main');
const deck = document.querySelector('#deck');
const arm = document.querySelector('#arm');
const song = document.querySelector('#song');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let L, playing = -1, over = -1, grab = null, switching = false, swapTimer, hideTimer;

function position(el,x,y,w,h){
  Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
}
function place(d,[x,y],scale){
  d.style.transform = 'translate3d('+(x-L.r)+'px,'+(y-L.r)+'px,0) scale('+scale+')';
}
function showSong(i){
  clearTimeout(hideTimer);
  if(i < 0){ song.style.opacity = 0; return; }
  const {title,artist} = tracks[i];
  const [a,b] = L.caption(i);
  const gap = L.dx-L.lift(i)[0]-L.r;
  let fs = L.vertical ? Math.min(38, (L.dy-b)*.93)
    : Math.min(title.length>5 ? 43 : 52, gap*(title.length>5 ? .207 : .255), L.s*30);
  song.firstElementChild.textContent = title;
  song.lastElementChild.textContent = artist;
  Object.assign(song.style,{left:a+'px',top:b+'px',fontSize:Math.max(18,fs)+'px',opacity:1});
}
function paint(){
  discs.forEach((d,i)=>{
    const held = grab?.index===i, on = playing===i;
    const lift = held || (!grab && over===i && !on);
    d.classList.toggle('lift',lift);
    d.classList.toggle('drag',held && grab.moved);
    d.classList.toggle('play',on && !held);
    d.style.zIndex = held ? 10 : on ? 5 : lift ? 4 : i===1 ? 3 : 2;
    d.setAttribute('aria-pressed',String(on));
    place(d,held ? grab.pos : on ? L.spindle : lift ? L.lift(i) : L.origin(i),held ? 1.045 : lift ? 1.024 : 1);
  });
  showSong(grab ? (grab.moved ? -1 : grab.index) : over);
}
function resize(){
  const {width,height} = stage.getBoundingClientRect();
  if(!width || !height) return;
  if(grab){grab=null;over=-1;arm.classList.toggle('on',playing>=0);}
  L=layout(width,height);
  const {s,x,y,r,dx,dy} = L;
  stage.classList.add('resizing');
  stage.style.fontSize = (s*4.59)+'px';
  position(deck,dx,dy,466*s,366*s);
  position(arm,x+86*s,y-174*s,120*s,328*s);
  discs.forEach(d=>position(d,0,0,2*r,2*r));
  paint();
  void stage.offsetWidth;
  stage.classList.remove('resizing');
}
function select(i,touch=false){
  clearTimeout(swapTimer);
  const wait = !reduced.matches && arm.classList.contains('on') ? 490 : 0;
  arm.classList.remove('on');
  over=-1;grab=null;switching=true;
  showSong(-1);
  if(wait && i>=0 && i!==playing){
    const d=discs[i];
    d.className='disc lift';
    d.style.zIndex=10;
    place(d,L.spindle,1.04);
  }
  function swap(){
    playing=i;
    switching=false;
    paint();
    arm.classList.toggle('on',i>=0);
    if(touch && i>=0){
      showSong(i);
      hideTimer=setTimeout(()=>showSong(-1),1700);
    }
  }
  if(wait) swapTimer=setTimeout(swap,wait);
  else swap();
}
function cancel(){
  grab=null;over=-1;
  arm.classList.toggle('on',playing>=0);
  paint();
}
function makeDisc(track,i){
  const d=document.createElement('button');
  d.type='button';
  d.className='disc';
  d.setAttribute('aria-label',track.title+' · '+track.artist);
  d.innerHTML='<span class="surface"><span class="label"></span></span>';
  d.style.setProperty('--pressing','url(pressings/'+track.vinyl+'.webp)');
  d.style.setProperty('--label','url(pressings/'+track.label+'.webp)');
  d.style.setProperty('--start',track.start+'deg');
  d.style.setProperty('--light',track.light+'deg');
  if(track.mark) d.style.setProperty('--mark',track.mark);
  d.onpointerenter=e=>{
    if(e.pointerType==='mouse' && !grab && !switching){over=i;paint();}
  };
  d.onpointerleave=()=>{if(!grab && over===i){over=-1;paint();}};
  d.onfocus=()=>{if(!grab && d.matches(':focus-visible')){over=i;paint();}};
  d.onblur=()=>{if(!grab && over===i){over=-1;paint();}};
  d.onpointerdown=e=>{
    if(e.button!==0 || grab || switching || !e.isPrimary)return;
    e.preventDefault();
    d.setPointerCapture(e.pointerId);
    const b=d.getBoundingClientRect(), box=stage.getBoundingClientRect();
    const start=[b.x+b.width/2-box.x,b.y+b.height/2-box.y];
    const touch=e.pointerType!=='mouse';
    grab={index:i,id:e.pointerId,x:e.clientX,y:e.clientY,start,
      pos:touch && i!==playing ? L.lift(i) : start,box,touch,moved:false};
    if(playing===i)arm.classList.remove('on');
    over=-1;
    paint();
  };
  d.onpointermove=e=>{
    if(grab?.id!==e.pointerId)return;
    const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
    if(!grab.moved && Math.hypot(dx,dy)<(grab.touch?9:5))return;
    grab.pos=[grab.start[0]+dx,grab.start[1]+dy];
    if(!grab.moved){grab.moved=true;paint();}
    else place(d,grab.pos,1.045);
  };
  d.onpointerup=e=>{
    if(grab?.id!==e.pointerId)return;
    const {moved,pos,box,touch}=grab;
    grab=null;
    if(!moved){select(i===playing?-1:i,touch);return;}
    const near=(x,y)=>Math.hypot(x-L.spindle[0],y-L.spindle[1])<L.r*1.05;
    if(near(...pos)||near(e.clientX-box.x,e.clientY-box.y))select(i,touch);
    else if(playing===i)select(-1);
    else cancel();
  };
  d.onlostpointercapture=d.onpointercancel=e=>{if(grab?.id===e.pointerId)cancel();};
  d.onclick=e=>{if(e.detail===0 && !switching && !grab)select(i===playing?-1:i);};
  stage.append(d);
  return d;
}
const discs=tracks.map(makeDisc);
window.addEventListener('keydown',e=>{if(e.key==='Escape')select(-1);});
window.addEventListener('blur',()=>{if(grab)cancel();});
resize();
new ResizeObserver(resize).observe(stage);
