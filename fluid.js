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
// Depth-averaged surface flow. Velocities are measured in coarse cells per fixed step.
class CupFlow {
  constructor(n=60,size=270) {
    this.poolLoad=0;this.bulk=0;this.surfaceShare=1;this.carry=0;
    this.n=n; this.size=size;
    const grid=()=>new Float32Array(n*n);
    this.plume=grid();this.nextPlume=grid();this.u=grid(); this.v=grid(); this.a=grid(); this.b=grid();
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
  clear(){this.crema.set(this.cremaSeed);this.nextCrema.set(this.cremaSeed);this.poolLoad=0;this.bulk=0;this.surfaceShare=1;this.carry=0;for(const f of [this.plume,this.nextPlume,this.u,this.v,this.a,this.b,this.p,this.q,this.ink,this.next,this.suspended,this.nextSuspended])f.fill(0)}
  step(jet){this.solveVelocity(jet);this.transport(jet)}
  solveVelocity(jet){
    const {n,mask,u,v,a,b,div,cells}=this;
    const jx=jet?jet.x*n-.5:0,jy=jet?jet.y*n-.5:0;
    const rate=jet?.rate||0, dx=jet?.dx||0,dy=jet?.dy||0;
    const forwardSpeed=jet?.forwardSpeed ?? 1;
    const direction=jet?.heading ?? Math.PI;
    const fxDir=Math.cos(direction),fyDir=Math.sin(direction);
    const height=jet?.height ?? 0;
    // Fraction retained at the interface, with a smooth transition to penetration.
    const penetration=height*height*(3-2*height);
    const stroke=Math.min(1,Math.hypot(dx,dy));
    // Less foam stays at a moving, raised impact point than at a stationary pour.
    this.surfaceShare=(1-penetration*penetration*(.96+.03*rate))*(1-stroke*height*(2-height)*.88);
    this.bulk+=(1-this.bulk)*rate*(1-this.surfaceShare)*.003;
    // Backtrace subsurface milk on the coarse flow grid and disperse it locally.
    for(const k of cells){
      const x=k%n,y=Math.floor(k/n);
      const along=(x-jx)*fxDir+(y-jy)*fyDir,side=(y-jy)*fxDir-(x-jx)*fyDir;
      const submergedPush=forwardSpeed*1.15*rate*penetration*Math.exp(-((along-3)**2/55+side**2/10));
      const sx=Math.max(1,Math.min(n-2,x-u[k]-submergedPush*fxDir));
      const sy=Math.max(1,Math.min(n-2,y-v[k]-submergedPush*fyDir));
      const i=Math.floor(sx)+Math.floor(sy)*n,fx=sx%1,fy=sy%1,m=this.plume;
      const advected=(1-fy)*(m[i]*(1-fx)+m[i+1]*fx)+fy*(m[i+n]*(1-fx)+m[i+n+1]*fx);
      const diffuse=(m[k-1]+m[k+1]+m[k-n]+m[k+n])*.25;
      const input=rate*(1-this.surfaceShare)*.38*Math.exp(-((x-jx)**2+(y-jy)**2)/7);
      const local=.975*(.78*advected+.22*diffuse);
      this.nextPlume[k]=local+(1-local)*input;
    }
    [this.plume,this.nextPlume]=[this.nextPlume,this.plume];
    const spread=(1-height)*this.surfaceShare;
    // Sliding a stream across the surface transfers only part of its lateral speed.
    const motionCoupling=(.60-.20*rate)/(1+9.00*Math.hypot(dx,dy));
    const contactWidth=2+spread*(2+3*Math.sqrt(rate));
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
        const forward=forwardSpeed*rate*(.045+.028*spread)*Math.exp(-((along-2)**2/42+(side/contactWidth)**2));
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
      const growth=this.poolLoad/(this.poolLoad+28);
      const flankRadius=9+20*growth;
      const axialRadius=8+9*growth;
      const lateralRadius=8+4*growth;
      for(const k of cells){
        const x=k%n,y=(k/n)|0,rx=x-jx,ry=y-jy,r2=rx*rx+ry*ry;
        const fall=(2.05+4*growth)*rate*spread*Math.exp(-r2/(330+500*growth))/(r2+2.4);
        const wall=Math.min(1,(n/2-1-Math.hypot(x+.5-n/2,y+.5-n/2))/4);
        // Momentum delivered at the free surface lasts while the stream is present.
        // Keep most of it out of the persistent wake after release.
        const along=rx*fxDir+ry*fyDir,side=ry*fxDir-rx*fyDir;
        const sweep=forwardSpeed*rate*spread*(.64+1.05*growth)*Math.exp(-((along-2)**2/(68+140*growth)+(side/(contactWidth+2*growth))**2));
        // Counter-rotating return currents along the two flanks of a low pour.
        const flank=Math.sign(side), offset=Math.abs(side)-flankRadius;
        const turn=rate*spread*forwardSpeed*(.066*(1-growth)+0.045*growth)*Math.exp(-(((along-2)/axialRadius)**2+(offset/lateralRadius)**2));
        const axial=sweep-turn*offset, lateral=turn*flank*(along-2);
        a[k]=u[k]+(fall*(rx+.7*side*(-fyDir))+axial*fxDir-lateral*fyDir)*Math.max(0,wall);
        b[k]=v[k]+(fall*(ry+.7*side*fxDir)+axial*fyDir+lateral*fxDir)*Math.max(0,wall);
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

  }
  transport(jet){
    const {size:s,n,ink,next,a,b}=this,ratio=n/s;
    const jx=jet?jet.x*s:0, jy=jet?jet.y*s:0;
    const rate=jet?.rate || 0, broad=(1-(jet?.height ?? 0));
    const radius=s*((.00135+.0009*rate)*(1-broad)+(.003+.015*Math.sqrt(rate)+.037*Math.sqrt(rate)*broad*broad)*broad*broad);
    const high=1-broad;
    if(jet && high>.01){
      const pickup=ink[Math.round(jy)*s+Math.round(jx)] || 0;
      this.carry=Math.max(this.carry*.88,pickup*.78)*high;
    }else this.carry=0;
    const startX=(jet?.fromX ?? jet?.x ?? 0)*s, startY=(jet?.fromY ?? jet?.y ?? 0)*s;
    const lineX=jx-startX,lineY=jy-startY,lineLength2=lineX*lineX+lineY*lineY;
    // As the spout rises, the submerged jet entrains a narrower strip of foam.
    const shearWidth=s*(.006+.019*broad);
    const shearStrength=high*high*(.76+.12*broad);
    const margin=Math.max(radius+1,2.5*shearWidth);
    const left=Math.min(startX,jx)-margin,right=Math.max(startX,jx)+margin;
    const top=Math.min(startY,jy)-margin,bottom=Math.max(startY,jy)+margin;
    for(let y=2;y<s-2;y++){
      const span=Math.sqrt(Math.max(0,(s*.493)**2-(y+.5-s/2)**2));
      const gy=(y+.5)*ratio-.5,iy=Math.max(0,Math.min(n-2,gy|0)),fy=Math.max(0,Math.min(1,gy-iy));
      for(let x=Math.max(2,Math.ceil(s/2-span));x<Math.min(s-2,s/2+span);x++){
        const gx=(x+.5)*ratio-.5,ix=Math.max(0,Math.min(n-2,gx|0)),i=iy*n+ix,fx=Math.max(0,Math.min(1,gx-ix));
        const vx=(1-fy)*(a[i]+fx*(a[i+1]-a[i]))+fy*(a[i+n]+fx*(a[i+n+1]-a[i+n]));
        const vy=(1-fy)*(b[i]+fx*(b[i+1]-b[i]))+fy*(b[i+n]+fx*(b[i+n+1]-b[i+n]));
        let traceX=x-vx/ratio,traceY=y-vy/ratio;
        if(jet && lineLength2>0 && broad<1 && x>=left && x<=right && y>=top && y<=bottom){
          const along=Math.max(0,Math.min(1,((x-startX)*lineX+(y-startY)*lineY)/lineLength2));
          const separation2=(x-startX-along*lineX)**2+(y-startY-along*lineY)**2;
          const shear=shearStrength*Math.exp(-Math.sqrt(separation2)/shearWidth);
          traceX-=lineX*shear;traceY-=lineY*shear;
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
        if(jet && rate>0 && x>=left && x<=right && y>=top && y<=bottom){
          const t=lineLength2 ? Math.max(0,Math.min(1,((x-startX)*lineX+(y-startY)*lineY)/lineLength2)) : 1;
          const distance=Math.hypot(x-startX-t*lineX,y-startY-t*lineY);
          const localRadius=jet.finish ? radius*(1-.94*t) : radius;
          // Pixel coverage keeps a sub-pixel jet connected between simulation steps.
          const coverage=Math.min(1,2*localRadius,Math.max(0,localRadius+.5-distance));
          const fine=coverage*Math.min(1,.24+.38*rate+.48*this.carry);
          const d2=((x-jx)**2+(y-jy)**2)/(radius*radius);
          const toneIndex=y*s+x;
          this.nextCrema[toneIndex]+=(.87-this.nextCrema[toneIndex])*rate*broad*.12*Math.exp(-.18*d2);
          const thick=Math.max(0,1-d2)*(.34+.60*rate);
          suspended+=(1-suspended)*rate*(1-this.surfaceShare)*(.52-.45*high)*Math.exp(-.35*d2);
          c+=(1-c)*this.surfaceShare*(fine*(1-broad)+thick*broad);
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
      const local=this.plume[Math.floor((y+.5)*this.n)*this.n+Math.floor((x+.5)*this.n)];
      const base=[144+48*local+light+rim+52*this.bulk,75+54*local+light+rim+70*this.bulk,40+50*local+light*.75+rim+66*this.bulk];
      const highlight=(g-.5)*3;
      pixels[i*4]=base[0]+(251-base[0])*milk+highlight;
      pixels[i*4+1]=base[1]+(232-base[1])*milk+highlight;
      pixels[i*4+2]=base[2]+(204-base[2])*milk+highlight;
      pixels[i*4+3]=255;
    }
  }
}
// Every sample is a pitcher pose. Pauses break the stream between pushes.
const demoDuration=8.85;
function demoJet(t){
  if(t<2.4)return {x:.50+.065*Math.cos(t*5),y:.5+.065*Math.sin(t*5),rate:.82,height:.95};
  if(t<2.55)return null;
  if(t<5.15){
    const u=(t-2.55)/2.6;
    return {x:0.41+0.1*u,y:.5+0.13*Math.sin(10*Math.PI*u)*Math.sin(Math.PI*u)**.35,
      rate:.75,height:0.37};
  }
  if(t<5.42)return null;
  if(t<6.40)return {x:0.62-.036*(t-5.42)/.98,y:.5,rate:.77,height:.09};
  if(t<6.72)return null;
  if(t<7.72)return {x:0.79-0.015*(t-6.72),y:.5,rate:0.47,height:.14};
  if(t<8.85){
    if(t<7.89)return {x:.775+(0.878-.775)*(t-7.72)/.17,y:.5,rate:.055,height:.97};
    // Pass through both layers from the outer edge of the final bead.
    const u=(t-7.89)/.96;
    return {x:0.878-(0.878-0.115)*u,y:.5,rate:.28-.18*u,height:.96};
  }
  return null;
}
if(typeof module!=='undefined')module.exports={CupFlow,demoJet};
