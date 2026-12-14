// pages/deadlock/deadlock.js
const { calculateNeed, isSafeState } = require('../../utils/bankers');

// ── 帮助面板内容 ──
const HELP_CONTENT = [
  {
    mode: 'rag',
    title: 'RAG 操作速查',
    summary: [
      '▸ 添加节点：点击 [+进程] 或 [+资源]（各上限 5 个）',
      '▸ 建立连线：选择边类型 → 点起点 → 点终点',
      '▸ 切换边类型：「边: 请求」↔「边: 分配」交替切换',
      '▸ 检测死锁：点击「检测死锁」按钮',
      '▸ 重置/预设：使用「↻ 重置」或内置预设场景'
    ],
    details: [
      '• 请求边需 P→R 方向，分配边需 R→P 方向',
      '• 点击选中节点（高亮环），再次点击取消选中',
      '• 死锁进程会标红 + 红色脉冲光晕',
      '• 检测结果会显示死锁进程名和环路路径',
      '• 图例说明：红虚线=请求边 / 蓝实线=分配边 / 圆=进程 / 方=资源'
    ]
  },
  {
    mode: 'bankers',
    title: '银行家算法操作速查',
    summary: [
      '▸ 调整进程数 / 资源类型数用 ± 按钮',
      '▸ Max / Allocation 矩阵：点击单元格输入数值',
      '▸ Available 向量：点击输入各类型可用实例数',
      '▸ Need 矩阵自动计算（Max − Allocation）',
      '▸ 点击「检查安全状态」运行算法'
    ],
    details: [
      '• 安全状态 = 存在"安全序列"使所有进程可完成',
      '• 不安全 ≠ 死锁 —— 只是可能在未来导致死锁',
      '• 检查过程：逐进程比对 Need ≤ Work',
      '• 步骤追踪：[满足]=绿色边框，[不满足]=红色边框',
      '• 预设场景提供 3 种经典案例'
    ]
  }
];

// ── Presets ──
const RAG_PRESETS = [
  {
    name: '安全状态',
    hint: '无环路',
    processes: ['P1', 'P2', 'P3'],
    resources: [{ id: 'R1', total: 2 }],
    edges: [
      { from: 'R1', to: 'P1', type: 'allocation', count: 1 },
      { from: 'R1', to: 'P2', type: 'allocation', count: 1 }
    ]
  },
  {
    name: '死锁示例',
    hint: '2 进程环路',
    processes: ['P1', 'P2'],
    resources: [{ id: 'R1', total: 1 }, { id: 'R2', total: 1 }],
    edges: [
      { from: 'P1', to: 'R1', type: 'request', count: 1 },
      { from: 'R1', to: 'P2', type: 'allocation', count: 1 },
      { from: 'P2', to: 'R2', type: 'request', count: 1 },
      { from: 'R2', to: 'P1', type: 'allocation', count: 1 }
    ]
  },
  {
    name: '三进程循环',
    hint: '3 进程环路',
    processes: ['P1', 'P2', 'P3'],
    resources: [{ id: 'R1', total: 1 }, { id: 'R2', total: 1 }, { id: 'R3', total: 1 }],
    edges: [
      { from: 'P1', to: 'R1', type: 'request', count: 1 },
      { from: 'R1', to: 'P2', type: 'allocation', count: 1 },
      { from: 'P2', to: 'R2', type: 'request', count: 1 },
      { from: 'R2', to: 'P3', type: 'allocation', count: 1 },
      { from: 'P3', to: 'R3', type: 'request', count: 1 },
      { from: 'R3', to: 'P1', type: 'allocation', count: 1 }
    ]
  }
];

