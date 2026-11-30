// Each message is [Simplified Chinese, English].
const translations={
  nozzleWidth: ["壶嘴宽度", "Spout width"],
  narrower: ["更细", "Narrower"],
  wider: ["更宽", "Wider"],
  nozzleHelp: ["调整奶流落点的宽度。100% 为标准壶嘴。", "Adjust the width of the stream where it hits the coffee. 100% is the standard spout."],
  pitcherLabel: ["默认壶高，上下拖动奶壶调节", "Starting pitcher height. Drag the pitcher up or down to adjust."],
  pitcherHint: ["上下拖动奶壶调节底高", "Drag up or down to adjust the starting height"],
  cupLabel: ["互动咖啡杯面，按住注奶，拖动拉花", "Interactive coffee surface. Hold to pour milk and drag to draw."],
  replayImage: ["杯内回放", "Replay in the cup"],
  finishLabel: ["收缸，按住抬壶并收细奶流", "Finish. Hold to lift the pitcher and thin the stream."],
  stickLabel: ["注奶摇杆，上推抬壶，右推减流量，松手回正", "Pour joystick. Push up to lift, right to reduce flow. Release to recenter."],
  milkRate: ["奶流量", "Milk flow"],
  closeSettings: ["关闭设置", "Close settings"],
  closeCupSizes: ["关闭杯型选择", "Close cup size picker"],
  closeLessons: ["关闭示范列表", "Close demos"],
  closeHistory: ["关闭历史", "Close history"],
  close: ["关闭", "Close"],
  historyCover: ["拉花杯面", "Latte art in the cup"],
  artwork: ["我的咖啡拉花", "My latte art"],
  appTitle: ["拉花练习台", "Latte Art Studio"],
  history: ["看历史", "History"],
  settings: ["设置", "Settings"],
  height: ["壶高", "Height"],
  flow: ["流量", "Flow"],
  lift: ["抬壶", "Lift"],
  lessFlow: ["减流量", "Less flow"],
  speed: ["前冲", "Push"],
  skip: ["跳过", "Skip"],
  freePractice: ["自由练习", "Free practice"],
  heartDemo: ["看大白心示范", "Watch heart demo"],
  finish: ["收缸", "Finish"],
  newCup: ["↺ 新一杯", "↺ New cup"],
  save: ["保存 ↓", "Save ↓"],
  finishDuration: ["收缸用时", "Finish duration"],
  faster: ["更快", "Faster"],
  slower: ["更慢", "Slower"],
  durationHelp: ["新手模式按住「收缸」后，抬高壶嘴和收细奶流所需的时间。", "How long it takes to lift the pitcher and thin the stream when you hold Finish in beginner mode."],
  cupSize: ["选择杯型", "Cup size"],
  cupSizeNote: ["切换杯型会开始新一杯，当前练习会存入历史。", "Changing cup size starts a new cup and saves your current pour to History."],
  standardCup: ["标准杯", "Standard cup"],
  largeCup: ["大杯", "Large cup"],
  lessons: ["拉花示范", "Latte art demos"],
  guide: ["新手引导", "Quick tutorial"],
  lessonHeart: ["▷　大白心 · 入门", "▷ Solid heart · Beginner"],
  lessonLayered: ["▷　千层心 · 进阶", "▷ Layered heart · Advanced"],
  lessonTulip: ["▷　三层郁金香 · 进阶", "▷ Three-tier tulip · Advanced"],
  historyTitle: ["拉花历史", "Pour history"],
  viewerTitle: ["本杯回放", "Cup replay"],
  historyPlay: ["▷ 在杯中回放", "▷ Replay in cup"],
  saveHelp: ["长按图片即可保存", "Press and hold the image to save it"],
  returnPractice: ["返回练习", "Back to practice"],
  advanced: ["进阶模式", "Advanced mode"],
  language: ["界面语言", "Language"],
  archiveError: ["历史保存失败，当前作品已保留。请检查浏览器存储空间后重试。", "Could not save to History. Your current cup is still here. Check browser storage and try again."],
  stopDemo: ["停止示范", "Stop demo"],
  demos: ["看示范", "Demos"],
  guidePourTitle: ["1 / 3 · 倒奶", "1 / 3 · Pour"],
  guidePour: ["按住杯面上标出的圆圈，看到白色奶泡后松手。", "Hold the circle on the coffee surface. Release when white foam appears."],
  guideStickTitle: ["2 / 3 · 试摇杆", "2 / 3 · Try the joystick"],
  guideStick: ["把左下角摇杆往右上推，看看右上角壶高上升、流量下降，然后松手。", "Push the bottom-left joystick up and right. Watch the pitcher rise and the flow drop, then release."],
  guideCutTitle: ["3 / 3 · 收线", "3 / 3 · Cut through"],
  guideCutStick: ["一指按住杯面的虚线起点，另一指把摇杆轻推向右上，再沿线划过奶泡。", "Hold the start of the dashed line with one finger. With another finger, push the joystick gently up and right, then trace the line through the foam."],
  guideDoneTitle: ["完成练习", "Practice complete"],
  guideDone: ["这杯拉花留在杯里。可以继续练习，也可以看大白心怎么拉。", "Keep practicing with this cup or watch how to pour a solid heart."],
  guideFinishTitle: ["2 / 3 · 试收缸", "2 / 3 · Try finishing"],
  guideFinish: ["按住左下角「收缸」，等右上角的壶高升起、流量变小，再松手。", "Hold Finish at the bottom left. Wait for the pitcher to rise and the flow to drop, then release."],
  guideCutFinish: ["一指按住杯面的虚线起点，另一指按住「收缸」，等奶流收细后沿线划过花心。", "Hold the start of the dashed line with one finger and Finish with another. Once the stream thins, trace the line through the center."],
  guideCutMouse: ["拖右上角奶缸调高壶嘴，调低流量，再按住杯面从右往左划过奶泡。", "Drag the pitcher up to raise its spout, reduce the flow, then press and drag right to left through the foam."],
  slow: ["慢", "Slow"],
  medium: ["中", "Med"],
  fast: ["快", "Fast"],
  veryFast: ["极快", "Max"],
  seconds: ["{value} 秒", "{value} s"],
  right: ["右", "right"],
  down: ["下", "down"],
  left: ["左", "left"],
  up: ["上", "up"],
  heading: ["壶嘴朝向：向{direction}", "Spout direction: {direction}"],
  loading: ["读取中…", "Loading…"],
  emptyHistory: ["还没有历史作品。倒奶后点「新一杯」即可保存。", "No saved pours yet. Pour some milk and tap New cup to save your work."],
  historyPreview: ["拉花成品", "Finished latte art"],
  historyItemError: ["作品读取失败，请重新打开历史。", "Could not load this pour. Reopen History to try again."],
  historyError: ["无法读取本机历史，请检查浏览器存储权限。", "Could not load History. Check your browser storage permissions."],
  historyArtwork: ["历史作品", "Saved pour"],
  stop: ["■ 停止", "■ Stop"],
  replay: ["▷ 回放", "▷ Replay"]
};
const localeKey='latte-studio-language';
let currentLocale='zh-CN';
try{if(localStorage.getItem(localeKey)==='en')currentLocale='en'}catch{}
function setLocale(locale){
  currentLocale=locale==='en'?'en':'zh-CN';
  try{localStorage.setItem(localeKey,currentLocale)}catch{}
}
function translate(key,values={}){
  const message=translations[key][currentLocale==='en'?1:0];
  return message.replace(/\{(\w+)\}/g,(_,name)=>values[name]);
}
function applyTranslations(){
  document.documentElement.lang=currentLocale;
  for(const node of document.querySelectorAll('[data-i18n]')){
    node.textContent=translate(node.dataset.i18n);
  }
  for(const attr of ['aria-label','title','alt']){
    const marker='data-i18n-'+attr;
    for(const node of document.querySelectorAll('['+marker+']')){
      node.setAttribute(attr,translate(node.getAttribute(marker)));
    }
  }
}
