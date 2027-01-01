// One minute on each side of the original revival, then advance BOTH clocks.
function pairTimes(elapsed){
  const t=Math.max(0,Math.min(60,elapsed));
  return [86400-60+t,60+t];
}

class SilverPlate {
  constructor(canvas,lights){
    this.canvas=canvas;
    this.ink=canvas.getContext('2d',{alpha:false});
    this.lights=lights;
    this.front=lights.getContext('2d');
    this.paths=[];
  }
  paint(w,time,lines,elapsed){
    w.evolve(time/day);
    expose(w,pixels);
    this.ink.putImageData(bitmap,0,0);
    this.lights.hidden=!lines;
    this.paths=[];
    if(lines){
      this.paths=streams(field.update(w));
      if(this.paths.length){
        this.ink.fillStyle='rgba(5,14,34,.19)';
        this.ink.fillRect(0,0,side,side);
        engrave(this.ink,this.paths,side/N);
      }
      this.light(elapsed);
    }
  }
  light(elapsed){
    this.front.clearRect(0,0,side,side);
    if(this.paths.length)glints(this.front,this.paths,side/N,elapsed);
  }
  composite(ctx,x,y){
    ctx.drawImage(this.canvas,x,y);
    if(!this.lights.hidden)ctx.drawImage(this.lights,x,y);
  }
}

if(typeof module!=='undefined' && module.exports)module.exports={pairTimes};
