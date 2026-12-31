'use strict';
const $=id=>document.getElementById(id),ctx=id=>$(id).getContext('2d'),rd=Math.round,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ink='#32133e';
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(rd(x),rd(y),rd(w),rd(h))};
function poly(g,pts,fill,line){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(rd(x)+.5,rd(y)+.5):g.moveTo(rd(x)+.5,rd(y)+.5));g.closePath();g.fillStyle=fill;g.fill();if(line){g.strokeStyle=line;g.lineWidth=1;g.stroke()}}
function ell(g,x,y,rx,ry,c){for(let j=-ry;j<=ry;j++){let l=rd(rx*Math.sqrt(Math.max(0,1-j*j/ry**2)));rect(g,x-l,y+j,2*l+1,1,c)}}
function dot(g,x,y,s,c){rect(g,x-s,y,2*s+1,1,c);rect(g,x,y-s,1,2*s+1,c);if(s>3)rect(g,x-1,y-1,3,3,c)}
function seed(i){let a=Math.sin(i*78.251+2.12)*88234.091;return a-Math.floor(a)}
function heart(g,x,y,n,p='#ff4793',h='#fff2cb',o=ink){g.save();g.translate(rd(x),rd(y));g.scale(n,n);poly(g,[[0,3],[2,1],[5,1],[7,3],[9,1],[12,1],[14,3],[14,6],[7,13],[0,6]],p,o);rect(g,2,3,3,1,h);rect(g,2,4,1,1,h);g.restore()}
function daisy(g,x,y,s,col='#ffdf8b'){g.save();g.translate(rd(x),rd(y));g.scale(s,s);for(let k=0;k<8;k++){let a=k*Math.PI/4,xx=rd(Math.cos(a)*5),yy=rd(Math.sin(a)*5);ell(g,xx,yy,3,3,ink);ell(g,xx,yy-1,2,2,col)}ell(g,0,0,4,4,ink);ell(g,0,-1,3,3,'#ffaf21');rect(g,-1,-2,1,1,'#fff6a7');g.restore()}
function check(g,w,h,a,b,sz){rect(g,0,0,w,h,a);for(let y=0;y<h;y+=sz)for(let x=((y/sz)%2)*sz;x<w;x+=sz*2)rect(g,x,y,sz,sz,b)}
function trinkets(t){let g=ctx('crest');g.clearRect(0,0,190,75);
for(let s of [-1,1]){g.save();g.translate(95,44);g.scale(s,1);const edge=[[4,0],[16,-13],[24,-25],[32,-28],[30,-21],[45,-31],[58,-34],[55,-29],[76,-36],[90,-37],[82,-26],[74,-22],[78,-23],[68,-14],[55,-8],[57,-7],[46,-2],[30,1],[16,9]];poly(g,edge,'#eeeafb','#3f2d71');for(const [x,y,w] of [[24,-15,36],[36,-20,34],[43,-19,35],[30,-12,32],[25,-6,25]]){poly(g,[[x,y],[x+w,y-13],[x+w-6,y-8],[x+3,y+2]],'#8f8cd5');poly(g,[[x,y],[x+w-4,y-12],[x+9,y-2]],'#eafcfe')}g.restore()}
g.save();g.translate(66,12);g.scale(4,4);heart(g,0,0,1,'#982d86','#fff','#543965');g.restore();heart(g,68,12,3.8,'#e64f9e','#fff4cf','#756583');heart(g,75,16,2.8,'#ff7ab6','#fff3e1','#ffd7e5');poly(g,[[81,30],[88,34],[94,29],[99,30],[105,26],[102,39],[94,49]],'#ff9acb');dot(g,77,24,3,'#fffee8');for(let s of [-1,1]){daisy(g,95+s*46,49,1,'#b8fff0');dot(g,95+s*65,34,3+((t/6|0)%2),'#fffcab');dot(g,95+s*32,17,3,'#fffcfb')}
g=ctx('bow');g.clearRect(0,0,78,52);for(let s of [-1,1]){g.save();g.translate(39,24);g.scale(s,1);poly(g,[[0,1],[7,-9],[23,-18],[32,-17],[34,-10],[30,5],[34,11],[27,13],[12,9]],'#f682bb','#5e2e64');poly(g,[[5,0],[14,-6],[28,-10],[23,2],[12,4]],'#be5997');poly(g,[[1,6],[10,5],[21,22],[15,21],[12,26],[4,15]],'#d55398','#5e2e64');rect(g,19,-12,7,1,'#ffdfef');rect(g,25,-14,5,1,'#ffdfef');g.restore()}heart(g,31,18,1,'#ffda75','#fffbd6')}
function parade(b){
 const c=$('march'),g=c.getContext('2d'),h=19,w=rd(c.clientWidth*h/c.clientHeight);
 if(!w||w<1)return;
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 check(g,w,h,'#9ae6bc','#b8efcb',5);
 const gy=h-4,step=b*8;
 rect(g,0,gy,w,4,'#6ec592');rect(g,0,gy,w,1,'#e6fbc2');
 for(let j=-2;j<w/32+1;j++){
  const x=rd(step%64+j*32),bounce=Math.max(0,sin(b*tau-.4*(j&1))),y=gy-6-rd(1.55*bounce),foot=sin(pi*b-(j&1)*.2)>0?1:-1;
  rect(g,x-3+foot,y+4,3,2,'#be6d42');rect(g,x+2-foot,y+5,3,1,'#be6d42');
  ell(g,x,y+1,6,3,'#b77b35');ell(g,x,y,6,3,'#ffdf72');ell(g,x+4,y-4,4,4,'#b88a3e');ell(g,x+4,y-4,3,3,'#ffea87');
  rect(g,x+5,y-5,1,1,'#754b28');rect(g,x+7,y-3,3,1,'#e77444');
  ell(g,x-2,y-rd(bounce),3,1,'#fff9ae');rect(g,x-4,y+1,4,1,'#efa449');
  if(j%2===0)heart(g,x+14,gy-7,.36,'#ff86af',white,'#a45479');
  else dot(g,x+15,gy-4,2,'#fffbd4')
 }
}
function wallpaper(t){let c=$('wall'),g=c.getContext('2d'),w=rd(innerWidth/3),h=rd(innerHeight/3);if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.clearRect(0,0,w,h);for(let i=0;i<Math.ceil(w*h/255);i++){let x=rd(seed(i*2+301)*w),y=rd(seed(i*2+302)*h);if(i%17===0)heart(g,x,y,.55,'#754caa','#ad9bd9','#291d50');else if(i%7===0)dot(g,x,y,2+(i+t/9|0)%2,'#aaa8d7');else rect(g,x,y,1,1,['#8268ad','#9a88c1','#566f9c'][i%3])}}
