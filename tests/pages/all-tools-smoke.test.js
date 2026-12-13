/**
 * L2 统一参数化契约烟雾测试
 *
 * 自动遍历 utils/tool-data.js 全部 CS 教学工具：
 * 1. 验证 Page() 注册、data 结构与 navThemeBehavior 挂载
 * 2. 验证 onLoad → onReady → onShow → onUnload 全生命周期无异常抛出
 * 3. 验证 onUnload 后无残留定时器泄漏
 */

const path = require('path');
const { TOOLS } = require('../../utils/tool-data');

const ROOT = path.resolve(__dirname, '../..');

function createCanvasMock() {
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === 'then') return undefined;
        return jest.fn();
      }
    }
  );
}

function applySetData(data, patch) {
  for (const [key, value] of Object.entries(patch || {})) {
    if (!key.includes('.') && !key.includes('[')) {
      data[key] = value;
      continue;
    }
    const parts = key.replace(/\[(\d+)\]/g, '.$1').split('.');
    let cursor = data;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (cursor[part] == null || typeof cursor[part] !== 'object') {
        cursor[part] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      }
      cursor = cursor[part];
    }
    cursor[parts[parts.length - 1]] = value;
  }
}

function createPageInstance(config) {
  const instance = Object.create(config);
  instance.data = JSON.parse(JSON.stringify(config.data || {}));
  instance.setData = function (patch, cb) {
    applySetData(this.data, patch);
    if (typeof cb === 'function') cb();
  };
  instance.selectComponent = jest.fn(() => null);
  instance.createSelectorQuery = jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    selectAll: jest.fn().mockReturnThis(),
    boundingClientRect: jest.fn().mockReturnThis(),
    exec: jest.fn((cb) => cb && cb([]))
  }));
  return instance;
}

describe('All CS tools contract smoke suite', () => {
  const originalPage = global.Page;
  const originalBehavior = global.Behavior;
  const originalWx = global.wx;

  beforeEach(() => {
    jest.useFakeTimers();
    global.__clearMockStorage();
    global.Behavior = (def) => def;
    global.wx = Object.assign({}, originalWx, {
      getSystemInfoSync: () => ({ windowWidth: 375, windowHeight: 667, pixelRatio: 2, theme: 'light' }),
      getAppBaseInfo: () => ({ theme: 'light' }),
      setNavigationBarColor: jest.fn(),
      setClipboardData: jest.fn(),
      createCanvasContext: jest.fn(() => createCanvasMock()),
      showLoading: jest.fn(),
      hideLoading: jest.fn()
    });
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    global.Page = originalPage;
    global.Behavior = originalBehavior;
    global.wx = originalWx;
  });

  test('tool-data.js registers at least 25 CS tools', () => {
    expect(TOOLS.length).toBeGreaterThanOrEqual(25);
  });

  describe.each(TOOLS)('$id ($name)', (tool) => {
    test('loads, mounts lifecycle hooks cleanly, and leaks no timers on unload', () => {
      let capturedConfig = null;
      global.Page = (config) => {
        capturedConfig = config;
      };

      jest.resetModules();
      const pagePath = path.join(ROOT, `${tool.route.replace(/^\//, '')}.js`);
      require(pagePath);

      expect(capturedConfig).toBeTruthy();
      expect(typeof capturedConfig.data).toBe('object');
      expect(Array.isArray(capturedConfig.behaviors)).toBe(true);
      expect(capturedConfig.behaviors.length).toBeGreaterThan(0);

      const page = createPageInstance(capturedConfig);

      expect(() => {
        if (typeof page.onLoad === 'function') page.onLoad({});
        if (typeof page.onReady === 'function') page.onReady();
        if (typeof page.onShow === 'function') page.onShow();
      }).not.toThrow();

      expect(() => {
        if (typeof page.onUnload === 'function') page.onUnload();
      }).not.toThrow();

      expect(jest.getTimerCount()).toBe(0);
    });
  });
});
