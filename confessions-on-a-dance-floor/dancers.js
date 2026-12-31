'use strict';
let catJump=0,bunnyJump=0,dogJump=0,shades=true,pose=-1,lastPose=-1;
function poseDJ(){
 let next=floor(Math.random()*3);
 if(next===lastPose)next=(next+1+floor(Math.random()*2))%3;
 lastPose=next;pose=0;burst(C,F-60,9)
}
$('dj').onclick=poseDJ;
$('shades').onclick=()=>{
 shades=!shades;$('shades').setAttribute('aria-pressed',shades);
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
const cast=ctx('cast'),album={},buttons=[...document.querySelectorAll('[data-look]')],options=[...document.querySelectorAll('[data-pet]')];
let look=0,guest='',guestX,guestY,arrival=0,requested=0;
for(const b of options){
 const p=b.appendChild(document.createElement('canvas'));p.width=p.height=108;
 b.onclick=()=>join(b.dataset.pet)
}
function portraits(){
 for(const b of options){
  const im=album[look]?.[b.dataset.pet];if(!im?.naturalWidth)continue;
  let g=b.firstChild.getContext('2d'),s=im.width/760;
  g.clearRect(0,0,108,108);g.drawImage(im,16*s,(b.dataset.pet==='bun'?5:16)*s,44*s,44*s,0,0,108,108);
  b.setAttribute('aria-pressed',guest===b.dataset.pet)
 }
}
function loadLook(i){
 if(album[i])return;
 const bank=album[i]={};
 for(const name of ['cats','dj','djCool','bun','dog','seal','bear']){
  const im=bank[name]=new Image();
  im.onload=()=>{if(i===requested&&Object.values(bank).every(x=>x.naturalWidth))applyLook(i)};
  im.src='./pets/'+i+name+'.webp'
 }
}
function applyLook(i){
 look=i;theme=i===1?1:0;document.body.dataset.mode=i;
 for(let b of buttons)b.setAttribute('aria-pressed',+b.dataset.look===i);
 portraits()
}
function choose(i){
 requested=i;loadLook(i);
 if(Object.values(album[i]).every(x=>x.naturalWidth))applyLook(i)
}
buttons.forEach(b=>b.onclick=()=>{choose(+b.dataset.look);lightMenu(false);shine=.7;burst(C+mirrorX,by,12)});
choose(0);loadLook(1);loadLook(2);
function layoutCast(){
 cast.canvas.width=W*2;cast.canvas.height=Y*2;cast.setTransform(2,0,0,2,0,0);
 animalX=mobile?43:guest?74:108;animalY=mobile?(guest?238:264):205;
 guestX=mobile?W-40:W-154;guestY=mobile?319:221;
 place('bunny',animalX,animalY-39,70,80);place('puppy',W-animalX,animalY-32,70,72);
 place('guest',guestX,guestY-32,64,67);
 $('guest').hidden=!guest;
}
function closet(show){
 if(show)lightMenu(false);
 $('closet').hidden=!show;$('join').setAttribute('aria-expanded',show);
 $('leave').hidden=!guest;
}
function join(name){
 guest=name;arrival=1;layoutCast();closet(false);portraits();burst(guestX,guestY-35,15);
 $('join').lastChild.textContent=guest?'换个造型':'加入舞池'
}
$('leave').onclick=()=>join('');
$('guest').onclick=()=>closet(true);
$('join').onclick=()=>closet($('closet').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#join,#closet,#guest'))closet(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closet(false)});
function sprite(name,x,y,b,scale=1){
 let im=album[look][name];if(!im.naturalWidth)return;
 let pair=name==='cats',dj=name.startsWith('dj'),n=pair?120:dj?200:40;
 const loop=pair?120:dj?80:40;
 const idx=dj&&pose>=0?80+40*lastPose+floor(pose*40):((rd(b*(dj?20:10))%loop)+loop)%loop;
 let w=im.width/10,h=im.height*10/n;
 let width=(pair?128:dj?84:76)*scale,height=(pair?96:dj?56:90)*scale;
 cast.drawImage(im,w*(idx%10),h*floor(idx/10),w,h,x-width/2,y-height+(pair?12:dj?10:6)*scale,width,height)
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
 if(look===2)for(let i=0;i<12;i++)bubble((i*71+12*sin(t+i))%W,Y+18-(t*9+i*85)%(Y+32),4+seed(i)*9);
 if(look===0)for(let i=0;i<10;i++){
  G.globalAlpha=.55+.22*sin(t*2+i);H((i*89+15*sin(t+i)+W)%W,F-5-(t*4+i*33)%(F-5),.42+seed(i)*.25,'#ffbcde',white,'#fff6eb');G.globalAlpha=1
 }
 cast.save();cast.beginPath();cast.rect(0,0,W,F-35);cast.rect(0,F-35,C-20,11);cast.rect(C+20,F-35,C-20,11);cast.clip();
 sprite(shades?'djCool':'dj',C,F-32,beat,mobile?1.5:1.08);cast.restore();
 for(let s of [-1,1]){
  let x=s===-1?animalX:W-animalX,boost=s===-1?bunnyJump:dogJump;
  let dy=boost>0?4*boost*(1-boost)*17:0;
  shadow(x,animalY,26);sprite(s===-1?'bun':'dog',x,animalY-dy,beat+(s===-1?0:1),mobile?.92:1.12)
 }
 let b=beat,v=b*tau/12+.18,k=mobile?1.27:1.09;
 for(let s of [-1,1])shadow(C+s*k*21*cos(v),feet-s*k*4.55*sin(v),19*k);
 sprite('cats',C,feet-(catJump>0?21*4*catJump*(1-catJump):0),b,k);
 if(guest){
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
 const n=12,cols=26;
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
