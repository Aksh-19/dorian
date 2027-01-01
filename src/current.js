/* A square of side 1. Current is expressed in units with hbar/m = 1.
 * Compute the bilinear current BEFORE spatial averaging. Averaging phases
 * directly would introduce false jumps where their principal value wraps.
 */
class CurrentField {
  constructor(N=512,stride=4,sigma=4.4) {
    if(!Number.isInteger(N)||N<1||!Number.isInteger(stride)||stride<=0||N%stride)throw Error('The grid must divide into whole cells.');
    this.N=N;this.step=stride;this.n=N/stride;
    const buf=()=>new Float64Array(this.n**2);
    this.u=buf();this.v=buf();this.temp=buf();
    if(!Number.isFinite(sigma)||sigma<0)throw Error('Choose a nonnegative smoothing radius.');
    const R=Math.min(this.n,Math.ceil(3*sigma));
    this.weights=Float64Array.from({length:R+1},(_,k)=>sigma?Math.exp(-k*k/(2*sigma*sigma)):1);
    const sum=2*this.weights.reduce((a,b)=>a+b,0)-1;
    for(let i=0;i<=R;i++)this.weights[i]/=sum;
  }
  // Extend the vector field across the wall by reflecting its normal component.
  smooth(src,dst,normal){
    const {n,weights}=this;
    for(let y=0;y<n;y++){
      const off=y*n;
      for(let x=0;x<n;x++){
        let s=weights[0]*src[off+x];
        for(let k=1;k<weights.length;k++){
          const a=x-k,b=x+k;
          s+=weights[k]*((a<0?normal*src[off-1-a]:src[off+a])+
            (b>=n?normal*src[off+2*n-1-b]:src[off+b]));
        }
        dst[x*n+y]=s;
      }
    }
  }
  update(w) {
    const {x:r,y:i,N}=w, {step,n,u,v,temp}=this;
    if(N!==this.N)throw Error('Field and state must have the same size.');
    u.fill(0);v.fill(0);
    // Each sample of the normalized discrete wavefunction is psi/N.
    const factor=N*N*N/(2*step*step);
    for(let y=1;y<N;y++){
      const row=Math.floor(y/step)*n;
      for(let x=1,k=y*N+1;x<N;x++,k++){
        const j=row+Math.floor(x/step);
        // Dirichlet walls at 0 and N are exactly zero.
        const x1=x===N-1?0:k+1, y1=y===N-1?0:k+N;
        u[j]+=factor*(r[k]*(i[x1]-i[k-1])-i[k]*(r[x1]-r[k-1]));
        v[j]+=factor*(r[k]*(i[y1]-i[k-N])-i[k]*(r[y1]-r[k-N]));
      }
    }
    if(this.weights.length>1){
      this.smooth(u,temp,-1);this.smooth(temp,u,1);
      this.smooth(v,temp,1); this.smooth(temp,v,-1);
    }
    let power=0;
    for(let k=0;k<n*n;k++)power+=u[k]*u[k]+v[k]*v[k];
    this.rms=Math.sqrt(power)/n;
    return this;
  }
  // Bilinear lookup. Coordinates are in full-grid units.
  at(x,y,d){
    const {step,n,u,v}=this;
    const a=x/step-.5,b=y/step-.5;
    if(a<0||b<0||a>=n-1||b>=n-1)return 0;
    const l=a|0,t=b|0,k=l+t*n, fx=a-l,fy=b-t;
    const tl=(1-fx)*(1-fy),tr=fx*(1-fy),bl=(1-fx)*fy,br=fx*fy;
    const dx=tl*u[k]+tr*u[k+1]+bl*u[k+n]+br*u[k+n+1];
    const dy=tl*v[k]+tr*v[k+1]+bl*v[k+n]+br*v[k+n+1];
    const mag=Math.sqrt(dx*dx+dy*dy);
    if(mag<Math.max(this.rms*.004,1e-7))return 0;
    d[0]=dx/mag;d[1]=dy/mag;
    return mag;
  }
}

