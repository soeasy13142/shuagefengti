const { scan, cScan, look, cLook, compareAlgorithms } = require('../../utils/disk-scheduling');

const ALGO_DISPLAY = {
  scan: 'SCAN',
  cScan: 'C-SCAN',
  look: 'LOOK',
  cLook: 'C-LOOK'
};
const MAX_REQUESTS = 15;
const CYLINDER_MAX = 199;
const HEAD_COLORS = ['#cc785c', '#5a86ad', '#508f6a', '#b87e3c'];

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    startPos: 50,
    direction: 'up',
    requestInput: '',
    selectedAlgo: 'scan',
    errorMessage: '',

    // 算法结果
    path: [],
    steps: [],
    totalSeek: 0,
    avgSeek: '0.0',
    currentStep: null,

    // 渲染数据
    headLeftPct: 0,
    requestMarkers: [],
    pathSegments: [],
    visitedLabels: [],
    trackAxisHeight: 120,
    trackOrderHeight: 28,

    // 对比
    comparison: [],

    // 控制
    playing: false,
    diskHelpItems: [
      '点击 🎲 图标快速生成随机磁道请求序列',
      '在 4 种算法间切换，观察磁头移动路径与寻道长度变化',
      '橙色箭头 ▼ 表示当前磁头位置，彩色线段表示移动轨迹',
      '播放或步进完成后自动展示 4 种算法的总寻道长度对比',
      '可在顶部调整磁头起点（0–199）和初始移动方向'
    ]
  },

  _animTimer: null,

  onLoad() {
    this._seedRequests();
  },

  onUnload() {
    this._stopAnim();
  },

  _seedRequests() {
    const count = 4 + Math.floor(Math.random() * 4);
    const reqs = [];
    for (let i = 0; i < count; i++) {
      reqs.push(Math.floor(Math.random() * (CYLINDER_MAX + 1)));
    }
    this.setData({
      requestInput: reqs.join(', '),
      errorMessage: ''
    });
  },

  _parseRequests() {
    const raw = this.data.requestInput || '';
    const tokens = raw.split(/[,，\s]+/).map(s => s.trim()).filter(Boolean);
    if (tokens.length === 0) {
      this.setData({ errorMessage: '请添加柱面号' });
      return null;
    }
    const nums = [];
    for (const tok of tokens) {
      if (!/^-?\d+$/.test(tok)) {
        this.setData({ errorMessage: '柱面号必须为整数: ' + tok });
        return null;
      }
      nums.push(parseInt(tok, 10));
    }
    if (nums.some(n => n < 0)) {
      this.setData({ errorMessage: '柱面号不能为负' });
      return null;
    }
    if (nums.some(n => n > CYLINDER_MAX)) {
      this.setData({ errorMessage: '柱面号不能超过 ' + CYLINDER_MAX });
      return null;
    }
    if (nums.length > MAX_REQUESTS) {
      this.setData({ errorMessage: '最多 ' + MAX_REQUESTS + ' 个请求' });
      return null;
    }
    return nums;
  },

  _buildRequestMarkers(requests) {
    const uniqueReqs = [...new Set(requests)].sort((a, b) => a - b);
    const lastTrack = [-Infinity, -Infinity];
    return uniqueReqs.map(track => {
      const d0 = track - lastTrack[0];
      const d1 = track - lastTrack[1];
      let valRow = 0;
      if (d0 <= 12) {
        valRow = d1 > 12 || d1 >= d0 ? 1 : 0;
      }
      lastTrack[valRow] = track;
      return {
        track,
        leftPct: (track / CYLINDER_MAX) * 100,
        valRow
      };
    });
  },

  _buildPathSegments(steps, start, pathStartY) {
    const baseTop = typeof pathStartY === 'number' ? pathStartY : 72;
    const pathSegments = [];
    let fromPos = start;
    for (let i = 0; i < steps.length; i++) {
      const seg = steps[i];
      const fromLeft = (fromPos / CYLINDER_MAX) * 100;
      const toLeft = (seg.to / CYLINDER_MAX) * 100;
      const widthPct = Math.abs(toLeft - fromLeft);
      pathSegments.push({
        fromLeft: Math.min(fromLeft, toLeft),
        widthPct,
        color: HEAD_COLORS[i % HEAD_COLORS.length],
        topOffset: baseTop + i * 14
      });
      fromPos = seg.to;
    }
    return pathSegments;
  },

  _buildVisitedLabels(path) {
    const groups = new Map();
    const visited = path.slice(1);
    for (let idx = 0; idx < visited.length; idx++) {
      const track = visited[idx];
      if (!groups.has(track)) {
        groups.set(track, []);
      }
      groups.get(track).push(idx + 1);
    }
    const sorted = Array.from(groups.entries())
      .map(([track, orders]) => ({
        track,
        leftPct: (track / CYLINDER_MAX) * 100,
        orderText: orders.join(',')
      }))
      .sort((a, b) => a.track - b.track);

    const lastTrack = [-Infinity, -Infinity];
    for (const item of sorted) {
      const d0 = item.track - lastTrack[0];
      const d1 = item.track - lastTrack[1];
      let row = 0;
      if (d0 <= 12) {
        row = d1 > 12 || d1 >= d0 ? 1 : 0;
      }
      item.row = row;
      lastTrack[row] = item.track;
    }
    return sorted;
  },

  _compute(start, direction, algo) {
    const requests = this._parseRequests();
    if (!requests) return;

    let result;
    switch (algo) {
      case 'scan': result = scan(requests, start, direction); break;
      case 'cScan': result = cScan(requests, start, direction); break;
      case 'look': result = look(requests, start, direction); break;
      case 'cLook': result = cLook(requests, start, direction); break;
    }

    const steps = result.steps;
    const totalSeek = result.totalSeek;
    const avgSeek = requests.length > 0 ? (totalSeek / requests.length).toFixed(1) : '0.0';
    const requestMarkers = this._buildRequestMarkers(requests);
    const hasStaggeredMarkers = requestMarkers.some(m => m.valRow === 1);
    const pathStartY = hasStaggeredMarkers ? 92 : 72;
    const pathSegments = this._buildPathSegments(steps, start, pathStartY);
    const trackAxisHeight = Math.max(120, pathStartY + pathSegments.length * 14 + 16);
    const visitedLabels = this._buildVisitedLabels(result.path);
    const trackOrderHeight = visitedLabels.some(v => v.row === 1) ? 54 : 28;

    this.setData({
      path: result.path,
      steps,
      totalSeek,
      avgSeek,
      requestMarkers,
      pathSegments,
      visitedLabels,
      trackAxisHeight,
      trackOrderHeight,
      errorMessage: '',
      currentStep: null,
      headLeftPct: (start / CYLINDER_MAX) * 100,
      comparison: []
    });
  },

  _updateStepDisplay(stepIdx) {
    const { steps } = this.data;
    if (stepIdx < 0 || stepIdx >= steps.length) return;

    const step = steps[stepIdx];
    this.setData({
      currentStep: stepIdx,
      headLeftPct: (step.to / CYLINDER_MAX) * 100
    });
  },

  _runAllComparison() {
    const requests = this._parseRequests();
    if (!requests) return;

    const results = compareAlgorithms(requests, parseInt(this.data.startPos, 10) || 0,
      ['scan', 'cScan', 'look', 'cLook'], this.data.direction);
    const comparison = Object.entries(results).map(([name, r]) => ({
      name,
      displayName: ALGO_DISPLAY[name] || name,
      totalSeek: r.totalSeek
    })).sort((a, b) => a.totalSeek - b.totalSeek);

    this.setData({ comparison });
  },

  _stopAnim() {
    if (this._animTimer) {
      clearInterval(this._animTimer);
      this._animTimer = null;
    }
  },

  _emptyRunPatch(startPos) {
    const start = parseInt(startPos, 10) || 0;
    return {
      path: [],
      steps: [],
      totalSeek: 0,
      avgSeek: '0.0',
      currentStep: null,
      requestMarkers: [],
      pathSegments: [],
      visitedLabels: [],
      trackAxisHeight: 120,
      trackOrderHeight: 28,
      headLeftPct: (start / CYLINDER_MAX) * 100,
      comparison: [],
      playing: false
    };
  },

  // ── Event Handlers ──

  onStartInput(e) {
    this._stopAnim();
    const val = parseInt(e.detail.value, 10);
    const startPos = (isNaN(val) || val < 0) ? 0 : Math.min(val, CYLINDER_MAX);
    this.setData(Object.assign(this._emptyRunPatch(startPos), { startPos, errorMessage: '' }));
  },

  onDirectionChange(e) {
    this._stopAnim();
    const dir = e.currentTarget.dataset.dir;
    this.setData(Object.assign(this._emptyRunPatch(this.data.startPos), { direction: dir, errorMessage: '' }));
  },

  onRequestInput(e) {
    this._stopAnim();
    this.setData(Object.assign(this._emptyRunPatch(this.data.startPos), { requestInput: e.detail.value, errorMessage: '' }));
  },

  onRandomGenerate() {
    this._stopAnim();
    this.setData(this._emptyRunPatch(this.data.startPos));
    this._seedRequests();
  },

  onAlgoSelect(e) {
    this._stopAnim();
    const algo = e.currentTarget.dataset.algo;
    this.setData(Object.assign(this._emptyRunPatch(this.data.startPos), { selectedAlgo: algo }));
    // Re-run with new algo if already have valid input
    this._compute(
      parseInt(this.data.startPos, 10) || 0,
      this.data.direction,
      algo
    );
  },

  onReset() {
    this._stopAnim();
    this.setData(Object.assign(this._emptyRunPatch(this.data.startPos), { errorMessage: '' }));
  },

  onTogglePlay() {
    if (this.data.playing) {
      this._stopAnim();
      this.setData({ playing: false });
      return;
    }

    // If no result yet, compute first
    if (this.data.steps.length === 0) {
      const start = parseInt(this.data.startPos, 10) || 0;
      this._compute(start, this.data.direction, this.data.selectedAlgo);
    }

    if (this.data.steps.length === 0) return;

    // If already at end, reset to beginning
    if (this.data.currentStep !== null && this.data.currentStep >= this.data.steps.length - 1) {
      this._resetAnimationState();
    }

    this._stopAnim();
    this.setData({ playing: true });

    const delayMs = 600;
    this._animTimer = setInterval(() => {
      let current = this.data.currentStep;
      if (current === null) {
        current = -1;
      }
      const nextIdx = current + 1;
      if (nextIdx >= this.data.steps.length) {
        this._stopAnim();
        this.setData({ playing: false });
        // Run comparison when animation completes
        this._runAllComparison();
        return;
      }
      this._updateStepDisplay(nextIdx);
    }, delayMs);
  },

  _resetAnimationState() {
    const start = parseInt(this.data.startPos, 10) || 0;
    this.setData({
      currentStep: null,
      headLeftPct: (start / CYLINDER_MAX) * 100,
      comparison: []
    });
  },

  onStepNext() {
    if (this.data.playing) {
      this._stopAnim();
      this.setData({ playing: false });
    }
    // If no result yet, compute first
    if (this.data.steps.length === 0) {
      const start = parseInt(this.data.startPos, 10) || 0;
      this._compute(start, this.data.direction, this.data.selectedAlgo);
    }

    if (this.data.steps.length === 0) return;

    let current = this.data.currentStep;
    if (current === null) {
      current = -1;
    }
    const nextIdx = current + 1;
    if (nextIdx >= this.data.steps.length) {
      // Run comparison when reaching end
      this._runAllComparison();
      return;
    }
    this._updateStepDisplay(nextIdx);
  }
});
