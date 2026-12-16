const { pagingTransform } = require('../../utils/paging');
const { lruReplacement, fifoReplacement } = require('../../utils/page-replacement');

const PAGE_SIZES = [64, 128, 256, 512, 1024, 2048, 4096];
const FRAME_COUNTS = [2, 3, 4, 5, 6, 7, 8];
const MAX_ADDRESSES = 20;

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    // 配置
    pageSize: 256,
    pageSizeIndex: 2,
    frameCount: 4,
    frameCountIndex: 2,
    algorithm: 'lru',
    algorithmLabel: 'LRU',
    addressInput: '',

    // pageSizes / frameCounts for picker
    pageSizes: PAGE_SIZES.map(s => String(s)),
    frameCounts: FRAME_COUNTS.map(s => String(s)),

    errorMessage: '',

    // 算法结果
    steps: [],
    totalFaults: 0,
    faultRatePct: '0%',
    addressCount: 0,
    currentStep: null,

    // 渲染数据
    pageTableDisplay: [],
    currentLogicalHex: '',
    currentPageNumber: 0,
    currentOffsetHex: '',
    currentStepHit: true,
    currentStepEvicted: null,
    currentPhysicalHex: '',
    addressLabels: [],

    // 控制
    playing: false,

    // 帮助面板
    helpVisible: false,
    memPagingHelp: [
      {
        mode: 'default',
        title: '内存分页怎么用',
        summary: [
          '▸ 先选页大小、物理帧数和置换算法（LRU / FIFO）',
          '▸ 输入十六进制逻辑地址，空格或逗号隔开，比如 0x003F',
          '▸ 点「播放」自动跑，或者点「步进」一条条看'
        ],
        details: [
          '• 逻辑地址会按页大小拆成高位页号和低位页内偏移',
          '• 查页表找到对应物理帧就是命中，找不到就触发缺页中断',
          '• 物理帧满了之后，按 LRU（换出最久未访问）或 FIFO（换出最早装入）淘汰旧页',
          '• 缺页率 = 缺页次数 / 总访问次数，底部时间轴点任意一格都能直接跳过去'
        ]
      }
    ]
  },

  _animTimer: null,

  onLoad() {
    this._seedAddresses();
    this._checkFirstVisit();
  },

  onUnload() {
    this._stopAnim();
    if (this._helpCloseTimer) {
      clearTimeout(this._helpCloseTimer);
      this._helpCloseTimer = null;
    }
  },

  _seedAddresses() {
    const count = 4 + Math.floor(Math.random() * 4);
    const addrs = [];
    for (let i = 0; i < count; i++) {
      addrs.push(Math.floor(Math.random() * 0x2000));
    }
    this.setData({
      addressInput: addrs.map(a => '0x' + a.toString(16).toUpperCase().padStart(4, '0')).join(' '),
      errorMessage: ''
    });
  },

  _parseAddresses() {
    const raw = this.data.addressInput;
    const tokens = raw.split(/[\s,，]+/);
    const addrs = [];
    for (const t of tokens) {
      const trimmed = t.trim();
      if (!trimmed) continue;
      if (trimmed.startsWith('-')) {
        this.setData({ errorMessage: '地址不能为负' });
        return null;
      }
      if (!/^(0x)?[0-9a-f]+$/i.test(trimmed)) {
        this.setData({ errorMessage: '无法解析十六进制地址: ' + trimmed });
        return null;
      }
      const parsed = parseInt(trimmed, 16);
      if (!Number.isSafeInteger(parsed) || parsed < 0) {
        this.setData({ errorMessage: '地址超出安全整数范围: ' + trimmed });
        return null;
      }
      addrs.push(parsed);
    }
    if (addrs.length === 0) {
      this.setData({ errorMessage: '请添加地址' });
      return null;
    }
    if (addrs.some(a => a < 0)) {
      this.setData({ errorMessage: '地址不能为负' });
      return null;
    }
    if (addrs.length > MAX_ADDRESSES) {
      this.setData({ errorMessage: '最多 ' + MAX_ADDRESSES + ' 个地址' });
      return null;
    }
    return addrs;
  },

  _buildPageTableDisplay(snapshot, highlightPage, evictedPage) {
    return snapshot.map(entry => ({
      pageNumber: entry.pageNumber,
      frameDisplay: entry.frameNumber !== null ? String(entry.frameNumber) : '—',
      validDisplay: entry.valid ? '1' : '0',
      accessedDisplay: entry.accessed ? '1' : '0',
      highlight: entry.pageNumber === highlightPage,
      fault: entry.valid && entry.frameNumber === null,
      evicted: entry.pageNumber === evictedPage
    }));
  },

  _buildAddressLabels(steps, currentIdx) {
    return steps.map((s, idx) => ({
      label: '0x' + s.logicalAddress.toString(16).toUpperCase().padStart(4, '0'),
      hit: s.hit,
      index: idx,
      isCurrent: idx === currentIdx
    }));
  },

  _run() {
    const addresses = this._parseAddresses();
    if (!addresses) return;

    const pageSize = this.data.pageSize;
    const frameCount = this.data.frameCount;
    const algorithm = this.data.algorithm;

    // 先验证页大小是 2 的幂
    if (pageSize <= 0 || (pageSize & (pageSize - 1)) !== 0) {
      this.setData({ errorMessage: '页大小必须是 2 的幂' });
      return;
    }

    const result = pagingTransform(
      addresses, pageSize, [],
      algorithm, frameCount,
      lruReplacement, fifoReplacement
    );

    const faultPct = (result.stats.faultRate * 100).toFixed(1);
    const pageTableDisplay = this._buildPageTableDisplay(result.steps[0].pageTableSnapshot, null, null);
    const addressLabels = this._buildAddressLabels(result.steps, null);

    this.setData({
      steps: result.steps,
      totalFaults: result.stats.totalFaults,
      faultRatePct: faultPct + '%',
      addressCount: addresses.length,
      addressLabels,
      pageTableDisplay,
      currentStep: null,
      errorMessage: '',
      currentLogicalHex: '',
      currentPageNumber: 0,
      currentOffsetHex: '',
      currentStepHit: true,
      currentStepEvicted: null,
      currentPhysicalHex: ''
    });
  },

  _updateStepDisplay(stepIdx) {
    const { steps } = this.data;
    if (stepIdx < 0 || stepIdx >= steps.length) return;

    const step = steps[stepIdx];

    // 解析地址分解信息
    const logicalHex = step.logicalAddress.toString(16).toUpperCase().padStart(4, '0');
    const offsetHex = step.offset.toString(16).toUpperCase().padStart(2, '0');
    const physicalHex = step.physicalAddress !== null
      ? step.physicalAddress.toString(16).toUpperCase().padStart(4, '0')
      : '—';

    const pageTableDisplay = this._buildPageTableDisplay(
      step.pageTableSnapshot,
      step.pageNumber,
      step.evictedPage
    );
    const addressLabels = this._buildAddressLabels(steps, stepIdx);

    this.setData({
      currentStep: stepIdx,
      currentLogicalHex: logicalHex,
      currentPageNumber: step.pageNumber,
      currentOffsetHex: offsetHex,
      currentStepHit: step.hit,
      currentStepEvicted: step.evictedPage,
      currentPhysicalHex: physicalHex,
      pageTableDisplay,
      addressLabels
    });
  },

  _stopAnim() {
    if (this._animTimer) {
      clearInterval(this._animTimer);
      this._animTimer = null;
    }
  },

  // ── 首次访问帮助面板 ──

  _checkFirstVisit: function() {
    let seen = false;
    try { seen = wx.getStorageSync('help_seen_mem_paging'); } catch(e) { console.warn('[mem-paging] failed to read storage', e); }
    if (!seen) {
      this.setData({ helpVisible: true });
      this._helpCloseTimer = setTimeout(() => {
        this._helpCloseTimer = null;
        if (!this.data.helpVisible) return;
        this.setData({ helpVisible: false });
        try { wx.setStorageSync('help_seen_mem_paging', true); } catch(e) { console.warn('[mem-paging] failed to write storage', e); }
      }, 5000);
    }
  },

  _emptyRunPatch() {
    return {
      steps: [],
      totalFaults: 0,
      faultRatePct: '0%',
      addressCount: 0,
      currentStep: null,
      pageTableDisplay: [],
      currentLogicalHex: '',
      currentPageNumber: 0,
      currentOffsetHex: '',
      currentStepHit: true,
      currentStepEvicted: null,
      currentPhysicalHex: '',
      addressLabels: [],
      playing: false
    };
  },

  onMemHelpToggle: function(e) {
    if (this._helpCloseTimer) {
      clearTimeout(this._helpCloseTimer);
      this._helpCloseTimer = null;
    }
    this.setData({ helpVisible: e.detail.visible });
  },

  // ── Event Handlers ──

  onPageSizeChange(e) {
    this._stopAnim();
    const idx = parseInt(e.detail.value, 10);
    if (idx < 0 || idx >= PAGE_SIZES.length) return;
    this.setData(Object.assign(this._emptyRunPatch(), {
      pageSize: PAGE_SIZES[idx],
      pageSizeIndex: idx,
      errorMessage: ''
    }));
  },

  onFrameCountChange(e) {
    this._stopAnim();
    const idx = parseInt(e.detail.value, 10);
    if (idx < 0 || idx >= FRAME_COUNTS.length) return;
    this.setData(Object.assign(this._emptyRunPatch(), {
      frameCount: FRAME_COUNTS[idx],
      frameCountIndex: idx,
      errorMessage: ''
    }));
  },

  onAlgoChange(e) {
    this._stopAnim();
    const algo = e.currentTarget.dataset.algo;
    if (algo !== 'lru' && algo !== 'fifo') return;
    this.setData(Object.assign(this._emptyRunPatch(), {
      algorithm: algo,
      algorithmLabel: algo.toUpperCase(),
      errorMessage: ''
    }));
  },

  onAddressInput(e) {
    this._stopAnim();
    this.setData(Object.assign(this._emptyRunPatch(), {
      addressInput: e.detail.value,
      errorMessage: ''
    }));
  },

  onRandomGenerate() {
    this._stopAnim();
    this.setData(this._emptyRunPatch());
    this._seedAddresses();
  },

  onReset() {
    this._stopAnim();
    this.setData(Object.assign(this._emptyRunPatch(), {
      errorMessage: ''
    }));
  },

  onTogglePlay() {
    if (this.data.playing) {
      this._stopAnim();
      this.setData({ playing: false });
      return;
    }

    // If no result yet, compute first
    if (this.data.steps.length === 0) {
      this._run();
    }

    if (this.data.steps.length === 0) return;

    // If already at end, reset to beginning
    if (this.data.currentStep !== null && this.data.currentStep >= this.data.steps.length - 1) {
      this.setData({ currentStep: null });
    }

    this._stopAnim();
    this.setData({ playing: true });

    const delayMs = 800;
    this._animTimer = setInterval(() => {
      let current = this.data.currentStep;
      if (current === null) {
        current = -1;
      }
      const nextIdx = current + 1;
      if (nextIdx >= this.data.steps.length) {
        this._stopAnim();
        this.setData({ playing: false });
        return;
      }
      this._updateStepDisplay(nextIdx);
    }, delayMs);
  },

  onStepNext() {
    if (this.data.playing) return;

    // If no result yet, compute first
    if (this.data.steps.length === 0) {
      this._run();
    }

    if (this.data.steps.length === 0) return;

    let current = this.data.currentStep;
    if (current === null) {
      current = -1;
    }
    const nextIdx = current + 1;
    if (nextIdx >= this.data.steps.length) return;
    this._updateStepDisplay(nextIdx);
  },

  onJumpToStep(e) {
    if (this.data.playing) return;
    const idx = parseInt(e.currentTarget.dataset.index, 10);
    if (idx >= 0 && idx < this.data.steps.length) {
      this._updateStepDisplay(idx);
    }
  }
});
