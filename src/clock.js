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
  if(seconds<3.6)return 'Midnight';
  if(seconds===day || seconds>day-3.6)return 'Full revival';
  if(Math.abs(hours-12)<.001)return 'Noon · Inversion';
  if(Math.abs(hours-6)<.001)return 'Dawn · Four reflections';
  if(Math.abs(hours-18)<.001)return 'Dusk · Four reflections';
  if(Math.abs(hours-3*Math.round(hours/3))<.001)return 'Fractional revival';
  if(Math.abs(hours-4*Math.round(hours/4))<.001)return 'Fractional revival';
  return 'Interference';
}
function render(){
  if(!ready)return;
  well.evolve((seconds-offset)/day);
  expose(well,pixels);
  ctx.putImageData(bitmap,0,0);
  const timeString=stamp(seconds);
  $('#hm').textContent=timeString.slice(0,5);$('#ss').textContent=timeString.slice(5);
  $('#clock').dateTime=seconds===day?'00:00:00':timeString;
  $('#phase').textContent=description();
  icon('.day',seconds>=21600&&seconds<64800?'sun':'moon');
  timeInput.value=Math.floor(seconds);
  timeInput.setAttribute('aria-valuetext',timeString);
  $('.scale').style.setProperty('--pos',seconds/day*100+'%');
  all('#hours button').forEach(b=>b.classList.toggle('active',Math.abs(seconds-3600*Number(b.dataset.hour))<1));
}
function stateUI(){
  icon('#play',playing?'pause':'play');$('#play span').textContent=playing?'Pause':'Play';
  $('#observe span').textContent=measured?'Undo':'Observe';
  observeBtn.setAttribute('aria-pressed',String(measured));
  observeBtn.title=measured?'Undo the last measurement':'Take a simulated position measurement';
  icon('#observe',measured?'reset':'eye');
  $('#speedBtn span').textContent=$('[data-speed="'+duration+'"]').textContent;
  all('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.speed===duration)));
}
function undo(){
  well=base; offset=0; measured=false;
}
function loadImage(img,own){
  const next=prepare(img,N);
  pause(); seconds=0; if(!duration)duration=60;
  base=next; undo(); ready=true; sourceImage=img;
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
  const step=!duration?500:duration===3600?95:duration===300?55:38;
  if(now-last>=step){
    last=now;
    seconds=duration?timing(Math.max(0,((now-anchor)/(duration*1000))%1),false)*day:local();
    render();
  }
  ticker=requestAnimationFrame(tick);
}
function start(){
  if(!ready)return;
  cancelAnimationFrame(dragFrame); cancelAnimationFrame(ticker);
  const now=performance.now();
  anchor=now-timing(seconds/day,true)*duration*1000;
  if(duration===0){seconds=local();render()}
  last=now;playing=true;stateUI();ticker=requestAnimationFrame(tick);
}
function pause(){
  playing=false;cancelAnimationFrame(ticker);cancelAnimationFrame(dragFrame);stateUI();
}
function toggle(){playing?pause():start()}
function reset(){
  pause();if(!duration)duration=60;undo();seconds=0;stateUI();render();$('#notice').hidden=true;
}
function seek(t,drag=false){
  pause();seconds=Math.max(0,Math.min(day,t));
  if(!duration){duration=60;stateUI()}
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
    btn.onclick=()=>{$('#notes').close();undo();seek(hour*3600);stateUI()};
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
  const tick=document.createElement('i');tick.style.left=j/48*100+'%';$('#ticks').append(tick);
}
all('[data-hour]').forEach(b=>{
  b.style.left=Number(b.dataset.hour)/24*100+'%';
  b.onclick=()=>seek(3600*Number(b.dataset.hour));
});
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
  plate.toBlob(b=>download(b,'Dorian-'+stamp(seconds).replaceAll(':','-')+'.png'),'image/png');
};
$('#info').onclick=()=>{
  pause();studies();$('#notes').showModal();$('#notes').scrollTop=0;
};
$('.close').onclick=()=>$('#notes').close();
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
  if(e.metaKey||e.ctrlKey||e.altKey||$('#notes').open)return;
  if(e.key==='Escape'){closeMenus();exitGallery();return}
  if(e.code==='Space'&&!e.target.closest('button:not(#play)')){e.preventDefault();if(!e.repeat)toggle()}
  if(e.key.toLowerCase()==='f')gallery();
  if(!e.repeat&&e.key.toLowerCase()==='c'){
    closeMenus();pause();duration=0;start();
  }
  if(e.key.toLowerCase()==='r')reset();
});
(async()=>{
  playBtn.disabled=observeBtn.disabled=true;
  try{
    const original=await readImage(initialArt);
    loadImage(original,false);
    $('#original').onclick=()=>loadImage(original,false);
    playBtn.disabled=observeBtn.disabled=false;
  }catch(e){toast('The portrait could not load. Please reopen Dorian.',30000);console.error(e)}
})();
