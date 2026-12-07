const AD_CONFIG = {
  isTesting: true,
  bannerId: "ca-app-pub-3940256099942544/6300978111",
  interstitialId: "ca-app-pub-3940256099942544/1033173712",
  rewardedId: "ca-app-pub-3940256099942544/5224354917",
  roundsBetweenInterstitial: 1
};

const CATEGORIES = [
  { id: "01", name: "General Knowledge", icon: "🌍", file: "01-general-knowledge.json" },
  { id: "02", name: "Science & Tech", icon: "🔬", file: "02-science-technology.json" },
  { id: "03", name: "History", icon: "🏛️", file: "03-history.json" },
  { id: "04", name: "Geography", icon: "🗺️", file: "04-geography.json" },
  { id: "05", name: "Sports", icon: "🏆", file: "05-sports.json" },
  { id: "06", name: "Computer & IT", icon: "💻", file: "06-computer-information-technology.json" },
  { id: "07", name: "Entertainment", icon: "🎬", file: "07-entertainment.json" },
  { id: "08", name: "Business & Finance", icon: "📈", file: "08-business-finance.json" },
  { id: "09", name: "Nature & Env", icon: "🌿", file: "09-nature-environment.json" },
  { id: "10", name: "Maths & Logic", icon: "🧠", file: "10-mathematics-logical-reasoning.json" }
];

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem("gq_muted") === "true";
  }
  playTone(freq, type, duration, delay = 0) {
    if (this.muted) return;
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === "suspended") this.ctx.resume();
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(this.ctx.currentTime + delay);
      osc.stop(this.ctx.currentTime + delay + duration);
    } catch (e) {}
  }
  click() { this.playTone(520, "sine", 0.08); }
  correct() { this.playTone(587, "triangle", 0.12, 0); this.playTone(880, "triangle", 0.22, 0.1); }
  wrong() { this.playTone(220, "sawtooth", 0.18, 0); this.playTone(165, "sawtooth", 0.25, 0.14); }
  win() { [523, 659, 784, 1046].forEach((f, i) => this.playTone(f, "triangle", 0.2, i * 0.1)); }
}

class AdManager {
  constructor() {
    this.admob = null;
    this.roundsPlayed = 0;
  }
  setStatus(txt) {
    const el = document.getElementById("ad-status-badge");
    if (el) el.textContent = txt;
  }
  async init() {
    try {
      const cap = window.Capacitor;
      if (cap && cap.Plugins && cap.Plugins.AdMob) {
        this.admob = cap.Plugins.AdMob;
        this.setStatus("AdMob: Loading Test Ad...");
        this.admob.addListener("bannerAdLoaded", () => {
          this.setStatus("AdMob: Test Banner Live ✓");
          const slot = document.getElementById("ad-banner-placeholder");
          if (slot) slot.innerHTML = "";
        });
        this.admob.addListener("bannerAdFailedToLoad", (err) => {
          this.setStatus("AdMob Err: " + (err && err.code ? err.code : "Offline"));
        });
        await this.admob.initialize({ initializeForTesting: AD_CONFIG.isTesting });
        await this.admob.showBanner({
          adId: AD_CONFIG.bannerId,
          adSize: "ADAPTIVE_BANNER",
          position: "BOTTOM_CENTER",
          isTesting: AD_CONFIG.isTesting
        });
      } else {
        this.setStatus("AdMob: JS Active (Web)");
      }
    } catch (e) {
      this.setStatus("AdMob: Init Error");
    }
  }
  async maybeShowInterstitial() {
    this.roundsPlayed++;
    if (!this.admob || this.roundsPlayed % AD_CONFIG.roundsBetweenInterstitial !== 0) return;
    try {
      await this.admob.prepareInterstitial({ adId: AD_CONFIG.interstitialId, isTesting: AD_CONFIG.isTesting });
      await this.admob.showInterstitial();
    } catch (e) {}
  }
  async showRewarded(onReward) {
    if (!this.admob) { onReward(); return; }
    try {
      App.showToast("Loading Test Video Ad...");
      await this.admob.prepareRewardVideoAd({ adId: AD_CONFIG.rewardedId, isTesting: AD_CONFIG.isTesting });
      const res = await this.admob.showRewardVideoAd();
      if (res) onReward();
    } catch (e) {
      App.showToast("Test Ad failed — check internet");
    }
  }
}

