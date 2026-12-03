const border=document.createElement('canvas');
border.width=border.height=64;
const borderCtx=border.getContext('2d',{willReadFrequently:true});
let edgeStamp=-Infinity,edgeRGB=null;
function edgeColor(now){
 if(!edgeRGB||now-edgeStamp>=250){
  borderCtx.drawImage(frozenFrame||video,0,0,64,64);
  const pixels=borderCtx.getImageData(0,0,64,64).data,bins=new Map();
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
   if(x>1&&x<62&&y>1&&y<62)continue;
   const i=(y*64+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2],key=(r>>5)*64+(g>>5)*8+(b>>5);
   const bin=bins.get(key)||[0,0,0,0];bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++;bins.set(key,bin)
  }
  const best=Array.from(bins.values()).sort((a,b)=>b[3]-a[3])[0];
  edgeRGB=best.slice(0,3).map((v,i)=>edgeRGB?edgeRGB[i]*.90+v/best[3]*.10:v/best[3]);edgeStamp=now
 }
 return 'rgb('+edgeRGB.map(Math.round).join(',')+')'
}
function configuration(){return {...p,motion:$('motion').checked,sync:$('sync').checked}}
function restore(raw){
 if(!raw||Array.isArray(raw)||typeof raw!=='object'||!Object.keys(defaults).some(k=>k in raw))throw Error();
 const next={...defaults};
 if(!('Geometry Mode' in raw))next['Geometry Mode']='Shared Boundary';
 for(const [key,val] of Object.entries(defaults)){
  if(!(key in raw))continue;
  const input=controls[key].input,x=raw[key];
  if(typeof val==='number'){
   if(!Number.isFinite(x)||x<+input.min||x>+input.max)throw Error();
   next[key]=Number((+input.min+Math.round((x-input.min)/input.step)*input.step).toFixed(5))
  }else{
   if(input.options?!Array.from(input.options).some(o=>o.value===x):typeof x!=='string'||!/^#[0-9a-f]{6}$/i.test(x))throw Error();
   next[key]=x
  }
 }
 Object.assign(p,next);
 for(const key of ['motion','sync'])if(typeof raw[key]==='boolean')$(key).checked=raw[key];
 $('preset').value='Custom';refresh()
}
function download(blob,name){
 if(!blob){notice('Export failed');return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);notice('Download ready')
}
$('store').onclick=()=>{try{localStorage.setItem('cm.settings',JSON.stringify(configuration()));notice('Settings saved')}catch{notice('Storage unavailable')}};
$('save').onclick=()=>download(new Blob([JSON.stringify(configuration(),null,2)],{type:'application/json'}),'curved-motion.json');
$('load').onclick=()=>$('config').click();
$('config').onchange=async e=>{try{restore(JSON.parse(await e.target.files[0].text()));notice('Settings loaded')}catch{notice('Invalid settings file')}e.target.value=''};
$('png').onclick=()=>video.readyState<2?notice('Wait for the video to load'):canvas.toBlob(blob=>download(blob,'curved-motion.png'));
$('lang').onclick=()=>{language=language==='en'?'zh':'en';try{localStorage.setItem('cm.language',language)}catch{}translate()};
const menus=[...document.querySelectorAll('details')];
document.addEventListener('click',e=>menus.forEach(menu=>{if(!menu.contains(e.target)||e.target.tagName==='BUTTON')menu.open=false}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')menus.forEach(menu=>menu.open=false)});
const encoders=[['WebM','video/webm;codecs=vp8'],['MP4','video/mp4']].filter(([,type])=>window.MediaRecorder&&canvas.captureStream&&MediaRecorder.isTypeSupported(type));
for(const [label,value] of encoders)$('format').add(new Option(label,value));
let job=null;
function enableActions(){
 const active=!!job;
 for(const id of ['upload','reset','view','loop','seek','play','resolution','rate','duration','format'])$(id).disabled=active;
 $('exportVideo').disabled=active||!encoders.length;$('record').disabled=!encoders.length||(active&&!job.manual);
 $('record').textContent=tr(job?.manual?'Stop & download':'Manual recording')
}
function seekTo(seconds){
 if(Math.abs(video.currentTime-seconds)<.001&&!video.seeking)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{video.removeEventListener('seeked',done);reject(Error())},5000);
  function done(){clearTimeout(timer);resolve()}
  video.addEventListener('seeked',done,{once:true});video.currentTime=seconds
 })
}
async function capture(manual){
 if(job){if(job.manual&&job.recorder?.state==='recording')job.recorder.stop();return}
 if(video.readyState<2)return notice('Wait for the video to load');
 const full=$('duration').value==='Full Video',seconds=full?video.duration:parseInt($('duration').value);
 if(!manual&&!Number.isFinite(seconds))return notice('Full video duration unavailable');
 const state={manual,view:$('view').value,time:video.currentTime,paused:video.paused,loop:video.loop};
 job=state;enableActions();
 async function finish(){
  clearTimeout(state.timer);state.stream?.getTracks().forEach(t=>t.stop());exportSize=null;
  if(!manual){
   video.pause();video.loop=state.loop;$('view').value=state.view;
   try{await seekTo(state.time);if(!state.paused)await video.play()}catch{notice('Playback failed')}
  }
  job=null;enableActions()
 }
 try{
  if(!manual){
   video.pause();if(full)await seekTo(0);video.loop=!full;$('view').value='Processed';
   const sourceH=video.videoHeight,sourceW=video.videoWidth;
   const h=$('resolution').value==='Original'?sourceH:parseInt($('resolution').value);
   exportSize=[Math.max(2,2*Math.round(sourceW*h/sourceH/2)),h];
  }
  await new Promise(requestAnimationFrame);
  const stream=state.stream=canvas.captureStream(+$('rate').value);
  const recorder=state.recorder=new MediaRecorder(stream,{mimeType:$('format').value});
  const chunks=[];let failed=false;
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onerror=()=>{failed=true;notice('Export failed')};
  recorder.onstop=async()=>{
   if(!failed&&chunks.length)download(new Blob(chunks,{type:recorder.mimeType}),'curved-motion.'+(recorder.mimeType.includes('mp4')?'mp4':'webm'));
   else notice('Export failed');await finish()
  };
  if(!manual)await video.play();
  recorder.start(250);notice(manual?'Recording…':'Exporting video…');
  if(!manual)state.timer=setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},seconds*1000)
 }catch{notice('Export failed');await finish()}
}
$('record').onclick=()=>capture(true);$('exportVideo').onclick=()=>capture(false);
prepareLanguage();translate();enableActions();
if(!encoders.length)notice('Video recording unavailable');
try{const saved=localStorage.getItem('cm.settings');if(saved)restore(JSON.parse(saved))}catch{notice('Invalid settings file')}
video.src=location.protocol==='file:'?window.localClip:'assets/test-video.mp4';requestAnimationFrame(draw);
