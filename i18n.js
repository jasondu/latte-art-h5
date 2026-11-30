// Each message follows the order in supportedLocales.
const supportedLocales=['zh-CN','en','zh-TW','id','vi'];
const translations={
  nozzleWidth: ["壶嘴宽度", "Spout width", "壺嘴寬度", "Lebar cerat", "Độ rộng vòi"],
  narrower: ["更细", "Narrower", "更細", "Lebih sempit", "Hẹp hơn"],
  wider: ["更宽", "Wider", "更寬", "Lebih lebar", "Rộng hơn"],
  nozzleHelp: ["调整奶流落点的宽度。100% 为标准壶嘴。", "Adjust the width of the stream where it hits the coffee. 100% is the standard spout.", "調整奶流接觸咖啡液面時的寬度。100% 為標準壺嘴。", "Atur lebar aliran susu saat menyentuh permukaan kopi. 100% adalah lebar cerat standar.", "Điều chỉnh độ rộng dòng sữa khi chạm mặt cà phê. 100% là độ rộng vòi tiêu chuẩn."],
  pitcherLabel: ["默认壶高，上下拖动奶壶调节", "Starting pitcher height. Drag the pitcher up or down to adjust.", "起始壺高，上下拖曳奶壺即可調整", "Tinggi awal teko. Seret teko ke atas atau ke bawah untuk menyesuaikan.", "Độ cao ban đầu của ca. Kéo ca lên hoặc xuống để điều chỉnh."],
  pitcherHint: ["上下拖动奶壶调节底高", "Drag up or down to adjust the starting height", "上下拖曳奶壺以調整起始壺高", "Seret ke atas atau ke bawah untuk mengatur tinggi awal teko", "Kéo lên hoặc xuống để chỉnh độ cao ban đầu"],
  cupLabel: ["互动咖啡杯面，按住注奶，拖动拉花", "Interactive coffee surface. Hold to pour milk and drag to draw.", "互動咖啡液面，按住倒奶，拖曳拉花", "Permukaan kopi interaktif. Tekan dan tahan untuk menuang susu, lalu seret untuk membuat pola.", "Mặt cà phê tương tác. Nhấn giữ để rót sữa, rồi kéo để tạo hình."],
  replayImage: ["杯内回放", "Replay in the cup", "杯內重播", "Putar ulang di cangkir", "Phát lại trong cốc"],
  finishLabel: ["收缸，按住抬壶并收细奶流", "Finish. Hold to lift the pitcher and thin the stream.", "收缸，按住以抬高奶壺並收細奶流", "Akhiri. Tekan dan tahan untuk mengangkat teko dan menipiskan aliran susu.", "Kết thúc. Nhấn giữ để nâng ca và thu nhỏ dòng sữa."],
  stickLabel: ["注奶摇杆，上推抬壶，右推减流量，松手回正", "Pour joystick. Push up to lift, right to reduce flow. Release to recenter.", "倒奶搖桿，向上推以抬壺，向右推以減少流量，放開後回正", "Tuas tuang susu. Dorong ke atas untuk mengangkat teko dan ke kanan untuk mengurangi aliran. Lepaskan agar kembali ke tengah.", "Cần điều khiển rót sữa. Đẩy lên để nâng ca, sang phải để giảm dòng sữa. Thả ra để về giữa."],
  milkRate: ["奶流量", "Milk flow", "奶流量", "Aliran susu", "Lưu lượng sữa"],
  closeSettings: ["关闭设置", "Close settings", "關閉設定", "Tutup pengaturan", "Đóng cài đặt"],
  closeCupSizes: ["关闭杯型选择", "Close cup size picker", "關閉杯型選擇", "Tutup pilihan ukuran cangkir", "Đóng bộ chọn cỡ cốc"],
  closeLessons: ["关闭示范列表", "Close demos", "關閉示範清單", "Tutup daftar demo", "Đóng danh sách mẫu"],
  closeHistory: ["关闭历史", "Close history", "關閉歷史紀錄", "Tutup riwayat", "Đóng lịch sử"],
  close: ["关闭", "Close", "關閉", "Tutup", "Đóng"],
  historyCover: ["拉花杯面", "Latte art in the cup", "杯中的拉花", "Latte art di cangkir", "Hình latte art trong cốc"],
  artwork: ["我的咖啡拉花", "My latte art", "我的咖啡拉花", "Latte art saya", "Hình latte art của tôi"],
  appTitle: ["拉花练习台", "Latte Art Studio", "拉花練習台", "Studio Latte Art", "Phòng tập Latte Art"],
  history: ["看历史", "History", "看歷史", "Riwayat", "Lịch sử"],
  settings: ["设置", "Settings", "設定", "Pengaturan", "Cài đặt"],
  height: ["壶高", "Height", "壺高", "Tinggi", "Độ cao"],
  flow: ["流量", "Flow", "流量", "Aliran", "Dòng sữa"],
  lift: ["抬壶", "Lift", "抬壺", "Angkat", "Nâng ca"],
  lessFlow: ["减流量", "Less flow", "減流量", "Kurangi aliran", "Giảm dòng"],
  speed: ["前冲", "Push", "前衝", "Dorong", "Lực đẩy"],
  skip: ["跳过", "Skip", "略過", "Lewati", "Bỏ qua"],
  freePractice: ["自由练习", "Free practice", "自由練習", "Latihan bebas", "Tập tự do"],
  heartDemo: ["看大白心示范", "Watch heart demo", "看大白心示範", "Lihat demo hati", "Xem mẫu trái tim"],
  finish: ["收缸", "Finish", "收缸", "Akhiri", "Kết thúc"],
  newCup: ["↺ 新一杯", "↺ New cup", "↺ 新一杯", "↺ Baru", "↺ Cốc mới"],
  save: ["保存 ↓", "Save ↓", "儲存 ↓", "Simpan ↓", "Lưu ↓"],
  finishDuration: ["收缸用时", "Finish duration", "收缸時間", "Durasi akhir", "Thời gian kết thúc"],
  faster: ["更快", "Faster", "更快", "Lebih cepat", "Nhanh hơn"],
  slower: ["更慢", "Slower", "更慢", "Lebih lambat", "Chậm hơn"],
  durationHelp: ["新手模式按住「收缸」后，抬高壶嘴和收细奶流所需的时间。", "How long it takes to lift the pitcher and thin the stream when you hold Finish in beginner mode.", "在新手模式按住「收缸」後，抬高壺嘴並收細奶流所需的時間。", "Waktu untuk mengangkat cerat dan menipiskan aliran susu saat tombol Akhiri ditahan dalam mode pemula.", "Thời gian nâng vòi và thu nhỏ dòng sữa khi nhấn giữ Kết thúc ở chế độ người mới."],
  cupSize: ["选择杯型", "Cup size", "選擇杯型", "Ukuran cangkir", "Cỡ cốc"],
  cupSizeNote: ["切换杯型会开始新一杯，当前练习会存入历史。", "Changing cup size starts a new cup and saves your current pour to History.", "切換杯型會開始新的一杯，這次練習會儲存到歷史紀錄。", "Mengganti ukuran akan memulai cangkir baru dan menyimpan latihan saat ini ke riwayat.", "Đổi cỡ cốc sẽ bắt đầu cốc mới và lưu lượt tập hiện tại vào lịch sử."],
  standardCup: ["标准杯", "Standard cup", "標準杯", "Cangkir standar", "Cốc tiêu chuẩn"],
  largeCup: ["大杯", "Large cup", "大杯", "Cangkir besar", "Cốc lớn"],
  lessons: ["拉花示范", "Latte art demos", "拉花示範", "Demo latte art", "Mẫu latte art"],
  guide: ["新手引导", "Quick tutorial", "新手教學", "Panduan pemula", "Hướng dẫn nhanh"],
  lessonHeart: ["▷　大白心 · 入门", "▷ Solid heart · Beginner", "▷　大白心 · 入門", "▷ Hati penuh · Pemula", "▷ Trái tim trắng · Cơ bản"],
  lessonLayered: ["▷　千层心 · 进阶", "▷ Layered heart · Advanced", "▷　千層心 · 進階", "▷ Hati berlapis · Lanjutan", "▷ Trái tim nhiều lớp · Nâng cao"],
  lessonTulip: ["▷　三层郁金香 · 进阶", "▷ Three-tier tulip · Advanced", "▷　三層鬱金香 · 進階", "▷ Tulip tiga lapis · Lanjutan", "▷ Tulip ba tầng · Nâng cao"],
  historyTitle: ["拉花历史", "Pour history", "拉花歷史", "Riwayat latte art", "Lịch sử latte art"],
  viewerTitle: ["本杯回放", "Cup replay", "本杯重播", "Putar ulang cangkir", "Phát lại cốc này"],
  historyPlay: ["▷ 在杯中回放", "▷ Replay in cup", "▷ 在杯中重播", "▷ Putar ulang di cangkir", "▷ Phát lại trong cốc"],
  saveHelp: ["长按图片即可保存", "Press and hold the image to save it", "長按圖片即可儲存", "Tekan dan tahan gambar untuk menyimpan", "Nhấn giữ ảnh để lưu"],
  returnPractice: ["返回练习", "Back to practice", "返回練習", "Kembali berlatih", "Quay lại tập"],
  advanced: ["进阶模式", "Advanced mode", "進階模式", "Mode lanjutan", "Chế độ nâng cao"],
  language: ["界面语言", "Language", "介面語言", "Bahasa", "Ngôn ngữ"],
  archiveError: ["历史保存失败，当前作品已保留。请检查浏览器存储空间后重试。", "Could not save to History. Your current cup is still here. Check browser storage and try again.", "無法儲存到歷史紀錄，這杯作品已保留。請檢查瀏覽器的儲存空間後再試。", "Gagal menyimpan ke riwayat. Cangkir ini masih tersedia. Periksa penyimpanan peramban dan coba lagi.", "Không thể lưu vào lịch sử. Cốc hiện tại vẫn còn. Hãy kiểm tra bộ nhớ trình duyệt rồi thử lại."],
  stopDemo: ["停止示范", "Stop demo", "停止示範", "Hentikan demo", "Dừng mẫu"],
  demos: ["看示范", "Demos", "看示範", "Demo", "Xem mẫu"],
  guidePourTitle: ["1 / 3 · 倒奶", "1 / 3 · Pour", "1 / 3 · 倒奶", "1 / 3 · Tuang susu", "1 / 3 · Rót sữa"],
  guidePour: ["按住杯面上标出的圆圈，看到白色奶泡后松手。", "Hold the circle on the coffee surface. Release when white foam appears.", "按住液面上標示的圓圈，看到白色奶泡後放開。", "Tekan dan tahan lingkaran di permukaan kopi. Lepaskan saat busa putih muncul.", "Nhấn giữ vòng tròn trên mặt cà phê. Thả ra khi thấy bọt sữa trắng."],
  guideStickTitle: ["2 / 3 · 试摇杆", "2 / 3 · Try the joystick", "2 / 3 · 試用搖桿", "2 / 3 · Coba tuas", "2 / 3 · Thử cần điều khiển"],
  guideStick: ["把左下角摇杆往右上推，看看右上角壶高上升、流量下降，然后松手。", "Push the bottom-left joystick up and right. Watch the pitcher rise and the flow drop, then release.", "將左下角搖桿推向右上方，看到右上角的壺高上升、流量降低後放開。", "Dorong tuas di kiri bawah ke kanan atas. Perhatikan teko naik dan aliran mengecil, lalu lepaskan.", "Đẩy cần ở góc dưới trái lên phía trên bên phải. Khi thấy ca nâng lên và dòng sữa giảm, hãy thả ra."],
  guideCutTitle: ["3 / 3 · 收线", "3 / 3 · Cut through", "3 / 3 · 收線", "3 / 3 · Tarik garis akhir", "3 / 3 · Kéo nét kết"],
  guideCutStick: ["一指按住杯面的虚线起点，另一指把摇杆轻推向右上，再沿线划过奶泡。", "Hold the start of the dashed line with one finger. With another finger, push the joystick gently up and right, then trace the line through the foam.", "一指按住液面虛線的起點，另一指將搖桿輕推向右上方，再沿虛線劃過奶泡。", "Tahan awal garis putus-putus dengan satu jari. Dengan jari lain, dorong tuas perlahan ke kanan atas, lalu ikuti garis melintasi busa.", "Một ngón tay giữ đầu đường nét đứt, ngón kia đẩy nhẹ cần lên phía trên bên phải, rồi kéo theo đường qua lớp bọt."],
  guideDoneTitle: ["完成练习", "Practice complete", "練習完成", "Latihan selesai", "Đã tập xong"],
  guideDone: ["这杯拉花留在杯里。可以继续练习，也可以看大白心怎么拉。", "Keep practicing with this cup or watch how to pour a solid heart.", "這杯拉花會留在杯中。你可以繼續練習，或觀看大白心示範。", "Lanjutkan berlatih di cangkir ini atau lihat demo cara menuang pola hati penuh.", "Tiếp tục tập với cốc này hoặc xem cách rót hình trái tim trắng."],
  guideFinishTitle: ["2 / 3 · 试收缸", "2 / 3 · Try finishing", "2 / 3 · 試用收缸", "2 / 3 · Coba akhiri", "2 / 3 · Thử kết thúc"],
  guideFinish: ["按住左下角「收缸」，等右上角的壶高升起、流量变小，再松手。", "Hold Finish at the bottom left. Wait for the pitcher to rise and the flow to drop, then release.", "按住左下角的「收缸」，等右上角的壺高上升、流量降低後放開。", "Tahan tombol Akhiri di kiri bawah. Tunggu teko naik dan aliran mengecil, lalu lepaskan.", "Nhấn giữ nút Kết thúc ở góc dưới trái. Chờ ca nâng lên và dòng sữa giảm, rồi thả ra."],
  guideCutFinish: ["一指按住杯面的虚线起点，另一指按住「收缸」，等奶流收细后沿线划过花心。", "Hold the start of the dashed line with one finger and Finish with another. Once the stream thins, trace the line through the center.", "一指按住液面虛線的起點，另一指按住「收缸」。等奶流變細後，沿線劃過花心。", "Tahan awal garis putus-putus dengan satu jari dan tombol Akhiri dengan jari lain. Saat aliran menipis, ikuti garis melintasi tengah pola.", "Một ngón tay giữ đầu đường nét đứt, ngón kia giữ nút Kết thúc. Khi dòng sữa nhỏ lại, kéo theo đường qua tâm hình."],
  guideCutMouse: ["拖右上角奶缸调高壶嘴，调低流量，再按住杯面从右往左划过奶泡。", "Drag the pitcher up to raise its spout, reduce the flow, then press and drag right to left through the foam.", "將右上角奶壺往上拖曳以抬高壺嘴，調低流量，再按住液面從右往左劃過奶泡。", "Seret teko ke atas untuk mengangkat cerat, kurangi aliran, lalu tekan dan seret dari kanan ke kiri melintasi busa.", "Kéo ca ở góc trên phải lên để nâng vòi, giảm dòng sữa, rồi nhấn và kéo từ phải sang trái qua lớp bọt."],
  slow: ["慢", "Slow", "慢", "Pelan", "Chậm"],
  medium: ["中", "Med", "中", "Sedang", "Vừa"],
  fast: ["快", "Fast", "快", "Cepat", "Nhanh"],
  veryFast: ["极快", "Max", "極快", "Maks.", "Tối đa"],
  seconds: ["{value} 秒", "{value} s", "{value} 秒", "{value} dtk", "{value} giây"],
  right: ["右", "right", "右", "kanan", "phải"],
  down: ["下", "down", "下", "bawah", "xuống"],
  left: ["左", "left", "左", "kiri", "trái"],
  up: ["上", "up", "上", "atas", "lên"],
  heading: ["壶嘴朝向：向{direction}", "Spout direction: {direction}", "壺嘴方向：向{direction}", "Arah cerat: {direction}", "Hướng vòi: {direction}"],
  loading: ["读取中…", "Loading…", "讀取中…", "Memuat…", "Đang tải…"],
  emptyHistory: ["还没有历史作品。倒奶后点「新一杯」即可保存。", "No saved pours yet. Pour some milk and tap New cup to save your work.", "還沒有歷史作品。倒奶後點選「新一杯」即可儲存。", "Belum ada karya tersimpan. Tuang susu, lalu pilih Baru untuk menyimpan karya ini.", "Chưa có tác phẩm đã lưu. Rót sữa rồi chọn Cốc mới để lưu."],
  historyPreview: ["拉花成品", "Finished latte art", "拉花成品", "Hasil latte art", "Tác phẩm latte art"],
  historyItemError: ["作品读取失败，请重新打开历史。", "Could not load this pour. Reopen History to try again.", "無法讀取這杯作品，請重新開啟歷史紀錄。", "Karya ini tidak dapat dimuat. Buka kembali riwayat untuk mencoba lagi.", "Không thể mở tác phẩm này. Hãy mở lại lịch sử để thử lại."],
  historyError: ["无法读取本机历史，请检查浏览器存储权限。", "Could not load History. Check your browser storage permissions.", "無法讀取本機歷史紀錄，請檢查瀏覽器的儲存權限。", "Riwayat tidak dapat dimuat. Periksa izin penyimpanan peramban.", "Không thể tải lịch sử. Hãy kiểm tra quyền lưu trữ của trình duyệt."],
  historyArtwork: ["历史作品", "Saved pour", "歷史作品", "Karya tersimpan", "Tác phẩm đã lưu"],
  stop: ["■ 停止", "■ Stop", "■ 停止", "■ Berhenti", "■ Dừng"],
  replay: ["▷ 回放", "▷ Replay", "▷ 重播", "▷ Putar ulang", "▷ Phát lại"]
};
const localeKey='latte-studio-language';
function detectLocale(preferences){
  for(const preference of preferences){
    const [languageTag,...subtags]=preference.toLowerCase().split('-');
    if(languageTag==='zh'){
      if(subtags.includes('hant'))return 'zh-TW';
      if(subtags.includes('hans'))return 'zh-CN';
      return subtags.some(tag=>['tw','hk','mo'].includes(tag))?'zh-TW':'zh-CN';
    }
    const language=languageTag==='in'?'id':languageTag;
    if(supportedLocales.includes(language))return language;
  }
  return 'en';
}
let currentLocale=detectLocale(navigator.languages?.length?navigator.languages:[navigator.language||'']);
try{
  const saved=localStorage.getItem(localeKey);
  if(supportedLocales.includes(saved))currentLocale=saved;
}catch{}
function setLocale(locale){
  if(!supportedLocales.includes(locale))return;
  currentLocale=locale;
  try{localStorage.setItem(localeKey,currentLocale)}catch{}
}
function translate(key,values={}){
  const message=translations[key][supportedLocales.indexOf(currentLocale)];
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
