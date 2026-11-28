const el=id=>document.getElementById(id);
const cup=el('cup'), ctx=cup.getContext('2d',{alpha:false});
let gpu;
try {gpu=new GPUCup(540);cup.width=cup.height=540;} catch(error){console.warn('Using CPU fluid solver',error);}
cup.dataset.renderer=gpu?'webgl2':'cpu';
const flow=gpu??new CupFlow(60,cup.width), picture=gpu?null:ctx.createImageData(flow.size,flow.size);
const tick=1/30;
let sample=true, playing=false, count=0, pointer=null;
let baseHeight=0, userRate=.70, height=0, penForce=null, manualHeight=false;
let pending=[],strokeTime=0;
const tickMs=tick*1000;
const inputBufferMs=2*tickMs;
let target=null, lastJet=null, settle=0, time=0, frame=0, stamp=0, debt=0;
const capacity=180, initialVolume=36, maxRate=26;
let volume=initialVolume, impact=0, impactPoint={x:.5,y:.5}, phase=0;
// For a tapered cup V is proportional to r³ minus the bottom radius cubed.
function surfaceScale(){return Math.cbrt(.216+.784*volume/capacity)}
const speedFactors=[.35,1,1.75];
let speedIndex=1,heading=180;
function admit(jet,dt){
  if(!jet || jet.rate<=0 || volume>=capacity)return null;
  const added=Math.min(capacity-volume,jet.rate*maxRate*dt);
  volume+=added;
  return {...jet,forwardSpeed:playing ? speedFactors[1] : speedFactors[speedIndex],heading:playing?Math.PI/2:heading*Math.PI/180,rate:added/(maxRate*dt)};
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
  ctx.restore();captureCup();el('volume').textContent=Math.round(volume)+' / '+capacity+' mL';
}
const pitcherLift=el('pitcher-lift'),pitcherTilt=el('pitcher-tilt');
const pitcherHeight=el('pitcher-height'),pitcherHeightValue=el('pitcher-height-value');
const pitcherPreview=pitcherLift.ownerSVGElement;
const pitcherTravel=pitcherPreview.querySelector('.pitcher-height-fill').height.baseVal.value;
function showPour(rate){
  pitcherTilt.style.transform='rotate('+ (rate>0 ? -12-48*rate : 0) +'deg)';
}
const recordings=new CupHistory(cup,active=>{
  cancelAnimationFrame(frame);frame=0;debt=0;
  if(!active && (playing||settle))wake();
});
let demoSession=false,archiving=false;
function pose(){
  return [Math.round(height*100),Math.round(stickRate()*100),speedIndex,heading,Math.round(volume)];
}
function captureCup(){
  if(!demoSession && volume>initialVolume)recordings.capture(pose());
}
function startCup(){
  demoSession=false;
  recordings.begin(pose());
  reset();
  recordings.first(pose());
}
const lessons={
  heart:{pour:demoJet,duration:demoDuration},
  layered:{pour:layeredHeartJet,duration:7.65},
  tulip:{pour:tulipJet,duration:7.47}
};
let activeLesson=lessons.heart;
async function replaceCup(demo){
  if(archiving || pointer!==null)return;
  archiving=true;
  try{
    if(!demoSession && volume>initialVolume){
      await recordings.archive(pose());
    }
    startCup();
    if(demo){activeLesson=demo;demoSession=true;playing=true;controls();wake()}
    el('archive-error').hidden=true;
  }catch{
    el('archive-error').textContent='历史保存失败，当前作品已保留。请检查浏览器存储空间后重试。';
    el('archive-error').hidden=false;
  }finally{archiving=false}
}
function controls(){
  pitcherHeight.setAttribute('aria-disabled',playing);
  showPour(target||playing ? lastJet?.rate??0 : 0);
  displayHeight(playing ? (lastJet?.height ?? 0) : height);
  const rate=demoSession ? (playing ? lastJet?.rate??0 : 0) : stickRate();
  displayFlow(rate);
  el('milk-value').textContent=Math.round((demoSession?rate:userRate)*100)+'%';
  el('demo').textContent=playing?'停止示范':'▷　看示范';
}
function reset(){
  cancelAnimationFrame(frame);frame=0;pointer=null;pending=[];target=lastJet=null;
  playing=sample=false;time=debt=settle=count=0;penForce=null;manualHeight=false;height=stickHeight();volume=initialVolume;impact=phase=0;flow.clear();paint();controls();
}
function wake(){if(!frame){stamp=performance.now();frame=requestAnimationFrame(loop)}}
function step(path=null,portion=1,finish=false){
  let jet=null;
  if(playing){
    jet=activeLesson.pour(time);
    if(jet){
      const start=lastJet??jet;
      jet.path=Array.from({length:5},(_,i)=>({
        x:start.x+(jet.x-start.x)*i/4,
        y:start.y+(jet.y-start.y)*i/4
      }));
    }
    time+=tick;
    displayHeight(jet?.height ?? 0);
    if(time>=activeLesson.duration){playing=false;lastJet=null;settle=48;controls()}
  }else if(target){

    if(stickY!==0 || penForce===null || manualHeight)height=stickHeight();
    else height+=(baseHeight+(1-baseHeight)*(1-penForce)-height)*.48;
    const end=path[path.length-1];
    jet={...end,path,rate:stickRate()*portion,height,finish};
  }
  jet=admit(jet,tick);
  if(playing){
    const rate=jet?.rate??0;
    displayFlow(rate);
    el('milk-value').textContent=Math.round(rate*100)+'%';
  }
  if(jet){impactPoint=jet;if(!playing)displayHeight(jet.height)}
  impact+=((jet?jet.height*Math.sqrt(jet.rate):0)-impact)*.22;
  phase=(phase+tick*2)%1;
  if(jet){
    const continuous=lastJet;
    jet.fromX=jet.path?.[0].x ?? lastJet?.x ?? jet.x;jet.fromY=jet.path?.[0].y ?? lastJet?.y ?? jet.y;
    jet.dx=continuous?Math.max(-2,Math.min(2,(jet.x-lastJet.x)*(flow.n??60))):0;
    jet.dy=continuous?Math.max(-2,Math.min(2,(jet.y-lastJet.y)*(flow.n??60))):0;
  }
  showPour(jet?.rate??0);
  flow.step(jet);lastJet=jet;
  if(!playing&&!target)settle=Math.max(0,settle-1);
}
function loop(now){
  debt=Math.min(debt+(now-stamp)/1000,2*tick);stamp=now;
  if(!playing && !target && !settle){
    debt=0;
    frame=0;
    return;
  }
  let changed=false;
  if(target){
    // Let coalesced input arrive before consuming its time interval.
    const until=now-inputBufferMs;
    for(let i=0;i<4 && strokeTime+tickMs<=until;i++){
      step(takePath(strokeTime+tickMs));
      changed=true;
    }
    debt=0;
  }else while(debt>=tick){step();debt-=tick;changed=true}
  if(changed)paint();
  frame=(playing||target||settle)?requestAnimationFrame(loop):0;
}
function point(e){
  const r=cup.getBoundingClientRect();
  return {x:(e.clientX-r.left)/r.width-.5,y:(e.clientY-r.top)/r.height-.5};
}
function surfacePoint(p){
  const x=p.x/surfaceScale(),y=p.y/surfaceScale();
  const scale=Math.min(1,.455/Math.max(.001,Math.hypot(x,y)));
  return {x:.5+x*scale,y:.5+y*scale};
}
cup.onpointerdown=e=>{
  if(archiving || pointer!==null || (volume>=capacity&&!playing))return;
  if(sample||playing||demoSession)startCup();
  pointer=e.pointerId;cup.setPointerCapture(pointer);
  target=point(e);strokeTime=eventTime(e);pending=[{...target,t:strokeTime}];
  recordings.startStroke();readPen(e);lastJet=null;count++;controls();wake();
};
function eventTime(e){
  return e.timeStamp>1e12 ? e.timeStamp-performance.timeOrigin : e.timeStamp;
}
function recordPoint(e){
  const t=eventTime(e),prev=pending[pending.length-1];
  if(t<prev.t)return;
  target=point(e);
  const sample={...target,t};
  if(t===prev.t)pending[pending.length-1]=sample;
  else pending.push(sample);
}
function sampleAt(t){
  while(pending.length>1 && pending[1].t<=t)pending.shift();
  const a=pending[0],b=pending[1];
  if(!b || t<=a.t)return {x:a.x,y:a.y};
  const f=(t-a.t)/(b.t-a.t);
  return {x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y)};
}
function takePath(endTime){
  const path=[];
  for(let i=0;i<=4;i++)path.push(sampleAt(strokeTime+(endTime-strokeTime)*i/4));
  strokeTime=endTime;
  return path.map(surfacePoint);
}
cup.onpointermove=e=>{
  if(pointer!==e.pointerId)return;
  for(const sample of e.getCoalescedEvents?.() ?? [])recordPoint(sample);
  recordPoint(e);readPen(e);
};
function release(e){
  if(pointer!==e.pointerId)return;
  if(e.type==='pointerup'){
    recordPoint(e);
    const end=eventTime(e);
    // Bound recovery after a backgrounded tab; keep the final touch samples.
    strokeTime=Math.max(strokeTime,end-8*tickMs);
    while(strokeTime<end-.001){
      const next=Math.min(end,strokeTime+tickMs),portion=(next-strokeTime)/tickMs;
      step(takePath(next),portion,height>.45 && next===end);
    }
    paint();
  }
  recordings.endStroke();pending=[];target=null;pointer=null;penForce=null;manualHeight=false;height=stickHeight();controls();settle=48;wake();
}
cup.onpointerup=cup.onpointercancel=cup.onlostpointercapture=release;
const pourPad=el('pour-pad'),flowInput=el('milk-rate');
const stickRadius=parseFloat(getComputedStyle(pourPad).getPropertyValue('--stick-travel'));
let padGesture=null;
let stickX=0,stickY=0;
const stickKeys=new Set();
const arrowKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
function stickHeight(){
  return baseHeight+stickY*(stickY>0?1-baseHeight:baseHeight);
}
function stickRate(){
  return userRate-stickX*(stickX>0?userRate:1-userRate);
}
function readPen(event){
  penForce=event.pointerType==='pen' ? Math.max(0,Math.min(1,(event.pressure-.12)/.20)) : null;
}
function displayHeight(value){
  // At zero, the bottom of the upright pitcher meets the end of the SVG track.
  pitcherLift.style.transform='translateY('+(19.8-pitcherTravel*value)+'px)';
  const percent=Math.round(value*100);
  el('amount').textContent=percent+'%';
  pitcherHeight.style.setProperty('--height-fill',value);
  pitcherHeightValue.textContent=percent+'%';
  if(!demoSession)recordings.settings([percent,...pose().slice(1)]);
}
function setBaseHeight(value){
  baseHeight=Math.max(0,Math.min(100,value))/100;
  pitcherHeight.setAttribute('aria-valuenow',Math.round(baseHeight*100));
  height=stickHeight();
  manualHeight=pointer!==null;
  if(!playing)displayHeight(height);
}
let pitcherDrag=null;
pitcherHeight.onpointerdown=e=>{
  if(playing || pitcherDrag || e.button!==0)return;
  const scale=pitcherPreview.getScreenCTM()?.d;
  if(!scale)return;
  pitcherDrag={id:e.pointerId,y:e.clientY,travel:pitcherTravel*scale};
  pitcherHeight.setPointerCapture(e.pointerId);
};
function movePitcher(e){
  if(playing || pitcherDrag?.id!==e.pointerId)return;
  const delta=pitcherDrag.y-e.clientY;
  pitcherDrag.y=e.clientY;
  if(delta)setBaseHeight((baseHeight+delta/pitcherDrag.travel)*100);
}
function endPitcherDrag(e){
  if(pitcherDrag?.id===e.pointerId)pitcherDrag=null;
}
pitcherHeight.onpointermove=movePitcher;
pitcherHeight.onpointerup=e=>{movePitcher(e);endPitcherDrag(e)};
pitcherHeight.onpointercancel=pitcherHeight.onlostpointercapture=endPitcherDrag;
pitcherHeight.onkeydown=e=>{
  if(playing)return;
  const value=baseHeight*100;
  switch(e.key){
    case 'ArrowUp':case 'ArrowRight':setBaseHeight(value+5);break;
    case 'ArrowDown':case 'ArrowLeft':setBaseHeight(value-5);break;
    case 'Home':setBaseHeight(0);break;
    case 'End':setBaseHeight(100);break;
    default:return;
  }
  e.preventDefault();
};
pourPad.onpointerdown=e=>{
  if(padGesture || e.button!==0)return;
  e.preventDefault();
  stickKeys.clear();
  padGesture={id:e.pointerId,x:e.clientX,y:e.clientY};
  pourPad.setPointerCapture(e.pointerId);
  pourPad.classList.add('active');
  setStick(0,0);
};
function setStick(x,y){
  const distance=Math.hypot(x,y);
  const visualScale=stickRadius/Math.max(stickRadius,distance);
  pourPad.style.setProperty('--stick-x',x*visualScale+'px');
  pourPad.style.setProperty('--stick-y',-y*visualScale+'px');

  // Keep the thumb on a circle, but let both controls reach full travel at a diagonal.
  const reach=Math.min(1,distance/stickRadius);
  const axisLimit=.9*Math.max(Math.abs(x),Math.abs(y)) || 1;
  stickX=reach*Math.max(-1,Math.min(1,x/axisLimit));
  stickY=reach*Math.max(-1,Math.min(1,y/axisLimit));
  if(playing)return;
  height=stickHeight();
  displayHeight(height);
  displayFlow(stickRate());
}
function movePad(e){
  if(padGesture?.id!==e.pointerId)return;
  setStick(e.clientX-padGesture.x,padGesture.y-e.clientY);
}
pourPad.onpointermove=movePad;
function endPad(e){
  if(padGesture?.id!==e.pointerId)return;
  padGesture=null;
  pourPad.classList.remove('active');
  setStick(0,0);
}
pourPad.onpointerup=pourPad.onpointercancel=pourPad.onlostpointercapture=endPad;
function updateStickKeys(){
  pourPad.classList.toggle('active',stickKeys.size>0);
  const x=Number(stickKeys.has('ArrowRight'))-Number(stickKeys.has('ArrowLeft'));
  const y=Number(stickKeys.has('ArrowUp'))-Number(stickKeys.has('ArrowDown'));
  setStick(x*stickRadius,y*stickRadius);
}
pourPad.onkeydown=pourPad.onkeyup=e=>{
  if(padGesture || !arrowKeys.includes(e.key))return;
  e.preventDefault();
  if(e.type==='keydown')stickKeys.add(e.key);
  else stickKeys.delete(e.key);
  updateStickKeys();
};
pourPad.onblur=()=>{
  if(!stickKeys.size)return;
  stickKeys.clear();
  updateStickKeys();
};
el('speed').onclick=()=>{
  speedIndex=(speedIndex+1)%3;recordings.settings(pose());
  el('speed-value').textContent=['慢','中','快'][speedIndex];
};
el('heading').onclick=()=>{
  heading=(heading+90)%360;recordings.settings(pose());
  const index=heading/90;
  el('heading').textContent=['→','↓','←','↑'][index];
  el('heading').setAttribute('aria-label','壶嘴朝向：向'+['右','下','左','上'][index]);
};
function setFlow(value){
  userRate=Math.max(0,Math.min(100,value))/100;
  flowInput.value=Math.round(userRate*100);
  if(!playing){
    el('milk-value').textContent=flowInput.value+'%';
    displayFlow(stickRate());
  }
}
function displayFlow(rate){
  el('pad-flow').textContent=Math.round(rate*100)+'%';
}
flowInput.oninput=()=>{
  setFlow(flowInput.valueAsNumber);
  if(!demoSession)recordings.settings(pose());
};
let openAdjust=null;
function closeAdjust(){
  if(!openAdjust)return;
  openAdjust.setAttribute('aria-expanded','false');
  el(openAdjust.getAttribute('aria-controls')).hidden=true;
  openAdjust=null;
}
function showAdjust(button){
  closeAdjust();
  openAdjust=button;
  button.setAttribute('aria-expanded','true');
  el(button.getAttribute('aria-controls')).hidden=false;
}
function setupAdjust(button,input){
  let gesture=null;
  button.onpointerdown=e=>{
    if(gesture || e.button!==0)return;
    gesture={id:e.pointerId,y:e.clientY,value:input.valueAsNumber,drag:false,wasOpen:openAdjust===button};
    button.setPointerCapture(e.pointerId);
    showAdjust(button);
  };
  button.onpointermove=e=>{
    if(gesture?.id!==e.pointerId)return;
    const delta=gesture.y-e.clientY;
    if(!gesture.drag && Math.abs(delta)<4)return;
    gesture.drag=true;
    input.value=Math.round(gesture.value+100*delta/input.getBoundingClientRect().height);
    input.dispatchEvent(new Event('input'));
  };
  button.onpointerup=e=>{
    if(gesture?.id!==e.pointerId)return;
    if(gesture.drag || gesture.wasOpen)closeAdjust();
    gesture=null;
  };
  button.onpointercancel=button.onlostpointercapture=()=>{
    if(gesture){gesture=null;closeAdjust()}
  };
  button.onclick=e=>{
    if(e.detail===0){
      if(openAdjust===button)closeAdjust();
      else{showAdjust(button);input.focus()}
    }
  };
  input.onpointerup=()=>{closeAdjust();button.focus()};
}
setupAdjust(el('flow-button'),el('milk-rate'));
document.addEventListener('pointerdown',e=>{
  if(openAdjust && !openAdjust.parentElement.contains(e.target))closeAdjust();
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && openAdjust){openAdjust.focus();closeAdjust()}
});
el('reset').onclick=()=>replaceCup(false);
el('demo').onclick=()=>{
  if(playing){playing=false;settle=20;controls();return}
  el('lessons').showModal();
};
el('lessons-close').onclick=()=>el('lessons').close();
for(const button of el('lessons').querySelectorAll('[data-lesson]'))button.onclick=()=>{
  el('lessons').close();
  replaceCup(lessons[button.dataset.lesson]);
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
el('replay-open').onclick=()=>{
  if(recordings.active){recordings.stop();return}
  if(!archiving && pointer===null && !demoSession && volume>initialVolume)recordings.replay(pose());
};
startCup();
