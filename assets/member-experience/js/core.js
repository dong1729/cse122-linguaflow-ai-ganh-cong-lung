/* ==========================================================================
   LinguaFlow — core: state, router, shell, UI helpers, speech, charts
   ========================================================================== */
window.LF = window.LF || {};

LF.drafts = (() => {
  const key = name => ["lf.practice.2", window.LFSession?.scope, window.LF_MEMBER_USER_ID, name].join(".");
  function read(name) {
    try { return JSON.parse(localStorage.getItem(key(name))); } catch { return null; }
  }
  function save(name, value) {
    try {
      if (value == null) localStorage.removeItem(key(name));
      else localStorage.setItem(key(name), JSON.stringify(value));
      return true;
    } catch { return false; }
  }
  const server = Number(document.querySelector('meta[name="lf-clock"]')?.content);
  const started = performance.now();
  const now = () => server ? server + performance.now() - started : Date.now();
  const left = end => Math.max(0, Math.ceil((end - now()) / 1000));
  return { read, save, now, left };
})();

LF.util = (function () {
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (str) => String(str == null ? "" : str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const fmt = (n) => Number(n || 0).toLocaleString("vi-VN");
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const todayKey = () => {
    const d = new Date();
    return d.toLocaleDateString("en-CA",{timeZone:"Asia/Ho_Chi_Minh"});
  };
  // Cùng quy tắc với máy chủ (backend/preferences.js) để tên lưu được trên mọi thiết bị.
  const validName = (name) => {
    const text = String(name || "").trim();
    return text.length >= 2 && text.length <= 24 && !/[<>\u0000-\u001f]/.test(text);
  };
  const initials = (name) => {
    const parts = String(name || "Bạn").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "B";
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  };
  const weekdayLabels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  // Mọi mốc ngày giờ tính theo Việt Nam, không theo múi giờ của máy.
  const dayAfter = (days) => {
    const d = new Date(todayKey());
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  };
  const hourNow = () => new Date(Date.now() + 7 * 36e5).getUTCHours();
  const last7 = () => {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const iso = dayAfter(-i), d = new Date(iso);
      out.push({ label: weekdayLabels[d.getUTCDay()], date: d.getUTCDate(), iso, today: i === 0 });
    }
    return out;
  };
  const greeting = () => {
    const h = hourNow();
    if (h < 11) return "Chào buổi sáng";
    if (h < 14) return "Chào buổi trưa";
    if (h < 18) return "Chào buổi chiều";
    return "Chào buổi tối";
  };
  const countUp = (el, to, dur) => {
    if (!el) return;
    const motion = LF.store.getProgress();
    if ((motion && motion.motion === false) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = fmt(to); return;
    }
    const from = 0, start = performance.now(), d = dur || 900;
    const step = (now) => {
      const t = clamp((now - start) / d, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(Math.round(from + (to - from) * eased));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  // Bàn phím điện thoại tự gõ dấu nháy cong: "I’d" phải khớp với "I'd".
  const plainWords = (text) => String(text).toLowerCase().replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9'\s]/g, "").trim().split(/\s+/).filter(Boolean);
  const similarity = (a, b) => {
    const s1 = plainWords(a);
    const s2 = plainWords(b);
    if (!s1.length || !s2.length) return 0;
    const dp = Array.from({ length: s1.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= s2.length; j++) dp[0][j] = j;
    for (let i = 1; i <= s1.length; i++) {
      for (let j = 1; j <= s2.length; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (s1[i - 1] === s2[j - 1] ? 0 : 1)
        );
      }
    }
    return Math.max(0, Math.round((1 - dp[s1.length][s2.length] / Math.max(s1.length, s2.length)) * 100));
  };
  // Cùng cỡ cấp với js/components/gamify.js (250 XP/cấp) để hai khu hiển thị cùng cấp.
  const XP_PER_LEVEL = 250;
  const levelFromXp = (xp) => Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1);
  const xpToNext = (xp) => XP_PER_LEVEL - (xp % XP_PER_LEVEL);
  return { $, $$, esc, fmt, clamp, todayKey, dayAfter, hourNow, validName, initials, last7, greeting, countUp, plainWords, similarity, levelFromXp, xpToNext, XP_PER_LEVEL };
})();

/* ================================= Store ================================= */
LF.store = (function () {
  const KEY = `linguaflow.member.v1:${window.LF_MEMBER_USER_ID || "anonymous"}`;
  let state = { profile: null, progress: null };

  // Phiên bản 2: hồ sơ mới bắt đầu từ 0 — không còn số mẫu 1.320 XP / 12 ngày / 126 từ.
  // XP, chuỗi, số từ và độ chính xác được ghi đè bằng syncOfficial() từ progressLogs.
  const METRICS_VERSION = 2;
  const seedProgress = (profile) => ({
    metricsVersion: METRICS_VERSION,
    xp: 0,
    coins: 0,
    streak: 0,
    bestStreak: 0,
    dailyGoal: LF.data.goalXpFor(profile.minutes || 20),
    dailyXp: 0,
    week: [0, 0, 0, 0, 0, 0, 0],
    stats: {
      lessons: 0, listen: 0, speak: 0, read: 0, write: 0, chat: 0, night: 0,
      todayListen: 0, todaySpeak: 0, todayRead: 0, todayChat: 0, todayWrite: 0,
      words: 0, accuracy: null, minutes: 0, pathDone: 0
    },
    official: null,
    claimed: [],
    owned: [],
    sound: true,
    motion: true,
    readNotifs: [],
    planShifted: null,
    mistakes: [],
    cards: {},
    savedWords: [],
    dictRecent: [],
    focusMinutes: 0,
    toolStats: { pron: 0, flash: 0, exam: 0, grammar: 0, focus: 0 },
    writingDrafts: {},
    writingHistory: [],
    today: LF.util.todayKey(),
    joined: LF.util.todayKey()
  });

  const surfaceFor = () => {
    const profile = state.profile;
    const pref = window.LFSession?.preference() || profile?.theme || "system";
    if (pref === "light" || pref === "dark") return pref;
    let sysDark = false;
    try { sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches; } catch (e) {}
    return sysDark ? "dark" : "light";
  };

  const applyTheme = () => {
    const root = document.documentElement;
    root.dataset.theme = "adults";
    root.dataset.surface = surfaceFor();
    const p = state.progress;
    root.dataset.motion = p && p.motion === false ? "off" : "on";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
      if (bg) meta.setAttribute("content", bg);
    }
  };

  const ensureToday = () => {
    const p = state.progress;
    if (!p) return;
    const today = LF.util.todayKey();
    if (p.today !== today) {
      const gap = Math.round((Date.parse(today) - Date.parse(p.today)) / 864e5);
      p.today = today;
      // Phần tử cuối là hôm nay: dời trái đúng số ngày đã qua, kể cả những ngày không mở web.
      const shift = LF.util.clamp(gap || 1, 1, 7);
      p.week = (p.week || []).concat(Array(shift).fill(0)).slice(-7);
      p.dailyXp = 0;
      p.stats.todayListen = 0;
      p.stats.todaySpeak = 0;
      p.stats.todayRead = 0;
      p.stats.todayChat = 0;
      p.stats.todayWrite = 0;
      // Thưởng tuần chỉ mở lại sau 7 ngày, không theo nhiệm vụ ngày.
      const weekly = Date.parse(today) - Date.parse(p.weeklyClaimedOn) < 7 * 864e5;
      p.claimed = weekly ? ["weekly"] : [];
      save();
    }
  };

  // Hồ sơ cũ (v1) được tạo với số mẫu cố định. Trừ đúng phần mẫu, giữ phần học thật,
  // và lưu bản sao nguyên trạng vào khóa ".backup-v1" để có thể khôi phục.
  const SEED_V1 = { xp: 1320, coins: 240, lessons: 8, listen: 3, read: 2, chat: 1, words: 126, minutes: 96, pathDone: 4 };
  const migrateProgress = (raw, progress) => {
    if (!progress || progress.metricsVersion >= METRICS_VERSION) return progress;
    try {
      if (!localStorage.getItem(KEY + ".backup-v1")) localStorage.setItem(KEY + ".backup-v1", raw);
    } catch (e) { /* hết dung lượng: vẫn nâng cấp, số chính thức lấy từ progressLogs */ }
    const less = (value, seed) => Math.max(0, (Number(value) || 0) - seed);
    progress.xp = less(progress.xp, SEED_V1.xp);
    progress.coins = less(progress.coins, SEED_V1.coins);
    ["lessons", "listen", "read", "chat", "words", "minutes", "pathDone"].forEach(k => {
      progress.stats[k] = less(progress.stats[k], SEED_V1[k]);
    });
    progress.stats.accuracy = null;
    // Không tách được XP thật khỏi mẫu trong biểu đồ tuần cũ → đặt lại về 0.
    progress.week = [0, 0, 0, 0, 0, 0, 0];
    progress.dailyXp = 0;
    progress.streak = 0;
    progress.bestStreak = 0;
    progress.official = null;
    progress.metricsVersion = METRICS_VERSION;
    return progress;
  };

  const load = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.profile) {
          state.profile = parsed.profile;
          state.progress = migrateProgress(raw, parsed.progress) || seedProgress(parsed.profile);
          const seeded = seedProgress(state.profile);
          ["readNotifs", "planShifted", "mistakes", "cards", "savedWords", "dictRecent", "focusMinutes", "toolStats", "writingDrafts", "writingHistory"].forEach(k => {
            if (state.progress[k] === undefined) state.progress[k] = seeded[k];
          });
          state.profile.theme = window.LFSession?.preference() || state.profile.theme || "system";
          if (!state.profile.plan) state.profile.plan = "free";
          save();
        }
      }
    } catch (e) { /* private mode / file restrictions */ }
    applyTheme();
    ensureToday();
    if (window.LF.official) syncOfficial(window.LF.official, { silent: true });
  };

  /* Nhận số liệu chính thức (tính từ progressLogs/cardReviews/quizResults trong linguaflow.db.v1)
     do js/learning/member-progress.js gửi sang. Khu tự học chỉ hiển thị, không tự tính lại. */
  const syncWallet = w => {
    const p=state.progress;
    if(!p)return;
    p.coins=w.balance;
    p.owned=w.owned.slice();
    p.equipped={...w.equipped};
    save();
  };
  const syncOfficial = (m, opts) => {
    const p = state.progress;
    if (!p || !m) return false;
    if(LF.wallet)syncWallet(LF.wallet);
    p.xp = m.xp;
    p.streak = m.streak;
    p.bestStreak = Math.max(m.bestStreak || 0, m.streak || 0);
    if (Number.isInteger(m.pathDone)) p.stats.pathDone = m.pathDone;
    p.stats.words = m.learned;
    p.stats.accuracy = m.quizAccuracy;
    p.official = { syncedAt: new Date().toISOString(), quizCount: m.quizCount, practiceCount: m.practiceCount, activityCount: m.activityCount };
    save();
    if (!(opts && opts.silent) && LF.shell) LF.shell.refresh();
    return true;
  };

  // Nhãn nguồn số liệu để giao diện nói rõ con số đến từ đâu.
  const metricsSource = () => {
    const p = state.progress;
    return p && p.official
      ? "Đồng bộ với Tổng quan"
      : "Chưa đồng bộ với Tổng quan — chỉ tính trong khu tự học";
  };

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  };

  // Tab khác vừa lưu: nhận bản mới, nếu không lần lưu sau ở tab này sẽ xóa nháp và từ đã lưu bên kia.
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY || !e.newValue || !state.profile) return;
    try {
      const next = JSON.parse(e.newValue);
      if (!next?.profile || !next.progress) return;
      state = next;
      if (LF.shell) LF.shell.refresh();
    } catch (err) { /* dữ liệu lạ: giữ bản đang có */ }
  });

  const getProfile = () => state.profile;
  // Trang mở qua nửa đêm: sang ngày mới trước khi đọc hoặc cộng số liệu của hôm nay.
  const getProgress = () => { ensureToday(); return state.progress; };

  const createProfile = (data) => {
    const isNew = !state.profile;
    state.profile = Object.assign({}, data, { placementDone: isNew ? false : !!(state.profile && state.profile.placementDone) });
    if (!state.progress) state.progress = seedProgress(state.profile);
    state.progress.dailyGoal = LF.data.goalXpFor(state.profile.minutes || 20);
    save();
    applyTheme();
    return state.profile;
  };

  const updateProfile = (patch) => {
    if (!state.profile) return null;
    Object.assign(state.profile, patch);
    window.LFSession?.sync(patch);
    if (patch.minutes && state.progress) state.progress.dailyGoal = LF.data.goalXpFor(patch.minutes);
    save();
    applyTheme();
    return state.profile;
  };

  const finishPlacement = (level) => {
    if (!state.profile) return;
    state.profile.level = level;
    state.profile.placementDone = true;
    save();
  };

  const resetAll = () => {
    state = { profile: null, progress: null };
    try { localStorage.removeItem(KEY); } catch (e) {}
    applyTheme();
  };

  const addXp = (amount, opts) => {
    const p = getProgress();
    if (!p) return;
    const beforeLevel = LF.util.levelFromXp(p.xp);
    const beforeDaily = p.dailyXp;
    p.xp += amount;
    p.dailyXp += amount;
    if (p.week && p.week.length) p.week[p.week.length - 1] += amount;
    if (opts && opts.coins && !document.querySelector(`meta[name="lf-member"], meta[name="lf-trial"]`)) p.coins += opts.coins;
    if (beforeDaily === 0 && p.dailyXp > 0) {
      p.streak = (p.streak || 0) + 1;
      p.bestStreak = Math.max(p.bestStreak || 0, p.streak);
    }
    save();
    if (LF.shell) LF.shell.refresh();
    return { levelUp: LF.util.levelFromXp(p.xp) > beforeLevel, level: LF.util.levelFromXp(p.xp) };
  };

  // Báo cho cầu nối ghi một progressLog; eventId giúp chống ghi trùng khi sự kiện phát lại.
  const emitCompleted = (kind, xp) => {
    const eventId = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.dispatchEvent(new CustomEvent("linguaflow:member-completed", { detail: { kind, xp: Number(xp) || 0, eventId } }));
  };

  const finishActivity = (kind, xp, coins) => {
    const p = getProgress();
    if (!p) return;
    p.stats.lessons += 1;
    p.stats[kind] = (p.stats[kind] || 0) + 1;
    const todayKey = "today" + kind.charAt(0).toUpperCase() + kind.slice(1);
    if (typeof p.stats[todayKey] === "number") p.stats[todayKey] += 1;
    if (LF.util.hourNow() >= 22) p.stats.night += 1;
    const steps = LF.data.buildPath(state.profile).flatMap(unit=>unit.lessons);
    if (steps[p.stats.pathDone || 0]?.type === kind) p.stats.pathDone = (p.stats.pathDone || 0) + 1;
    const res = addXp(xp, { coins: coins || 0 });
    save();
    emitCompleted(kind, xp);
    return res || { levelUp: false };
  };

  const claimMission = (id, coins) => {
    const p = state.progress;
    if (!p || p.claimed.includes(id)) return false;
    p.claimed.push(id);
    if (id === "weekly") p.weeklyClaimedOn = LF.util.todayKey();
    p.coins += coins;
    save();
    if (LF.shell) LF.shell.refresh();
    return true;
  };

  const buyItem = (id, price) => {
    const p = state.progress;
    if (!p) return { ok: false, reason: "Chưa có hồ sơ" };
    if (p.owned.includes(id)) return { ok: false, reason: "Bạn đã sở hữu vật phẩm này" };
    if (p.coins < price) return { ok: false, reason: "Không đủ xu" };
    p.coins -= price;
    p.owned.push(id);
    save();
    if (LF.shell) LF.shell.refresh();
    return { ok: true };
  };

  const toggleSetting = (key) => {
    const p = state.progress;
    if (!p) return;
    p[key] = !p[key];
    save();
    applyTheme();
  };

  const setTheme = (pref) => {
    if (!state.profile) return;
    state.profile.theme = ["light", "dark", "system"].includes(pref) ? pref : "system";
    window.LFSession?.apply(undefined,state.profile.theme);
    save();
    applyTheme();
  };

  // shared completion for the tool modules (pron / flash / exam / grammar / focus)
  const logTool = (kind, xp, coins) => {
    const p = getProgress();
    if (!p) return;
    p.stats.lessons += 1;
    p.stats[kind] = (p.stats[kind] || 0) + 1;
    p.toolStats[kind] = (p.toolStats[kind] || 0) + 1;
    const tk = "today" + kind.charAt(0).toUpperCase() + kind.slice(1);
    if (typeof p.stats[tk] === "number") p.stats[tk] += 1;
    addXp(xp, { coins: coins || 0 });
    save();
    emitCompleted(kind, xp);
  };

  const saveMistake = (item) => {
    const p = state.progress;
    if (!p || !item) return;
    const list = p.mistakes || (p.mistakes = []);
    const idx = list.findIndex(m => m.id === item.id);
    const entry = Object.assign({ at: LF.util.todayKey(), due: LF.util.todayKey() }, item);
    if (idx >= 0) list[idx] = Object.assign(list[idx], entry, { at: list[idx].at });
    else list.unshift(entry);
    if (list.length > 40) list.length = 40;
    save();
  };

  const removeMistake = (id) => {
    const p = state.progress;
    if (!p || !p.mistakes) return;
    p.mistakes = p.mistakes.filter(m => m.id !== id);
    save();
  };

  const deferMistake = (id, days) => {
    const p = state.progress;
    if (!p || !p.mistakes) return;
    const item = p.mistakes.find(m => m.id === id);
    if (!item) return;
    item.due = LF.util.dayAfter(days || 1);
    save();
  };

  const addDictRecent = (word) => {
    const p = state.progress;
    if (!p || !word) return;
    const list = (p.dictRecent || []).filter(w => w !== word);
    list.unshift(word);
    if (list.length > 6) list.length = 6;
    p.dictRecent = list;
    save();
  };

  const markNotif = (id) => {
    const p = state.progress;
    if (!p || !id) return;
    const list = p.readNotifs || (p.readNotifs = []);
    if (!list.includes(id)) { list.push(id); save(); }
  };

  const markAllNotifs = () => {
    const p = state.progress;
    if (!p) return;
    const ids = (LF.data.notifications || []).map(n => n.id);
    p.readNotifs = Array.from(new Set([...(p.readNotifs || []), ...ids]));
    save();
    if (LF.shell) LF.shell.refresh();
  };

  const updateCards = (patch) => {
    const p = state.progress;
    if (!p) return;
    p.cards = Object.assign({}, p.cards, patch);
    save();
  };

  const saveWord = (word) => {
    const p = state.progress;
    if (!p) return false;
    const list = p.savedWords || (p.savedWords = []);
    if (list.includes(word)) return false;
    list.push(word);
    save();
    return true;
  };

  const removeWord = (word) => {
    const p = state.progress;
    if (!p || !p.savedWords) return;
    p.savedWords = p.savedWords.filter(w => w !== word);
    save();
  };

  const shiftPlan = (iso) => {
    const p = state.progress;
    if (!p) return;
    p.planShifted = iso || null;
    save();
  };

  const addFocusMinutes = (minutes) => {
    const p = state.progress;
    if (!p) return;
    p.focusMinutes = (p.focusMinutes || 0) + Math.max(0, Math.round(minutes));
    save();
  };

  const syncWriting = (prompt) => {
    const p = state.progress;
    if (!p || !prompt) return;
    const draft = (p.writingDrafts && p.writingDrafts[prompt.id]) || null;
    const history = (p.writingHistory || []).filter(item => item.promptId === prompt.id);
    window.dispatchEvent(new CustomEvent("linguaflow:writing-sync", {
      detail: {
        promptId: prompt.id,
        promptTitle: prompt.title,
        level: prompt.level,
        draftText: draft ? draft.text : "",
        history,
        lastReviewedAt: history[0] ? history[0].createdAt : null
      }
    }));
  };

  const getWritingDraft = (promptId) => {
    const p = state.progress;
    return (p && p.writingDrafts && p.writingDrafts[promptId]) || null;
  };

  const saveWritingDraft = (prompt, text) => {
    const p = state.progress;
    if (!p || !prompt) return null;
    const previous = p.writingDrafts;
    const entry = { promptId: prompt.id, text: String(text || ""), updatedAt: new Date().toISOString() };
    p.writingDrafts = { ...previous, [prompt.id]: entry };
    if (!save()) {
      p.writingDrafts = previous;
      return null;
    }
    syncWriting(prompt);
    return entry;
  };

  const clearWritingDraft = (prompt) => {
    const p = state.progress;
    if (!p || !prompt || !p.writingDrafts) return;
    delete p.writingDrafts[prompt.id];
    save();
    syncWriting(prompt);
  };

  const getWritingHistory = (promptId) => {
    const p = state.progress;
    const list = (p && p.writingHistory) || [];
    return promptId ? list.filter(item => item.promptId === promptId) : list.slice();
  };

  const saveWritingAttempt = (prompt, attempt) => {
    const p = state.progress;
    if (!p || !prompt || !attempt) return null;
    const previousHistory = p.writingHistory;
    const previousDrafts = p.writingDrafts;
    const entry = Object.assign({
      id: "wp-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      promptId: prompt.id,
      promptTitle: prompt.title,
      level: prompt.level,
      createdAt: new Date().toISOString(),
      isSimulated: true
    }, attempt);
    p.writingHistory = [entry, ...(previousHistory || [])].slice(0, 40);
    p.writingDrafts = {
      ...previousDrafts,
      [prompt.id]: { promptId: prompt.id, text: entry.text || "", updatedAt: entry.createdAt }
    };
    if (!save()) {
      p.writingHistory = previousHistory;
      p.writingDrafts = previousDrafts;
      return null;
    }
    syncWriting(prompt);
    return entry;
  };

  const deleteWritingAttempt = (prompt, attemptId) => {
    const p = state.progress;
    if (!p || !p.writingHistory) return;
    p.writingHistory = p.writingHistory.filter(item => item.id !== attemptId);
    save();
    if (prompt) syncWriting(prompt);
  };

  return {
    load, save, applyTheme, getProfile, getProgress, createProfile, updateProfile,
    finishPlacement, resetAll, addXp, finishActivity, claimMission, buyItem, toggleSetting,
    setTheme, logTool, saveMistake, removeMistake, deferMistake, addDictRecent, markNotif, markAllNotifs, updateCards,
    saveWord, removeWord, shiftPlan, addFocusMinutes, seedProgress, syncOfficial, syncWallet, metricsSource,
    getWritingDraft, saveWritingDraft, clearWritingDraft, getWritingHistory, saveWritingAttempt, deleteWritingAttempt
  };
})();

