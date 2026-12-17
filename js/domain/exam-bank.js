// Static preview only. On Node this file is read server-side, outside the public asset response.
export const examSets = [
    {
      id: "ielts-ac", title: "IELTS Academic — Reading mini", tag: "IELTS", level: "B2", minutes: 15,
      desc: "6 câu đọc hiểu học thuật, có đồng hồ và giải thích đáp án.", tone: "primary", icon: "graduation",
      parts: [
        {
          name: "Passage 1 · Urban trees",
          passage: "City trees do more than decorate streets. They lower temperatures, absorb noise and give birds a place to live. However, young trees need water for at least two years before they can survive alone.",
          questions: [
            { prompt: "What is one benefit of city trees mentioned?", options: ["They reduce temperatures", "They attract more cars", "They replace parks", "They block sunlight completely"], answer: 0, explain: "Đoạn văn nêu “They lower temperatures”." },
            { prompt: "How long do young trees need water?", options: ["A few weeks", "At least two years", "Ten years", "Only in summer"], answer: 1, explain: "“need water for at least two years”." }
          ]
        },
        {
          name: "Passage 2 · Learning by teaching",
          passage: "Students who explain a concept to someone else remember it better. The effort of choosing simple words forces them to notice gaps in their own understanding. Teachers often use this method in group work.",
          questions: [
            { prompt: "Why does explaining help learners?", options: ["It saves time", "It shows gaps in understanding", "It replaces homework", "It improves handwriting"], answer: 1, explain: "Việc giải thích buộc người học nhận ra lỗ hổng hiểu biết." },
            { prompt: "Where is the method often used?", options: ["In exams", "In group work", "In sports", "At home only"], answer: 1, explain: "“Teachers often use this method in group work.”" }
          ]
        },
        {
          name: "Passage 3 · Remote work",
          passage: "Remote work saves commuting time, but it can blur the line between work and rest. Some companies now ask staff to switch off notifications after 7 p.m. to protect their evenings.",
          questions: [
            { prompt: "What problem can working remotely cause?", options: ["Longer commutes", "Higher salaries", "Fewer meetings", "Difficulty separating work from rest"], answer: 3, explain: "Cụm “blur the line” diễn tả việc khó tách bạch giờ làm và giờ nghỉ." },
            { prompt: "What do some companies ask staff to do?", options: ["Start earlier", "Turn off notifications after 7 p.m.", "Work weekends", "Stop using email"], answer: 1, explain: "“switch off notifications after 7 p.m.”" }
          ]
        }
      ]
    },
    {
      id: "toeic", title: "TOEIC — Listening & Reading mini", tag: "TOEIC", level: "B1", minutes: 12,
      desc: "6 câu về thông báo, email và lời nhắn công sở. Có thể nghe hoặc đọc lời nhắn.", tone: "sun", icon: "briefcase",
      parts: [
        {
          name: "Part 1 · Office notices",
          passage: "NOTICE: The elevator will be serviced on Tuesday from 9 to 11 a.m. Please use the stairs.",
          questions: [
            { prompt: "What should employees do on Tuesday morning?", options: ["Take the stairs", "Work from home", "Use the elevator", "Arrive after 11"], answer: 0, explain: "Thông báo yêu cầu dùng cầu thang trong thời gian bảo trì." },
            { prompt: "What time does the service end?", options: ["9 a.m.", "10 a.m.", "11 a.m.", "12 p.m."], answer: 2, explain: "“from 9 to 11 a.m.”" }
          ]
        },
        {
          name: "Part 2 · Email",
          passage: "From: Lan\nTo: Team\nSubject: Friday meeting\n\nOur Friday meeting moves to 2 p.m. Please send your weekly report before noon on Thursday so we can review it together.",
          questions: [
            { prompt: "When is the meeting?", options: ["Friday morning", "Friday at 2 p.m.", "Thursday at noon", "Monday"], answer: 1, explain: "Email nêu rõ “moves to 2 p.m.” vào thứ Sáu." },
            { prompt: "When should reports be sent?", options: ["Before noon Thursday", "After the meeting", "Friday morning", "Monday"], answer: 0, explain: "“before noon on Thursday”." }
          ]
        },
        {
          name: "Part 3 · Phone message",
          audio: true,
          passage: "Hi, this is Huy from Sales. The client wants to change the delivery date to 15 May. Please confirm with the warehouse and call me back today.",
          questions: [
            { prompt: "What does the client want to change?", options: ["The price", "The delivery date", "The product", "The address"], answer: 1, explain: "Khách muốn đổi ngày giao hàng." },
            { prompt: "What should the listener do today?", options: ["Call the client", "Confirm with the warehouse and call back", "Send an email", "Visit the client"], answer: 1, explain: "“Please confirm with the warehouse and call me back today.”" }
          ]
        }
      ]
    },
    {
      id: "cefr-b1", title: "CEFR B1 — Kiểm tra ngắn", tag: "CEFR", level: "B1", minutes: 10,
      desc: "6 câu luyện ngữ pháp và từ vựng ở mức B1.", tone: "violet", icon: "target",
      parts: [
        {
          name: "Grammar & vocabulary",
          questions: [
            { prompt: "I ___ in Hanoi since 2019.", options: ["live", "lived", "have lived", "am living"], answer: 2, explain: "Since + mốc thời gian → hiện tại hoàn thành." },
            { prompt: "If I had more time, I ___ a new language.", options: ["learn", "will learn", "would learn", "learned"], answer: 2, explain: "Câu điều kiện loại 2: would + V." },
            { prompt: "The report ___ by the manager yesterday.", options: ["wrote", "was written", "is written", "has written"], answer: 1, explain: "Bị động quá khứ: was/were + V3." },
            { prompt: "She is the person ___ helped me.", options: ["which", "who", "whose", "where"], answer: 1, explain: "Đại từ quan hệ cho người, chủ ngữ: who." },
            { prompt: "“Exhausted” means ___.", options: ["very tired", "very excited", "very hungry", "very late"], answer: 0, explain: "Exhausted = kiệt sức." },
            { prompt: "We need to ___ a decision by Friday.", options: ["do", "keep", "send", "make"], answer: 3, explain: "Make a decision có nghĩa là đưa ra quyết định." }
          ]
        }
      ]
    }
  ];