// Deterministic, well-spaced seeds. Integrate both ways at a frozen time.
// A change of sign reverses point order and leaves the line itself unchanged.
function streams(field){
  const paths=[],d=[0,0],mid=[0,0],N=field.N;
  if(field.rms<1e-6)return paths;
  const step=2.75;
  for(let k=1;k<=468;k++){
    const x0=N*((.5+.754877666*k)%1),y0=N*((.5+.569840291*k)%1);
    const mag=field.at(x0,y0,d);
    if(!mag)continue;
    const strength=mag/field.rms;
    const a=strength/(.32+strength);
    const alpha=(.044+.57*a)*Math.min(1,strength*24)*Math.min(1,field.rms/.25);
    if(alpha<.014)continue;
    const steps=Math.round((18+35*((k*.381966)%1))*(.67+.5*a));
    const xy=new Float32Array(steps*4+2);
    let start=steps*2,end=start;
    xy[start]=x0;xy[start+1]=y0;
    for(let sign=-1;sign<=1;sign+=2){
      const ds=step*sign;
      let x=x0,y=y0,j=steps*2,dx=0,dy=0;
      for(let z=0;z<steps;z++){
        if(!field.at(x,y,d)||!field.at(x+.5*ds*d[0],y+.5*ds*d[1],mid))break;
        if(d[0]*mid[0]+d[1]*mid[1]<.6||dx*mid[0]+dy*mid[1]<-.05)break;
        dx=mid[0];dy=mid[1];x+=ds*dx;y+=ds*dy;
        if(x<=2||x>=N-2||y<=2||y>=N-2)break;
        if(z>10&&(x-x0)**2+(y-y0)**2<step*step)break;
        j+=2*sign;xy[j]=x;xy[j+1]=y;
      }
      if(sign<0)start=j;else end=j;
    }
    if(end-start<14)continue;
    paths.push({xy:xy.subarray(start,end+2),alpha,k});
  }
  return paths;
}

// The visible segment fades towards its tail. Little travelling glints make
// direction legible even while the simulation time is held fixed.
function engrave(ctx,paths,scale){
  ctx.save();ctx.scale(scale,scale);
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#def0ff';
  for(const {xy,alpha,k} of paths){
    const last=xy.length-2;
    ctx.lineWidth=.52+.34*((k*.4142)%1);
    let j=0;
    for(let band=0;band<4;band++){
      const to=2*Math.round((band+1)*last/8);
      ctx.globalAlpha=alpha*(.26+band*.251);
      ctx.beginPath();ctx.moveTo(xy[j],xy[j+1]);
      while(j<to){j+=2;ctx.lineTo(xy[j],xy[j+1])}
      ctx.stroke();
    }
  }
  ctx.restore();
}
function glints(ctx,paths,scale,elapsed){
  ctx.save();ctx.scale(scale,scale);
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#e2f3ff';ctx.fillStyle='#fffbea';
  for(const {xy,alpha,k} of paths){
    if(k%5!==0 || alpha<.085)continue;
    const len=xy.length/2-1, t=(k*.61803399+elapsed*(.18+.09*((k*.57)%1)))%1;
    const s=t*(len-1),ip=Math.floor(s),f=s-ip,j=2*ip;
    const x=xy[j]+(xy[j+2]-xy[j])*f,y=xy[j+1]+(xy[j+3]-xy[j+1])*f;
    const fade=Math.min(1,(1-t)*9,t*9)*Math.min(1,alpha*2.9);
    ctx.lineWidth=1.23;
    ctx.globalAlpha=fade*.47;ctx.beginPath();ctx.moveTo(x,y);
    for(let h=j;h>=Math.max(0,j-18);h-=2)ctx.lineTo(xy[h],xy[h+1]);
    ctx.stroke();
    ctx.globalAlpha=fade*.95;ctx.beginPath();ctx.moveTo(x,y);
    for(let h=j;h>=Math.max(0,j-6);h-=2)ctx.lineTo(xy[h],xy[h+1]);
    ctx.stroke();
    ctx.globalAlpha=fade;ctx.beginPath();ctx.arc(x,y,1.35,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
if(typeof module!=='undefined' && module.exports)module.exports={CurrentField,streams,engrave,glints};
