'use strict';
let catJump=0,bunnyJump=0,dogJump=0,shades=true,pose=-1,lastPose=-1;
function poseDJ(){
 let next=floor(Math.random()*3);
 if(next===lastPose)next=(next+1+floor(Math.random()*2))%3;
 lastPose=next;pose=0;burst(C,F-60,9)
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
const smallSprites=compactDevice||matchMedia('(max-width: 760px)').matches;
let look=-1,guest='',guestX,guestY,arrival=0,requested=0,bank=null;
const spriteNames=['cats','dj','djCool','bun','dog','seal','bear'];
const wardrobeNames=['seal','bear','bun','dog'];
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
  im.src='./pets/'+(smallSprites&&(r.name==='cats'||r.name.startsWith('dj'))?'mobile/':'')+group.look+r.name+'.webp'+(r.tries>1?'?retry=1':'');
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
function layoutCast(){
 const density=smallSprites?1.5:2,ww=rd(W*density),hh=rd(Y*density);
 if(cast.canvas.width!==ww||cast.canvas.height!==hh){cast.canvas.width=ww;cast.canvas.height=hh}
 cast.setTransform(density,0,0,density,0,0);
 animalX=mobile?43:guest?74:108;animalY=mobile?(guest?238:264):205;
 guestX=mobile?W-41:W-154;guestY=mobile?303:221;
 place('bunny',animalX,animalY-39,70,80);place('puppy',W-animalX,animalY-32,70,72);
 place('guest',guestX,guestY-32,64,67);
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
 const pair=name==='cats',n=pair?120:40;
 const idx=((rd(b*10)%n)+n)%n;
 const width=(pair?128:76)*scale,height=(pair?96:90)*scale;
 const top=y-height+(pair?12:6)*scale;
 const w=im.width/10,h=im.height*10/n;
 try{cast.drawImage(im,w*(idx%10),h*floor(idx/10),w,h,x-width/2,top,width,height);return true}
 catch{return false}
}
// Keep the original penguin's shaded face, headphones and belly texture.
// Replace the old fixed flippers with a curved shoulder-elbow-wrist rig.
// All coordinates share the deck's coordinate system, so the tip stays
// on the platter even when the stage changes between phone and desktop.
function flipper(root,elbow,wrist,scale){
 const g=cast;
 const normal=(a,b)=>{let d=Math.hypot(b.x-a.x,b.y-a.y)||1;return {x:-(b.y-a.y)/d,y:(b.x-a.x)/d}};
 const n1=normal(root,elbow),n2=normal(elbow,wrist);
 const l=Math.hypot(n1.x+n2.x,n1.y+n2.y)||1;
 const ne={x:(n1.x+n2.x)/l,y:(n1.y+n2.y)/l};
 const off=(p,n,k)=>[p.x+n.x*k*scale,p.y+n.y*k*scale];
 const a=off(root,n1,10),b=off(elbow,ne,7.3),c=off(wrist,n2,2.1);
 const d=off(wrist,n2,-2.1),e=off(elbow,ne,-7.3),f=off(root,n1,-10);
 const tip={x:wrist.x+(wrist.x-elbow.x)*.075,y:wrist.y+(wrist.y-elbow.y)*.075};
 // One continuous tapered silhouette: a soft elbow, supple distal
 // segment, and rounded tip, rather than two disconnected cylinders.
 g.beginPath();g.moveTo(...a);
 const mid=(p,q)=>[(p[0]+q[0])*.5,(p[1]+q[1])*.5];
 g.lineTo(...mid(a,b));g.quadraticCurveTo(...b,...mid(b,c));
 g.quadraticCurveTo(...c,tip.x,tip.y);g.quadraticCurveTo(...d,...mid(d,e));
 g.quadraticCurveTo(...e,...mid(e,f));g.lineTo(...f);g.quadraticCurveTo(root.x,root.y,...a);
 g.closePath();
 const light=g.createLinearGradient(root.x,Math.min(root.y,wrist.y)-8*scale,root.x+3*scale,Math.max(root.y,wrist.y)+8*scale);
 light.addColorStop(0,look===2?'#b0b4ce':'#a0a0bc');
 light.addColorStop(.47,'#8587a4');light.addColorStop(1,'#5d627f');
 g.fillStyle=light;g.fill();
 g.strokeStyle='#a4a8c068';g.lineWidth=.55*scale;g.stroke();
}
function drawDJ(){
 const im=readySprite(shades?'djCool':'dj')||readySprite(shades?'dj':'djCool');
 if(!im)return;
 const g=cast,scale=mobile?.75:.57,t=beat*tau;
 // Physical depth: the back edge of the desk is F-35 and its front
 // edge starts at F-22. The abdomen is behind the desk; the wing
 // doing the scratch reaches forward above its top, never its face.
 const bob=1.25*sin(t*.5),cx=C+.8*sin(t*.5),top=F-23-112*scale+bob;
 const active=pose>=0?Math.sin(pose*pi):0;
 const headphoneSide=-1;
 const root=s=>({x:cx+s*21*scale,y:top+73*scale});
 const deckSide=-headphoneSide;
 const platterX=C+deckSide*(mobile?40:47);
 const scratch=sin(t*1.5),back=cos(t*1.5);
 const scratchTip={x:platterX-deckSide*(mobile?3:10)+deckSide*(5.1+active*(lastPose===2?2:0))*scratch,y:F-28+2.15*back};
 const sr=root(deckSide),se={x:cx+deckSide*(mobile?28:25)+deckSide*1.2*sin(t*.75),y:F-32+1.0*back};
 // Low-amplitude upper arm; the forearm/wrist sweeps more across the
 // grooves. The second wing holds the outside edge of the ear cup.
 g.save();g.beginPath();g.rect(0,0,W,F-22);g.clip();
 flipper(sr,se,scratchTip,scale);g.restore();
 const w=im.width/10,h=im.height*10/(smallSprites?100:200);
 g.save();
 // Occlude the torso at the actual rear edge of the tabletop, but
 // never clip the independent wings at that edge.
 g.beginPath();g.rect(0,0,W,F-35);g.clip();
 g.translate(cx,top);g.scale(scale,scale);g.translate(-84,0);
 // Mask only the original straight wing pixels, preserving the real
 // 3D head, headphone, belly and original palette in every look.
 g.beginPath();g.moveTo(0,0);g.lineTo(168,0);g.lineTo(168,65);
 g.lineTo(116,65);g.bezierCurveTo(112,74,110,91,105,101);
 g.bezierCurveTo(101,112,94,116,84,116);
 g.bezierCurveTo(74,116,67,112,63,101);
 g.bezierCurveTo(58,91,56,74,52,65);g.lineTo(0,65);g.closePath();g.clip();
 try{g.drawImage(im,0,0,w,h,0,0,168,112)}catch{g.restore();return}
 g.restore();
 const hr=root(headphoneSide);
 const he={x:cx+headphoneSide*(mobile?34:27)+headphoneSide*active*(lastPose===0?4:2),y:hr.y+1.8+sin(t*.5)*.8};
 const ht={x:cx+headphoneSide*(41.8*scale+active*3),y:top+(50+1.7*sin(t*.75)-active*(lastPose===1?8:5))*scale};
 flipper(hr,he,ht,scale);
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
 drawDJ();
 for(let s of [-1,1]){
  let x=s===-1?animalX:W-animalX,boost=s===-1?bunnyJump:dogJump;
  let dy=boost>0?4*boost*(1-boost)*17:0;
  const name=s===-1?'bun':'dog';if(readySprite(name)){shadow(x,animalY,26);sprite(name,x,animalY-dy,beat+(s===-1?0:1),mobile?.92:1.12)}
 }
 let b=beat,v=b*tau/12+.18,k=mobile?1.27:1.09;
 if(readySprite('cats')){
  for(let s of [-1,1])shadow(C+s*k*21*cos(v),feet-s*k*4.55*sin(v),19*k);
  sprite('cats',C,feet-(catJump>0?21*4*catJump*(1-catJump):0),b,k);
 }
 if(guest&&readySprite(guest)){
  const j=arrival>0?60*arrival*(1-arrival):0;
  shadow(guestX,guestY);sprite(guest,guestX,guestY-j,beat+2,mobile?.89:1.04);
  H(guestX-5,guestY-j-(guest==='bun'?(mobile?81:94):(mobile?66:76)),.65,'#ff4697',white,white)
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
 const canvas=document.createElement('canvas');canvas.width=canvas.height=384;
 const g=canvas.getContext('2d'),im=g.createImageData(384,384);
 const colors=['a28aff','70ddff','87ffdd','fcff9f','ff98b8','ff80f3','be94ff','b6ffff','fffed1','ffb0e3'].map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)));
 for(let y=0;y<384;y++)for(let x=0;x<384;x++){
  let dx=x-191.5,dy=y-191.5,r=Math.hypot(dx,dy)/192;
  if(r>1)continue;
  let a=Math.atan2(dy,dx)+.88*sin((r-.3)*4.1)-.67*r+tau;
  let u=(a/tau*10)%10,i=floor(u),v=u-i;
  let stripe=(.5+.5*cos(5*a+.34))**12;
  let shine=.08+.36*stripe+.14*(.5+.5*cos(5*a+1))**32+.08*(.5+.5*cos(108*r))**7;
  let p=(y*384+x)*4;
  for(let c=0;c<3;c++)im.data[p+c]=(colors[i][c]*(1-v)+colors[(i+1)%10][c]*v)*(1-shine)+255*shine;
  im.data[p+3]=clamp((1-r)*192,0,1)*255
 }
 g.putImageData(im,0,0);return canvas
}
const foil=discSurface();
function turnDisc(t){
 const g=ctx('cd');if(g.canvas.width!==288)g.canvas.width=g.canvas.height=288;
 g.clearRect(0,0,288,288);g.save();g.scale(2,2);g.translate(72,72);
 function circle(r,c){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,tau);g.fill()}
 circle(69,'#442256');circle(67,'#fffffd');
 g.save();g.rotate(t*1.68);g.drawImage(foil,-64,-64,128,128);
 heart(g,36,-24,1.45,'#ff65b0','#fff','#fff');g.restore();
 circle(24,'#ffffffab');circle(20,'#aa9ad5');circle(15,'#ffebff');circle(11,'#392051');
 dot(g,-34,-38,8,white);dot(g,-43,-28,3,white);g.restore()
}
