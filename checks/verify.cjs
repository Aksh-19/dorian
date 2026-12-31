const assert=require("node:assert/strict");
const Well=require("../src/well.js");
const approx=(x,y,eps=1e-10)=>assert.ok(Math.abs(x-y)<eps,x+" vs "+y);
const norm=w=>w.x.reduce((s,_,k)=>s+w.density(k),0);
for (const N of [8,32,256,512]){
  const w=new Well(N);
  const a=Float64Array.from({length:(N-1)**2},(_,k)=>.25+.25*Math.cos(k*.03)+((k*23)%31)/35);
  const phase=a.map((_,k)=>Math.sin(k*.002));
  w.prepare(a,phase);
  const initial=w.x.slice(),im=w.y.slice();
  const sx=w.sr.slice(),sy=w.si.slice();
  if(N===8){
    for(let n=1;n<N;n++)for(let m=1;m<N;m++){
      let r=0,i=0;
      for(let u=1;u<N;u++)for(let v=1;v<N;v++){
        const weight=2/N*Math.sin(Math.PI*m*u/N)*Math.sin(Math.PI*n*v/N);
        r+=weight*initial[v*N+u];i+=weight*im[v*N+u];
      }
      approx(sx[n*N+m],r);approx(sy[n*N+m],i);
    }
  }
  let max=0;
  for(let t of [0,1/4,0.1239104,1/2,3/4,1,2]){
    w.evolve(t);
    approx(norm(w),1);
    for(let u=1;u<N;u++)for(let v=1;v<N;v++){
      const ix=(x,y)=>x+y*N, k=ix(u,v);
      let r,i;
      if(t%1===0 || t===.5){
        const j=t===.5? ix(N-u,N-v):k;
        r=initial[j];i=im[j];
      } else if(t===.25||t===.75){
        const j=ix(N-u,N-v),h=ix(N-u,v),g=ix(u,N-v),s=t===.25?1:-1;
        r=(-initial[h]-initial[g]+s*(im[k]-im[j]))/2;
        i=(-im[h]-im[g]-s*(initial[k]-initial[j]))/2;
      } else continue;
      max=Math.max(max,Math.abs(w.x[k]-r),Math.abs(w.y[k]-i));
    }
  }
  approx(max,0);
  const start=performance.now();
  for(let n=0;n<15;n++)w.evolve(n/53);
  console.log(N-1,"interior pixels per axis. Max amplitude error",max,"ms/frame",((performance.now()-start)/15).toFixed(1));
}
// Check an arbitrary non-revival time against explicit modal synthesis.
{
  const N=16,w=new Well(N);
  const a=Float64Array.from({length:(N-1)**2},(_,k)=>Math.sin(k*.03)**2);
  w.prepare(a);const tau=.1732;
  w.evolve(tau);
  for(let u=1;u<N;u++)for(let v=1;v<N;v++){
    let x=0,y=0;
    for(let m=1;m<N;m++)for(let n=1;n<N;n++){
      const c=w.sr[m+N*n]*2/N*Math.sin(m*u*Math.PI/N)*Math.sin(n*v*Math.PI/N);
      const phi=-2*Math.PI*tau*(m*m+n*n);
      x+=c*Math.cos(phi);y+=c*Math.sin(phi);
    }
    approx(w.x[u+N*v],x);approx(w.y[u+N*v],y);
  }
  console.log("Arbitrary-time field agrees with explicit modal synthesis.");
}
// For a real starting wavefunction, opposite times should be complex conjugates.
{
  const N=64, w=new Well(N);
  const a=Float64Array.from({length:(N-1)**2},(_,k)=>0.5+0.5*Math.cos(k/91));
  w.prepare(a);
  w.evolve(1/1440);
  const x=w.x.slice(),y=w.y.slice();
  w.evolve(1-1/1440);
  for(let k=0;k<N*N;k++){
    approx(w.x[k],x[k]);
    approx(w.y[k],-y[k]);
    approx(w.density(k),x[k]**2+y[k]**2);
  }
  console.log('The position densities at 23:59 and 00:01 agree.');
}
