/* ==========================================================================
   LinguaFlow — content, personalization rules & seed data
   ========================================================================== */
window.LF = window.LF || {};

LF.data = (function () {
  const goals = [
    { id: "daily", label: "Giao tiếp hằng ngày", icon: "message", desc: "Tự tin trò chuyện trong đời sống, du lịch và công việc." },
    { id: "travel", label: "Du lịch & trải nghiệm", icon: "plane", desc: "Đặt phòng, hỏi đường, gọi món và kết bạn bản xứ." },
    { id: "career", label: "Sự nghiệp & công việc", icon: "briefcase", desc: "Email, họp, thuyết trình và phỏng vấn bằng tiếng Anh." },
    { id: "exam", label: "IELTS / TOEIC", icon: "graduation", desc: "Xây nền tảng học thuật và chiến lược làm bài thi." }
  ];

  const levels = [
    { id: "A1", label: "A1", name: "Mới bắt đầu", desc: "Từ và câu quen thuộc, chào hỏi đơn giản." },
    { id: "A2", label: "A2", name: "Sơ cấp", desc: "Giao tiếp tình huống quen, câu ngắn." },
    { id: "B1", label: "B1", name: "Trung cấp", desc: "Xử lý hội thoại thường ngày, ý kiến đơn giản." },
    { id: "B2", label: "B2", name: "Trung cao cấp", desc: "Tranh luận, viết email và báo cáo rõ ràng." },
    { id: "C1", label: "C1", name: "Nâng cao", desc: "Diễn đạt trôi chảy, linh hoạt trong công việc." },
    { id: "C2", label: "C2", name: "Thành thạo", desc: "Gần như bản ngữ, sắc thái tinh tế." }
  ];

  const interests = [
    { id: "travel", label: "Du lịch", icon: "plane", topic: "travel" },
    { id: "tech", label: "Công nghệ", icon: "cpu", topic: "tech" },
    { id: "food", label: "Ẩm thực", icon: "utensils", topic: "food" },
    { id: "music", label: "Âm nhạc", icon: "music", topic: "food" },
    { id: "movies", label: "Phim ảnh", icon: "film", topic: "food" },
    { id: "sports", label: "Thể thao", icon: "dumbbell", topic: "food" },
    { id: "business", label: "Kinh doanh", icon: "briefcase", topic: "tech" },
    { id: "gaming", label: "Game", icon: "gamepad", topic: "tech" },
    { id: "art", label: "Nghệ thuật", icon: "palette", topic: "food" },
    { id: "science", label: "Khoa học", icon: "flask", topic: "tech" }
  ];

  const styles = [
    { id: "visual", label: "Hình ảnh", icon: "eye", desc: "Flashcard, sơ đồ, màu sắc" },
    { id: "audio", label: "Âm thanh", icon: "headphones", desc: "Nghe, nhại giọng, podcast" },
    { id: "reading", label: "Đọc – viết", icon: "book", desc: "Bài đọc, ghi chú, tóm tắt" },
    { id: "kinesthetic", label: "Vận động", icon: "refresh", desc: "Nhập vai, nói to, di chuyển" }
  ];

  const minuteOptions = [
    { id: 10, label: "10 phút", desc: "Một bài ngắn" },
    { id: 20, label: "20 phút", desc: "Hai hoạt động" },
    { id: 30, label: "30 phút", desc: "Nhịp học cân bằng" },
    { id: 45, label: "45 phút", desc: "Học sâu" },
    { id: 60, label: "60 phút", desc: "Tăng tốc" }
  ];

  const styleTips = {
    visual: "Bạn học tốt nhất qua hình ảnh. Ưu tiên flashcard có hình và sơ đồ tư duy.",
    audio: "Bạn tiếp thu tốt qua âm thanh. Hãy nghe lại bài rồi nhại theo từng cụm.",
    reading: "Bạn thích đọc. Sau mỗi bài, hãy tóm tắt 3 ý bằng tiếng Anh.",
    kinesthetic: "Bạn học qua trải nghiệm. Đứng lên, nhập vai và nói to câu mẫu."
  };

  const levelInfo = {
    A1: { label: "Mới bắt đầu", note: "Tập trung vào 300 từ thông dụng và câu chào hỏi.", path: "Nền tảng giao tiếp" },
    A2: { label: "Sơ cấp", note: "Luyện phản xạ với tình huống quen thuộc mỗi ngày.", path: "Giao tiếp thiết yếu" },
    B1: { label: "Trung cấp", note: "Mở rộng chủ đề và tăng độ dài câu trả lời.", path: "Tự tin hội thoại" },
    B2: { label: "Trung cao cấp", note: "Luyện lập luận, viết có cấu trúc và nói trôi chảy hơn.", path: "Tư duy bằng tiếng Anh" },
    C1: { label: "Nâng cao", note: "Tinh chỉnh sắc thái, thành ngữ và độ chính xác.", path: "Lưu loát chuyên sâu" },
    C2: { label: "Thành thạo", note: "Duy trì phong độ với nội dung phức tạp và chuyên ngành.", path: "Bản ngữ gần kề" }
  };

  /* ------------------------------- Placement ------------------------------ */
  const placement = {
    seconds: 180,
    skillLabels: { listening: "Nghe", grammar: "Ngữ pháp", vocab: "Từ vựng", reading: "Đọc" },
    questions: [
      {
        id: "q1", skill: "grammar", level: "A1",
        prompt: "She ___ to work by bus every day.",
        options: ["go", "goes", "going", "gone"], answer: 1,
        explain: "Thì hiện tại đơn với chủ ngữ số ít: she + goes."
      },
      {
        id: "q2", skill: "listening", level: "A2",
        audio: "I'd like to book a table for two at seven thirty, please.",
        prompt: "What does the speaker want to do?",
        options: ["Order food", "Reserve a table", "Pay the bill", "Cancel a booking"], answer: 1,
        explain: "“Book a table” nghĩa là đặt bàn."
      },
      {
        id: "q3", skill: "grammar", level: "A2",
        prompt: "If it ___ tomorrow, we'll stay at home.",
        options: ["rains", "rained", "will rain", "raining"], answer: 0,
        explain: "Câu điều kiện loại 1: If + hiện tại đơn, will + V."
      },
      {
        id: "q4", skill: "vocab", level: "B1",
        prompt: "The word “exhausted” is closest in meaning to ___.",
        options: ["very tired", "very excited", "very hungry", "very late"], answer: 0,
        explain: "Exhausted = kiệt sức, rất mệt."
      },
      {
        id: "q5", skill: "grammar", level: "B1",
        prompt: "I've lived in Hanoi ___ 2019.",
        options: ["for", "since", "from", "during"], answer: 1,
        explain: "Since + mốc thời gian; for + khoảng thời gian."
      },
      {
        id: "q6", skill: "reading", level: "B1",
        passage: "Mai started learning English three years ago. At first, she was afraid of speaking, so she practised with a language partner online every evening. Now she gives short presentations at work.",
        prompt: "Why did Mai practise online?",
        options: ["She wanted to pass an exam", "She was afraid of speaking", "Her manager asked her to", "She wanted a new job"], answer: 1,
        explain: "“She was afraid of speaking, so she practised…” chỉ nguyên nhân."
      },
      {
        id: "q7", skill: "grammar", level: "B2",
        prompt: "The report ___ by the manager yesterday.",
        options: ["wrote", "was written", "is written", "has written"], answer: 1,
        explain: "Câu bị động quá khứ: was/were + V3."
      },
      {
        id: "q8", skill: "vocab", level: "B2",
        prompt: "Choose the correct collocation: ___ a decision.",
        options: ["do", "make", "take", "create"], answer: 1,
        explain: "Cụm cố định: make a decision."
      },
      {
        id: "q9", skill: "listening", level: "B2",
        audio: "The meeting has been postponed until Friday afternoon.",
        prompt: "What happened to the meeting?",
        options: ["It was cancelled", "It was moved later", "It started early", "It moved online"], answer: 1,
        explain: "Postpone = hoãn lại, chuyển sang thời điểm muộn hơn."
      },
      {
        id: "q10", skill: "reading", level: "B2",
        passage: "The museum is free on the first Sunday of every month. Visitors should book online because tickets are limited.",
        prompt: "What should visitors do?",
        options: ["Arrive before noon", "Book tickets online", "Bring their own guide", "Visit on weekdays"], answer: 1,
        explain: "“Visitors should book online…” là lời khuyên trực tiếp."
      }
    ],
    levelFor(score) {
      if (score <= 2) return "A1";
      if (score <= 4) return "A2";
      if (score <= 6) return "B1";
      if (score <= 8) return "B2";
      if (score === 9) return "C1";
      return "C2";
    }
  };

  /* -------------------------------- Articles ------------------------------ */
  const articles = {
    travel: {
      id: "travel", topic: "travel", level: "B1", minutes: 4, words: 137,
      title: "Slow travel: see less, feel more",
      subtitle: "Vì sao đi chậm lại lại giúp bạn học ngôn ngữ nhanh hơn?",
      cover: "../assets/member-experience/img/scene-travel.jpg",
      icon: "plane", tone: "warm",
      paragraphs: [
        `For years, I treated travel like a checklist. Every morning began with a strict <button type="button" class="vocab" data-v="itinerary">itinerary</button>: three museums, two cafés and one famous bridge before sunset. I took hundreds of photos, but I remembered very little.`,
        `Then, on a rainy afternoon in Da Lat, a baker invited me to sit by the window and wait for the bread to rise. We talked for an hour about flour, family and the weather. That conversation became the best part of my trip.`,
        `Slow travel is not about doing less. It is about noticing more. Instead of rushing through a city, you <button type="button" class="vocab" data-v="wander">wander</button> through one neighbourhood, <button type="button" class="vocab" data-v="savour">savour</button> a long lunch and let the place surprise you. You go <button type="button" class="vocab" data-v="off the beaten track">off the beaten track</button>, and the language you are learning becomes an <button type="button" class="vocab" data-v="immersive">immersive</button> tool for real connection — not a test to pass.`
      ],
      vocab: {
        itinerary: { word: "itinerary", ipa: "/aɪˈtɪn.ər.ər.i/", vi: "lịch trình", def: "a detailed plan of a journey", example: "Our itinerary includes three cities." },
        wander: { word: "wander", ipa: "/ˈwɒn.dər/", vi: "đi lang thang", def: "to walk slowly with no fixed direction", example: "We wandered through the old town." },
        savour: { word: "savour", ipa: "/ˈseɪ.vər/", vi: "thưởng thức chậm", def: "to enjoy something slowly", example: "Savour every bite of the cake." },
        "off the beaten track": { word: "off the beaten track", ipa: "/ˌɒf ðə ˈbiː.tən træk/", vi: "xa khu du lịch chính", def: "far away from popular tourist places", example: "The village is off the beaten track." },
        immersive: { word: "immersive", ipa: "/ɪˈmɜː.sɪv/", vi: "đắm chìm", def: "making you feel completely involved", example: "It was an immersive cultural experience." }
      },
      questions: [
        { q: "What changed the writer's travel style?", options: ["A strict plan", "A conversation with a baker", "A famous bridge", "A photography class"], answer: 1, explain: "Cuộc trò chuyện với người thợ làm bánh đã thay đổi cách tác giả đi du lịch." },
        { q: "What does “slow travel” mean in the text?", options: ["Visiting fewer countries", "Noticing more and connecting with people", "Travelling only by train", "Avoiding all cities"], answer: 1, explain: "Đoạn 3 nhấn mạnh việc quan sát nhiều hơn và kết nối thật sự." }
      ]
    },
    tech: {
      id: "tech", topic: "tech", level: "B1", minutes: 4, words: 112,
      title: "The quiet skills behind good technology",
      subtitle: "Sản phẩm tốt không đến từ một ý tưởng lớn, mà từ những quan sát nhỏ.",
      cover: null, icon: "cpu", tone: "violet",
      paragraphs: [
        `We often imagine that great technology comes from a single <button type="button" class="vocab" data-v="brilliant">brilliant</button> idea. In reality, most useful products are built by teams who listen carefully, test often and improve <button type="button" class="vocab" data-v="patiently">patiently</button>.`,
        `At a small studio in Da Nang, a designer watches a user struggle with a checkout page. Instead of <button type="button" class="vocab" data-v="defend">defending</button> her design, she writes down every pause and every question. The next version is simpler — and sales rise by 18%.`,
        `The same habit helps language learners. When you review a conversation, don't ask “Was I perfect?” Ask “Where did communication <button type="button" class="vocab" data-v="break down">break down</button>?” Small, honest <button type="button" class="vocab" data-v="observation">observations</button> are more valuable than big, abstract goals. Improve one sentence at a time, and progress becomes visible.`
      ],
      vocab: {
        brilliant: { word: "brilliant", ipa: "/ˈbrɪl.jənt/", vi: "xuất sắc, rực rỡ", def: "extremely good or clever", example: "She had a brilliant idea." },
        patiently: { word: "patiently", ipa: "/ˈpeɪ.ʃənt.li/", vi: "kiên nhẫn", def: "in a calm way that accepts delays", example: "He listened patiently." },
        defend: { word: "defend", ipa: "/dɪˈfend/", vi: "bảo vệ, biện hộ", def: "to protect something from criticism", example: "She defended her decision." },
        "break down": { word: "break down", ipa: "/breɪk daʊn/", vi: "đổ vỡ, gián đoạn", def: "to stop working or fail", example: "The conversation broke down." },
        observation: { word: "observation", ipa: "/ˌɒb.zəˈveɪ.ʃən/", vi: "quan sát", def: "a careful watch or comment", example: "Her observations were useful." }
      },
      questions: [
        { q: "What does the designer do first?", options: ["Defend her design", "Observe the user closely", "Change the whole product", "Hire a new team"], answer: 1, explain: "Cô ấy quan sát người dùng và ghi lại từng điểm dừng." },
        { q: "What is the main lesson of the article?", options: ["Big ideas are enough", "Small honest observations improve progress", "Technology is always simple", "Sales matter more than users"], answer: 1, explain: "Bài viết khuyến khích quan sát nhỏ, trung thực và cải thiện từng bước." }
      ]
    },
    food: {
      id: "food", topic: "food", level: "B1", minutes: 4, words: 125,
      title: "A table is a classroom",
      subtitle: "Một quán ăn vỉa hè có thể là lớp học ngôn ngữ tốt nhất.",
      cover: "../assets/member-experience/img/scene-cafe.jpg",
      icon: "utensils", tone: "sun",
      paragraphs: [
        `Street food is often the cheapest way to taste a city. It is also one of the fastest ways to learn its language. At a busy <button type="button" class="vocab" data-v="stall">stall</button> in Hoi An, the menu is not on the wall; it is in the conversations around you.`,
        `I ordered by pointing at first. Then I learned five words: spicy, fresh, no sugar, extra herbs and “the same as hers”. Those five words opened dozens of conversations. <button type="button" class="vocab" data-v="vendor">Vendors</button> corrected me, laughed at my mistakes and <button type="button" class="vocab" data-v="insist">insisted</button> I try one more dish.`,
        `Language learning works best when it is <button type="button" class="vocab" data-v="attach">attached</button> to something you love. If you love food, read recipes, watch cooking videos and describe <button type="button" class="vocab" data-v="flavour">flavours</button>. A table can be a classroom — and every meal can be a lesson.`
      ],
      vocab: {
        stall: { word: "stall", ipa: "/stɔːl/", vi: "quầy hàng", def: "a small open shop or table", example: "We ate at a noodle stall." },
        vendor: { word: "vendor", ipa: "/ˈven.dər/", vi: "người bán hàng", def: "a person who sells something", example: "The vendor gave us extra herbs." },
        insist: { word: "insist", ipa: "/ɪnˈsɪst/", vi: "khăng khăng", def: "to say firmly that something must happen", example: "She insisted that we stay for tea." },
        flavour: { word: "flavour", ipa: "/ˈfleɪ.vər/", vi: "hương vị", def: "the taste of food or drink", example: "This soup has a rich flavour." },
        attach: { word: "attach", ipa: "/əˈtætʃ/", vi: "gắn với", def: "to connect one thing to another", example: "Attach new words to real experiences." }
      },
      questions: [
        { q: "How did the writer order at first?", options: ["By reading a menu", "By pointing at food", "By using an app", "By asking a friend"], answer: 1, explain: "“I ordered by pointing at first.”" },
        { q: "What is the main idea?", options: ["Street food is unhealthy", "Language sticks when attached to interests", "Menus should be in English", "Cooking is easy to learn"], answer: 1, explain: "Bài viết khuyên gắn việc học với điều mình yêu thích." }
      ]
    }
  };

  /* -------------------------------- Listening ----------------------------- */
  const listeningLesson = {
    id: "listen-city", title: "Nghe hiểu: Một ngày ở thành phố", level: "A2 – B1", xp: 25,
    steps: [
      {
        kind: "mcq", chip: "Nghe và chọn đáp án",
        instruction: "Nghe đoạn hội thoại và chọn thông tin đúng.",
        audio: "Good morning, welcome to The Daily Grind. What can I get for you today? I'd like a large flat white and a blueberry muffin, please. Sure. Is that for here or to go? To go, please.",
        question: "What does the customer order?",
        options: ["Tea and a sandwich", "A flat white and a muffin", "Two coffees", "A juice and a cake"],
        answer: 1,
        hint: "Chú ý tên đồ uống và món ăn đi kèm.",
        explain: "Khách gọi “a large flat white and a blueberry muffin” — một ly cà phê sữa và bánh muffin việt quất."
      },
      {
        kind: "dictation", chip: "Nghe và viết lại",
        instruction: "Nghe câu sau và gõ lại chính xác những gì bạn nghe.",
        audio: "I'd like a large flat white and a blueberry muffin to go, please.",
        answer: "I'd like a large flat white and a blueberry muffin to go, please.",
        hint: "Bắt đầu bằng “I'd like…” — cách gọi món lịch sự.",
        explain: "“I'd like…” = “I would like…” — lịch sự hơn “I want”."
      },
      {
        kind: "mcq", chip: "Nghe thông báo",
        instruction: "Nghe thông báo tại ga tàu và trả lời.",
        audio: "Attention, passengers. The 9:15 train to Da Nang is delayed by twenty minutes. Please wait on platform three.",
        question: "Why should passengers wait?",
        options: ["The train is late", "The platform changed", "Tickets are sold out", "The train is cancelled"],
        answer: 0,
        hint: "Từ “delayed” là chìa khóa.",
        explain: "Delayed = bị hoãn, tàu đến muộn 20 phút."
      }
    ]
  };

  /* -------------------------------- Speaking ------------------------------ */
  const speakingSentences = [
    {
      id: "s1", text: "Could I get a flat white to go, please?",
      ipa: "/kʊd aɪ ɡet ə flæt waɪt tə ɡoʊ pliːz/",
      vi: "Cho tôi một ly flat white mang đi nhé.",
      tip: "Nối âm “get a” → /ɡe-tə/, nhấn nhẹ ở FLAT và GO, xuống giọng ở “please”.",
      focus: "Nối âm & ngữ điệu lịch sự"
    },
    {
      id: "s2", text: "I'm looking for the nearest train station.",
      ipa: "/aɪm ˈlʊk.ɪŋ fɔː ðə ˈnɪə.rɪst treɪn ˈsteɪ.ʃən/",
      vi: "Tôi đang tìm ga tàu gần nhất.",
      tip: "Nhấn NEAR-est và TRAIN, giữ “looking for” liền mạch, không ngắt giữa từ.",
      focus: "Trọng âm từ"
    },
    {
      id: "s3", text: "I'd like to book a table for two at seven thirty.",
      ipa: "/aɪd laɪk tə bʊk ə ˈteɪ.bəl fɔː tuː ət ˈsev.ən ˈθɜː.ti/",
      vi: "Tôi muốn đặt bàn cho hai người lúc 7 giờ 30.",
      tip: "Đọc rõ “thirty” với âm /θ/, tránh nhầm với “thirteen”.",
      focus: "Số đếm & âm /θ/"
    }
  ];

  /* --------------------------------- Writing ------------------------------ */
  const defaultWritingRubric = [
    { criterion: "Task fulfilment", maxScore: 3, description_vi: "Trả lời đủ yêu cầu, đúng độ dài và phát triển ý rõ." },
    { criterion: "Organisation", maxScore: 2, description_vi: "Sắp xếp câu/đoạn mạch lạc, có từ nối hoặc mở–kết phù hợp." },
    { criterion: "Language use", maxScore: 3, description_vi: "Từ vựng đa dạng, ngữ pháp rõ ràng, ít lỗi lặp/câu." },
    { criterion: "Target vocabulary", maxScore: 2, description_vi: "Vận dụng từ khóa gợi ý đúng ngữ cảnh, tự nhiên." }
  ];

  const writingPrompts = {
    meetup: {
      id:"meetup",title:"Đổi lịch học nhóm",level:"A2",genre:"message",targetMin:20,targetMax:45,xp:15,
      brief:"Quán cà phê đóng cửa sớm. Viết tin cho Maya, đề nghị chuyển buổi học sang phòng tự học tầng trên lúc 4 giờ chiều và hỏi xem bạn ấy có thể đến không.",
      checklist:["Chào Maya","Giải thích lý do đổi lịch","Nêu giờ và địa điểm mới","Hỏi xem Maya có đến được không"],
      keywords:["Maya","meet","four","room","upstairs"],connectors:["so","because","instead"],
      rubric:defaultWritingRubric,
      sample:"Hi Maya, the café closes early today. Can we meet in the upstairs study room at four instead? Let me know if that works for you."
    },
    travel: {
      id: "travel", title: "Email hỏi khách sạn", level: "B1", genre: "email", targetMin: 60, targetMax: 90, xp: 25,
      brief: "Bạn sẽ đến muộn. Viết email ngắn cho Sunrise Hotel để hỏi về nhận phòng muộn và dịch vụ đưa đón sân bay.",
      checklist: ["Lời chào lịch sự", "Nêu mục đích email", "Hỏi 2 câu cụ thể", "Kết thúc lịch sự"],
      keywords: ["check-in", "transfer", "arrive", "confirm", "late"],
      connectors: ["so", "however", "also", "because"],
      rubric: defaultWritingRubric,
      sample: "Dear Sunrise Hotel,\n\nI have a reservation for two nights from 12 December. My flight arrives at 11 p.m., so I would like to check in late. Could you confirm that late check-in is available? I would also like to ask about an airport transfer and its price. I will be travelling alone with one suitcase.\n\nThank you for your help.\n\nKind regards,\nMinh Anh"
    },
    career: {
      id: "career", title: "Tin nhắn đổi lịch họp", level: "B1 – B2", genre: "email", targetMin: 60, targetMax: 90, xp: 25,
      brief: "Buổi họp thứ Sáu chuyển sang thứ Hai lúc 10 giờ. Viết tin nhắn cho nhóm, nêu thay đổi và yêu cầu chuẩn bị một cập nhật ngắn.",
      checklist: ["Nêu thay đổi rõ ràng", "Thời gian mới cụ thể", "Yêu cầu hành động", "Giọng điệu chuyên nghiệp"],
      keywords: ["meeting", "Monday", "prepare", "update", "blockers"],
      connectors: ["therefore", "because", "in addition", "if"],
      rubric: defaultWritingRubric,
      sample: "Hi team,\n\nA quick update: Friday's planning meeting has moved to Monday at 10 a.m. in the same room. Please prepare one short update on your current work — what you finished, what is next, and any blockers. The new time should suit everyone because the client call ends at nine. If Monday does not work for you, let me know by Thursday. I will share the agenda on Friday.\n\nThanks,\nMinh"
    },
    daily: {
      id: "daily", title: "Đánh giá quán cà phê", level: "B1", genre: "paragraph", targetMin: 60, targetMax: 90, xp: 25,
      brief: "Viết đánh giá ngắn về một quán cà phê bạn thích. Nêu không gian, một món nên thử và đối tượng phù hợp.",
      checklist: ["Mở bài ấn tượng", "Mô tả không gian", "Gợi ý món", "Đối tượng phù hợp"],
      keywords: ["atmosphere", "recommend", "try", "quiet", "staff"],
      connectors: ["because", "for example", "however", "although"],
      rubric: defaultWritingRubric,
      sample: "I keep coming back to The Daily Grind because it feels like a second living room. The lighting is warm, the staff remember your name, and the flat white is consistently excellent. Try the blueberry muffin — it is fresh, soft and not too sweet. It is a great place to read or meet a friend, though it gets busy after 5 p.m. I would recommend it to anyone who needs a quiet hour in the city."
    },
    academic: {
      id: "academic", title: "Lợi ích và giới hạn của AI trong tự học", level: "B2", genre: "paragraph", targetMin: 80, targetMax: 130, xp: 30,
      brief: "Viết một đoạn văn 80–130 từ phân tích cách sinh viên nên dùng công cụ AI mô phỏng/gợi ý để học ngoại ngữ mà không phụ thuộc hoàn toàn.",
      checklist: ["Câu chủ đề rõ quan điểm", "Nêu 1 lợi ích cụ thể", "Nêu 1 rủi ro hoặc giới hạn", "Kết luận khuyến nghị thực tế"],
      keywords: ["feedback", "independent", "verify", "limitation", "improve"],
      connectors: ["however", "for example", "therefore", "although"],
      rubric: defaultWritingRubric,
      sample: "Used carefully, digital feedback tools can help university students improve their writing speed and notice common mistakes. For example, instant draft checks highlight missing keywords and repetitive phrasing before submission. However, automated suggestions have clear limitations because they cannot judge deep reasoning or real-world context. Therefore, learners should always verify every correction against reliable dictionaries and class rubrics. Although these tools save a great deal of time, they should support careful thinking rather than replace it. Ultimately, independent review remains essential for lasting language progress."
    },
    exam: {
      id: "exam", title: "Đề xuất cải thiện không gian tự học tại trường", level: "B2 – C1", genre: "paragraph", targetMin: 90, targetMax: 140, xp: 35,
      brief: "Viết đoạn báo cáo ngắn 90–140 từ trình bày hai giải pháp nâng cao hiệu quả góc tự học tiếng Anh ở thư viện đại học.",
      checklist: ["Giới thiệu thực trạng ngắn gọn", "Đề xuất giải pháp 1 có lý do", "Đề xuất giải pháp 2 có ví dụ", "Tóm tắt lợi ích cho sinh viên"],
      keywords: ["evidence", "collaborate", "quiet", "schedule", "resource"],
      connectors: ["firstly", "moreover", "for instance", "as a result"],
      rubric: defaultWritingRubric,
      sample: "Recent student feedback suggests that our library study area could better support independent English practice. Firstly, dividing the space into quiet reading zones and small discussion booths would allow learners to collaborate without disturbing others. Moreover, providing a weekly speaking schedule and curated listening resources would give students clearer direction. For instance, short peer-review sessions twice a week could build confidence before class presentations. Evidence from a short monthly survey would then show which activities deserve more time. As a result, more students would use the library consistently throughout the semester."
    }
  };

  /* ------------------------------- Scenarios ------------------------------ */
  const scenarios = {
    cafe: {
      id: "cafe", title: "Gọi món ở quán cà phê", level: "A2", xp: 30,
      cover: "../assets/member-experience/img/scene-cafe.jpg", icon: "utensils", tone: "warm",
      persona: { name: "Mia", role: "Barista", initial: "M", tone: "gold" },
      desc: "Gọi đồ uống, thêm món ăn và xử lý câu hỏi của thu ngân.",
      goals: ["Gọi đồ uống lịch sự", "Chọn dùng tại chỗ hoặc mang đi", "Kết thúc tự nhiên"],
      phrases: ["Could I get…?", "To go, please.", "That's all, thanks."],
      start: "n1",
      nodes: {
        n1: {
          ai: "Hi there! Welcome to The Daily Grind. What can I get for you today?",
          vi: "Xin chào! Chào mừng đến The Daily Grind. Hôm nay bạn muốn dùng gì?",
          choices: [
            { text: "Could I get a large flat white to go, please?", vi: "Cho tôi một flat white lớn mang đi nhé.", next: "n2", quality: "good" },
            { text: "I want one coffee.", vi: "Tôi muốn một cà phê.", next: "n2", quality: "ok", note: "“Could I get…?” lịch sự hơn “I want…”." },
            { text: "What do you recommend?", vi: "Bạn gợi ý món gì?", next: "n1r", quality: "good" }
          ]
        },
        n1r: {
          ai: "Our caramel latte is very popular, and the blueberry muffins are fresh out of the oven.",
          vi: "Caramel latte ở đây rất được yêu thích, còn bánh muffin việt quất vừa ra lò.",
          choices: [
            { text: "Then I'll try the caramel latte, please.", vi: "Vậy cho tôi thử caramel latte.", next: "n2", quality: "good" },
            { text: "I'll stick with a flat white, thanks.", vi: "Tôi vẫn chọn flat white, cảm ơn.", next: "n2", quality: "good" }
          ]
        },
        n2: {
          ai: "Sure! Would you like anything to eat with that? The blueberry muffins are fresh.",
          vi: "Được ạ! Bạn có muốn dùng gì kèm không? Muffin việt quất vừa mới ra lò.",
          choices: [
            { text: "Yes, one blueberry muffin, please.", vi: "Có, cho tôi một muffin việt quất.", next: "n3", quality: "good" },
            { text: "No, thanks. Just the coffee.", vi: "Không, cảm ơn. Chỉ cà phê thôi.", next: "n3", quality: "good" }
          ]
        },
        n3: {
          ai: "Perfect. That'll be seven dollars fifty. Is that for here or to go?",
          vi: "Hoàn hảo. Tổng cộng 7,50 đô. Bạn dùng tại chỗ hay mang đi?",
          choices: [
            { text: "To go, please.", vi: "Mang đi ạ.", next: "n4", quality: "good" },
            { text: "For here, please.", vi: "Dùng tại chỗ ạ.", next: "n4", quality: "good" }
          ]
        },
        n4: {
          ai: "No problem. Can I get a name for the order?",
          vi: "Không vấn đề gì. Cho tôi xin tên cho đơn hàng nhé?",
          choices: [
            { text: "It's Minh. M-I-N-H.", vi: "Minh. M-I-N-H.", next: "n5", quality: "good" },
            { text: "Just write “Alex”, please.", vi: "Cứ ghi “Alex” giúp tôi.", next: "n5", quality: "good" }
          ]
        },
        n5: {
          ai: "Thanks! Your order will be ready in about three minutes.",
          vi: "Cảm ơn! Đơn của bạn sẽ sẵn sàng trong khoảng ba phút.",
          choices: [
            { text: "Great, thank you! Do you have Wi-Fi here?", vi: "Tuyệt, cảm ơn! Ở đây có Wi-Fi không?", next: "n6", quality: "good" },
            { text: "Thanks! Have a nice day.", vi: "Cảm ơn! Chúc bạn một ngày tốt lành.", next: "end", quality: "good" }
          ]
        },
        n6: {
          ai: "Yes, the password is on your receipt. Anything else?",
          vi: "Có, mật khẩu nằm trên hoá đơn của bạn. Còn gì nữa không?",
          choices: [
            { text: "That's all, thanks!", vi: "Vậy là đủ, cảm ơn!", next: "end", quality: "good" },
            { text: "Could I also get a glass of water?", vi: "Cho tôi thêm một ly nước được không?", next: "n7", quality: "good" }
          ]
        },
        n7: {
          ai: "Of course, I'll bring it right over.",
          vi: "Tất nhiên, tôi sẽ mang ra ngay.",
          choices: [
            { text: "Thank you so much!", vi: "Cảm ơn bạn nhiều!", next: "end", quality: "good" }
          ]
        },
        end: {
          ai: "Here's your order. Enjoy!",
          vi: "Đơn của bạn đây. Chúc bạn ngon miệng!",
          end: true,
          choices: []
        }
      }
    },
    airport: {
      id: "airport", title: "Làm thủ tục ở sân bay", level: "A2 – B1", xp: 35,
      cover: "../assets/member-experience/img/scene-travel.jpg", icon: "plane", tone: "primary",
      persona: { name: "Daniel", role: "Check-in agent", initial: "D", tone: "mint" },
      desc: "Check-in, ký gửi hành lý và hỏi thông tin cổng boarding.",
      goals: ["Đưa giấy tờ lịch sự", "Chọn chỗ ngồi", "Hỏi giờ ra cổng"],
      phrases: ["Here you are.", "I'd prefer…", "What time should I…?"],
      start: "n1",
      nodes: {
        n1: {
          ai: "Good morning. May I see your passport and booking reference, please?",
          vi: "Chào buổi sáng. Cho tôi xem hộ chiếu và mã đặt chỗ được không?",
          choices: [
            { text: "Good morning. Here you are.", vi: "Chào buổi sáng. Của bạn đây.", next: "n2", quality: "good" },
            { text: "Sure, just a moment. I'm looking for it.", vi: "Chắc chắn, đợi một lát. Tôi đang tìm.", next: "n1b", quality: "good" }
          ]
        },
        n1b: {
          ai: "No problem, take your time.",
          vi: "Không sao, cứ từ từ.",
          choices: [
            { text: "Got it — here you are.", vi: "Tìm thấy rồi — của bạn đây.", next: "n2", quality: "good" }
          ]
        },
        n2: {
          ai: "Thank you. Are you checking in any bags today?",
          vi: "Cảm ơn. Hôm nay bạn có ký gửi hành lý không?",
          choices: [
            { text: "Yes, just this one suitcase.", vi: "Có, chỉ một chiếc vali này.", next: "n3", quality: "good" },
            { text: "No, only carry-on.", vi: "Không, chỉ hành lý xách tay.", next: "n3c", quality: "good" }
          ]
        },
        n3c: {
          ai: "No problem. Would you prefer a window or an aisle seat?",
          vi: "Không vấn đề gì. Bạn muốn ghế cạnh cửa sổ hay ghế sát lối đi?",
          choices: [
            { text: "An aisle seat, please.", vi: "Cho tôi ghế sát lối đi.", next: "n4", quality: "good" },
            { text: "A window seat, please. I love the view.", vi: "Ghế cạnh cửa sổ nhé. Tôi thích ngắm cảnh.", next: "n4", quality: "good" }
          ]
        },
        n3: {
          ai: "It's 22 kilos, so you're fine. Would you prefer a window or an aisle seat?",
          vi: "Vali 22 ký, vậy là ổn. Bạn muốn ghế cạnh cửa sổ hay ghế sát lối đi?",
          choices: [
            { text: "An aisle seat, please.", vi: "Cho tôi ghế sát lối đi.", next: "n4", quality: "good" },
            { text: "A window seat, please. I love the view.", vi: "Ghế cạnh cửa sổ nhé. Tôi thích ngắm cảnh.", next: "n4", quality: "good" }
          ]
        },
        n4: {
          ai: "Here's your boarding pass. Boarding starts at 10:40 from gate 12. Do you have any questions?",
          vi: "Đây là thẻ lên máy bay. Bắt đầu lên máy bay lúc 10:40 tại cổng 12. Bạn có câu hỏi nào không?",
          choices: [
            { text: "What time should I be at the gate?", vi: "Tôi nên có mặt ở cổng lúc mấy giờ?", next: "n5", quality: "good" },
            { text: "Where is gate 12?", vi: "Cổng 12 ở đâu?", next: "n5b", quality: "good" }
          ]
        },
        n5b: {
          ai: "Go through security and turn left. It's about a five-minute walk.",
          vi: "Qua cửa an ninh rồi rẽ trái. Đi bộ khoảng năm phút.",
          choices: [
            { text: "Thanks. Is there a café near the gate?", vi: "Cảm ơn. Có quán cà phê gần cổng không?", next: "n6", quality: "good" }
          ]
        },
        n5: {
          ai: "We recommend being at the gate 30 minutes before departure. Have a pleasant flight!",
          vi: "Chúng tôi khuyên có mặt ở cổng 30 phút trước giờ khởi hành. Chúc bạn chuyến bay vui vẻ!",
          choices: [
            { text: "Thank you so much. Have a good day!", vi: "Cảm ơn rất nhiều. Chúc bạn ngày tốt lành!", next: "end", quality: "good" },
            { text: "Thanks. Is there a café near the gate?", vi: "Cảm ơn. Có quán cà phê gần cổng không?", next: "n6", quality: "good" }
          ]
        },
        n6: {
          ai: "Yes, there's one right next to gate 12.",
          vi: "Có, ngay cạnh cổng 12.",
          choices: [
            { text: "Perfect, thanks for your help!", vi: "Tuyệt, cảm ơn bạn đã giúp!", next: "end", quality: "good" }
          ]
        },
        end: {
          ai: "You're welcome. Enjoy your trip!",
          vi: "Không có gì. Chúc bạn chuyến đi vui vẻ!",
          end: true,
          choices: []
        }
      }
    },
    interview: {
      id: "interview", title: "Phỏng vấn xin việc", level: "B2", xp: 40,
      cover: null, icon: "briefcase", tone: "violet",
      persona: { name: "Emma", role: "Hiring manager", initial: "E", tone: "alt" },
      desc: "Giới thiệu bản thân, kể câu chuyện STAR và đặt câu hỏi ngược.",
      goals: ["Giới thiệu 30 giây", "Kể ví dụ có kết quả", "Đặt câu hỏi thông minh"],
      phrases: ["I'd describe myself as…", "The result was…", "How does the team measure…?"],
      start: "n1",
      nodes: {
        n1: {
          ai: "Thanks for coming in today, Minh. Could you tell me a little about yourself?",
          vi: "Cảm ơn bạn đã đến hôm nay, Minh. Bạn có thể giới thiệu đôi chút về bản thân không?",
          choices: [
            { text: "I'm a front-end developer with three years of experience building web apps.", vi: "Tôi là lập trình viên front-end với ba năm kinh nghiệm xây dựng ứng dụng web.", next: "n2", quality: "good" },
            { text: "Sure. I'm Minh and I really need this job.", vi: "Chắc rồi. Tôi là Minh và tôi rất cần công việc này.", next: "n1b", quality: "ok", note: "Tránh nói về việc “cần việc”; tập trung vào giá trị bạn mang lại." }
          ]
        },
        n1b: {
          ai: "Thanks, Minh. Could you tell me more about your experience?",
          vi: "Cảm ơn Minh. Bạn có thể nói thêm về kinh nghiệm của mình không?",
          choices: [
            { text: "I've worked on e-commerce and fintech products for three years.", vi: "Tôi đã làm sản phẩm thương mại điện tử và fintech trong ba năm.", next: "n2", quality: "good" }
          ]
        },
        n2: {
          ai: "What attracted you to this role?",
          vi: "Điều gì khiến bạn quan tâm đến vị trí này?",
          choices: [
            { text: "I've followed your products, and I'd love to build tools used by millions.", vi: "Tôi đã theo dõi sản phẩm của công ty và muốn xây công cụ cho hàng triệu người dùng.", next: "n3", quality: "good" },
            { text: "The salary looks good.", vi: "Mức lương có vẻ tốt.", next: "n3", quality: "ok", note: "Hãy nêu động lực gắn với sản phẩm và vai trò, không chỉ lương." }
          ]
        },
        n3: {
          ai: "Can you describe a challenge you faced at work and how you handled it?",
          vi: "Bạn có thể kể một thử thách ở nơi làm việc và cách bạn xử lý không?",
          choices: [
            { text: "Our checkout page was slow, so I worked with the team to cut loading time by 40%.", vi: "Trang thanh toán chậm, nên tôi cùng nhóm giảm 40% thời gian tải.", next: "n4", quality: "good" },
            { text: "Honestly, I once missed a deadline and learned to plan better.", vi: "Thật ra, tôi từng trễ hạn và học được cách lập kế hoạch tốt hơn.", next: "n4", quality: "good" }
          ]
        },
        n4: {
          ai: "Great. What would you like to improve in the next two years?",
          vi: "Tốt lắm. Bạn muốn phát triển điều gì trong hai năm tới?",
          choices: [
            { text: "I'd like to grow into a team lead and mentor junior developers.", vi: "Tôi muốn phát triển thành trưởng nhóm và hướng dẫn lập trình viên mới.", next: "n5", quality: "good" },
            { text: "I want to work less.", vi: "Tôi muốn làm việc ít hơn.", next: "n5", quality: "ok", note: "Hướng câu trả lời về kỹ năng và đóng góp." }
          ]
        },
        n5: {
          ai: "That's helpful. Do you have any questions for us?",
          vi: "Thông tin hữu ích. Bạn có câu hỏi nào cho chúng tôi không?",
          choices: [
            { text: "Yes — how does the team measure success?", vi: "Có — nhóm đo lường thành công như thế nào?", next: "n6", quality: "good" },
            { text: "No questions, thank you. I've enjoyed learning about the role.", vi: "Không có câu hỏi, cảm ơn. Tôi rất vui được tìm hiểu về vai trò.", next: "end", quality: "good" }
          ]
        },
        n6: {
          ai: "We look at product impact and customer feedback every quarter. Anything else?",
          vi: "Chúng tôi xem xét tác động sản phẩm và phản hồi khách hàng mỗi quý. Còn gì nữa không?",
          choices: [
            { text: "Could you tell me about the team culture?", vi: "Bạn có thể nói về văn hoá nhóm không?", next: "n7", quality: "good" },
            { text: "That's all. Thank you for your time.", vi: "Vậy là đủ. Cảm ơn bạn đã dành thời gian.", next: "end", quality: "good" }
          ]
        },
        n7: {
          ai: "We value curiosity, clear feedback and shipping small improvements.",
          vi: "Chúng tôi đề cao sự tò mò, phản hồi rõ ràng và cải tiến nhỏ liên tục.",
          choices: [
            { text: "That sounds like a great environment. Thank you!", vi: "Nghe như một môi trường tuyệt vời. Cảm ơn bạn!", next: "end", quality: "good" }
          ]
        },
        end: {
          ai: "Thank you, Minh. We'll be in touch soon.",
          vi: "Cảm ơn Minh. Chúng tôi sẽ liên hệ sớm.",
          end: true,
          choices: []
        }
      }
    }
  };

  /* -------------------------------- Rewards ------------------------------- */
  const badges = [
    { id: "first", title: "Bước đầu tiên", desc: "Hoàn thành bài học đầu tiên", icon: "sparkles", tone: "primary", unlock: p => p.stats.lessons >= 1 },
    { id: "streak7", title: "Chuỗi 7 ngày", desc: "Học 7 ngày liên tiếp", icon: "flame", tone: "warm", unlock: p => p.streak >= 7 },
    { id: "streak30", title: "Chuỗi 30 ngày", desc: "Học 30 ngày liên tiếp", icon: "shield", tone: "violet", unlock: p => p.streak >= 30 },
    { id: "xp1000", title: "Ngàn XP", desc: "Tích luỹ 1.000 XP", icon: "bolt", tone: "sun", unlock: p => p.xp >= 1000 },
    { id: "listener", title: "Tai nghe vàng", desc: "Hoàn thành 3 bài nghe", icon: "headphones", tone: "primary", unlock: p => p.stats.listen >= 3 },
    { id: "speaker", title: "Người nói tự tin", desc: "Hoàn thành 1 buổi luyện nói", icon: "mic", tone: "warm", unlock: p => p.stats.speak >= 1 },
    { id: "bookworm", title: "Mọt sách", desc: "Hoàn thành 2 bài đọc", icon: "book", tone: "violet", unlock: p => p.stats.read >= 2 },
    { id: "writer", title: "Ngòi bút mới", desc: "Gửi 1 bài viết", icon: "pen", tone: "sun", unlock: p => p.stats.write >= 1 },
    { id: "chatty", title: "Bắt chuyện", desc: "Hoàn thành 1 hội thoại AI", icon: "message", tone: "primary", unlock: p => p.stats.chat >= 1 },
    { id: "night", title: "Cú đêm", desc: "Học sau 22 giờ", icon: "moon", tone: "violet", unlock: p => p.stats.night >= 1 }
  ];

  const shop = [
    { id: "freeze", title: "Băng bảo vệ chuỗi", desc: "Giữ chuỗi khi bạn nghỉ một ngày.", icon: "shield", price: 120, tone: "primary" },
    { id: "frame", title: "Khung avatar San hô", desc: "Viền avatar màu san hô nổi bật.", icon: "palette", price: 80, tone: "warm" },
    { id: "double", title: "Nhân đôi XP", desc: "Gấp đôi XP trong một ngày học.", icon: "bolt", price: 150, tone: "sun" },
    { id: "aurora", title: "Giao diện Aurora", desc: "Bộ màu gradient độc quyền (demo).", icon: "sparkles", price: 200, tone: "violet" }
  ];

  const leaderboard = [
    { name: "Thu Hà", xp: 2480, streak: 21, tone: "gold" },
    { name: "Minh Anh", xp: 2210, streak: 12, tone: "mint", you: true },
    { name: "Bảo Long", xp: 1980, streak: 9, tone: "alt" },
    { name: "Ngọc Diệp", xp: 1740, streak: 15, tone: "primary" },
    { name: "Quang Huy", xp: 1520, streak: 6, tone: "mint" }
  ];

  const missionDefs = [
    {
      id: "xp", title: "Kiếm đủ XP hôm nay", desc: "Chạm mốc mục tiêu ngày của bạn",
      icon: "bolt", coins: 30,
      target: p => p.dailyGoal, progress: p => p.dailyXp
    },
    {
      id: "listen", title: "Hoàn thành 1 bài nghe", desc: "Một bài nghe ngắn là đủ",
      icon: "headphones", coins: 20,
      target: () => 1, progress: p => p.stats.todayListen
    },
    {
      id: "speak", title: "Luyện nói 3 câu", desc: "Nói to và chấm phát âm",
      icon: "mic", coins: 25,
      target: () => 3, progress: p => p.stats.todaySpeak
    },
    {
      id: "streak", title: "Giữ chuỗi ngày học", desc: "Duy trì nhịp học hôm nay",
      icon: "flame", coins: 15,
      target: () => 1, progress: p => (p.dailyXp > 0 ? 1 : 0)
    }
  ];

  /* ------------------------------ Personalization ------------------------- */
  function topicFor(profile) {
    if (!profile) return "travel";
    if (profile.goal === "travel") return "travel";
    if (profile.goal === "career") return "tech";
    const first = (profile.interests || [])[0];
    const found = interests.find(i => i.id === first);
    return found ? found.topic : "travel";
  }

  function articleFor(profile) {
    return articles[topicFor(profile)] || articles.travel;
  }

  function writingFor(profile) {
    if (profile && profile.goal === "exam") return writingPrompts.academic;
    if (profile && profile.goal === "career") return writingPrompts.career;
    if (profile && profile.goal === "travel") return writingPrompts.travel;
    return writingPrompts.daily;
  }

  function scenarioFor(profile) {
    const t = topicFor(profile);
    if (profile && profile.goal === "travel") return scenarios.airport;
    if (profile && profile.goal === "career") return scenarios.interview;
    if (t === "tech") return scenarios.interview;
    return scenarios.cafe;
  }

  function goalXpFor(minutes) {
    const map = { 10: 20, 20: 40, 30: 60, 45: 90, 60: 120 };
    return map[minutes] || 40;
  }

  const topicMeta = {
    travel: { label: "Du lịch", unit: "Quanh thành phố", icon: "plane" },
    tech: { label: "Công nghệ", unit: "Công nghệ quanh ta", icon: "cpu" },
    food: { label: "Ẩm thực", unit: "Bàn ăn & văn hoá", icon: "utensils" }
  };

  function buildPath(profile) {
    const topic = topicFor(profile);
    const meta = topicMeta[topic];
    const level = (profile && profile.level) || "B1";
    const units = [
      {
        id: "u1", kicker: "Unit 1", title: "Khởi động", sub: "Làm quen nhịp học mỗi ngày",
        icon: "sun", tone: "mint",
        lessons: [
          { id: "l1", type: "listen", title: "Nghe hiểu: Chào hỏi", meta: "8 phút · 3 câu hỏi", xp: 15 },
          { id: "l2", type: "speak", title: "Nói: Câu hỏi lịch sự", meta: "6 phút · 3 câu", xp: 20 },
          { id: "l3", type: "read", title: "Đọc: Thói quen hằng ngày", meta: "5 phút · 2 câu hỏi", xp: 20 }
        ]
      },
      {
        id: "u2", kicker: "Unit 2", title: meta.unit, sub: `Chủ đề ${meta.label} · ${level}`,
        icon: meta.icon, tone: "primary",
        lessons: [
          { id: "l4", type: "listen", title: `Nghe: ${meta.label} qua hội thoại`, meta: "8 phút · 3 câu hỏi", xp: 20 },
          { id: "l5", type: "chat", title: "Hội thoại: Tình huống thật", meta: "10 phút · AI đồng hành", xp: 30 },
          { id: "l6", type: "speak", title: `Nói: Mẫu câu ${meta.label.toLowerCase()}`, meta: "6 phút · 3 câu", xp: 25 }
        ]
      },
      {
        id: "u3", kicker: "Unit 3", title: "Ngữ pháp & Viết", sub: "Diễn đạt rõ ràng, có cấu trúc",
        icon: "pen", tone: "violet",
        lessons: [
          { id: "l7", type: "write", title: "Viết: Tin nhắn ngắn", meta: "10 phút · phản hồi AI", xp: 30 },
          { id: "l8", type: "read", title: "Đọc: Bài viết theo sở thích", meta: "5 phút · 2 câu hỏi", xp: 20 },
          { id: "l9", type: "write", title: "Viết: Phản hồi lịch sự", meta: "8 phút · 60–90 từ", xp: 25 }
        ]
      },
      {
        id: "u4", kicker: "Unit 4", title: "Hội thoại thực chiến", sub: "Phản xạ trong tình huống thật",
        icon: "message", tone: "sun",
        lessons: [
          { id: "l10", type: "chat", title: "Hội thoại: Nhập vai cùng AI", meta: "12 phút · 6 lượt", xp: 35 },
          { id: "l11", type: "speak", title: "Nói: Phản xạ 60 giây", meta: "4 phút · 3 câu", xp: 20 },
          { id: "l12", type: "listen", title: "Nghe: Biến thể giọng bản xứ", meta: "7 phút · 3 câu hỏi", xp: 25 }
        ]
      },
      {
        id: "u5", kicker: "Unit 5", title: "Thử thách cấp độ", sub: `Kiểm tra tổng hợp ${level}`,
        icon: "trophy", tone: "warm",
        lessons: [
          { id: "l13", type: "checkpoint", title: "Bài kiểm tra cấp độ", meta: "3 câu hỏi · khoảng 3 phút", xp: 50 }
        ]
      }
    ];
    return units;
  }

  /* ------------------------------ Notifications --------------------------- */
  const notifications = [
    {
      id: "n1", icon: "flame", tone: "warm", title: "Giữ chuỗi học hôm nay",
      body: "Hoàn thành một hoạt động ngắn là đủ giữ chuỗi ngày học.",
      time: "Gợi ý", route: "dashboard"
    },
    {
      id: "n2", icon: "layers", tone: "violet", title: "Ôn thẻ từ đến hạn",
      body: "Mở Thẻ từ vựng để xem số thẻ cần ôn hôm nay.",
      time: "Gợi ý", route: "flashcards"
    },
    {
      id: "n3", icon: "calendar", tone: "primary", title: "Xếp lại lịch học",
      body: "Bận hôm nay? Dời buổi học trong Lịch học, tiến độ vẫn giữ nguyên.",
      time: "Gợi ý", route: "planner"
    },
    {
      id: "n4", icon: "graduation", tone: "sun", title: "Luyện đề rút gọn",
      body: "Đề có đồng hồ, chấm điểm và giải thích từng câu.",
      time: "Gợi ý", route: "exams"
    },
    {
      id: "n5", icon: "users", tone: "primary", title: "Phòng tự học",
      body: "Đặt đồng hồ 25 phút để tập trung vào một bài.",
      time: "Gợi ý", route: "focus"
    }
  ];

  /* --------------------------------- Boxes -------------------------------- */
  const boxMeta = [
    { id: 1, label: "Hộp vàng", rating: "Chưa thuộc", desc: "Ôn lại sau 1 ngày", color: "var(--box1)", soft: "var(--box1-soft)", ink: "var(--box1-ink)", days: 1 },
    { id: 2, label: "Hộp ngọc", rating: "Đã nhớ", desc: "Ôn lại sau 3 ngày", color: "var(--box2)", soft: "var(--box2-soft)", ink: "var(--box2-ink)", days: 3 },
    { id: 3, label: "Hộp lá", rating: "Đã nhớ", desc: "Ôn lại sau 7 ngày", color: "var(--box3)", soft: "var(--box3-soft)", ink: "var(--box3-ink)", days: 7 },
    { id: 4, label: "Hộp tím", rating: "Quá dễ", desc: "Ôn lại sau 14 ngày", color: "var(--box4)", soft: "var(--box4-soft)", ink: "var(--box4-ink)", days: 14 }
  ];

  const cefrIelts = {
    A1: { ielts: "3.0 – 3.5", toeic: "250 – 400", note: "Mới bắt đầu" },
    A2: { ielts: "3.5 – 4.5", toeic: "400 – 550", note: "Sơ cấp" },
    B1: { ielts: "4.5 – 5.5", toeic: "550 – 750", note: "Trung cấp" },
    B2: { ielts: "5.5 – 6.5", toeic: "750 – 880", note: "Trung cao cấp" },
    C1: { ielts: "6.5 – 8.0", toeic: "880 – 950", note: "Nâng cao" },
    C2: { ielts: "8.0 – 9.0", toeic: "950 – 990", note: "Thành thạo" }
  };

  /* ------------------------------ Pron sounds ----------------------------- */
  const pronunciationGroups = [
    {
      id: "th", group: "Phụ âm khó", ipa: "/θ/ – /ð/", title: "Âm “th”",
      mouth: "Đặt đầu lưỡi giữa hai hàm răng, thổi hơi nhẹ ra. Thanh quản rung với /ð/.",
      viHint: "Người Việt hay đọc thành /t/ hoặc /d/. Hãy giữ lưỡi nhìn thấy được.",
      confusions: ["think → tink", "this → dis"],
      words: [
        { word: "think", ipa: "/θɪŋk/", vi: "nghĩ" },
        { word: "three", ipa: "/θriː/", vi: "số ba" },
        { word: "this", ipa: "/ðɪs/", vi: "cái này" },
        { word: "weather", ipa: "/ˈweð.ər/", vi: "thời tiết" }
      ]
    },
    {
      id: "r-l", group: "Phụ âm khó", ipa: "/r/ – /l/", title: "Phân biệt R và L",
      mouth: "Âm /r/: cong lưỡi, không chạm vòm. Âm /l/: đầu lưỡi chạm nướu trên.",
      viHint: "Đừng đọc “r” thành “g” hay “l”. Nghe cặp tối thiểu: right – light.",
      confusions: ["rice → lice", "fly → fry"],
      words: [
        { word: "right", ipa: "/raɪt/", vi: "đúng, phải" },
        { word: "light", ipa: "/laɪt/", vi: "ánh sáng" },
        { word: "really", ipa: "/ˈrɪə.li/", vi: "thật sự" },
        { word: "travel", ipa: "/ˈtræv.əl/", vi: "du lịch" }
      ]
    },
    {
      id: "ed", group: "Đuôi từ", ipa: "/t/ /d/ /ɪd/", title: "Đuôi -ed",
      mouth: "Sau âm vô thanh đọc /t/, sau âm hữu thanh đọc /d/, sau t/d đọc /ɪd/.",
      viHint: "Đừng thêm “-ed” thành một âm tiết riêng nếu không cần.",
      confusions: ["worked → work-ed", "played → play-ed"],
      words: [
        { word: "worked", ipa: "/wɜːkt/", vi: "đã làm việc" },
        { word: "played", ipa: "/pleɪd/", vi: "đã chơi" },
        { word: "wanted", ipa: "/ˈwɒn.tɪd/", vi: "đã muốn" },
        { word: "asked", ipa: "/ɑːskt/", vi: "đã hỏi" }
      ]
    },
    {
      id: "s-es", group: "Đuôi từ", ipa: "/s/ /z/ /ɪz/", title: "Đuôi -s, -es",
      mouth: "Vô thanh → /s/, hữu thanh → /z/, sau s/z/ʃ/tʃ/dʒ → /ɪz/.",
      viHint: "Âm cuối rất quan trọng để nghe đúng số ít / số nhiều.",
      confusions: ["books → book", "watches → watchs"],
      words: [
        { word: "books", ipa: "/bʊks/", vi: "những cuốn sách" },
        { word: "dogs", ipa: "/dɒɡz/", vi: "những con chó" },
        { word: "watches", ipa: "/ˈwɒtʃ.ɪz/", vi: "những chiếc đồng hồ" },
        { word: "lives", ipa: "/lɪvz/", vi: "sống" }
      ]
    },
    {
      id: "i-short-long", group: "Nguyên âm", ipa: "/ɪ/ – /iː/", title: "Âm i ngắn và i dài",
      mouth: "Âm /ɪ/ ngắn, miệng thả lỏng. Âm /iː/ kéo dài, miệng mở rộng hơn.",
      viHint: "ship và sheep khác nhau ở độ dài — đừng đọc giống nhau.",
      confusions: ["ship → sheep", "sit → seat"],
      words: [
        { word: "ship", ipa: "/ʃɪp/", vi: "con tàu" },
        { word: "sheep", ipa: "/ʃiːp/", vi: "con cừu" },
        { word: "sit", ipa: "/sɪt/", vi: "ngồi" },
        { word: "seat", ipa: "/siːt/", vi: "chỗ ngồi" }
      ]
    },
    {
      id: "schwa", group: "Trọng âm", ipa: "/ə/", title: "Âm schwa",
      mouth: "Âm yếu nhất trong tiếng Anh: miệng thả lỏng, đọc rất nhẹ và ngắn.",
      viHint: "Đừng đọc rõ mọi nguyên âm. Âm yếu giúp câu nói tự nhiên hơn.",
      confusions: ["banana → ba-na-na rõ", "about → a-bout"],
      words: [
        { word: "banana", ipa: "/bəˈnɑː.nə/", vi: "quả chuối" },
        { word: "about", ipa: "/əˈbaʊt/", vi: "về" },
        { word: "teacher", ipa: "/ˈtiː.tʃər/", vi: "giáo viên" },
        { word: "today", ipa: "/təˈdeɪ/", vi: "hôm nay" }
      ]
    },
    {
      id: "v-w", group: "Phụ âm khó", ipa: "/v/ – /w/", title: "Phân biệt V và W",
      mouth: "Âm /v/: răng trên chạm môi dưới, có rung. Âm /w/: tròn môi, không chạm răng.",
      viHint: "Người Việt hay đọc /v/ thành /w/. Hãy cắn nhẹ môi dưới.",
      confusions: ["very → wery", "vine → wine"],
      words: [
        { word: "very", ipa: "/ˈver.i/", vi: "rất" },
        { word: "west", ipa: "/west/", vi: "hướng tây" },
        { word: "visit", ipa: "/ˈvɪz.ɪt/", vi: "thăm" },
        { word: "window", ipa: "/ˈwɪn.dəʊ/", vi: "cửa sổ" }
      ]
    },
    {
      id: "stress", group: "Trọng âm", ipa: "ˈ", title: "Trọng âm từ",
      mouth: "Đọc to và rõ âm tiết có dấu ˈ, các âm còn lại nhẹ và nhanh hơn.",
      viHint: "Sai trọng âm dễ gây hiểu nhầm hơn cả sai một phụ âm.",
      confusions: ["PREsent (danh từ) – preSENT (động từ)"],
      words: [
        { word: "present", ipa: "/ˈprez.ənt/", vi: "món quà" },
        { word: "present", ipa: "/prɪˈzent/", vi: "trình bày" },
        { word: "record", ipa: "/ˈrek.ɔːd/", vi: "bản ghi" },
        { word: "record", ipa: "/rɪˈkɔːd/", vi: "ghi lại" }
      ]
    }
  ];

  /* -------------------------------- Decks --------------------------------- */
  const flashcardDecks = [
    {
      id: "travel", title: "Du lịch & sân bay", level: "A2 – B1", icon: "plane", tone: "warm",
      desc: "Từ cần cho chuyến đi: làm thủ tục, quá cảnh, hành lý.",
      cards: [
        { id: "t1", word: "itinerary", ipa: "/aɪˈtɪn.ər.ər.i/", vi: "lịch trình", def: "a detailed plan of a journey", example: "Our itinerary includes three cities.", star: true },
        { id: "t2", word: "boarding pass", ipa: "/ˈbɔː.dɪŋ pɑːs/", vi: "thẻ lên máy bay", def: "a card that lets you get on a plane", example: "Please show your boarding pass." },
        { id: "t3", word: "layover", ipa: "/ˈleɪ.əʊ.vər/", vi: "quá cảnh", def: "a short stop between flights", example: "We have a two-hour layover in Seoul." },
        { id: "t4", word: "aisle", ipa: "/aɪl/", vi: "lối đi", def: "the space between rows of seats", example: "I prefer an aisle seat." },
        { id: "t5", word: "customs", ipa: "/ˈkʌs.təmz/", vi: "hải quan", def: "the place where bags are checked at a border", example: "It took an hour to clear customs." },
        { id: "t6", word: "refund", ipa: "/ˈriː.fʌnd/", vi: "hoàn tiền", def: "money returned for a cancelled service", example: "She asked for a refund." },
        { id: "t7", word: "wander", ipa: "/ˈwɒn.dər/", vi: "đi lang thang", def: "to walk slowly with no fixed direction", example: "We wandered through the old town." },
        { id: "t8", word: "souvenir", ipa: "/ˌsuː.vənˈɪər/", vi: "quà lưu niệm", def: "something you buy to remember a place", example: "He bought a small souvenir." }
      ]
    },
    {
      id: "work", title: "Công việc & cuộc họp", level: "B1 – B2", icon: "briefcase", tone: "violet",
      desc: "Email, họp, phản hồi và hạn chót trong môi trường quốc tế.",
      cards: [
        { id: "w1", word: "deadline", ipa: "/ˈded.laɪn/", vi: "hạn chót", def: "the latest time to finish something", example: "The deadline is Friday.", star: true },
        { id: "w2", word: "follow up", ipa: "/ˈfɒl.əʊ ʌp/", vi: "theo dõi tiếp", def: "to check progress or remind someone", example: "I'll follow up with the client." },
        { id: "w3", word: "agenda", ipa: "/əˈdʒen.də/", vi: "chương trình họp", def: "a list of topics for a meeting", example: "The agenda has five items." },
        { id: "w4", word: "stakeholder", ipa: "/ˈsteɪk.həʊl.dər/", vi: "bên liên quan", def: "a person affected by a project", example: "We shared the plan with stakeholders." },
        { id: "w5", word: "brief", ipa: "/briːf/", vi: "bản tóm tắt yêu cầu", def: "short instructions or summary", example: "The design brief is clear." },
        { id: "w6", word: "feedback", ipa: "/ˈfiːd.bæk/", vi: "phản hồi", def: "comments about how to improve", example: "Thanks for the honest feedback." },
        { id: "w7", word: "workload", ipa: "/ˈwɜːk.ləʊd/", vi: "khối lượng việc", def: "the amount of work to do", example: "My workload is heavy this week." },
        { id: "w8", word: "postpone", ipa: "/pəˈspəʊn/", vi: "hoãn lại", def: "to move to a later time", example: "The meeting was postponed." }
      ]
    },
    {
      id: "daily", title: "Đời sống hằng ngày", level: "A2", icon: "utensils", tone: "primary",
      desc: "Những cụm từ dùng mỗi ngày: việc vặt, hàng xóm, đi làm.",
      cards: [
        { id: "d1", word: "errand", ipa: "/ˈer.ənd/", vi: "việc vặt", def: "a small task such as buying food", example: "I have a few errands to run." },
        { id: "d2", word: "bargain", ipa: "/ˈbɑː.ɡɪn/", vi: "mặc cả; món hời", def: "to discuss a lower price", example: "She bargained at the market." },
        { id: "d3", word: "neighbourhood", ipa: "/ˈneɪ.bə.hʊd/", vi: "khu phố", def: "the area around your home", example: "It is a quiet neighbourhood." },
        { id: "d4", word: "commute", ipa: "/kəˈmjuːt/", vi: "đi làm hằng ngày", def: "to travel regularly to work", example: "I commute by bus." },
        { id: "d5", word: "cozy", ipa: "/ˈkəʊ.zi/", vi: "ấm cúng", def: "warm and comfortable", example: "The café is small but cozy." },
        { id: "d6", word: "leftovers", ipa: "/ˈleft.əʊ.vəz/", vi: "đồ ăn thừa", def: "food not eaten at a meal", example: "We had leftovers for lunch." },
        { id: "d7", word: "catch up", ipa: "/kætʃ ʌp/", vi: "gặp để cập nhật", def: "to meet and share news", example: "Let's catch up on Sunday." },
        { id: "d8", word: "run out of", ipa: "/rʌn aʊt ɒv/", vi: "hết, cạn", def: "to have no more of something", example: "We ran out of milk." }
      ]
    }
  ];

  /* --------------------------------- Exams -------------------------------- */
  // Populated by the exam view. Graded answers stay on Node until submission.
  const examSets = [];

  /* -------------------------------- Grammar ------------------------------- */
  const grammarPoints = [
    {
      id: "perfect", title: "Hiện tại hoàn thành vs Quá khứ đơn", level: "B1", tone: "primary", icon: "clock",
      formula: "have/has + V3  ·  S + V2/ed",
      summary: "Hiện tại hoàn thành nối quá khứ với hiện tại; quá khứ đơn kể sự việc đã kết thúc.",
      examples: [
        { en: "I have lived here for three years.", vi: "Tôi đã sống ở đây ba năm (và vẫn còn)." },
        { en: "I lived in Da Nang in 2018.", vi: "Tôi từng sống ở Đà Nẵng năm 2018." }
      ],
      quiz: { prompt: "She ___ her keys, so she can't open the door.", options: ["lost", "has lost", "loses", "is losing"], answer: 1, explain: "Hành động quá khứ còn ảnh hưởng hiện tại → hiện tại hoàn thành." }
    },
    {
      id: "conditional", title: "Câu điều kiện loại 1 và 2", level: "B1", tone: "violet", icon: "refresh",
      formula: "If + present, will + V  ·  If + past, would + V",
      summary: "Loại 1: điều kiện có thể xảy ra. Loại 2: điều kiện không có thật ở hiện tại.",
      examples: [
        { en: "If it rains, we will stay home.", vi: "Nếu trời mưa, chúng tôi sẽ ở nhà." },
        { en: "If I were you, I would apply.", vi: "Nếu tôi là bạn, tôi sẽ ứng tuyển." }
      ],
      quiz: { prompt: "If it ___ tomorrow, we'll cancel the trip.", options: ["rains", "rained", "will rain", "raining"], answer: 0, explain: "Loại 1: If + hiện tại đơn, will + V." }
    },
    {
      id: "passive", title: "Câu bị động", level: "B1 – B2", tone: "sun", icon: "layers",
      formula: "be + V3 (+ by agent)",
      summary: "Dùng khi người thực hiện không quan trọng hoặc đã rõ.",
      examples: [
        { en: "The email was sent yesterday.", vi: "Email đã được gửi hôm qua." },
        { en: "English is spoken here.", vi: "Tiếng Anh được nói ở đây." }
      ],
      quiz: { prompt: "The bridge ___ in 1998.", options: ["built", "was built", "is building", "has built"], answer: 1, explain: "Bị động quá khứ: was built." }
    },
    {
      id: "relative", title: "Mệnh đề quan hệ", level: "B1", tone: "primary", icon: "users",
      formula: "who / which / that / whose / where",
      summary: "Nối thông tin bổ sung cho danh từ đứng trước.",
      examples: [
        { en: "The teacher who helped me was very kind.", vi: "Giáo viên đã giúp tôi rất tốt bụng." },
        { en: "The café where we met is small.", vi: "Quán cà phê nơi chúng tôi gặp rất nhỏ." }
      ],
      quiz: { prompt: "This is the book ___ changed my life.", options: ["who", "whose", "which", "where"], answer: 2, explain: "Danh từ chỉ vật → which/that." }
    },
    {
      id: "articles", title: "Mạo từ a / an / the", level: "A2 – B1", tone: "warm", icon: "book",
      formula: "a/an + danh từ đếm được số ít · the + đã xác định",
      summary: "a/an khi nhắc lần đầu; the khi cả người nói và người nghe đã biết.",
      examples: [
        { en: "I saw a dog. The dog was friendly.", vi: "Tôi thấy một con chó. Con chó đó thân thiện." },
        { en: "She is an engineer.", vi: "Cô ấy là kỹ sư." }
      ],
      quiz: { prompt: "He is ___ honest person.", options: ["a", "an", "the", "—"], answer: 1, explain: "“honest” có h câm, bắt đầu bằng âm nguyên âm /ɒ/ → an." }
    },
    {
      id: "compare", title: "So sánh hơn và so sánh nhất", level: "A2 – B1", tone: "violet", icon: "chart",
      formula: "adj-er / more adj  ·  the adj-est / the most adj",
      summary: "So sánh hơn dùng than; so sánh nhất dùng the.",
      examples: [
        { en: "This book is more interesting than that one.", vi: "Cuốn sách này thú vị hơn cuốn kia." },
        { en: "It is the most beautiful beach I know.", vi: "Đó là bãi biển đẹp nhất tôi biết." }
      ],
      quiz: { prompt: "This is ___ film I have ever seen.", options: ["best", "the best", "better", "the better"], answer: 1, explain: "So sánh nhất: the best." }
    }
  ];

  /* ------------------------------- Mistakes ------------------------------- */
  const mistakeBank = [
    { id: "m-seed-1", kind: "grammar", prompt: "I have saw this film.", fix: "I have seen this film.", note: "Sau have/has dùng V3: seen.", due: "today", route: "grammar" },
    { id: "m-seed-2", kind: "pron", prompt: "three", fix: "/θriː/", note: "Đặt lưỡi giữa hai răng, không đọc thành “tree”.", due: "today", route: "pron" },
    { id: "m-seed-3", kind: "vocab", prompt: "do a decision", fix: "make a decision", note: "Cụm cố định với make.", due: "soon", route: "flashcards" }
  ];

  /* ------------------------------- Dictionary ----------------------------- */
  const dictionary = [
    { word: "serendipity", ipa: "/ˌser.ənˈdɪp.ə.ti/", pos: "noun", vi: "sự tình cờ may mắn", def: "the chance of finding something good without looking for it", example: "Meeting her was pure serendipity.", topic: "life" },
    { word: "itinerary", ipa: "/aɪˈtɪn.ər.ər.i/", pos: "noun", vi: "lịch trình", def: "a detailed plan of a journey", example: "Our itinerary includes three cities.", topic: "travel" },
    { word: "deadline", ipa: "/ˈded.laɪn/", pos: "noun", vi: "hạn chót", def: "the latest time to finish something", example: "The deadline is Friday.", topic: "work" },
    { word: "resilient", ipa: "/rɪˈzɪl.i.ənt/", pos: "adj", vi: "kiên cường", def: "able to recover quickly from difficulties", example: "She is resilient after setbacks.", topic: "life" },
    { word: "follow up", ipa: "/ˈfɒl.əʊ ʌp/", pos: "phrasal verb", vi: "theo dõi tiếp", def: "to check progress after an earlier contact", example: "I'll follow up next week.", topic: "work" },
    { word: "wander", ipa: "/ˈwɒn.dər/", pos: "verb", vi: "đi lang thang", def: "to walk slowly with no fixed direction", example: "We wandered through the old town.", topic: "travel" },
    { word: "savour", ipa: "/ˈseɪ.vər/", pos: "verb", vi: "thưởng thức chậm", def: "to enjoy something slowly", example: "Savour every bite.", topic: "food" },
    { word: "brilliant", ipa: "/ˈbrɪl.jənt/", pos: "adj", vi: "xuất sắc", def: "extremely good or clever", example: "That was a brilliant idea.", topic: "life" },
    { word: "postpone", ipa: "/pəˈspəʊn/", pos: "verb", vi: "hoãn", def: "to move an event to a later time", example: "The meeting was postponed.", topic: "work" },
    { word: "commute", ipa: "/kəˈmjuːt/", pos: "verb", vi: "đi làm hằng ngày", def: "to travel regularly between home and work", example: "I commute by bus.", topic: "life" },
    { word: "bargain", ipa: "/ˈbɑː.ɡɪn/", pos: "noun/verb", vi: "món hời; mặc cả", def: "something cheap or to discuss a price", example: "This jacket was a bargain.", topic: "shopping" },
    { word: "layover", ipa: "/ˈleɪ.əʊ.vər/", pos: "noun", vi: "quá cảnh", def: "a stop between flights", example: "We had a short layover.", topic: "travel" },
    { word: "stakeholder", ipa: "/ˈsteɪk.həʊl.dər/", pos: "noun", vi: "bên liên quan", def: "a person affected by a project", example: "We updated the stakeholders.", topic: "work" },
    { word: "immersive", ipa: "/ɪˈmɜː.sɪv/", pos: "adj", vi: "đắm chìm", def: "making you feel completely involved", example: "It was an immersive experience.", topic: "tech" },
    { word: "patiently", ipa: "/ˈpeɪ.ʃənt.li/", pos: "adv", vi: "kiên nhẫn", def: "in a calm way that accepts delays", example: "He listened patiently.", topic: "life" },
    { word: "leftovers", ipa: "/ˈleft.əʊ.vəz/", pos: "noun", vi: "đồ ăn thừa", def: "food not eaten at a meal", example: "We had leftovers for lunch.", topic: "food" },
    { word: "cozy", ipa: "/ˈkəʊ.zi/", pos: "adj", vi: "ấm cúng", def: "warm and comfortable", example: "The café is cozy.", topic: "life" },
    { word: "errand", ipa: "/ˈer.ənd/", pos: "noun", vi: "việc vặt", def: "a small task such as buying food", example: "I have errands to run.", topic: "life" },
    { word: "burnout", ipa: "/ˈbɜːn.aʊt/", pos: "noun", vi: "kiệt sức do làm việc", def: "extreme tiredness from too much work", example: "Breaks help prevent burnout.", topic: "work" },
    { word: "feedback", ipa: "/ˈfiːd.bæk/", pos: "noun", vi: "phản hồi", def: "comments about how to improve", example: "Thanks for the feedback.", topic: "work" },
    { word: "neighbourhood", ipa: "/ˈneɪ.bə.hʊd/", pos: "noun", vi: "khu phố", def: "the area around your home", example: "It is a quiet neighbourhood.", topic: "life" }
  ];

  /* ------------------------------ Focus rooms ----------------------------- */
  const focusRooms = [
    { code: "LF-25", name: "Cùng nhau 25 phút", host: "Thu Hà", level: "B1 – B2", members: 3, topic: "Deep work", tone: "primary" },
    { code: "LF-50", name: "Pomodoro 50/10", host: "Bảo Long", level: "Mọi trình độ", members: 5, topic: "Exam prep", tone: "violet" },
    { code: "LF-15", name: "Học nhẹ buổi sáng", host: "Ngọc Diệp", level: "A2 – B1", members: 2, topic: "Reading", tone: "warm" }
  ];

  /* ------------------------------- Helpers -------------------------------- */
  function allCards() {
    const out = [];
    flashcardDecks.forEach(d => d.cards.forEach(c => out.push(Object.assign({ deck: d.id, deckTitle: d.title }, c))));
    return out;
  }

  function cardState(progress, id) {
    return (progress && progress.cards && progress.cards[id]) || null;
  }

  // Lịch ôn chung (LF.reviews) là nguồn chính, giống màn Thẻ từ. Chỉ đếm bộ luyện thêm khi lịch chung chưa nạp.
  function dueCount(progress) {
    if (LF.reviews) return LF.reviews.due.length;
    const today = LF.util.todayKey();
    return allCards().filter(c => {
      const st = cardState(progress, c.id);
      if (!st) return true;
      if (st.due && st.due > today) return false;
      return true;
    }).length;
  }

  function decksFor(progress) {
    const saved = (progress && progress.savedWords) || [];
    if (!saved.length) return flashcardDecks;
    const cards = saved.map(word => {
      const d = dictionary.find(x => x.word === word);
      if (!d) return null;
      return {
        id: "dict_" + word, word: d.word, ipa: d.ipa, vi: d.vi,
        def: d.def, example: d.example, star: true
      };
    }).filter(Boolean);
    if (!cards.length) return flashcardDecks;
    return flashcardDecks.concat([{
      id: "saved", title: "Từ đã lưu", level: "Của bạn", icon: "star", tone: "sun",
      desc: "Những từ bạn lưu khi tra từ điển, sẵn sàng để ôn.", cards
    }]);
  }

  function lessonIcon(type) {
    return { listen: "headphones", speak: "mic", read: "book", write: "pen", chat: "message", checkpoint: "trophy" }[type] || "book";
  }

  function lessonTone(type) {
    return { listen: "primary", speak: "warm", read: "violet", write: "sun", chat: "primary", checkpoint: "warm" }[type] || "primary";
  }

  function todayPlan(profile, progress, limit) {
    const lessons = [];
    buildPath(profile).forEach(u => u.lessons.forEach(l => lessons.push(Object.assign({ unit: u }, l))));
    const next = lessons[Math.min(progress ? (progress.stats.pathDone || 0) : 0, lessons.length - 1)] || lessons[0];
    const due = dueCount(progress);
    const list = [
      {
        id: "flash", kind: "flash", chip: "Khởi động", icon: "layers", tone: "violet",
        title: due ? `Ôn ${Math.min(due, 12)} thẻ đến hạn` : "Ôn nhanh bộ thẻ",
        desc: due ? "Thẻ trong hộp vàng sắp quên — ôn trước khi học bài mới." : "Giữ trí nhớ từ vựng bằng một vòng thẻ ngắn.",
        minutes: 5, xp: 20, route: "flashcards"
      },
      {
        id: "lesson", kind: "lesson", chip: "Bài tiếp theo", icon: lessonIcon(next.type), tone: lessonTone(next.type),
        title: next.title, desc: `${next.unit.title} · ${next.meta}`,
        minutes: 10, xp: next.xp, route: next.type === "checkpoint" ? "path" : next.type
      },
      {
        id: "pron", kind: "pron", chip: "Kiểm nhanh", icon: "volume", tone: "warm",
        title: "Phát âm: âm /θ/ và /ð/", desc: "Nghe mẫu 3 tốc độ, ghi âm 2 từ và xem điểm tương đồng.",
        minutes: 5, xp: 20, route: "pron"
      },
      {
        id: "exam", kind: "exam", chip: "Ôn tập", icon: "graduation", tone: "sun",
        title: "Mini test 10 phút", desc: "6 câu IELTS Academic, có đồng hồ và tự lưu bài.",
        minutes: 10, xp: 30, route: "exams"
      },
      {
        id: "listen", kind: "listen", chip: "Kết thúc", icon: "headphones", tone: "primary",
        title: "Nghe hiểu: Một ngày ở thành phố", desc: "Bài nghe nhẹ nhàng để kết thúc buổi học.",
        minutes: 8, xp: 25, route: "listen"
      }
    ];
    return limit ? list.slice(0, limit) : list;
  }

  function featureProgress(profile, progress) {
    const p = progress || { stats: {}, toolStats: {}, cards: {} };
    const known = Object.keys(p.cards || {}).filter(id => (p.cards[id].box || 1) >= 2).length;
    const clamp = (n, max) => Math.min(max, Math.max(0, n));
    return [
      { key: "flash", label: "Thẻ từ vựng", icon: "layers", tone: "violet", done: clamp(known, allCards().length), total: allCards().length, route: "flashcards" },
      { key: "pron", label: "Phát âm", icon: "volume", tone: "warm", done: clamp((p.stats.pron || 0) * 4, 32), total: 32, route: "pron" },
      { key: "exam", label: "Luyện đề", icon: "graduation", tone: "sun", done: clamp(p.stats.exam || 0, 6), total: 6, route: "exams" },
      { key: "listen", label: "Nghe", icon: "headphones", tone: "primary", done: clamp(p.stats.listen || 0, 10), total: 10, route: "listen" },
      { key: "read", label: "Đọc", icon: "book", tone: "violet", done: clamp(p.stats.read || 0, 8), total: 8, route: "read" },
      { key: "grammar", label: "Ngữ pháp", icon: "check", tone: "primary", done: clamp(p.stats.grammar || 0, 6), total: 6, route: "grammar" },
      { key: "chat", label: "Nói cùng AI", icon: "message", tone: "warm", done: clamp(p.stats.chat || 0, 8), total: 8, route: "chat" }
    ];
  }

  function studySchedule(profile, progress, week=0) {
    return LF.week.makeWeek({today:LF.util.todayKey(),budget:profile?.minutes,week,
      facts:LF.agenda,moves:LF.drafts.read("weekMoves")||{},evening:progress?.planShifted,resume:LF.weekResume});
  }

  return {
    goals, levels, interests, styles, minuteOptions, styleTips, levelInfo,
    placement, articles, listeningLesson, speakingSentences, writingPrompts, scenarios,
    badges, shop, leaderboard, missionDefs, topicMeta,
    notifications, boxMeta, cefrIelts, pronunciationGroups, flashcardDecks, examSets,
    grammarPoints, mistakeBank, dictionary, focusRooms,
    topicFor, articleFor, writingFor, scenarioFor, goalXpFor, buildPath,
    allCards, cardState, dueCount, decksFor, todayPlan, featureProgress, studySchedule,
    lessonIcon, lessonTone
  };
})();