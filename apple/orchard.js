'use strict';
const $=q=>document.querySelector(q);
const copy={
 zh:{
  fruit:'当季鲜果',faq:'常见问题',contact:'联系我们',choose:'选购鲜果',
  headline:'清晨摘下的<br>新鲜滋味。',
  story:'我们在山谷里经营着一座小小的果园，每天天刚亮就沿着树行挑选成熟的青苹果，趁着果皮上还带着露水，把这一季的清甜装进纸箱。我们的果园全天候接受预订，你也可以亲手摘下一颗尝尝。',
  answers:'什么时候采摘最好？\n我们喜欢在清晨采摘，这时果肉还带着山里的凉意。\n\n我能亲手摘一颗吗？\n当然可以。请沿着页面往下走，轻轻点一下枝头的青苹果。',
  details:'果园的订购专线一天二十四小时都有人接听。今天值班的是一颗青苹果，轻轻碰它一下，它就会从树上下来见你。',
  back:'返回果园',pick:'摘下青苹果',close:'关闭',reset:'重播落水动画'
 },
 en:{
  fruit:'In season',faq:'FAQ',contact:'Contact us',choose:'Pick an apple',
  headline:'Fresh from<br>the orchard.',
  story:'We tend a small orchard in the valley, where we walk the rows at first light and pack our green apples while the dew is still on their skins. We take orders around the clock, and you’re always welcome to pick an apple yourself.',
  answers:'When do you harvest?\nWe pick at dawn, while the apples still hold the cool of the night.\n\nMay I pick my own?\nOf course. Scroll down and give the green apple on the branch a gentle tap.',
  details:'Someone is always here to take your order. A green apple is covering the phones today. Give it a tap and it will come down from the tree to meet you.',
  back:'Back to the orchard',pick:'Pick the apple',close:'Close',reset:'Replay the splash'
 }
};
const scene=$('#pick'),canvas=$('#screen'),fruit=$('#apple'),reset=$('#reset'),dialog=$('dialog');
function language(lang){
 const en=lang==='en',t=copy[lang];
 document.documentElement.lang=en?'en':'zh-Hans';
 document.title=en?'Dawn Orchards':'Dawn Orchards · 拂晓果园';
 document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=t[el.dataset.i]);
 $('#lang').textContent=en?'中文':'EN';
 $('#lang').setAttribute('aria-label',en?'切换到中文':'Switch to English');
 for(const [q,k] of [['#up','back'],['#apple','pick'],['#close','close'],['#reset','reset']])$(q).setAttribute('aria-label',t[k]);
 document.querySelectorAll('[data-info]').forEach(btn=>btn.onclick=()=>{
  $('dialog h2').textContent=btn.textContent;
  $('dialog p').textContent=t[btn.dataset.info];
  dialog.showModal();
 });
 try{localStorage.setItem('dawn.orchard.lang',lang)}catch{}
}
let first='zh';
try{if(localStorage.getItem('dawn.orchard.lang')==='en')first='en'}catch{}
language(first);
$('#lang').onclick=()=>language(document.documentElement.lang==='en'?'zh':'en');
$('#close').onclick=()=>dialog.close();
$('dialog a').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()};

