const registry = require('../../utils/tool-registry');

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    // ── 入场动画 ──
    show: false,

    // ── 分类 ──
    activeCategory: 'all',
    activeCategories: [],
    availableTools: [],
    unavailableTools: [],

    // ── 卡片模式 ──
    cardMode: 'simple',   // 'simple' | 'detail'

    // ── 精选工具 ──
    featuredTools: [],

    // ── 工具总数 ──
    toolsCount: 0,

    // ── 介绍模态弹窗 ──
    showIntro: false,
    pendingToolId: null
  },

  onShow() {
    this.loadTools();
    this.loadCardMode();
  },

  onReady() {
    this._readyTimer = setTimeout(() => {
      this._readyTimer = null;
      this.setData({ show: true });
    }, 100);
  },

  onUnload() {
    if (this._readyTimer) { clearTimeout(this._readyTimer); this._readyTimer = null; }
    if (this._loadingTimer) { clearTimeout(this._loadingTimer); this._loadingTimer = null; }
    if (this._heroTimer) { clearTimeout(this._heroTimer); this._heroTimer = null; }
  },

  loadTools() {
    const activeCategories = registry.getActiveCategories();

    // 获取首页精选工具
    const rawFeatured = registry.getHomepageFeaturedTools();
    const featuredTools = rawFeatured.map(function(t) {
      return this._enrichTool(t);
    }.bind(this));

    // 为精选工具补充分类名 + 分类分色 tint
    const catNameMap = registry.getCategoryNameMap();
    const CATEGORY_TINT = { 计算机网络: 1, 操作系统: 2, 密码学: 3, '算法 & 数据结构': 4, 编译原理: 5 };
    const enrichedFeatured = featuredTools.map(function(t) {
      const catName = catNameMap[t.category] || '';
      const tint = CATEGORY_TINT[catName] || 6;
      return Object.assign({}, t, { _catName: catName, _tint: tint });
    });

    this.setData({
      activeCategories: activeCategories,
      featuredTools: enrichedFeatured,
      toolsCount: registry.TOOLS.length
    });
  },

  loadCardMode() {
    const mode = wx.getStorageSync('cardDisplayMode');
    if (mode === 'simple' || mode === 'detail') {
      this.setData({ cardMode: mode });
    }
  },

  onCategoryTap(e) {
    const categoryId = e.currentTarget.dataset.id;
    let availableTools = [];
    let unavailableTools = [];

    if (categoryId !== 'all') {
      const catTools = registry.getToolsByCategory(categoryId);
      availableTools = catTools
        .filter((t) => { return t.available; })
        .map((t) => { return this._enrichTool(t); });
      unavailableTools = catTools.filter((t) => { return !t.available; });
    }

    this.setData({
      activeCategory: categoryId,
      availableTools: availableTools,
      unavailableTools: unavailableTools
    });
  },

  onToggleCardMode(e) {
    const newMode = e.currentTarget.dataset.mode;
    if (newMode === this.data.cardMode) return;
    this.setData({ cardMode: newMode });
    wx.setStorageSync('cardDisplayMode', newMode);
  },

  // 导航加载动画兜底：300ms 延迟后显示 loading，避免快速加载闪一下
  _navigateWithLoading: function(url, showLoading) {
    if (this._navigating) return;
    this._navigating = true;
    const that = this;
    let loadingShown = false;
    if (this._loadingTimer) { clearTimeout(this._loadingTimer); this._loadingTimer = null; }
    if (showLoading) {
      this._loadingTimer = setTimeout(function() {
        that._loadingTimer = null;
        loadingShown = true;
        wx.showLoading({ title: '加载中...', mask: true });
      }, 300);
    }

    wx.navigateTo({
      url: url,
      complete: function() {
        if (that._loadingTimer) { clearTimeout(that._loadingTimer); that._loadingTimer = null; }
        if (loadingShown) {
          wx.hideLoading();
        }
        that._navigating = false;
      }
    });
  },

  // 为工具对象补充难度展示字段
  _enrichTool(tool) {
    if (!tool.difficulty) return tool;
    const info = registry.getDifficultyInfo(tool.difficulty);
    return Object.assign({}, tool, {
      _diffStars: info.stars,
      _diffLabel: info.label
    });
  },

  onToolTap(e) {
    const id = e.currentTarget.dataset.id;
    const available = e.currentTarget.dataset.available;

    if (!available) {
      wx.showToast({ title: '功能开发中', icon: 'none' });
      return;
    }

    const tool = registry.TOOLS.find(function(t) { return t.id === id; });
    if (!tool || !tool.route) return;

    // 首次访问：展示介绍模态弹窗
    if (tool.intro) {
      const seen = wx.getStorageSync('intro_v2_' + id);
      if (!seen) {
        this.setData({ pendingToolId: id, showIntro: true });
        return;
      }
    }

    this._navigateWithLoading(tool.route, tool.hasSlowStartup);
  },

  // 点「开始体验」
  onIntroEnter(e) {
    const toolId = e.detail.toolId;
    const tool = registry.TOOLS.find(function(t) { return t.id === toolId; });
    wx.setStorageSync('intro_v2_' + toolId, true);
    this.setData({ showIntro: false, pendingToolId: null });
    if (tool && tool.route) {
      this._navigateWithLoading(tool.route, tool.hasSlowStartup);
    }
  },

  // 关闭模态
  onIntroClose() {
    this.setData({ showIntro: false, pendingToolId: null });
  },

  onHeroTap() {
    if (this._heroTimer) clearTimeout(this._heroTimer);
    this._heroTimer = setTimeout(() => {
      this._heroTimer = null;
      wx.navigateTo({ url: '/pages/quiz-list/quiz-list' });
    }, 350);
  },

  goToRecords() {
    wx.navigateTo({ url: '/pages/records/records' });
  },

  goToWrongQuestions() {
    wx.navigateTo({ url: '/pages/wrong-questions/wrong-questions' });
  },

  goToAllTools() {
    wx.navigateTo({ url: '/pages/tools-all/tools-all' });
  }
});
