const el=id=>document.getElementById(id);
const cup=el('cup'), ctx=cup.getContext('2d',{alpha:false});
let gpu;
try {gpu=new GPUCup(540);cup.width=cup.height=540;} catch(error){console.warn('Using CPU fluid solver',error);}
cup.dataset.renderer=gpu?'webgl2':'cpu';
const flow=gpu??new CupFlow(60,cup.width), picture=gpu?null:ctx.createImageData(flow.size,flow.size);
const tick=1/30;
let sample=true, playing=false, count=0, pointer=null;
let baseHeight=0, userRate=.70, liftHeld=false, height=0, penForce=null;
const fullLiftMs=500;
let liftStart=0, liftStartHeight=0;
let target=null, nozzle=null, lastJet=null, settle=0, time=0, frame=0, stamp=0, debt=0;
const capacity=180, initialVolume=36, maxRate=26;
let volume=initialVolume, impact=0, impactPoint={x:.5,y:.5}, phase=0;
// For a tapered cup V is proportional to r³ minus the bottom radius cubed.
function surfaceScale(){return Math.cbrt(.216+.784*volume/capacity)}
const speedFactors=[.35,1,1.75];
function admit(jet,dt){
  if(!jet || jet.rate<=0 || volume>=capacity)return null;
  const added=Math.min(capacity-volume,jet.rate*maxRate*dt);
  volume+=added;
  return {...jet,forwardSpeed:playing ? .35 : speedFactors[el('speed').valueAsNumber],heading:playing?Math.PI:Number(el('heading').value)*Math.PI/180,rate:added/(maxRate*dt)};
}
const layer=document.createElement('canvas');layer.width=layer.height=cup.width;
const layerCtx=layer.getContext('2d');
function paint(){
  if(gpu)gpu.render();else{flow.paint(picture.data);layerCtx.putImageData(picture,0,0)}
  const size=cup.width, mid=size/2, radius=mid*surfaceScale();
  const wall=ctx.createRadialGradient(mid,mid,radius*.95,mid,mid,mid);
  wall.addColorStop(0,'#765749');wall.addColorStop(.45,'#baa294');wall.addColorStop(1,'#e6d9ce');
  ctx.fillStyle=wall;ctx.fillRect(0,0,size,size);ctx.save();
  ctx.beginPath();ctx.arc(mid,mid,radius,0,2*Math.PI);ctx.clip();
  ctx.drawImage(gpu?gpu.canvas:layer,mid-radius,mid-radius,2*radius,2*radius);
  if(impact>.015){
    const x=mid+(impactPoint.x-.5)*2*radius,y=mid+(impactPoint.y-.5)*2*radius;
    const r=radius*(.029+.019*impact);
    const dent=ctx.createRadialGradient(x,y,0,x,y,r);
    dent.addColorStop(0,'rgba(59,31,18,'+.42*impact+')');
    dent.addColorStop(.58,'rgba(255,224,177,'+.21*impact+')');
    dent.addColorStop(1,'rgba(255,224,177,0)');
    ctx.fillStyle=dent;ctx.fillRect(x-r,y-r,2*r,2*r);
    ctx.strokeStyle='rgba(255,226,180,'+.13*impact*(1-phase)+')';
    ctx.beginPath();ctx.arc(x,y,r*(1+2*phase),0,2*Math.PI);ctx.stroke();
  }
  if(playing && lastJet){
    const x=mid+(lastJet.x-.5)*2*radius,y=mid+(lastJet.y-.5)*2*radius;
    ctx.beginPath();ctx.arc(x,y,Math.max(4,.032*radius),0,2*Math.PI);
    ctx.lineWidth=2;ctx.strokeStyle='#654533';ctx.stroke();
    ctx.lineWidth=1;ctx.strokeStyle='#fff0db';ctx.stroke();
  }
  ctx.restore();el('volume').textContent=Math.round(volume)+' / '+capacity+' mL';
  if(volume>=capacity)el('state').textContent='已满杯';
}
const pitcherLift=el('pitcher-lift'),pitcherTilt=el('pitcher-tilt');
function showPour(rate){
  pitcherTilt.style.transform='rotate('+ (rate>0 ? -12-48*rate : 0) +'deg)';
}
function controls(){
  showPour(target||playing ? lastJet?.rate??0 : 0);
  el('count').textContent=sample?'示范成品':playing?'手法演示':'已倒奶 '+count+' 次';
  el('state').textContent=volume>=capacity?'已满杯':playing?'正在演示':height>.5?'细流收线':'低壶铺花';
  displayHeight(playing ? (lastJet?.height ?? 0) : height);
  el('demo').textContent=playing?'停止示范':'▷　看示范';
  el('hint').textContent=sample?'按住杯面倒奶，收尾时按住下方「抬壶」。':playing?'低壶轻摆铺底，断流后推入两层，最后抬壶向左收线。':'按住杯面铺花，另一指按住「抬壶」逐渐升高，再划过花心收线。';
}
function reset(){
  cancelAnimationFrame(frame);frame=0;pointer=null;target=nozzle=lastJet=null;
  playing=sample=false;time=debt=settle=count=0;penForce=null;height=liftHeld?liftHeight():baseHeight;volume=initialVolume;impact=phase=0;flow.clear();paint();controls();
}
function wake(){if(!frame){stamp=performance.now();frame=requestAnimationFrame(loop)}}
function step(){
  let jet=null;
  if(playing){
    jet=demoJet(time);time+=tick;
    displayHeight(jet?.height ?? 0);
    el('state').textContent=time<2.55?'融合':time<5.15?'摆壶铺翼':!jet?'断流移位':time<7.72?'短推叠层':'抬壶穿心';
    if(time>=demoDuration){playing=false;lastJet=null;settle=48;controls()}
  }else if(target){
    nozzle.x+=.68*(target.x-nozzle.x);nozzle.y+=.68*(target.y-nozzle.y);
    const intended=liftHeld ? 1 : penForce===null ? baseHeight : baseHeight+(1-baseHeight)*(1-penForce);
    height=liftHeld?liftHeight():height+(intended-height)*.48;
    displayHeight(height);
    jet={...nozzle,rate:userRate,height};
  }
  jet=admit(jet,tick);
  if(jet){impactPoint=jet;if(!playing)displayHeight(jet.height)}
  impact+=((jet?jet.height*Math.sqrt(jet.rate):0)-impact)*.22;
  phase=(phase+tick*2)%1;
  if(jet){
    const continuous=lastJet;
    jet.fromX=lastJet?.x ?? jet.x;jet.fromY=lastJet?.y ?? jet.y;
    jet.dx=continuous?Math.max(-2,Math.min(2,(jet.x-lastJet.x)*(flow.n??60))):0;
    jet.dy=continuous?Math.max(-2,Math.min(2,(jet.y-lastJet.y)*(flow.n??60))):0;
  }
  showPour(jet?.rate??0);
  flow.step(jet);lastJet=jet;
  if(!playing&&!target)settle=Math.max(0,settle-1);
}
function loop(now){
  debt=Math.min(debt+(now-stamp)/1000,2*tick);stamp=now;
  if(liftHeld && !playing){height=liftHeight(now);displayHeight(height)}
  if(!playing && !target && !settle){
    debt=0;
    frame=liftHeld && height<1 ? requestAnimationFrame(loop) : 0;
    return;
  }
  let changed=false;
  while(debt>=tick){step();debt-=tick;changed=true}
  if(changed)paint();
  frame=(playing||target||settle||(liftHeld&&height<1))?requestAnimationFrame(loop):0;
}
function point(e){
  const r=cup.getBoundingClientRect();
  let x=((e.clientX-r.left)/r.width-.5)/surfaceScale(),y=((e.clientY-r.top)/r.height-.5)/surfaceScale();
  const scale=Math.min(1,.455/Math.max(.001,Math.hypot(x,y)));
  return {x:.5+x*scale,y:.5+y*scale};
}
cup.onpointerdown=e=>{
  if(pointer!==null || (volume>=capacity&&!playing))return;
  if(sample||playing)reset();
  pointer=e.pointerId;cup.setPointerCapture(pointer);target=point(e);nozzle={...target};
  readPen(e);lastJet=null;count++;step();paint();controls();wake();
};
cup.onpointermove=e=>{if(pointer===e.pointerId){target=point(e);readPen(e)}};
function release(e){
  if(pointer!==e.pointerId)return;
  if(e.type==='pointerup' && lastJet && lastJet.height>.45){
    const end=point(e);
    // Consume the last touch sample so lifting on a quick cut does not leave a gap.
    if(Math.hypot(end.x-lastJet.x,end.y-lastJet.y)>.001){
      flow.step(admit({...end,fromX:lastJet.x,fromY:lastJet.y,rate:userRate,height,finish:true},tick));
      paint();
    }
  }
  target=nozzle=null;pointer=null;penForce=null;height=liftHeld?liftHeight():baseHeight;controls();settle=48;wake();
}
cup.onpointerup=cup.onpointercancel=cup.onlostpointercapture=release;
const pressure=el('pressure');
function readPen(event){
  penForce=event.pointerType==='pen' ? Math.max(0,Math.min(1,(event.pressure-.12)/.20)) : null;
}
function displayHeight(value){
  pitcherLift.style.transform='translateY('+(-15*value)+'px)';
  el('amount').textContent=Math.round(value*100)+'%';
  el('force').value=value*100;
  el('pressure-mode').textContent=penForce!==null?'笔压控高':'壶嘴高度';
  el('state').textContent=volume>=capacity?'已满杯':playing?'正在演示':value>.5?'细流收线':'低壶铺花';
}
function liftHeight(now=performance.now()){
  return Math.min(1,liftStartHeight+Math.max(0,now-liftStart)/fullLiftMs);
}
function setLift(value){
  if(value===liftHeld)return;
  if(value){liftStart=performance.now();liftStartHeight=height}
  liftHeld=value;
  pressure.classList.toggle('active',value);
  if(value)wake();
  else if(!target && !playing){height=baseHeight;displayHeight(height)}
}
pressure.onpointerdown=event=>{
  event.preventDefault();
  pressure.setPointerCapture(event.pointerId);
  setLift(true);
};
pressure.onpointerup=pressure.onpointercancel=pressure.onlostpointercapture=()=>setLift(false);
pressure.onkeydown=event=>{if(event.code==='Space'){event.preventDefault();setLift(true)}};
window.addEventListener('keyup',event=>{if(event.code==='Space')setLift(false)});
window.addEventListener('blur',()=>setLift(false));
el('base-height').oninput=event=>{
  baseHeight=Number(event.target.value)/100;
  el('base-value').textContent=event.target.value+'%';
  if(!playing && !target && !liftHeld){height=baseHeight;displayHeight(height)}
};
el('speed').oninput=event=>{
  const label=['慢','中','快'][event.target.valueAsNumber];
  el('speed-value').textContent=label;
  event.target.setAttribute('aria-valuetext',label);
};
el('milk-rate').oninput=event=>{
  userRate=Number(event.target.value)/100;
  el('milk-value').textContent=event.target.value+'%';
};
el('reset').onclick=reset;
el('demo').onclick=()=>{
  if(playing){playing=false;settle=20;controls();return}
  reset();playing=true;controls();wake();
};
el('save').onclick=()=>{
  const out=document.createElement('canvas');out.width=out.height=880;
  const g=out.getContext('2d');g.fillStyle='#242527';g.fillRect(0,0,880,880);
  g.fillStyle='#e3cec2';g.beginPath();g.roundRect(406,695,68,130,28);g.fill();
  g.beginPath();g.arc(440,418,370,0,2*Math.PI);g.fill();
  g.beginPath();g.arc(440,418,346,0,2*Math.PI);g.clip();g.drawImage(cup,94,72,692,692);
  el('photo').src=out.toDataURL();el('card').showModal();
};
el('close').onclick=()=>el('card').close();
reset();
