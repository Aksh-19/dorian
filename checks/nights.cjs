const assert=require('node:assert/strict');
const Well=require('../src/well.js');
const {Mortality}=require('../src/nights.js');
const {matPlan}=require('../src/mat.js');
const near=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
function normalized(w){
  let sum=0;
  for(let k=0;k<w.N**2;k++){
    assert.ok(w.density(k)>=0);sum+=w.density(k);
  }
  near(sum,1);
}
function seed(N){
  const w=new Well(N),a=Float64Array.from({length:(N-1)**2},(_,k)=>.2+.12*Math.cos(k*.81)+.17*Math.sin(k/9)**2);
  w.prepare(a,a.map((_,i)=>Math.sin(i/3)));
  return w;
}
// Compare the folded, separable result against the unfactored mode sum.
{
  const N=8,w=seed(N),m=new Mortality(w);
  for(const n of [0,1,4,8,32]){
    m.set(n,4);normalized(m);
    const q=Math.pow(.5,n/4);
    for(let y=1;y<N;y++)for(let x=1;x<N;x++){
      let diagonal=0,r=0,i=0;
      for(let v=1;v<N;v++)for(let u=1;u<N;u++){
        const k=v*N+u;
        const wave=2/N*Math.sin(Math.PI*x*u/N)*Math.sin(Math.PI*y*v/N);
        r+=wave*w.sr[k];i+=wave*w.si[k];
        diagonal+=wave**2*(w.sr[k]**2+w.si[k]**2);
      }
      near(m.density(y*N+x),q*(r*r+i*i)+(1-q)*diagonal);
    }
  }
  // A single sine mode is unchanged under any amount of dephasing.
  const eigen=new Well(N);eigen.sr[N*5+2]=1;const stable=new Mortality(eigen);
  stable.set(32,1);normalized(stable);
  stable.initial.forEach((value,k)=>near(value,stable.density(k)));
  assert.throws(()=>m.set(1,0));
  const full=new Mortality(seed(512));
  for(const h of [1,4,12]){
    full.set(h,h);near(full.q,.5);normalized(full);
    full.set(32,h);normalized(full);
  }
  console.log('Mortality agrees with direct mode sums. Total probability stays at one for all three half-lives.');
}
{
  const mat=matPlan(240,150,15,2);
  assert.deepEqual([mat.width,mat.height,mat.side,mat.left,mat.top],[270,180,146,62,17]);
  assert.match(mat.svg,/width="270mm" height="180mm"/);
  assert.match(mat.svg,/id="engrave"/);
  const tall=matPlan(150,240,15,2,false);
  assert.deepEqual([tall.width,tall.height,tall.side,tall.left,tall.top],[180,270,146,17,62]);
  assert.doesNotMatch(tall.svg,/engrave/);
  for(const input of [[200,100,5,50],[200,100,-3,0],[NaN,100,5,1],[240,150,0,0]])assert.throws(()=>matPlan(...input));
  console.log('Frame drawing has physical units and a centred opening in portrait and landscape.');
}
