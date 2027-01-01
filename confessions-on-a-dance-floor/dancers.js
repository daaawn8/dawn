'use strict';
let catJump=0,bunnyJump=0,dogJump=0,shades=true,pose=-1,lastPose=-1;
// Original loop + three original button gestures, with cueing as a fourth,
// not a replacement. Finish the current gesture before a queued click.
let djTime=0,djBeatOrigin=0,djCueAt=-1,djCueFrom=0,djCueWanted=false,djQueued=0,djNextCue=18;
function nextDJGesture(){
 lastPose=(lastPose+1)%4;
 if(lastPose===3){pose=-1;djCueWanted=true;requestSprite('cue',true)}
 else pose=0;
 djNextCue=djTime+18
}
function poseDJ(){
 if(pose>=0||djCueAt>=0||djCueWanted)djQueued=Math.min(4,djQueued+1);
 else nextDJGesture();
 burst(C,F-60,9)
}
$('dj').onclick=poseDJ;
$('shades').onclick=()=>{
 shades=!shades;requestSprite(shades?'djCool':'dj',true);$('shades').setAttribute('aria-pressed',shades);
 burst(C,F-58,6)
};
function lightMenu(show){
 $('looks').hidden=!show;$('lights').setAttribute('aria-expanded',show);
 if(show)closet(false)
}
$('lights').onclick=()=>lightMenu($('looks').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#lights,#looks'))lightMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')lightMenu(false)});
const sparks=[];
function burst(x,y,count=12){
 for(let i=0;i<count;i++){
  const a=tau*(i/count),v=20+Math.random()*52;
  sparks.push({x,y,vx:cos(a)*v,vy:sin(a)*v-39,life:1.1,kind:i%3,col:[hot,gold,ice,'#dabcff'][i%4]})
 }
}
function glitter(dt){
 for(let i=sparks.length-1;i>=0;i--){
  let p=sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=85*dt;p.life-=dt;
  if(p.life<=0){sparks.splice(i,1);continue}
  G.globalAlpha=Math.min(1,p.life*3);
  if(!p.kind)H(p.x-5,p.y-4,.65,p.col,white,edge);
  else if(p.kind===1)star(p.x,p.y,3,p.col);
  else R(p.x,p.y,3,3,p.col);
  G.globalAlpha=1
 }
}
const styles=[palettes,[
 ['#344680','#7f92dc','#e5bef3','#fff6ce','#ffa2e5','#9cfafc','#6d67aa','#a99ed7','#def7ff'],palettes[0],palettes[1]],
 [['#09306b','#157dc4','#39d6ed','#e6fff8','#7ffefa','#fffaa8','#294da1','#488ad1','#affff8'],palettes[2],palettes[0]]];
const cast=ctx('cast'),buttons=[...document.querySelectorAll('[data-look]')],options=[...document.querySelectorAll('[data-pet]')];
// Visitor mode leaves the renderer untouched. The optional studio supplies
// preview controls and per-composition artwork adjustments.
let studio=null, tuning=null;
let smallSprites=compactDevice||mobile||innerWidth<=760||navigator.connection?.saveData;
let boardScale=1,catX,rearSize,pairSize,guestSize;
let look=-1,guest='',guestX,guestY,arrival=0,requested=0,bank=null;
const wardrobeNames=options.map(b=>b.dataset.pet);
const spriteNames=['cats','dj','djCool','cue',...wardrobeNames];
// At most two atlases are loading concurrently, and only the selected look
// is kept in memory. Larger atlases never need to be decoded on an iPhone.
function disposeBank(old){
 if(!old)return;
 old.disposed=true;old.queue.length=0;
 for(const record of Object.values(old.records)){
  clearTimeout(record.timer);
  if(record.image){record.image.onload=null;record.image.onerror=null;record.image.removeAttribute('src')}
  record.image=null;
 }
}
function requestSprite(name,priority=false){
 if(!bank||!spriteNames.includes(name))return;
 let r=bank.records[name];
 if(!r){
  r=bank.records[name]={name,state:'queued',image:null,tries:0};
  if(priority)bank.queue.unshift(r);else bank.queue.push(r);
 }else if(r.state==='failed'&&priority){
  r.state='queued';r.tries=0;bank.queue.unshift(r);
 }else if(priority&&r.state==='queued'){
  bank.queue=bank.queue.filter(x=>x!==r);bank.queue.unshift(r)
 }
 drain(bank);
}
function drain(group){
 if(group.disposed||bank!==group)return;
 while(group.running<2&&group.queue.length){
  const r=group.queue.shift();
  if(r.state!=='queued')continue;
  r.state='loading';r.tries++;group.running++;
  const im=new Image();r.image=im;
  let done=false;
  const finish=(ok)=>{
   if(done)return;done=true;clearTimeout(timer);im.onload=null;im.onerror=null;
   if(group.disposed||group!==bank)return;
   group.running--;
   if(ok&&im.naturalWidth){r.state='ready'}
   else{
    im.removeAttribute('src');r.image=null;
    if(r.tries<2){r.state='queued';group.queue.push(r)}
    else r.state='failed';
   }
   if(!$('closet').hidden)portraits();
   drain(group)
  };
  const timer=r.timer=setTimeout(()=>finish(false),12000);
  im.onload=()=>finish(true);im.onerror=()=>finish(false);
  im.decoding='async';
  const lite=smallSprites&&r.name!=='beagle';
  const path=r.name==='cue'?'cue/'+group.look:(lite?'mobile/':'')+group.look+r.name;
  im.src='./pets/'+path+'.webp?v=6'+(r.tries>1?'&retry=1':'');
 }
}
function readySprite(name){
 const r=bank?.records[name];
 return r?.state==='ready'&&r.image?.complete&&r.image.naturalWidth?r.image:null
}
for(const b of options){
 const p=b.appendChild(document.createElement('canvas'));p.width=p.height=108;
 b.onclick=()=>join(b.dataset.pet)
}
function portraits(){
 for(const b of options){
  const name=b.dataset.pet,im=readySprite(name),g=b.firstChild.getContext('2d');
  g.clearRect(0,0,108,108);
  if(im){
   const s=im.width/760;
   try{g.drawImage(im,16*s,(name==='bun'?5:16)*s,44*s,44*s,0,0,108,108)}
   catch{ /* keep the tile empty until the real atlas is available */ }
  }
  b.setAttribute('aria-busy',!im);
  b.setAttribute('aria-pressed',guest===name)
 }
}
function choose(i){
 if(!styles[i])return;
 requested=i;
 if(look===i&&bank)return;
 if(bank){djCueAt=-1;djCueWanted=false;djNextCue=djTime+18}
 disposeBank(bank);
 look=i;theme=i===1?1:0;document.body.dataset.mode=i;
 bank={look:i,records:{},queue:[],running:0,disposed:false};
 // Prioritize the animals visible on stage; wardrobe sprites load on demand.
 for(const name of ['cats',shades?'djCool':'dj','bun','dog'])requestSprite(name);
 if(guest)requestSprite(guest,true);
 if(!$('closet').hidden)for(const name of wardrobeNames)requestSprite(name);
 for(let b of buttons)b.setAttribute('aria-pressed',+b.dataset.look===i);
 portraits()
}
buttons.forEach(b=>b.onclick=()=>{choose(+b.dataset.look);lightMenu(false);shine=.7;burst(C+mirrorX,by,12)});
choose(0);
// Scale from the foot position on the perspective floor. Sprite anchors,
// shadows and hit targets use the same coordinates in both compositions.
function depthScale(y){
 const d=clamp((y-F)/(Y-F),0,1);
 return mobile?.62+.44*d:.80+.30*d
}
function layoutCast(){
 const display=$('club').getBoundingClientRect().width/W;
 const density=clamp(display*(window.devicePixelRatio||1),1,smallSprites?1.5:2.5);
 const ww=rd(W*density),hh=rd(Y*density);
 if(cast.canvas.width!==ww||cast.canvas.height!==hh){cast.canvas.width=ww;cast.canvas.height=hh}
 cast.setTransform(ww/W,0,0,hh/Y,0,0);
 animalX=mobile?(guest?33:43):guest?72:101;
 animalY=mobile?(guest?237:248):193;
 catX=guest?(mobile?99:207):C;feet=mobile?308:214;
 guestX=mobile?196:333;guestY=mobile?302:207;
 rearSize=depthScale(animalY);pairSize=depthScale(feet)*(mobile?1.10:1);
 guestSize=depthScale(guestY);
 if(tuning){
  rearSize*=tuning.backScale; pairSize*=tuning.catsScale; guestSize*=tuning.guestScale;
  animalY+=tuning.backY; feet+=tuning.catsY; guestY+=tuning.guestY;
 }
 place('cats',catX,feet-34*pairSize,109*pairSize,76*pairSize);
 place('bunny',animalX,animalY-37*rearSize,62*rearSize,81*rearSize);
 place('puppy',W-animalX,animalY-31*rearSize,64*rearSize,68*rearSize);
 const gh=(guest==='bun'?81:68)*guestSize;
 place('guest',guestX,guestY-gh/2,64*guestSize,gh);
 $('guest').hidden=!guest;
}
function closet(show){
 if(show){lightMenu(false);for(const name of wardrobeNames)requestSprite(name);portraits()}
 $('closet').hidden=!show;$('join').setAttribute('aria-expanded',show);
 $('leave').hidden=!guest;
}
function join(name){
 guest=wardrobeNames.includes(name)?name:'';if(guest)requestSprite(guest,true);arrival=1;layoutCast();closet(false);portraits();burst(guestX,guestY-35,15);
 $('join').lastChild.textContent=guest?'换个造型':'加入舞池'
}
$('leave').onclick=()=>join('');
$('guest').onclick=()=>closet(true);
$('join').onclick=()=>closet($('closet').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#join,#closet,#guest'))closet(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closet(false)});
function sprite(name,x,y,b,scale=1){
 const im=readySprite(name);
 if(!im)return false;
 const pair=name==='cats',n=pair?120:name==='beagle'?20:40;
 const idx=((rd(b*10)%n)+n)%n;
 const width=(pair?128:76)*scale,height=(pair?96:90)*scale;
 const top=y-height+(pair?12:6)*scale;
 const w=im.width/10,h=im.height*10/n;
 try{cast.drawImage(im,w*(idx%10),h*floor(idx/10),w,h,x-width/2,top,width,height);return true}
 catch{return false}
}
// The source atlas has 200 full frames (100 half-rate on compact devices):
// 0–79 idle, 80–119 right wing, 120–159 left wing, 160–199 both wings.
function djIdleIndex(){return ((rd((beat-djBeatOrigin)*20)%80)+80)%80}
function coverBelly(){
 cast.save();cast.imageSmoothingEnabled=false;
 cast.drawImage(consoleLayer,C-86,F-38+(tuning?.deskY||0));cast.restore()
}
// Stretch only the lower torso, below the neck. Both versions extend
// behind the opaque desk, so subpixel scaling cannot expose a sky seam.
function torso(im,sx,sy,sw,sh,x,y,w,h,center,scale){
 const waist=F-32-16*scale;
 const cut=(waist-y)/h;
 cast.drawImage(im,sx,sy,sw,sh,x,y,w,h);
 const left=center-20*scale,span=40*scale;
 cast.drawImage(im,sx+sw*(left-x)/w,sy+sh*cut,sw*span/w,sh*(1-cut),
                left,waist,span,h*(1-cut)*1.35)
}
function djLegacy(im,idx,scale,top){
 const i=smallSprites?floor(idx/2):idx,sw=im.width/10,sh=im.height/(smallSprites?10:20);
 const center=C+6*scale*sin((smallSprites?2*i:i)*tau/40),radius=25.5*scale;
 const args=[im,sw*(i%10),sh*floor(i/10),sw,sh,C-84*scale,top,168*scale,112*scale];
 if(tuning)studio.shape(args,scale,center,idx,'full');
 torso(...args,center,scale);
 coverBelly();
 // Only the flippers can cross the platter, never the mixer or front panel.
 cast.save();cast.beginPath();
 const lip=F-36+(tuning?.deskY||0);
 cast.rect(0,lip,center-radius,14);cast.rect(center+radius,lip,W-center-radius,14);
 cast.clip();
 try{cast.drawImage(...args)}finally{cast.restore()}
}
const cueLead=.27,cueLift=.62,cueHold=2.1,cueEnd=cueLead+2*cueLift+cueHold;
function cueTile(g,im,i,scale,top){
 const sw=im.width/8,sh=im.height/5;
 const args=[im,sw*(i%8),sh*floor(i/8),sw,sh,C-76*scale,top+15*scale,152*scale,90*scale];
 if(tuning)studio.shape(args,scale,C,i,'hands');
 g.drawImage(...args)
}
function cueHandsFrame(u){
 if(u<cueLift)return 2+rd(12*clamp(u/cueLift,0,1));
 if(u<cueLift+cueHold)return 15+rd(23*(u-cueLift)/cueHold);
 return 2+rd(12*clamp(1-(u-cueLift-cueHold)/cueLift,0,1))
}
function djCue(im,scale,top,u){
 const g=cast;
 const sw=im.width/8,sh=im.height/5;
 const args=[im,shades?sw:0,0,sw,sh,C-76*scale,top+15*scale,152*scale,90*scale];
 if(tuning)studio.shape(args,scale,C,0,'body');
 torso(...args,C,scale);
 coverBelly();
 g.save();g.beginPath();g.rect(0,0,W,F-22+(tuning?.deskY||0));g.clip();
 try{cueTile(g,im,cueHandsFrame(u),scale,top)}catch{/* no substitute art */}finally{g.restore()}
}
function djPlatterAngle(t){
 // The marker follows the same eased single stroke, not a fast Lissajous loop.
 const idle=beat*pi*.5+1.55*(tuning?.scratch||1)*sin(beat*pi+pi);
 if(studio?.solo)return studio.platter(idle);
 if(djCueAt<0)return idle;
 const age=t-djCueAt-cueLead-cueLift;
 if(age>cueHold){
  const h=clamp((age-cueHold)/cueLift,0,1),q=h*h*(3-2*h);
  const delta=idle-djCueDisc;return djCueDisc+q*Math.atan2(sin(delta),cos(delta))
 }
 const u=clamp(age/cueHold,0,1),q=u*u*(3-2*u);
 return djCueDisc+.50*(tuning?.scratch||1)*sin(tau*q)
}
let djCueDisc=0;
function drawDJ(t){
 djTime=t;
 const im=readySprite(shades?'djCool':'dj')||readySprite(shades?'dj':'djCool');
 if(!im){coverBelly();return}
 const scale=(mobile?.75:.54)*(tuning?.djScale||1),top=F-32-92*scale+(tuning?.djY||0);
 if(studio?.preview(im,scale,top))return;
 const playing=!$('song').paused;
 if(djQueued&&pose<0&&djCueAt<0&&!djCueWanted){djQueued--;nextDJGesture()}
 // Optional natural flourish only while music plays; no extra atlas is
 // requested during initial paint. A button press can request it sooner.
 if(playing&&t>=djNextCue-3&&!bank.records.cue)requestSprite('cue');
 if(playing&&t>=djNextCue&&pose<0&&djCueAt<0)djCueWanted=true;
 if(djCueWanted||djCueAt>=0){
  if(!bank.records.cue)requestSprite('cue',true);
  const atlas=readySprite('cue');
  if(!atlas&&bank.records.cue?.state==='failed'){djCueWanted=false;djCueAt=-1;djNextCue=t+18}
  if(atlas){
   if(djCueAt<0){
    djCueWanted=false;djCueAt=t;djCueFrom=djIdleIndex();
    djCueDisc=beat*pi*.5+1.55*sin(beat*pi+pi)
   }
   const age=t-djCueAt;
   if(age<cueLead){
    // Land on a matching neutral frame by playing at most ten source
    // frames, rather than dissolving together two sets of wings.
    const target=rd(djCueFrom/20)*20,p=age/cueLead,q=p*p*(3-2*p);
    djLegacy(im,rd(djCueFrom+(target-djCueFrom)*q)%80,scale,top);return
   }
   if(age<cueEnd){djCue(atlas,scale,top,age-cueLead);return}
   djBeatOrigin=beat;djCueAt=-1;djCueWanted=false;djNextCue=t+18
  }
 }
 const idx=pose>=0&&lastPose>=0&&lastPose<3?80+40*lastPose+Math.min(39,floor(40*pose)):djIdleIndex();
 djLegacy(im,idx,scale,top)
}
function shadow(x,y,w=22){
 const gr=cast.createRadialGradient(x,y,0,x,y,w);gr.addColorStop(0,'#1b033091');gr.addColorStop(.64,'#29133c6b');gr.addColorStop(1,'#49145300');
 cast.save();cast.translate(x,y);cast.scale(1,.205);cast.translate(-x,-y);cast.fillStyle=gr;cast.fillRect(x-w,y-w,w*2,w*2);cast.restore()
}
function bubble(x,y,r){
 const g=cast;g.save();g.translate(x,y);let l=g.createRadialGradient(0,0,r*.2,0,0,r);
 l.addColorStop(0,'#f4feff08');l.addColorStop(.67,'#e4fff930');l.addColorStop(.89,'#efbff889');l.addColorStop(1,'#caffffbc');
 g.beginPath();g.arc(0,0,r,0,tau);g.fillStyle=l;g.fill();g.beginPath();g.arc(0,0,r*.77,3.5,4.6);g.lineWidth=r*.16;g.strokeStyle='#fff';g.stroke();g.restore()
}
function drawDancers(t){
 cast.clearRect(0,0,W,Y);
 if(look===2)for(let i=0;i<(smallSprites?6:12);i++)bubble((i*71+12*sin(t+i))%W,Y+18-(t*9+i*85)%(Y+32),4+seed(i)*9);
 if(look===0)for(let i=0;i<(smallSprites?6:10);i++){
  G.globalAlpha=.55+.22*sin(t*2+i);H((i*89+15*sin(t+i)+W)%W,F-5-(t*4+i*33)%(F-5),.42+seed(i)*.25,'#ffbcde',white,'#fff6eb');G.globalAlpha=1
 }
 try{drawDJ(t)}catch{coverBelly()}
 for(let s of [-1,1]){
  let x=s===-1?animalX:W-animalX,boost=s===-1?bunnyJump:dogJump;
  let dy=boost>0?4*boost*(1-boost)*17:0;
  const name=s===-1?'bun':'dog';if(readySprite(name)){shadow(x,animalY,26*rearSize);sprite(name,x,animalY-dy,beat+(s===-1?0:1),rearSize)}
 }
 if(guest&&readySprite(guest)){
  const j=arrival>0?60*arrival*(1-arrival):0;
  shadow(guestX,guestY,22*guestSize);sprite(guest,guestX,guestY-j,beat+2,guestSize);
  heart(cast,guestX-5,guestY-j-(guest==='bun'?89:74)*guestSize,.65,'#ff4697',white,white);
 }
 let b=beat,v=b*tau/12+.18,k=pairSize;
 if(readySprite('cats')){
  for(let s of [-1,1])shadow(catX+s*k*21*cos(v),feet-s*k*4.55*sin(v),19*k);
  sprite('cats',catX,feet-(catJump>0?21*4*catJump*(1-catJump):0),b,k);
 }

}
function mirror(t){
 const x=C+mirrorX,y=by-abs(mirrorX)*.095,r=radius,theta=t*.56+spin;
 line(C,0,x,y,'#d9dafa',2);R(x-3,y-r-3,7,4,edge);
 glow(x,y,r*2.2,pal[5]+'66');
 G.save();G.translate(x,y);
 G.beginPath();G.arc(0,0,r+.6,0,tau);G.fillStyle='#553d86';G.fill();
 const n=smallSprites?10:12,cols=smallSprites?22:26;
 for(let j=0;j<n;j++){
  const a=(j/n-.5)*pi,b=((j+1)/n-.5)*pi,lat=(a+b)/2;
  for(let i=0;i<cols;i++){
   const u=i*tau/cols+theta,v=u+tau/cols,lon=(u+v)/2;
   if(cos(lon)<0)continue;
   const X=sin(lon)*cos(lat),Y=sin(lat),Z=cos(lon)*cos(lat);
   let light=38+24*Z+14*sin(X*8+Y*1.8)+11*cos(Y*9-X*2)+seed(i*72+j)*12;
   light+=65*Math.pow(max0(-X*.45-Y*.46+Z*.78),18)+40*Math.pow(max0(X*.64+Y*.23+Z*.73),17);
   const hue=233+56*sin(X*5-Y*3)+seed(i*9+j)*20;
   G.beginPath();for(let [p,q] of [[a,u],[a,v],[b,v],[b,u]])G.lineTo(r*cos(p)*sin(q),r*sin(p));
   G.closePath();G.fillStyle='hsl('+hue+',78%,'+Math.min(100,light)+'%)';G.fill();G.strokeStyle='#44265aae';G.lineWidth=.57;G.stroke()
  }
 }
 G.restore();
 star(x-r*.46,y-r*.48,4+rd(1.3*sin(theta*4)),white);
 star(x+r*.62,y+r*.27,3+rd(sin(theta*6)),white)
}
const max0=x=>Math.max(0,x);
// Paint the diffraction once in polar coordinates. Each strip bends
// as it approaches the rim. Spin the finished texture with the charm.
function discSurface(){
 const canvas=document.createElement('canvas'),size=smallSprites?192:384,mid=size/2;
 canvas.width=canvas.height=size;
 const g=canvas.getContext('2d'),im=g.createImageData(size,size);
 const colors=['a28aff','70ddff','87ffdd','fcff9f','ff98b8','ff80f3','be94ff','b6ffff','fffed1','ffb0e3'].map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let dx=x+.5-mid,dy=y+.5-mid,r=Math.hypot(dx,dy)/mid;
  if(r>1)continue;
  let a=Math.atan2(dy,dx)+.88*sin((r-.3)*4.1)-.67*r+tau;
  let u=(a/tau*10)%10,i=floor(u),v=u-i;
  let stripe=(.5+.5*cos(5*a+.34))**12;
  let shine=.08+.36*stripe+.14*(.5+.5*cos(5*a+1))**32+.08*(.5+.5*cos(108*r))**7;
  let p=(y*size+x)*4;
  for(let c=0;c<3;c++)im.data[p+c]=(colors[i][c]*(1-v)+colors[(i+1)%10][c]*v)*(1-shine)+255*shine;
  im.data[p+3]=clamp((1-r)*mid,0,1)*255
 }
 g.putImageData(im,0,0);return canvas
}
const foil=discSurface();
function turnDisc(t){
 const g=ctx('cd'),size=smallSprites?144:288;if(g.canvas.width!==size)g.canvas.width=g.canvas.height=size;
 g.clearRect(0,0,size,size);g.save();g.scale(size/144,size/144);g.translate(72,72);
 function circle(r,c){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,tau);g.fill()}
 circle(69,'#442256');circle(67,'#fffffd');
 g.save();g.rotate(t*1.68);g.drawImage(foil,-64,-64,128,128);
 heart(g,36,-24,1.45,'#ff65b0','#fff','#fff');g.restore();
 circle(24,'#ffffffab');circle(20,'#aa9ad5');circle(15,'#ffebff');circle(11,'#392051');
 dot(g,-34,-38,8,white);dot(g,-43,-28,3,white);g.restore()
}