// All scene distances are measured in apple radii. Y points up, Z toward the viewer.
const fragment=`
precision highp float;
uniform sampler2D lake;
uniform vec2 resolution,center,fit;
uniform float radius,clock,age,level,wet,tilt,spin,roll;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
vec3 local(vec3 p){
 p.xy=rot(-roll)*p.xy;p.yz=rot(-tilt)*p.yz;p.xz=rot(spin)*p.xz;return p;
}
float body(vec3 p){
 float d=length(p.xz);
 float a=atan(p.z,p.x+.00001);
 float lobes=cos(5.*a+.36)*(.012+.031*p.y*p.y)*smoothstep(.01,.38,d);
 float y=p.y+(p.y>0.? .26:-.16)*exp(-d*d*10.);
 return length(vec2(d/(1.+.105*p.y+lobes),y*1.025)) - 1.;
}
float stem(vec3 p){
 float h=clamp(p.y,.62,1.36);
 return length(p-vec3(.20*(h-.66)*(h-.66),h,.016*sin(h*8.)))-.033;
}
float leaf(vec3 p){
 p.xy=rot(.26)*(p.xy-vec2(-.39,1.225));
 p.z-=.07*cos(p.x*4.)+.32*p.y;
 return (length(p/vec3(.47,.156,.036))-1.)*.036;
}
float field(vec3 p){
 vec3 a=local(p);
 float f=body(a);
 if(a.y>.5)f=min(f,stem(a));
 if(a.y>.89&&a.x<.14)f=min(f,leaf(a));
 return f;
}
vec3 normal(vec3 p){
 vec2 k=vec2(.002,0);
 return normalize(vec3(field(p+k.xyy)-field(p-k.xyy),field(p+k.yxy)-field(p-k.yxy),field(p+k.yyx)-field(p-k.yyx)));
}
// Local travelling waves, with a raised cosine envelope for the impact.
float wave(float d,float time){
 float off=d-.64-time*2.85;
 float drop=max(0.,1.-abs(off)/1.48);
 drop=.5-.5*cos(drop*3.14159265);
 return drop*sin(11.*off)*exp(-time*1.25);
}
void main(){
 vec2 px=gl_FragCoord.xy;
 vec2 p=(px-center)/radius,uv=px/resolution;
 vec3 bg=vec3(1.,.96078,.84706);
 vec3 color=bg;float alpha=wet;
 vec2 drift=vec2(0.);
 float chop=0.,spray=0.,ripple=0.,waterline=0.;
 if(wet>0.){
  vec2 plane=(px-resolution*.5)/radius;
  plane.y/=.76;
  vec2 q=plane*.88;
  float t=clock;
  drift=vec2(noise(q+vec2(.17*t,-.32*t)),noise(q*1.19+vec2(.19*t,.21*t)))-.5;
  drift+=.38*(vec2(noise(3.*q+t*.42),noise(3.6*q-t*.46))-.5);
  float d=length(plane)+.07*noise(9.*q);
  float a=max(0.,age);
  if(age>=0.){
   ripple=wave(d,a)+.36*wave(d,max(0.,a-.39))*smoothstep(.38,.52,a);
   ripple+=.11*sin(d*14.-a*5.)*exp(-abs(d-1.3)*1.6);
   drift+=normalize(plane+.0001)*ripple*2.7;
   spray=exp(-pow(abs(d-.68-a*1.65)*4.5,2.))*exp(-a*3.5);
  }
  chop=noise(q*13.+drift*1.6+t*.3);
  vec2 waterUV=(uv-.5)*fit+.5+drift*.018+vec2(.004*sin(.53*t),.005*cos(.47*t));
  vec3 pool=texture2D(lake,clamp(waterUV,.001,.999)).rgb;
  float sparkle=smoothstep(.78,.96,chop)*smoothstep(.44,.86,pool.g);
  pool+=vec3(.20,.18,.13)*sparkle+vec3(.12*ripple+.23*abs(ripple));
  pool+=spray*(.28+.56*chop);
  vec2 shadow=p+vec2(-.42,.52);
  pool*=1.-.32*exp(-dot(shadow,shadow)*.86)*smoothstep(-.55,.05,age);
  color=pool;
  waterline=.048*drift.x+.028*chop+.045*ripple;
 }
 if(abs(p.x)<1.64&&abs(p.y)<1.66){
  float z=1.57;
  vec3 hit;
  float f=1.;
  for(int i=0;i<56;i++){
   hit=vec3(p,z);f=field(hit);
   if(f<.0014||z< -1.45)break;
   z-=max(.0011,f*.78);
  }
  if(f<.0014){
   vec3 n=normal(hit),a=local(hit),L=normalize(vec3(-.62,.85,.67));
   float diff=max(0.,dot(n,L)),rim=pow(1.-clamp(n.z,0.,1.),3.);
   float shade=.59+.40*diff+.12*n.y-.08*n.x;
   vec3 skin;
   if(a.y>.89&&a.x<.14&&leaf(a)<.002){
    float line=abs((rot(.26)*(a.xy-vec2(-.39,1.225))).y);
    skin=mix(vec3(.24,.46,.08),vec3(.73,.8,.26),.32*noise(74.*a.xy)+.6*exp(-line*120.))*shade;
   }else if(a.y>.57&&stem(a)<.002){
    skin=vec3(.43,.241,.086)*(.38+diff+.2*noise(a.xy*vec2(180.,12.)));
   }else{
    vec2 st=a.xy+a.z*vec2(.32,.15);
    float fleck=1.-smoothstep(.015,.124,length(fract(st*35.)-.5));
    float pores=noise(164.*st);
    float spots=fleck*smoothstep(.55,.98,hash(floor(st*35.)));
    float m=noise(st*4.)*.17+pores*.08+noise(st*vec2(42.,4.))*.05;
    vec3 green=mix(vec3(.38,.65,.033),vec3(.88,.99,.24),clamp(.23+diff*.49+m-.23,0.,1.));
    skin=green*shade+vec3(.13,.135,.045)*rim+spots*vec3(.35,.27,.36);
    skin*=1.-.54*exp(-dot(a.xz,a.xz)*11.);
    vec3 H=normalize(L+vec3(0.,0.,1.));
    float gloss=clamp(dot(n,H)+.007*(pores-.5),0.,1.);
    skin+=vec3(.95,1.,.98)*(.35*pow(gloss,88.)+.105*pow(gloss,13.));
    skin+=.15*smoothstep(.16,.78,n.y)*noise(4.*n.xy);
   }
   float h=level+dot(hit,vec3(0.,.65,.76))-waterline;
   float under=1.-smoothstep(-.018,.02,h);
   vec3 immersed=mix(skin*vec3(.84,1.,.93),color,.36+.35*clamp(-h,0.,1.));
   skin=mix(skin,immersed,under*wet);
   skin+=wet*exp(-abs(h)*32.)*(.29+.48*chop);
   color=skin;alpha=1.;
  }
 }
 gl_FragColor=vec4(color,alpha);
}`;

