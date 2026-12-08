// Each message follows the order in supportedLocales.
const supportedLocales=['zh-CN','en','zh-TW','id','vi','th'];
const translations={
  needleTool: ["雕花针", "Etching pen", "雕花針", "Pena latte", "Bút vẽ latte", "เข็มวาดลาย"],
  needleHint: ["拖动杯面上的奶泡和咖啡纹路", "Drag the foam and crema on the coffee surface", "拖曳杯面上的奶泡和咖啡紋路", "Seret busa dan crema di permukaan kopi", "Kéo bọt sữa và lớp crema trên mặt cà phê", "ลากฟองนมและครีมาบนผิวกาแฟ"],
  nozzleWidth: ["壶嘴宽度", "Spout width", "壺嘴寬度", "Lebar cerat", "Độ rộng vòi", "ความกว้างปากเหยือก"],
  narrower: ["更细", "Narrower", "更細", "Lebih sempit", "Hẹp hơn", "แคบลง"],
  wider: ["更宽", "Wider", "更寬", "Lebih lebar", "Rộng hơn", "กว้างขึ้น"],
  nozzleHelp: ["调整奶流落点的宽度。100% 为标准壶嘴。", "Adjust the width of the stream where it hits the coffee. 100% is the standard spout.", "調整奶流接觸咖啡液面時的寬度。100% 為標準壺嘴。", "Atur lebar aliran susu saat menyentuh permukaan kopi. 100% adalah lebar cerat standar.", "Điều chỉnh độ rộng dòng sữa khi chạm mặt cà phê. 100% là độ rộng vòi tiêu chuẩn.", "ปรับความกว้างของสายนมเมื่อแตะผิวกาแฟ ค่า 100% คือความกว้างมาตรฐาน"],
  pitcherLabel: ["默认壶高，上下拖动奶壶调节", "Starting pitcher height. Drag the pitcher up or down to adjust.", "起始壺高，上下拖曳奶壺即可調整", "Tinggi awal teko. Seret teko ke atas atau ke bawah untuk menyesuaikan.", "Độ cao ban đầu của ca. Kéo ca lên hoặc xuống để điều chỉnh.", "ความสูงเริ่มต้นของเหยือก ลากเหยือกขึ้นหรือลงเพื่อปรับ"],
  pitcherHint: ["上下拖动奶壶调节底高", "Drag up or down to adjust the starting height", "上下拖曳奶壺以調整起始壺高", "Seret ke atas atau ke bawah untuk mengatur tinggi awal teko", "Kéo lên hoặc xuống để chỉnh độ cao ban đầu", "ลากเหยือกขึ้นหรือลงเพื่อปรับความสูงเริ่มต้น"],
  cupLabel: ["互动咖啡杯面，按住注奶，拖动拉花", "Interactive coffee surface. Hold to pour milk and drag to draw.", "互動咖啡液面，按住倒奶，拖曳拉花", "Permukaan kopi interaktif. Tekan dan tahan untuk menuang susu, lalu seret untuk membuat pola.", "Mặt cà phê tương tác. Nhấn giữ để rót sữa, rồi kéo để tạo hình.", "ผิวกาแฟแบบโต้ตอบ กดค้างเพื่อเทนม แล้วลากเพื่อสร้างลาย"],
  replayImage: ["杯内回放", "Replay in the cup", "杯內重播", "Putar ulang di cangkir", "Phát lại trong cốc", "เล่นซ้ำในถ้วย"],
  finishLabel: ["收缸，按住抬壶并收细奶流", "Finish. Hold to lift the pitcher and thin the stream.", "收缸，按住以抬高奶壺並收細奶流", "Akhiri. Tekan dan tahan untuk mengangkat teko dan menipiskan aliran susu.", "Kết thúc. Nhấn giữ để nâng ca và thu nhỏ dòng sữa.", "จบการเท กดค้างเพื่อยกเหยือกและลดขนาดสายนม"],
  stickLabel: ["注奶摇杆，上推抬壶，右推减流量，松手回正", "Pour joystick. Push up to lift, right to reduce flow. Release to recenter.", "倒奶搖桿，向上推以抬壺，向右推以減少流量，放開後回正", "Tuas tuang susu. Dorong ke atas untuk mengangkat teko dan ke kanan untuk mengurangi aliran. Lepaskan agar kembali ke tengah.", "Cần điều khiển rót sữa. Đẩy lên để nâng ca, sang phải để giảm dòng sữa. Thả ra để về giữa.", "คันโยกเทนม ดันขึ้นเพื่อยกเหยือก ดันขวาเพื่อลดการไหล ปล่อยเพื่อกลับตำแหน่งกลาง"],
  milkRate: ["奶流量", "Milk flow", "奶流量", "Aliran susu", "Lưu lượng sữa", "อัตราการไหลของนม"],
  closeSettings: ["关闭设置", "Close settings", "關閉設定", "Tutup pengaturan", "Đóng cài đặt", "ปิดการตั้งค่า"],
  closeCupSizes: ["关闭杯型选择", "Close cup size picker", "關閉杯型選擇", "Tutup pilihan ukuran cangkir", "Đóng bộ chọn cỡ cốc", "ปิดตัวเลือกขนาดถ้วย"],
  closeLessons: ["关闭示范列表", "Close demos", "關閉示範清單", "Tutup daftar demo", "Đóng danh sách mẫu", "ปิดรายการสาธิต"],
  closeHistory: ["关闭历史", "Close history", "關閉歷史紀錄", "Tutup riwayat", "Đóng lịch sử", "ปิดประวัติ"],
  close: ["关闭", "Close", "關閉", "Tutup", "Đóng", "ปิด"],
  historyCover: ["拉花杯面", "Latte art in the cup", "杯中的拉花", "Latte art di cangkir", "Hình latte art trong cốc", "ลาเต้อาร์ตในถ้วย"],
  artwork: ["我的咖啡拉花", "My latte art", "我的咖啡拉花", "Latte art saya", "Hình latte art của tôi", "ลาเต้อาร์ตของฉัน"],
  appTitle: ["拉花练习台", "Latte Art Studio", "拉花練習台", "Studio Latte Art", "Phòng tập Latte Art", "สตูดิโอลาเต้อาร์ต"],
  metaDescription: ["免费在线拉花练习。拉花练习台 / Latte Art Studio（Pour Studio）是浏览器里的 latte art simulator：按住杯面注奶，拖动奶流铺花，抬壶划过即可收线。提供爱心与郁金香示范。", "Free online latte art practice. 拉花练习台 / Latte Art Studio (Pour Studio) is a browser latte art simulator: hold to pour, drag the stream, and lift to cut a line. Heart and tulip demos. 在线拉花练习.", "免費線上拉花練習。拉花练习台 / Latte Art Studio（Pour Studio）是瀏覽器裡的 latte art simulator：按住注奶、拖動奶流、抬壺收線。含愛心與鬱金香示範，支持在线拉花练习。", "Latihan latte art gratis di browser. 拉花练习台 / Latte Art Studio (Pour Studio) adalah latte art simulator: tahan untuk menuang, seret aliran, angkat untuk menarik garis. Demo hati dan tulip. 在线拉花练习.", "Luyện latte art miễn phí trên trình duyệt. 拉花练习台 / Latte Art Studio (Pour Studio) là latte art simulator: nhấn giữ để rót, kéo dòng sữa, nâng ca để kẻ nét. Có mẫu trái tim và tulip. 在线拉花练习.", "ฝึกลาเต้อาร์ตฟรีบนเบราว์เซอร์ 拉花练习台 / Latte Art Studio (Pour Studio) เป็น latte art simulator กดค้างเพื่อเท ลากสายนม แล้วยกเหยือกเพื่อลากเส้นปิดลาย มีสาธิตหัวใจและทิวลิป 在线拉花练习"],
  siteIntro: ["拉花练习台 / Latte Art Studio（Pour Studio）是一款免费的在线拉花练习工具，也是在浏览器中运行的 latte art simulator。按住咖啡杯面开始注奶，拖动奶流铺开图案，再抬高奶壶、收细奶流，从图案中心划过即可收出一条线。内置大白心与三层郁金香示范。", "拉花练习台 / Latte Art Studio (Pour Studio) is a free browser latte art simulator for 在线拉花练习. Hold the cup to pour, drag the stream to lay down a pattern, then lift the pitcher and thin the flow to cut a line through the design. Heart and tulip demos are included.", "拉花练习台 / Latte Art Studio（Pour Studio）是一款免費的瀏覽器拉花練習工具，也是 latte art simulator，可用來在线拉花练习。按住杯面注奶，拖動奶流鋪出圖案，再抬高奶壺、收細奶流，從圖案中心劃過即可收出一條線。內建大白心與三層鬱金香示範。", "拉花练习台 / Latte Art Studio (Pour Studio) adalah alat latihan latte art gratis di browser, sekaligus latte art simulator untuk 在线拉花练习. Tahan permukaan cangkir untuk menuang, seret aliran untuk membentuk pola, lalu angkat teko dan tipiskan aliran untuk menarik garis. Tersedia demo hati dan tulip.", "拉花练习台 / Latte Art Studio (Pour Studio) là công cụ luyện latte art miễn phí trên trình duyệt, một latte art simulator cho 在线拉花练习. Nhấn giữ mặt cốc để rót, kéo dòng sữa để tạo hình, rồi nâng ca và thu nhỏ dòng để kẻ một đường cắt. Có mẫu trái tim và tulip.", "拉花练习台 / Latte Art Studio (Pour Studio) เป็นเครื่องมือฝึกลาเต้อาร์ตฟรีบนเบราว์เซอร์ และเป็น latte art simulator สำหรับ在线拉花练习 กดค้างที่ผิวกาแฟเพื่อเทนม ลากสายนมเพื่อสร้างลาย แล้วยกเหยือกพร้อมลดการไหลเพื่อลากเส้นปิดลาย มีสาธิตหัวใจและทิวลิป"],
  history: ["看历史", "History", "看歷史", "Riwayat", "Lịch sử", "ประวัติ"],
  settings: ["设置", "Settings", "設定", "Pengaturan", "Cài đặt", "ตั้งค่า"],
  height: ["壶高", "Height", "壺高", "Tinggi", "Độ cao", "ความสูง"],
  flow: ["流量", "Flow", "流量", "Aliran", "Dòng sữa", "การไหล"],
  lift: ["抬壶", "Lift", "抬壺", "Angkat", "Nâng ca", "ยกเหยือก"],
  lessFlow: ["减流量", "Less flow", "減流量", "Kurangi aliran", "Giảm dòng", "ลดการไหล"],
  speed: ["前冲", "Push", "前衝", "Dorong", "Lực đẩy", "แรงดัน"],
  skip: ["跳过", "Skip", "略過", "Lewati", "Bỏ qua", "ข้าม"],
  freePractice: ["自由练习", "Free practice", "自由練習", "Latihan bebas", "Tập tự do", "ฝึกอิสระ"],
  heartDemo: ["看大白心示范", "Watch heart demo", "看大白心示範", "Lihat demo hati", "Xem mẫu trái tim", "ดูสาธิตลายหัวใจ"],
  finish: ["收缸", "Finish", "收缸", "Akhiri", "Kết thúc", "จบการเท"],
  newCup: ["再来一杯", "New cup", "再來一杯", "Baru", "Cốc mới", "ถ้วยใหม่"],
  save: ["保存", "Save", "儲存", "Simpan", "Lưu", "บันทึก"],
  finishDuration: ["收缸用时", "Finish duration", "收缸時間", "Durasi akhir", "Thời gian kết thúc", "เวลาจบการเท"],
  faster: ["更快", "Faster", "更快", "Lebih cepat", "Nhanh hơn", "เร็วขึ้น"],
  slower: ["更慢", "Slower", "更慢", "Lebih lambat", "Chậm hơn", "ช้าลง"],
  durationHelp: ["新手模式按住「收缸」后，抬高壶嘴和收细奶流所需的时间。", "How long it takes to lift the pitcher and thin the stream when you hold Finish in beginner mode.", "在新手模式按住「收缸」後，抬高壺嘴並收細奶流所需的時間。", "Waktu untuk mengangkat cerat dan menipiskan aliran susu saat tombol Akhiri ditahan dalam mode pemula.", "Thời gian nâng vòi và thu nhỏ dòng sữa khi nhấn giữ Kết thúc ở chế độ người mới.", "เวลาที่ใช้ยกปากเหยือกและลดขนาดสายนมเมื่อกดปุ่มจบการเทค้างไว้ในโหมดผู้เริ่มต้น"],
  cupSize: ["选择杯型", "Cup size", "選擇杯型", "Ukuran cangkir", "Cỡ cốc", "ขนาดถ้วย"],
  cupSizeNote: ["切换杯型会开始新一杯，当前练习会存入历史。", "Changing cup size starts a new cup and saves your current pour to History.", "切換杯型會開始新的一杯，這次練習會儲存到歷史紀錄。", "Mengganti ukuran akan memulai cangkir baru dan menyimpan latihan saat ini ke riwayat.", "Đổi cỡ cốc sẽ bắt đầu cốc mới và lưu lượt tập hiện tại vào lịch sử.", "เมื่อเปลี่ยนขนาดถ้วย ระบบจะเริ่มถ้วยใหม่และบันทึกการฝึกครั้งนี้ไว้ในประวัติ"],
  standardCup: ["标准杯", "Standard cup", "標準杯", "Cangkir standar", "Cốc tiêu chuẩn", "ถ้วยมาตรฐาน"],
  largeCup: ["大杯", "Large cup", "大杯", "Cangkir besar", "Cốc lớn", "ถ้วยใหญ่"],
  lessons: ["拉花示范", "Latte art demos", "拉花示範", "Demo latte art", "Mẫu latte art", "สาธิตลาเต้อาร์ต"],
  guide: ["新手引导", "Quick tutorial", "新手教學", "Panduan pemula", "Hướng dẫn nhanh", "คู่มือสำหรับผู้เริ่มต้น"],
  lessonHeart: ["▷　大白心 · 入门", "▷ Solid heart · Beginner", "▷　大白心 · 入門", "▷ Hati penuh · Pemula", "▷ Trái tim trắng · Cơ bản", "▷ หัวใจสีขาว · พื้นฐาน"],
  lessonLayered: ["▷　千层心 · 进阶", "▷ Layered heart · Advanced", "▷　千層心 · 進階", "▷ Hati berlapis · Lanjutan", "▷ Trái tim nhiều lớp · Nâng cao", "▷ หัวใจหลายชั้น · ขั้นสูง"],
  lessonTulip: ["▷　三层郁金香 · 进阶", "▷ Three-tier tulip · Advanced", "▷　三層鬱金香 · 進階", "▷ Tulip tiga lapis · Lanjutan", "▷ Tulip ba tầng · Nâng cao", "▷ ทิวลิปสามชั้น · ขั้นสูง"],
  historyTitle: ["拉花历史", "Pour history", "拉花歷史", "Riwayat latte art", "Lịch sử latte art", "ประวัติการทำลาเต้อาร์ต"],
  viewerTitle: ["本杯回放", "Cup replay", "本杯重播", "Putar ulang cangkir", "Phát lại cốc này", "เล่นซ้ำถ้วยนี้"],
  historyPlay: ["▷ 在杯中回放", "▷ Replay in cup", "▷ 在杯中重播", "▷ Putar ulang di cangkir", "▷ Phát lại trong cốc", "▷ เล่นซ้ำในถ้วย"],
  saveHelp: ["长按图片即可保存", "Press and hold the image to save it", "長按圖片即可儲存", "Tekan dan tahan gambar untuk menyimpan", "Nhấn giữ ảnh để lưu", "กดรูปค้างไว้เพื่อบันทึก"],
  resultTitle: ["这杯完成了", "This cup is finished", "這杯完成了", "Cangkir ini selesai", "Cốc này đã xong", "ถ้วยนี้เสร็จแล้ว"],
  artworkReady: ["我的拉花", "My latte art", "我的拉花", "Latte art saya", "Latte art của tôi", "ลาเต้อาร์ตของฉัน"],
  shareArt: ["分享我的拉花", "Share my latte art", "分享我的拉花", "Bagikan latte art saya", "Chia sẻ latte art của tôi", "แชร์ลาเต้อาร์ตของฉัน"],
  shareText: ["我在拉花练习台完成了这杯拉花", "I finished this cup in Latte Art Studio", "我在拉花練習台完成了這杯拉花", "Saya menyelesaikan cangkir ini di Studio Latte Art", "Tôi đã hoàn thành cốc này trong Phòng tập Latte Art", "ฉันทำถ้วยนี้เสร็จในสตูดิโอลาเต้อาร์ต"],
  copyLink: ["复制链接", "Copy link", "複製連結", "Salin tautan", "Sao chép liên kết", "คัดลอกลิงก์"],
  shareFacebook: ["分享到 Facebook", "Share on Facebook", "分享到 Facebook", "Bagikan ke Facebook", "Chia sẻ lên Facebook", "แชร์ไปที่ Facebook"],
  imageSaved: ["图片已下载", "Image downloaded", "圖片已下載", "Gambar diunduh", "Đã tải ảnh xuống", "ดาวน์โหลดรูปแล้ว"],
  shareDone: ["已分享", "Shared", "已分享", "Dibagikan", "Đã chia sẻ", "แชร์แล้ว"],
  linkCopied: ["链接已复制", "Link copied", "連結已複製", "Tautan disalin", "Đã sao chép liên kết", "คัดลอกลิงก์แล้ว"],
  linkCopyFailed: ["未能复制链接", "Could not copy the link", "未能複製連結", "Tautan tidak dapat disalin", "Không sao chép được liên kết", "คัดลอกลิงก์ไม่สำเร็จ"],
  shareUseFallback: ["请用「复制链接」或「分享到 Facebook」", "Use Copy link or Share on Facebook", "請用「複製連結」或「分享到 Facebook」", "Gunakan Salin tautan atau Bagikan ke Facebook", "Hãy dùng Sao chép liên kết hoặc Chia sẻ lên Facebook", "ใช้คัดลอกลิงก์หรือแชร์ไปที่ Facebook"],
  returnPractice: ["返回练习", "Back to practice", "返回練習", "Kembali berlatih", "Quay lại tập", "กลับไปฝึก"],
  installTitle: ["保存到桌面", "Save to your home screen", "儲存到桌面", "Simpan ke layar utama", "Lưu ra màn hình chính", "บันทึกลงหน้าจอหลัก"],
  installBody: ["把拉花练习台放到主屏幕，下次打开更快。", "Add Latte Art Studio to your home screen so it is easier to open next time.", "把拉花練習台放到主畫面，下次打開更快。", "Tambahkan Studio Latte Art ke layar utama agar lain kali lebih mudah dibuka.", "Thêm Phòng tập Latte Art vào màn hình chính để lần sau mở nhanh hơn.", "เพิ่มสตูดิโอลาเต้อาร์ตลงหน้าจอหลัก เพื่อเปิดได้เร็วขึ้นในครั้งถัดไป"],
  installAction: ["添加到主屏幕", "Add to home screen", "添加到主畫面", "Tambahkan ke layar utama", "Thêm vào màn hình chính", "เพิ่มไปที่หน้าจอหลัก"],
  installLater: ["暂不", "Not now", "暫不", "Nanti saja", "Để sau", "ไว้ทีหลัง"],
  installIosTitle: ["添加到主屏幕", "Add to your home screen", "添加到主畫面", "Tambahkan ke layar utama", "Thêm vào màn hình chính", "เพิ่มไปที่หน้าจอหลัก"],
  installIosBody: ["点底部分享按钮，再选「添加到主屏幕」。", "Tap the Share button, then choose Add to Home Screen.", "點底部分享按鈕，再選「加入主畫面」。", "Ketuk tombol Bagikan, lalu pilih Tambahkan ke Layar Utama.", "Nhấn nút Chia sẻ, rồi chọn Thêm vào Màn hình chính.", "แตะปุ่มแชร์ แล้วเลือกเพิ่มไปที่หน้าจอโฮม"],
  installClose: ["关闭安装提示", "Close install tip", "關閉安裝提示", "Tutup petunjuk pemasangan", "Đóng gợi ý cài đặt", "ปิดคำแนะนำการติดตั้ง"],
  advanced: ["进阶模式", "Advanced mode", "進階模式", "Mode lanjutan", "Chế độ nâng cao", "โหมดขั้นสูง"],
  language: ["界面语言", "Language", "介面語言", "Bahasa", "Ngôn ngữ", "ภาษาที่แสดง"],
  archiveError: ["历史保存失败，当前作品已保留。请检查浏览器存储空间后重试。", "Could not save to History. Your current cup is still here. Check browser storage and try again.", "無法儲存到歷史紀錄，這杯作品已保留。請檢查瀏覽器的儲存空間後再試。", "Gagal menyimpan ke riwayat. Cangkir ini masih tersedia. Periksa penyimpanan peramban dan coba lagi.", "Không thể lưu vào lịch sử. Cốc hiện tại vẫn còn. Hãy kiểm tra bộ nhớ trình duyệt rồi thử lại.", "บันทึกลงประวัติไม่สำเร็จ ถ้วยปัจจุบันยังอยู่ โปรดตรวจสอบพื้นที่เก็บข้อมูลของเบราว์เซอร์แล้วลองอีกครั้ง"],
  stopDemo: ["停止示范", "Stop demo", "停止示範", "Hentikan demo", "Dừng mẫu", "หยุดสาธิต"],
  demos: ["看示范", "Demos", "看示範", "Demo", "Xem mẫu", "ดูสาธิต"],
  guidePourTitle: ["1 / 3 · 倒奶", "1 / 3 · Pour", "1 / 3 · 倒奶", "1 / 3 · Tuang susu", "1 / 3 · Rót sữa", "1 / 3 · เทนม"],
  guidePour: ["按住杯面上标出的圆圈，看到白色奶泡后松手。", "Hold the circle on the coffee surface. Release when white foam appears.", "按住液面上標示的圓圈，看到白色奶泡後放開。", "Tekan dan tahan lingkaran di permukaan kopi. Lepaskan saat busa putih muncul.", "Nhấn giữ vòng tròn trên mặt cà phê. Thả ra khi thấy bọt sữa trắng.", "กดวงกลมบนผิวกาแฟค้างไว้ เมื่อเห็นฟองนมสีขาวแล้วให้ปล่อย"],
  guideStickTitle: ["2 / 3 · 试摇杆", "2 / 3 · Try the joystick", "2 / 3 · 試用搖桿", "2 / 3 · Coba tuas", "2 / 3 · Thử cần điều khiển", "2 / 3 · ลองใช้คันโยก"],
  guideStick: ["把左下角摇杆往右上推，看看右上角壶高上升、流量下降，然后松手。", "Push the bottom-left joystick up and right. Watch the pitcher rise and the flow drop, then release.", "將左下角搖桿推向右上方，看到右上角的壺高上升、流量降低後放開。", "Dorong tuas di kiri bawah ke kanan atas. Perhatikan teko naik dan aliran mengecil, lalu lepaskan.", "Đẩy cần ở góc dưới trái lên phía trên bên phải. Khi thấy ca nâng lên và dòng sữa giảm, hãy thả ra.", "ดันคันโยกมุมซ้ายล่างเฉียงขึ้นขวา ดูเหยือกยกสูงขึ้นและสายนมไหลน้อยลง แล้วปล่อย"],
  guideCutTitle: ["3 / 3 · 收线", "3 / 3 · Cut through", "3 / 3 · 收線", "3 / 3 · Tarik garis akhir", "3 / 3 · Kéo nét kết", "3 / 3 · ลากเส้นปิดลาย"],
  guideCutStick: ["一指按住杯面的虚线起点，另一指把摇杆轻推向右上，再沿线划过奶泡。", "Hold the start of the dashed line with one finger. With another finger, push the joystick gently up and right, then trace the line through the foam.", "一指按住液面虛線的起點，另一指將搖桿輕推向右上方，再沿虛線劃過奶泡。", "Tahan awal garis putus-putus dengan satu jari. Dengan jari lain, dorong tuas perlahan ke kanan atas, lalu ikuti garis melintasi busa.", "Một ngón tay giữ đầu đường nét đứt, ngón kia đẩy nhẹ cần lên phía trên bên phải, rồi kéo theo đường qua lớp bọt.", "ใช้นิ้วหนึ่งกดที่จุดเริ่มต้นของเส้นประ อีกนิ้วดันคันโยกเฉียงขึ้นขวาเบา ๆ แล้วลากตามเส้นผ่านฟองนม"],
  guideDoneTitle: ["完成练习", "Practice complete", "練習完成", "Latihan selesai", "Đã tập xong", "ฝึกเสร็จแล้ว"],
  guideDone: ["这杯拉花留在杯里。可以继续练习，也可以看大白心怎么拉。", "Keep practicing with this cup or watch how to pour a solid heart.", "這杯拉花會留在杯中。你可以繼續練習，或觀看大白心示範。", "Lanjutkan berlatih di cangkir ini atau lihat demo cara menuang pola hati penuh.", "Tiếp tục tập với cốc này hoặc xem cách rót hình trái tim trắng.", "ฝึกต่อในถ้วยนี้ได้ หรือดูสาธิตวิธีเทลายหัวใจสีขาว"],
  guideFinishTitle: ["2 / 3 · 试收缸", "2 / 3 · Try finishing", "2 / 3 · 試用收缸", "2 / 3 · Coba akhiri", "2 / 3 · Thử kết thúc", "2 / 3 · ลองจบการเท"],
  guideFinish: ["按住左下角「收缸」，等右上角的壶高升起、流量变小，再松手。", "Hold Finish at the bottom left. Wait for the pitcher to rise and the flow to drop, then release.", "按住左下角的「收缸」，等右上角的壺高上升、流量降低後放開。", "Tahan tombol Akhiri di kiri bawah. Tunggu teko naik dan aliran mengecil, lalu lepaskan.", "Nhấn giữ nút Kết thúc ở góc dưới trái. Chờ ca nâng lên và dòng sữa giảm, rồi thả ra.", "กดปุ่มจบการเทที่มุมซ้ายล่างค้างไว้ รอให้เหยือกยกขึ้นและสายนมเล็กลง แล้วปล่อย"],
  guideCutFinish: ["一指按住杯面的虚线起点，另一指按住「收缸」，等奶流收细后沿线划过花心。", "Hold the start of the dashed line with one finger and Finish with another. Once the stream thins, trace the line through the center.", "一指按住液面虛線的起點，另一指按住「收缸」。等奶流變細後，沿線劃過花心。", "Tahan awal garis putus-putus dengan satu jari dan tombol Akhiri dengan jari lain. Saat aliran menipis, ikuti garis melintasi tengah pola.", "Một ngón tay giữ đầu đường nét đứt, ngón kia giữ nút Kết thúc. Khi dòng sữa nhỏ lại, kéo theo đường qua tâm hình.", "ใช้นิ้วหนึ่งกดจุดเริ่มต้นของเส้นประ อีกนิ้วกดปุ่มจบการเทค้างไว้ พอสายนมเล็กลงให้ลากตามเส้นผ่านกลางลาย"],
  guideCutMouse: ["拖右上角奶缸调高壶嘴，调低流量，再按住杯面从右往左划过奶泡。", "Drag the pitcher up to raise its spout, reduce the flow, then press and drag right to left through the foam.", "將右上角奶壺往上拖曳以抬高壺嘴，調低流量，再按住液面從右往左劃過奶泡。", "Seret teko ke atas untuk mengangkat cerat, kurangi aliran, lalu tekan dan seret dari kanan ke kiri melintasi busa.", "Kéo ca ở góc trên phải lên để nâng vòi, giảm dòng sữa, rồi nhấn và kéo từ phải sang trái qua lớp bọt.", "ลากเหยือกที่มุมขวาบนขึ้นเพื่อยกปากเหยือก ลดการไหล จากนั้นกดและลากจากขวาไปซ้ายผ่านฟองนม"],
  slow: ["慢", "Slow", "慢", "Pelan", "Chậm", "ช้า"],
  medium: ["中", "Med", "中", "Sedang", "Vừa", "กลาง"],
  fast: ["快", "Fast", "快", "Cepat", "Nhanh", "เร็ว"],
  veryFast: ["极快", "Max", "極快", "Maks.", "Tối đa", "สูงสุด"],
  seconds: ["{value} 秒", "{value} s", "{value} 秒", "{value} dtk", "{value} giây", "{value} วินาที"],
  right: ["右", "right", "右", "kanan", "phải", "ขวา"],
  down: ["下", "down", "下", "bawah", "xuống", "ลง"],
  left: ["左", "left", "左", "kiri", "trái", "ซ้าย"],
  up: ["上", "up", "上", "atas", "lên", "ขึ้น"],
  heading: ["壶嘴朝向：向{direction}", "Spout direction: {direction}", "壺嘴方向：向{direction}", "Arah cerat: {direction}", "Hướng vòi: {direction}", "ทิศทางปากเหยือก: {direction}"],
  loading: ["读取中…", "Loading…", "讀取中…", "Memuat…", "Đang tải…", "กำลังโหลด…"],
  emptyHistory: ["还没有历史作品。倒奶后点「再来一杯」即可保存。", "No saved pours yet. Pour some milk and tap New cup to save your work.", "還沒有歷史作品。倒奶後點選「再來一杯」即可儲存。", "Belum ada karya tersimpan. Tuang susu, lalu pilih Baru untuk menyimpan karya ini.", "Chưa có tác phẩm đã lưu. Rót sữa rồi chọn Cốc mới để lưu.", "ยังไม่มีผลงานที่บันทึกไว้ เทนมแล้วเลือกถ้วยใหม่เพื่อบันทึกผลงาน"],
  historyPreview: ["拉花成品", "Finished latte art", "拉花成品", "Hasil latte art", "Tác phẩm latte art", "ผลงานลาเต้อาร์ต"],
  historyItemError: ["作品读取失败，请重新打开历史。", "Could not load this pour. Reopen History to try again.", "無法讀取這杯作品，請重新開啟歷史紀錄。", "Karya ini tidak dapat dimuat. Buka kembali riwayat untuk mencoba lagi.", "Không thể mở tác phẩm này. Hãy mở lại lịch sử để thử lại.", "เปิดผลงานนี้ไม่ได้ โปรดเปิดประวัติใหม่แล้วลองอีกครั้ง"],
  historyError: ["无法读取本机历史，请检查浏览器存储权限。", "Could not load History. Check your browser storage permissions.", "無法讀取本機歷史紀錄，請檢查瀏覽器的儲存權限。", "Riwayat tidak dapat dimuat. Periksa izin penyimpanan peramban.", "Không thể tải lịch sử. Hãy kiểm tra quyền lưu trữ của trình duyệt.", "โหลดประวัติไม่ได้ โปรดตรวจสอบสิทธิ์การเก็บข้อมูลของเบราว์เซอร์"],
  historyArtwork: ["历史作品", "Saved pour", "歷史作品", "Karya tersimpan", "Tác phẩm đã lưu", "ผลงานที่บันทึกไว้"],
  stop: ["■ 停止", "■ Stop", "■ 停止", "■ Berhenti", "■ Dừng", "■ หยุด"],
  replay: ["▷ 回放", "▷ Replay", "▷ 重播", "▷ Putar ulang", "▷ Phát lại", "▷ เล่นซ้ำ"],
  shortcutsTitle: ["快捷键", "Shortcuts", "快捷鍵", "Pintasan", "Phím tắt", "แป้นพิมพ์ลัด"],
  shortcutMouseKey: ["拖动", "Drag", "拖曳", "Seret", "Kéo", "ลาก"],
  shortcutMouse: ["在杯面上按住并拖动，移动注奶落点。", "Hold and drag on the cup to move where the milk lands.", "在杯面上按住並拖曳，移動注奶落點。", "Tahan dan seret di cangkir untuk memindahkan titik jatuh susu.", "Nhấn giữ và kéo trên mặt cốc để di chuyển điểm rót sữa.", "กดค้างแล้วลากบนถ้วยเพื่อย้ายจุดที่นมตก"],
  shortcutSpaceKey: ["空格", "Space", "空白", "Spasi", "Cách", "Space"],
  shortcutSpace: ["新手模式：按住空格键，等同按住「收缸」。", "Beginner: hold Space, the same as holding Finish.", "新手模式：按住空白鍵，等同按住「收缸」。", "Mode pemula: tahan Spasi, sama seperti menahan Akhiri.", "Chế độ người mới: giữ phím cách, giống như giữ nút Kết thúc.", "โหมดผู้เริ่มต้น: กด Space ค้างไว้ เหมือนกดปุ่มจบการเทค้างไว้"],
  shortcutHeight: ["进阶模式：按住 W 抬高壶嘴，按住 S 降低。松开后回正。", "Advanced: hold W to raise the pitcher and S to lower it. Release to recenter.", "進階模式：按住 W 抬高壺嘴，按住 S 降低。放開後回正。", "Mode lanjutan: tahan W untuk menaikkan teko dan S untuk menurunkan. Lepas untuk kembali ke tengah.", "Chế độ nâng cao: giữ W để nâng ca và S để hạ ca. Thả ra để về giữa.", "โหมดขั้นสูง: กด W ค้างเพื่อยกเหยือก และ S เพื่อลดลง ปล่อยเพื่อกลับตรงกลาง"],
  shortcutFlow: ["进阶模式：按住 A 加大流量，按住 D 减小。松开后回正。", "Advanced: hold A to increase flow and D to reduce it. Release to recenter.", "進階模式：按住 A 加大流量，按住 D 減小。放開後回正。", "Mode lanjutan: tahan A untuk menambah aliran dan D untuk mengurangi. Lepas untuk kembali ke tengah.", "Chế độ nâng cao: giữ A để tăng dòng sữa và D để giảm. Thả ra để về giữa.", "โหมดขั้นสูง: กด A ค้างเพื่อเพิ่มการไหล และ D เพื่อลด ปล่อยเพื่อกลับตรงกลาง"],
  shortcutNewCup: ["按 R，再来一杯。", "Press R for a new cup.", "按 R，再來一杯。", "Tekan R untuk cangkir baru.", "Nhấn R để bắt đầu cốc mới.", "กด R เพื่อเริ่มถ้วยใหม่"],
  shortcutGotIt: ["知道了", "Got it", "知道了", "Mengerti", "Đã hiểu", "เข้าใจแล้ว"]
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
  const description=document.querySelector('meta[name="description"]');
  if(description)description.setAttribute('content',translate('metaDescription'));
}
