// Store rendered frames so playback reproduces the original device's fluid solver.
class CupHistory{
  constructor(cup,onPlayback,onPose){
    this.onPlayback=onPlayback;
    this.onPose=onPose;
    this.cup=cup;
    this.buffer=document.createElement('canvas');
    this.buffer.width=this.buffer.height=Math.min(384,cup.width);
    this.ctx=this.buffer.getContext('2d',{alpha:false});
    this.list=document.getElementById('history-list');
    this.history=document.getElementById('history');
    this.viewer=document.getElementById('viewer');
    this.replayButton=document.getElementById('replay-open');
    this.image=document.getElementById('cup-film');
    document.getElementById('history-open').onclick=()=>this.openHistory();
    document.getElementById('history-close').onclick=()=>closeDialog(this.history);
    document.getElementById('viewer-close').onclick=()=>closeDialog(this.viewer);
    document.getElementById('history-play').onclick=()=>this.startPlayback(this.selected,'history');
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && this.active)this.stop()});
    this.viewer.addEventListener('close',()=>{this.selected=null});
  }
  begin(cupCapacity){
    this.start=performance.now();
    this.cupCapacity=cupCapacity;
    this.startedAt=Date.now();
    this.id=crypto.randomUUID();
    this.frames=[];this.poses=[];this.strokes=[];this.lastFrame=-Infinity;
    document.getElementById('replay-open').disabled=true;
  }
  startStroke(){this.strokes.push([this.elapsed()])}
  endStroke(){const stroke=this.strokes.at(-1);if(stroke?.length===1)stroke.push(this.elapsed())}
  elapsed(){return Math.max(0,Math.round(performance.now()-this.start))}
  settings(pose,t=this.elapsed()){
    if(!this.poses)return;
    const prev=this.poses.at(-1);
    if(!prev || pose.some((v,i)=>v!==prev.value[i]))this.poses.push({t,value:pose});
  }
  first(pose){
    this.frames=[{t:0,value:this.snapshot()}];this.poses=[{t:0,value:pose}];
  }
  snapshot(){
    this.ctx.drawImage(this.cup,0,0,this.buffer.width,this.buffer.height);
    return this.buffer.toDataURL('image/jpeg',.83);
  }
  capture(pose){
    const t=this.elapsed();
    this.settings(pose,t);
    if(t-this.lastFrame<65)return;
    this.frames.push({t,value:this.snapshot()});this.lastFrame=t;
    document.getElementById('replay-open').disabled=false;
  }
  current(pose){
    const duration=this.elapsed(),cover=this.snapshot();
    this.settings(pose,duration);
    return {id:this.id,startedAt:this.startedAt,cupCapacity:this.cupCapacity,duration,cover,strokes:this.strokes.map(s=>s.slice()),
      frames:[...this.frames,{t:duration,value:cover}],poses:this.poses.slice()};
  }
  db(){
    if(!this.connection)this.connection=new Promise((resolve,reject)=>{
      const r=indexedDB.open('pour-studio-history',1);
      r.onupgradeneeded=()=>{
        r.result.createObjectStore('cups',{keyPath:'id'});
        r.result.createObjectStore('previews',{keyPath:'id'}).createIndex('startedAt','startedAt');
      };
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    }).catch(e=>{this.connection=null;throw e});
    return this.connection;
  }
  async retainRecent(db,record){
    const limit=10;
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(['cups','previews'],'readwrite');
      const cups=tx.objectStore('cups'),previews=tx.objectStore('previews');
      if(record){
        cups.put(record);
        previews.put({id:record.id,startedAt:record.startedAt,cupCapacity:record.cupCapacity,cover:record.cover});
      }
      // The index returns primary keys in the same order as the history list.
      const keys=previews.index('startedAt').getAllKeys();
      keys.onsuccess=()=>{
        for(const id of keys.result.slice(0,Math.max(0,keys.result.length-limit))){
          cups.delete(id);
          previews.delete(id);
        }
      };
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
    });
  }
  async archive(pose){
    const record=this.current(pose);
    await this.retainRecent(await this.db(),record);
  }
  async openHistory(){
    showDialog(this.history);this.list.textContent=translate('loading');
    try{
      const db=await this.db();
      await this.retainRecent(db);
      const rows=await this.request(db.transaction('previews').objectStore('previews').index('startedAt').getAll());
      this.list.replaceChildren();
      if(!rows.length)this.list.textContent=translate('emptyHistory');
      for(const row of rows.reverse()){
        const item=document.createElement('button'),img=document.createElement('img'),date=document.createElement('span');
        img.src=row.cover;img.alt=translate('historyPreview');
        const time=new Date(row.startedAt).toLocaleString(currentLocale,{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
        date.textContent=(row.cupCapacity??180)+' mL · '+time;
        item.append(img,date);this.list.append(item);
        item.onclick=async()=>{
          try{
            const record=await this.request(db.transaction('cups').objectStore('cups').get(row.id));
            if(this.history.classList.contains('is-visible') && !this.viewer.open)this.showDetail(record);
          }catch{this.list.textContent=translate('historyItemError')}
        };
      }
    }catch{this.list.textContent=translate('historyError')}
  }
  request(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
  replay(pose){this.startPlayback(this.current(pose),'current')}
  showDetail(record){
    this.selected=record;
    document.getElementById('viewer-title').textContent=translate('historyArtwork');
    document.getElementById('viewer-img').src=record.cover;
    showDialog(this.viewer);
  }
  async startPlayback(record,source){
    if(!record)return;
    if(this.viewer.open && !await closeDialog(this.viewer))return;
    if(this.history.open && !await closeDialog(this.history))return;
    this.active=compactReplay(record);
    this.previousImage=this.previousPose=null;
    this.onPlayback(true,this.active.cupCapacity,source);
    for(const node of document.querySelectorAll('main > header,.table,footer button:not(#replay-open)'))node.inert=true;
    this.wasDisabled=this.replayButton.disabled;
    this.replayButton.disabled=false;
    this.displayReplayLabel();
    this.image.hidden=false;
    this.replayButton.focus();this.playFrom(0);
  }
  stop(){
    if(!this.active)return;
    this.pause();this.active=null;this.previousImage=this.previousPose=null;
    this.displayReplayLabel();
    this.replayButton.disabled=this.wasDisabled;
    this.image.hidden=true;this.image.removeAttribute('src');
    for(const node of document.querySelectorAll('main > header,.table,footer button:not(#replay-open)'))node.inert=false;
    this.onPlayback(false);
  }
  displayReplayLabel(){
    this.replayButton.textContent=translate(this.active?'stop':'replay');
  }
  pause(){
    cancelAnimationFrame(this.frame);this.running=false;
  }
  playFrom(t){
    const start=performance.now()-t;this.running=true;
    const advance=()=>{
      if(!this.running)return;
      this.render(Math.min(this.active.duration,performance.now()-start));
      if(this.position>=this.active.duration){
        this.stop();
      }else this.frame=requestAnimationFrame(advance);
    };
    advance();
  }
  render(t){
    const at=arr=>{
      if(!arr.length)return null;
      let lo=0,hi=arr.length;
      while(lo+1<hi){const mid=(lo+hi)>>1;if(arr[mid].t<=t)lo=mid;else hi=mid}
      return arr[lo].value;
    };
    this.position=t;
    const frame=at(this.active.frames);
    if(this.previousImage!==frame){this.image.src=frame;this.previousImage=frame}
    const pose=at(this.active.poses);
    if(pose && this.previousPose!==pose){this.onPose(pose,this.active.cupCapacity);this.previousPose=pose}
  }
}

// Keep hand motion at its original speed and give each gap a 300 ms beat.
function compactReplay(record){
  const poses=record.poses??[];
  let strokes=record.strokes;
  if(!strokes?.length){
    // Older recordings have timestamped volume changes but no pointer events.
    strokes=[];
    let previous=poses[0]?.value[4];
    for(const {t,value} of poses){
      if(value[4]>previous){
        const last=strokes.at(-1);
        if(last && t-last[1]<=350)last[1]=t;
        else strokes.push([Math.max(0,t-100),t]);
      }
      previous=value[4];
    }
  }
  if(!strokes.length)strokes=[[0,Math.min(record.duration,300)]];
  const spans=[];
  let end=0,clock=0;
  for(const [a,b=record.duration] of strokes){
    if(a>end)spans.push([end,a,clock,spans.length?300:0]);
    if(a>end && spans.length>1)clock+=300;
    spans.push([a,b,clock,b-a]);clock+=b-a;end=b;
  }
  if(end<record.duration){
    const tail=Math.min(300,record.duration-end);
    spans.push([end,record.duration,clock,tail]);clock+=tail;
  }
  function retime(entries){
    let i=0;
    return entries.map(e=>{
      while(i+1<spans.length && e.t>spans[i][1])i++;
      const [a,b,start,duration]=spans[i];
      return {t:start+duration*Math.min(1,Math.max(0,(e.t-a)/(b-a||1))),value:e.value};
    });
  }
  return {...record,duration:clock,frames:retime(record.frames),poses:retime(poses)};
}