/* ================================ UI kit ================================= */
LF.ui = (function () {
  const { esc, initials, fmt } = LF.util;

  function avatar(name, cls, tone) {
    return `<span class="avatar ${cls || ""} ${tone || ""}">${esc(initials(name))}</span>`;
  }

  function toast(message, opts) {
    opts = opts || {};
    const wrap = document.getElementById("toasts");
    if (!wrap) return;
    const el = document.createElement("div");
    el.className = "toast " + (opts.type || "");
    el.innerHTML = `${LF.icon(opts.icon || (opts.type === "reward" ? "gift" : "check"))}<span>${esc(message)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 320);
    }, opts.duration || 2800);
  }

  function modal(opts) {
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    const actions = (opts.actions || []).map((a, i) =>
      `<button class="btn ${a.class || "btn-ghost"}" data-action="${i}">${a.icon ? LF.icon(a.icon) : ""}${a.label}</button>`
    ).join("");
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(opts.title || "")}">
        <div class="modal-head">
          <div>${opts.eyebrow ? `<div class="eyebrow" style="margin-bottom:6px">${esc(opts.eyebrow)}</div>` : ""}
            <h3>${esc(opts.title || "")}</h3>
            ${opts.subtitle ? `<p>${esc(opts.subtitle)}</p>` : ""}
          </div>
          <button class="btn-icon modal-close" aria-label="Đóng">${LF.icon("x")}</button>
        </div>
        <div class="modal-body">${opts.body || ""}</div>
        ${actions ? `<div class="modal-actions">${actions}</div>` : ""}
      </div>`;
    document.body.appendChild(overlay);

    // Hộp thoại mờ dần trong 160 ms; bấm đúp không được chạy thao tác lần hai.
    const opener = document.activeElement;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      document.removeEventListener("keydown", onKey);
      // Nút đã mở hộp thoại có thể bị vẽ lại; khi đó về phần đầu của màn mới.
      const back = opener?.isConnected && opener !== document.body ? opener : document.querySelector("[data-landing]");
      if (overlay.contains(document.activeElement)) back?.focus({ preventScroll: true });
      overlay.style.animation = "fadeIn .18s reverse";
      setTimeout(() => overlay.remove(), 160);
    };
    const onKey = (e) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      // Giữ phím Tab trong hộp thoại, không để tiêu điểm rơi xuống trang phía sau.
      const items = [...overlay.querySelectorAll("button, input, select, textarea, a[href]")].filter(el => !el.disabled && el.offsetParent);
      const edge = e.shiftKey ? items[0] : items.at(-1);
      if (items.length && (document.activeElement === edge || !overlay.contains(document.activeElement))) {
        e.preventDefault();
        (e.shiftKey ? items.at(-1) : items[0]).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
    overlay.querySelector(".modal-close").addEventListener("click", close);
    (opts.actions || []).forEach((a, i) => {
      const btn = overlay.querySelector(`[data-action="${i}"]`);
      if (btn) btn.addEventListener("click", () => {
        if (closed) return;
        if (a.onClick) {
          const keep = a.onClick(close);
          if (keep !== false) close();
        } else close();
      });
    });
    const focusable = overlay.querySelector("button, input, textarea, a[href]");
    if (focusable) setTimeout(() => focusable.focus(), 40);
    return { close, root: overlay };
  }

  // Vẽ lại cả màn làm mất tiêu điểm bàn phím. Trả tiêu điểm về đúng nút vừa dùng;
  // nếu nút đó không còn hoặc bị khóa thì về phần tử có data-landing.
  function keepFocus(root, paint) {
    const el = document.activeElement;
    const inside = !!el && el !== root && root.contains(el);
    const selector = !inside ? "" : el.id ? "#" + CSS.escape(el.id) : [...el.attributes]
      .filter(a => a.name.startsWith("data-")).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join("");
    paint();
    if (!inside) return;
    const same = selector && root.querySelector(selector);
    const target = same && !same.disabled ? same : root.querySelector("[data-landing]");
    target?.focus({ preventScroll: true });
  }

  function ring(pct, opts) {
    opts = opts || {};
    const size = opts.size || 96;
    const stroke = opts.stroke || 9;
    const r = 42;
    const c = 2 * Math.PI * r;
    const id = "ringGrad" + Math.floor(Math.random() * 100000);
    const p = LF.util.clamp(pct, 0, 100);
    return `
      <div class="ring" style="--ring-size:${size}px">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="var(--primary)"/><stop offset="1" stop-color="var(--primary-2)"/>
          </linearGradient></defs>
          <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--bg-soft)" stroke-width="${stroke}"/>
          <circle cx="50" cy="50" r="${r}" fill="none" stroke="url(#${id})" stroke-width="${stroke}"
            stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c - (p / 100) * c}"
            transform="rotate(-90 50 50)" style="transition:stroke-dashoffset 1s var(--ease-out)"/>
        </svg>
        <div class="ring-label">${opts.label != null ? `<b>${opts.label}</b>` : ""}${opts.sub ? `<span>${opts.sub}</span>` : ""}</div>
      </div>`;
  }

  function radar(labels, values) {
    const cx = 130, cy = 126, R = 84;
    const n = labels.length;
    const angle = (i) => (-Math.PI / 2) + (i * 2 * Math.PI) / n;
    const pt = (i, v) => {
      const a = angle(i), rad = (v / 100) * R;
      return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
    };
    const rings = [25, 50, 75, 100].map(pct => {
      const pts = labels.map((_, i) => pt(i, pct).map(v => v.toFixed(1)).join(",")).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="var(--line)" stroke-width="1" ${pct === 100 ? "" : 'opacity=".7"'}/>`;
    }).join("");
    const axes = labels.map((_, i) => {
      const [x, y] = pt(i, 100);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-width="1"/>`;
    }).join("");
    const shape = labels.map((_, i) => pt(i, Math.max(4, values[i] || 0)).map(v => v.toFixed(1)).join(",")).join(" ");
    const dots = labels.map((_, i) => {
      const [x, y] = pt(i, Math.max(4, values[i] || 0));
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="var(--primary)" stroke="var(--card)" stroke-width="2"/>`;
    }).join("");
    const texts = labels.map((l, i) => {
      const a = angle(i);
      const x = cx + Math.cos(a) * (R + 27);
      const y = cy + Math.sin(a) * (R + 27);
      const anchor = Math.abs(Math.cos(a)) < 0.25 ? "middle" : Math.cos(a) > 0 ? "start" : "end";
      return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="600" fill="var(--muted)">${l}</text>`;
    }).join("");
    return `<svg class="radar" viewBox="-34 0 328 252" role="img" aria-label="Biểu đồ kỹ năng">
      ${rings}${axes}
      <polygon points="${shape}" fill="var(--primary)" fill-opacity=".18" stroke="var(--primary)" stroke-width="2" stroke-linejoin="round"/>
      ${dots}${texts}</svg>`;
  }

  function busy(btn, isBusy, label) {
    if (!btn) return;
    if (isBusy) {
      btn.dataset.old = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner"></span>${label || "Đang xử lý…"}`;
    } else {
      btn.disabled = false;
      if (btn.dataset.old) btn.innerHTML = btn.dataset.old;
    }
  }

  let confettiCanvas = null;
  function confetti(count) {
    const p = LF.store.getProgress();
    if (p && p.motion === false) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = document.getElementById("confetti");
    if (!layer) return;
    if (confettiCanvas) confettiCanvas.remove();
    const cv = document.createElement("canvas");
    confettiCanvas = cv;
    layer.appendChild(cv);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
    cv.style.width = "100%";
    cv.style.height = "100%";
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);
    const cs = getComputedStyle(document.documentElement);
    const colors = [cs.getPropertyValue("--primary"), cs.getPropertyValue("--accent"), cs.getPropertyValue("--sun"), cs.getPropertyValue("--primary-2")];
    const n = count || 90;
    const parts = Array.from({ length: n }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 220,
      y: innerHeight * 0.42,
      vx: (Math.random() - 0.5) * 12,
      vy: -Math.random() * 11 - 4,
      w: 5 + Math.random() * 7,
      h: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      c: colors[Math.floor(Math.random() * colors.length)].trim() || "#0b8a6e",
      life: 1
    }));
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = now - start;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach(pt => {
        pt.vy += 0.28;
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.992;
        pt.rot += pt.vr;
        pt.life = Math.max(0, 1 - t / 2400);
        ctx.save();
        ctx.globalAlpha = pt.life;
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = pt.c;
        ctx.fillRect(-pt.w / 2, -pt.h / 2, pt.w, pt.h);
        ctx.restore();
      });
      if (t < 2400) raf = requestAnimationFrame(tick);
      else { cancelAnimationFrame(raf); cv.remove(); confettiCanvas = null; }
    };
    raf = requestAnimationFrame(tick);
  }

  /* --------------------------------- sound -------------------------------- */
  let ac = null;
  function sfx(kind) {
    const p = LF.store.getProgress();
    if (p && p.sound === false) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      const sets = {
        tap: [[760, 0, 0.04, "sine"]],
        correct: [[620, 0, 0.1, "sine"], [880, 0.09, 0.12, "sine"], [1180, 0.18, 0.14, "sine"]],
        wrong: [[240, 0, 0.12, "triangle"], [180, 0.1, 0.16, "triangle"]],
        reward: [[523, 0, 0.1, "sine"], [659, 0.08, 0.1, "sine"], [784, 0.16, 0.12, "sine"], [1047, 0.25, 0.2, "sine"]],
        level: [[440, 0, 0.1, "sine"], [554, 0.1, 0.1, "sine"], [659, 0.2, 0.12, "sine"], [880, 0.3, 0.22, "sine"]]
      };
      const notes = sets[kind] || sets.tap;
      notes.forEach(([f, t, d, type]) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        const now = ac.currentTime + t;
        o.type = type;
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.1, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.1);
        o.connect(g).connect(ac.destination);
        o.start(now);
        o.stop(now + d + 0.14);
      });
    } catch (e) {}
  }

  return { avatar, toast, modal, keepFocus, ring, radar, busy, confetti, sfx, esc };
})();