function webgl(img){
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false});
 if(!gl)throw Error('WebGL unavailable');
 const prog=gl.createProgram();
 function attach(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(prog,sh);
 }
 attach(gl.VERTEX_SHADER,'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}');
 attach(gl.FRAGMENT_SHADER,fragment);gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const a=gl.getAttribLocation(prog,'v');
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 const loc={};
 for(const k of 'resolution center fit radius clock age level wet tilt spin roll'.split(' '))loc[k]=gl.getUniformLocation(prog,k);
 return (frame,w,h)=>{
  gl.viewport(0,0,w,h);
  gl.uniform2f(loc.resolution,w,h);
  gl.uniform2f(loc.center,frame.x,h-frame.y);
  const ratio=w*img.height/(h*img.width);
  gl.uniform2f(loc.fit,.956*Math.min(1,ratio),.956*Math.min(1,1/ratio));
  for(const k of ['radius','clock','age','level','wet','tilt','spin','roll'])gl.uniform1f(loc[k],frame[k]);
  gl.drawArrays(gl.TRIANGLES,0,3);
 };
}

// A lighter 2D drawing path keeps the interaction available without WebGL.
function basic(img){
 const alt=document.createElement('canvas');canvas.after(alt);canvas.hidden=true;
 const c=alt.getContext('2d');
 return ({x,y,radius:r,roll,age,level,wet,clock},w,h)=>{
  if(alt.width!==w||alt.height!==h){alt.width=w;alt.height=h}
  c.clearRect(0,0,w,h);
  if(wet){
   c.globalAlpha=wet;c.fillStyle='#98dcd0';c.fillRect(0,0,w,h);
   const k=Math.max(w/img.width,h/img.height)*1.06;
   if(img.width)c.drawImage(img,(w-k*img.width)/2+Math.sin(clock)*w*.01,(h-k*img.height)/2,k*img.width,k*img.height);
   c.globalAlpha=1;
  }
  c.save();c.translate(x,y);c.rotate(-roll);c.scale(r,r);
  c.strokeStyle='#623a17';c.lineWidth=.065;c.beginPath();c.moveTo(0,-.6);c.lineTo(.1,-1.36);c.stroke();
  c.fillStyle='#496c17';c.beginPath();c.ellipse(-.34,-1.18,.44,.135,.3,0,7);c.fill();
  const g=c.createRadialGradient(-.43,-.52,.01,-.33,-.35,1.32);
  ['#fffddd','#dbff40','#95ca19','#3b6405'].forEach((v,i)=>g.addColorStop([0,.12,.55,1][i],v));
  c.fillStyle=g;c.beginPath();c.moveTo(0,-.77);c.bezierCurveTo(-1.54,-1.35,-1.12,1.15,0,.84);c.bezierCurveTo(1.12,1.15,1.54,-1.35,0,-.77);c.fill();
  c.clip();c.rotate(roll);c.fillStyle='#94ece685';c.fillRect(-2,level+.37,4,3);c.restore();
  if(age>=0)for(let i=0;i<3;i++){
   const t=(age*.63+i/3)%1,R=r*(.83+2*t);
   c.strokeStyle='rgba(255,255,255,'+(.8*(1-t))+')';c.lineWidth=r*.02;c.beginPath();c.ellipse(w/2,h/2,R,R*.68,0,0,7);c.stroke();
  }
 };
}
const clamp=t=>Math.max(0,Math.min(t,1)),smooth=t=>clamp(t)**2*(3-2*clamp(t));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function pose(t,w,h,r,cy){
 const {sin,cos,exp}=Math;
 const fall=clamp((t-.66)/.53),wet=smooth((t-1.13)/.44),age=t-2.13;
 let x=w/2,y=cy,roll=.175*sin(16*t)*sin(Math.PI*clamp(t/.66)),tilt=.13,spin=0;
 x-=r*1.35*sin(roll);y+=r*1.35*(cos(roll)-1);
 y+=(h-cy+1.8*r)*fall*fall;
 roll-=.24*fall;
 let level=2;
 if(t>=1.19){
  const a=Math.max(0,age),drop=clamp((t-1.57)/.56);
  r*=.76;
  // Damped buoyancy and slow surface drift start at the instant of contact.
  level=age<0?1:-.23+exp(-2.23*a)*(1.23*cos(9*a)-.82*sin(9*a))+.075*sin(a*2.55);
  y=-r*1.7+(h*.5+level*r*.65+r*1.7)*drop*drop;
  x+=r*(.18*sin(a*1.21)+.11*sin(a*.45));
  tilt=.13+.70*drop+.35*sin(a*5)*exp(-1.4*a)+.11*sin(a*1.9);
  roll=-.24+.58*drop+.52*sin(5.4*a)*exp(-1.15*a)+.23*sin(.9*a);
  spin=.4*drop+.43*sin(a*.72);
 }
 return {x,y,radius:r,age,clock:t,level,wet,tilt,roll,spin};
}

