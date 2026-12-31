'use strict';
let G=ctx('club');
const pi=Math.PI,tau=2*pi,{sin,cos,abs,floor}=Math;
// WKWebView, iOS Safari and touch phones benefit from smaller surfaces.
const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const compactDevice=appleMobile||matchMedia('(pointer: coarse)').matches;
if(compactDevice)document.body.classList.add('compact-render');
const R=(...a)=>rect(G,...a),E=(...a)=>ell(G,...a),P=(...a)=>poly(G,...a),D=(...a)=>dot(G,...a),H=(...a)=>heart(G,...a);
const edge='#260f40',white='#fff7ec',gold='#ffed8a',hot='#ff63b9',ice='#81fff3';
// Choose a composition once. Resizing the window or revealing Safari's
// controls must never change the relative placement of any artwork.
const mobile=innerWidth/innerHeight<.8 || (compactDevice&&Math.min(screen.width,screen.height)<=600);
document.body.classList.toggle('portrait',mobile);
let W,C,F,Y,mirrorX=0,theme=0,spin=0,shine=0,beat=0,pulse=0;
const palettes=[
 ['#291058','#8535ab','#fa70ac','#ffbf8a','#fa56b5','#9dfcff','#5f318e','#ae55b4','#ffbde6'],
 ['#120b48','#283caa','#078fc7','#a7ffde','#55fff5','#efb1ff','#2e348c','#467ac3','#8ef6ff'],
 ['#36114c','#b52878','#ff457f','#ffac8a','#ff9077','#fff08e','#74276b','#e44a91','#ffbcbb']
];
let pal=palettes[0];
function line(x,y,X,Y,c,w=1){
 let n=Math.max(abs(X-x),abs(Y-y),1),a=(w-1)>>1;
 for(let i=0;i<=n;i++)R(x+(X-x)*i/n-a,y+(Y-y)*i/n-a,w,w,c)
}
function grad(y,h,cols){
 let gr=G.createLinearGradient(0,y,0,y+h);cols.forEach((c,i)=>gr.addColorStop(i/(cols.length-1),c));return gr
}
function glow(x,y,r,c){
 const a=G.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');R(x-r,y-r,2*r,2*r,a)
}
function star(x,y,s,c=gold){
 P([[x,y-s],[x+1,y-1],[x+s-1,y],[x+1,y+1],[x,y+s],[x-1,y+1],[x-s+1,y],[x-1,y-1]],c);D(x,y,1,white)
}
function place(id,x,y,w,h){
 Object.assign($(id).style,{left:x/W*100+'%',top:y/Y*100+'%',width:w/W*100+'%',height:h/Y*100+'%'})
}
let radius,by,sx,animalX,animalY,feet;
function sizeRoom(){
 W=mobile?260:480;Y=mobile?342:236;
 if(G.canvas.width!==W||G.canvas.height!==Y){G.canvas.width=W;G.canvas.height=Y}
 C=W/2;
 F=mobile?203:136;by=mobile?63:36;radius=mobile?30:23;sx=mobile?27:45;
 place('dj',C,F-(mobile?59:49),mobile?120:101,mobile?67:54);
 place('ball',C,by,radius*2+10,radius*2+10)
}
function panorama(t){
 R(0,0,W,F,grad(0,F,pal.slice(0,4)));
 let sunX=rd(C+(mobile?65:87)),sunY=F-(mobile?82:51),rad=mobile?22:26;
 glow(sunX,sunY,rad*2.7,'#ffbf795c');
 for(let j=-rad;j<=rad;j++){
  let a=rd(Math.sqrt(rad*rad-j*j));
  if(j<2||j%5>1)R(sunX-a,sunY+j,a*2+1,1,theme===1?'#bffeff':j<4?'#ffec9c':'#ffd481')
 }
 for(let i=0;i<91;i++){
  let x=seed(i+800)*W,y=seed(i+416)*(F-26);
  if((sunX-x)**2+(sunY-y)**2<rad*rad)continue;
  if(i%6===0)D(x,y,1+rd(1+sin(t*3+i)),i%4?white:gold);else R(x,y,1,1,'#fff4fcaf')
 }
 for(let k=0;k<2;k++){
  let x=-3,i=k*200+33;
  while(x<W){
   let w=8+rd(seed(i)*14),h=10+rd(seed(i+150)*27)+13*(1-k),y=F-h,col=k?'#412269':'#934691';
   if(theme===1)col=k?'#242361':'#45449c';
   R(x,y,w,h,col);
   if(i%3===0){R(x+3,y-5,4,5,col);R(x+4,y-11,1,8,col);R(x+4,y-11,1,1,hot)}
   for(let a=3;a<w-2;a+=4)for(let b=4;b<h;b+=6)if(seed(a*174+b+i)>.32)R(x+a,y+b,2,3,[pal[5],gold,'#ff9cd9','#ff88a4'][floor(seed(i+a+b)*4)]+'b8');
   x+=w+2;i++
  }
 }
 R(0,F-6,W,6,edge);R(0,F-6,W,2,pal[8]);R(0,F-2,W,1,pal[4]);
}
function floorTiles(t){
 const h=Y-F;R(0,F,W,h,grad(F,h,[pal[6],pal[7]]));
 const lines=mobile?[0,6,16,32,55,88,139]:[0,5,13,25,43,69,100];
 for(let j=0;j<6;j++){
  let a=lines[j],b=lines[j+1],l=17+a*.58,m=17+b*.58;
  for(let i=-16;i<16;i++){
   let v=seed(80*j+i+75),bright=(i+j)%2===0;
   let on=(floor(beat/2)+i+j*3)%9===0;
   P([[C+l*i,F+a],[C+l*(i+1),F+a],[C+m*(i+1),F+b],[C+m*i,F+b]],on?pal[5]+'94':bright?pal[8]+(v>.4?'8a':'64'):pal[6]+'ce');
  }
  R(0,F+a,W,1,pal[8])
 }
 for(let i=-15;i<=15;i++){let d=i===0?h:Math.min(h,Math.max(0,(C/abs(i)-17)/.58));if(d>0)line(C+17*i,F,C+(17+d*.58)*i,F+d,pal[8]+"bd")}
 for(let i=0;i<55;i++){
  let x=seed(i+78)*W,y=seed(i+67)*h;
  R(x,F+y,2+rd(y*.09),1,'#fff2f76b')
 }
}
function rig(t){
 for(let k of [-1,1]){
  G.save();G.translate(k===1?0:W,0);G.scale(k,1);
  const L=mobile?93:179;
  for(let n=0;n<3;n++){
   let w=L-n*15;
   P([[0,0],[w,0],[w*.8,10],[w*.52,20],[w*.2,26],[0,40]],['#f980cc','#803798','#522180'][n],edge)
  }
  for(let i=0;i<8;i++){
   let p=(i+.5)/8,x=L*p,y=33*(1-p);
   E(x,y,2,2,edge);E(x,y,1,1,(i+floor(t*2))%3===0?gold:pal[8]);
  }
  for(let i=0;i<4;i++){
   const x=i*6;
   P([[x,0],[x+11,0],[x+5,F-47-i*9],[x-3,F]],['#561563','#922075','#bd399a','#65125f'][i]);
  }
  const a=mobile?41:63,b=mobile?68:111;
  R(a,20,1,19,'#ffc4da');H(a-6,36,.85,'#ff78b4',white,'#711f68');
  R(b,14,1,12,'#ffcdf5');star(b,27,5);
  G.restore();
 }
}
function lamp(t,s,i){
 const x=C+s*(C-(i?mobile?24:38:mobile?82:138)),y=i?18:10;
 const end=C+s*(i?(mobile?24:60)+(mobile?80:131)*sin(t*.62+.9*s):C*.63+C*.46*cos(t*.85+s));
 const c=pal[4+((i+(s>0?1:0))%2)];
 G.save();G.globalCompositeOperation='screen';
 P([[x-4,y],[x+4,y],[end+46,Y],[end-46,Y]],grad(y,Y,[c+'aa',c+'34',c+'05']));
 P([[x-3,y],[x+2,y],[end+21,Y],[end-14,Y]],grad(y,Y,[c+'63',c+'22',c+'00']));G.restore();
 R(x-2,0,5,y-4,edge);E(x,y-3,9,6,edge);R(x-8,y-4,17,6,'#4f337a');R(x-8,y,17,4,edge);
 R(x-6,y+2,13,3,c);R(x-5,y+3,11,1,white);glow(x,y+4,15,c+'77');
}
function speaker(x,y,t){
 const w=mobile?22:28,h=mobile?82:88;
 G.save();G.translate(x,y);
 R(-w-2,-h-2,w*2+5,h+4,edge);R(-w,-h,w*2+1,h,'#8463af');R(-w+2,-h+2,w*2-3,h-4,'#23153e');
 for(let s of [-1,1]){
  R(s*(w-3),-h+4,1,h-8,'#643b8b');R(s*(w-3),-h+3,1,1,white);R(s*(w-3),-4,1,1,white);
  let X=rd(s*w*.41);
  E(X,-h+14,9,9,'#584382');E(X,-h+14,8,8,'#100f2a');E(X,-h+14,5,5,'#8362bc');E(X,-h+14,4,4,'#231340');E(X,-h+14,2,2,pal[8])
 }
 R(-w+4,-h+26,w*2-7,1,'#67468e');
 let r=w-6,z=-r-7;
 for(let [n,c] of [[r+2,'#120829'],[r+1,'#b270e4'],[r,'#442566'],[r-2,'#100c27'],[r-4,'#342052'],[r-6,'#694493'],[r-7,'#3c2a6e'],[rd(r*.39+pulse*2),'#130e2d'],[rd(r*.31+pulse*2),pal[4]],[rd(r*.23+pulse*2),'#682872']])E(0,z,n,n,c);
 D(-3,z-4,1,'#ffcfed');
 for(let i=-3;i<=3;i++)R(i*4-1,-4,3,1,abs(i)<2+pulse*2?ice:'#845183');
 G.restore()
}
function reflected(t){
 G.save();G.globalCompositeOperation='screen';
 for(let i=0;i<(shine>0?125:65);i++){
  let a=(t*.05+spin*.03+seed(i+8))%1,x=a*W,y=seed(i+300)*Y+5*sin(t+i);
  let m=sin(t*3+i*4.8);
  if(m>0){G.globalAlpha=.3+.6*m;if(i%5===0)D(x,y,rd(3*m),white);else R(x,y,2+rd(2*m),2,i%2?pal[5]:pal[8])}
 }
 G.restore()
}
// A small transparent foreground, independent of the sky and floor cache.
const consoleLayer=document.createElement('canvas');
consoleLayer.width=172;consoleLayer.height=46;
const consoleInk=consoleLayer.getContext('2d');
function paintConsole(t){
 const live=G;
 G=consoleInk;
 G.clearRect(0,0,172,46);G.save();
 try{G.translate(86-C,38-F);booth(t)}finally{G.restore();G=live}
}
function booth(t){
 G.save();G.translate(C,F);
 const w=mobile?67:83;

 P([[-w+8,-35],[w-8,-35],[w,-21],[-w,-21]],'#bd93d6',edge);
 for(let s of [-1,1]){
  let x=s*(mobile?40:47);
  const spinAngle=s>0?djPlatterAngle(t):beat*pi*.5+1.55*sin(beat*pi);
  E(x,-28,19,6,edge);E(x,-28,15,4,'#57346d');E(x,-28,12,3,edge);E(x,-28,6,2,pal[s===1?4:5]);R(x+9*cos(spinAngle),-28+3*sin(spinAngle),3,1,white);
  for(let j=0;j<3;j++){let k=s*(4+5*j);R(k,-32,2,9,edge);R(k-1,-31+((j+1)*3%7),4,2,j?hot:ice)}
 }
 R(-w,-22,2*w+1,28,edge);R(-w+2,-20,2*w-3,24,'#8051a5');R(-w+4,-18,2*w-7,20,'#24123e');R(-w+1,-22,2*w-1,2,pal[5]);
 for(let s of [-1,1])for(let j=0;j<floor((w-22)/5);j++){
  let h=clamp(rd(2+3*pulse+1.8*sin(t*5+j*.6)),1,6);
  for(let i=0;i<h;i++)R(s*(17+5*j)-1,-2-i*3,3,2,[ice,ice,'#bcec9e',gold,'#ff9ca8',hot][i]);
 }
 H(-11,-18,1.52,hot,white,'#ffd5eb');D(-4,-12,2,white);
 G.restore();
}
// Cache the expensive pixel skyline, floor polygons and rig until the
// theme, viewport or floor beat changes instead of rebuilding them every frame.
const roomBackdrop=document.createElement('canvas');
let backdropKey='';
function drawRoom(t){
 pal=styles[look][0];
 const key=W+':'+Y+':'+look+':'+floor(beat/2);
 if(key!==backdropKey){
  if(roomBackdrop.width!==W||roomBackdrop.height!==Y){roomBackdrop.width=W;roomBackdrop.height=Y}
  const live=G;G=roomBackdrop.getContext('2d');
  try{panorama(t);floorTiles(t);rig(t);backdropKey=key}finally{G=live}
 }
 G.drawImage(roomBackdrop,0,0);

 for(let s of [-1,1]){lamp(t,s,0);lamp(t,s,1);speaker(s===1?sx:W-sx,F+7,t)}
 reflected(t);mirror(t);paintConsole(t)
}
