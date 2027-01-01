/* Each night is one complete square-well revival.
 * In Mortality the off-diagonal mode coherences are multiplied by 2^(-n/h).
 * At midnight the coherent part revives. The diagonal part is time independent.
 */
function diagonalDensity(w) {
  const {N,sr,si}=w,H=N/2,S=H+1;
  const square=()=>new Float64Array(S*S);
  const weights=square(),basis=square(),temp=square(),quarter=square();
  // Modes m and N-m have identical squared sines at sample points.
  // Reflected positions also coincide. This reduces both matrix products.
  const fold=i=>Math.min(i,N-i);
  for(let y=1;y<N;y++)for(let x=1;x<N;x++){
    const k=y*N+x;
    weights[fold(y)*S+fold(x)]+=sr[k]**2+si[k]**2;
  }
  for(let x=1;x<=H;x++)for(let m=1;m<=H;m++){
    basis[x*S+m]=2/N*Math.sin(Math.PI*x*m/N)**2;
  }
  // Apply the probabilities of a mode to one axis and transpose.
  function integrate(a,b){
    for(let y=1;y<=H;y++)for(let x=1;x<=H;x++){
      let s=0;
      for(let i=1;i<=H;i++)s+=a[y*S+i]*basis[x*S+i];
      b[x*S+y]=s;
    }
  }
  integrate(weights,temp);integrate(temp,quarter);
  const p=new Float64Array(N*N);
  for(let y=1;y<N;y++)for(let x=1;x<N;x++)p[y*N+x]=quarter[fold(y)*S+fold(x)];
  return p;
}
class Mortality {
  constructor(w){
    this.N=w.N;this.scale=w.scale;
    this.background=diagonalDensity(w);
    w.evolve(0);
    this.initial=w.x.map((_,k)=>w.density(k));
    this.set(0,4);
  }
  set(night,halfLife){
    if(!(halfLife>0)||!(night>=0))throw Error('Invalid dephasing time');
    this.q=2**(-night/halfLife);
    return this;
  }
  density(k){return this.q*this.initial[k]+(1-this.q)*this.background[k]}
}

if(typeof module!=='undefined'&&module.exports)module.exports={Mortality};
