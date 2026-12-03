'use strict';
const $=id=>document.getElementById(id);
const video=$('video'), canvas=$('screenCanvas'), ctx=canvas.getContext('2d',{alpha:false});
const sample=document.createElement('canvas'), sc=sample.getContext('2d',{willReadFrequently:true});
const groups={
 Geometry:[['Geometry Mode','Independent Tiles',['Shared Boundary','Independent Tiles']],['Drawing Order','Left to Right',['Left to Right','Right to Left','Alternating Rows']],
 ['Tile Width',10,3,60,1,'px'],['Tile Height',80,10,200,1,'px'],['Curvature',.45,-1.5,1.5,.01],['Base Slant',0,-30,30,.5,'°'],['Irregularity',.1,0,1,.01],['Row Offset',.05,0,1,.01],['Gap',0,0,8,.1,'px']],
 Motion:[
 ['Compression', 0.25, 0, 1, 0.01],['Overlap', 0.15, 0, 1, 0.01],['Individual Variation', 0.2, 0, 1, 0.01],['Row Interlocking', 0.08, 0, 1, 0.01],['Width Variation', 0.1, 0, 1, 0.01],['Height Variation', 0.05, 0, 1, 0.01],['Motion Propagation', 0.6, 0, 1, 0.01],
 ['Sway Amplitude',4,0,30,.1,'px'],['Sway Frequency',.6,0,5,.01,'Hz'],['Curvature Motion',.15,0,1,.01],['Row Phase',.4,0,6.28,.01,'rad'],['Column Phase',.03,0,1,.01,'rad'],['Motion Coherence',.85,0,1,.01],['Motion Variation',.1,0,1,.01],['Stretch Amount',0,0,.15,.001],['Motion Mode','Traveling Wave',['Uniform','Traveling Wave','Organic','Alternating Rows']]],
 Appearance:[
 ['Stroke Weight',1.8,0,6,.1,'px'],['Stroke Color','#26171a'],['Stroke Opacity',100,0,100,1,'%'],['Saturation',100,0,200,1,'%'],['Contrast',100,50,200,1,'%'],['Brightness',100,50,150,1,'%'],['Color Levels',1,1,32,1]],
 Canvas:[['Canvas Margin',2,0,15,.1,'%'],['Margin Color','Auto',['Auto','Custom']],['Custom Color','#8f242b'],['Edge Clipping','Off',['Off','On']]],
 Sampling:[['Vertical Color Sampling','Solid',['Solid','Segmented','Continuous']],['Sampling Method','Average Color',['Average Color','Center Pixel']],['Color Smoothing',0,0,.98,.01],['Sampling FPS',24,1,60,1,'fps'],['Seed',1,1,999,1]]};
const defaults={},p={},controls={};
let lastSample=-Infinity, colors=null, painted=[], phase=0, previous=0, frames=0, meter=0, frozenFrame=null;
function refresh(){
 for(const [name,{input,out,unit}] of Object.entries(controls)){
 input.value=p[name];out.textContent=name==='Color Levels'&&p[name]===1?tr('Off'):p[name]+(unit?' '+unit:'');
 }
 lastSample=-Infinity;
}
for(const [group,rows] of Object.entries(groups)){
 const section=document.createElement('section');section.innerHTML='<h2 data-key="'+group+'">'+group+'</h2>';$('settings').append(section);
 for(const [name,val,min,max,step,unit] of rows){
 const row=document.createElement('label');row.className='row';const label=document.createElement("span");label.dataset.key=name;row.append(label);
 const input=document.createElement(Array.isArray(min)?'select':'input'),out=document.createElement('output');
 if(Array.isArray(min))min.forEach(s=>input.add(new Option(s,s)));
 else if(typeof val==='number')Object.assign(input,{type:'range',min,max,step});
 else input.type='color';
 input.setAttribute('aria-label',name);row.append(input);if(!Array.isArray(min))row.append(out);section.append(row);
 controls[name]={input,out,unit};defaults[name]=p[name]=val;
 input.oninput=()=>{p[name]=typeof val==='number'?+input.value:input.value;$('preset').value='Custom';refresh()};
 }}
