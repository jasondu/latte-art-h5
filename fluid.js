// Independent noise scales give still crema soft flecks without a preferred direction.
function cremaNoise(x,y){
  const i=Math.floor(x),j=Math.floor(y);
  let u=x-i,v=y-j;
  u=u*u*(3-2*u);v=v*v*(3-2*v);
  function grain(a,b){
    let h=Math.imul(a,374761393)^Math.imul(b,668265263);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967296-.5;
  }
  return (1-v)*((1-u)*grain(i,j)+u*grain(i+1,j))+
    v*((1-u)*grain(i,j+1)+u*grain(i+1,j+1));
}
function cremaTone(x,y){
  return .5+.13*cremaNoise(14*x,14*y)
    +.085*cremaNoise(31*(.8*x+.6*y)+17,31*(.8*y-.6*x)-9)
    +.045*cremaNoise(68*x+7,68*y+3);
}
// Each segment spans an equal time interval. Integrating the moving footprint
// keeps a fast stroke continuous and gives a stationary segment its full dose.
function streamSegments(jet){
  const end=jet ?? {x:0,y:0};
  const points=jet?.path ?? [{x:jet?.fromX??end.x,y:jet?.fromY??end.y},end];
  return points.slice(1).map((b,i)=>{
    const a=points[i],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    return {a,b,dx,dy,length,ux:length?dx/length:0,uy:length?dy/length:0};
  });
}
function footprint(along,side2,span,r){
  const r2=r*r,peak=1-side2/r2;
  if(peak<=0)return 0;
  if(span<1e-8)return peak;
  const reach=r*Math.sqrt(peak),lo=Math.max(-reach,-along),hi=Math.min(reach,span-along);
  return hi>lo ? (hi-lo)/span*(peak-(hi*hi+hi*lo+lo*lo)/(3*r2)) : 0;
}
// Depth-averaged surface flow. Velocities are measured in coarse cells per fixed step.
class CupFlow {
  constructor(n=60,size=270) {
    this.previousPool=null;this.pourDose=0;this.surfaceDose=0;this.poolCenterX=NaN;this.poolCenterY=NaN;this.lateralTravel=0;this.lateralMotion=0;this.sliding=0;this.sweepContact=0;this.poolLoad=0;this.bulk=0;this.surfaceShare=1;this.carry=0;
    this.n=n; this.size=size;
    const grid=()=>new Float32Array(n*n);
    this.plume=grid();this.nextPlume=grid();this.u=grid(); this.v=grid(); this.a=grid(); this.b=grid();
    this.surfaceU=grid();this.surfaceV=grid();
    this.p=grid(); this.q=grid(); this.div=grid(); this.mask=grid();
    this.ink=new Float32Array(size*size); this.next=this.ink.slice();
    this.suspended=this.ink.slice();this.nextSuspended=this.ink.slice();
    this.cremaSeed=Float32Array.from(this.ink,(_,k)=>cremaTone((k%size+.5)/size,(Math.floor(k/size)+.5)/size));
    this.crema=this.cremaSeed.slice();this.nextCrema=this.cremaSeed.slice();
    this.grain=new Float32Array(size*size);
    let seed=29;
    for(let k=0;k<this.grain.length;k++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      this.grain[k]=seed/4294967296;
    }
    this.cells=[];
    for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
      let k=y*n+x;
      if(Math.hypot(x+.5-n/2,y+.5-n/2)<n/2-1.2){this.mask[k]=1;this.cells.push(k)}
    }
  }
  clear(){this.crema.set(this.cremaSeed);this.nextCrema.set(this.cremaSeed);this.previousPool=null;this.pourDose=0;this.surfaceDose=0;this.poolCenterX=NaN;this.poolCenterY=NaN;this.lateralTravel=0;this.lateralMotion=0;this.sliding=0;this.sweepContact=0;this.poolLoad=0;this.bulk=0;this.surfaceShare=1;this.carry=0;for(const f of [this.plume,this.nextPlume,this.u,this.v,this.a,this.b,this.surfaceU,this.surfaceV,this.p,this.q,this.ink,this.next,this.suspended,this.nextSuspended])f.fill(0)}
  step(jet,needlePath){this.solveVelocity(jet);this.transport(jet,needlePath)}
  solveVelocity(jet){
    const {n,mask,u,v,a,b,surfaceU,surfaceV,div,cells}=this;
    // Centre the forcing footprint on the part of the stream in this step.
    this.stream=streamSegments(jet);
    const impact=jet?.path?.[2] ?? jet;
    let jx=impact?impact.x*n-.5:0,jy=impact?impact.y*n-.5:0;
    const rate=jet?.rate||0, dx=jet?.dx||0,dy=jet?.dy||0;

    const direction=jet?.heading ?? Math.PI;
    const fxDir=Math.cos(direction),fyDir=Math.sin(direction);
    // Opposing transverse impulses in the same contact region feed a local return flow.
    const transverse=jet ? (jet.y-(jet.fromY??jet.y))*fxDir-(jet.x-(jet.fromX??jet.x))*fyDir : 0;
    this.lateralMotion*=.975;
    if(!jet || jet.height>.65){
      this.lateralTravel=0;
    }else if(Math.abs(transverse)>1e-5){
      if(transverse*this.lateralTravel<0){
        const span=Math.abs(this.lateralTravel);
        const overlap=Math.max(0,1-span/.22);
        this.lateralMotion=Math.min(1,this.lateralMotion+10*span*overlap);
        this.lateralTravel=0;
      }
      this.lateralTravel+=transverse;
    }
    const rocking=this.lateralMotion;
    // The pressure footprint follows a rocking spout more slowly than the milk impacts do.
    if(!rate && this.pourDose>0){
      // The last pour leaves a mobile patch, even after the stream breaks.
      this.previousPool={
        x:this.poolCenterX, y:this.poolCenterY,
        strength:Math.min(1,this.pourDose/12),
        foamFraction:this.surfaceDose/this.pourDose
      };
      this.pourDose=this.surfaceDose=0;
    }
    if(this.previousPool){
      this.previousPool.strength*=.998;
      if(this.previousPool.strength<.001)this.previousPool=null;
    }
    if(jet){
      if(!Number.isFinite(this.poolCenterX)){
        this.poolCenterX=jx;
        this.poolCenterY=jy;
      }
      this.poolCenterX+=.08*(jx-this.poolCenterX);
      this.poolCenterY+=.08*(jy-this.poolCenterY);
      const offset=(this.poolCenterY-jy)*fxDir-(this.poolCenterX-jx)*fyDir;
      const lag=rocking*Math.max(-6,Math.min(6,1.45*offset));
      jx-=fyDir*lag;
      jy+=fxDir*lag;
    }else{
      this.poolCenterX=this.poolCenterY=NaN;
    }
    const forwardSpeed=(jet?.forwardSpeed??1)/(1+0.95*rocking);
    const height=jet?.height ?? 0;
    // Fraction retained at the interface, with a smooth transition to penetration.
    const penetration=height*height*(3-2*height);
    const stroke=Math.min(1,Math.hypot(dx,dy));
    // Less foam stays at a moving, raised impact point than at a stationary pour.
    const retained=(1-penetration*penetration*(.96+.03*rate))*(1-stroke*height*(2-height)*.88);
    // A small lift entrains milk just under the visible foam. Fade this
    // contribution out as deep penetration takes over at higher lifts.
    const shallowMix=2.1*height*(1-height)**2;
    this.surfaceShare=retained*(1-.10*(1-penetration))*(1-shallowMix);
    this.deepShare=1-retained;
    this.bulk+=(1-this.bulk)*rate*this.deepShare*.003;
    const spread=(1-height)*retained;
    // Sliding a stream across the surface transfers only part of its lateral speed.
    const motionCoupling=(.60-.20*rate)/(1+5.5*Math.hypot(dx,dy));
    const surfacePush=forwardSpeed-.25*spread*Math.max(0,forwardSpeed-1.12);
    const pathLength=this.stream.reduce((distance, segment)=>distance+segment.length,0);
    const travel=n*pathLength;
    // Even a slow, continuous sweep mixes the surface film. Track it across
    // ticks so a repeated touch sample doesn't deposit a stationary white dot.
    const sweep=Math.max(0,Math.min(1,(pathLength-.0015)/.0075));
    const sweepContact=sweep*sweep*(3-2*sweep);
    this.sweepContact=rate>0 ? Math.max(sweepContact,.55*this.sweepContact) : 0;
    this.sweepMix=this.sweepContact*(1-height)**2*(1-.55*rocking);
    // A quick, low pour leaves a compact white core before it can spread
    // into a wide film. Keep the mixed-coffee footprint at its usual width.
    const fast=Math.max(0,Math.min(1,(pathLength-.027)/.048));
    const low=Math.max(0,1-height/.35);
    this.fastCore=fast*fast*(3-2*fast)*low*low*(1-rocking);
    // The stream contacts a narrower patch while moving. The wider coffee
    // mixing and surface currents still use the original spread footprint.
    const nearSurface=Math.max(0,1-height/.65);
    const motionWidth=1-.30*this.sweepContact*nearSurface*nearSurface*(1-.65*rocking);
    this.nozzleScale=motionWidth*(jet?.nozzleWidth??1);
    // A sweeping jet has a narrower surface footprint and mixes the film at its rim.
    const speedFraction=Math.max(0,Math.min(1,(travel/n-.001)/.011));
    const lateralShare=Math.abs(transverse)/Math.max(travel/n,.0001);
    this.sliding=rocking*(1-height)*Math.min(1,.15+.85*lateralShare)*speedFraction*speedFraction*(3-2*speedFraction);
    const movingContact=Math.min(1,travel/.08);
    const settling=rocking*(1-movingContact);
    this.surfaceShare*=1-.25*settling;
    const driftLength=1.6*spread*settling;
    jx+=driftLength*fxDir;
    jy+=driftLength*fyDir;
    const contactWidth=2+spread*(2+3*Math.sqrt(rate));
    const exposure=1/(1+travel*spread);
    for(const k of cells){
      const x=k%n,y=(k/n)|0;
      const sx=Math.max(.01,Math.min(n-1.01,x-u[k])),sy=Math.max(.01,Math.min(n-1.01,y-v[k]));
      const ix=sx|0,iy=sy|0,i=iy*n+ix,fx=sx-ix,fy=sy-iy;
      const sample=f=>(1-fy)*(f[i]+fx*(f[i+1]-f[i]))+fy*(f[i+n]+fx*(f[i+n+1]-f[i+n]));
      // Semi-Lagrangian transport, small explicit viscosity and surface drag.
      a[k]=.935*sample(u)+.011*(u[k-1]+u[k+1]+u[k-n]+u[k+n]-4*u[k]);
      b[k]=.935*sample(v)+.011*(v[k-1]+v[k+1]+v[k-n]+v[k+n]-4*v[k]);
      if(jet){
        const rx=x-jx,ry=y-jy,r2=rx*rx+ry*ry;
        const force=(.045+.955*spread)*Math.exp(-r2/(1+6*spread+29*rate));
        const along=rx*fxDir+ry*fyDir,side=ry*fxDir-rx*fyDir;
        const forward=surfacePush*rate*(.045+.028*spread)*Math.exp(-((along-2)**2/42+(side/contactWidth)**2));
        const impulse=Math.min(.9,.22*Math.sqrt(rate)*height*height*stroke)*Math.exp(-r2/1.2);
        a[k]+=impulse*(dx-a[k]);
        b[k]+=impulse*(dy-b[k]);
        a[k]+=force*motionCoupling*dx+forward*fxDir;
        b[k]+=force*motionCoupling*dy+forward*fyDir;
      }
    }
    for(const k of cells)div[k]=.5*(a[k+1]-a[k-1]+b[k+n]-b[k-n]);
    let p=this.p,q=this.q;
    for(let pass=0;pass<16;pass++){
      for(const k of cells){
        const neighbors=mask[k-1]+mask[k+1]+mask[k-n]+mask[k+n];
        q[k]=(p[k-1]+p[k+1]+p[k-n]+p[k+n]-div[k])/neighbors;
      }
      [p,q]=[q,p];
    }
    for(const k of cells){
      let vx=a[k]-.5*((mask[k+1]?p[k+1]:p[k])-(mask[k-1]?p[k-1]:p[k]));
      let vy=b[k]-.5*((mask[k+n]?p[k+n]:p[k])-(mask[k-n]?p[k-n]:p[k]));
      u[k]=mask[k-1]&&mask[k+1]?Math.min(2.1,Math.max(-2.1,vx)):0;
      v[k]=mask[k-n]&&mask[k+n]?Math.min(2.1,Math.max(-2.1,vy)):0;
    }
    // A vertical jet adds surface area. Superpose its spreading field on the
    // pressure-projected horizontal flow; taper the source at the cup wall.
    // Accumulated low-pour volume widens the return path. Moving the spout
    // feeds a different patch, and lifting it rapidly ends surface forcing.
    this.poolLoad*=rate>0 ? Math.exp(-.012-.22*Math.hypot(dx,dy)-.32*height) : .7;
    this.poolLoad+=rate*spread;
    if(rate>0){
      this.pourDose+=rate;
      this.surfaceDose+=rate*spread;
      let radialScale=1, foldStrength=0, foldOffset=0;
      if(this.previousPool){
        const {x,y,strength,foamFraction}=this.previousPool;
        const overlap=strength*spread*Math.exp(-((jx-x)**2+(jy-y)**2)/600);
        // A new inflow opens a gap, then loses spreading speed as foam builds up at the impact.
        const initialFraction=1/(1+Math.exp((this.surfaceDose-13)/4));
        radialScale+=overlap*(.18+2.07*initialFraction-1);

        // A low stream advancing into old foam displaces it around both sides of the impact.
        const ahead=(x-jx)*fxDir+(y-jy)*fyDir;
        const across=(y-jy)*fxDir-(x-jx)*fyDir;
        const advance=Math.max(0,Math.min(1,8*(dx*fxDir+dy*fyDir)));
        if(ahead>0 && advance>0){
          const contact=Math.min(1,ahead/4)*Math.exp(-(((ahead-6)/13)**2+(across/10)**2));
          foldStrength=contact*strength*foamFraction*spread*rate*advance*Math.min(1,this.surfaceDose/6);
          foldOffset=.5*across;
        }
      }
      const forwardScale=(1+.4*(radialScale-1))*(1-.25*foldStrength);
      const growth=this.poolLoad/(this.poolLoad+28);
      const flankRadius=9+20*growth;
      const axialRadius=8+9*growth;
      // A faster stream pushes farther ahead, but its return flow spreads
      // across a wider band instead of winding the foam into a thin hook.
      const excess=Math.max(0,forwardSpeed-1)*spread;
      const returnSpeed=forwardSpeed/(1+.68*excess);
      const sweepSpeed=forwardSpeed/(1+.32*excess);
      const lateralRadius=8+5.5*growth+4*excess*growth;
      // A moving impact has less time to drive a broad forward current.
      // Keep the stationary pool's return flow and local cut-through independent.
      // As lateral motion stops, the low stream spreads radially into the existing pool.
      const sweepScale=(1-movingContact*(1-.44*spread))*(1-.65*settling);
      const returnScale=1+.15*movingContact;
      const sweepWidth=contactWidth+2*growth+3*excess*growth;
      for(const k of cells){
        const x=k%n,y=(k/n)|0,rx=x-jx,ry=y-jy,r2=rx*rx+ry*ry;
        const fall=radialScale*(1+.45*settling)*exposure*(2.05+(4+2.4*excess)*growth)*rate*spread*Math.exp(-r2/(330+500*growth))/(r2+2.4);
        const wall=Math.min(1,(n/2-1-Math.hypot(x+.5-n/2,y+.5-n/2))/4);
        const along=rx*fxDir+ry*fyDir,side=ry*fxDir-rx*fyDir;
        const sweep=forwardScale*sweepScale*exposure*sweepSpeed*rate*spread*(.64+1.05*growth)*Math.exp(-((along-2)**2/(68+140*growth+70*excess)+(side/sweepWidth)**2));
        // Counter-rotating return currents along the two flanks of a low pour.
        const flank=Math.sign(side), offset=Math.abs(side)-flankRadius;
        const turn=(1-.45*settling)*returnScale*exposure*rate*spread*returnSpeed*(.066*(1-growth)+.052*growth)*Math.exp(-(((along-2)/axialRadius)**2+(offset/lateralRadius)**2));
        let axial=sweep-turn*offset, lateral=turn*flank*(along-2);
        if(foldStrength>.0001){
          // The paired vortices carry the shoulders out, back, then inward.
          // Both components come from the same stream function so the turn adds no foam.
          const axialOffset=along-4, left=side-foldOffset-12, right=side-foldOffset+12;
          const leftCore=Math.exp(-(axialOffset*axialOffset+left*left)/49);
          const rightCore=Math.exp(-(axialOffset*axialOffset+right*right)/49);
          const circulation=.085*foldStrength;
          axial+=circulation*(right*rightCore-left*leftCore);
          lateral+=circulation*axialOffset*(leftCore-rightCore);
        }
        if(rocking>.001){
          // Paired return currents from one stream function keep the added planar flow divergence-free.
          const axialOffset=along+2;
          const leftOffset=side-3,rightOffset=side+3;
          const leftCore=Math.exp(-((axialOffset/4)**2+(leftOffset/6)**2));
          const rightCore=Math.exp(-((axialOffset/4)**2+(rightOffset/6)**2));
          const circulation=.28*(1-.3*settling)*rocking*rate*spread;
          axial+=circulation*(rightOffset*rightCore-leftOffset*leftCore);
          lateral+=2.25*circulation*axialOffset*(leftCore-rightCore);
        }
        const draw=rate*height*(.35*Math.exp(-r2/25)+1.6*rocking*Math.exp(-r2/60))*Math.max(0,wall);
        a[k]=u[k]+draw*dx+(fall*(rx+.7*side*(-fyDir))+axial*fxDir-lateral*fyDir)*Math.max(0,wall);
        b[k]=v[k]+draw*dy+(fall*(ry+.7*side*fxDir)+axial*fyDir+lateral*fxDir)*Math.max(0,wall);
        // Turn outward surface flow along the inside of the cup.
        const nx=(x+.5-n/2)/(n*.5), ny=(y+.5-n/2)/(n*.5);
        const r=Math.hypot(nx,ny);
        if(r>.50){
          const normal=(a[k]*nx+b[k]*ny)/(r*r);
          const nearWall=Math.min(1,(r-.50)/.42);
          if(normal>0){
            const angle=nx*fyDir-ny*fxDir;
            const bend=nearWall*normal;
            a[k]-=bend*(nx-ny*angle*1.2);
            b[k]-=bend*(ny+nx*angle*1.2);
          }
        }
      }
    }else{a.set(u);b.set(v)}

    // Let the surface current coast after release while keeping it separate
    // from the pressure solve, so repeated injection cannot compound it.
    const memory=rate>0 ? .18+.32*height : .82;
    for(const k of cells){
      surfaceU[k]=memory*surfaceU[k]+(1-memory)*(a[k]-u[k]);
      surfaceV[k]=memory*surfaceV[k]+(1-memory)*(b[k]-v[k]);
      a[k]=u[k]+surfaceU[k];
      b[k]=v[k]+surfaceV[k];
    }

    // Transport shallow milk with both return currents. Its wider footprint
    // lets exposed coffee pick up colour outside the opaque foam deposit.
    const shallow=retained-this.surfaceShare;
    for(const k of cells){
      const x=k%n,y=Math.floor(k/n),rx=x-jx,ry=y-jy;
      const along=rx*fxDir+ry*fyDir,side=ry*fxDir-rx*fyDir;
      const push=forwardSpeed*1.15*rate*penetration*Math.exp(-((along-3)**2/55+side**2/10));
      const sx=Math.max(1,Math.min(n-2,x-.74*a[k]-push*fxDir));
      const sy=Math.max(1,Math.min(n-2,y-.74*b[k]-push*fyDir));
      const i=Math.floor(sx)+Math.floor(sy)*n,fx=sx%1,fy=sy%1,m=this.plume;
      const advected=(1-fy)*(m[i]*(1-fx)+m[i+1]*fx)+fy*(m[i+n]*(1-fx)+m[i+n+1]*fx);
      const diffuse=(m[k-1]+m[k+1]+m[k-n]+m[k+n])*.25;
      let input=0;
      if(rate>0){
        for(const seg of this.stream){
          const px=x+.5-n*(seg.a.x+seg.b.x)*.5,py=y+.5-n*(seg.a.y+seg.b.y)*.5;
          const axial=px*fxDir+py*fyDir,flank=py*fxDir-px*fyDir;
          input+=this.deepShare*.38*Math.exp(-(px*px+py*py)/7)
            +shallow*.46*Math.exp(-((axial+1)**2/36+flank*flank/64));
        }
        input*=rate/this.stream.length;
      }
      const local=.997*(.96*advected+.04*diffuse);
      this.nextPlume[k]=local+(1-local)*input;
    }
    [this.plume,this.nextPlume]=[this.nextPlume,this.plume];

  }
  transport(jet,needlePath){
    const {size:s,n,ink,next,a,b}=this,ratio=n/s;
    const needle=needlePath ? streamSegments({path:needlePath}).filter(segment=>segment.length>1e-6) : [];
    const needleRadius=.023;
    const jx=jet?jet.x*s:0, jy=jet?jet.y*s:0;
    const rate=jet?.rate || 0, broad=(1-(jet?.height ?? 0));
    const radius=(1-.2*this.sliding)*s*((.00135+.0009*rate)*(1-broad)+(.003+.015*Math.sqrt(rate)+.037*Math.sqrt(rate)*broad*broad)*broad*broad);
    const high=1-broad;
    if(jet && high>.01){
      const pickup=ink[Math.round(jy)*s+Math.round(jx)] || 0;
      this.carry=Math.max(this.carry*.88,pickup*.78)*high;
    }else this.carry=0;
    const stream=this.stream, weight=1/stream.length;
    const moving=stream.some(seg=>seg.length>1e-6);
    const shearRadius=.012+.026*broad;
    const tLift=Math.min(1,Math.max(0,(high-.2)/.63));
    const lift=tLift*tLift*(3-2*tLift);
    const core=.006*(.45+Math.sqrt(rate)),edge=.028*(.45+Math.sqrt(rate));
    const reach=lift>0 && moving ? 3*edge+.025 : 0;
    const depositRadius=Math.hypot(radius/s*(1-.32*this.fastCore)*this.nozzleScale,.65/s);
    const suspendedRadius=Math.hypot(2.4*radius/s,.009*high);
    const toneRadius=Math.max(3.3*radius/s,suspendedRadius);
    const margin=s*Math.max(shearRadius,toneRadius,depositRadius,reach)+1;
    const points=[stream[0].a,...stream.map(seg=>seg.b)];
    const left=s*Math.min(...points.map(p=>p.x))-margin,right=s*Math.max(...points.map(p=>p.x))+margin;
    const top=s*Math.min(...points.map(p=>p.y))-margin,bottom=s*Math.max(...points.map(p=>p.y))+margin;
    for(let y=2;y<s-2;y++){
      const span=Math.sqrt(Math.max(0,(s*.493)**2-(y+.5-s/2)**2));
      const gy=(y+.5)*ratio-.5,iy=Math.max(0,Math.min(n-2,gy|0)),fy=Math.max(0,Math.min(1,gy-iy));
      for(let x=Math.max(2,Math.ceil(s/2-span));x<Math.min(s-2,s/2+span);x++){
        const gx=(x+.5)*ratio-.5,ix=Math.max(0,Math.min(n-2,gx|0)),i=iy*n+ix,fx=Math.max(0,Math.min(1,gx-ix));
        const vx=(1-fy)*(a[i]+fx*(a[i+1]-a[i]))+fy*(a[i+n]+fx*(a[i+n+1]-a[i+n]));
        const vy=(1-fy)*(b[i]+fx*(b[i+1]-b[i]))+fy*(b[i+n]+fx*(b[i+n+1]-b[i+n]));
        let traceX=x-vx/ratio,traceY=y-vy/ratio;
        // Backtrack through each narrow wake so its stroke carries existing surface material.
        for(let j=needle.length-1;j>=0;j--){
          const seg=needle[j],ox=traceX/s-seg.a.x,oy=traceY/s-seg.a.y;
          const along=Math.max(0,Math.min(seg.length,ox*seg.ux+oy*seg.uy));
          const r2=(ox-along*seg.ux)**2+(oy-along*seg.uy)**2;
          const weight=Math.max(0,1-r2/needleRadius**2);
          const drag=weight*weight*.94*Math.min(1,.021/seg.length);
          traceX-=s*seg.dx*drag;traceY-=s*seg.dy*drag;
        }
        let dose=0,rimDose=0,bubblesDose=0,toneDose=0;
        if(rate>0 && x>=left && x<=right && y>=top && y<=bottom){
          for(let j=0;j<stream.length;j++){
            const seg=stream[j],rx=x/s-seg.a.x,ry=y/s-seg.a.y;
            const along=rx*seg.ux+ry*seg.uy,side=ry*seg.ux-rx*seg.uy;
            const side2=seg.length<1e-8 ? rx*rx+ry*ry : side*side;
            const t=(j+Math.min(1,Math.max(0,along/(seg.length||1))))*weight;
            const taper=jet.finish ? 1-.94*t : 1;
            dose+=weight*taper*footprint(along,side2,seg.length,depositRadius*taper);
            if(this.sliding>0)rimDose+=weight*footprint(along,side2,seg.length,depositRadius*2.3);
            bubblesDose+=weight*footprint(along,side2,seg.length,suspendedRadius);
            toneDose+=weight*footprint(along,side2,seg.length,toneRadius);
            const drag=(1-lift)*Math.min(1,ink[y*s+x]*2)**2*high*high*.86*footprint(along,side2,seg.length,shearRadius);
            traceX-=s*seg.dx*drag;traceY-=s*seg.dy*drag;
          }
          if(lift>0 && moving){
            // Backtrack the moving contact in reverse order, including across a crema seam.
            for(let j=stream.length-1;j>=0;j--){
              const seg=stream[j];
              if(seg.length<=1e-8)continue;
              const ox=traceX/s-seg.b.x,oy=traceY/s-seg.b.y;
              const lead=Math.max(0,Math.min(.025,stream.length*seg.length,ox*seg.ux+oy*seg.uy));
              const r2=(ox-lead*seg.ux)**2+(oy-lead*seg.uy)**2;
              if(r2>9*edge*edge)continue;
              const drag=1-(1-Math.exp(-r2/(core*core)))*(1-.75*Math.exp(-r2/(edge*edge)));
              traceX-=s*seg.dx*lift*drag;
              traceY-=s*seg.dy*lift*drag;
            }
          }
        }
        const sx=Math.min(s-2,Math.max(1,traceX)),sy=Math.min(s-2,Math.max(1,traceY));
        const ax=sx|0,ay=sy|0,k=ay*s+ax,tx=sx-ax,ty=sy-ay;
        const tone=this.crema;
        this.nextCrema[y*s+x]=(1-ty)*(tone[k]+tx*(tone[k+1]-tone[k]))+
          ty*(tone[k+s]+tx*(tone[k+s+1]-tone[k+s]));
        let c=(1-ty)*(ink[k]+tx*(ink[k+1]-ink[k]))+ty*(ink[k+s]+tx*(ink[k+s+1]-ink[k+s]));
        // Limited quadratic correction preserves thin crema seams when
        // repeated linear sampling would blur them into the milk.
        const near=k+(tx>.5?1:0)+(ty>.5?s:0);
        if(near>s && near<ink.length-s-1){
          c-=.45*(tx*(1-tx)*(ink[near-1]-2*ink[near]+ink[near+1])
                +ty*(1-ty)*(ink[near-s]-2*ink[near]+ink[near+s]));
          c=Math.max(Math.min(ink[k],ink[k+1],ink[k+s],ink[k+s+1]),
            Math.min(c,Math.max(ink[k],ink[k+1],ink[k+s],ink[k+s+1])));
        }
        const bubbles=this.suspended;
        let suspended=(1-ty)*(bubbles[k]+tx*(bubbles[k+1]-bubbles[k]))+
          ty*(bubbles[k+s]+tx*(bubbles[k+s+1]-bubbles[k+s]));
        if(rate>0){
          const index=y*s+x,peak=.34+.60*rate;
          this.nextCrema[index]+=(.87-this.nextCrema[index])*rate*broad*.12*toneDose*(1-.60*this.sweepMix);
          c*=Math.exp(-.6*rate*this.sliding*Math.max(0,rimDose-dose));
          // The moving jet also mixes foam already at its contact point.
          c*=Math.exp(-.22*rate*this.sweepMix*dose);
          const opticalDepth=dose*peak*(1+3*this.fastCore);
          // Preserve the white core when a narrower source crosses a pixel faster.
          const thick=moving ? -Math.expm1(-opticalDepth/this.nozzleScale) : opticalDepth;
          const fine=dose*Math.min(1,.24+.38*rate+.48*this.carry);
          suspended+=(1-suspended)*rate*this.deepShare*(.52-.45*high)*bubblesDose;
          c+=(1-c)*this.surfaceShare*(fine*high+thick*broad*(1-.25*this.sweepMix*(1-this.fastCore)));
        }
        const rise=suspended*.085;
        this.nextSuspended[y*s+x]=suspended-rise;
        next[y*s+x]=c+(1-c)*rise;
      }
    }
    [this.crema,this.nextCrema]=[this.nextCrema,this.crema];
    this.ink=next;this.next=ink;
    [this.suspended,this.nextSuspended]=[this.nextSuspended,this.suspended];
  }
  paint(pixels){
    const {size:s,ink,grain}=this;
    for(let i=0;i<ink.length;i++){
      const x=i%s/s-.5,y=(i/s|0)/s-.5,r=x*x+y*y;
      const c=ink[i],milk=c*c*(3-2*c),g=grain[i];
      const light=9+47*(this.crema[i]-.5)-30*r-7*x-6*y+(g-.5)*4;
      const rim=Math.max(0,(r-.221)*190);
      const gx=Math.max(0,Math.min(this.n-1.001,(x+.5)*this.n-.5));
      const gy=Math.max(0,Math.min(this.n-1.001,(y+.5)*this.n-.5));
      const j=(gy|0)*this.n+(gx|0),fx=gx%1,fy=gy%1,m=this.plume;
      const concentration=(1-fy)*(m[j]+fx*(m[j+1]-m[j]))+fy*(m[j+this.n]+fx*(m[j+this.n+1]-m[j+this.n]));
      const local=1-Math.exp(-3*concentration);
      const base=[144+48*local+light+rim+52*this.bulk,75+54*local+light+rim+70*this.bulk,40+50*local+light*.75+rim+66*this.bulk];
      const highlight=(g-.5)*3;
      pixels[i*4]=base[0]+(251-base[0])*milk+highlight;
      pixels[i*4+1]=base[1]+(232-base[1])*milk+highlight;
      pixels[i*4+2]=base[2]+(204-base[2])*milk+highlight;
      pixels[i*4+3]=255;
    }
  }
}
// Lift and thin the stream before crossing the pattern. Keep the thin stream
// steady through the foam, then taper it only as it reaches the point.
function lessonCut(progress,startY,endY,startHeight,startRate,cutRate){
  const lift=Math.min(1,progress/.18);
  const travel=Math.max(0,(progress-.18)/.82);
  const shutoff=Math.min(1,(1-travel)/.12);
  return {
    x:.5,
    y:startY+(endY-startY)*travel,
    height:startHeight+(.94-startHeight)*lift,
    rate:(startRate+(cutRate-startRate)*lift)*shutoff
  };
}
// Keep the low pour on the centreline as the foam grows, then cut across it.
const heartCutStart=5.3;
const heartCutEnd=6.29;
const demoDuration=heartCutEnd+.10;
const heartPoolRate=.83;
function demoJet(t){
  if(t<2.6)return {x:.5+.05*Math.cos(6*t),y:.5+.05*Math.sin(6*t),rate:.79,height:.96};
  if(t<2.85){
    const u=(t-2.6)/.25;
    const x=.5+.05*Math.cos(15.6),y=.5+.05*Math.sin(15.6);
    return {x:x+(.5-x)*u,y:y+(.35-y)*u,rate:.79+(heartPoolRate-.79)*u,height:.96-.91*u};
  }
  if(t<heartCutStart){
    const u=(t-2.85)/(heartCutStart-2.85);
    return {x:.5,y:.35+.15*u,rate:heartPoolRate,height:.05};
  }
  if(t<heartCutEnd){
    const progress=(t-heartCutStart)/(heartCutEnd-heartCutStart);
    const liftTime=Math.min(1,progress/.22);
    const lift=liftTime*liftTime;
    const travel=Math.max(0,(progress-.22)/.78);
    const cutRate=heartPoolRate+(.24-heartPoolRate)*lift;
    // Close the stream gently as the cut starts and faster past the foam edge.
    const taper=1-travel**1.35;
    return {x:.5,y:.5+.35*travel,height:.05+.83*lift,rate:cutRate*taper};
  }
  return null;
}
function layeredHeartJet(t){
  if(t<1.95)return {x:.5+.045*Math.cos(5*t),y:.5+.045*Math.sin(5*t),height:.94,rate:.77};
  if(t<2.2){
    const u=(t-1.95)/.25;
    const x=.5+.045*Math.cos(5*1.95),y=.5+.045*Math.sin(5*1.95);
    return {x:x+(.5-x)*u,y:y+(.40-y)*u,height:.94-(.94-0.2)*u,rate:.77};
  }
  if(t<6.1){
    const u=(t-2.2)/3.9;
    const envelope=Math.min(1,u*12,(1-u)*12);
    return {x:.5+0.06*envelope*Math.sin(2*Math.PI*6*u),y:.40+0.02*u,height:0.2,rate:.77};
  }
  if(t<6.55)return {x:.5,y:0.42,height:0.2,rate:.77};
  if(t<7.55){
    return lessonCut(t-6.55,.42,.79,.2,.77,.22);
  }
  return null;
}
// Each break lets the spout reposition behind the last petal without leaving a trail.
function tulipJet(t){
  if(t<2.35)return {x:.5+.05*Math.cos(t*5),y:.5+.05*Math.sin(t*5),height:.94,rate:.8};
  if(t<2.55)return null;
  if(t<4.1){
    const u=(t-2.55)/1.55;
    return {x:.5,y:0.48+0.075*u,height:0.09,rate:0.87};
  }
  if(t<4.34)return null;
  if(t<5.59){
    const u=(t-4.34)/1.25;
    return {x:.5,y:0.36+0.075*u,height:0.09,rate:0.8};
  }
  if(t<5.83)return null;
  if(t<6.47){
    const u=(t-5.83)/0.64;
    return {x:.5,y:0.25+0.045*u,height:0.09,rate:0.62};
  }
  if(t<7.37){
    return lessonCut((t-6.47)/.9,.295,.846,.09,.62,.34);
  }
  return null;
}
if(typeof module!=='undefined')module.exports={CupFlow,demoJet,layeredHeartJet,tulipJet};
