window.AD_CONFIG = {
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

window.CATEGORIES = [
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
  coin() { this.playTone(988, "sine", 0.1, 0, 0.18); this.playTone(1318, "sine", 0.22, 0.08, 0.18); }
  boxOpen() { [392, 494, 587, 784, 1046].forEach((f, i) => this.playTone(f, "triangle", 0.18, i * 0.09, 0.2)); }
  correct() { this.playTone(587, "triangle", 0.11, 0, 0.18); this.playTone(880, "triangle", 0.2, 0.09, 0.18); }
  wrong() { this.playTone(230, "sawtooth", 0.16, 0, 0.16); this.playTone(170, "sawtooth", 0.24, 0.13, 0.16); }
  win() { [523, 659, 784, 1046].forEach((f, i) => this.playTone(f, "triangle", 0.2, i * 0.1, 0.18)); }
}
window.SFX = new SoundFX();