/* =============================== Speech ================================= */
LF.speech = (function () {
  let recog = null, version = 0;
  const supported = "speechSynthesis" in window;
  function stop(){
    version++;
    LF.voice?.stop();
  }
  async function speak(text,opts={}){
    const token=++version;
    const {onstart,onend,rate}=opts;
    const done=await LF.voice?.speakLines([text],{onstart,...(rate?{rate}:{})});
    if(token!==version)return;
    if(!done)LF.ui.toast("Chưa nghe được. Kiểm tra giọng trong Hồ sơ hoặc đọc bản chữ.",{icon:"info"});
    onend?.(Boolean(done));
  }
  function recognitionAvailable() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function listen(opts) {
    opts = opts || {};
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return { supported: false, stop() {} };
    try {
      if (recog) { try { recog.abort(); } catch (e) {} }
      recog = new SR();
      recog.lang = "en-US";
      recog.interimResults = true;
      recog.maxAlternatives = 1;
      let finalText = "";
      recog.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) finalText += t + " ";
          else interim += t;
        }
        // Gửi cả phần đã chốt, nếu không chữ vừa nhận sẽ biến mất khỏi màn hình.
        if (opts.onInterim) opts.onInterim((finalText + interim).trim());
      };
      const session=recog;
      recog.onerror = (e) => {
        if(recog!==session)return;
        session.onend=null;
        if (opts.onError) opts.onError(e.error || "unknown");
      };
      recog.onend = () => { if (recog===session && opts.onEnd) opts.onEnd(finalText.trim()); };
      recog.start();
      return { supported: true, stop() { try { session.stop(); } catch (e) {} } };
    } catch (e) {
      return { supported: false, stop() {} };
    }
  }

  function stopRecognition() {
    if (recog) { try { recog.abort(); } catch (e) {} recog = null; }
  }

  return { supported, speak, stop, listen, recognitionAvailable, stopRecognition };
})();

