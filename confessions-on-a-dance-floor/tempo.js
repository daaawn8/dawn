'use strict';
// Time intervals come from the audio transport, independent of display fps.
// Imported music is analysed in overlapping, local windows. Emphasize bass
// attacks but keep broadband transients for tracks with light percussion.
function detectGrid(samples,rate){
 const hop=Math.round(rate/100),count=Math.floor(samples.length/hop);
 if(count<380)return null;
 const flux=new Float32Array(count);let low=0,oldLow=0,oldHigh=0;
 const filter=1-Math.exp(-2*Math.PI*145/rate);
 for(let i=0;i<count;i++){
  let l=0,h=0;
  for(let j=i*hop;j<(i+1)*hop;j++){
   let x=samples[j];low+=filter*(x-low);l+=low*low;h+=(x-low)**2
  }
  l=Math.sqrt(l/hop);h=Math.sqrt(h/hop);
  flux[i]=Math.max(0,l-oldLow)+.42*Math.max(0,h-oldHigh);
  oldLow=l;oldHigh=h
 }
 let power=0;
 for(const f of flux)power+=f*f;
 if(power<1e-5)return null;
 let best=0,bpm=0,phase=0;
 for(let n=70;n<=184;n+=.25){
  const w=2*Math.PI*n*hop/(60*rate),c=Math.cos(w),s=Math.sin(w);
  let x=1,y=0,re=0,im=0;
  for(let i=0;i<count;i++){
   re+=x*flux[i];im+=y*flux[i];let prev=x;x=x*c-y*s;y=y*c+prev*s
  }
  const score=(re*re+im*im)/(count*power)*(n<84||n>165?.84:1);
  if(score>best){best=score;bpm=n;phase=Math.atan2(im,re)/(2*Math.PI)}
 }
 return best>.005?{bpm,phase}:null
}
async function analyse(item){
 if(compactDevice||!ac||!item.file||item.pending||item.grids||item.file.size>65e6||song.duration>720)return;
 item.pending=true;
 try{
  const audio=await ac.decodeAudioData(await item.file.arrayBuffer());
  const samples=audio.getChannelData(0),rate=audio.sampleRate;
  const grids=item.grids=[];
  for(let start=0;start<audio.duration;start+=8){
   if(track!==tracks.indexOf(item)){item.grids=null;break}
   const from=Math.max(0,Math.min(start-6,audio.duration-20));
   let grid=detectGrid(samples.subarray(Math.round(rate*from),Math.round(rate*(from+20))),rate);
   if(grid)grid.phase+=from*grid.bpm/60;
   grids.push(grid||grids[grids.length-1]);
   await new Promise(resolve=>setTimeout(resolve,10))
  }
 }catch{}finally{item.pending=false}
}
let lastTrack=-1,lastTime=-1,tempo=120;
function stepClock(playing){
 if(!playing)return 0;
 const time=song.currentTime,item=tracks[track],delta=time-lastTime;
 const grid=item.grid||item.grids?.[Math.floor(time/8)]||liveTempo(time,delta,lastTrack!==track||delta<0||delta>.5);
 const reset=lastTrack!==track||delta<0||delta>.5;
 lastTrack=track;lastTime=time;
 const target=grid?.bpm||120;
 tempo=reset?target:tempo+(target-tempo)*Math.min(1,delta*3);
 if(item.grid||reset)beat=12+time*target/60-(grid?.phase||0);
 else{
  beat+=delta*tempo/60;
  if(grid){
   const error=time*target/60-grid.phase-beat;
   beat+=clamp(error-rd(error),-delta*.35,delta*.35)
  }
 }
 return reset?0:delta*tempo/60
}

// Low-memory fallback for long, streamed or unsupported files. Use the
// existing analyser so the player doesn't need a second full PCM buffer.
let livePeaks=[],average=0,lastBass=0,liveGrid=null;
function liveTempo(time,delta,reset){
 if(reset){livePeaks=[];average=lastBass=0;liveGrid=null}
 if(!meter||delta<=0)return liveGrid;
 const bass=(bins[0]+bins[1]+bins[2])/765;
 average+=(bass-average)*Math.min(1,delta*6);
 const hit=bass>average+.06&&bass>lastBass+.035&&bass>.25;
 lastBass=bass;
 if(!hit||time-(livePeaks[livePeaks.length-1]??-1)<.25)return liveGrid;
 livePeaks.push(time);livePeaks=livePeaks.filter(x=>time-x<12);
 if(livePeaks.length<6)return liveGrid;
 let best=0;
 for(let bpm=75;bpm<=175;bpm++){
  let re=0,im=0;
  for(const peak of livePeaks){
   const a=peak*bpm*tau/60;re+=cos(a);im+=sin(a)
  }
  const score=Math.hypot(re,im)/livePeaks.length;
  if(score>best&&score>.55){
   best=score;liveGrid={bpm,phase:Math.atan2(im,re)/tau}
  }
 }
 return liveGrid
}