// Each droplet follows a ballistic arc from the impact ring.
const sprayCanvas=document.createElement('canvas');
sprayCanvas.setAttribute('aria-hidden','true');
scene.append(sprayCanvas);
const sprayContext=sprayCanvas.getContext('2d');
let spraying=false;
function splash({age:t,radius:r},w,h){
 if(t<0||t>1.1){
  if(spraying){sprayContext.clearRect(0,0,w,h);spraying=false}
  return;
 }
 spraying=true;
 if(sprayCanvas.width!==w||sprayCanvas.height!==h){sprayCanvas.width=w;sprayCanvas.height=h}
 const c=sprayContext;
 c.clearRect(0,0,w,h);
 for(let i=1;i<=112;i++){
  const u=t-.07-.07*Math.sin(37*i),a=i*2.399963,v=2.9+2.55*Math.cos(i*7.3);
  if(u<0||u>v/6)continue;
  const z=v*u-6*u*u,d=.76+u*(1.8+1.1*Math.sin(29*i));
  const x=w*.5+r*Math.cos(a)*d,y=h*.5+r*(Math.sin(a)*d*.76-z*.67);
  const s=r*(.016+.013*Math.sin(i*14))*Math.min(1,(v/6-u)*12);
  c.fillStyle='rgba(234,255,253,.68)';
  c.beginPath();c.ellipse(x,y,s,1.25*s,a,0,Math.PI*2);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(x-s*.25,y-s*.4,s*.48,0,Math.PI*2);c.fill();
 }
}

let draw,playing=false,visible=false,start=0,raf=0,baseR,baseY;
function resize(){
 const W=scene.clientWidth,H=scene.clientHeight;
 const k=Math.min(devicePixelRatio||1,1.8,Math.sqrt(1550000/(W*H)));
 canvas.width=Math.round(W*k);canvas.height=Math.round(H*k);
 baseR=parseFloat(getComputedStyle(fruit).width)*k/2.06;
 baseY=parseFloat(getComputedStyle(fruit).top)*k;
 update();
}
function update(){
 cancelAnimationFrame(raf);
 if(!draw||document.hidden)return;
 const t=playing?(motion.matches?4.4:(performance.now()-start)/1000):0;
 const state=pose(t,canvas.width,canvas.height,baseR,baseY);
 draw(state,canvas.width,canvas.height);
 splash(state,canvas.width,canvas.height);
 $('#bough').style.opacity=1-state.wet;
 const wet=state.wet>.5;
 if(reset.hidden===wet){
  reset.hidden=!wet;scene.classList.toggle('wet',wet);
  if(wet&&document.activeElement===scene)reset.focus({preventScroll:true});
 }
 if(visible&&playing&&!motion.matches)raf=requestAnimationFrame(update);
}
function play(){
 scene.scrollIntoView({behavior:'instant',block:'start'});
 scene.focus({preventScroll:true});
 playing=true;fruit.style.visibility='hidden';
 start=performance.now();update();
}
function stop(){
 playing=false;fruit.style.visibility='visible';scene.classList.remove('wet');
 reset.hidden=true;$('#bough').style.opacity=1;
 update();
}
fruit.onclick=play;reset.onclick=play;$('#up').onclick=stop;
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open&&playing){stop();fruit.focus({preventScroll:true})}
});
document.addEventListener('visibilitychange',update);
motion.addEventListener('change',update);
new ResizeObserver(resize).observe(scene);
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;
 if(!visible&&playing)stop();else if(visible)update();
}).observe(scene);
const pool=new Image();
function ready(){
 try{draw=webgl(pool)}catch(err){console.warn(err);draw=basic(pool)}
 resize();
}
pool.onload=pool.onerror=ready;pool.src='water.webp';
