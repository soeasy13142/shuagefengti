/**
 * utils/nav-theme 单元测试
 *
 * 验证导航栏/状态栏主题兜底逻辑：
 * - NAV 颜色映射符合规范（仅允许 #000000 / #ffffff 作为 frontColor）
 * - currentTheme 优先 getAppBaseInfo，退化 getSystemInfoSync，未知默认 light
 * - apply 按主题调 setNavigationBarColor
 * - wx API 缺失/异常时静默降级不抛错
 * - navThemeBehavior 在页面 show 时调用 apply
 */

const initialWx = global.wx;

function installWxWithTheme(theme, fallbackTheme) {
  global.wx = Object.assign({}, initialWx, {
    getAppBaseInfo: () => ({ theme: theme }),
    getSystemInfoSync: () => ({ theme: fallbackTheme === undefined ? theme : fallbackTheme }),
    setNavigationBarColor: (opts) => { global.__setNavCalls.push(opts); }
  });
}

describe('nav-theme', () => {
  let navTheme;
  let setNavCalls;

  beforeEach(() => {
    setNavCalls = [];
    global.__setNavCalls = setNavCalls;
    // Behavior 占位：微信小程序全局构造器，此处直接返回定义
    global.Behavior = (def) => def;
    installWxWithTheme(null, 'light');
    jest.resetModules();
    navTheme = require('../../utils/nav-theme');
  });

  afterEach(() => {
    global.wx = initialWx;
    delete global.Behavior;
    delete global.__setNavCalls;
    jest.resetModules();
  });

  test('NAV 映射颜色符合规范', () => {
    expect(navTheme.NAV.light).toEqual({ frontColor: '#000000', backgroundColor: '#faf9f5' });
    expect(navTheme.NAV.dark).toEqual({ frontColor: '#ffffff', backgroundColor: '#161513' });
    // WeChat 仅允许 #000000 / #ffffff 两种 frontColor
    expect(['#000000', '#ffffff']).toContain(navTheme.NAV.light.frontColor);
    expect(['#000000', '#ffffff']).toContain(navTheme.NAV.dark.frontColor);
  });

  test('currentTheme 优先读取 getAppBaseInfo().theme', () => {
    installWxWithTheme('dark', 'light');
    expect(navTheme.currentTheme()).toBe('dark');
  });

  test('currentTheme 回退 getSystemInfoSync().theme', () => {
    installWxWithTheme(null, 'dark');
    expect(navTheme.currentTheme()).toBe('dark');
  });

  test('currentTheme 未知主题默认 light', () => {
    installWxWithTheme(null, null);
    expect(navTheme.currentTheme()).toBe('light');
  });

  test('apply 深色使用深色配色', () => {
    installWxWithTheme('dark', 'dark');
    navTheme.apply();
    expect(setNavCalls).toHaveLength(1);
    expect(setNavCalls[0].frontColor).toBe('#ffffff');
    expect(setNavCalls[0].backgroundColor).toBe('#161513');
    expect(setNavCalls[0].animation).toEqual({ duration: 0, timingFunc: 'linear' });
  });

  test('apply 浅色使用浅色配色', () => {
    installWxWithTheme('light', 'light');
    navTheme.apply();
    expect(setNavCalls).toHaveLength(1);
    expect(setNavCalls[0].frontColor).toBe('#000000');
    expect(setNavCalls[0].backgroundColor).toBe('#faf9f5');
  });

  test('wx API 缺失/异常时 apply 与 currentTheme 均不抛错', () => {
    global.wx = Object.assign({}, initialWx, {
      getAppBaseInfo: undefined,
      getSystemInfoSync: undefined,
      setNavigationBarColor: undefined
    });
    expect(() => navTheme.apply()).not.toThrow();
    expect(() => navTheme.currentTheme()).not.toThrow();
    expect(navTheme.currentTheme()).toBe('light');
  });

  test('navThemeBehavior 提供 pageLifetimes.show 并在显示时调用 apply', () => {
    expect(navTheme.navThemeBehavior).toHaveProperty('pageLifetimes.show');
    installWxWithTheme('dark', 'dark');
    navTheme.navThemeBehavior.pageLifetimes.show();
    expect(setNavCalls).toHaveLength(1);
    expect(setNavCalls[0].frontColor).toBe('#ffffff');
    expect(typeof setNavCalls[0].fail).toBe('function');
  });

  test('apply 支持显式传入 themeOverride 优先于系统信息', () => {
    installWxWithTheme('light', 'light');
    navTheme.apply('dark');
    expect(setNavCalls).toHaveLength(1);
    expect(setNavCalls[0].frontColor).toBe('#ffffff');
    expect(setNavCalls[0].backgroundColor).toBe('#161513');
  });

  test('页面栈为空时 apply 跳过调用避免 onLaunch 报错', () => {
    const prevGetCurrentPages = global.getCurrentPages;
    global.getCurrentPages = () => [];
    try {
      installWxWithTheme('dark', 'dark');
      navTheme.apply();
      expect(setNavCalls).toHaveLength(0);
    } finally {
      if (prevGetCurrentPages === undefined) {
        delete global.getCurrentPages;
      } else {
        global.getCurrentPages = prevGetCurrentPages;
      }
    }
  });
});
