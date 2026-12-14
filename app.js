const { apply } = require('./utils/nav-theme');

App({
  onLaunch() {
    wx.onError && wx.onError(function(msg) {
      console.error('[global] uncaught error:', msg);
    });
    wx.onUnhandledRejection && wx.onUnhandledRejection(function(reason) {
      console.error('[global] unhandled rejection:', reason);
    });

    // 强制导航栏/状态栏跟随深色模式（theme.json 在模拟器不生效的兜底）
    apply();
    try {
      wx.onThemeChange && wx.onThemeChange(function(res) {
        apply(res && res.theme);
      });
    } catch (e) {
      // 旧基础库无 onThemeChange 时静默降级
    }
  },
  globalData: {}
});
