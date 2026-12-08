const el=id=>document.getElementById(id);
function trackFeature(event,data){
  if(location.hostname!=='latte.wxa.net.cn')return;
  try{window.umami?.track(event,data)?.catch(()=>{})}catch{}
}
// Chromium fires beforeinstallprompt when it can install, and appinstalled when
// install finishes. iOS never fires those; a home-screen launch is only
// pwa_standalone_open. That open is once per tab session. visit is first the
// first time this browser records a standalone launch, then return.
function installedDisplay(){
  for(const mode of ['standalone','fullscreen','minimal-ui','window-controls-overlay']){
    if(matchMedia('(display-mode: '+mode+')').matches)return mode;
  }
  if(navigator.standalone)return 'ios';
  return '';
}
// A dismiss (or a Chromium install dialog the person closes) stays quiet for
// 7 days. An already-installed launch never shows the guide. During the quiet
// period, beforeinstallprompt is left alone so the browser's own Install
// control can stay.
const installDismissKey='latte-studio-install-dismissed';
const installQuietMs=7*24*60*60*1000;
let deferredInstall=null,installGuidePath='';
function installDismissed(){
  try{
    const at=Number(localStorage.getItem(installDismissKey));
    return Number.isFinite(at) && Date.now()-at<installQuietMs;
  }catch{return false}
}
function rememberInstallDismiss(){
  try{localStorage.setItem(installDismissKey,String(Date.now()))}catch{}
}
function iosHomeScreenBrowser(){
  const ua=navigator.userAgent||'';
  if(/FBAN|FBAV|FB_IAB|FBIOS|Instagram|MicroMessenger|Line\/|Twitter|Snapchat/i.test(ua))return false;
  if(/iPad|iPhone|iPod/.test(ua))return true;
  return navigator.platform==='MacIntel' && navigator.maxTouchPoints>1;
}
function paintInstallGuide(){
  const ios=installGuidePath==='ios';
  el('install-guide-title').textContent=translate(ios?'installIosTitle':'installTitle');
  el('install-guide-body').textContent=translate(ios?'installIosBody':'installBody');
  const action=el('install-guide-go');
  action.hidden=ios;
  action.textContent=translate('installAction');
  el('install-guide-dismiss').textContent=translate('installLater');
}
function layoutInstallGuide(){
  const guide=el('install-guide');
  if(!guide||guide.hidden||!studio)return;
  const side=matchMedia('(min-width:980px)').matches;
  if(side){
    studio.classList.remove('install-guide-open');
    studio.style.removeProperty('--install-guide-space');
    studio.style.removeProperty('--install-cup-cap');
    return;
  }
  studio.style.removeProperty('--install-cup-cap');
  studio.classList.add('install-guide-open');
  const blockers=[el('cup'),el('finish-button'),el('pour-pad'),el('flow-button'),el('speed')];
  for(let pass=0;pass<3;pass++){
    studio.style.setProperty('--install-guide-space',Math.ceil(guide.getBoundingClientRect().height+8)+'px');
    const banner=guide.getBoundingClientRect();
    let overflow=0;
    for(const node of blockers){
      if(!node||node.hidden)continue;
      const box=node.getBoundingClientRect();
      if(box.width===0||box.height===0)continue;
      overflow=Math.max(overflow,box.bottom-banner.top+8);
    }
    if(overflow<=1)break;
    const cap=Math.max(220,Math.round(el('cup').getBoundingClientRect().width-overflow));
    if(studio.style.getPropertyValue('--install-cup-cap')===cap+'px')break;
    studio.style.setProperty('--install-cup-cap',cap+'px');
  }
}
function hideInstallGuide(){
  const guide=el('install-guide');
  if(guide)guide.hidden=true;
  studio?.classList.remove('install-guide-open');
  studio?.style.removeProperty('--install-guide-space');
  studio?.style.removeProperty('--install-cup-cap');
  installGuidePath='';
  syncShortcutIntro();
}
function showInstallGuide(path){
  if(installedDisplay()||installDismissed())return;
  const guide=el('install-guide');
  if(!guide)return;
  const already=installGuidePath===path && !guide.hidden;
  installGuidePath=path;
  paintInstallGuide();
  guide.hidden=false;
  layoutInstallGuide();
  if(!already)trackFeature('pwa_install_banner_shown',{path});
  syncShortcutIntro();
}
function dismissInstallGuide(){
  const path=installGuidePath;
  if(!path)return;
  trackFeature('pwa_install_banner_dismissed',{path});
  rememberInstallDismiss();
  deferredInstall=null;
  hideInstallGuide();
}
function maybeShowIosInstallGuide(){
  if(installGuidePath||deferredInstall||installedDisplay()||installDismissed())return;
  if(iosHomeScreenBrowser())showInstallGuide('ios');
}
function trackInstallFunnel(){
  window.addEventListener('beforeinstallprompt',event=>{
    trackFeature('pwa_install_available');
    if(installedDisplay()||installDismissed())return;
    event.preventDefault();
    deferredInstall=event;
    showInstallGuide('chromium');
  });
  window.addEventListener('appinstalled',()=>{
    trackFeature('pwa_installed');
    deferredInstall=null;
    hideInstallGuide();
  });
  const mode=installedDisplay();
  if(!mode)return;
  try{
    if(sessionStorage.getItem('latte-studio-pwa-session'))return;
    sessionStorage.setItem('latte-studio-pwa-session','1');
  }catch{}
  let visit='unknown';
  try{
    visit=localStorage.getItem('latte-studio-pwa-opened')?'return':'first';
    if(visit==='first')localStorage.setItem('latte-studio-pwa-opened','1');
  }catch{}
  trackFeature('pwa_standalone_open',{visit,mode});
}
trackInstallFunnel();
const cup=el('cup'), ctx=cup.getContext('2d',{alpha:false});
const studio=cup.closest('main'),needleTool=el('needle-tool');
let needleActive=false;
let gpu;
try {gpu=new GPUCup(540);cup.width=cup.height=540;} catch(error){console.warn('Using CPU fluid solver',error);}
cup.dataset.renderer=gpu?'webgl2':'cpu';
const flow=gpu??new CupFlow(60,cup.width), picture=gpu?null:ctx.createImageData(flow.size,flow.size);
const tick=1/30;
let sample=true, playing=false, count=0, pointer=null;
let baseHeight=0, userRate=.70, height=0, penForce=null, manualHeight=false;
const modeKey='latte-studio-control-mode';
let beginnerMode=true;
try{beginnerMode=localStorage.getItem(modeKey)!=='advanced'}catch{}
let finishStarted=null,finishProgress=0,finishPointer=null;
const finishDurationKey='latte-studio-finish-duration';
const finishDurationInput=el('finish-duration');
const nozzleWidthKey='latte-studio-nozzle-width';
const nozzleWidthInput=el('nozzle-width');
try{
  const saved=localStorage.getItem(finishDurationKey);
  if(saved!==null && Number.isFinite(Number(saved)))finishDurationInput.value=saved;
  const savedWidth=localStorage.getItem(nozzleWidthKey);
  if(savedWidth!==null && Number.isFinite(Number(savedWidth)))nozzleWidthInput.value=savedWidth;
}catch{}
let finishDuration=finishDurationInput.valueAsNumber;
let pending=[],strokeTime=0;
const tickMs=tick*1000;
const inputBufferMs=2*tickMs;
let target=null, lastJet=null, settle=0, time=0, frame=0, stamp=0, debt=0;
const cupProfiles={
  180:{bottomRadius:.60,espresso:20},
  300:{bottomRadius:.62,espresso:30}
};
const cupSizeKey='latte-studio-cup-size';
const maxRate=26;
let capacity=180;
try{if(localStorage.getItem(cupSizeKey)==='300')capacity=300}catch{}
let volume=cupProfiles[capacity].espresso, impact=0, impactPoint={x:.5,y:.5}, phase=0;
// For a tapered cup V is proportional to r³ minus the bottom radius cubed.
function surfaceScale(){
  const bottom=cupProfiles[capacity].bottomRadius**3;
  return Math.cbrt(bottom+(1-bottom)*volume/capacity);
}
function displayVolume(value,size){
  el('volume').textContent=Math.round(value)+' / '+size+' mL';
}
const forwardSpeedPresets=[
  {label:'slow',factor:.48},
  {label:'medium',factor:1.25},
  {label:'fast',factor:2.16},
  {label:'veryFast',factor:3.25}
];
let speedIndex=1,heading=180;
const headingControl=el('heading');
function admit(jet,dt){
  if(!jet || jet.rate<=0 || volume>=capacity)return null;
  const added=Math.min(capacity-volume,jet.rate*maxRate*dt);
  const firstPour=!demoSession && volume===cupProfiles[capacity].espresso && added>0;
  volume+=added;
  if(firstPour)trackFeature('pour_started',{mode:beginnerMode?'beginner':'advanced',cup_ml:capacity});
  const forwardSpeed=playing ? activeLesson.forwardSpeed ?? forwardSpeedPresets[1].factor : forwardSpeedPresets[speedIndex].factor;
  return {...jet,nozzleWidth:nozzleWidthInput.valueAsNumber/100,forwardSpeed,heading:heading*Math.PI/180,rate:added/(maxRate*dt)};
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
  ctx.restore();captureCup();displayVolume(volume,capacity);
}
const pitcherLift=el('pitcher-lift'),pitcherTilt=el('pitcher-tilt');
const pitcherHeight=el('pitcher-height'),pitcherHeightValue=el('pitcher-height-value');
const pitcherFlowValue=el('pitcher-flow-value');
const pitcherPreview=pitcherLift.ownerSVGElement;
const pitcherTravel=pitcherPreview.querySelector('.pitcher-height-fill').height.baseVal.value;
function showPour(rate){
  pitcherTilt.style.transform='rotate('+ (rate>0 ? -12-48*rate : 0) +'deg)';
}
const recordings=new CupHistory(cup,(active,replaySize=180,source)=>{
  cancelAnimationFrame(frame);frame=0;debt=0;
  studio.dataset.cupSize=active ? replaySize : capacity;
  // The oldest recordings without pose data started with 36 mL.
  displayVolume(active ? (recordings.active.poses[0]?.value[4]??36) : volume,active ? replaySize : capacity);
  if(active){
    trackFeature('replay_started',{source,cup_ml:replaySize});
    releaseFinish();
    studio.classList.add('controls-playing');
  }
  else{
    controls();
    if(playing||settle||finishStarted!==null)wake();
  }
},displayReplayPose);
let demoSession=false,demoFinished=false,archiving=false;
function pose(){
  return [Math.round(height*100),Math.round(stickRate()*100),speedIndex,heading,Math.round(volume),
    stickVisualX,stickVisualY,target ? lastJet?.rate??0 : 0,beginnerMode ? finishProgress : null];
}
function displayReplayPose([lift,rate,,,level,x=0,y=0,pouring=0,finish],size=180){
  displayControlMode(typeof finish==='number');
  displayFinish(finish>0);
  displayStick(x,y);
  displayHeight(lift/100);
  displayFlow(rate/100);
  showPour(pouring);
  displayVolume(level,size);
}
function displayCupTool(){
  studio.classList.toggle('needle-active',needleActive);
  finishButton.disabled=needleActive;
  needleTool.setAttribute('aria-pressed',needleActive);
  cup.dataset.i18nAriaLabel=needleActive?'needleHint':'cupLabel';
  cup.setAttribute('aria-label',translate(cup.dataset.i18nAriaLabel));
}
needleTool.onclick=()=>{
  if(pointer!==null || playing || recordings.active)return;
  needleActive=!needleActive;
  releaseFinish();
  if(needleActive && guideStep)dismissGuide();
  controls();
};
function captureCup(){
  if(!demoSession && volume>cupProfiles[capacity].espresso)recordings.capture(pose());
}
function startCup(){
  demoSession=false;
  studio.dataset.cupSize=capacity;
  recordings.begin(capacity);
  reset();
  recordings.first(pose());
}
const lessons={
  heart:{pour:demoJet,duration:demoDuration,baseRate:heartPoolRate,cutStart:heartCutStart,forwardSpeed:.8},
  layered:{pour:layeredHeartJet,duration:7.65,baseRate:.77,cutStart:6.55},
  tulip:{pour:tulipJet,duration:7.47,baseRate:.87,cutStart:6.47}
};
let activeLesson=lessons.heart;
function displayLessonControls(jet){
  const lift=jet?.height??0,rate=jet?.rate??0;
  displayFinish(Boolean(jet && time-tick>=activeLesson.cutStart));
  const reduction=jet ? Math.max(0,1-rate/activeLesson.baseRate) : 0;
  // Convert the lesson's lift and reduction back to the thumb's circular travel.
  const x=reduction<lift ? .9*reduction : reduction;
  const y=lift<reduction ? .9*lift : lift;
  const scale=Math.max(lift,reduction)/(Math.hypot(x,y)||1);
  displayStick(x*scale,y*scale);
  displayHeight(lift);
  displayFlow(rate);
  showPour(rate);
}
function orientLessonJet(jet){
  if(!jet)return null;
  // Lesson paths point down in canvas coordinates. Turn them around the cup center.
  const {x,y}=jet;
  switch(heading){
    case 0:return {...jet,x:y,y:1-x};
    case 180:return {...jet,x:1-y,y:x};
    case 270:return {...jet,x:1-x,y:1-y};
    default:return jet;
  }
}
async function replaceCup(lesson,nextCapacity=capacity){
  if(archiving || pointer!==null)return;
  archiving=true;
  try{
    if(!demoSession && volume>cupProfiles[capacity].espresso){
      await recordings.archive(pose());
    }
    if(nextCapacity!==capacity){
      capacity=nextCapacity;
      try{localStorage.setItem(cupSizeKey,String(capacity))}catch{}
    }
    startCup();
    const demo=lessons[lesson];
    if(demo){
      activeLesson=demo;demoSession=true;playing=true;controls();wake();
      trackFeature('demo_started',{lesson,cup_ml:capacity});
    }
    el('archive-error').hidden=true;
  }catch{
    el('archive-error').textContent=translate('archiveError');
    el('archive-error').hidden=false;
  }finally{archiving=false}
}
function controls(){
  studio.classList.toggle('controls-playing',playing||Boolean(recordings.active));
  displayControlMode(beginnerMode);
  needleTool.disabled=playing||pointer!==null;
  displayCupTool();
  modeSwitch.disabled=playing||pointer!==null;
  settingsOpen.disabled=languageTip.disabled=pointer!==null;
  pitcherHeight.setAttribute('aria-disabled',playing);
  headingControl.disabled=playing;
  if(playing)displayLessonControls(lastJet);
  else{
    displayFinish(finishStarted!==null);
    displayStick(stickVisualX,stickVisualY);
    displayHeight(height);
    displayFlow(stickRate());
    showPour(target ? lastJet?.rate??0 : 0);
    if(!demoSession && !recordings.active)recordings.settings(pose());
  }
  el('demo-icon').textContent=playing?'■':'▷';
  el('demo-label').textContent=playing?translate('stopDemo'):translate('demos');
}
function reset(){
  cancelAnimationFrame(frame);frame=0;pointer=null;pending=[];target=lastJet=null;needleActive=false;
  finishStarted=finishPointer=null;finishProgress=0;demoFinished=false;
  playing=sample=false;time=debt=settle=count=0;penForce=null;manualHeight=false;height=stickHeight();volume=cupProfiles[capacity].espresso;impact=phase=0;flow.clear();paint();controls();
}
function wake(){if(!frame){stamp=performance.now();frame=requestAnimationFrame(loop)}}
function step(path=null,portion=1,finish=false){
  let jet=null,needlePath=null;
  if(playing){
    jet=orientLessonJet(activeLesson.pour(time));
    if(jet){
      const start=lastJet??jet;
      jet.path=Array.from({length:5},(_,i)=>({
        x:start.x+(jet.x-start.x)*i/4,
        y:start.y+(jet.y-start.y)*i/4
      }));
    }
    time+=tick;
    if(time>=activeLesson.duration){playing=false;demoFinished=true;lastJet=null;settle=48;controls()}
  }else if(target && needleActive){
    needlePath=path;
  }else if(target){
    if(finishStarted!==null || stickY!==0 || penForce===null || manualHeight)height=stickHeight();
    else height+=(baseHeight+(1-baseHeight)*(1-penForce)-height)*.48;
    const end=path[path.length-1];
    jet={...end,path,rate:stickRate()*portion,height,finish};
  }
  jet=admit(jet,tick);
  if(playing)displayLessonControls(jet);
  if(jet){impactPoint=jet;if(!playing)displayHeight(jet.height)}
  impact+=((jet?jet.height*Math.sqrt(jet.rate):0)-impact)*.22;
  phase=(phase+tick*2)%1;
  if(jet){
    const continuous=lastJet;
    jet.fromX=jet.path?.[0].x ?? lastJet?.x ?? jet.x;jet.fromY=jet.path?.[0].y ?? lastJet?.y ?? jet.y;
    jet.dx=continuous?Math.max(-2,Math.min(2,(jet.x-lastJet.x)*(flow.n??60))):0;
    jet.dy=continuous?Math.max(-2,Math.min(2,(jet.y-lastJet.y)*(flow.n??60))):0;
  }
  if(!playing)showPour(jet?.rate??0);
  flow.step(jet,needlePath);lastJet=jet;
  if(!playing&&!target)settle=Math.max(0,settle-1);
}
function loop(now){
  if(finishStarted!==null && finishProgress<1)setFinishProgress(Math.min(1,(now-finishStarted)/finishDuration));
  const finishing=finishStarted!==null && finishProgress<1;
  debt=Math.min(debt+(now-stamp)/1000,2*tick);stamp=now;
  if(!playing && !target && !settle){
    debt=0;
    schedule(finishing);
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
  schedule(playing||target||settle||finishing);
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
  if(archiving || recordings.active || pointer!==null || (e.pointerType==='mouse' && e.button!==0))return;
  const start=point(e);
  if(needleActive){
    if(Math.hypot(start.x,start.y)>=surfaceScale()*.5)return;
    if(demoSession){
      // Keep the demo in the cup and record edits from that finished surface.
      demoSession=false;
      recordings.begin(capacity);
      recordings.first(pose());
    }
  }else{
    if(volume>=capacity && !playing)return;
    if(sample||playing||demoSession)startCup();
  }
  pointer=e.pointerId;cup.setPointerCapture(pointer);
  target=start;strokeTime=eventTime(e);pending=[{...target,t:strokeTime}];
  if(!needleActive && (guideStep===1 || guideStep===3))guideStroke={step:guideStep,start:target,volume};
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
  if(!needleActive)return path.map(surfacePoint);
  const scale=surfaceScale();
  return path.map(({x,y})=>({x:.5+x/scale,y:.5+y/scale}));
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
  finishGuideStroke(e);
}
cup.onpointerup=cup.onpointercancel=cup.onlostpointercapture=release;
const pourPad=el('pour-pad'),flowInput=el('milk-rate');
const finishButton=el('finish-button'),modeSwitch=el('mode-switch');
const settingsOpen=el('settings-open'),settings=el('settings');
const languageTip=el('language-tip'),languageTipKey='latte-studio-language-tip-seen';
let showLanguageTip=true;
try{showLanguageTip=!localStorage.getItem(languageTipKey) && !localStorage.getItem(localeKey)}catch{}
languageTip.hidden=!showLanguageTip;
const stickRadius=parseFloat(getComputedStyle(pourPad).getPropertyValue('--stick-travel'));
let padGesture=null;
let stickX=0,stickY=0;
let stickVisualX=0,stickVisualY=0;
const stickKeys=new Set();
const arrowKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
function stickHeight(){
  if(beginnerMode)return baseHeight+Math.max(0,.94-baseHeight)*finishProgress;
  return baseHeight+stickY*(stickY>0?1-baseHeight:baseHeight);
}
function stickRate(){
  if(beginnerMode)return userRate-(userRate-Math.min(userRate,.10))*finishProgress;
  return userRate-stickX*(stickX>0?userRate:1-userRate);
}
function displayControlMode(beginner){
  pourPad.hidden=beginner;
  finishButton.hidden=!beginner;
  modeSwitch.setAttribute('aria-checked',!beginner);
}
function displayFinish(pressed){
  finishButton.setAttribute('aria-pressed',pressed);
}
function showFinishDuration(){
  const label=translate('seconds',{value:(finishDuration/1000).toFixed(2)});
  el('finish-duration-value').textContent=label;
  finishDurationInput.setAttribute('aria-valuetext',label);
}
showFinishDuration();
function showNozzleWidth(){
  const label=nozzleWidthInput.valueAsNumber+'%';
  el('nozzle-width-value').textContent=label;
  nozzleWidthInput.setAttribute('aria-valuetext',label);
}
showNozzleWidth();
nozzleWidthInput.oninput=()=>{
  showNozzleWidth();
  try{localStorage.setItem(nozzleWidthKey,nozzleWidthInput.value)}catch{}
};
settingsOpen.onclick=languageTip.onclick=event=>{
  if(pointer!==null || finishStarted!==null)return;
  showDialog(settings);
  if(event.currentTarget===languageTip)el('language').focus();
  if(!languageTip.hidden){
    languageTip.hidden=true;
    try{localStorage.setItem(languageTipKey,'1')}catch{}
  }
};
el('settings-close').onclick=()=>closeDialog(settings);
finishDurationInput.oninput=()=>{
  finishDuration=finishDurationInput.valueAsNumber;
  showFinishDuration();
  try{localStorage.setItem(finishDurationKey,String(finishDuration))}catch{}
};
function setFinishProgress(progress){
  finishProgress=progress;
  height=stickHeight();
  displayHeight(height);
  displayFlow(stickRate());
  if(!demoSession && !recordings.active)recordings.settings(pose());
}
function pressFinish(){
  if(needleActive || !beginnerMode || finishStarted!==null || playing || recordings.active)return false;
  finishStarted=performance.now();
  displayFinish(true);
  wake();
  return true;
}
function releaseFinish(advanceGuide=false){
  if(finishStarted===null)return;
  const completed=performance.now()-finishStarted>=finishDuration;
  finishStarted=finishPointer=null;
  setFinishProgress(0);
  displayFinish(false);
  if(advanceGuide && completed && guideStep===2)showGuide(3);
  if(!frame && !playing && pointer===null && !settle)maybeOfferResult();
}
finishButton.onpointerdown=e=>{
  if(e.button!==0 || !pressFinish())return;
  e.preventDefault();
  finishPointer=e.pointerId;
  finishButton.setPointerCapture(e.pointerId);
};
finishButton.onpointerup=finishButton.onpointercancel=finishButton.onlostpointercapture=e=>{
  if(e.pointerId===finishPointer)releaseFinish(e.type==='pointerup');
};
finishButton.onkeydown=finishButton.onkeyup=e=>{
  if(e.key!==' ' && e.key!=='Enter')return;
  e.preventDefault();
  if(e.type==='keydown')pressFinish();
  else if(finishPointer===null)releaseFinish(true);
};
finishButton.onblur=()=>{if(finishPointer===null)releaseFinish()};
modeSwitch.onclick=()=>{
  if(pointer!==null || playing || recordings.active)return;
  releaseFinish();
  beginnerMode=!beginnerMode;
  try{localStorage.setItem(modeKey,beginnerMode?'beginner':'advanced')}catch{}
  guideLifted=guideReduced=false;
  padGesture=null;stickKeys.clear();pourPad.classList.remove('active');
  setStick(0,0);
  controls();
  updateStickKeys();
  if(guideStep===2 || guideStep===3){
    showGuide(guideStep);
  }
};
function readPen(event){
  penForce=event.pointerType==='pen' ? Math.max(0,Math.min(1,(event.pressure-.12)/.20)) : null;
}
function displayHeight(value){
  // At zero, the bottom of the upright pitcher meets the end of the SVG track.
  pitcherLift.style.transform='translateY('+(19.8-pitcherTravel*value)+'px)';
  const percent=Math.round(value*100);
  pitcherHeight.style.setProperty('--height-fill',value);
  pitcherHeightValue.textContent=percent+'%';
}
function setBaseHeight(value){
  baseHeight=Math.max(0,Math.min(100,value))/100;
  pitcherHeight.setAttribute('aria-valuenow',Math.round(baseHeight*100));
  height=stickHeight();
  manualHeight=pointer!==null;
  if(!playing){
    displayHeight(height);
    if(!demoSession)recordings.settings(pose());
  }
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
  if(playing || padGesture || e.button!==0)return;
  e.preventDefault();
  stickKeys.clear();
  padGesture={id:e.pointerId,x:e.clientX,y:e.clientY};
  pourPad.setPointerCapture(e.pointerId);
  pourPad.classList.add('active');
  setStick(0,0);
};
function setStick(x,y){
  const distance=Math.hypot(x,y);
  const visualScale=Math.max(stickRadius,distance);
  stickVisualX=x/visualScale;
  stickVisualY=y/visualScale;

  // Keep the thumb on a circle, but let both controls reach full travel at a diagonal.
  const reach=Math.min(1,distance/stickRadius);
  const axisLimit=.9*Math.max(Math.abs(x),Math.abs(y)) || 1;
  stickX=reach*Math.max(-1,Math.min(1,x/axisLimit));
  stickY=reach*Math.max(-1,Math.min(1,y/axisLimit));
  height=stickHeight();
  if(playing || recordings.active)return;
  displayStick(stickVisualX,stickVisualY);
  displayHeight(height);
  displayFlow(stickRate());
  if(!demoSession)recordings.settings(pose());
  checkGuideStick();
}
function displayStick(x,y){
  pourPad.style.setProperty('--stick-x',x*stickRadius+'px');
  pourPad.style.setProperty('--stick-y',-y*stickRadius+'px');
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
  if(playing || padGesture)return;
  const left=stickKeys.has('ArrowLeft') || (!beginnerMode && shortcutKeys.has('a'));
  const right=stickKeys.has('ArrowRight') || (!beginnerMode && shortcutKeys.has('d'));
  const up=stickKeys.has('ArrowUp') || (!beginnerMode && shortcutKeys.has('w'));
  const down=stickKeys.has('ArrowDown') || (!beginnerMode && shortcutKeys.has('s'));
  const x=Number(right)-Number(left);
  const y=Number(up)-Number(down);
  pourPad.classList.toggle('active',x!==0 || y!==0);
  setStick(x*stickRadius,y*stickRadius);
}
pourPad.onkeydown=pourPad.onkeyup=e=>{
  if(playing || padGesture || !arrowKeys.includes(e.key))return;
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
  speedIndex=(speedIndex+1)%forwardSpeedPresets.length;recordings.settings(pose());
  displaySpeed();
};
function displaySpeed(){
  el('speed-value').textContent=translate(forwardSpeedPresets[speedIndex].label);
}
headingControl.onclick=()=>{
  heading=(heading+90)%360;recordings.settings(pose());
  displayHeading();
};
function displayHeading(){
  const index=heading/90;
  headingControl.textContent=['→','↓','←','↑'][index];
  headingControl.setAttribute('aria-label',translate('heading',{direction:translate(['right','down','left','up'][index])}));
}
function setFlow(value){
  userRate=Math.max(0,Math.min(100,value))/100;
  flowInput.value=Math.round(userRate*100);
  if(!playing)displayFlow(stickRate());
}
function displayFlow(rate){
  pitcherFlowValue.textContent=Math.round(rate*100)+'%';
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
const shortcutKeys=new Set();
const shortcutSeenKey='latte-studio-shortcuts-seen';
let spaceHeld=false,shortcutIntroAuto=false,shortcutHideQuiet=false;
function shortcutBlocked(event){
  if(event.isComposing || event.altKey || event.ctrlKey || event.metaKey)return true;
  const target=event.target;
  if(target instanceof Element){
    if(target.closest('dialog[open]'))return true;
    const tag=target.tagName;
    if(tag==='INPUT' || tag==='TEXTAREA' || tag==='SELECT' || target.isContentEditable)return true;
  }
  return Boolean(document.querySelector('dialog[open]'));
}
function nativeSpaceTarget(target){
  if(!(target instanceof Element))return false;
  const tag=target.tagName;
  if(tag==='BUTTON' || tag==='A' || tag==='SUMMARY')return true;
  const role=target.getAttribute('role');
  return role==='button' || role==='switch' || role==='checkbox';
}
function releaseShortcutKeys(){
  const hadStick=shortcutKeys.size>0;
  shortcutKeys.clear();
  if(spaceHeld){
    spaceHeld=false;
    if(finishPointer===null)releaseFinish(false);
  }
  if(hadStick)updateStickKeys();
}
function isSpaceKey(event){
  return event.key===' ' || event.code==='Space';
}
document.addEventListener('keydown',event=>{
  if(shortcutBlocked(event)){releaseShortcutKeys();return}
  if(isSpaceKey(event)){
    if(event.target===finishButton || nativeSpaceTarget(event.target))return;
    event.preventDefault();
    if(event.repeat || spaceHeld)return;
    spaceHeld=true;
    pressFinish();
    return;
  }
  if(event.key.length!==1)return;
  const key=event.key.toLowerCase();
  if(key==='r'){
    if(event.repeat)return;
    event.preventDefault();
    replaceCup(false);
    return;
  }
  if(!'wasd'.includes(key))return;
  event.preventDefault();
  shortcutKeys.add(key);
  if(!beginnerMode)updateStickKeys();
});
document.addEventListener('keyup',event=>{
  if(isSpaceKey(event)){
    if(event.target===finishButton)return;
    if(!spaceHeld){
      if(shortcutBlocked(event) || nativeSpaceTarget(event.target))return;
      event.preventDefault();
      return;
    }
    event.preventDefault();
    spaceHeld=false;
    if(finishPointer===null)releaseFinish(true);
    return;
  }
  if(event.key.length!==1)return;
  const key=event.key.toLowerCase();
  if(!shortcutKeys.has(key))return;
  shortcutKeys.delete(key);
  if(!shortcutBlocked(event))event.preventDefault();
  updateStickKeys();
});
window.addEventListener('blur',releaseShortcutKeys);
document.addEventListener('focusin',()=>{
  if(document.querySelector('dialog[open]'))releaseShortcutKeys();
});
function shortcutsDismissed(){
  try{return localStorage.getItem(shortcutSeenKey)==='1'}catch{return false}
}
function rememberShortcutsDismissed(){
  try{localStorage.setItem(shortcutSeenKey,'1')}catch{}
}
function desktopShortcutLayout(){
  return matchMedia('(min-width:1024px) and (orientation:landscape)').matches;
}
function installGuideVisible(){
  const guide=el('install-guide');
  return Boolean(guide && !guide.hidden);
}
function syncShortcutIntro(){
  const dialog=el('shortcuts');
  if(!dialog)return;
  if((!desktopShortcutLayout() || installGuideVisible()) && shortcutIntroAuto && dialog.open){
    closeShortcutIntro(false);
    return;
  }
  if(!desktopShortcutLayout() || shortcutsDismissed() || installGuideVisible() || dialog.open)return;
  shortcutIntroAuto=true;
  showDialog(dialog);
}
function closeShortcutIntro(remember){
  const dialog=el('shortcuts');
  shortcutHideQuiet=!remember;
  shortcutIntroAuto=false;
  if(dialog?.open)closeDialog(dialog);
  else if(remember)rememberShortcutsDismissed();
}
el('shortcuts').addEventListener('close',()=>{
  if(!shortcutHideQuiet)rememberShortcutsDismissed();
  shortcutHideQuiet=false;
  shortcutIntroAuto=false;
});
el('shortcuts-close').onclick=el('shortcuts-dismiss').onclick=()=>closeShortcutIntro(true);
el('shortcuts-open').onclick=async()=>{
  if(pointer!==null || finishStarted!==null)return;
  if(!await closeDialog(settings))return;
  shortcutIntroAuto=false;
  showDialog(el('shortcuts'));
};
el('reset').onclick=()=>replaceCup(false);
const cupSizes=el('cup-sizes');
const cupSizeOptions=cupSizes.querySelectorAll('[data-capacity]');
el('cup-size').onclick=()=>{
  for(const button of cupSizeOptions)button.setAttribute('aria-pressed',Number(button.dataset.capacity)===capacity);
  showDialog(cupSizes);
};
el('cup-sizes-close').onclick=()=>closeDialog(cupSizes);
for(const button of cupSizeOptions)button.onclick=async()=>{
  const nextCapacity=Number(button.dataset.capacity);
  if(await closeDialog(cupSizes) && nextCapacity!==capacity)replaceCup(false,nextCapacity);
};
el('demo').onclick=()=>{
  if(playing){playing=false;settle=20;controls();return}
  showDialog(el('lessons'));
};
el('lessons-close').onclick=()=>closeDialog(el('lessons'));
for(const button of el('lessons').querySelectorAll('[data-lesson]'))button.onclick=async()=>{
  if(!await closeDialog(el('lessons')))return;
  if(guideStep)dismissGuide();
  replaceCup(button.dataset.lesson);
};
// Web Share and Copy link keep the artwork campaign. Facebook's sharer only
// receives a page URL (it cannot attach the local PNG) and uses its own source.
const shareUrl='https://latte.wxa.net.cn/?utm_source=share&utm_medium=artwork&utm_campaign=finished_cup';
const facebookShareUrl='https://latte.wxa.net.cn/?utm_source=facebook&utm_medium=share&utm_campaign=finished_cup';
const artworkFont='-apple-system,"PingFang SC","Hiragino Sans GB","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei","WenQuanYi Micro Hei","Droid Sans Fallback",sans-serif';
let artworkCanvas=null,artworkBlob=null,artworkSource='empty',offeredFor=null,resultPending=false,sharing=false;
function schedule(next){
  frame=next?requestAnimationFrame(loop):0;
  if(!frame)maybeOfferResult();
}
function drawCentered(g,text,y,color,weight,size,maxWidth){
  g.fillStyle=color;
  let px=size;
  do{
    g.font=weight+' '+px+'px '+artworkFont;
    if(g.measureText(text).width<=maxWidth)break;
    px-=1;
  }while(px>16);
  g.fillText(text,440,y);
}
function renderArtwork(){
  const out=document.createElement('canvas');out.width=880;out.height=1020;
  const g=out.getContext('2d');
  g.fillStyle='#242527';g.fillRect(0,0,880,1020);
  g.fillStyle='#e3cec2';g.beginPath();g.roundRect(406,695,68,130,28);g.fill();
  g.beginPath();g.arc(440,418,370,0,2*Math.PI);g.fill();
  g.save();g.beginPath();g.arc(440,418,346,0,2*Math.PI);g.clip();g.drawImage(cup,94,72,692,692);g.restore();
  g.strokeStyle='#736152';g.lineWidth=2;g.beginPath();g.moveTo(190,860);g.lineTo(690,860);g.stroke();
  g.textAlign='center';g.textBaseline='middle';
  drawCentered(g,translate('appTitle'),910,'#f1d2aa','700',42,760);
  drawCentered(g,'https://latte.wxa.net.cn/',968,'#d6c5b6','500',26,760);
  return out;
}
function artworkKind(){
  return demoSession?'demo':volume>cupProfiles[capacity].espresso?'practice':'empty';
}
function sessionComplete(){
  if(playing || pointer!==null || finishStarted!==null || recordings.active)return false;
  if(demoSession)return demoFinished;
  return volume>=capacity-.5;
}
function setCardStatus(key){
  const status=el('card-status');
  if(!key){delete status.dataset.i18n;status.textContent='';status.hidden=true;return}
  status.dataset.i18n=key;status.textContent=translate(key);status.hidden=false;
}
function publishArtwork(){
  artworkCanvas=renderArtwork();
  // Encode before the share tap so navigator.share still sees the user gesture.
  artworkBlob=new Promise(resolve=>artworkCanvas.toBlob(resolve,'image/png'));
  el('photo').src=artworkCanvas.toDataURL('image/png');
}
function openArtwork(completed=sessionComplete()){
  const card=el('card'),title=el('card-title');
  artworkSource=artworkKind();
  publishArtwork();
  title.dataset.i18n=completed?'resultTitle':'artworkReady';
  title.textContent=translate(title.dataset.i18n);
  setCardStatus('');
  if(card.open)return;
  showDialog(card);
  trackFeature('artwork_generated',{source:artworkSource,cup_ml:capacity});
}
function maybeOfferResult(){
  if(guideStep || recordings.active || pointer!==null || playing || finishStarted!==null || target || settle)return;
  if(!sessionComplete())return;
  const token=(demoSession?'demo:':'full:')+(recordings.id||'');
  if(offeredFor===token)return;
  if(el('card').open){offeredFor=token;resultPending=false;openArtwork(true);return}
  if(document.querySelector('dialog[open]')){resultPending=token;return}
  offeredFor=token;resultPending=false;
  openArtwork(true);
}
function downloadArtwork(blob){
  const link=document.createElement('a'),objectUrl=URL.createObjectURL(blob);
  link.href=objectUrl;link.download='latte-art.png';
  el('card').append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(objectUrl),1500);
  setCardStatus('imageSaved');
  trackFeature('artwork_saved',{source:artworkSource,cup_ml:capacity});
}
async function shareOrSave(){
  const blob=await artworkBlob;
  if(!blob)return;
  const file=new File([blob],'latte-art.png',{type:'image/png'});
  const title=translate('appTitle'),text=translate('shareText');
  // Prefer a file plus the UTM url. Some browsers reject that pair and only accept the file,
  // so the same url is repeated in the text. WeChat often has no file share; the image stays
  // on screen so a long-press can still save it.
  const payloads=[
    {files:[file],title,text,url:shareUrl},
    {files:[file],title,text:text+'\n'+shareUrl}
  ];
  if(navigator.share){
    for(const data of payloads){
      if(navigator.canShare){
        try{if(!navigator.canShare(data))continue}catch{continue}
      }
      try{
        await navigator.share(data);
        trackFeature('artwork_shared',{source:artworkSource,cup_ml:capacity});
        setCardStatus('shareDone');
        return;
      }catch(error){
        if(error?.name==='AbortError')return;
      }
    }
  }
  // Facebook and Instagram webviews often reject both the file share and the
  // download. Don't report a save that never happened; the link actions remain.
  if(facebookInAppBrowser()){setCardStatus('shareUseFallback');return}
  downloadArtwork(blob);
}
function facebookInAppBrowser(){
  return /FBAN|FBAV|FB_IAB|FBIOS|Instagram/i.test(navigator.userAgent||'');
}
function copyText(text){
  const field=document.createElement('textarea');
  field.value=text;
  field.readOnly=true;
  field.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;outline:none;box-shadow:none;background:transparent;font-size:16px';
  document.body.append(field);
  field.focus();
  field.select();
  try{field.setSelectionRange(0,text.length)}catch{}
  let ok=false;
  try{ok=document.execCommand('copy')}catch{ok=false}
  field.remove();
  return ok;
}
function markLinkCopied(){
  setCardStatus('linkCopied');
  trackFeature('artwork_link_copied',{source:artworkSource,cup_ml:capacity});
}
function openFacebookShare(){
  const href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(facebookShareUrl);
  let popup=null;
  try{popup=window.open(href,'_blank')}catch{popup=null}
  if(popup){
    try{popup.opener=null}catch{}
  }else{
    const link=document.createElement('a');
    link.href=href;
    link.target='_blank';
    link.rel='noopener noreferrer';
    el('card').append(link);
    link.click();
    link.remove();
  }
  trackFeature('artwork_facebook_share',{source:artworkSource,cup_ml:capacity});
}
el('save').onclick=()=>openArtwork();
el('share-art').onclick=async()=>{
  if(sharing||!artworkCanvas)return;
  sharing=true;el('share-art').disabled=true;
  try{await shareOrSave()}finally{sharing=false;el('share-art').disabled=false}
};
el('copy-link').onclick=async()=>{
  const legacy=copyText(shareUrl);
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(shareUrl);
    else if(!legacy)throw new Error('copy failed');
    markLinkCopied();
  }catch{
    if(legacy)markLinkCopied();
    else setCardStatus('linkCopyFailed');
  }
};
el('share-facebook').onclick=()=>openFacebookShare();
el('card-close').onclick=el('card-back').onclick=()=>closeDialog(el('card'));
for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('close',()=>{if(resultPending)maybeOfferResult()});
}
el('replay-open').onclick=()=>{
  if(recordings.active){recordings.stop();return}
  if(!archiving && pointer===null && !demoSession && volume>cupProfiles[capacity].espresso)recordings.replay(pose());
};
const guide=el('guide'),guideTable=cup.closest('.table');
const guideKey='latte-studio-guide-v1';
const guideSteps=[
  ['guidePourTitle','guidePour'],
  ['guideStickTitle','guideStick'],
  ['guideCutTitle','guideCutStick'],
  ['guideDoneTitle','guideDone']
];
let guideStep=0,guideStroke=null,guideLifted=false,guideReduced=false;
function showGuide(step){
  guideStep=step;
  const [titleKey,copyKey]=guideSteps[step-1];
  let title=translate(titleKey),copy=translate(copyKey);
  if(beginnerMode && step===2){
    title=translate('guideFinishTitle');
    copy=translate('guideFinish');
  }
  if(beginnerMode && step===3)copy=translate('guideCutFinish');
  el('guide-title').textContent=title;
  const mouseInstructions=step===3 && matchMedia('(pointer: fine)').matches;
  el('guide-copy').textContent=mouseInstructions
    ? translate('guideCutMouse')
    : copy;
  el('guide-skip').hidden=step===4;
  el('guide-actions').hidden=step!==4;
  guide.hidden=false;
  guideTable.dataset.guide=step;
  if(step===4)rememberGuide();
}
function rememberGuide(){
  try{localStorage.setItem(guideKey,'seen')}catch{}
}
function dismissGuide(){
  rememberGuide();
  guideStep=0;
  guideStroke=null;
  guide.hidden=true;
  delete guideTable.dataset.guide;
}
function finishGuideStroke(e){
  const stroke=guideStroke;
  guideStroke=null;
  if(!stroke || stroke.step!==guideStep || e.type!=='pointerup')return;
  if(guideStep===1 && volume-stroke.volume>=.65){
    guideLifted=guideReduced=false;
    showGuide(2);
  }else if(guideStep===3){
    const end=point(e);
    if(Math.hypot(end.x-stroke.start.x,end.y-stroke.start.y)>=.14)showGuide(4);
  }
}
function checkGuideStick(){
  if(guideStep!==2)return;
  guideLifted||=stickY>.18;
  guideReduced||=stickX>.18;
  if(guideLifted && guideReduced && stickX===0 && stickY===0)showGuide(3);
}
el('guide-open').onclick=async()=>{
  if(!await closeDialog(el('lessons')))return;
  needleActive=false;displayCupTool();
  if(volume>=capacity-1)await replaceCup(false);
  if(volume<capacity-1)showGuide(1);
};
el('guide-skip').onclick=el('guide-finish').onclick=dismissGuide;
el('guide-demo').onclick=()=>{
  dismissGuide();
  replaceCup('heart');
};
function displayLanguage(){
  applyTranslations();
  el('language').value=currentLocale;
  showFinishDuration();
  displaySpeed();
  displayHeading();
  el('demo-label').textContent=translate(playing?'stopDemo':'demos');
  el('archive-error').textContent=translate('archiveError');
  recordings.displayReplayLabel();
  if(el('card').open && artworkCanvas)publishArtwork();
  if(guideStep)showGuide(guideStep);
  if(installGuidePath){
    paintInstallGuide();
    layoutInstallGuide();
  }
}
el('language').onchange=event=>{
  setLocale(event.target.value);
  displayLanguage();
};
displayLanguage();
el('install-guide-go').onclick=async()=>{
  const promptEvent=deferredInstall;
  if(!promptEvent)return;
  deferredInstall=null;
  let choice='dismissed';
  try{
    await promptEvent.prompt();
    const result=await promptEvent.userChoice;
    choice=result?.outcome==='accepted'?'accepted':'dismissed';
  }catch{choice='dismissed'}
  trackFeature('pwa_install_banner_clicked',{path:'chromium',choice});
  hideInstallGuide();
  if(choice!=='accepted')rememberInstallDismiss();
};
el('install-guide-dismiss').onclick=el('install-guide-close').onclick=dismissInstallGuide;
addEventListener('resize',()=>{
  if(installGuidePath)layoutInstallGuide();
  syncShortcutIntro();
});
document.fonts?.ready.then(()=>{if(installGuidePath)layoutInstallGuide()}).catch(()=>{});
startCup();
let seenGuide=false;
try{seenGuide=localStorage.getItem(guideKey)==='seen'}catch{}
if(!seenGuide)showGuide(1);
maybeShowIosInstallGuide();
setTimeout(syncShortcutIntro,500);
