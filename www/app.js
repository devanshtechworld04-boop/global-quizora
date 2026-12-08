/**
 * GLOBAL QUIZ & EARN — Production Release Engine
 * Real AdMob IDs Active + Policy-Safe High-Yield Ad Engine + 500-Coin Mystery Box + 100K Questions
 */
const AD_CONFIG = {
  isTesting: false, // PRODUCTION REAL ADS ENABLED
  appId: "ca-app-pub-1635608292099840~1398201240",
  appOpenId: "ca-app-pub-1635608292099840/4403638535",
  bannerId: "ca-app-pub-1635608292099840/8287043229",
  interstitialId: "ca-app-pub-1635608292099840/2171906067",
  nativeAdvancedId: "ca-app-pub-1635608292099840/4885312277",
  rewardedId: "ca-app-pub-1635608292099840/2651573164",
  rewardedInterstitialId: "ca-app-pub-1635608292099840/6725394594",
  // Google AdMob Policy-Safe Rules:
  optionsPerInterstitial: 2,    // 1 Interstitial per 2 user actions (Policy Max)
  minInterstitialGapMs: 20000,  // 20s cooldown between full-screen ads
  minAppOpenGapMs: 60000        // 60s cooldown between App Open resume ads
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
    this.interstitialReady = false;
    this.optionPressCount = 0;
    this.lastFullscreenTime = 0;
    this.lastAppOpenTime = Date.now();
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

        // Google UMP Privacy Consent Check (Required for Play Store / Tier-1 Policy)
        try {
          if (typeof this.admob.requestConsentInfo === "function") {
            const consent = await this.admob.requestConsentInfo();
            if (consent && consent.isConsentFormAvailable && consent.status === "REQUIRED") {
              await this.admob.showConsentForm();
            }
          }
        } catch (ce) {}

        this.admob.addListener("bannerAdLoaded", () => {
          this.setStatus("AdMob: Live Ads Active ✓");
          const slot = document.getElementById("ad-banner-placeholder");
          if (slot) slot.innerHTML = "";
        });
        this.admob.addListener("bannerAdFailedToLoad", () => {
          this.setStatus("AdMob: Ready");
        });
        this.admob.addListener("interstitialAdLoaded", () => {
          this.interstitialReady = true;
        });

        await this.admob.initialize({ initializeForTesting: AD_CONFIG.isTesting });
        await this.admob.showBanner({
          adId: AD_CONFIG.bannerId,
          adSize: "ADAPTIVE_BANNER",
          position: "BOTTOM_CENTER",
          isTesting: AD_CONFIG.isTesting
        });

        await this.preloadInterstitial();
        await this.preloadAppOpen();

        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") this.maybeShowAppOpen();
        });
      } else {
        this.setStatus("Global Quiz & Earn ✓");
      }
    } catch (e) {
      this.setStatus("AdMob: Online Ready");
    }
  }
  async preloadAppOpen() {
    if (!this.admob || !navigator.onLine || typeof this.admob.loadAppOpen !== "function") return;
    try { await this.admob.loadAppOpen({ adId: AD_CONFIG.appOpenId }); } catch (e) {}
  }
  async maybeShowAppOpen() {
    if (!this.admob || !navigator.onLine || typeof this.admob.showAppOpen !== "function") return;
    const now = Date.now();
    if (now - this.lastAppOpenTime < AD_CONFIG.minAppOpenGapMs) return;
    if (now - this.lastFullscreenTime < AD_CONFIG.minInterstitialGapMs) return;
    try {
      const check = typeof this.admob.isAppOpenLoaded === "function"
        ? await this.admob.isAppOpenLoaded({ adId: AD_CONFIG.appOpenId })
        : { value: true };
      if (check && check.value) {
        this.lastAppOpenTime = now;
        this.lastFullscreenTime = now;
        await this.admob.showAppOpen({ adId: AD_CONFIG.appOpenId });
        this.preloadAppOpen();
      }
    } catch (e) { this.preloadAppOpen(); }
  }
  async preloadInterstitial() {
    if (!this.admob || !navigator.onLine) return;
    try {
      await this.admob.prepareInterstitial({ adId: AD_CONFIG.interstitialId, isTesting: AD_CONFIG.isTesting });
      this.interstitialReady = true;
    } catch (e) { this.interstitialReady = false; }
  }
  async showInterstitialSafe() {
    if (!this.admob || !navigator.onLine) return;
    const now = Date.now();
    if (now - this.lastFullscreenTime < AD_CONFIG.minInterstitialGapMs) return;
    try {
      if (!this.interstitialReady) return;
      this.interstitialReady = false;
      this.lastFullscreenTime = now;
      await this.admob.showInterstitial();
      this.preloadInterstitial();
    } catch (e) { this.preloadInterstitial(); }
  }
  async onOptionPressed() {
    this.optionPressCount++;
    if (this.optionPressCount % AD_CONFIG.optionsPerInterstitial === 0) {
      await this.showInterstitialSafe();
    }
  }
  async showRewardedStrict(onUnlocked, useRewardedInterstitial = false) {
    if (!App.ensureOnline()) return;
    if (!this.admob) {
      if (!window.Capacitor) { onUnlocked(); }
      else { App.showToast("Loading Ad... Please check internet & retry!"); }
      return;
    }
    App.setLoading(true, "Loading Video Ad...", "Watch full ad to unlock");
    try {
      let earned = false;
      if (useRewardedInterstitial && typeof this.admob.prepareRewardInterstitialAd === "function") {
        try {
          await this.admob.prepareRewardInterstitialAd({ adId: AD_CONFIG.rewardedInterstitialId, isTesting: AD_CONFIG.isTesting });
          App.setLoading(false);
          earned = !!(await this.admob.showRewardInterstitialAd());
        } catch (riErr) {
          // Automatic fallback to standard Rewarded Video if Rewarded Interstitial fill is low
          await this.admob.prepareRewardVideoAd({ adId: AD_CONFIG.rewardedId, isTesting: AD_CONFIG.isTesting });
          App.setLoading(false);
          earned = !!(await this.admob.showRewardVideoAd());
        }
      } else {
        await this.admob.prepareRewardVideoAd({ adId: AD_CONFIG.rewardedId, isTesting: AD_CONFIG.isTesting });
        App.setLoading(false);
        earned = !!(await this.admob.showRewardVideoAd());
      }
      if (earned) {
        this.lastFullscreenTime = Date.now();
        onUnlocked();
      } else {
        App.showToast("⚠️ Watch full ad to unlock!");
      }
    } catch (e) {
      App.setLoading(false);
      App.showToast("⚠️ Ad loading failed. Check Data & retry!");
    }
  }
}