/* ================================ Router ================================ */
LF.routes = {
  "onboard": { view: "onboarding", full: true, title: "Cá nhân hóa lộ trình" },
  "placement": { view: "placement", full: true, title: "Kiểm tra đầu vào" },
  "dashboard": { view: "dashboard", title: "Tổng quan", sub: "Một ngày học vừa đủ, đều đặn" },
  "path": { view: "path", title: "Lộ trình học", sub: "Lộ trình được cá nhân hóa cho bạn" },
  "listen": { view: "listening", title: "Luyện nghe", sub: "Nghe hiểu theo ngữ cảnh thật", focus: true, nav: "listen" },
  "speak": { view: "speaking", title: "Luyện nói", sub: "Nói to, nhận phản hồi tức thì", focus: true, nav: "speak" },
  "read": { view: "reading", title: "Luyện đọc", sub: "Đọc chủ đề bạn thích", focus: true, nav: "read" },
  "write": { view: "writing", title: "Luyện viết", sub: "Viết ngắn, nhận góp ý chi tiết", focus: true, nav: "write" },
  "chat": { view: "conversation", title: "Hội thoại AI", sub: "Nhập vai cùng gia sư AI", focus: true, nav: "chat" },
  "rewards": { view: "rewards", title: "Phần thưởng", sub: "Nhiệm vụ, huy hiệu và phần thưởng" },
  "profile": { view: "profile", title: "Hồ sơ", sub: "Tùy chỉnh trải nghiệm học của bạn" },
  "pron": { view: "pronunciation", title: "Luyện phát âm", sub: "Bảng âm IPA, nghe mẫu và ghi âm", nav: "pron" },
  "flashcards": { view: "flashcards", title: "Thẻ từ vựng", sub: "Ôn theo hộp ghi nhớ, đúng là lên hộp", nav: "flashcards" },
  "exams": { view: "exams", title: "Luyện đề", sub: "IELTS · TOEIC · CEFR với đồng hồ và chấm điểm", nav: "exams" },
  "grammar": { view: "grammar", title: "Ngữ pháp & sổ lỗi", sub: "Học điểm ngữ pháp, ghi lại và sửa lỗi sai", nav: "grammar" },
  "dictionary": { view: "dictionary", title: "Từ điển", sub: "Tra nghĩa, nghe phát âm và lưu vào thẻ", nav: "dictionary" },
  "focus": { view: "focus", title: "Phòng tự học", sub: "Đồng hồ tập trung và phòng học chung", nav: "focus" },
  "planner": { view: "planner", title: "Lịch học", sub: "Sắp nhịp học theo tuần của bạn", nav: "planner" },
};

