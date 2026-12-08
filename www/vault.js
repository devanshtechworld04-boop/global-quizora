Object.assign(window.App, {
  renderMysteryTab() {
    document.getElementById("coin-count").textContent = this.state.coins.toLocaleString();
    document.getElementById("inv-5050").textContent = this.state.inv.p5050;
    document.getElementById("inv-time").textContent = this.state.inv.ptime;
    document.getElementById("inv-skip").textContent = this.state.inv.pskip;
    document.getElementById("inv-2xxp").textContent = this.state.inv.boost2x + " Rounds";
    document.getElementById("inv-title").textContent = this.state.inv.title;
    document.getElementById("user-ref-code").textContent = this.state.refCode;

    const today = new Date().toDateString();
    const dBtn = document.getElementById("btn-daily-claim");
    if (this.state.dailyDate === today) { dBtn.disabled = true; dBtn.textContent = "Claimed ✓"; }
    else { dBtn.disabled = false; dBtn.textContent = "Claim +10 🪙"; }

    const rBtn = document.getElementById("btn-verify-ref");
    const rInp = document.getElementById("friend-code-input");
    if (this.state.refClaimed) {
      rBtn.disabled = true; rBtn.textContent = "Verified ✓";
      rInp.disabled = true; rInp.placeholder = "Referral Reward Claimed";
    }
  },

  openCoinMysteryBox() {
    if (!this.ensureOnline()) return;
    this.sfx.click();
    if (this.state.coins < 50) {
      this.openModal({
        icon: "🪙", title: `Need ${50 - this.state.coins} More Coins`,
        desc: `Mystery Box costs 50 Coins. Watch a short ad to earn +10 Coins!`,
        confirmText: "🎬 Watch Ad (+10 🪙)", onConfirm: () => this.watchAdForCoins()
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
        icon: "⚡", title: "10 New Bonus Questions!",
        desc: "Surprise! You unlocked 10 cross-domain Mystery Questions to play now!",
        primaryText: "🚀 Play 10 Questions Now", secondaryText: "Close",
        onPrimary: () => this.startSpecialModeUnlocked("mega", 10)
      });
    } else if (roll < 55) {
      this.state.coins += 35;
      this.saveState();
      this.renderMysteryTab();
      this.showBoxReveal({
        icon: "💰", title: "Hidden Coin Stash: +35 Coins!",
        desc: "You uncovered a secret coin pouch inside the Mystery Box!",
        primaryText: "🎬 Watch Ad to 2x (+70 🪙)", secondaryText: "Collect & Close",
        onPrimary: () => this.ads.showRewardedStrict(() => {
          this.state.coins += 35; this.saveState(); this.renderMysteryTab();
          this.sfx.coin(); this.showToast("🎉 Doubled! +70 Coins Total!");
        }, false)
      });
    } else if (roll < 78) {
      this.state.inv.p5050++; this.state.inv.ptime++; this.state.inv.pskip++;
      this.saveState(); this.renderMysteryTab();
      this.showBoxReveal({ icon: "🧰", title: "Secret Lifeline Kit!", desc: "+1 Free 50/50, +1 Free +15s, and +1 Free Skip pass unlocked!", primaryText: "Awesome!" });
    } else if (roll < 92) {
      this.state.coins += 20; this.state.xp += 100;
      this.saveState(); this.renderMysteryTab();
      this.showBoxReveal({ icon: "🪙", title: "+20 Coins & +100 XP!", desc: "Bonus coins and rank XP added!", primaryText: "Collect" });
    } else {
      const titles = ["Mystery Hunter", "Golden Scholar", "Vault Sovereign", "Quizora Pro"];
      this.state.inv.title = titles[Math.floor(Math.random() * titles.length)];
      this.state.inv.boost2x += 2; this.state.xp += 250;
      this.saveState(); this.renderMysteryTab(); this.renderHome();
      this.showBoxReveal({ icon: "👑", title: `Rare Title: ${this.state.inv.title}!`, desc: "Unlocked VIP badge + 2x XP Boost for 2 rounds + 250 XP!", primaryText: "Celebrate!" });
    }
  },

  showBoxReveal({ icon, title, desc, primaryText, secondaryText, onPrimary }) {
    document.getElementById("box-reward-icon").textContent = icon;
    document.getElementById("box-reward-title").textContent = title;
    document.getElementById("box-reward-desc").textContent = desc;
    const pBtn = document.getElementById("btn-box-primary-action");
    const sBtn = document.getElementById("btn-box-secondary-action");
    pBtn.textContent = primaryText;
    pBtn.onclick = () => { this.sfx.click(); document.getElementById("box-reveal-modal").classList.add("hidden"); if (onPrimary) onPrimary(); };
    if (secondaryText) {
      sBtn.textContent = secondaryText; sBtn.classList.remove("hidden");
      sBtn.onclick = () => { this.sfx.click(); document.getElementById("box-reveal-modal").classList.add("hidden"); };
    } else sBtn.classList.add("hidden");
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
    const data = {
      title: "Global Quiz & Earn",
      text: `Download Global Quiz & Earn, play 5 questions & enter my invite code ${this.state.refCode}:`,
      url: `https://play.google.com/store/apps/details?id=com.devanshtechworld.globalquizearn&referrer=${this.state.refCode}`
    };
    try {
      if (navigator.share) await navigator.share(data);
      else if (navigator.clipboard) await navigator.clipboard.writeText(`${data.text} ${data.url}`);
      this.showToast("Invite Link Shared! Reward unlocks when friend installs & plays.");
    } catch (e) {}
  },

  verifyFriendReferral() {
    if (!this.ensureOnline() || this.state.refClaimed) return;
    this.sfx.click();
    const solved = this.getTotalSolved();
    if (solved < 5) { this.showToast(`Play ${5 - solved} more Qs first to verify usage!`); return; }
    const code = (document.getElementById("friend-code-input").value || "").trim().toUpperCase();
    if (code.length < 6 || !code.startsWith("GQ")) { this.showToast("Enter valid code starting with GQ"); return; }
    if (code === this.state.refCode) { this.showToast("Cannot use your own code!"); return; }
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
  closeNameModal() { this.sfx.click(); document.getElementById("name-modal").classList.add("hidden"); },
  savePlayerName() {
    this.sfx.click();
    const v = (document.getElementById("player-name-input").value || "").trim();
    if (v.length >= 2) { this.state.playerName = v; this.saveState(); }
    this.closeNameModal();
    this.renderLeaderboard();
    this.showToast("Name Updated ✓");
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
    players.push({ name: this.state.playerName, title: this.getRank(this.state.xp), coins: this.state.coins, isMe: true });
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
      row.innerHTML = `<div class="lb-left"><span class="lb-pos">${medal}</span><div><span class="lb-name">${p.name} ${p.isMe ? "(You)" : ""}</span><span class="lb-sub">${p.title}</span></div></div><span class="lb-coins">🪙 ${p.coins.toLocaleString()}</span>`;
      list.appendChild(row);
    });
  }
});

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", () => window.App.init());
} else {
  window.App.init();
}