const looks={Reference:{},Textile:{Compression:.4,Overlap:.3,'Row Interlocking':.18,'Tile Width':7,'Tile Height':55,'Motion Mode':'Organic',Curvature:.65},'Soft Wave':{'Motion Propagation':.85,'Tile Width':15,'Sway Amplitude':10,Curvature:.85,'Stroke Weight':.8},Graphic:{Overlap:.45,'Drawing Order':'Alternating Rows','Tile Width':18,'Stroke Weight':3,'Color Levels':5,Contrast:120}};
function apply(name){Object.assign(p,defaults,looks[name]);$('preset').value=name;refresh()}
$('preset').onchange=e=>apply(e.target.value);
$('reset').onclick=()=>{apply('Reference');$('motion').checked=true;$('sync').checked=$('freeze').checked=false;frozenFrame=null;colors=null;phase=0};
$('freeze').onchange=()=>{frozenFrame=null;if($('freeze').checked&&video.readyState>=2){frozenFrame=document.createElement('canvas');frozenFrame.width=video.videoWidth;frozenFrame.height=video.videoHeight;frozenFrame.getContext('2d').drawImage(video,0,0)}lastSample=-Infinity};
function sampleColors(cols,rows){
 const resized=sample.width!==cols||sample.height!==rows;
 if(resized){sample.width=cols;sample.height=rows;colors=null}
 sc.imageSmoothingEnabled=p['Sampling Method']==='Average Color';sc.imageSmoothingQuality='high';
 sc.drawImage(frozenFrame||video,0,0,cols,rows);
 const data=sc.getImageData(0,0,cols,rows).data, blend=colors?p['Color Smoothing']:0;
 colors??=new Float32Array(data.length);
 for(let i=0;i<data.length;i+=4){
 for(let k=i;k<i+3;k++)colors[k]=colors[k]*blend+data[k]*(1-blend);
 const lum=.2126*colors[i]+.7152*colors[i+1]+.0722*colors[i+2],levels=p['Color Levels']-1;
 let rgb=0;
 for(let k=i;k<i+3;k++){
 let c=Math.max(0,Math.min(255,((lum+(colors[k]-lum)*p.Saturation/100-128)*p.Contrast/100+128)*p.Brightness/100));
 if(levels)c=Math.round(c/255*levels)*255/levels;rgb=rgb*256+Math.round(c)}
 painted[i/4]='#'+rgb.toString(16).padStart(6,'0');
 }}
// A shared vertex lattice keeps the horizontal ends of adjacent bands connected.
function mesh(cols,rows,W,H,t,margin){
 const natural=margin>0 && p["Edge Clipping"]==="Off";
 const w=W/cols,h=H/rows,on=$('motion').checked?1:0, mode=p['Motion Mode'];
 const theta=t*2*Math.PI*p['Sway Frequency'], seed=p.Seed*.731;
 function wave(r,c){
 const a=r*p['Row Phase'],b=c*p['Column Phase'];
 let angle=theta;
 if(mode==='Traveling Wave')angle+=a+b;
 if(mode==='Alternating Rows')angle+=r*Math.PI+b*.2;
 if(mode==='Organic')angle+=2*Math.sin(a*.7+b*.8+seed+theta*.24)+Math.cos(a-b*.3);
 angle+=(1-p['Motion Coherence']+p['Motion Variation'])*Math.sin(r*.7+c*.6+seed);
 return Math.sin(angle)*on}
 function lattice(r){
 const y=r*h+(r>0&&r<rows?h*p['Stretch Amount']*wave(r,0):0);
 const points=[];
 for(let c=0;c<=cols;c++){
 const sway=wave(r,c),irreg=Math.sin(seed+r*2+c*.9)*w*p.Irregularity*.3;
 const offset=(r%2-.5)*(Math.tan(p['Base Slant']*Math.PI/180)*h+w*p['Row Offset'])+p['Sway Amplitude']*sway*Math.cos(r*.9)+irreg;
 points.push(!natural&&c===0?0:!natural&&c===cols?W:c*w+Math.max(-w*.44,Math.min(w*.44,offset)))}
 return {points,y}}
 let top=lattice(0);
 ctx.lineWidth=p['Stroke Weight'];ctx.strokeStyle=p['Stroke Color'];ctx.lineJoin='round';
 for(let r=0;r<rows;r++){
 const bottom=lattice(r+1), mid=(top.y+bottom.y)/2,paths=new Path2D();
 const bend=c=>(top.points[c]+bottom.points[c])/2+(!natural&&(c===0||c===cols)?0:w*(p.Curvature*2+p['Curvature Motion']*wave(r+.5,c)*1.5));
 let left=bend(0);
 for(let c=0;c<cols;c++){
 const remaining=cols-c-1;
 const right=remaining===0?bend(cols):Math.min(W-remaining*w*.12,Math.max(left+w*.12,bend(c+1)));
 ctx.beginPath();ctx.moveTo(top.points[c],top.y);ctx.lineTo(top.points[c+1],top.y);ctx.quadraticCurveTo(right,mid,bottom.points[c+1],bottom.y);ctx.lineTo(bottom.points[c],bottom.y);ctx.quadraticCurveTo(left,mid,top.points[c],top.y);ctx.fillStyle=tilePaint(r,c,cols,top.y,bottom.y);ctx.fill();
 paths.moveTo(top.points[c],top.y);paths.quadraticCurveTo(left,mid,bottom.points[c],bottom.y);left=right}
 paths.moveTo(top.points[0],top.y);paths.lineTo(top.points[cols],top.y);
 if(natural){paths.moveTo(top.points[cols],top.y);paths.quadraticCurveTo(left,mid,bottom.points[cols],bottom.y)}
 if(p.Gap){ctx.lineWidth=Math.min(p.Gap,w*.8);ctx.strokeStyle='#141414';ctx.stroke(paths)}
 if(p['Stroke Weight']){ctx.lineWidth=p['Stroke Weight'];ctx.strokeStyle=p['Stroke Color'];ctx.globalAlpha=p['Stroke Opacity']/100;ctx.stroke(paths);ctx.globalAlpha=1}
 top=bottom}}