LF.router = (function () {
  let currentView = null;

  const parse = () => {
    const raw = (location.hash || "").replace(/^#\/?/, "").split("?")[0];
    return raw;
  };

  const nav = (path) => {
    const target = "#/" + String(path).replace(/^#?\/?/, "");
    if (location.hash === target) render();
    else location.hash = target;
  };

  const blocked=new Set((document.querySelector('meta[name="lf-blocked"]')?.content||"").split(","));
  const features={listen:"listening",read:"reading",speak:"speaking",write:"writing",pron:"pronunciation",flashcards:"cards",path:"planner",focus:"planner",submission:"classroom",dashboard:"planner"};
  const navItems = window.LFSession.studyGroups.map(group=>({
    group:group.label,items:group.items.map(item=>{
      const route=item[6]||item[3]||item[0].slice(8);
      return {route,url:item[6]?"#/"+route:window.LFSession.url(item),label:item[1],icon:item[4],tag:item[5]};
    }).filter(it=>!blocked.has(features[it.route]||it.route))
  })).filter(group=>group.items.length);
  function sidebarHTML(routeKey) {
    const profile = LF.store.getProfile();
    const p = LF.store.getProgress();
    const level = profile && profile.level ? profile.level : "B1";
    const info = LF.data.levelInfo[level] || LF.data.levelInfo.B1;
    const goalPct = p ? LF.util.clamp((p.dailyXp / Math.max(1, p.dailyGoal)) * 100, 0, 100) : 0;
    const activeRoute = LF.routes[routeKey] && LF.routes[routeKey].nav ? LF.routes[routeKey].nav : routeKey;
    const nav = navItems.map(group => `
      <div class="nav-group-label">${group.group}</div>
      ${group.items.map(it => `
        <a class="nav-item ${activeRoute === it.route ? "active" : ""}" href="${it.url || "#/" + it.route}" ${activeRoute === it.route ? 'aria-current="page"' : ""}>
          ${LF.icon(it.icon)}
          <span>${it.label}</span>
          ${it.tag ? `<span class="mini-tag">${it.tag}</span>` : ""}
        </a>`).join("")}
    `).join("");

    return `
      <aside class="sidebar">
        <a class="brand" href="student-dashboard.html" aria-label="LinguaFlow — trang tổng quan">
          <span class="brand-mark"><img src="../assets/images/brand/logo-mark.svg" width="36" height="36" alt=""></span>
          <span>LinguaFlow<small>Tự học</small></span>
        </a>
        <nav class="side-nav" aria-label="Điều hướng chính">${nav}</nav>
        <div class="side-foot">
          <div class="side-goal">
            <div class="side-goal-top">
              <span>Mục tiêu hôm nay</span>
              <span class="side-goal-xp"><b data-bind="dailyXp">${p ? p.dailyXp : 0}</b>/<span data-bind="dailyGoal">${p ? p.dailyGoal : 40}</span> XP</span>
            </div>
            <div class="progress"><span data-goal-bar style="width:${goalPct}%"></span></div>
          </div>
          <a class="side-profile" href="#/profile">
            ${LF.ui.avatar(profile ? profile.name : "Bạn", "", "")}
            <span class="who">
              <b data-bind="name">${LF.util.esc(profile ? profile.name : "Bạn")}</b>
              <span><span data-bind="level">${level}</span> · ${info.label}</span>
            </span>
            ${LF.icon("chevron-right", "chev")}
          </a>
        </div>
      </aside>`;
  }

  function notificationsHTML(p) {
    const read = (p && p.readNotifs) || [];
    const items = LF.data.notifications || [];
    const unread = items.filter(n => !read.includes(n.id));
    return `
      <div class="notif-wrap">
        <button class="btn-icon icon-only top-icon" data-notif-toggle aria-label="Thông báo" aria-expanded="false">
          ${LF.icon("bell")}<i class="notif-dot" data-notif-dot ${unread.length ? "" : "hidden"}></i>
        </button>
        <div class="notif-panel" id="notifPanel" hidden>
          <div class="notif-head">
            <b>Thông báo</b>
            <span class="tiny muted">${unread.length} chưa đọc</span>
            <button class="link small" data-notif-readall>Đọc tất cả</button>
          </div>
          <div class="notif-list">
            ${items.map(n => `
              <button class="notif-item ${read.includes(n.id) ? "read" : ""}" data-notif="${n.id}" data-route="${n.route || "dashboard"}">
                <span class="notif-ico ${n.tone || ""}">${LF.icon(n.icon || "info")}</span>
                <span class="notif-body">
                  <b>${LF.util.esc(n.title)}</b>
                  <span>${LF.util.esc(n.body)}</span>
                  <small>${LF.util.esc(n.time || "")}</small>
                </span>
              </button>`).join("")}
          </div>
        </div>
      </div>`;
  }

  function topbarHTML(route) {
    const profile = LF.store.getProfile();
    const p = LF.store.getProgress();
    const frame = p && (LF.wallet ? LF.wallet.equipped.frame==="frame" : p.owned.includes("frame")) ? "ring" : "";
    const surface = document.documentElement.dataset.surface || "light";
    return `
      <header class="topbar">
        <button class="lf-open-nav" aria-label="Mở điều hướng" aria-haspopup="dialog">${LF.icon("menu")}</button>
        <a class="brand-mobile" href="student-dashboard.html" aria-label="LinguaFlow">
          <span class="brand-mark"><img src="../assets/images/brand/logo-mark.svg" width="36" height="36" alt=""></span>
          <b>LinguaFlow</b>
        </a>
        <div class="page-head">
          <h1>${route.title}</h1>
          <p>${route.sub || ""}</p>
        </div>
        <div class="top-actions">
          <button class="btn-icon icon-only top-icon" data-theme-toggle aria-label="${surface === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}" title="Sáng / Tối">
            ${LF.icon(surface === "dark" ? "sun" : "moon")}
          </button>
          ${notificationsHTML(p)}
          <span class="stat-pill" title="Chuỗi ngày học">${LF.icon("flame", "flame")}<b data-bind="streak">${p ? p.streak : 0}</b><small>ngày</small></span>
          <a class="stat-pill" href="#/rewards" title="Xu thưởng">${LF.icon("coin", "coin")}<b data-bind="coins">${p ? LF.util.fmt(p.coins) : 0}</b></a>
          <a class="avatar sm ${frame}" href="#/profile" aria-label="Hồ sơ">${profile ? LF.util.esc(LF.util.initials(profile.name)) : "B"}</a>
        </div>
      </header>`;
  }

  function bottomNavHTML(){return "";}


  function lumiDockHTML() {
    return `
      <button class="lumi-dock" data-lumi aria-label="Hỏi trợ lý Lumi">
        <span class="lumi-orb">${LF.icon("sparkles")}</span>
        <span class="lumi-copy"><b>Lumi</b><small>Gợi ý cho bạn</small></span>
      </button>`;
  }

  function shell(route, routeKey) {
    return `<div class="app">
      ${sidebarHTML(routeKey)}
      <div class="main-wrap">
        ${topbarHTML(route)}
        <main id="view" class="view"></main>
      </div>
      ${bottomNavHTML(routeKey)}
      ${route.focus ? "" : lumiDockHTML()}
    </div>`;
  }

  function render() {
    const app = document.getElementById("app");
    if (!app) return;
    let key = parse();
    if (!key) { location.hash = "#/path"; return; }
    if (!LF.routes[key]) { location.hash = "#/dashboard"; return; }

    let route = LF.routes[key];
    document.body.dataset.view=key;
    document.querySelector("dialog.lf-guide[open]")?.close();
    const profile = LF.store.getProfile();
    const placementDone = profile && profile.placementDone;

    // route guards
    if (key === "placement" && !profile) { location.replace("placement.html");return; }
    const blocked=document.querySelector('meta[name="lf-blocked"]')?.content.split(",")||[];
    const feature=({listen:"listening",read:"reading",speak:"speaking",write:"writing",pron:"pronunciation",flashcards:"cards",path:"planner",focus:"planner"})[key]||key;
    if(blocked.includes(feature)){
      LF.speech.stop();
      if(currentView?.unmount)currentView.unmount();
      currentView=null;
      app.innerHTML='<main class="card card-pad"><h1>Tính năng tạm đóng</h1><a href="student-dashboard.html">Về Hôm nay</a></main>';return;
    }
    if (!["", "onboard", "placement"].includes(key) && !profile) { location.hash = "#/onboard"; return; }
    if (profile && !placementDone && !["", "onboard", "placement"].includes(key)) { location.hash = "#/placement"; return; }

    LF.speech.stop();
    LF.speech.stopRecognition();
    if (currentView && currentView.unmount) { try { currentView.unmount(); } catch (e) {} }
    currentView = null;

    const view = LF.views[route.view];
    if (!view) { app.innerHTML = `<div class="view"><div class="empty-state">${LF.icon("alert")}<b>Không tìm thấy màn hình</b></div></div>`; return; }

    if (key !== "onboard") LF.store.applyTheme();
    document.body.classList.toggle("focus-mode", !!route.focus);
    document.body.classList.toggle("standalone-mode", !!route.full);

    if (route.full) {
      const html = view.render({ route, profile: LF.store.getProfile(), progress: LF.store.getProgress() });
      app.innerHTML = `<div id="view" class="flow-page">${html}</div>`;
      const root = document.getElementById("view");
      root.classList.add("view-enter");
      if (view.mount) currentView = view.mount(root) || view;
      else currentView = view;
    } else {
      app.innerHTML = shell(route, key);
      const nav=app.querySelector(".side-nav");
      LFSession.revealNav(nav);
      // Use the same links on small screens, preserving native focus trapping and Escape.
      app.querySelector(".lf-open-nav").onclick=()=>{
        const drawer=document.createElement("dialog");
        drawer.className="lf-nav-dialog";
        drawer.setAttribute("aria-label","Điều hướng học tập");
        const copy=app.querySelector(".sidebar").cloneNode(true);
        copy.insertAdjacentHTML("afterbegin",'<button class="lf-nav-close" aria-label="Đóng điều hướng" autofocus>×</button>');
        drawer.append(copy);app.append(drawer);
        drawer.onclose=()=>drawer.remove();
        drawer.onclick=e=>{if(e.target===drawer||e.target.closest("a,.lf-nav-close"))drawer.close()};
        drawer.showModal();
        LFSession.revealNav(copy.querySelector("nav"));
      };
      const main = document.getElementById("view");
      const html = view.render({ route, profile: LF.store.getProfile(), progress: LF.store.getProgress(), routeKey: key });
      main.innerHTML = html;
      main.classList.add("view-enter");
      if (LF.shell) LF.shell.refresh();
      if (view.mount) currentView = view.mount(main) || view;
      else currentView = view;
    }
    if(!route.full){
      const main=document.getElementById("view");
      import("../../../js/modules/member-guides.js").then(m=>m.setup(key,main,profile,LF.routes))
        .catch(()=>{if(main.isConnected)LF.ui.toast("Không tải được hướng dẫn. Hãy thử lại sau.")});
    }
    document.title = (route.title ? route.title + " · " : "") + "LinguaFlow";
    window.scrollTo(0, 0);
  }

  function start() {
    window.addEventListener("hashchange", () => {
      // Bấm Quay lại khi hộp thoại đang mở: đóng nó cùng màn cũ.
      document.querySelectorAll(".overlay .modal-close").forEach(btn => btn.click());
      render();
    });
    if (!location.hash) location.hash = "#/";
    else render();
  }

  return { start, render, nav, parse };
})();

/* ================================= Shell ================================ */
LF.shell = {
  refresh() {
    const p = LF.store.getProgress();
    const profile = LF.store.getProfile();
    if (!p) return;
    document.querySelectorAll('[data-bind="streak"]').forEach(el => el.textContent = p.streak);
    document.querySelectorAll('[data-bind="coins"]').forEach(el => el.textContent = LF.util.fmt(p.coins));
    document.querySelectorAll('[data-bind="xp"]').forEach(el => el.textContent = LF.util.fmt(p.xp));
    document.querySelectorAll('[data-bind="dailyXp"]').forEach(el => el.textContent = p.dailyXp);
    document.querySelectorAll('[data-bind="dailyGoal"]').forEach(el => el.textContent = p.dailyGoal);
    document.querySelectorAll("[data-goal-bar]").forEach(el => {
      el.style.width = LF.util.clamp((p.dailyXp / Math.max(1, p.dailyGoal)) * 100, 0, 100) + "%";
    });
    if (profile) {
      document.querySelectorAll('[data-bind="name"]').forEach(el => el.textContent = profile.name);
      document.querySelectorAll('[data-bind="level"]').forEach(el => el.textContent = profile.level || "B1");
      document.querySelectorAll(".topbar .avatar, .sidebar .side-profile .avatar").forEach(el => {
        el.textContent = LF.util.initials(profile.name);
        if (!el.classList.contains("avatar")) return;
        el.classList.toggle("ring", (LF.wallet ? LF.wallet.equipped.frame==="frame" : p.owned.includes("frame")));
      });
    }
    const read = p.readNotifs || [];
    const unread = (LF.data.notifications || []).filter(n => !read.includes(n.id)).length;
    document.querySelectorAll("[data-notif-dot]").forEach(el => { el.hidden = unread === 0; });
    const counter = document.querySelector("#notifPanel .notif-head .muted");
    if (counter) counter.textContent = unread + " chưa đọc";
  }
};

/* =============================== App boot =============================== */
function openLumi() {
  const profile = LF.store.getProfile();
  const p = LF.store.getProgress();
  if (!profile) return;
  const due = (p.mistakes || []).filter(m => m.due && m.due <= LF.util.todayKey()).length;
  const plan = LF.data.todayPlan(profile, p, 3);
  LF.ui.sfx("tap");
  LF.ui.modal({
    eyebrow: "Trợ lý học tập",
    title: "Lumi gợi ý cho hôm nay",
    subtitle: "Ba việc ngắn, đúng chỗ bạn đang cần.",
    body: `
      <div class="lumi-tips">
        ${plan.map((t, i) => `
          <div class="lumi-tip">
            <span class="lumi-step">${i + 1}</span>
            <div><b>${LF.util.esc(t.title)}</b><span>${LF.util.esc(t.desc)}</span></div>
          </div>`).join("")}
        ${due ? `<div class="lumi-note">${LF.icon("alert")} Có ${due} lỗi sai đến hạn ôn trong sổ lỗi.</div>` : ""}
      </div>`,
    actions: [
      { label: "Để sau", class: "btn-ghost" },
      { label: "Xem lộ trình", icon: "map", class: "btn-soft", onClick: () => LF.router.nav("path") },
      { label: "Ôn thẻ đến hạn", icon: "layers", class: "btn-primary", onClick: () => LF.router.nav("flashcards") }
    ]
  });
}

// Số liệu chính thức đến sau khi Mock API khởi động (bất đồng bộ) hoặc sau mỗi lượt luyện.
// Chỉ vẽ lại các màn chỉ-đọc để không làm mất bài đang làm hoặc ô nhập đang sửa.
const OFFICIAL_SAFE_ROUTES = ["", "dashboard", "profile", "rewards", "path"];
window.addEventListener("linguaflow:official-metrics", (event) => {
  if (document.documentElement.dataset.memberAccess !== "allowed" || !LF.store.getProgress()) return;
  const sig = (p) => [p.xp, p.streak, p.bestStreak, p.stats.words, p.stats.accuracy, p.stats.pathDone].join("|");
  const before = sig(LF.store.getProgress());
  LF.store.syncOfficial(event.detail);
  const typing = document.activeElement && document.activeElement.matches("input, textarea, select");
  if ((before !== sig(LF.store.getProgress()) || ["path","dashboard","rewards","profile"].includes(LF.router.parse())) && OFFICIAL_SAFE_ROUTES.includes(LF.router.parse()) && !typing) LF.router.render();
});

// Đổi sáng/tối chỉ cập nhật các nút, không vẽ lại màn hình để giữ bài đang làm.
window.addEventListener("lf-surface", () => {
  const dark = document.documentElement.dataset.surface === "dark";
  document.querySelectorAll("[data-theme-toggle]").forEach(btn => {
    btn.innerHTML = LF.icon(dark ? "sun" : "moon");
    btn.setAttribute("aria-label", dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối");
  });
  document.querySelectorAll("[data-appearance]").forEach(btn => {
    const on = btn.dataset.appearance === window.LFSession.preference();
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", String(on));
  });
});

window.addEventListener("DOMContentLoaded", () => {
  if (document.documentElement.dataset.memberAccess !== "allowed") return;
  LF.store.load();
  LF.router.start();
  document.addEventListener("click", (e) => {
    const navEl = e.target.closest("[data-nav]");
    if (navEl) {
      e.preventDefault();
      LF.router.nav(navEl.getAttribute("data-nav"));
      return;
    }

    const themeBtn = e.target.closest("[data-theme-toggle]");
    if (themeBtn) {
      const next = document.documentElement.dataset.surface === "dark" ? "light" : "dark";
      LF.store.setTheme(next);
      LF.ui.sfx("tap");
      LF.ui.toast(next === "dark" ? "Đã bật giao diện tối." : "Đã bật giao diện sáng.", { icon: next === "dark" ? "moon" : "sun" });
      return;
    }

    const notifBtn = e.target.closest("[data-notif-toggle]");
    const panel = document.getElementById("notifPanel");
    if (notifBtn) {
      if (panel) {
        panel.hidden = !panel.hidden;
        notifBtn.setAttribute("aria-expanded", String(!panel.hidden));
      }
      return;
    }

    const notifItem = e.target.closest("[data-notif]");
    if (notifItem) {
      LF.store.markNotif(notifItem.dataset.notif);
      if (panel) panel.hidden = true;
      LF.router.nav(notifItem.dataset.route || "dashboard");
      return;
    }

    if (e.target.closest("[data-notif-readall]")) {
      LF.store.markAllNotifs();
      document.querySelectorAll(".notif-item").forEach(el => el.classList.add("read"));
      const dot = document.querySelector("[data-notif-dot]");
      if (dot) dot.hidden = true;
      const counter = document.querySelector("#notifPanel .notif-head .muted");
      if (counter) counter.textContent = "0 chưa đọc";
      LF.ui.toast("Đã đánh dấu tất cả là đã đọc.", { icon: "check" });
      return;
    }

    if (e.target.closest("[data-lumi]")) { openLumi(); return; }

    if (panel && !panel.hidden && !e.target.closest(".notif-wrap")) {
      panel.hidden = true;
      document.querySelector("[data-notif-toggle]")?.setAttribute("aria-expanded", "false");
    }
  });
});
