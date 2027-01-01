// Mortality uses the shared canvas with a separate clock.
let aged=null,night=0,halfLife=4,ageTimer=0,loopNights=false;
let originalView=false;
const isMortality=()=>view==='mortality';
const frameModes=['clock','tour','silver','age'];
const percent=v=>v>0&&v<.001?'<0.1%':+(100*v).toFixed(1)+'%';

function showMortalityControls(){
  originalView=false;
  $('#chapter').hidden=!isMortality();
  $('#originalView').hidden=!isMortality();
  $('.subtitle').textContent=isMortality()?'Mortality':'A quantum portrait';
}
function renderMortality(){
  const compare=$('#originalView');
  compare.setAttribute('aria-pressed',String(originalView));
  aged??=new Mortality(base);
  expose(aged.set(originalView?0:night,halfLife),pixels);
  ctx.putImageData(bitmap,0,0);
  portrait.lights.hidden=true;portrait.paths=[];
  $('#nights').value=night;
  $('#nightName').textContent='Night '+pad(night);
  $('.nightDial').style.setProperty('--pos',100*night/32+'%');
  $('#phase').textContent=originalView?'Original midnight':'Midnight · '+percent(aged.q)+' coherence';
  $('#agePlay span').textContent=ageTimer?'Pause':night===32?'Replay':'Play nights';
  icon('#agePlay',ageTimer?'pause':'play');
  all('[data-decay]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.decay===halfLife)));
  compare.disabled=night===0;
}
function stopNights(){
  if(ageTimer){
    clearInterval(ageTimer);ageTimer=0;
    icon('#agePlay','play');$('#agePlay span').textContent=night===32?'Replay':'Play nights';
  }
  loopNights=false;
}
function playNights(loop=false){
  if(ageTimer){stopNights();return}
  originalView=false;loopNights=loop;
  if(night>=32)night=0;
  ageTimer=setInterval(()=>{
    night=night>=32?0:night+1;
    if(night===32&&!loopNights)stopNights();
    renderMortality();
  },loop?1300:580);
  renderMortality();
}
function setNight(n){
  stopNights();night=n;originalView=false;renderMortality();
}
for(let n=0;n<=32;n++){
  const mark=document.createElement('i');mark.style.left=100*n/32+'%';$('#nightTicks').append(mark);
  if(n%8===0){
    const b=document.createElement('button');b.style.left=mark.style.left;
    b.textContent=n;b.setAttribute('aria-label','Night '+n);b.onclick=()=>setNight(n);
    $('#nightStops').append(b);
  }
}
$('#nights').oninput=e=>setNight(+e.target.value);
$('#agePlay').onclick=()=>playNights();
$('#ageReset').onclick=()=>setNight(0);
all('[data-decay]').forEach(b=>b.onclick=()=>{halfLife=+b.dataset.decay;originalView=false;renderMortality()});
$('#originalView').onclick=()=>{stopNights();originalView=!originalView;renderMortality()};

// A screen-only presentation. A URL fragment can launch without a click.
// Fullscreen still requires a gesture on browsers that enforce it.
let mounted=null;
function mountFrame(mode,gesture){
  if(!ready||!frameModes.includes(mode))return;
  pause();closeMenus();$('#framing').close();
  mounted={view,well,measured,offset,seconds,fine,opened,duration,night,originalView};
  changeView(({clock:'classic',tour:'classic',silver:'invisible',age:'mortality'})[mode]);
  originalView=false;
  if(mode==='age'){night=0;playNights(true)}
  else if(mode==='silver'){undo();seconds=2;fine=true;syncDial();stateUI();render()}
  else{undo();seconds=0;duration=mode==='tour'?60:0;syncDial();start()}
  if(gesture)gallery();
  else{document.body.classList.add('gallery');wake()}
}
function leaveFrame(){
  if(!mounted)return;
  const saved=mounted;mounted=null;pause();
  changeView(saved.view);
  ({well,measured,offset,seconds,fine,opened,duration,night,originalView}=saved);
  syncDial();stateUI();render();
}
$('#hang').onclick=()=>{pause();$('#framing').showModal()};
$('#mount').onclick=()=>mountFrame($('#display').value,true);

function sizeMat(){
  const input=all('#mat input[type=number]');
  try{
    if(input.some(e=>!e.validity.valid))throw Error('Check the measurements in millimetres.');
    const plan=matPlan(...input.map(e=>e.valueAsNumber),$('#etch').checked);
    // The SVG generator uses validated numbers and constant paths only.
    const art=new DOMParser().parseFromString(plan.svg,'image/svg+xml').documentElement;
    $('#outline').replaceChildren(document.importNode(art,true));
    $('#matSize').textContent=plan.width+' × '+plan.height+' mm outside · '+plan.side+' mm square opening';
    $('#getMat').disabled=false;
    return plan;
  }catch(e){
    $('#outline').replaceChildren();
    $('#matSize').textContent=e.message;
    $('#getMat').disabled=true;
    return null;
  }
}
$('#matOpen').onclick=()=>{$('#framing').close();sizeMat();$('#mat').showModal()};
$('#mat').oninput=sizeMat;
$('#getMat').onclick=()=>{
  const plan=sizeMat();
  if(plan)download(new Blob([plan.svg],{type:'image/svg+xml'}),'Dorian-mat-'+plan.width+'x'+plan.height+'mm.svg');
};

initialisePortrait();
