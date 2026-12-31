/*
 * Square, infinite walls, a discrete sine basis at interior grid points.
 * All arrays have a zero row/column at index 0. The boundary at N is implicit.
 * Forward and inverse DST-I are the same orthonormal transform. No stored frames.
 */
class SquareWell {
  constructor(N) {
    if (N < 4 || (N & (N-1))) throw Error("N must be a power of two");
    this.N=N;
    const make=len=>new Float64Array(len);
    const field=()=>make(N*N);
    this.x=field(); this.y=field();
    this.sr=field(); this.si=field();
    this.tmpR=field(); this.tmpI=field();
    this.bufR=make(N); this.bufI=make(N);
    this.sine=make(N); this.cos=make(N); this.sin=make(N);
    this.rev=new Int32Array(N);
    this.p=make(N);this.q=make(N);
    for(let j=0;j<N;j++){
      this.sine[j]=Math.sin(Math.PI*j/N);
      this.sin[j]=Math.sin(2*Math.PI*j/N);
      this.cos[j]=Math.cos(2*Math.PI*j/N);
      this.rev[j]=(this.rev[j>>1]>>1)|((j&1)*N/2);
    }
  }
  // Complex DST-I on each row. Transposed output lets the next pass do columns.
  rows(R,I,U,V) {
    const {N,rev,cos,sin,sine,bufR:r,bufI:i}=this;
    const H=N/2, norm=Math.sqrt(2/N);
    for(let row=1;row<N;row++){
      const off=row*N;
      // Turn odd sine modes into adjacent differences, even modes into sine terms.
      r[0]=i[0]=0;
      for(let j=1;j<H;j++){
        const a=off+j,b=off+N-j,m=rev[j],n=rev[N-j], sn=sine[j];
        const er=(R[a]+R[b])*sn, ei=(I[a]+I[b])*sn;
        const or=(R[a]-R[b])*.5, oi=(I[a]-I[b])*.5;
        r[m]=er+or; i[m]=ei+oi;
        r[n]=er-or; i[n]=ei-oi;
      }
      r[1]=2*R[off+H]; i[1]=2*I[off+H];
      // In-place radix-two FFT, forward phase convention.
      for(let h=1;h<N;h*=2){
        const step=H/h;
        for(let base=0;base<N;base+=2*h){
          for(let m=base,k=0;m<base+h;m++,k+=step){
            const n=m+h, c=cos[k],s=sin[k];
            const a=r[n]*c+i[n]*s,b=i[n]*c-r[n]*s;
            r[n]=r[m]-a; i[n]=i[m]-b;
            r[m]+=a; i[m]+=b;
          }
        }
      }
      let u=r[0]*.5,v=i[0]*.5;
      U[N+row]=u*norm; V[N+row]=v*norm;
      for(let k=1;k<H;k++){
        const t=row+2*k*N;
        U[t]=(i[N-k]-i[k])*.5*norm;
        V[t]=(r[k]-r[N-k])*.5*norm;
        u+=(r[k]+r[N-k])*.5;
        v+=(i[k]+i[N-k])*.5;
        U[t+N]=u*norm; V[t+N]=v*norm;
      }
    }
  }
  dst(a,b,r,i){
    this.rows(a,b,this.tmpR,this.tmpI);
    this.rows(this.tmpR,this.tmpI,r,i);
  }
  // Luminance specifies the initial wave amplitude. The optional phase is in radians.
  prepare(amplitude,phase) {
    const {N,x,y}=this;
    let sum=0;
    for(let v=1,k=0;v<N;v++)for(let u=1;u<N;u++,k++){
      const a=amplitude[k], f=phase? phase[k]:0, j=v*N+u;
      x[j]=a*Math.cos(f); y[j]=a*Math.sin(f); sum+=a*a;
    }
    if(!Number.isFinite(sum)||sum<1e-12)throw Error("The image needs at least one light pixel.");
    this.scale=Math.sqrt(sum);
    for(let k=0;k<N*N;k++){x[k]/=this.scale;y[k]/=this.scale}
    this.dst(x,y,this.sr,this.si);
  }
  // tau = fraction of one revival. Absolute time keeps scrubbing drift-free.
  evolve(tau) {
    const {N,x,y,sr,si,p,q}=this;
    for(let m=1;m<N;m++){
      const a=-2*Math.PI*((tau*m*m)%1);
      p[m]=Math.cos(a);q[m]=Math.sin(a);
    }
    for(let n=1;n<N;n++){
      const a=p[n],b=q[n];
      for(let m=1,k=n*N+1;m<N;m++,k++){
        const c=a*p[m]-b*q[m],s=a*q[m]+b*p[m];
        x[k]=sr[k]*c-si[k]*s;
        y[k]=sr[k]*s+si[k]*c;
      }
    }
    this.dst(x,y,x,y);
  }
  density(k){return this.x[k]*this.x[k]+this.y[k]*this.y[k]}
}
if(typeof module!=="undefined" && module.exports) module.exports=SquareWell;
