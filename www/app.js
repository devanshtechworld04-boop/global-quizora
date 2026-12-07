/**
 * GLOBAL QUIZORA — Trivia Arena
 * 10-JSON Vault Engine (100,000 Qs) + Official Google AdMob Test Ads
 */

// ==========================================
// 1. GOOGLE ADMOB OFFICIAL TEST IDS
// ==========================================
const AD_CONFIG = {
  isTesting: true,
  bannerId: "ca-app-pub-3940256099942544/6300978111",
  interstitialId: "ca-app-pub-3940256099942544/1033173712",
  rewardedId: "ca-app-pub-3940256099942544/5224354917",
  roundsBetweenInterstitial: 1
};

// ==========================================
// 2. ALL 10 JSON FILES MAPPING (10,000 Qs EACH = 100,000)
// ==========================================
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

// ==========================================
// 3. ZERO-FILE WEB AUDIO SYNTHESIZER
// ==========================================
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem("gq_muted") === "true";
  }

  init() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  playTone(freq, type, duration, delay = 0) {
    if (this.muted) return;
    try {
      this.init();
      if (!this.ctx) return;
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
  correct() {
    this.playTone(587.33, "triangle", 0.12, 0);
    this.playTone(880, "triangle", 0.22, 0.1);
  }
  wrong() {
    this.playTone(220, "sawtooth", 0.18, 0);
    this.playTone(165, "sawtooth", 0.25, 0.14);
  }
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, "triangle", 0.2, i * 0.1);
    });
  }
}

// ==========================================
// 4. NATIVE CAPACITOR ADMOB MANAGER
// ==========================================
class AdManager {
  constructor() {
    this.admob = null;
    this.roundsPlayed = 0;
  }

  setStatus(text) {
    const badge = document.getElementById("ad-status-badge");
    if (badge) badge.textContent = text;
  }

  async init() {
    try {
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
        this.admob = window.Capacitor.Plugins.AdMob;

        this.admob.addListener("bannerAdLoaded", () => {
          this.setStatus("AdMob: Test Banner Live ✓");
          const slot = document.getElementById("ad-banner-placeholder");
          if (slot) slot.innerHTML = "";
        });

        this.admob.addListener("bannerAdFailedToLoad", () => {
          this.setStatus("AdMob: Check Internet");
        });

        await this.admob.initialize({
          requestTrackingAuthorization: false,
          initializeForTesting: AD_CONFIG.isTesting
        });

        await this.showBanner();
      } else {
        this.setStatus("AdMob: APK Mode Ready");
      }
    } catch (e) {
      this.setStatus("AdMob: Init Retry");
    }
  }

  async showBanner() {
    if (!this.admob) return;
    try {
      await this.admob.showBanner({
        adId: AD_CONFIG.bannerId,
        adSize: "ADAPTIVE_BANNER",
        position: "BOTTOM_CENTER",
        margin: 0,
        isTesting: AD_CONFIG.isTesting
      });
    } catch (e) {}
  }

  async maybeShowInterstitial() {
    this.roundsPlayed++;
    if (this.roundsPlayed % AD_CONFIG.roundsBetweenInterstitial !== 0) return;
    if (!this.admob) return;
    try {
      await this.admob.prepareInterstitial({
        adId: AD_CONFIG.interstitialId,
        isTesting: AD_CONFIG.isTesting
      });
      await this.admob.showInterstitial();
    } catch (e) {}
  }

  async showRewarded(onRewardEarned) {
    if (!this.admob) {
      App.showToast("Test Reward Granted (+Coins)");
      onRewardEarned();
      return;
    }
    try {
      App.showToast("Loading AdMob Test Video...");
      await this.admob.prepareRewardVideoAd({
        adId: AD_CONFIG.rewardedId,
        isTesting: AD_CONFIG.isTesting
      });
      const rewardItem = await this.admob.showRewardVideoAd();
      if (rewardItem) {
        onRewardEarned();
      }
    } catch (e) {
      App.showToast("Ad loading failed — check internet");
    }
  }
}

