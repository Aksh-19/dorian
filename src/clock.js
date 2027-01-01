'use strict';

const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const N=512, side=N-1, day=86400;
const plate=$('#plate'), ctx=plate.getContext('2d',{alpha:false});
const bitmap=ctx.createImageData(side,side), pixels=bitmap.data;
let base,well,sourceImage,ready=false,offset=0,measured=false,seconds=0;
let duration=60, playing=false, anchor=0, last=0, ticker=0, dragFrame=0;
const timeInput=$('#time'), playBtn=$('#play'), observeBtn=$('#observe');
const pad=n=>String(n).padStart(2,'0');
const stamp=s=>[Math.floor(s/3600),Math.floor(s%3600/60),Math.floor(s%60)].map(pad).join(':');
const field=new CurrentField(N), portrait=new SilverPlate(plate,$('#spark'));
const twins=[new SilverPlate($('#before'),$('#beforeSpark')),new SilverPlate($('#after'),$('#afterSpark'))];
let view='classic', fine=false, opened=false, silver=true, elapsed=0;
let moving=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let shine=0,lightFrame=0,lastShine=0;
const dual=()=>view==='duality';
const silverView=()=>view==='invisible'||(dual()&&silver);
const span=()=>dual()?60:fine?60:day;
let tid;
function toast(text,ms=3300){
  const n=$('#notice'); n.textContent=text; n.hidden=false; clearTimeout(tid);
  tid=setTimeout(()=>n.hidden=true,ms);
}
function icon(button,id){$(button+' use').setAttribute('href','#i-'+id)}
function amplitude(img,n){
  const c=document.createElement('canvas'); c.width=c.height=n;
  const a=c.getContext('2d'),size=Math.min(img.naturalWidth,img.naturalHeight);
  a.imageSmoothingEnabled=true;a.imageSmoothingQuality='high';
  a.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,n,n);
  const data=a.getImageData(0,0,n,n).data,b=new Float64Array(n*n);
  for(let j=0,k=0;j<data.length;j+=4,k++)
    b[k]=(.2126*data[j]+.7152*data[j+1]+.0722*data[j+2])*data[j+3]/65025;
  return b;
}
function prepare(img,n){
  const w=new SquareWell(n);w.prepare(amplitude(img,n-1));return w;
}
// The same silver transfer curve is used at every time, including the two endpoints.
function expose(w,data){
  const width=w.N;
  for(let j=1,k=0;j<width;j++){
    for(let i=1,p=j*width+1;i<width;i++,p++){
      const a=Math.sqrt(w.density(p))*w.scale;
      const l=a<.8?a:1-.2*Math.exp(-5*(a-.8));
      data[k++]=3+252*l;data[k++]=4+249*l;data[k++]=5+243*l;data[k++]=255;
    }
  }
}
function description(){
  if(measured)return 'Observed at '+stamp(offset);
  const hours=seconds/3600;
  if(fine&&seconds>0)return 'Probability current';
  if(seconds<3.6)return 'Midnight';
  if(seconds===day || seconds>day-3.6)return 'Full revival';
  if(Math.abs(hours-12)<.001)return 'Noon · Inversion';
  if(Math.abs(hours-6)<.001)return 'Dawn · Four reflections';
  if(Math.abs(hours-18)<.001)return 'Dusk · Four reflections';
  if(Math.abs(hours-3*Math.round(hours/3))<.001)return 'Fractional revival';
  if(Math.abs(hours-4*Math.round(hours/4))<.001)return 'Fractional revival';
  return 'Interference';
}
// Glints remain live when the simulated time is held. Frozen fields only
// repaint their transparent overlay. Neither view advances the other clock.
function scheduleLight(){
  cancelAnimationFrame(lightFrame);
  if(!ready||!moving||!silverView()||playing)return;
  const layers=dual()?twins:[portrait];
  if(!layers.some(p=>p.paths.length))return;
  lastShine=performance.now();
  function step(t){
    if(t-lastShine>=32){
      shine+=Math.min(.12,(t-lastShine)/1000);lastShine=t;
      for(const p of layers)p.light(shine);
    }
    lightFrame=requestAnimationFrame(step);
  }
  lightFrame=requestAnimationFrame(step);
}
function renderPair(){
  const times=pairTimes(elapsed);
  twins.forEach((p,i)=>{
    p.paint(base,times[i],silver,shine);
    const t=stamp(times[i]%day);
    const label=$(i?'#afterStamp':'#beforeStamp');
    label.textContent=t;label.dateTime=t;
  });
  $('.duetScale').style.setProperty('--pos',elapsed/60*100+'%');
  $('#elapsed').value=elapsed;
  $('#elapsed').setAttribute('aria-valuetext',elapsed.toFixed(1)+' seconds');
  const note=elapsed===0?(silver?'Same portrait, opposite currents.':'The two portraits match.'):
    elapsed>=60?'Midnight on the left. Two minutes past on the right.':
    'Both clocks advance by the same amount.';
  if($('#pairNote').textContent!==note)$('#pairNote').textContent=note;
}
function render(){
  if(!ready)return;
  if(isMortality()){renderMortality();return}
  if(dual()){renderPair();scheduleLight();return}
  portrait.paint(well,seconds-offset,silverView(),shine);
  const timeString=stamp(seconds);
  $('#hm').textContent=timeString.slice(0,5);$('#ss').textContent=timeString.slice(5);
  $('#clock').dateTime=seconds===day?'00:00:00':timeString;
  const still=silverView()&&!portrait.paths.length;
  $('#phase').textContent=still?'The current is still':description();
  icon('.day',seconds>=21600&&seconds<64800?'sun':'moon');
  timeInput.value=seconds;
  timeInput.setAttribute('aria-valuetext',timeString);
  $('#panel .scale').style.setProperty('--pos',seconds/span()*100+'%');
  all('#hours button').forEach((b,j)=>b.classList.toggle('active',Math.abs(seconds-j*span()/4)<(fine ? .06:1)));
  scheduleLight();
}
function stateUI(){
  const button=dual()?'#duetPlay':'#play';
  icon(button,playing?'pause':'play');
  $(button+' span').textContent=playing?'Pause':(dual()?elapsed===60:fine&&seconds===60)?'Replay':'Play';
  $('#observe span').textContent=measured?'Undo':'Observe';
  observeBtn.setAttribute('aria-pressed',String(measured));
  observeBtn.title=measured?'Undo the last measurement':'Take a simulated position measurement';
  icon('#observe',measured?'reset':'eye');
  $('#speedBtn span').textContent=$('[data-speed="'+duration+'"]').textContent;
  all('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.speed===duration)));
  $('#silver').setAttribute('aria-pressed',String(silver));
  all('.move').forEach(b=>{
    b.setAttribute('aria-pressed',String(moving));
    b.disabled=dual()&&!silver;
  });
}
function syncDial(){
  timeInput.max=fine?60:day;
  timeInput.step=fine ? .05:1;
  $('#fine').hidden=view!=='invisible';
  $('#fine').textContent=fine?'Full day':'First minute';
  $('#fine').title=fine?'Return to the full-day dial':'Zoom in on the first minute after midnight';
  $('#fine').setAttribute('aria-pressed',String(fine));
  $('#speedBtn').parentNode.hidden=fine;
  all('#hours button').forEach((b,j)=>{
    b.textContent=fine?j*15+' s':pad(j*6)+':00';
    b.style.left=j*25+'%';
  });
}
function changeView(v){
  if(!ready||v===view)return;
  pause();closeMenus();$('#notice').hidden=true;
  view=v;document.body.dataset.mode=view;
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  $('main').hidden=dual();$('#pair').hidden=!dual();
  showMortalityControls();
  $('#saveImage').textContent=dual()?'Save both portraits':'Save current image';
  $('main .move').hidden=view!=='invisible';
  if(view==='classic')fine=false;
  if(view==='invisible'&&!opened){
    opened=true;
    if(!measured&&seconds===0){
      seconds=2;fine=true;
    }
  }
  syncDial();stateUI();render();
}

function undo(){
  well=base; offset=0; measured=false;
}
function loadImage(img,own){
  const next=prepare(img,N);
  pause();elapsed=0;seconds=view==='invisible'&&fine?2:0;if(!duration)duration=60;
  base=next; undo(); ready=true; sourceImage=img;
  aged=null;night=0;originalView=false;
  $('#original').hidden=!own;
  $('#studies').replaceChildren();
  stateUI();render();
}
async function readImage(url){
  const img=new Image(); img.src=url; await img.decode(); return img;
}
// Short tours slow symmetrically around the eight principal fractional revivals.
// This changes only the sampling time. No mixing across frames.
function timing(value,inverse){
  if(duration>300 || duration===0)return value;
  const z=value*8, k=Math.floor(z), p=z-k;
  const pow=inverse?1/2.9:2.9;
  const a=Math.pow(p,pow),b=Math.pow(1-p,pow);
  return (k+a/(a+b))/8;
}
function local(){
  const d=new Date();
  return d.getHours()*3600+d.getMinutes()*60+d.getSeconds()+d.getMilliseconds()/1000;
}
function tick(now){
  if(!playing)return;
  const study=dual()||fine;
  const step=study?34:!duration?500:duration===3600?95:duration===300?55:38;
  if(now-last>=step){
    if(moving&&silverView())shine+=Math.min(.16,(now-last)/1000);
    last=now;
    let done=false;
    if(study){
      const t=Math.min(60,Math.max(0,(now-anchor)*60/(dual()?15000:20000)));
      if(dual())elapsed=t;else seconds=t;
      done=t===60;
    }else{
      seconds=duration?timing(Math.max(0,((now-anchor)/(duration*1000))%1),false)*day:local();
    }
    render();
    if(done){pause();return}
  }
  ticker=requestAnimationFrame(tick);
}
function start(){
  if(!ready)return;
  if(isMortality()){playNights();return}
  cancelAnimationFrame(dragFrame); cancelAnimationFrame(ticker);cancelAnimationFrame(lightFrame);
  const now=performance.now();
  playing=true;
  if(dual()||fine){
    if(dual()&&elapsed===60)elapsed=0;
    if(fine&&!dual()&&seconds===60)seconds=0;
    anchor=now-(dual()?elapsed*15000:seconds*20000)/60;
  }else{
    anchor=now-timing(seconds/day,true)*duration*1000;
    if(duration===0)seconds=local();
  }
  last=now;stateUI();render();ticker=requestAnimationFrame(tick);
}
function pause(){
  stopNights();
  playing=false;cancelAnimationFrame(ticker);cancelAnimationFrame(dragFrame);stateUI();scheduleLight();
}
function toggle(){playing?pause():start()}
function reset(){
  pause();$('#notice').hidden=true;
  if(isMortality()){setNight(0);return}
  if(dual())elapsed=0;
  else {if(!duration)duration=60;undo();seconds=0}
  stateUI();render();
}
function seek(t,drag=false){
  pause();
  const value=Math.max(0,Math.min(span(),t));
  if(dual())elapsed=value;
  else{
    seconds=value;
    if(!duration)duration=60;
  }
  stateUI();
  if(drag)dragFrame=requestAnimationFrame(render);else render();
}
function observe(){
  if(!ready)return;
  pause();
  if(measured){undo();stateUI();render();toast('Original state restored.');return}
  // A continuous position measurement with Gaussian resolution:
  // sample |psi|² convolved with a Gaussian, then apply the square root of its likelihood.
  well.evolve(seconds/day);
  let r=Math.random(),pick=0;
  for(let k=0;k<N*N;k++){r-=well.density(k);if(r<=0){pick=k;break}}
  const sigma=.08*N;
  const rad=sigma*Math.sqrt(-2*Math.log(1-Math.random())),ang=2*Math.PI*Math.random();
  const cx=pick%N+rad*Math.cos(ang), cy=Math.floor(pick/N)+rad*Math.sin(ang);
  const w=new SquareWell(N);
  let mass=0;
  for(let v=1;v<N;v++)for(let u=1,k=v*N+1;u<N;u++,k++){
    const f=Math.exp(-((u-cx)**2+(v-cy)**2)/(4*sigma*sigma));
    w.x[k]=well.x[k]*f;w.y[k]=well.y[k]*f;mass+=w.density(k);
  }
  const normal=Math.sqrt(mass);
  if(!(normal>0)){toast('No position detected. Please try again.');return}
  for(let k=0;k<N*N;k++){w.x[k]/=normal;w.y[k]/=normal}
  w.scale=base.scale*Math.min(1,Math.max(.26,normal*2.6));
  w.dst(w.x,w.y,w.sr,w.si);offset=seconds;well=w;measured=true;
  stateUI();render();toast('Position measured. Press Play to follow the altered portrait.',3800);
}
function studies(){
  if($('#studies').children.length || !ready)return;
  const w=prepare(sourceImage,128);
  for(const hour of [0,3,6,12]){
    const c=document.createElement('canvas');c.width=c.height=127;
    const con=c.getContext('2d'),b=con.createImageData(127,127);
    w.evolve(hour/24);expose(w,b.data);con.putImageData(b,0,0);
    const btn=document.createElement('button');btn.append(c,pad(hour)+':00');
    btn.onclick=()=>{$('#notes').close();undo();
      if(dual()||isMortality())changeView('classic');
      fine=false;syncDial();seek(hour*3600)};
    $('#studies').append(btn);
  }
}
function download(blob,name){
  if(!blob){toast('Could not create the file.');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),25000);
}
function closeMenus(){
  all('.menu').forEach(m=>m.hidden=true);
  all('[aria-expanded]').forEach(b=>b.setAttribute('aria-expanded','false'));
}
all('[aria-controls]').forEach(b=>b.onclick=()=>{
  const menu=document.getElementById(b.getAttribute('aria-controls')),willOpen=menu.hidden;
  closeMenus();if(willOpen){menu.hidden=false;b.setAttribute('aria-expanded','true')}
});
document.addEventListener('click',e=>{if(!e.target.closest('[aria-controls]'))closeMenus()});
document.addEventListener('focusin',e=>{if(!e.target.closest('.hasMenu'))closeMenus()});
all('[data-speed]').forEach(b=>b.onclick=()=>{
  const was=playing;pause();duration=+b.dataset.speed;
  stateUI(); if(!duration||was)start(); $('#speedBtn').focus();
});
for(let j=0;j<=48;j++){
  for(const target of ['#ticks','#pairTicks']){
    const mark=document.createElement('i');mark.style.left=j/48*100+'%';$(target).append(mark);
  }
}
all('[data-view]').forEach(b=>b.onclick=()=>changeView(b.dataset.view));
all('#hours button').forEach((b,j)=>b.onclick=()=>seek(j*span()/4));
$('#fine').onclick=()=>{
  pause();fine=!fine;
  if(!duration)duration=60;
  if(fine&&(seconds>60||seconds===0))seconds=2;
  syncDial();stateUI();render();
};
function toggleMotion(){moving=!moving;stateUI();scheduleLight()}
all('.move').forEach(b=>b.onclick=toggleMotion);
$('#silver').onclick=()=>{silver=!silver;stateUI();render()};
$('#duetPlay').onclick=toggle;
$('#duetReset').onclick=reset;
$('#elapsed').addEventListener('pointerdown',pause);
$('#elapsed').oninput=()=>seek(+$('#elapsed').value,true);
$('#elapsed').onchange=()=>seek(+$('#elapsed').value);
syncDial();
timeInput.addEventListener('pointerdown',pause);
timeInput.oninput=()=>seek(+timeInput.value,true);
timeInput.onchange=()=>seek(+timeInput.value);
playBtn.onclick=toggle;observeBtn.onclick=observe;$('#reset').onclick=reset;
$('#choose').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  if(!/^image\/(png|jpeg|webp|avif|bmp)$/.test(file.type)){toast('Choose a JPEG, PNG, WebP, AVIF or BMP image.');return}
  const u=URL.createObjectURL(file);
  try{loadImage(await readImage(u),true);toast('Your image is ready. It stays on this device.')}
  catch{toast('Choose a readable photo with some light areas.')}
  finally{URL.revokeObjectURL(u)}
};
$('#saveImage').onclick=()=>{
  if(!ready)return;
  pause();render();
  const out=document.createElement('canvas');
  out.width=dual()?2*side+18:side;out.height=dual()?side+54:side;
  const draw=out.getContext('2d');
  if(dual()){
    draw.fillStyle='#0c0f0c';draw.fillRect(0,0,out.width,out.height);
    draw.font='24px Georgia,serif';draw.textAlign='center';draw.fillStyle='#e4ceaa';
    const times=pairTimes(elapsed);
    twins.forEach((p,i)=>{
      const x=i*(side+18);
      p.composite(draw,x,0);
      draw.fillText(stamp(times[i]%day),x+side/2,side+35);
    });
  }else portrait.composite(draw,0,0);
  const id=isMortality()?(originalView?'original':night+'-nights'):dual()?elapsed.toFixed(2)+'s':stamp(seconds).replaceAll(':','-');
  out.toBlob(b=>download(b,'Dorian-'+view+'-'+id+'.png'),'image/png');
};
$('#info').onclick=()=>{
  pause();studies();$('#notes').showModal();$('#notes').scrollTop=0;
};
all('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#notes').onclick=e=>{
  if(e.target!==$('#notes'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();
};

let hideTimer;
function wake(){
  if(!document.body.classList.contains('gallery'))return;
  document.body.classList.remove('quiet');
  clearTimeout(hideTimer);hideTimer=setTimeout(()=>document.body.classList.add('quiet'),2400);
}
function exitGallery(){
  leaveFrame();
  document.body.classList.remove('gallery','quiet');clearTimeout(hideTimer);
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
}
function gallery(){
  if(document.body.classList.contains('gallery')){exitGallery();return}
  document.body.classList.add('gallery');closeMenus();wake();
  if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
}
$('#expand').onclick=gallery;$('#exit').onclick=exitGallery;
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)exitGallery()});
document.addEventListener('pointermove',wake);
document.addEventListener('pointerdown',wake);
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||$('dialog[open]')||e.target.matches('select'))return;
  if(mounted&&e.key!=='Escape'&&e.key.toLowerCase()!=='f')return;
  if(e.key==='Escape'){closeMenus();exitGallery();return}
  if(e.code==='Space'&&(!e.target.closest('button:not(#play):not(#duetPlay):not(#agePlay)')||document.body.classList.contains('gallery'))){e.preventDefault();if(!e.repeat)toggle()}
  if(e.repeat)return;
  if(/^[1-4]$/.test(e.key))changeView(all('[data-view]')[Number(e.key)-1].dataset.view);
  if(e.key.toLowerCase()==='m'&&silverView())toggleMotion();
  if(e.key.toLowerCase()==='f')gallery();
  if(!e.repeat&&e.key.toLowerCase()==='c'){
    closeMenus();pause();if(dual()||isMortality())changeView('classic');fine=false;syncDial();duration=0;start();
  }
  if(e.key.toLowerCase()==='r')reset();
});
async function initialisePortrait(){
  playBtn.disabled=observeBtn.disabled=true;
  try{
    const original=await readImage(initialArt);
    loadImage(original,false);
    $('#original').onclick=()=>loadImage(original,false);
    playBtn.disabled=observeBtn.disabled=false;
    const mode=new URLSearchParams(location.hash.slice(1)).get('frame');
    if(frameModes.includes(mode))mountFrame(mode,false);
  }catch(e){toast('The portrait could not load. Please reopen Dorian.',30000);console.error(e)}
}
