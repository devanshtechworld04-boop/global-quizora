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
    const cfg = window.AD_CONFIG;
    try {
      const cap = window.Capacitor;
      if (cap && cap.Plugins && cap.Plugins.AdMob) {
        this.admob = cap.Plugins.AdMob;
        try {
          if (typeof this.admob.requestConsentInfo === "function") {
            const c = await this.admob.requestConsentInfo();
            if (c && c.isConsentFormAvailable && c.status === "REQUIRED") await this.admob.showConsentForm();
          }
        } catch (ce) {}

        this.admob.addListener("bannerAdLoaded", () => {
          this.setStatus("AdMob: Live Ads Active ✓");
          const s = document.getElementById("ad-banner-placeholder");
          if (s) s.innerHTML = "";
        });
        this.admob.addListener("interstitialAdLoaded", () => { this.interstitialReady = true; });
        this.admob.addListener("onRewardedVideoAdLoaded", () => { this.rewardedReady = true; });

        await this.admob.initialize({ initializeForTesting: cfg.isTesting });
        await this.admob.showBanner({ adId: cfg.bannerId, adSize: "ADAPTIVE_BANNER", position: "BOTTOM_CENTER", isTesting: cfg.isTesting });
        this.preloadInterstitial();
        this.preloadRewarded();
        this.preloadAppOpen();
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") this.maybeShowAppOpen();
        });
      } else {
        this.setStatus("Global Quiz & Earn ✓");
      }
    } catch (e) { this.setStatus("AdMob: Ready"); }
  }
  async preloadAppOpen() {
    if (!this.admob || !navigator.onLine || typeof this.admob.loadAppOpen !== "function") return;
    try { await this.admob.loadAppOpen({ adId: window.AD_CONFIG.appOpenId }); } catch (e) {}
  }
  async maybeShowAppOpen() {
    const cfg = window.AD_CONFIG;
    if (!this.admob || !navigator.onLine || typeof this.admob.showAppOpen !== "function") return;
    const now = Date.now();
    if (now - this.lastAppOpenTime < cfg.minAppOpenGapMs || now - this.lastFullscreenTime < cfg.minInterstitialGapMs) return;
    try {
      const chk = typeof this.admob.isAppOpenLoaded === "function" ? await this.admob.isAppOpenLoaded({ adId: cfg.appOpenId }) : { value: true };
      if (chk && chk.value) {
        this.lastAppOpenTime = now;
        this.lastFullscreenTime = now;
        await this.admob.showAppOpen({ adId: cfg.appOpenId });
        this.preloadAppOpen();
      }
    } catch (e) { this.preloadAppOpen(); }
  }
  async preloadInterstitial() {
    if (!this.admob || !navigator.onLine) return;
    try {
      await this.admob.prepareInterstitial({ adId: window.AD_CONFIG.interstitialId, isTesting: window.AD_CONFIG.isTesting });
      this.interstitialReady = true;
    } catch (e) { this.interstitialReady = false; }
  }
  async preloadRewarded() {
    if (!this.admob || !navigator.onLine) return;
    try {
      await this.admob.prepareRewardVideoAd({ adId: window.AD_CONFIG.rewardedId, isTesting: window.AD_CONFIG.isTesting });
      this.rewardedReady = true;
    } catch (e) { this.rewardedReady = false; }
  }
  async showInterstitialSafe() {
    const cfg = window.AD_CONFIG;
    if (!this.admob || !navigator.onLine || Date.now() - this.lastFullscreenTime < cfg.minInterstitialGapMs) return;
    try {
      if (!this.interstitialReady) { await this.preloadInterstitial(); return; }
      this.interstitialReady = false;
      this.lastFullscreenTime = Date.now();
      await this.admob.showInterstitial();
      this.preloadInterstitial();
    } catch (e) { this.preloadInterstitial(); }
  }
  async onOptionPressed() {
    this.optionPressCount++;
    if (this.optionPressCount % window.AD_CONFIG.optionsPerInterstitial === 0) await this.showInterstitialSafe();
  }
  async showRewardedStrict(onUnlocked, preferRI = false) {
    const cfg = window.AD_CONFIG;
    if (!App.ensureOnline()) return;
    if (!this.admob) {
      if (!window.Capacitor) onUnlocked();
      else App.showToast("Preparing Ad... Tap again in 2s!");
      return;
    }
    App.setLoading(true, "Loading Video Ad...", "Watch full ad to unlock");
    try {
      let earned = false;
      if (preferRI && typeof this.admob.prepareRewardInterstitialAd === "function") {
        try {
          await this.admob.prepareRewardInterstitialAd({ adId: cfg.rewardedInterstitialId, isTesting: cfg.isTesting });
          App.setLoading(false);
          earned = !!(await this.admob.showRewardInterstitialAd());
        } catch (err) {
          await this.admob.prepareRewardVideoAd({ adId: cfg.rewardedId, isTesting: cfg.isTesting });
          App.setLoading(false);
          earned = !!(await this.admob.showRewardVideoAd());
        }
      } else {
        if (!this.rewardedReady) await this.admob.prepareRewardVideoAd({ adId: cfg.rewardedId, isTesting: cfg.isTesting });
        this.rewardedReady = false;
        App.setLoading(false);
        earned = !!(await this.admob.showRewardVideoAd());
        this.preloadRewarded();
      }
      if (earned) { this.lastFullscreenTime = Date.now(); onUnlocked(); }
      else { App.showToast("⚠️ Watch full ad to unlock!"); this.preloadRewarded(); }
    } catch (e) {
      App.setLoading(false);
      this.preloadRewarded();
      App.showToast("⚠️ Ad loading... Check Data & tap again!");
    }
  }
}
window.AdManager = AdManager;
