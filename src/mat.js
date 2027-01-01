// A removable faceplate. All coordinates, including the export viewBox,
// use millimetres. The centred opening aligns to a full-screen square.
function matPlan(w,h,border,overlap,ornate=true){
  if(![w,h,border,overlap].every(Number.isFinite)||w<=0||h<=0||border<0||overlap<0)
    throw Error('Enter positive screen dimensions and nonnegative margins.');
  const rounded=x=>Math.round(x*1000)/1000;
  const width=rounded(w+2*border),height=rounded(h+2*border);
  const side=rounded(Math.min(w,h)-2*overlap);
  const left=rounded((width-side)/2),top=rounded((height-side)/2);
  if(side<=0)throw Error('Reduce the overlap to leave a visible opening.');
  if(Math.min(left,top)<=0)throw Error('Add a border or some overlap around the opening.');
  const rect=(x,y,a,b)=>'<rect x="'+rounded(x)+'" y="'+rounded(y)+'" width="'+rounded(a)+'" height="'+rounded(b)+'"/>';
  const cuts=rect(left,top,side,side)+rect(0,0,width,height);
  let mark='';
  if(ornate){
    const gap=Math.min(left,top,side*.18);
    if(gap<3)throw Error('Increase the border or switch off engraving.');
    const s=rounded(gap/20);
    const inset=d=>rect(d,d,width-2*d,height-2*d);
    mark=inset(2*s)+inset(3.5*s);
    for(const d of [2*s,3.5*s])
      mark+=rect(left-d,top-d,side+2*d,side+2*d);
    const petal='M0 -6 Q-4 -3 0 0 Q4 -3 0 -6Z';
    const rosette=[0,90,180,270].map(angle=>'<path transform="rotate('+angle+')" d="'+petal+'"/>').join('');
    for(const x of [10*s,width-10*s])for(const y of [10*s,height-10*s]){
      mark+='<g transform="translate('+rounded(x)+' '+rounded(y)+') scale('+s+')">'+rosette+'</g>';
    }
    // A pair of engraved leaves around a small central lozenge on each rail.
    const vine='M0 -3 L2 0 L0 3 L-2 0Z M3 0 Q11 -1 15 -4 Q14 0 3 0 M7 0 Q14 1 17 4 Q11 5 7 0 M15 -1 Q21 1 26 0';
    const wing='<path d="'+vine+'"/><path transform="rotate(180)" d="'+vine.slice(vine.indexOf('M3'))+'"/>';
    for(const [x,y,r] of [[width/2,top/2,0],[width/2,height-top/2,180],[left/2,height/2,90],[width-left/2,height/2,270]])
      mark+='<g transform="translate('+rounded(x)+' '+rounded(y)+') rotate('+r+') scale('+s+')">'+wing+'</g>';
  }
  const box='0 0 '+width+' '+height;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'mm" height="'+height+'mm" viewBox="'+box+'" fill="none" stroke-width="0.1">'+
    (ornate?'<g id="engrave" stroke="#0000ff">'+mark+'</g>':'')+'<g id="cut" stroke="#ff0000">'+cuts+'</g></svg>';
  return {width,height,side,left,top,svg};
}
if(typeof module!=='undefined'&&module.exports)module.exports={matPlan};
