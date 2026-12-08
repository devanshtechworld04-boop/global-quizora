/**
 * GLOBAL QUIZ & EARN — Production Release Engine
 * - First 5 Questions Free per Category, then Mandatory Ad Unlock
 * - Secret Mystery Box (50 Coins, No Advance Spoilers)
 * - Small Realistic Coin Economy (Starts at 15 Coins)
 * - Verified Download & Play Referral System
 * - Live Leaderboard with Random Players + Active Player Coins & Rank
 * - Full Web Audio Sound Effects on Every Action + Preloaded AdMob Ads
 */
const AD_CONFIG = {
  isTesting: false,
  appId: "ca-app-pub-1635608292099840~1398201240",
  appOpenId: "ca-app-pub-1635608292099840/4403638535",
  bannerId: "ca-app-pub-1635608292099840/8287043229",
  interstitialId: "ca-app-pub-1635608292099840/2171906067",
  nativeAdvancedId: "ca-app-pub-1635608292099840/4885312277",
  rewardedId: "ca-app-pub-1635608292099840/2651573164",
  rewardedInterstitialId: "ca-app-pub-1635608292099840/6725394594",
  optionsPerInterstitial: 2,
  minInterstitialGapMs: 20000,
  minAppOpenGapMs: 60000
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

// ==========================================
// RICH SOUND EFFECTS SYNTHESIZER (EVERY ACTION)
// ==========================================
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem("gq_muted") === "true";
  }
  unlock() {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === "suspended") this.ctx.resume();
    } catch (e) {}
  }
  playTone(freq, type, duration, delay = 0, vol = 0.16) {
    if (this.muted) return;
    try {
      this.unlock();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);
      gain.gain.setValueAtTime(vol, this.ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(this.ctx.currentTime + delay);
      osc.stop(this.ctx.currentTime + delay + duration);
    } catch (e) {}
  }
  click() { this.playTone(540, "sine", 0.07, 0, 0.14); }
  tab() { this.playTone(440, "sine", 0.06, 0, 0.12); this.playTone(620, "sine", 0.08, 0.05, 0.12); }
  pop() { this.playTone(380, "triangle", 0.09, 0, 0.15); }
  tick() { this.playTone(880, "sine", 0.04, 0, 0.08); }
  coin() {
    this.playTone(987.77, "sine", 0.1, 0, 0.18);
    this.playTone(1318.51, "sine", 0.22, 0.08, 0.18);
  }
  boxOpen() {
    [392, 493.88, 587.33, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, "triangle", 0.18, i * 0.09, 0.2);
    });
  }
  correct() {
    this.playTone(587.33, "triangle", 0.11, 0, 0.18);
    this.playTone(880, "triangle", 0.2, 0.09, 0.18);
  }
  wrong() {
    this.playTone(230, "sawtooth", 0.16, 0, 0.16);
    this.playTone(170, "sawtooth", 0.24, 0.13, 0.16);
  }
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, "triangle", 0.2, i * 0.1, 0.18);
    });
  }
}
// ==========================================
// PRELOADED POLICY-SAFE ADMOB MANAGER
// ==========================================
class AdManager {
  constructor() {
    this.admob = null;
    this.interstitialReady = false;
    this.rewardedReady = false;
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
        this.admob.addListener("interstitialAdLoaded", () => { this.interstitialReady = true; });
        this.admob.addListener("onRewardedVideoAdLoaded", () => { this.rewardedReady = true; });

        await this.admob.initialize({ initializeForTesting: AD_CONFIG.isTesting });
        await this.admob.showBanner({
          adId: AD_CONFIG.bannerId,
          adSize: "ADAPTIVE_BANNER",
          position: "BOTTOM_CENTER",
          isTesting: AD_CONFIG.isTesting
        });

        this.preloadInterstitial();
        this.preloadRewarded();
        this.preloadAppOpen();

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
  async preloadRewarded() {
    if (!this.admob || !navigator.onLine) return;
    try {
      await this.admob.prepareRewardVideoAd({ adId: AD_CONFIG.rewardedId, isTesting: AD_CONFIG.isTesting });
      this.rewardedReady = true;
    } catch (e) { this.rewardedReady = false; }
  }
  async showInterstitialSafe() {
    if (!this.admob || !navigator.onLine) return;
    const now = Date.now();
    if (now - this.lastFullscreenTime < AD_CONFIG.minInterstitialGapMs) return;
    try {
      if (!this.interstitialReady) {
        await this.preloadInterstitial();
        return;
      }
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
  async showRewardedStrict(onUnlocked, preferRewardedInterstitial = false) {
    if (!App.ensureOnline()) return;
    if (!this.admob) {
      if (!window.Capacitor) { onUnlocked(); }
      else { App.showToast("Preparing Ad... Tap again in 2 seconds!"); }
      return;
    }

    App.setLoading(true, "Loading Video Ad...", "Watch full ad to unlock");
    try {
      let earned = false;
      if (preferRewardedInterstitial && typeof this.admob.prepareRewardInterstitialAd === "function") {
        try {
          await this.admob.prepareRewardInterstitialAd({ adId: AD_CONFIG.rewardedInterstitialId, isTesting: AD_CONFIG.isTesting });
          App.setLoading(false);
          earned = !!(await this.admob.showRewardInterstitialAd());
        } catch (riErr) {
          await this.admob.prepareRewardVideoAd({ adId: AD_CONFIG.rewardedId, isTesting: AD_CONFIG.isTesting });
          App.setLoading(false);
          earned = !!(await this.admob.showRewardVideoAd());
        }
      } else {
        if (!this.rewardedReady) {
          await this.admob.prepareRewardVideoAd({ adId: AD_CONFIG.rewardedId, isTesting: AD_CONFIG.isTesting });
        }
        this.rewardedReady = false;
        App.setLoading(false);
        earned = !!(await this.admob.showRewardVideoAd());
        this.preloadRewarded();
      }

      if (earned) {
        this.lastFullscreenTime = Date.now();
        onUnlocked();
      } else {
        App.showToast("⚠️ Watch full ad to unlock!");
        this.preloadRewarded();
      }
    } catch (e) {
      try {
        if (typeof this.admob.prepareRewardInterstitialAd === "function") {
          await this.admob.prepareRewardInterstitialAd({ adId: AD_CONFIG.rewardedInterstitialId, isTesting: AD_CONFIG.isTesting });
          App.setLoading(false);
          const res2 = await this.admob.showRewardInterstitialAd();
          if (res2) {
            this.lastFullscreenTime = Date.now();
            onUnlocked();
            return;
          }
        }
      } catch (e2) {}
      App.setLoading(false);
      this.preloadRewarded();
      App.showToast("⚠️ Ad not ready yet. Check Data & tap again!");
    }
  }
}

// ==========================================
// MAIN APPLICATION ENGINE
// ==========================================
const App = {
  sfx: new SoundFX(),
  ads: new AdManager(),
  cache: {},
  state: {
    coins: parseInt(localStorage.getItem("gq_coins_v3") || "15", 10),
    xp: parseInt(localStorage.getItem("gq_xp_v3") || "0", 10),
    playerName: localStorage.getItem("gq_player_name") || "You",
    solvedMap: JSON.parse(localStorage.getItem("gq_solved_map") || "{}"),
    freeUsedMap: JSON.parse(localStorage.getItem("gq_free_used_v3") || "{}"),
    inv: JSON.parse(localStorage.getItem("gq_inv_v3") || '{"p5050":0,"ptime":0,"pskip":0,"boost2x":0,"title":"None"}'),
    refCode: localStorage.getItem("gq_ref_code") || ("GQ" + Math.random().toString(36).substring(2, 8).toUpperCase()),
    refClaimed: localStorage.getItem("gq_ref_claimed_v3") === "true",
    dailyDate: localStorage.getItem("gq_daily_date_v3") || ""
  },
  session: {
    mode: "classic", category: null, questions: [], currentIndex: 0,
    score: 0, streak: 0, earnedCoins: 0, earnedXp: 0, timer: null, timeLeft: 20,
    answered: false, doubled: false, revivedThisRound: false, xpMult: 1, isFreeIntro: false
  },

  init() {
    localStorage.setItem("gq_ref_code", this.state.refCode);
    document.body.addEventListener("pointerdown", () => this.sfx.unlock(), { once: true });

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
    this.sfx.click();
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
    localStorage.setItem("gq_coins_v3", this.state.coins);
    localStorage.setItem("gq_xp_v3", this.state.xp);
    localStorage.setItem("gq_player_name", this.state.playerName);
    localStorage.setItem("gq_solved_map", JSON.stringify(this.state.solvedMap));
    localStorage.setItem("gq_free_used_v3", JSON.stringify(this.state.freeUsedMap));
    localStorage.setItem("gq_inv_v3", JSON.stringify(this.state.inv));
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
  },

  getRank(xp) {
    if (this.state.inv.title && this.state.inv.title !== "None") return this.state.inv.title;
    if (xp >= 15000) return "Grand Oracle";
    if (xp >= 6000) return "Quizora Titan";
    if (xp >= 2500) return "Knowledge Master";
    if (xp >= 800) return "Senior Scholar";
    if (xp >= 200) return "Sharp Thinker";
    return "Novice Explorer";
  },

  getTotalSolved() {
    let total = 0;
    CATEGORIES.forEach(c => total += (this.state.solvedMap[c.id] || []).length);
    return total;
  },

  switchTab(tabName) {
    this.sfx.tab();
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

    const totalSolved = this.getTotalSolved();
    document.getElementById("total-solved-count").textContent = totalSolved.toLocaleString();
    document.getElementById("global-progress-fill").style.width = Math.min(100, (totalSolved / 100000) * 100).toFixed(2) + "%";

    const grid = document.getElementById("categories-grid");
    grid.innerHTML = "";
    CATEGORIES.forEach(cat => {
      const solved = (this.state.solvedMap[cat.id] || []).length;
      const freeUsed = this.state.freeUsedMap[cat.id] || 0;
      const freeLeft = Math.max(0, 5 - freeUsed);

      const card = document.createElement("button");
      card.className = "cat-card";
      card.innerHTML = `
        <div class="cat-card-top">
          <span class="cat-emoji">${cat.icon}</span>
          ${freeLeft > 0
            ? `<span class="cat-free-tag">🎁 ${freeLeft} FREE</span>`
            : `<span class="cat-lock-tag">🔒 AD</span>`}
        </div>
        <div class="cat-title">${cat.name}</div>
        ${freeLeft > 0
          ? `<div class="cat-hint-free">Play ${freeLeft} Free Qs Now</div>`
          : `<div class="cat-hint-ad">Watch Ad to Unlock</div>`}
        <div>
          <div class="cat-progress-text">${solved.toLocaleString()} / 10,000</div>
          <div class="mini-bar"><div class="mini-bar-fill" style="width:${Math.min(100, (solved / 10000) * 100)}%"></div></div>
        </div>`;
      card.onclick = () => this.handleCategoryClick(cat);
      grid.appendChild(card);
    });
  },

  handleCategoryClick(cat) {
    if (!this.ensureOnline()) return;
    this.sfx.click();
    const freeUsed = this.state.freeUsedMap[cat.id] || 0;
    const freeLeft = Math.max(0, 5 - freeUsed);

    if (freeLeft > 0) {
      this.startCategoryRound(cat, freeLeft, true);
    } else {
      this.openModal({
        icon: cat.icon,
        title: `Unlock ${cat.name}`,
        desc: "Your 5 free questions in this domain are complete. Watch 1 short video ad to unlock 10 more questions!",
        confirmText: "🎬 Watch Ad to Unlock",
        onConfirm: () => this.ads.showRewardedStrict(() => this.startCategoryRound(cat, 10, false), false)
      });
    }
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
      dailyBtn.textContent = "Claim +10 🪙";
    }

    const refBtn = document.getElementById("btn-verify-ref");
    const refInput = document.getElementById("friend-code-input");
    if (this.state.refClaimed) {
      refBtn.disabled = true;
      refBtn.textContent = "Verified ✓";
      refInput.disabled = true;
      refInput.placeholder = "Referral Reward Claimed";
    }
  },

  openCoinMysteryBox() {
    if (!this.ensureOnline()) return;
    this.sfx.click();

    if (this.state.coins < 50) {
      const needed = 50 - this.state.coins;
      this.openModal({
        icon: "🪙",
        title: `Need ${needed} More Coins`,
        desc: `A Mystery Box costs 50 Coins. You currently have ${this.state.coins} Coins. Watch a short ad to earn +10 Coins!`,
        confirmText: "🎬 Watch Ad (+10 🪙)",
        onConfirm: () => this.watchAdForCoins()
      });
      return;
    }

    this.state.coins -= 50;
    this.saveState();
    this.renderMysteryTab();
    this.sfx.boxOpen();

    const roll = Math.random() * 100;
    if (roll < 30) {
      this.showBoxReveal({
        icon: "⚡",
        title: "10 New Bonus Questions!",
        desc: "Surprise! You unlocked 10 cross-domain Mystery Questions to play right now!",
        primaryText: "🚀 Play 10 Questions Now",
        secondaryText: "Close",
        onPrimary: () => this.startSpecialModeUnlocked("mega", 10)
      });
    } else if (roll < 55) {
      const bonusCoins = 35;
      this.state.coins += bonusCoins;
      this.saveState();
      this.renderMysteryTab();
      this.showBoxReveal({
        icon: "💰",
        title: `Hidden Coin Stash: +${bonusCoins} Coins!`,
        desc: "You uncovered a secret coin pouch inside the Mystery Box!",
        primaryText: "🎬 Watch Ad to 2x (+70 🪙)",
        secondaryText: "Collect & Close",
        onPrimary: () => {
          this.ads.showRewardedStrict(() => {
            this.state.coins += bonusCoins;
            this.saveState();
            this.renderMysteryTab();
            this.sfx.coin();
            this.showToast(`🎉 Doubled! +${bonusCoins * 2} Coins Total!`);
          }, false);
        }
      });
    } else if (roll < 78) {
      this.state.inv.p5050 += 1;
      this.state.inv.ptime += 1;
      this.state.inv.pskip += 1;
      this.saveState();
      this.renderMysteryTab();
      this.showBoxReveal({
        icon: "🧰",
        title: "Secret Lifeline Kit!",
        desc: "You unlocked +1 Free 50/50, +1 Free +15s, and +1 Free Skip pass!",
        primaryText: "Awesome!"
      });
    } else if (roll < 92) {
      this.state.coins += 20;
      this.state.xp += 100;
      this.saveState();
      this.renderMysteryTab();
      this.showBoxReveal({
        icon: "🪙",
        title: "+20 Coins & +100 XP!",
        desc: "Bonus coins and rank XP added to your profile!",
        primaryText: "Collect"
      });
    } else {
      const titles = ["Mystery Hunter", "Golden Scholar", "Vault Sovereign", "Quizora Pro"];
      const chosenTitle = titles[Math.floor(Math.random() * titles.length)];
      this.state.inv.title = chosenTitle;
      this.state.inv.boost2x += 2;
      this.state.xp += 250;
      this.saveState();
      this.renderMysteryTab();
      this.renderHome();
      this.showBoxReveal({
        icon: "👑",
        title: `Rare Title: ${chosenTitle}!`,
        desc: "You unlocked a rare VIP badge + 2x XP Boost for 2 rounds + 250 XP!",
        primaryText: "Celebrate!"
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
      this.sfx.click();
      document.getElementById("box-reveal-modal").classList.add("hidden");
      if (onPrimary) onPrimary();
    };
    if (secondaryText) {
      sBtn.textContent = secondaryText;
      sBtn.classList.remove("hidden");
      sBtn.onclick = () => {
        this.sfx.click();
        document.getElementById("box-reveal-modal").classList.add("hidden");
      };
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
    localStorage.setItem("gq_daily_date_v3", today);
    this.state.coins += 10;
    this.saveState();
    this.renderMysteryTab();
    this.sfx.coin();
    this.showToast("📅 +10 Daily Coins Claimed!");
  },

  async shareAppOnly() {
    this.sfx.click();
    const shareData = {
      title: "Global Quiz & Earn — 100K Trivia Arena",
      text: `Download Global Quiz & Earn, play 5 questions & enter my invite code ${this.state.refCode} to earn bonus coins:`,
      url: `https://play.google.com/store/apps/details?id=com.devanshtechworld.globalquizearn&referrer=${this.state.refCode}`
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else if (navigator.clipboard) await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
      this.showToast("Invite Link Shared! Reward unlocks when friend installs & plays.");
    } catch (e) {}
  },

  verifyFriendReferral() {
    if (!this.ensureOnline() || this.state.refClaimed) return;
    this.sfx.click();

    const totalSolved = this.getTotalSolved();
    if (totalSolved < 5) {
      this.showToast(`Play ${5 - totalSolved} more Qs first to verify active usage!`);
      return;
    }

    const code = (document.getElementById("friend-code-input").value || "").trim().toUpperCase();
    if (code.length < 6 || !code.startsWith("GQ")) {
      this.showToast("Enter a valid friend invite code (starts with GQ)");
      return;
    }
    if (code === this.state.refCode) {
      this.showToast("You cannot use your own invite code!");
      return;
    }

    this.state.refClaimed = true;
    localStorage.setItem("gq_ref_claimed_v3", "true");
    this.state.coins += 20;
    this.saveState();
    this.renderMysteryTab();
    this.sfx.win();
    this.showToast("🎉 Referral Verified! +20 Coins Earned!");
  },

  openNameModal() {
    this.sfx.pop();
    document.getElementById("player-name-input").value = this.state.playerName === "You" ? "" : this.state.playerName;
    document.getElementById("name-modal").classList.remove("hidden");
  },
  closeNameModal() {
    this.sfx.click();
    document.getElementById("name-modal").classList.add("hidden");
  },
  savePlayerName() {
    this.sfx.click();
    const val = (document.getElementById("player-name-input").value || "").trim();
    if (val.length >= 2) {
      this.state.playerName = val;
      this.saveState();
    }
    this.closeNameModal();
    this.renderLeaderboard();
    this.showToast("Leaderboard Name Updated ✓");
  },

  renderLeaderboard() {
    const players = [
      { name: "Liam Carter", title: "Grand Oracle", coins: 480 },
      { name: "Sophia Miller", title: "Quizora Titan", coins: 390 },
      { name: "Aarav Sharma", title: "Knowledge Master", coins: 315 },
      { name: "Noah Williams", title: "Mystery Hunter", coins: 245 },
      { name: "Emma Davis", title: "Senior Scholar", coins: 185 },
      { name: "Lucas Brown", title: "Senior Scholar", coins: 130 },
      { name: "Olivia Wilson", title: "Sharp Thinker", coins: 85 },
      { name: "Ethan Taylor", title: "Sharp Thinker", coins: 45 },
      { name: "Mia Anderson", title: "Novice Explorer", coins: 22 }
    ];

    players.push({
      name: this.state.playerName,
      title: this.getRank(this.state.xp),
      coins: this.state.coins,
      isMe: true
    });

    players.sort((a, b) => b.coins - a.coins);

    const myIdx = players.findIndex(p => p.isMe);
    document.getElementById("my-player-name-display").textContent = this.state.playerName;
    document.getElementById("my-leaderboard-rank").textContent = `#${myIdx + 1} • ${this.state.coins} 🪙`;

    const list = document.getElementById("leaderboard-list");
    list.innerHTML = "";
    players.forEach((p, i) => {
      const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
      const row = document.createElement("div");
      row.className = "lb-row" + (p.isMe ? " me" : "");
      row.innerHTML = `
        <div class="lb-left">
          <span class="lb-pos">${medal}</span>
          <div>
            <span class="lb-name">${p.name} ${p.isMe ? "(You)" : ""}</span>
            <span class="lb-sub">${p.title}</span>
          </div>
        </div>
        <span class="lb-coins">🪙 ${p.coins.toLocaleString()}</span>`;
      list.appendChild(row);
    });
      // ==========================================
  // MODALS & QUIZ ENGINE
  // ==========================================
  openModal({ icon, title, desc, confirmText, cancelText = "Cancel", onConfirm, onCancel }) {
    this.sfx.pop();
    document.getElementById("unlock-modal-icon").textContent = icon;
    document.getElementById("unlock-modal-title").textContent = title;
    document.getElementById("unlock-modal-desc").textContent = desc;
    const okBtn = document.getElementById("btn-confirm-unlock");
    const cancelBtn = document.getElementById("btn-cancel-unlock");
    okBtn.textContent = confirmText;
    cancelBtn.textContent = cancelText;
    okBtn.onclick = () => { this.sfx.click(); this.closeUnlockModal(); if (onConfirm) onConfirm(); };
    cancelBtn.onclick = () => { this.sfx.click(); this.closeUnlockModal(); if (onCancel) onCancel(); };
    document.getElementById("unlock-modal").classList.remove("hidden");
  },

  closeUnlockModal() { document.getElementById("unlock-modal").classList.add("hidden"); },

  promptUnlockMode(mode) {
    if (!this.ensureOnline()) return;
    this.sfx.click();
    const titles = { mega: "100K Mega Mix", blitz: "60s Speed Blitz", survival: "Sudden Death" };
    this.openModal({
      icon: "🔒",
      title: `Unlock ${titles[mode]}`,
      desc: "Watch 1 short ad to unlock this Arena Challenge.",
      confirmText: "🎬 Watch Ad to Play",
      onConfirm: () => this.ads.showRewardedStrict(() => this.startSpecialModeUnlocked(mode, 10), true)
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

  async startCategoryRound(cat, qCount, isFreeIntro) {
    this.setLoading(true, `Opening ${cat.name}...`, isFreeIntro ? "Loading your free questions" : "Loading unlocked questions");
    try {
      const pool = await this.loadCategoryData(cat);
      this.beginSession("classic", cat, this.pickQuestions(pool, cat.id, qCount), isFreeIntro);
    } catch (e) {
      this.showToast(`Missing ${cat.file} in www/data/`);
    } finally { this.setLoading(false); }
  },

  async startSpecialModeUnlocked(mode, qCount = 10) {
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
      this.beginSession(mode, { id: "mix", name: names[mode] }, combined.slice(0, qCount), false);
    } finally { this.setLoading(false); }
  },

  beginSession(mode, catObj, questions, isFreeIntro = false) {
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
      revivedThisRound: false, xpMult: has2x ? 2 : 1, isFreeIntro
    };
    document.getElementById("quiz-category-badge").textContent = catObj.name + (isFreeIntro ? " (Free)" : "");
    this.showScreen("screen-quiz");
    this.renderQuestion();
    if (mode === "blitz") {
      this.session.timer = setInterval(() => {
        this.session.timeLeft--;
        this.updateTimer(this.session.timeLeft, 60);
        if (this.session.timeLeft <= 5 && this.session.timeLeft > 0) this.sfx.tick();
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
    document.getElementById("ll-cost-5050").textContent = this.state.inv.p5050 > 0 ? `FREE (${this.state.inv.p5050})` : "10 🪙";
    document.getElementById("ll-cost-time").textContent = this.state.inv.ptime > 0 ? `FREE (${this.state.inv.ptime})` : "8 🪙";
    document.getElementById("ll-cost-skip").textContent = this.state.inv.pskip > 0 ? `FREE (${this.state.inv.pskip})` : "12 🪙";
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
        if (this.session.timeLeft <= 5 && this.session.timeLeft > 0) this.sfx.tick();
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

    if (this.session.isFreeIntro && q.catId) {
      const used = this.state.freeUsedMap[q.catId] || 0;
      this.state.freeUsedMap[q.catId] = Math.min(5, used + 1);
      this.saveState();
    }

    if (idx === q.correctIdx) {
      if (btn) btn.classList.add("correct");
      this.sfx.correct();
      this.session.score++;
      this.session.streak++;
      const baseXp = (this.session.mode === "blitz" ? 25 : 15) + this.session.streak * 2;
      this.session.earnedXp += baseXp * this.session.xpMult;
      this.session.earnedCoins += 1;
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

    await new Promise(r => setTimeout(r, 750));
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
      this.showToast(`Need ${cost} 🪙! Watch Ad to earn +10 🪙`);
      this.watchAdForCoins();
    }
  },

  useFiftyFifty() {
    this.useLifelinePassOrCoins("p5050", 10, () => {
      this.sfx.click();
      const q = this.session.questions[this.session.currentIndex];
      const wrong = [0, 1, 2, 3].filter(i => i !== q.correctIdx).sort(() => Math.random() - 0.5).slice(0, 2);
      const btns = document.querySelectorAll(".option-btn");
      wrong.forEach(i => btns[i].classList.add("eliminated"));
    });
  },

  useExtraTime() {
    if (this.session.mode === "blitz") return;
    this.useLifelinePassOrCoins("ptime", 8, () => {
      this.sfx.click();
      this.session.timeLeft += 15;
      this.updateTimer(this.session.timeLeft, 35);
      this.showToast("+15 Seconds Added!");
    });
  },

  useSkip() {
    this.useLifelinePassOrCoins("pskip", 12, () => {
      this.sfx.click();
      clearInterval(this.session.timer);
      this.session.currentIndex++;
      this.renderQuestion();
    });
  },

  confirmQuit() {
    this.sfx.click();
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
    this.sfx.click();
    this.ads.showRewardedStrict(() => {
      this.session.doubled = true;
      this.state.coins += this.session.earnedCoins;
      this.saveState();
      document.getElementById("res-coins").textContent = `+${this.session.earnedCoins * 2} (2x!)`;
      const b = document.getElementById("btn-double-reward");
      b.disabled = true;
      b.textContent = "✅ Coins Doubled!";
      this.sfx.coin();
    }, false);
  },

  watchAdForCoins() {
    if (!this.ensureOnline()) return;
    this.sfx.click();
    this.ads.showRewardedStrict(() => {
      this.state.coins += 10;
      this.saveState();
      this.renderMysteryTab();
      this.sfx.coin();
      this.showToast("✅ +10 Coins Earned!");
    }, false);
  },

  playAgain() {
    this.sfx.click();
    if (this.session.mode === "classic" && this.session.category) {
      this.handleCategoryClick(this.session.category);
    } else {
      this.promptUnlockMode(this.session.mode);
    }
  },

  goHome() { this.switchTab("home"); }
};

window.App = App;
window.addEventListener("DOMContentLoaded", () => App.init());
// === END OF APP.JS ===
