// utils/nav-theme.js
// 强制导航栏/状态栏跟随深色模式（theme.json 在模拟器不生效的兜底）。
// 真机可依赖 theme.json 主机制；这里用 JS 显式调 setNavigationBarColor 兜底。

const NAV = {
  light: { frontColor: '#000000', backgroundColor: '#faf9f5' },
  dark: { frontColor: '#ffffff', backgroundColor: '#131313' }
};

// 获取当前主题：优先 getAppBaseInfo（新版基础库），退化到 getSystemInfoSync，未知时默认 light。
function currentTheme() {
  try {
    return (wx.getAppBaseInfo ? wx.getAppBaseInfo().theme : null) || wx.getSystemInfoSync().theme || 'light';
  } catch (e) {
    return 'light';
  }
}

// 按当前主题强制设置导航栏颜色；未知主题默认浅色。
function apply(themeOverride) {
  try {
    if (typeof getCurrentPages === 'function' && getCurrentPages().length === 0) {
      return;
    }
    const theme = (themeOverride && NAV[themeOverride]) ? themeOverride : currentTheme();
    const colors = NAV[theme] || NAV.light;
    wx.setNavigationBarColor({
      frontColor: colors.frontColor,
      backgroundColor: colors.backgroundColor,
      animation: { duration: 0, timingFunc: 'linear' },
      fail() {}
    });
  } catch (e) {
    // 静默降级：不支持时忽略
  }
}

// 页面显示时重新 apply，兜底 onThemeChange 漏提醒 / 页面切换等场景。
const navThemeBehavior = Behavior({
  pageLifetimes: {
    show() {
      apply();
    }
  }
});

module.exports = { apply, navThemeBehavior, currentTheme, NAV };