const App = {
  sfx: new SoundFX(),
  ads: new AdManager(),
  cache: {},
  state: {
    coins: parseInt(localStorage.getItem("gq_coins_v2") || "0", 10),
    xp: parseInt(localStorage.getItem("gq_xp") || "0", 10),
    solvedMap: JSON.parse(localStorage.getItem("gq_solved_map") || "{}"),
    inv: JSON.parse(localStorage.getItem("gq_inv") || '{"p5050":0,"ptime":0,"pskip":0,"boost2x":0,"title":"None"}'),
    refCode: localStorage.getItem("gq_ref_code") || ("GQ" + Math.random().toString(36).substring(2, 8).toUpperCase()),
    dailyDate: localStorage.getItem("gq_daily_date") || "",
    shareCountToday: parseInt(localStorage.getItem("gq_share_cnt_" + new Date().toDateString()) || "0", 10)
  },
  session: {
    mode: "classic", category: null, questions: [], currentIndex: 0,
    score: 0, streak: 0, earnedCoins: 0, earnedXp: 0, timer: null, timeLeft: 20,
    answered: false, doubled: false, revivedThisRound: false
  },

  init() {
    localStorage.setItem("gq_ref_code", this.state.refCode);
    this.ensureOnline();
    window.addEventListener("online", () => this.ensureOnline());
    window.addEventListener("offline", () => this.ensureOnline());

    this.renderHome();
    this.renderMysteryTab();
    this.renderLeaderboard();
    this.ads.init();

    document.getElementById("sound-toggle-btn").textContent = this.sfx.muted ? "🔇" : "🔊";
    document.getElementById("sound-toggle-btn").onclick = () => {
      this.sfx.muted = !this.sfx.muted;
      localStorage.setItem("gq_muted", this.sfx.muted);
      document.getElementById("sound-toggle-btn").textContent = this.sfx.muted ? "🔇" : "🔊";
      if (!this.sfx.muted) this.sfx.click();
    };
  },

  ensureOnline() {
    const online = navigator.onLine;
    document.getElementById("offline-lock-overlay").classList.toggle("hidden", online);
    if (!online) clearInterval(this.session.timer);
    return online;
  },

  checkConnectionManual() {
    if (this.ensureOnline()) {
      this.showToast("Internet Connected ✓");
      this.ads.init();
    } else {
      this.showToast("Still Offline! Turn ON Mobile Data");
    }
  },

  showToast(msg) {
    const t = document.getElementById("toast-msg");
    if (!t) return;
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(this._tt);
    this._tt = setTimeout(() => t.classList.add("hidden"), 2600);
  },

  saveState() {
    localStorage.setItem("gq_coins_v2", this.state.coins);
    localStorage.setItem("gq_xp", this.state.xp);
    localStorage.setItem("gq_solved_map", JSON.stringify(this.state.solvedMap));
    localStorage.setItem("gq_inv", JSON.stringify(this.state.inv));
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
  },

  getRank(xp) {
    if (this.state.inv.title && this.state.inv.title !== "None") return this.state.inv.title;
    if (xp >= 50000) return "Grand Oracle";
    if (xp >= 20000) return "Quizora Titan";
    if (xp >= 8000) return "Knowledge Master";
    if (xp >= 2500) return "Senior Scholar";
    if (xp >= 500) return "Sharp Thinker";
    return "Novice Explorer";
  },

  switchTab(tabName) {
    this.sfx.click();
    clearInterval(this.session.timer);
    document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
    const navBtn = document.getElementById("nav-" + tabName);
    if (navBtn) navBtn.classList.add("active");
    document.getElementById("bottom-nav").classList.remove("hidden");

    if (tabName === "home") {
      this.renderHome();
      this.showScreen("screen-home");
    } else if (tabName === "box") {
      this.renderMysteryTab();
      this.showScreen("screen-box");
    } else if (tabName === "ranks") {
      this.renderLeaderboard();
      this.showScreen("screen-ranks");
    }
  },

  renderHome() {
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
    document.getElementById("xp-total").textContent = this.state.xp.toLocaleString();
    document.getElementById("user-rank-label").textContent = "Rank: " + this.getRank(this.state.xp);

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
        <div class="cat-card-top">
          <span class="cat-emoji">${cat.icon}</span>
          <span class="cat-lock-tag">🔒 AD</span>
        </div>
        <div class="cat-title">${cat.name}</div>
        <div class="cat-unlock-hint">Watch Ad to Unlock</div>
        <div>
          <div class="cat-progress-text">${solved.toLocaleString()} / 10,000</div>
          <div class="mini-bar"><div class="mini-bar-fill" style="width:${Math.min(100, (solved / 10000) * 100)}%"></div></div>
        </div>`;
      card.onclick = () => this.promptUnlockCategory(cat);
      grid.appendChild(card);
    });
  },

  renderMysteryTab() {
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
    document.getElementById("inv-5050").textContent = this.state.inv.p5050;
    document.getElementById("inv-time").textContent = this.state.inv.ptime;
    document.getElementById("inv-skip").textContent = this.state.inv.pskip;
    document.getElementById("inv-2xxp").textContent = this.state.inv.boost2x + " Rounds";
    document.getElementById("inv-title").textContent = this.state.inv.title;
    document.getElementById("user-ref-code").textContent = this.state.refCode;

    const today = new Date().toDateString();
    const dailyBtn = document.getElementById("btn-daily-claim");
    if (this.state.dailyDate === today) {
      dailyBtn.disabled = true;
      dailyBtn.textContent = "Claimed ✓";
    } else {
      dailyBtn.disabled = false;
      dailyBtn.textContent = "Claim +50 🪙";
    }
  },

  openCoinMysteryBox() {
    if (!this.ensureOnline()) return;
    this.sfx.click();

    if (this.state.coins < 500) {
      const needed = 500 - this.state.coins;
      this.openModal({
        icon: "🪙",
        title: `Need ${needed} More Coins`,
        desc: `A Mystery Box costs 500 Coins. You have ${this.state.coins} Coins. Watch a short ad to earn +100 Coins now!`,
        confirmText: "🎬 Watch Ad (+100 🪙)",
        onConfirm: () => this.watchAdForCoins()
      });
      return;
    }

    this.state.coins -= 500;
    this.saveState();
    this.renderMysteryTab();
    this.sfx.win();

    const roll = Math.random() * 100;
    if (roll < 30) {
      this.showBoxReveal({
        icon: "⚡",
        title: "15 New Mystery Questions!",
        desc: "You unlocked an instant 15-question cross-domain Mystery Round (no ad needed)!",
        primaryText: "🚀 Play 15 Questions Now",
        secondaryText: "Save for Later",
        onPrimary: () => this.startSpecialModeUnlocked("mega", 15)
      });
    } else if (roll < 52) {
      const jackpot = 850;
      this.state.coins += jackpot;
      this.saveState();
      this.renderMysteryTab();
      this.showBoxReveal({
        icon: "💰",
        title: `JACKPOT: +${jackpot} Coins!`,
        desc: "You won a Mega Coin Jackpot from the Mystery Box!",
        primaryText: "🎬 Watch Ad to Double (+1,700 🪙)",
        secondaryText: "Collect & Close",
        onPrimary: () => {
          this.ads.showRewardedStrict(() => {
            this.state.coins += jackpot;
            this.saveState();
            this.renderMysteryTab();
            this.showToast(`🎉 Doubled! +${jackpot * 2} Coins Total!`);
          }, false);
        }
      });
    } else if (roll < 74) {
      this.state.inv.p5050 += 2;
      this.state.inv.ptime += 2;
      this.state.inv.pskip += 2;
      this.saveState();
      this.renderMysteryTab();
      this.showBoxReveal({
        icon: "🧰",
        title: "Pro Lifeline Mega Pack!",
        desc: "You won +2 Free 50/50, +2 Free +15s, and +2 Free Skip passes!",
        primaryText: "Awesome!"
      });
    } else if (roll < 90) {
      this.state.coins += 300;
      this.state.xp += 250;
      this.saveState();
      this.renderMysteryTab();
      this.showBoxReveal({
        icon: "🪙",
        title: "+300 Coins & +250 XP!",
        desc: "Coin cashback and rank XP added to your vault!",
        primaryText: "Collect Reward"
      });
    } else {
      const titles = ["Mystery Conqueror", "Golden Oracle", "Vault Sovereign", "Quizora Legend"];
      const chosenTitle = titles[Math.floor(Math.random() * titles.length)];
      this.state.inv.title = chosenTitle;
      this.state.inv.boost2x += 3;
      this.state.xp += 500;
      this.saveState();
      this.renderMysteryTab();
      this.renderHome();
      this.showBoxReveal({
        icon: "👑",
        title: `VIP Title: ${chosenTitle}!`,
        desc: "Unlocked rare profile badge + 2x XP Boost for your next 3 rounds + 500 XP!",
        primaryText: "Equip & Celebrate!"
      });
    }
  },

  showBoxReveal({ icon, title, desc, primaryText, secondaryText, onPrimary }) {
    document.getElementById("box-reward-icon").textContent = icon;
    document.getElementById("box-reward-title").textContent = title;
    document.getElementById("box-reward-desc").textContent = desc;
    const pBtn = document.getElementById("btn-box-primary-action");
    const sBtn = document.getElementById("btn-box-secondary-action");
    pBtn.textContent = primaryText;
    pBtn.onclick = () => {
      document.getElementById("box-reveal-modal").classList.add("hidden");
      if (onPrimary) onPrimary();
    };
    if (secondaryText) {
      sBtn.textContent = secondaryText;
      sBtn.classList.remove("hidden");
      sBtn.onclick = () => document.getElementById("box-reveal-modal").classList.add("hidden");
    } else {
      sBtn.classList.add("hidden");
    }
    document.getElementById("box-reveal-modal").classList.remove("hidden");
  },

  claimDailyBonus() {
    if (!this.ensureOnline()) return;
    const today = new Date().toDateString();
    if (this.state.dailyDate === today) return;
    this.state.dailyDate = today;
    localStorage.setItem("gq_daily_date", today);
    this.state.coins += 50;
    this.saveState();
    this.renderMysteryTab();
    this.sfx.win();
    this.showToast("📅 +50 Daily Coins Claimed!");
  },

  renderLeaderboard() {
    const myScore = this.state.coins + this.state.xp;
    const rivals = [
      { name: "Liam Carter (USA)", pts: 48500 },
      { name: "Sophia Miller (UK)", pts: 39200 },
      { name: "Aarav Sharma (IN)", pts: 31800 },
      { name: "Noah Williams (CA)", pts: 24600 },
      { name: "Emma Davis (AU)", pts: 18400 },
      { name: "Lucas Brown (USA)", pts: 12900 },
      { name: "Olivia Wilson (UK)", pts: 8500 },
      { name: "Ethan Taylor (USA)", pts: 4200 },
      { name: "Mia Anderson (DE)", pts: 1500 }
    ];
    rivals.push({ name: `You (${this.getRank(this.state.xp)})`, pts: myScore, isMe: true });
    rivals.sort((a, b) => b.pts - a.pts);

    const myIdx = rivals.findIndex(r => r.isMe);
    document.getElementById("my-leaderboard-rank").textContent = `#${myIdx + 1} • ${myScore.toLocaleString()} Pts`;

    const list = document.getElementById("leaderboard-list");
    list.innerHTML = "";
    rivals.forEach((r, i) => {
      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
      const row = document.createElement("div");
      row.className = "lb-row" + (r.isMe ? " me" : "");
      row.innerHTML = `
        <div class="lb-left">
          <span class="lb-pos">${medal}</span>
          <span class="lb-name">${r.name}</span>
        </div>
        <span class="lb-coins">🪙 ${r.pts.toLocaleString()}</span>`;
      list.appendChild(row);
    });
  },

  openModal({ icon, title, desc, confirmText, cancelText = "Cancel", onConfirm, onCancel }) {
    document.getElementById("unlock-modal-icon").textContent = icon;
    document.getElementById("unlock-modal-title").textContent = title;
    document.getElementById("unlock-modal-desc").textContent = desc;
    const okBtn = document.getElementById("btn-confirm-unlock");
    const cancelBtn = document.getElementById("btn-cancel-unlock");
    okBtn.textContent = confirmText;
    cancelBtn.textContent = cancelText;
    okBtn.onclick = () => { this.closeUnlockModal(); if (onConfirm) onConfirm(); };
    cancelBtn.onclick = () => { this.closeUnlockModal(); if (onCancel) onCancel(); };
    document.getElementById("unlock-modal").classList.remove("hidden");
  },

  closeUnlockModal() { document.getElementById("unlock-modal").classList.add("hidden"); },

  promptUnlockCategory(cat) {
    if (!this.ensureOnline()) return;
    this.sfx.click();
    this.openModal({
      icon: cat.icon,
      title: `Unlock ${cat.name}`,
      desc: "Watch 1 short video ad to unlock 10 verified questions.",
      confirmText: "🎬 Watch Ad to Unlock",
      onConfirm: () => this.ads.showRewardedStrict(() => this.startCategoryUnlocked(cat), false)
    });
  },

  promptUnlockMode(mode) {
    if (!this.ensureOnline()) return;
    this.sfx.click();
    const titles = { mega: "100K Mega Mix", blitz: "60s Speed Blitz", survival: "Sudden Death" };
    this.openModal({
      icon: "🔒",
      title: `Unlock ${titles[mode]}`,
      desc: "Watch 1 short ad to unlock this Arena Challenge.",
      confirmText: "🎬 Watch Ad to Unlock",
      onConfirm: () => this.ads.showRewardedStrict(() => this.startSpecialModeUnlocked(mode, 15), true)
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
      return { id: item.id || `${catId}-${i}`, catId, q: item.q.trim(), o: item.o.map(v => String(v).trim()), correctIdx: idx, src: item.src || "Global Quiz & Earn" };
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

  async startCategoryUnlocked(cat) {
    this.setLoading(true, `Opening ${cat.name}...`, "Loading unlocked questions");
    try {
      const pool = await this.loadCategoryData(cat);
      this.beginSession("classic", cat, this.pickQuestions(pool, cat.id, 10));
    } catch (e) {
      this.showToast(`Missing ${cat.file} in www/data/`);
    } finally { this.setLoading(false); }
  },

  async startSpecialModeUnlocked(mode, qCount = 15) {
    this.setLoading(true, "Preparing Arena...", "Loading unlocked questions");
    try {
      const results = await Promise.allSettled(CATEGORIES.map(c => this.loadCategoryData(c)));
      let combined = [];
      results.forEach((res, i) => {
        if (res.status === "fulfilled") combined.push(...this.pickQuestions(res.value, CATEGORIES[i].id, 10));
      });
      if (combined.length === 0) { this.showToast("No JSON files found!"); return; }
      combined.sort(() => Math.random() - 0.5);
      const names = { mega: "100K Mystery Mix", blitz: "60s Speed Blitz", survival: "Sudden Death" };
      this.beginSession(mode, { id: "mix", name: names[mode] }, combined.slice(0, qCount));
    } finally { this.setLoading(false); }
  },

  beginSession(mode, catObj, questions) {
    clearInterval(this.session.timer);
    document.getElementById("bottom-nav").classList.add("hidden");
    const has2x = this.state.inv.boost2x > 0;
    if (has2x) {
      this.state.inv.boost2x--;
      this.saveState();
      this.showToast("🔥 2x XP Boost Active This Round!");
    }
    this.session = {
      mode, category: catObj, questions, currentIndex: 0,
      score: 0, streak: 0, earnedCoins: 0, earnedXp: 0, timer: null,
      timeLeft: mode === "blitz" ? 60 : 20, answered: false, doubled: false,
      revivedThisRound: false, xpMult: has2x ? 2 : 1
    };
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

  updateLifelineLabels() {
    document.getElementById("ll-cost-5050").textContent = this.state.inv.p5050 > 0 ? `FREE (${this.state.inv.p5050})` : "50 🪙";
    document.getElementById("ll-cost-time").textContent = this.state.inv.ptime > 0 ? `FREE (${this.state.inv.ptime})` : "40 🪙";
    document.getElementById("ll-cost-skip").textContent = this.state.inv.pskip > 0 ? `FREE (${this.state.inv.pskip})` : "60 🪙";
  },

  renderQuestion() {
    if (!this.ensureOnline()) return;
    const q = this.session.questions[this.session.currentIndex];
    if (!q) { this.finishSession(); return; }
    this.session.answered = false;
    this.updateLifelineLabels();

    document.getElementById("quiz-counter").textContent = this.session.mode === "blitz" ? `Solved: ${this.session.score}` : `Q ${this.session.currentIndex + 1} / ${this.session.questions.length}`;
    document.getElementById("streak-badge").textContent = `🔥 ${this.session.streak}`;
    document.getElementById("question-text").textContent = q.q;
    document.getElementById("question-source-tag").textContent = q.src;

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
  async selectAnswer(idx, btn) {
    if (!this.ensureOnline() || this.session.answered) return;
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
      const baseXp = (this.session.mode === "blitz" ? 30 : 20) + this.session.streak * 2;
      this.session.earnedXp += baseXp * this.session.xpMult;
      this.session.earnedCoins += 5;
      if (!this.state.solvedMap[q.catId]) this.state.solvedMap[q.catId] = [];
      if (!this.state.solvedMap[q.catId].includes(q.id)) this.state.solvedMap[q.catId].push(q.id);
    } else {
      if (btn) btn.classList.add("wrong");
      if (btns[q.correctIdx]) btns[q.correctIdx].classList.add("correct");
      this.sfx.wrong();

      if (this.session.mode === "survival" && !this.session.revivedThisRound) {
        setTimeout(() => {
          this.openModal({
            icon: "💖",
            title: "Second Chance Revive!",
            desc: "Watch 1 short video ad to continue your Sudden Death streak!",
            confirmText: "🎬 Watch Ad to Revive",
            cancelText: "End Run",
            onConfirm: () => {
              this.ads.showRewardedStrict(() => {
                this.session.revivedThisRound = true;
                this.session.currentIndex++;
                this.renderQuestion();
                this.showToast("💖 Revived! Keep going!");
              }, false);
            },
            onCancel: () => this.finishSession()
          });
        }, 700);
        return;
      }

      this.session.streak = 0;
      if (this.session.mode === "survival") { setTimeout(() => this.finishSession(), 900); return; }
    }

    await new Promise(r => setTimeout(r, 800));
    await this.ads.onOptionPressed();
    this.session.currentIndex++;
    this.renderQuestion();
  },

  useLifelinePassOrCoins(passKey, cost, onSuccess) {
    if (!this.ensureOnline() || this.session.answered) return;
    if (this.state.inv[passKey] > 0) {
      this.state.inv[passKey]--;
      this.saveState();
      this.updateLifelineLabels();
      onSuccess();
      return;
    }
    if (this.state.coins >= cost) {
      this.state.coins -= cost;
      this.saveState();
      onSuccess();
    } else {
      this.showToast(`Need ${cost} 🪙! Watch Ad to earn +100 🪙`);
      this.watchAdForCoins();
    }
  },

  useFiftyFifty() {
    this.useLifelinePassOrCoins("p5050", 50, () => {
      this.sfx.click();
      const q = this.session.questions[this.session.currentIndex];
      const wrong = [0, 1, 2, 3].filter(i => i !== q.correctIdx).sort(() => Math.random() - 0.5).slice(0, 2);
      const btns = document.querySelectorAll(".option-btn");
      wrong.forEach(i => btns[i].classList.add("eliminated"));
    });
  },

  useExtraTime() {
    if (this.session.mode === "blitz") return;
    this.useLifelinePassOrCoins("ptime", 40, () => {
      this.sfx.click();
      this.session.timeLeft += 15;
      this.updateTimer(this.session.timeLeft, 35);
      this.showToast("+15 Seconds Added!");
    });
  },

  useSkip() {
    this.useLifelinePassOrCoins("pskip", 60, () => {
      this.sfx.click();
      clearInterval(this.session.timer);
      this.session.currentIndex++;
      this.renderQuestion();
    });
  },

  confirmQuit() {
    clearInterval(this.session.timer);
    this.goHome();
  },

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
    dbl.disabled = false;
    dbl.textContent = "🎬 Watch Ad to 2x Coins";

    document.getElementById("bottom-nav").classList.remove("hidden");
    this.showScreen("screen-result");
    await this.ads.showInterstitialSafe();
  },

  doubleSessionReward() {
    if (this.session.doubled) return;
    this.ads.showRewardedStrict(() => {
      this.session.doubled = true;
      this.state.coins += this.session.earnedCoins;
      this.saveState();
      document.getElementById("res-coins").textContent = `+${this.session.earnedCoins * 2} (2x!)`;
      const b = document.getElementById("btn-double-reward");
      b.disabled = true;
      b.textContent = "✅ Coins Doubled!";
      this.sfx.win();
    }, false);
  },

  watchAdForCoins() {
    if (!this.ensureOnline()) return;
    this.sfx.click();
    this.ads.showRewardedStrict(() => {
      this.state.coins += 100;
      this.saveState();
      this.renderMysteryTab();
      this.sfx.win();
      this.showToast("✅ +100 Coins Earned!");
    }, false);
  },

  async shareReferral() {
    await this.shareApp(true);
  },

  async shareApp(isReferral = false) {
    this.sfx.click();
    const shareData = {
      title: "Global Quiz & Earn — 100K Trivia & Mystery Box",
      text: `Join Global Quiz & Earn & win Mystery Boxes! Use my invite code ${this.state.refCode}:`,
      url: "https://play.google.com/store/apps/details?id=com.devanshtechworld.globalquizearn"
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else if (navigator.clipboard) await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);

      if (isReferral && this.state.shareCountToday < 3) {
        this.state.shareCountToday++;
        localStorage.setItem("gq_share_cnt_" + new Date().toDateString(), this.state.shareCountToday);
        this.state.coins += 150;
        this.saveState();
        this.renderMysteryTab();
        this.sfx.win();
        this.showToast(`🎉 +150 Invite Coins! (${this.state.shareCountToday}/3 today)`);
      } else {
        this.showToast("App Link Shared!");
      }
    } catch (e) {}
  },

  goHome() { this.switchTab("home"); }
};

window.App = App;
window.addEventListener("DOMContentLoaded", () => App.init());
// === END OF APP.JS ===