const BANKER_PRESETS = [
  {
    name: '安全 (经典)',
    max: [[4, 2, 2], [3, 2, 1], [6, 1, 2]],
    allocation: [[1, 1, 1], [2, 1, 0], [1, 0, 1]],
    available: [2, 2, 2]
  },
  {
    name: '不安全',
    max: [[1, 2], [2, 3], [3, 1]],
    allocation: [[1, 0], [1, 1], [2, 1]],
    available: [0, 1]
  },
  {
    name: '安全 (5进程)',
    max: [[5, 2, 1, 3], [3, 4, 2, 1], [4, 1, 3, 2], [2, 3, 1, 4], [1, 2, 4, 3]],
    allocation: [[2, 1, 0, 1], [1, 2, 1, 0], [2, 0, 1, 1], [1, 1, 0, 2], [0, 1, 2, 1]],
    available: [2, 2, 2, 2]
  }
];

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    mode: 'rag',
    helpVisible: false,
    helpContent: HELP_CONTENT,
    // ── RAG ──
    rag: null,
    selectedNode: null,
    edgeType: 'request',
    canvasHeight: 440,
    nodePositions: {},
    visualEdges: [],
    ragResult: null,
    ragDeadlockedText: '',
    ragCycleText: '',
    ragError: '',
    deadlockSet: [],
    deadlockMap: {},
    presets: RAG_PRESETS,
    // ── Banker's ──
    processCount: 3,
    resourceCount: 3,
    bankerMax: [[4, 2, 2], [3, 2, 1], [6, 1, 2]],
    bankerAllocation: [[1, 1, 1], [2, 1, 0], [1, 0, 1]],
    bankerAvailable: [2, 2, 2],
    bankerNeed: [],
    bankerResult: null,
    bankerSafeSequenceText: '',
    bankerStepsDisplay: [],
    bankerPresets: BANKER_PRESETS
  },

  _checkFirstVisit: function() {
    try {
      const seen = wx.getStorageSync('help_seen_deadlock');
      if (!seen) {
        this.setData({ helpVisible: true });
        this._helpCloseTimer = setTimeout(() => {
          // 只在用户未主动关闭时才自动关闭
          if (!this.data.helpVisible) return;
          this.setData({ helpVisible: false });
          try {
            wx.setStorageSync('help_seen_deadlock', true);
          } catch (e) { /* 静默降级 */ }
        }, 5000);
      }
    } catch (e) {
      // storage 异常静默降级
    }
  },

  onHelpToggle: function(e) {
    // 用户主动操作时取消自动关闭计时器
    if (this._helpCloseTimer) {
      clearTimeout(this._helpCloseTimer);
      this._helpCloseTimer = null;
    }
    this.setData({ helpVisible: e.detail.visible });
  },

  onLoad: function() {
    const rag = require('../../utils/rag');
    this._rag = rag;
    this._nodeCounter = { p: 0, r: 0 };
    this._lastDragTs = 0;
    this._rpxScale = 2;
    try {
      const info = wx.getSystemInfoSync();
      if (info && info.windowWidth > 0) {
        this._rpxScale = 750 / info.windowWidth;
      }
    } catch (e) { /* 默认 2 */ }
    this.setData({ rag: this._rag.createRag() });
    this._computeNodePositions();
    this._computeNeed();
    this._checkFirstVisit();
  },

  onUnload: function() {
    if (this._helpCloseTimer) {
      clearTimeout(this._helpCloseTimer);
      this._helpCloseTimer = null;
    }
  },

  // ── Tab Switching ──
  switchMode: function(e) {
    this.setData({
      mode: e.currentTarget.dataset.mode,
      ragResult: null,
      ragDeadlockedText: '',
      ragCycleText: '',
      ragError: '',
      bankerResult: null,
      bankerSafeSequenceText: '',
      bankerStepsDisplay: []
    });
  },

  // ═══════════════ RAG Mode ═══════════════

  onAddProcess: function() {
    if (this.data.rag.processes.length >= 5) {
      wx.showToast({ title: '最多 5 个进程', icon: 'none' });
      return;
    }
    this._nodeCounter.p++;
    const pid = 'P' + this._nodeCounter.p;
    const newRag = this._rag.addProcess(this.data.rag, pid, pid);
    this.setData({
      rag: newRag,
      ragResult: null,
      ragDeadlockedText: '',
      ragCycleText: '',
      ragError: '',
      deadlockSet: [],
      deadlockMap: {}
    });
    this._computeNodePositions();
  },

  onAddResource: function() {
    if (this.data.rag.resources.length >= 5) {
      wx.showToast({ title: '最多 5 个资源', icon: 'none' });
      return;
    }
    this._nodeCounter.r++;
    const rid = 'R' + this._nodeCounter.r;
    const newRag = this._rag.addResource(this.data.rag, rid, rid, 1);
    this.setData({
      rag: newRag,
      ragResult: null,
      ragDeadlockedText: '',
      ragCycleText: '',
      ragError: '',
      deadlockSet: [],
      deadlockMap: {}
    });
    this._computeNodePositions();
  },

  onSetEdgeType: function() {
    const newType = this.data.edgeType === 'request' ? 'allocation' : 'request';
    this.setData({ edgeType: newType });
  },

  onNodeTap: function(e) {
    const id = e.currentTarget.dataset.id;
    const sel = this.data.selectedNode;

    if (sel === null) {
      // First selection
      this.setData({ selectedNode: id });
    } else if (sel === id) {
      // Deselect
      this.setData({ selectedNode: null });
    } else {
      // Second selection → try to create edge
      this._createEdge(sel, id);
      this.setData({ selectedNode: null });
    }
  },

  _createEdge: function(from, to) {
    try {
      const newRag = this._rag.addEdge(this.data.rag, from, to, this.data.edgeType, 1);
      this.setData({
        rag: newRag,
        ragResult: null,
        ragDeadlockedText: '',
        ragCycleText: '',
        ragError: '',
        deadlockSet: [],
        deadlockMap: {}
      });
      this._updateVisualEdges();
    } catch (err) {
      wx.showToast({ title: err.message, icon: 'none' });
    }
  },

  onRemoveNode: function(e) {
    const id = e.currentTarget.dataset.id;
    const newRag = this._rag.removeNode(this.data.rag, id);
    this.setData({
      rag: newRag,
      selectedNode: null,
      ragResult: null,
      ragDeadlockedText: '',
      ragCycleText: '',
      ragError: '',
      deadlockSet: [],
      deadlockMap: {}
    });
    this._computeNodePositions();
  },

  onClearSelection: function() {
    this.setData({ selectedNode: null });
  },

  onDetectDeadlock: function() {
    const errors = this._rag.getRagErrors(this.data.rag);
    if (errors.length > 0) {
      this.setData({
        ragError: errors.join('；'),
        ragResult: null,
        ragDeadlockedText: '',
        ragCycleText: '',
        deadlockSet: [],
        deadlockMap: {}
      });
      return;
    }

    const result = this._rag.detectDeadlock(this.data.rag);
    const deadlockSet = result.hasDeadlock ? result.deadlockedProcesses : [];
    const deadlockMap = {};
    deadlockSet.forEach(function(pid) { deadlockMap[pid] = true; });
    this.setData({
      ragResult: result,
      ragDeadlockedText: deadlockSet.join(', '),
      ragCycleText: result.cycle && result.cycle.length > 0 ? result.cycle.join(' → ') : '',
      ragError: '',
      deadlockSet: deadlockSet,
      deadlockMap: deadlockMap
    });
  },

  onResetRag: function() {
    this._nodeCounter = { p: 0, r: 0 };
    this.setData({
      rag: this._rag.createRag(),
      selectedNode: null,
      ragResult: null,
      ragDeadlockedText: '',
      ragCycleText: '',
      ragError: '',
      deadlockSet: [],
      deadlockMap: {},
      canvasHeight: 440,
      nodePositions: {},
      visualEdges: []
    });
  },

  loadPreset: function(e) {
    const preset = RAG_PRESETS[e.currentTarget.dataset.index];
    this._nodeCounter.p = preset.processes.length;
    this._nodeCounter.r = preset.resources.length;

    let rag = this._rag.createRag();
    preset.processes.forEach(function(pid) { rag = this._rag.addProcess(rag, pid, pid); }.bind(this));
    preset.resources.forEach(function(r) { rag = this._rag.addResource(rag, r.id, r.id, r.total); }.bind(this));
    preset.edges.forEach(function(ed) { rag = this._rag.addEdge(rag, ed.from, ed.to, ed.type, ed.count); }.bind(this));

    this.setData({
      rag: rag,
      selectedNode: null,
      ragResult: null,
      ragDeadlockedText: '',
      ragCycleText: '',
      ragError: '',
      deadlockSet: [],
      deadlockMap: {}
    });
    this._computeNodePositions();
  },

  onNodeTouchStart: function(e) {
    const id = e.currentTarget.dataset.id;
    this._dragTarget = id;
    const touch = e.touches[0];
    if (touch) {
      this._dragStartX = touch.clientX;
      this._dragStartY = touch.clientY;
      const pos = this.data.nodePositions[id];
      this._dragOrigX = pos ? pos.x : 0;
      this._dragOrigY = pos ? pos.y : 0;
    }
  },

  onNodeTouchMove: function(e) {
    if (!this._dragTarget) return;
    const now = Date.now();
    if (now - this._lastDragTs < 32) return;
    this._lastDragTs = now;

    const touch = e.touches[0];
    if (!touch) return;

    const id = this._dragTarget;
    const scale = this._rpxScale || 2;
    const dx = touch.clientX - this._dragStartX;
    const dy = touch.clientY - this._dragStartY;

    const isProcess = this.data.rag && this.data.rag.processes.some(function(p) { return p.id === id; });
    const nodeW = isProcess ? 80 : 100;
    const nodeH = isProcess ? 80 : 100;
    const innerW = 698;
    const innerH = (this.data.canvasHeight || 440) - 4;
    const margin = 16;
    const maxX = Math.max(margin, innerW - nodeW - margin);
    const maxY = Math.max(margin, innerH - nodeH - margin);

    const newX = Math.max(margin, Math.min(maxX, Math.round(this._dragOrigX + dx * scale)));
    const newY = Math.max(margin, Math.min(maxY, Math.round(this._dragOrigY + dy * scale)));

    const nextPositions = Object.assign({}, this.data.nodePositions, { [id]: { x: newX, y: newY } });
    const visualEdges = this._buildVisualEdges(this.data.rag, nextPositions);
    this.setData({
      ['nodePositions.' + id]: { x: newX, y: newY },
      visualEdges: visualEdges
    });
  },

  onNodeTouchEnd: function() {
    this._dragTarget = null;
  },

  _computeNodePositions: function() {
    const rag = this.data.rag;
    const positions = {};
    const innerWidth = 698; // 750 - 48 margin - 4 border
    const sidePad = 80;
    const step = 124;

    // Layout: processes on left, resources on right
    const pCount = rag.processes.length;
    const rCount = rag.resources.length;
    const canvasHeight = Math.max(440, Math.max(pCount, rCount, 1) * step + 48);
    const innerHeight = canvasHeight - 4;

    const pSpan = pCount > 0 ? (pCount - 1) * step + 80 : 0;
    const rSpan = rCount > 0 ? (rCount - 1) * step + 100 : 0;
    const pTopPad = Math.max(16, Math.round((innerHeight - pSpan) / 2));
    const rTopPad = Math.max(16, Math.round((innerHeight - rSpan) / 2));

    rag.processes.forEach(function(p, i) {
      positions[p.id] = {
        x: sidePad,
        y: pTopPad + i * step
      };
    });

    rag.resources.forEach(function(r, i) {
      positions[r.id] = {
        x: innerWidth - sidePad - 100,
        y: rTopPad + i * step
      };
    });

    const visualEdges = this._buildVisualEdges(rag, positions);
    this.setData({
      canvasHeight: canvasHeight,
      nodePositions: positions,
      visualEdges: visualEdges
    });
  },

  _buildVisualEdges: function(rag, pos) {
    const edges = [];
    const processSet = {};
    rag.processes.forEach(function(p) { processSet[p.id] = true; });

    rag.edges.forEach(function(e) {
      const fromPos = pos[e.from];
      const toPos = pos[e.to];
      if (!fromPos || !toPos) return;

      const r1 = processSet[e.from] ? 40 : 50;
      const r2 = processSet[e.to] ? 40 : 50;
      const cx1 = fromPos.x + r1;
      const cy1 = fromPos.y + r1;
      const cx2 = toPos.x + r2;
      const cy2 = toPos.y + r2;

      const dx = cx2 - cx1;
      const dy = cy2 - cy1;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const ux = dist > 0 ? dx / dist : 0;
      const uy = dist > 0 ? dy / dist : 0;
      const angle = Math.atan2(dy, dx) * 180 / Math.PI;

      edges.push({
        x1: Math.round(cx1 + ux * r1),
        y1: Math.round(cy1 + uy * r1),
        length: Math.max(0, Math.round(dist - r1 - r2)),
        angle: angle,
        type: e.type
      });
    });

    return edges;
  },

  _updateVisualEdges: function() {
    const edges = this._buildVisualEdges(this.data.rag, this.data.nodePositions);
    this.setData({ visualEdges: edges });
  },

  // ═══════════════ Banker's Mode ═══════════════

  adjustProcessCount: function(e) {
    const delta = parseInt(e.currentTarget.dataset.delta);
    const newCount = this.data.processCount + delta;
    if (newCount < 1 || newCount > 10) return;

    const max = this._resizeMatrix(this.data.bankerMax, newCount, this.data.resourceCount, 0);
    const alloc = this._resizeMatrix(this.data.bankerAllocation, newCount, this.data.resourceCount, 0);

    this.setData({
      processCount: newCount,
      bankerMax: max,
      bankerAllocation: alloc,
      bankerResult: null
    });
    this._computeNeed();
  },

  adjustResourceCount: function(e) {
    const delta = parseInt(e.currentTarget.dataset.delta);
    const newCount = this.data.resourceCount + delta;
    if (newCount < 1 || newCount > 6) return;

    const max = this._resizeMatrix(this.data.bankerMax, this.data.processCount, newCount, 0);
    const alloc = this._resizeMatrix(this.data.bankerAllocation, this.data.processCount, newCount, 0);
    const avail = this._resizeArray(this.data.bankerAvailable, newCount, 0);

    this.setData({
      resourceCount: newCount,
      bankerMax: max,
      bankerAllocation: alloc,
      bankerAvailable: avail,
      bankerResult: null
    });
    this._computeNeed();
  },

  _resizeMatrix: function(mat, newRows, newCols, fill) {
    const result = [];
    for (let i = 0; i < newRows; i++) {
      const row = [];
      for (let j = 0; j < newCols; j++) {
        row.push((i < mat.length && j < mat[i].length) ? mat[i][j] : fill);
      }
      result.push(row);
    }
    return result;
  },

  _resizeArray: function(arr, newLen, fill) {
    const result = [];
    for (let i = 0; i < newLen; i++) {
      result.push(i < arr.length ? arr[i] : fill);
    }
    return result;
  },

  onBankerInput: function(e) {
    const matrix = e.currentTarget.dataset.matrix;
    const row = parseInt(e.currentTarget.dataset.row, 10);
    const col = parseInt(e.currentTarget.dataset.col, 10);
    const parsed = parseInt(e.detail.value, 10);
    const val = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);

    const key = matrix === 'max' ? 'bankerMax' : 'bankerAllocation';
    const current = this.data[key];
    if (!current[row] || col < 0 || col >= current[row].length) return;
    const data = current.map(function(r) { return r.slice(); });
    data[row][col] = val;
    this.setData({
      [key]: data,
      bankerResult: null,
      bankerSafeSequenceText: '',
      bankerStepsDisplay: []
    });
    this._computeNeed();
  },

  onBankerAvailableInput: function(e) {
    const col = parseInt(e.currentTarget.dataset.col, 10);
    const parsed = parseInt(e.detail.value, 10);
    const val = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);

    const data = this.data.bankerAvailable.slice();
    if (col < 0 || col >= data.length) return;
    data[col] = val;
    this.setData({
      bankerAvailable: data,
      bankerResult: null,
      bankerSafeSequenceText: '',
      bankerStepsDisplay: []
    });
  },

  _computeNeed: function() {
    try {
      const need = calculateNeed(this.data.bankerMax, this.data.bankerAllocation);
      this.setData({ bankerNeed: need });
    } catch (err) {
      this.setData({
        bankerNeed: [],
        bankerResult: null,
        bankerSafeSequenceText: '',
        bankerStepsDisplay: []
      });
    }
  },

  onRunBankers: function() {
    try {
      const result = isSafeState(
        this.data.bankerMax,
        this.data.bankerAllocation,
        this.data.bankerAvailable
      );
      const stepsDisplay = result.steps.map(function(s) {
        return {
          process: s.process,
          needLEWork: s.needLEWork,
          needText: s.need.join(', '),
          workText: s.work.join(', '),
          newWorkText: s.newWork ? s.newWork.join(', ') : ''
        };
      });
      this.setData({
        bankerResult: result,
        bankerSafeSequenceText: result.safeSequence.join(' → '),
        bankerStepsDisplay: stepsDisplay
      });
    } catch (err) {
      wx.showToast({ title: err.message, icon: 'none' });
    }
  },

  onResetBankers: function() {
    const preset = BANKER_PRESETS[0];
    this.setData({
      processCount: preset.max.length,
      resourceCount: preset.max[0].length,
      bankerMax: preset.max.map(function(r) { return r.slice(); }),
      bankerAllocation: preset.allocation.map(function(r) { return r.slice(); }),
      bankerAvailable: preset.available.slice(),
      bankerResult: null,
      bankerSafeSequenceText: '',
      bankerStepsDisplay: []
    });
    this._computeNeed();
  },

  loadBankerPreset: function(e) {
    const preset = BANKER_PRESETS[e.currentTarget.dataset.index];
    this.setData({
      processCount: preset.max.length,
      resourceCount: preset.max[0].length,
      bankerMax: preset.max.map(function(r) { return r.slice(); }),
      bankerAllocation: preset.allocation.map(function(r) { return r.slice(); }),
      bankerAvailable: preset.available.slice(),
      bankerResult: null,
      bankerSafeSequenceText: '',
      bankerStepsDisplay: []
    });
    this._computeNeed();
  }
});
