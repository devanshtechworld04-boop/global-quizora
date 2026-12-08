const App = {
  sfx: window.SFX,
  ads: new window.AdManager(),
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
    const snd = document.getElementById("sound-toggle-btn");
    if (snd) {
      snd.textContent = this.sfx.muted ? "🔇" : "🔊";
      snd.onclick = () => {
        this.sfx.muted = !this.sfx.muted;
        localStorage.setItem("gq_muted", this.sfx.muted);
        snd.textContent = this.sfx.muted ? "🔇" : "🔊";
        if (!this.sfx.muted) this.sfx.click();
      };
    }
  },

  ensureOnline() {
    const online = navigator.onLine;
    const el = document.getElementById("offline-lock-overlay");
    if (el) el.classList.toggle("hidden", online);
    if (!online) clearInterval(this.session.timer);
    return online;
  },

  checkConnectionManual() {
    this.sfx.click();
    if (this.ensureOnline()) { this.showToast("Internet Connected ✓"); this.ads.init(); }
    else this.showToast("Still Offline! Turn ON Mobile Data");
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
    window.CATEGORIES.forEach(c => total += (this.state.solvedMap[c.id] || []).length);
    return total;
  },

  switchTab(tab) {
    this.sfx.tab();
    clearInterval(this.session.timer);
    document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
    const nb = document.getElementById("nav-" + tab);
    if (nb) nb.classList.add("active");
    document.getElementById("bottom-nav").classList.remove("hidden");
    if (tab === "home") { this.renderHome(); this.showScreen("screen-home"); }
    else if (tab === "box") { this.renderMysteryTab(); this.showScreen("screen-box"); }
    else if (tab === "ranks") { this.renderLeaderboard(); this.showScreen("screen-ranks"); }
  },

  renderHome() {
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
    document.getElementById("xp-total").textContent = this.state.xp.toLocaleString();
    document.getElementById("user-rank-label").textContent = "Rank: " + this.getRank(this.state.xp);
    const total = this.getTotalSolved();
    document.getElementById("total-solved-count").textContent = total.toLocaleString();
    document.getElementById("global-progress-fill").style.width = Math.min(100, (total / 100000) * 100).toFixed(2) + "%";

    const grid = document.getElementById("categories-grid");
    grid.innerHTML = "";
    window.CATEGORIES.forEach(cat => {
      const solved = (this.state.solvedMap[cat.id] || []).length;
      const freeLeft = Math.max(0, 5 - (this.state.freeUsedMap[cat.id] || 0));
      const card = document.createElement("button");
      card.className = "cat-card";
      card.innerHTML = `
        <div class="cat-card-top"><span class="cat-emoji">${cat.icon}</span>${freeLeft > 0 ? `<span class="cat-free-tag">🎁 ${freeLeft} FREE</span>` : `<span class="cat-lock-tag">🔒 AD</span>`}</div>
        <div class="cat-title">${cat.name}</div>
        ${freeLeft > 0 ? `<div class="cat-hint-free">Play ${freeLeft} Free Qs Now</div>` : `<div class="cat-hint-ad">Watch Ad to Unlock</div>`}
        <div><div class="cat-progress-text">${solved.toLocaleString()} / 10,000</div><div class="mini-bar"><div class="mini-bar-fill" style="width:${Math.min(100, (solved / 10000) * 100)}%"></div></div></div>`;
      card.onclick = () => this.handleCategoryClick(cat);
      grid.appendChild(card);
    });
  },

  handleCategoryClick(cat) {
    if (!this.ensureOnline()) return;
    this.sfx.click();
    const freeLeft = Math.max(0, 5 - (this.state.freeUsedMap[cat.id] || 0));
    if (freeLeft > 0) this.startCategoryRound(cat, freeLeft, true);
    else {
      this.openModal({
        icon: cat.icon, title: `Unlock ${cat.name}`,
        desc: "Your 5 free questions are complete. Watch 1 short ad to unlock 10 more questions!",
        confirmText: "🎬 Watch Ad to Unlock",
        onConfirm: () => this.ads.showRewardedStrict(() => this.startCategoryRound(cat, 10, false), false)
      });
    }
  },

  openModal({ icon, title, desc, confirmText, cancelText = "Cancel", onConfirm, onCancel }) {
    this.sfx.pop();
    document.getElementById("unlock-modal-icon").textContent = icon;
    document.getElementById("unlock-modal-title").textContent = title;
    document.getElementById("unlock-modal-desc").textContent = desc;
    const ok = document.getElementById("btn-confirm-unlock");
    const no = document.getElementById("btn-cancel-unlock");
    ok.textContent = confirmText; no.textContent = cancelText;
    ok.onclick = () => { this.sfx.click(); this.closeUnlockModal(); if (onConfirm) onConfirm(); };
    no.onclick = () => { this.sfx.click(); this.closeUnlockModal(); if (onCancel) onCancel(); };
    document.getElementById("unlock-modal").classList.remove("hidden");
  },

  closeUnlockModal() { document.getElementById("unlock-modal").classList.add("hidden"); },

  promptUnlockMode(mode) {
    if (!this.ensureOnline()) return;
    this.sfx.click();
    const t = { mega: "100K Mega Mix", blitz: "60s Speed Blitz", survival: "Sudden Death" };
    this.openModal({
      icon: "🔒", title: `Unlock ${t[mode]}`, desc: "Watch 1 short ad to unlock this Arena Challenge.",
      confirmText: "🎬 Watch Ad to Play",
      onConfirm: () => this.ads.showRewardedStrict(() => this.startSpecialModeUnlocked(mode, 10), true)
    });
  },

  showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");
    window.scrollTo(0, 0);
  },

  setLoading(show, title = "Loading...", sub = "Please wait") {
    document.getElementById("loading-title").textContent = title;
    document.getElementById("loading-subtitle").textContent = sub;
    document.getElementById("loading-overlay").classList.toggle("hidden", !show);
  },

  sanitize(raw, catId) {
    const list = Array.isArray(raw) ? raw : (raw && (raw.questions || raw.data)) || [];
    const map = { A: 0, B: 1, C: 2, D: 3 };
    return list.filter(x => x && typeof x.q === "string" && Array.isArray(x.o) && x.o.length === 4).map((item, i) => {
      let idx = 0;
      if (item.ans && map[String(item.ans).trim().toUpperCase()] !== undefined) idx = map[String(item.ans).trim().toUpperCase()];
      else if (item.a !== undefined) {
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

  async startCategoryRound(cat, qCount, isFree) {
    this.setLoading(true, `Opening ${cat.name}...`, isFree ? "Loading free questions" : "Loading unlocked questions");
    try {
      const pool = await this.loadCategoryData(cat);
      this.beginSession("classic", cat, this.pickQuestions(pool, cat.id, qCount), isFree);
    } catch (e) { this.showToast(`Missing ${cat.file} in www/data/`); }
    finally { this.setLoading(false); }
  },

  async startSpecialModeUnlocked(mode, qCount = 10) {
    this.setLoading(true, "Preparing Arena...", "Loading questions");
    try {
      const results = await Promise.allSettled(window.CATEGORIES.map(c => this.loadCategoryData(c)));
      let combined = [];
      results.forEach((res, i) => {
        if (res.status === "fulfilled") combined.push(...this.pickQuestions(res.value, window.CATEGORIES[i].id, 10));
      });
      if (combined.length === 0) { this.showToast("No JSON files found!"); return; }
      combined.sort(() => Math.random() - 0.5);
      const names = { mega: "100K Mystery Mix", blitz: "60s Speed Blitz", survival: "Sudden Death" };
      this.beginSession(mode, { id: "mix", name: names[mode] }, combined.slice(0, qCount), false);
    } finally { this.setLoading(false); }
  },

  beginSession(mode, catObj, questions, isFree = false) {
    clearInterval(this.session.timer);
    document.getElementById("bottom-nav").classList.add("hidden");
    const has2x = this.state.inv.boost2x > 0;
    if (has2x) { this.state.inv.boost2x--; this.saveState(); this.showToast("🔥 2x XP Boost Active!"); }
    this.session = {
      mode, category: catObj, questions, currentIndex: 0, score: 0, streak: 0,
      earnedCoins: 0, earnedXp: 0, timer: null, timeLeft: mode === "blitz" ? 60 : 20,
      answered: false, doubled: false, revivedThisRound: false, xpMult: has2x ? 2 : 1, isFreeIntro: isFree
    };
    document.getElementById("quiz-category-badge").textContent = catObj.name + (isFree ? " (Free)" : "");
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

  renderQuestion() {
    if (!this.ensureOnline()) return;
    const q = this.session.questions[this.session.currentIndex];
    if (!q) { this.finishSession(); return; }
    this.session.answered = false;
    document.getElementById("ll-cost-5050").textContent = this.state.inv.p5050 > 0 ? `FREE (${this.state.inv.p5050})` : "10 🪙";
    document.getElementById("ll-cost-time").textContent = this.state.inv.ptime > 0 ? `FREE (${this.state.inv.ptime})` : "8 🪙";
    document.getElementById("ll-cost-skip").textContent = this.state.inv.pskip > 0 ? `FREE (${this.state.inv.pskip})` : "12 🪙";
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
      this.state.freeUsedMap[q.catId] = Math.min(5, (this.state.freeUsedMap[q.catId] || 0) + 1);
      this.saveState();
    }

    if (idx === q.correctIdx) {
      if (btn) btn.classList.add("correct");
      this.sfx.correct();
      this.session.score++;
      this.session.streak++;
      this.session.earnedXp += ((this.session.mode === "blitz" ? 25 : 15) + this.session.streak * 2) * this.session.xpMult;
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
            icon: "💖", title: "Second Chance Revive!", desc: "Watch 1 short video ad to continue your Sudden Death streak!",
            confirmText: "🎬 Watch Ad to Revive", cancelText: "End Run",
            onConfirm: () => this.ads.showRewardedStrict(() => {
              this.session.revivedThisRound = true; this.session.currentIndex++; this.renderQuestion();
            }, false),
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

  usePass(key, cost, fn) {
    if (!this.ensureOnline() || this.session.answered) return;
    if (this.state.inv[key] > 0) { this.state.inv[key]--; this.saveState(); fn(); return; }
    if (this.state.coins >= cost) { this.state.coins -= cost; this.saveState(); fn(); }
    else { this.showToast(`Need ${cost} 🪙! Watch Ad (+10 🪙)`); this.watchAdForCoins(); }
  },
  useFiftyFifty() {
    this.usePass("p5050", 10, () => {
      this.sfx.click();
      const q = this.session.questions[this.session.currentIndex];
      const wrong = [0, 1, 2, 3].filter(i => i !== q.correctIdx).sort(() => Math.random() - 0.5).slice(0, 2);
      const btns = document.querySelectorAll(".option-btn");
      wrong.forEach(i => btns[i].classList.add("eliminated"));
    });
  },
  useExtraTime() {
    if (this.session.mode === "blitz") return;
    this.usePass("ptime", 8, () => { this.sfx.click(); this.session.timeLeft += 15; this.updateTimer(this.session.timeLeft, 35); this.showToast("+15s Added!"); });
  },
  useSkip() {
    this.usePass("pskip", 12, () => { this.sfx.click(); clearInterval(this.session.timer); this.session.currentIndex++; this.renderQuestion(); });
  },
  confirmQuit() { this.sfx.click(); clearInterval(this.session.timer); this.goHome(); },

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
      b.disabled = true; b.textContent = "✅ Coins Doubled!";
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
    if (this.session.mode === "classic" && this.session.category) this.handleCategoryClick(this.session.category);
    else this.promptUnlockMode(this.session.mode);
  },
  goHome() { this.switchTab("home"); }
};
window.App = App; 