// ==========================================
// 5. MAIN APPLICATION ENGINE
// ==========================================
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
    mode: "classic",
    category: null,
    questions: [],
    currentIndex: 0,
    score: 0,
    streak: 0,
    earnedCoins: 0,
    earnedXp: 0,
    timer: null,
    timeLeft: 20,
    answered: false,
    doubled: false
  },

  init() {
    this.ads.init();
    this.updateSoundIcon();
    document.getElementById("sound-toggle-btn").addEventListener("click", () => {
      this.sfx.muted = !this.sfx.muted;
      localStorage.setItem("gq_muted", this.sfx.muted);
      this.updateSoundIcon();
      if (!this.sfx.muted) this.sfx.click();
    });
    this.renderHome();
  },

  showToast(message) {
    const toast = document.getElementById("toast-msg");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.add("hidden"), 2600);
  },

  saveState() {
    localStorage.setItem("gq_coins", this.state.coins);
    localStorage.setItem("gq_xp", this.state.xp);
    localStorage.setItem("gq_solved_map", JSON.stringify(this.state.solvedMap));
  },

  updateSoundIcon() {
    document.getElementById("sound-toggle-btn").textContent = this.sfx.muted ? "🔇" : "🔊";
  },

  getRank(xp) {
    if (xp >= 50000) return "Grand Oracle";
    if (xp >= 20000) return "Quizora Titan";
    if (xp >= 8000) return "Knowledge Master";
    if (xp >= 2500) return "Senior Scholar";
    if (xp >= 500) return "Sharp Thinker";
    return "Novice Explorer";
  },

  renderHome() {
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
    document.getElementById("xp-total").textContent = this.state.xp.toLocaleString();
    document.getElementById("user-rank-label").textContent = "Rank: " + this.getRank(this.state.xp);

    let totalSolved = 0;
    CATEGORIES.forEach(c => {
      totalSolved += (this.state.solvedMap[c.id] || []).length;
    });

    document.getElementById("total-solved-count").textContent = totalSolved.toLocaleString();
    const pct = Math.min(100, (totalSolved / 100000) * 100);
    document.getElementById("global-progress-fill").style.width = pct.toFixed(2) + "%";

    const grid = document.getElementById("categories-grid");
    grid.innerHTML = "";

    CATEGORIES.forEach(cat => {
      const solvedCount = (this.state.solvedMap[cat.id] || []).length;
      const catPct = Math.min(100, (solvedCount / 10000) * 100);

      const card = document.createElement("button");
      card.className = "cat-card";
      card.innerHTML = `
        <div class="cat-card-top">
          <span class="cat-emoji">${cat.icon}</span>
          <span class="cat-num">#${cat.id}</span>
        </div>
        <div class="cat-title">${cat.name}</div>
        <div>
          <div class="cat-progress-text">${solvedCount.toLocaleString()} / 10,000</div>
          <div class="mini-bar">
            <div class="mini-bar-fill" style="width: ${catPct}%"></div>
          </div>
        </div>
      `;
      card.onclick = () => this.startCategory(cat);
      grid.appendChild(card);
    });
  },

  showScreen(screenId) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    document.getElementById(screenId).classList.add("active");
    window.scrollTo(0, 0);
  },

  setLoading(show, title = "Loading Vault...", subtitle = "Indexing verified questions") {
    const el = document.getElementById("loading-overlay");
    document.getElementById("loading-title").textContent = title;
    document.getElementById("loading-subtitle").textContent = subtitle;
    el.classList.toggle("hidden", !show);
  },

  sanitizeQuestions(rawData, catId) {
    const rawList = Array.isArray(rawData)
      ? rawData
      : (rawData && Array.isArray(rawData.questions))
        ? rawData.questions
        : (rawData && Array.isArray(rawData.data))
          ? rawData.data
          : [];

    const letterMap = { A: 0, B: 1, C: 2, D: 3 };

    return rawList.filter(item => {
      if (!item || typeof item.q !== "string" || !Array.isArray(item.o) || item.o.length !== 4) {
        return false;
      }
      const qClean = item.q.trim();
      if (qClean.length < 5 || qClean.length > 350) return false;
      return item.o.every(opt => typeof opt === "string" && opt.trim().length > 0);
    }).map((item, idx) => {
      let correctIdx = 0;
      if (item.ans && letterMap[String(item.ans).trim().toUpperCase()] !== undefined) {
        correctIdx = letterMap[String(item.ans).trim().toUpperCase()];
      } else if (item.a !== undefined) {
        const found = item.o.findIndex(opt => opt.trim().toLowerCase() === String(item.a).trim().toLowerCase());
        if (found !== -1) correctIdx = found;
      }
      return {
        id: item.id || `${catId}-${idx}`,
        catId,
        q: item.q.trim(),
        o: item.o.map(x => x.trim()),
        correctIdx,
        src: item.src || "Global Quizora"
      };
    });
  },

  async loadCategoryData(cat) {
    if (this.cache[cat.id]) return this.cache[cat.id];

    const paths = [`./data/${cat.file}`, `./${cat.file}`];
    for (const path of paths) {
      try {
        const response = await fetch(path);
        if (response.ok) {
          const json = await response.json();
          const clean = this.sanitizeQuestions(json, cat.id);
          if (clean.length > 0) {
            this.cache[cat.id] = clean;
            return clean;
          }
        }
      } catch (e) {}
    }
    throw new Error(`Missing file: ${cat.file}`);
  },

  pickUnsolvedQuestions(pool, catId, count) {
    const solvedSet = new Set(this.state.solvedMap[catId] || []);
    let available = pool.filter(q => !solvedSet.has(q.id));

    if (available.length < count) {
      this.state.solvedMap[catId] = [];
      this.saveState();
      available = [...pool];
    }

    const picked = [];
    const len = available.length;
    for (let i = 0; i < Math.min(count, len); i++) {
      const randIdx = i + Math.floor(Math.random() * (len - i));
      [available[i], available[randIdx]] = [available[randIdx], available[i]];
      picked.push(available[i]);
    }
    return picked;
  },

  async startCategory(cat) {
    this.sfx.click();
    this.setLoading(true, `Opening ${cat.name}...`, "Loading 10,000 questions from local vault");
    try {
      const pool = await this.loadCategoryData(cat);
      const selected = this.pickUnsolvedQuestions(pool, cat.id, 10);
      this.beginSession("classic", cat, selected);
    } catch (err) {
      alert(`File not found: ${cat.file}\nPlease upload all 10 JSON files inside www/data/`);
    } finally {
      this.setLoading(false);
    }
  },

  async startSpecialMode(mode) {
    this.sfx.click();
    const targetCount = mode === "classic" ? 10 : 25;
    this.setLoading(true, "Building 100K Arena...", "Blending questions across domains");

    try {
      const shuffledCats = [...CATEGORIES].sort(() => Math.random() - 0.5).slice(0, 3);
      const pools = await Promise.all(shuffledCats.map(c => this.loadCategoryData(c)));
      let combined = [];
      shuffledCats.forEach((c, i) => {
        combined.push(...this.pickUnsolvedQuestions(pools[i], c.id, 10));
      });
      combined.sort(() => Math.random() - 0.5);

      const modeNames = {
        mega: "100K Mega Mix",
        blitz: "60s Speed Blitz",
        survival: "Sudden Death"
      };

      this.beginSession(mode, { id: "mix", name: modeNames[mode] }, combined.slice(0, targetCount));
    } catch (err) {
      alert("Please ensure all 10 JSON files are uploaded in www/data/");
    } finally {
      this.setLoading(false);
    }
  },

  beginSession(mode, categoryObj, questions) {
    clearInterval(this.session.timer);
    this.session = {
      mode,
      category: categoryObj,
      questions,
      currentIndex: 0,
      score: 0,
      streak: 0,
      earnedCoins: 0,
      earnedXp: 0,
      timer: null,
      timeLeft: mode === "blitz" ? 60 : 20,
      answered: false,
      doubled: false
    };

    document.getElementById("quiz-category-badge").textContent = categoryObj.name;
    this.showScreen("screen-quiz");
    this.renderQuestion();

    if (mode === "blitz") {
      this.startBlitzTimer();
    }
  },

  startBlitzTimer() {
    this.session.timeLeft = 60;
    this.updateTimerUI(60, 60);
    this.session.timer = setInterval(() => {
      this.session.timeLeft--;
      this.updateTimerUI(this.session.timeLeft, 60);
      if (this.session.timeLeft <= 0) {
        clearInterval(this.session.timer);
        this.finishSession();
      }
    }, 1000);
  },

  startQuestionTimer() {
    clearInterval(this.session.timer);
    this.session.timeLeft = 20;
    this.updateTimerUI(20, 20);
    this.session.timer = setInterval(() => {
      if (this.session.answered) return;
      this.session.timeLeft--;
      this.updateTimerUI(this.session.timeLeft, 20);
      if (this.session.timeLeft <= 0) {
        clearInterval(this.session.timer);
        this.handleTimeout();
      }
    }, 1000);
  },

  updateTimerUI(current, max) {
    const pct = Math.max(0, (current / max) * 100);
    const bar = document.getElementById("timer-bar");
    bar.style.width = pct + "%";
    bar.style.backgroundColor = pct < 25 ? "var(--danger)" : pct < 50 ? "var(--accent-gold)" : "var(--success)";
    document.getElementById("timer-text").textContent = current + "s";
  },

  renderQuestion() {
    const qObj = this.session.questions[this.session.currentIndex];
    if (!qObj) {
      this.finishSession();
      return;
    }

    this.session.answered = false;
    const total = this.session.questions.length;
    document.getElementById("quiz-counter").textContent =
      this.session.mode === "blitz"
        ? `Solved: ${this.session.score}`
        : `Q ${this.session.currentIndex + 1} / ${total}`;

    document.getElementById("streak-badge").textContent = `🔥 ${this.session.streak}`;
    document.getElementById("question-text").textContent = qObj.q;
    document.getElementById("question-source-tag").textContent = qObj.src;

    document.getElementById("lifeline-5050").disabled = this.state.coins < 50;
    document.getElementById("lifeline-time").disabled = this.state.coins < 40 || this.session.mode === "blitz";
    document.getElementById("lifeline-skip").disabled = this.state.coins < 60;

    const container = document.getElementById("options-container");
    container.innerHTML = "";
    const letters = ["A", "B", "C", "D"];

    qObj.o.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.className = "option-btn";
      btn.dataset.index = idx;
      btn.innerHTML = `
        <span class="opt-letter">${letters[idx]}</span>
        <span>${optText}</span>
      `;
      btn.onclick = () => this.selectAnswer(idx, btn);
      container.appendChild(btn);
    });

    if (this.session.mode !== "blitz") {
      this.startQuestionTimer();
    }
  },

  selectAnswer(selectedIdx, btnEl) {
    if (this.session.answered) return;
    this.session.answered = true;
    if (this.session.mode !== "blitz") clearInterval(this.session.timer);

    const qObj = this.session.questions[this.session.currentIndex];
    const allBtns = document.querySelectorAll(".option-btn");
    allBtns.forEach(b => (b.disabled = true));

    const isCorrect = selectedIdx === qObj.correctIdx;

    if (isCorrect) {
      btnEl.classList.add("correct");
      this.sfx.correct();
      this.session.score++;
      this.session.streak++;

      const xpGain = (this.session.mode === "blitz" ? 30 : 20) + this.session.streak * 2;
      const coinGain = 5 + Math.min(10, this.session.streak);
      this.session.earnedXp += xpGain;
      this.session.earnedCoins += coinGain;

      if (!this.state.solvedMap[qObj.catId]) this.state.solvedMap[qObj.catId] = [];
      if (!this.state.solvedMap[qObj.catId].includes(qObj.id)) {
        this.state.solvedMap[qObj.catId].push(qObj.id);
      }
    } else {
      btnEl.classList.add("wrong");
      allBtns[qObj.correctIdx].classList.add("correct");
      this.sfx.wrong();
      this.session.streak = 0;

      if (this.session.mode === "survival") {
        setTimeout(() => this.finishSession(), 1100);
        return;
      }
    }

    setTimeout(() => {
      this.session.currentIndex++;
      this.renderQuestion();
    }, 950);
  },

  handleTimeout() {
    if (this.session.answered) return;
    this.session.answered = true;
    this.sfx.wrong();
    this.session.streak = 0;

    const qObj = this.session.questions[this.session.currentIndex];
    const allBtns = document.querySelectorAll(".option-btn");
    allBtns.forEach(b => (b.disabled = true));
    if (allBtns[qObj.correctIdx]) allBtns[qObj.correctIdx].classList.add("correct");

    if (this.session.mode === "survival") {
      setTimeout(() => this.finishSession(), 1100);
      return;
    }

    setTimeout(() => {
      this.session.currentIndex++;
      this.renderQuestion();
    }, 1000);
  },

  useFiftyFifty() {
    if (this.session.answered || this.state.coins < 50) return;
    this.state.coins -= 50;
    this.saveState();
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
    this.sfx.click();

    const qObj = this.session.questions[this.session.currentIndex];
    const wrongIndices = [0, 1, 2, 3].filter(i => i !== qObj.correctIdx);
    wrongIndices.sort(() => Math.random() - 0.5);
    const toHide = wrongIndices.slice(0, 2);

    const btns = document.querySelectorAll(".option-btn");
    toHide.forEach(i => btns[i].classList.add("eliminated"));
    document.getElementById("lifeline-5050").disabled = true;
  },

  useExtraTime() {
    if (this.session.answered || this.state.coins < 40 || this.session.mode === "blitz") return;
    this.state.coins -= 40;
    this.saveState();
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
    this.sfx.click();

    this.session.timeLeft += 15;
    this.updateTimerUI(this.session.timeLeft, 35);
    document.getElementById("lifeline-time").disabled = true;
  },

  useSkip() {
    