const clock=v=>String(Math.floor(v/60)).padStart(2,'0')+':'+String(Math.floor(v%60)).padStart(2,'0');
let exportSize=null;
function draw(now){
 requestAnimationFrame(draw);const dt=previous?(now-previous)/1000:0;previous=now;if($('motion').checked)phase+=dt;
 if(video.readyState<2)return;
 const W=1920,H=W*video.videoHeight/video.videoWidth,scale=Math.min(1,canvas.clientWidth*devicePixelRatio/W,1600/H);
 const [width,height]=exportSize||[Math.max(1,Math.round(W*scale)),Math.max(1,Math.round(H*scale))];
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 const margin=Math.min(W,H)*p["Canvas Margin"]/100, innerW=W-2*margin,innerH=H-2*margin;
 const cols=Math.max(1,Math.round(innerW/p['Tile Width'])),rows=Math.min(Math.ceil(70000/cols),Math.max(1,Math.round(innerH/p['Tile Height'])));
 ctx.setTransform(width/W,0,0,height/H,0,0);
 if($('view').value!=='Original'){
 const bands=bandCount();
 if(!colors||now-lastSample>=1000/p['Sampling FPS']||sample.width!==cols||sample.height!==rows*bands){sampleColors(cols,rows*bands);lastSample=now}
 ctx.save();
 const independent=p["Geometry Mode"]==="Independent Tiles";
 if(margin||independent){ctx.fillStyle=p['Margin Color']==='Auto'?edgeColor(now):p['Custom Color'];ctx.fillRect(0,0,W,H);ctx.translate(margin,margin);
 if(p['Edge Clipping']==='On'){ctx.beginPath();ctx.rect(0,0,innerW,innerH);ctx.clip()}}
 (independent?drawTiles:mesh)(cols,rows,innerW,innerH,$('sync').checked?video.currentTime:phase,margin);ctx.restore()}
 if($('view').value!=='Processed'){ctx.save();if($('view').value==='Split'){ctx.beginPath();ctx.rect(0,0,W/2,H);ctx.clip()}ctx.drawImage(video,0,0,W,H);ctx.restore()}
 $('seek').max=video.duration;$('seek').value=video.currentTime;$('time').textContent=clock(video.currentTime)+' / '+clock(video.duration);
 if(++frames&&now-meter>=600){$('fps').textContent=Math.round(frames*1000/(now-meter))+' FPS';frames=0;meter=now}}
$('play').onclick=()=>video.paused?video.play().catch(()=>notice('Playback failed')):video.pause();
video.onpause=()=>$('play').textContent='▶';video.onplay=()=>$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Play or pause video');
$('seek').oninput=e=>video.currentTime=+e.target.value;$('loop').onchange=e=>video.loop=e.target.checked;
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
let url;
$('upload').onclick=()=>$('file').click();$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;if(url)URL.revokeObjectURL(url);video.src=url=URL.createObjectURL(f);edgeRGB=null;edgeStamp=-Infinity;colors=frozenFrame=null;$('freeze').checked=false;e.target.value=''};
video.onloadeddata=()=>{$('status').textContent='';video.play().catch(()=>$('play').textContent='▶')};
video.onerror=()=>notice('Unable to decode video. Choose another MP4.');