const App = {
  sfx: new SoundFX(),
  ads: new AdManager(),
  cache: {},
  state: {
    coins: parseInt(localStorage.getItem("gq_coins") || "250", 10),
    xp: parseInt(localStorage.getItem("gq_xp") || "0", 10),
    solvedMap: JSON.parse(localStorage.getItem("gq_solved_map") || "{}")
  },
  session: {
    mode: "classic", category: null, questions: [], currentIndex: 0,
    score: 0, streak: 0, earnedCoins: 0, earnedXp: 0, timer: null, timeLeft: 20, answered: false, doubled: false
  },

  init() {
    this.renderHome();
    this.ads.init();
    document.getElementById("sound-toggle-btn").textContent = this.sfx.muted ? "🔇" : "🔊";
    document.getElementById("sound-toggle-btn").onclick = () => {
      this.sfx.muted = !this.sfx.muted;
      localStorage.setItem("gq_muted", this.sfx.muted);
      document.getElementById("sound-toggle-btn").textContent = this.sfx.muted ? "🔇" : "🔊";
      if (!this.sfx.muted) this.sfx.click();
    };
  },

  showToast(msg) {
    const t = document.getElementById("toast-msg");
    if (!t) return;
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(this._tt);
    this._tt = setTimeout(() => t.classList.add("hidden"), 2500);
  },

  saveState() {
    localStorage.setItem("gq_coins", this.state.coins);
    localStorage.setItem("gq_xp", this.state.xp);
    localStorage.setItem("gq_solved_map", JSON.stringify(this.state.solvedMap));
  },

  renderHome() {
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
    document.getElementById("xp-total").textContent = this.state.xp.toLocaleString();
    let totalSolved = 0;
    CATEGORIES.forEach(c => totalSolved += (this.state.solvedMap[c.id] || []).length);
    document.getElementById("total-solved-count").textContent = totalSolved.toLocaleString();
    document.getElementById("global-progress-fill").style.width = Math.min(100, (totalSolved / 100000) * 100).toFixed(2) + "%";

    const grid = document.getElementById("categories-grid");
    grid.innerHTML = "";
    CATEGORIES.forEach(cat => {
      const solved = (this.state.solvedMap[cat.id] || []).length;
      const card = document.createElement("button");
      card.className = "cat-card";
      card.innerHTML = `
        <div class="cat-card-top"><span class="cat-emoji">${cat.icon}</span><span class="cat-num">#${cat.id}</span></div>
        <div class="cat-title">${cat.name}</div>
        <div>
          <div class="cat-progress-text">${solved.toLocaleString()} / 10,000</div>
          <div class="mini-bar"><div class="mini-bar-fill" style="width:${Math.min(100, (solved / 10000) * 100)}%"></div></div>
        </div>`;
      card.onclick = () => this.startCategory(cat);
      grid.appendChild(card);
    });
  },

  showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");
    window.scrollTo(0, 0);
  },

  setLoading(show, title = "Loading...", sub = "Reading question vault") {
    document.getElementById("loading-title").textContent = title;
    document.getElementById("loading-subtitle").textContent = sub;
    document.getElementById("loading-overlay").classList.toggle("hidden", !show);
  },

  sanitize(rawData, catId) {
    const list = Array.isArray(rawData) ? rawData : (rawData && (rawData.questions || rawData.data)) || [];
    const map = { A: 0, B: 1, C: 2, D: 3 };
    return list.filter(x => x && typeof x.q === "string" && Array.isArray(x.o) && x.o.length === 4).map((item, i) => {
      let idx = 0;
      if (item.ans && map[String(item.ans).trim().toUpperCase()] !== undefined) {
        idx = map[String(item.ans).trim().toUpperCase()];
      } else if (item.a !== undefined) {
        const f = item.o.findIndex(opt => String(opt).trim().toLowerCase() === String(item.a).trim().toLowerCase());
        if (f !== -1) idx = f;
      }
      return { id: item.id || `${catId}-${i}`, catId, q: item.q.trim(), o: item.o.map(v => String(v).trim()), correctIdx: idx, src: item.src || "Global Quizora" };
    });
  },

  async loadCategoryData(cat) {
    if (this.cache[cat.id]) return this.cache[cat.id];
    for (const p of [`./data/${cat.file}`, `./${cat.file}`]) {
      try {
        const res = await fetch(p);
        if (res.ok) {
          const clean = this.sanitize(await res.json(), cat.id);
          if (clean.length > 0) { this.cache[cat.id] = clean; return clean; }
        }
      } catch (e) {}
    }
    throw new Error(cat.file);
  },

  pickQuestions(pool, catId, count) {
    const solved = new Set(this.state.solvedMap[catId] || []);
    let avail = pool.filter(q => !solved.has(q.id));
    if (avail.length < count) { this.state.solvedMap[catId] = []; this.saveState(); avail = [...pool]; }
    const out = [];
    for (let i = 0; i < Math.min(count, avail.length); i++) {
      const r = i + Math.floor(Math.random() * (avail.length - i));
      [avail[i], avail[r]] = [avail[r], avail[i]];
      out.push(avail[i]);
    }
    return out;
  },

  async startCategory(cat) {
    this.sfx.click();
    this.setLoading(true, `Opening ${cat.name}...`, "Loading questions from vault");
    try {
      const pool = await this.loadCategoryData(cat);
      this.beginSession("classic", cat, this.pickQuestions(pool, cat.id, 10));
    } catch (e) {
      this.showToast(`Upload ${cat.file} into www/data/ first!`);
    } finally {
      this.setLoading(false);
    }
  },

  async startSpecialMode(mode) {
    this.sfx.click();
    this.setLoading(true, "Preparing Arena...", "Gathering available question vaults");
    try {
      const results = await Promise.allSettled(CATEGORIES.map(c => this.loadCategoryData(c)));
      let combined = [];
      results.forEach((res, i) => {
        if (res.status === "fulfilled") combined.push(...this.pickQuestions(res.value, CATEGORIES[i].id, 10));
      });
      if (combined.length === 0) {
        this.showToast("No JSON files found in www/data/!");
        return;
      }
      combined.sort(() => Math.random() - 0.5);
      const names = { mega: "100K Mega Mix", blitz: "60s Speed Blitz", survival: "Sudden Death" };
      this.beginSession(mode, { id: "mix", name: names[mode] }, combined.slice(0, 25));
    } finally {
      this.setLoading(false);
    }
  },

  beginSession(mode, catObj, questions) {
    clearInterval(this.session.timer);
    this.session = { mode, category: catObj, questions, currentIndex: 0, score: 0, streak: 0, earnedCoins: 0, earnedXp: 0, timer: null, timeLeft: mode === "blitz" ? 60 : 20, answered: false, doubled: false };
    document.getElementById("quiz-category-badge").textContent = catObj.name;
    this.showScreen("screen-quiz");
    this.renderQuestion();
    if (mode === "blitz") {
      this.session.timer = setInterval(() => {
        this.session.timeLeft--;
        this.updateTimer(this.session.timeLeft, 60);
        if (this.session.timeLeft <= 0) { clearInterval(this.session.timer); this.finishSession(); }
      }, 1000);
    }
  },

  updateTimer(cur, max) {
    const pct = Math.max(0, (cur / max) * 100);
    const bar = document.getElementById("timer-bar");
    bar.style.width = pct + "%";
    bar.style.backgroundColor = pct < 25 ? "var(--danger)" : pct < 50 ? "var(--accent-gold)" : "var(--success)";
    document.getElementById("timer-text").textContent = cur + "s";
  },

  renderQuestion() {
    const q = this.session.questions[this.session.currentIndex];
    if (!q) { this.finishSession(); return; }
    this.session.answered = false;
    document.getElementById("quiz-counter").textContent = this.session.mode === "blitz" ? `Solved: ${this.session.score}` : `Q ${this.session.currentIndex + 1} / ${this.session.questions.length}`;
    document.getElementById("streak-badge").textContent = `🔥 ${this.session.streak}`;
    document.getElementById("question-text").textContent = q.q;
    document.getElementById("question-source-tag").textContent = q.src;

    document.getElementById("lifeline-5050").disabled = this.state.coins < 50;
    document.getElementById("lifeline-time").disabled = this.state.coins < 40 || this.session.mode === "blitz";
    document.getElementById("lifeline-skip").disabled = this.state.coins < 60;

    const box = document.getElementById("options-container");
    box.innerHTML = "";
    ["A", "B", "C", "D"].forEach((ltr, idx) => {
      const b = document.createElement("button");
      b.className = "option-btn";
      b.innerHTML = `<span class="opt-letter">${ltr}</span><span>${q.o[idx]}</span>`;
      b.onclick = () => this.selectAnswer(idx, b);
      box.appendChild(b);
    });

    if (this.session.mode !== "blitz") {
      clearInterval(this.session.timer);
      this.session.timeLeft = 20;
      this.updateTimer(20, 20);
      this.session.timer = setInterval(() => {
        if (this.session.answered) return;
        this.session.timeLeft--;
        this.updateTimer(this.session.timeLeft, 20);
        if (this.session.timeLeft <= 0) { clearInterval(this.session.timer); this.selectAnswer(-1, null); }
      }, 1000);
    }
  },

  selectAnswer(idx, btn) {
    if (this.session.answered) return;
    this.session.answered = true;
    if (this.session.mode !== "blitz") clearInterval(this.session.timer);
    const q = this.session.questions[this.session.currentIndex];
    const btns = document.querySelectorAll(".option-btn");
    btns.forEach(b => b.disabled = true);

    if (idx === q.correctIdx) {
      if (btn) btn.classList.add("correct");
      this.sfx.correct();
      this.session.score++;
      this.session.streak++;
      this.session.earnedXp += (this.session.mode === "blitz" ? 30 : 20) + this.session.streak * 2;
      this.session.earnedCoins += 5 + Math.min(10, this.session.streak);
      if (!this.state.solvedMap[q.catId]) this.state.solvedMap[q.catId] = [];
      if (!this.state.solvedMap[q.catId].includes(q.id)) this.state.solvedMap[q.catId].push(q.id);
    } else {
      if (btn) btn.classList.add("wrong");
      if (btns[q.correctIdx]) btns[q.correctIdx].classList.add("correct");
      this.sfx.wrong();
      this.session.streak = 0;
      if (this.session.mode === "survival") { setTimeout(() => this.finishSession(), 1000); return; }
    }
    setTimeout(() => { this.session.currentIndex++; this.renderQuestion(); }, 900);
  },

  useFiftyFifty() {
    if (this.session.answered || this.state.coins < 50) return;
    this.state.coins -= 50; this.saveState(); this.renderHome(); this.sfx.click();
    const q = this.session.questions[this.session.currentIndex];
    const wrong = [0, 1, 2, 3].filter(i => i !== q.correctIdx).sort(() => Math.random() - 0.5).slice(0, 2);
    const btns = document.querySelectorAll(".option-btn");
    wrong.forEach(i => btns[i].classList.add("eliminated"));
    document.getElementById("lifeline-5050").disabled = true;
  },

  useExtraTime() {
    if (this.session.answered || this.state.coins < 40 || this.session.mode === "blitz") return;
    this.state.coins -= 40; this.saveState(); this.renderHome(); this.sfx.click();
    this.session.timeLeft += 15; this.updateTimer(this.session.timeLeft, 35);
    document.getElementById("lifeline-time").disabled = true;
  },

  useSkip() {
    if (this.session.answered || this.state.coins < 60) return;
    this.state.coins -= 60; this.saveState(); this.renderHome(); this.sfx.click();
    clearInterval(this.session.timer); this.session.currentIndex++; this.renderQuestion();
  },

  confirmQuit() { clearInterval(this.session.timer); this.goHome(); },

  async finishSession() {
    clearInterval(this.session.timer);
    this.sfx.win();
    this.state.coins += this.session.earnedCoins;
    this.state.xp += this.session.earnedXp;
    this.saveState();
    const att = Math.max(1, this.session.currentIndex);
    document.getElementById("res-score").textContent = `${this.session.score}/${att}`;
    document.getElementById("res-accuracy").textContent = `${Math.round((this.session.score / att) * 100)}%`;
    document.getElementById("res-xp").textContent = `+${this.session.earnedXp}`;
    document.getElementById("res-coins").textContent = `+${this.session.earnedCoins}`;
    const dbl = document.getElementById("btn-double-reward");
    dbl.style.display = this.session.earnedCoins > 0 ? "block" : "none";
    dbl.disabled = false; dbl.textContent = "🎬 Watch Ad to 2x Coins";
    this.showScreen("screen-result");
    await this.ads.maybeShowInterstitial();
  },

  doubleSessionReward() {
    if (this.session.doubled) return;
    this.ads.showRewarded(() => {
      this.session.doubled = true;
      this.state.coins += this.session.earnedCoins;
      this.saveState();
      document.getElementById("res-coins").textContent = `+${this.session.earnedCoins * 2} (2x!)`;
      const b = document.getElementById("btn-double-reward");
      b.disabled = true; b.textContent = "✅ Coins Doubled!";
      this.sfx.win();
    });
  },

  watchAdForCoins() {
    this.sfx.click();
    this.ads.showRewarded(() => {
      this.state.coins += 150; this.saveState(); this.renderHome(); this.sfx.win();
      this.showToast("+150 Free Coins Added!");
    });
  },

  playAgain() {
    if (this.session.mode === "classic" && this.session.category) this.startCategory(this.session.category);
    else this.startSpecialMode(this.session.mode);
  },

  goHome() { this.renderHome(); this.showScreen("screen-home"); }
};

window.App = App;
window.addEventListener("DOMContentLoaded", () => App.init());
// === END OF APP.JS ===
