const navTheme = require('../../utils/nav-theme');

const NODE_R = 20;
const CANVAS_RPX_W = 600;
const CANVAS_RPX_H = 500;
const MAX_SQ_ITEMS = 12;
const MAX_BST_NODES = 20;
const MIN_LAYOUT_SCALE = 0.35;

Page({
  behaviors: [navTheme.navThemeBehavior],
  data: {
    modes: [
      { key: 'bst', name: 'BST 树' },
      { key: 'stack-queue', name: '栈&队列' },
      { key: 'hash', name: '哈希表' },
      { key: 'graph', name: '图搜索' }
    ],
    currentMode: 'bst',

    // BST
    bstInput: '',
    hasBstNodes: false,

    // Stack & Queue
    sqType: 'stack',
    sqElements: [],
    sqInput: '',

    // Hash Table
    hashBuckets: [],
    activeHashBucket: -1,
    activeHashKey: '',
    hashInput: '',
    hashTableSize: 7,

    // Graph
    graphType: 'simple',

    // Control
    ready: false,
    playing: false,
    paused: false,
    stepIndex: -1,
    totalSteps: 0,
    stepDesc: '',
    speed: 5,
    // ℹ︎ 介绍
    toolId: 'ds-viz',
    showIntro: false
  },

  onLoad: function() {
    this._bst = require('../../utils/bst');
    this._graph = require('../../utils/graph');
    this._hashTable = require('../../utils/hash-table');
    this._canvasReady = false;
    this._bstRoot = null;
    this._bstPrevRoot = null;
    this._bstNodes = [];
    this._bstEdges = [];
    this._hashTableData = null;
    this._graphData = null;
    this._graphNodes = [];
    this._graphEdges = [];
    this._steps = [];
    this._sqSeq = 0;
    this._dragX = 0;
    this._dragY = 0;

    let winW = 375;
    let dpr = 2;
    try {
      const info = wx.getSystemInfoSync();
      if (info && info.windowWidth) winW = info.windowWidth;
      if (info && info.pixelRatio) dpr = info.pixelRatio;
    } catch (_e) {
      // fallback 375px / dpr 2
    }
    const rpxToPx = winW / 750;
    this._dpr = dpr;
    this._canvasW = Math.round(CANVAS_RPX_W * rpxToPx);
    this._canvasH = Math.round(CANVAS_RPX_H * rpxToPx);
    this._is2d = false;
    this._canvasNode = null;
    this._ctx = null;

    this._onThemeChange = () => {
      this._drawCanvas();
    };
    if (typeof wx.onThemeChange === 'function') {
      wx.onThemeChange(this._onThemeChange);
    }
  },

  onReady: function() {
    this._initCanvas();
  },

  onShow: function() {
    if (this._canvasReady) {
      this._drawCanvas();
    }
  },

  onUnload: function() {
    this._stopTimer();
    if (this._onThemeChange && typeof wx.offThemeChange === 'function') {
      wx.offThemeChange(this._onThemeChange);
    }
    this._onThemeChange = null;
  },

  _initCanvas: function() {
    const query = typeof this.createSelectorQuery === 'function' ? this.createSelectorQuery() : null;
    const nodeRef = query && typeof query.select === 'function' ? query.select('#vizCanvas') : null;
    if (nodeRef && typeof nodeRef.fields === 'function') {
      nodeRef.fields({ node: true, size: true }).exec((res) => {
        const info = res && res[0];
        if (info && info.node) {
          const canvas = info.node;
          const ctx = canvas.getContext('2d');
          const dpr = this._dpr || 2;
          const width = info.width || this._canvasW;
          const height = info.height || this._canvasH;
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);
          if (typeof ctx.scale === 'function') {
            ctx.scale(dpr, dpr);
          }
          this._canvasNode = canvas;
          this._canvasW = width;
          this._canvasH = height;
          this._ctx = ctx;
          this._is2d = true;
          this._canvasReady = true;
          this._drawCanvas();
          return;
        }
        this._initLegacyCanvas();
      });
      return;
    }
    this._initLegacyCanvas();
  },

  _initLegacyCanvas: function() {
    if (typeof wx.createCanvasContext === 'function') {
      this._ctx = wx.createCanvasContext('vizCanvas', this);
      this._is2d = false;
      this._canvasReady = true;
      this._drawCanvas();
    }
  },

  /* ========== Mode Switching ========== */

  onModeChange: function(e) {
    if (this.data.playing) return;
    const mode = e.currentTarget.dataset.mode;
    this._stopTimer();
    this._steps = [];
    this._dragX = 0;
    this._dragY = 0;

    const patch = {
      currentMode: mode,
      ready: false,
      playing: false,
      paused: false,
      stepIndex: -1,
      totalSteps: 0,
      stepDesc: '',
      activeHashBucket: -1,
      activeHashKey: ''
    };

    if (mode === 'hash') {
      if (!this._hashTableData) {
        this._hashTableData = this._hashTable.createHashTable(this.data.hashTableSize);
      }
      patch.hashBuckets = this._hashTableData.buckets;
    } else if (mode === 'bst') {
      patch.ready = this._bstNodes.length > 0;
      patch.hasBstNodes = this._bstNodes.length > 0;
    } else if (mode === 'stack-queue') {
      patch.ready = this.data.sqElements.length > 0;
    }

    this.setData(patch, () => {
      if (mode === 'graph') {
        if (!this._graphData) {
          this._initGraph();
        } else {
          this.setData({ ready: true });
          this._drawCanvas();
        }
      } else if (mode === 'bst') {
        this._drawCanvas();
      }
    });
  },

  /* ========== Canvas Drag ========== */

  onCanvasTouchStart: function(e) {
    if (!e.touches || e.touches.length === 0) return;
    const t = e.touches[0];
    this._dragStartX = t.clientX;
    this._dragStartY = t.clientY;
    this._dragOriginX = this._dragX;
    this._dragOriginY = this._dragY;
    this._isDragging = false;
  },

  onCanvasTouchMove: function(e) {
    if (!e.touches || e.touches.length === 0) return;
    const t = e.touches[0];
    const dx = t.clientX - this._dragStartX;
    const dy = t.clientY - this._dragStartY;
    if (!this._isDragging && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
      this._isDragging = true;
    }
    if (this._isDragging) {
      this._dragX = this._dragOriginX + dx;
      this._dragY = this._dragOriginY + dy;
      this._drawCanvas();
    }
  },

  onCanvasTouchEnd: function() {
    this._isDragging = false;
  },

  /* ========== Canvas Drawing ========== */

  _setFill: function(ctx, color) {
    if (this._is2d) {
      ctx.fillStyle = color;
    } else {
      ctx.setFillStyle(color);
    }
  },

  _setStroke: function(ctx, color) {
    if (this._is2d) {
      ctx.strokeStyle = color;
    } else {
      ctx.setStrokeStyle(color);
    }
  },

  _setLineWidth: function(ctx, width) {
    if (this._is2d) {
      ctx.lineWidth = width;
    } else {
      ctx.setLineWidth(width);
    }
  },

  _setFont: function(ctx, size) {
    if (this._is2d) {
      ctx.font = '500 ' + size + 'px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
    } else {
      ctx.setFontSize(size);
      ctx.setTextAlign('center');
      ctx.setTextBaseline('middle');
    }
  },

  _getCanvasPalette: function() {
    const dark = navTheme.currentTheme() === 'dark';
    return dark
      ? {
        nodeBg: '#262626',
        nodeStroke: '#666666',
        nodeText: '#faf9f5',
        edge: '#666666',
        visitedEdge: '#6fb7ff',
        visitOrder: '#e89a7e'
      }
      : {
        nodeBg: '#efe9de',
        nodeStroke: '#8a8580',
        nodeText: '#141413',
        edge: '#8a8580',
        visitedEdge: '#2b6f8f',
        visitOrder: '#a9583e'
      };
  },

  _drawCanvas: function() {
    if (!this._canvasReady || !this._ctx) return;
    const ctx = this._ctx;
    ctx.clearRect(0, 0, this._canvasW, this._canvasH);

    if (this.data.currentMode === 'bst') {
      this._drawTree(ctx);
    } else if (this.data.currentMode === 'graph') {
      this._drawGraphOnCanvas(ctx);
    }

    if (!this._is2d && typeof ctx.draw === 'function') {
      ctx.draw();
    }
  },

  _computeScale: function(nodes) {
    if (!nodes || nodes.length === 0) return { scale: 1, ox: 0, oy: 0, radius: NODE_R };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].x < minX) minX = nodes[i].x;
      if (nodes[i].x > maxX) maxX = nodes[i].x;
      if (nodes[i].y < minY) minY = nodes[i].y;
      if (nodes[i].y > maxY) maxY = nodes[i].y;
    }
    const pad = Math.min(34, Math.floor(Math.min(this._canvasW, this._canvasH) * 0.14));
    const availW = Math.max(40, this._canvasW - 2 * pad);
    const availH = Math.max(40, this._canvasH - 2 * pad);
    const spanX = maxX - minX;
    const spanY = maxY - minY;
    const scaleX = spanX > 0 ? availW / spanX : 1;
    const scaleY = spanY > 0 ? availH / spanY : 1;
    const scale = Math.max(MIN_LAYOUT_SCALE, Math.min(1, scaleX, scaleY));
    const radius = Math.max(10, Math.min(NODE_R, Math.round(NODE_R * scale)));
    const scaledW = spanX * scale;
    const scaledH = spanY * scale;
    let ox;
    if (scaledW <= availW) {
      ox = pad + (availW - scaledW) / 2 - minX * scale;
    } else {
      let rootX = (minX + maxX) / 2;
      for (let k = 0; k < nodes.length; k++) {
        if (nodes[k].y === minY) {
          rootX = nodes[k].x;
          break;
        }
      }
      ox = pad + availW / 2 - rootX * scale;
    }
    const oy = scaledH <= availH
      ? pad + (availH - scaledH) / 2 - minY * scale
      : pad - minY * scale;
    return { scale: scale, ox: ox, oy: oy, radius: radius };
  },

  /* ========== BST Visualization ========== */

  _countBstNodes: function(node) {
    if (!node) return 0;
    return 1 + this._countBstNodes(node.left) + this._countBstNodes(node.right);
  },

  _syncBstRender: function(root, keepReady) {
    if (!root) {
      this._bstNodes = [];
      this._bstEdges = [];
      const patch = { hasBstNodes: false };
      if (!keepReady) {
        patch.ready = false;
      }
      this.setData(patch);
      this._drawCanvas();
      return;
    }
    const layout = this._bst.layoutTree(root);
    this._bstNodes = layout.nodes;
    this._bstEdges = layout.edges;
    this.setData({
      hasBstNodes: layout.nodes.length > 0,
      ready: keepReady || layout.nodes.length > 0
    });
    this._drawCanvas();
  },

  _drawTree: function(ctx) {
    const nodes = this._bstNodes;
    const edges = this._bstEdges;
    if (nodes.length === 0) return;

    const palette = this._getCanvasPalette();
    const t = this._computeScale(nodes);
    const s = t.scale;
    const ox = t.ox + (this._dragX || 0);
    const oy = t.oy + (this._dragY || 0);
    const r = t.radius;

    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      ctx.beginPath();
      ctx.moveTo(e.x1 * s + ox, e.y1 * s + oy);
      ctx.lineTo(e.x2 * s + ox, e.y2 * s + oy);
      this._setStroke(ctx, e.state === 'highlight' ? '#cc785c' : palette.edge);
      this._setLineWidth(ctx, e.state === 'highlight' ? 3 : 2);
      ctx.stroke();
    }

    for (let j = 0; j < nodes.length; j++) {
      const n = nodes[j];
      const cx = n.x * s + ox;
      const cy = n.y * s + oy;
      const st = n.state || 'normal';

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      if (st === 'comparing') {
        this._setFill(ctx, '#267a6b');
      } else if (st === 'inserting') {
        this._setFill(ctx, '#a9583e');
      } else if (st === 'deleting') {
        this._setFill(ctx, '#b83232');
      } else if (st === 'visited') {
        this._setFill(ctx, '#2b6f8f');
      } else if (st === 'found') {
        this._setFill(ctx, '#2a7d43');
      } else {
        this._setFill(ctx, palette.nodeBg);
      }
      ctx.fill();
      if (st === 'normal') {
        this._setStroke(ctx, palette.nodeStroke);
        this._setLineWidth(ctx, 2);
        ctx.stroke();
      }

      this._setFill(ctx, st === 'normal' ? palette.nodeText : '#ffffff');
      this._setFont(ctx, Math.max(10, Math.round(r * 0.7)));
      ctx.fillText(String(n.value), cx, cy);
    }
  },

  _highlightPathInMemory: function(path, state) {
    const nodes = this._bstNodes.map(function(n) {
      let newState;
      if (path.indexOf(n.value) !== -1) {
        newState = state;
      } else if (state === 'visited' && n.state === 'visited') {
        newState = 'visited';
      } else {
        newState = 'normal';
      }
      return Object.assign({}, n, { state: newState });
    });
    const edges = this._bstEdges.map(function(e) {
      let n1 = null;
      let n2 = null;
      for (let k = 0; k < nodes.length; k++) {
        if (Math.abs(nodes[k].x - e.x1) < 1 && Math.abs(nodes[k].y - e.y1) < 1) n1 = nodes[k];
        if (Math.abs(nodes[k].x - e.x2) < 1 && Math.abs(nodes[k].y - e.y2) < 1) n2 = nodes[k];
      }
      const newState = (n1 && n2 && path.indexOf(n1.value) !== -1 && path.indexOf(n2.value) !== -1)
        ? 'highlight'
        : 'normal';
      return Object.assign({}, e, { state: newState });
    });
    this._bstNodes = nodes;
    this._bstEdges = edges;
  },

  _resetHighlights: function() {
    this._bstNodes = this._bstNodes.map(function(n) {
      return Object.assign({}, n, { state: 'normal' });
    });
    this._bstEdges = this._bstEdges.map(function(e) {
      return Object.assign({}, e, { state: 'normal' });
    });
    this._drawCanvas();
  },

  _applyBstStep: function(step, skipDraw) {
    if (step.type === 'compare' || step.type === 'not-found') {
      this._highlightPathInMemory(step.path || [], 'comparing');
    } else if (step.type === 'found') {
      this._highlightPathInMemory(step.path || [], 'found');
    } else if (step.type === 'insert') {
      const targetRoot = step.treeSnapshot || this._bstRoot;
      if (targetRoot) {
        const layout = this._bst.layoutTree(targetRoot);
        this._bstNodes = layout.nodes;
        this._bstEdges = layout.edges;
      }
      this._highlightPathInMemory(step.path || [], 'inserting');
    } else if (step.type === 'delete' || step.type === 'replace') {
      this._highlightPathInMemory(step.path || [], 'deleting');
    } else if (step.type === 'visit') {
      this._highlightPathInMemory(step.path || [], 'visited');
    } else if (step.type === 'done') {
      const finalRoot = step.treeSnapshot !== undefined ? step.treeSnapshot : this._bstRoot;
      if (finalRoot) {
        const layout = this._bst.layoutTree(finalRoot);
        this._bstNodes = layout.nodes;
        this._bstEdges = layout.edges;
      } else {
        this._bstNodes = [];
        this._bstEdges = [];
      }
    }
    if (!skipDraw) this._drawCanvas();
  },

  onBstInput: function(e) { this.setData({ bstInput: e.detail.value }); },

  onBstInsert: function() {
    const num = parseInt(this.data.bstInput, 10);
    if (isNaN(num) || num < 1 || num > 99) {
      wx.showToast({ title: '请输入 1-99 的数字', icon: 'none' });
      return;
    }
    if (this._countBstNodes(this._bstRoot) >= MAX_BST_NODES) {
      wx.showToast({ title: '最多容纳 ' + MAX_BST_NODES + ' 个节点', icon: 'none' });
      return;
    }
    this._stopTimer();
    this._bstPrevRoot = this._bstRoot;
    const result = this._bst.insertNode(this._bstRoot, num);
    this._bstRoot = result.root;
    this._steps = result.steps;
    // 先展示插入前树态（空树时展示插入后结构占位），播放时推进
    this._syncBstRender(this._bstPrevRoot || result.root, true);
    this.setData({
      bstInput: '',
      totalSteps: result.steps.length,
      stepIndex: -1,
      stepDesc: '插入 ' + num + '，点击 ▶ 播放',
      playing: false,
      paused: false,
      ready: true
    });
  },

  onBstSearch: function() {
    const num = parseInt(this.data.bstInput, 10);
    if (isNaN(num)) { wx.showToast({ title: '请输入数字', icon: 'none' }); return; }
    if (!this._bstRoot) { wx.showToast({ title: '树为空', icon: 'none' }); return; }
    this._stopTimer();
    this._bstPrevRoot = this._bstRoot;
    const steps = this._bst.searchNode(this._bstRoot, num);
    this._steps = steps;
    this._syncBstRender(this._bstRoot, true);
    this.setData({
      totalSteps: steps.length,
      stepIndex: -1,
      stepDesc: '查找 ' + num + '，点击 ▶ 播放',
      playing: false,
      paused: false,
      ready: true
    });
  },

  onBstDelete: function() {
    const num = parseInt(this.data.bstInput, 10);
    if (isNaN(num)) { wx.showToast({ title: '请输入数字', icon: 'none' }); return; }
    if (!this._bstRoot) { wx.showToast({ title: '树为空', icon: 'none' }); return; }
    this._stopTimer();
    this._bstPrevRoot = this._bstRoot;
    const result = this._bst.deleteNode(this._bstRoot, num);
    this._bstRoot = result.root;
    this._steps = result.steps;
    // 保留删除前画面，播放至 done 步切换到删除后终态
    this._syncBstRender(this._bstPrevRoot, true);
    this.setData({
      bstInput: '',
      totalSteps: result.steps.length,
      stepIndex: -1,
      stepDesc: '删除 ' + num + '，点击 ▶ 播放',
      playing: false,
      paused: false,
      ready: result.steps.length > 0
    });
  },

  onBstTraverse: function(e) {
    if (!this._bstRoot) { wx.showToast({ title: '树为空', icon: 'none' }); return; }
    this._stopTimer();
    this._bstPrevRoot = this._bstRoot;
    const order = e.currentTarget.dataset.order;
    const steps = this._bst.traverseTree(this._bstRoot, order);
    this._steps = steps;
    this._syncBstRender(this._bstRoot, true);
    const names = { pre: '前序', in: '中序', post: '后序', level: '层序' };
    this.setData({
      totalSteps: steps.length,
      stepIndex: -1,
      stepDesc: names[order] + '遍历，点击 ▶ 播放',
      playing: false,
      paused: false,
      ready: true
    });
  },

  _bstRandomNum: function(root) {
    const existing = {};
    (function collect(n) {
      if (!n) return;
      existing[n.value] = true;
      collect(n.left);
      collect(n.right);
    })(root);
    let tries = 0;
    let num;
    do {
      num = Math.floor(Math.random() * 99) + 1;
      tries++;
    } while (existing[num] && tries < 100);
    return num;
  },

  onBstRandom: function() {
    if (this._countBstNodes(this._bstRoot) >= MAX_BST_NODES) {
      wx.showToast({ title: '最多容纳 ' + MAX_BST_NODES + ' 个节点', icon: 'none' });
      return;
    }
    const num = this._bstRandomNum(this._bstRoot);
    this.setData({ bstInput: String(num) });
    this.onBstInsert();
  },

  onBstRandomBatch: function() {
    const remaining = MAX_BST_NODES - this._countBstNodes(this._bstRoot);
    if (remaining <= 0) {
      wx.showToast({ title: '最多容纳 ' + MAX_BST_NODES + ' 个节点', icon: 'none' });
      return;
    }
    this._stopTimer();
    const count = Math.min(5, remaining);
    let root = this._bstRoot;
    const inserted = [];
    for (let i = 0; i < count; i++) {
      const num = this._bstRandomNum(root);
      const result = this._bst.insertNode(root, num);
      root = result.root;
      inserted.push(num);
    }
    this._bstRoot = root;
    this._bstPrevRoot = root;
    this._steps = [];
    this._syncBstRender(root, true);
    this.setData({
      bstInput: '',
      totalSteps: 0,
      stepIndex: -1,
      stepDesc: '批量插入 ' + inserted.join(', ') + '，共 ' + inserted.length + ' 个',
      playing: false,
      paused: false,
      ready: true
    });
  },

  /* ========== Stack & Queue ========== */

  _nextSqId: function() {
    this._sqSeq = (this._sqSeq || 0) + 1;
    return 'sq-' + this._sqSeq;
  },

  _cloneSq: function(arr) {
    return arr.map(function(el) {
      return { id: el.id, value: el.value, state: el.state };
    });
  },

  onSqRandom: function() {
    const num = Math.floor(Math.random() * 99) + 1;
    this.setData({ sqInput: String(num) });
    if (this.data.sqType === 'stack') {
      this.onSqPush();
    } else {
      this.onSqEnqueue();
    }
  },

  onSqRandomBatch: function() {
    const current = this._cloneSq(this.data.sqElements).map(function(el) {
      return Object.assign({}, el, { state: 'normal' });
    });
    const remaining = MAX_SQ_ITEMS - current.length;
    if (remaining <= 0) {
      wx.showToast({ title: '最多容纳 ' + MAX_SQ_ITEMS + ' 个元素', icon: 'none' });
      return;
    }
    const count = Math.min(5, remaining);
    const inserted = [];
    for (let i = 0; i < count; i++) {
      const num = Math.floor(Math.random() * 99) + 1;
      current.push({ id: this._nextSqId(), value: num, state: 'normal' });
      inserted.push(num);
    }
    this._stopTimer();
    this._steps = [];
    const label = this.data.sqType === 'stack' ? 'Push' : 'Enqueue';
    this.setData({
      sqElements: current,
      sqInput: '',
      totalSteps: 0,
      stepIndex: -1,
      stepDesc: label + ' ' + inserted.join(', ') + '，共 ' + inserted.length + ' 个',
      ready: true,
      playing: false,
      paused: false
    });
  },

  onSqTypeChange: function(e) {
    if (this.data.playing) return;
    this._stopTimer();
    this._steps = [];
    this.setData({
      sqType: e.currentTarget.dataset.type,
      sqElements: [],
      stepIndex: -1,
      totalSteps: 0,
      stepDesc: '',
      ready: false,
      playing: false,
      paused: false
    });
  },

  onSqInput: function(e) { this.setData({ sqInput: e.detail.value }); },

  onSqPush: function() {
    const num = parseInt(this.data.sqInput, 10);
    if (isNaN(num) || num < 1 || num > 99) { wx.showToast({ title: '请输入 1-99', icon: 'none' }); return; }
    if (this.data.sqElements.length >= MAX_SQ_ITEMS) {
      wx.showToast({ title: '栈已满（上限 ' + MAX_SQ_ITEMS + '）', icon: 'none' });
      return;
    }
    this._stopTimer();
    const baseElems = this._cloneSq(this.data.sqElements).map(function(el) {
      return Object.assign({}, el, { state: 'normal' });
    });
    const newEl = { id: this._nextSqId(), value: num, state: 'highlight' };
    const afterPush = baseElems.concat([newEl]);
    const settled = afterPush.map(function(el) { return Object.assign({}, el, { state: 'normal' }); });
    const steps = [
      { type: 'push', value: num, elements: afterPush, description: 'Push ' + num + ' 到栈顶' },
      { type: 'done', elements: settled, description: '操作完成' }
    ];
    this._steps = steps;
    this._sqPrevElements = baseElems;
    this.setData({
      sqElements: afterPush,
      sqInput: '',
      totalSteps: steps.length,
      stepIndex: -1,
      stepDesc: 'Push ' + num + '，点击 ▶ 播放',
      ready: true,
      playing: false,
      paused: false
    });
  },

  onSqPop: function() {
    if (this.data.sqElements.length === 0) { wx.showToast({ title: '栈为空', icon: 'none' }); return; }
    this._stopTimer();
    const baseElems = this._cloneSq(this.data.sqElements).map(function(el) {
      return Object.assign({}, el, { state: 'normal' });
    });
    const removing = this._cloneSq(baseElems);
    const val = removing[removing.length - 1].value;
    removing[removing.length - 1].state = 'removing';
    const afterPop = baseElems.slice(0, -1);
    const steps = [
      { type: 'pop', value: val, elements: removing, description: 'Pop ' + val + ' 从栈顶' },
      { type: 'done', elements: afterPop, description: '操作完成' }
    ];
    this._steps = steps;
    this._sqPrevElements = baseElems;
    this.setData({
      sqElements: afterPop,
      totalSteps: steps.length,
      stepIndex: -1,
      stepDesc: 'Pop ' + val + '，点击 ▶ 播放',
      ready: true,
      playing: false,
      paused: false
    });
  },

  onSqEnqueue: function() {
    const num = parseInt(this.data.sqInput, 10);
    if (isNaN(num) || num < 1 || num > 99) { wx.showToast({ title: '请输入 1-99', icon: 'none' }); return; }
    if (this.data.sqElements.length >= MAX_SQ_ITEMS) {
      wx.showToast({ title: '队列已满（上限 ' + MAX_SQ_ITEMS + '）', icon: 'none' });
      return;
    }
    this._stopTimer();
    const baseElems = this._cloneSq(this.data.sqElements).map(function(el) {
      return Object.assign({}, el, { state: 'normal' });
    });
    const newEl = { id: this._nextSqId(), value: num, state: 'highlight' };
    const afterEnq = baseElems.concat([newEl]);
    const settled = afterEnq.map(function(el) { return Object.assign({}, el, { state: 'normal' }); });
    const steps = [
      { type: 'enqueue', value: num, elements: afterEnq, description: 'Enqueue ' + num + ' 到队尾' },
      { type: 'done', elements: settled, description: '操作完成' }
    ];
    this._steps = steps;
    this._sqPrevElements = baseElems;
    this.setData({
      sqElements: afterEnq,
      sqInput: '',
      totalSteps: steps.length,
      stepIndex: -1,
      stepDesc: 'Enqueue ' + num + '，点击 ▶ 播放',
      ready: true,
      playing: false,
      paused: false
    });
  },

  onSqDequeue: function() {
    if (this.data.sqElements.length === 0) { wx.showToast({ title: '队列为空', icon: 'none' }); return; }
    this._stopTimer();
    const baseElems = this._cloneSq(this.data.sqElements).map(function(el) {
      return Object.assign({}, el, { state: 'normal' });
    });
    const removing = this._cloneSq(baseElems);
    const val = removing[0].value;
    removing[0].state = 'removing';
    const afterDeq = baseElems.slice(1);
    const steps = [
      { type: 'dequeue', value: val, elements: removing, description: 'Dequeue ' + val + ' 从队首' },
      { type: 'done', elements: afterDeq, description: '操作完成' }
    ];
    this._steps = steps;
    this._sqPrevElements = baseElems;
    this.setData({
      sqElements: afterDeq,
      totalSteps: steps.length,
      stepIndex: -1,
      stepDesc: 'Dequeue ' + val + '，点击 ▶ 播放',
      ready: true,
      playing: false,
      paused: false
    });
  },

  /* ========== Hash Table ========== */

  _hashRandomKey: function() {
    const chars = 'abcdefghijklmnopqrstuvwxyz';
    const len = Math.floor(Math.random() * 4) + 3;
    let key = '';
    for (let i = 0; i < len; i++) {
      key += chars[Math.floor(Math.random() * chars.length)];
    }
    return key;
  },

  onHashRandom: function() {
    const key = this._hashRandomKey();
    this.setData({ hashInput: key });
    this.onHashInsert();
  },

  onHashRandomBatch: function() {
    const count = 5;
    let table = this._hashTableData || this._hashTable.createHashTable(this.data.hashTableSize);
    const inserted = [];
    for (let i = 0; i < count; i++) {
      const key = this._hashRandomKey();
      const result = this._hashTable.htInsert(table, key, key);
      table = result.table;
      inserted.push(key);
    }
    this._stopTimer();
    this._hashTableData = table;
    this._steps = [];
    this.setData({
      hashBuckets: table.buckets,
      activeHashBucket: -1,
      activeHashKey: '',
      hashInput: '',
      totalSteps: 0,
      stepIndex: -1,
      stepDesc: '批量插入 ' + inserted.join(', ') + '，共 ' + inserted.length + ' 个',
      ready: true,
      playing: false,
      paused: false
    });
  },

  onHashInput: function(e) { this.setData({ hashInput: e.detail.value }); },

  onHashInsert: function() {
    const key = this.data.hashInput.trim();
    if (!key) { wx.showToast({ title: '请输入 key', icon: 'none' }); return; }
    this._stopTimer();
    const table = this._hashTableData || this._hashTable.createHashTable(this.data.hashTableSize);
    const result = this._hashTable.htInsert(table, key, key);
    this._hashTableData = result.table;
    this._steps = result.steps;
    this.setData({
      hashBuckets: result.table.buckets,
      activeHashBucket: -1,
      activeHashKey: '',
      hashInput: '',
      totalSteps: result.steps.length,
      stepIndex: -1,
      stepDesc: '插入 "' + key + '"，点击 ▶ 播放',
      ready: true,
      playing: false,
      paused: false
    });
  },

  onHashSearch: function() {
    const key = this.data.hashInput.trim();
    if (!key) { wx.showToast({ title: '请输入 key', icon: 'none' }); return; }
    const table = this._hashTableData;
    if (!table || table.count === 0) { wx.showToast({ title: '表为空', icon: 'none' }); return; }
    this._stopTimer();
    const result = this._hashTable.htSearch(table, key);
    this._steps = result.steps;
    this.setData({
      hashInput: '',
      activeHashBucket: -1,
      activeHashKey: '',
      totalSteps: result.steps.length,
      stepIndex: -1,
      stepDesc: '查找 "' + key + '"，点击 ▶ 播放',
      ready: true,
      playing: false,
      paused: false
    });
  },

  _buildHashPatch: function(step) {
    const patch = {};
    if (step.tableSnapshot) {
      patch.hashBuckets = step.tableSnapshot.buckets;
    }
    if (step.type === 'done') {
      patch.activeHashBucket = -1;
      patch.activeHashKey = '';
    } else {
      patch.activeHashBucket = typeof step.bucketIndex === 'number' ? step.bucketIndex : -1;
      patch.activeHashKey = step.key || '';
    }
    return patch;
  },

  /* ========== Graph ========== */

  _initGraph: function(type) {
    const t = type || this.data.graphType;
    const g = this._graph.createSampleGraph(t);
    this._graphData = g;
    this._graphNodes = g.nodes;
    this._graphEdges = g.edges;
    this.setData({ graphType: t, ready: true });
    this._drawCanvas();
  },

  onGraphTypeChange: function(e) {
    if (this.data.playing) return;
    this._stopTimer();
    this._steps = [];
    this._initGraph(e.currentTarget.dataset.type);
    this.setData({ stepIndex: -1, totalSteps: 0, stepDesc: '', playing: false, paused: false });
  },

  onGraphBfs: function() {
    if (!this._graphData) return;
    this._stopTimer();
    const clean = this._graph.cloneGraph(this._graphData);
    this._graphNodes = clean.nodes;
    this._graphEdges = clean.edges;
    this._drawCanvas();
    const steps = this._graph.bfs(this._graphData, this._graphData.nodes[0].id);
    this._steps = steps;
    this.setData({
      totalSteps: steps.length,
      stepIndex: -1,
      stepDesc: 'BFS 从 ' + this._graphData.nodes[0].id + ' 开始，点击 ▶ 播放',
      ready: true,
      playing: false,
      paused: false
    });
  },

  onGraphDfs: function() {
    if (!this._graphData) return;
    this._stopTimer();
    const clean = this._graph.cloneGraph(this._graphData);
    this._graphNodes = clean.nodes;
    this._graphEdges = clean.edges;
    this._drawCanvas();
    const steps = this._graph.dfs(this._graphData, this._graphData.nodes[0].id);
    this._steps = steps;
    this.setData({
      totalSteps: steps.length,
      stepIndex: -1,
      stepDesc: 'DFS 从 ' + this._graphData.nodes[0].id + ' 开始，点击 ▶ 播放',
      ready: true,
      playing: false,
      paused: false
    });
  },

  _drawGraphOnCanvas: function(ctx) {
    const nodes = this._graphNodes;
    const edges = this._graphEdges;
    if (nodes.length === 0) return;

    const palette = this._getCanvasPalette();
    const t = this._computeScale(nodes);
    const s = t.scale;
    const ox = t.ox + (this._dragX || 0);
    const oy = t.oy + (this._dragY || 0);
    const r = t.radius;

    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      let n1 = null;
      let n2 = null;
      for (let j = 0; j < nodes.length; j++) {
        if (nodes[j].id === e.from) n1 = nodes[j];
        if (nodes[j].id === e.to) n2 = nodes[j];
      }
      if (n1 && n2) {
        ctx.beginPath();
        ctx.moveTo(n1.x * s + ox, n1.y * s + oy);
        ctx.lineTo(n2.x * s + ox, n2.y * s + oy);
        this._setStroke(ctx, e.state === 'visited' ? palette.visitedEdge : palette.edge);
        this._setLineWidth(ctx, e.state === 'visited' ? 3 : 2);
        ctx.stroke();
      }
    }

    for (let k = 0; k < nodes.length; k++) {
      const n = nodes[k];
      const cx = n.x * s + ox;
      const cy = n.y * s + oy;
      const st = n.state || 'normal';

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      if (st === 'current') {
        this._setFill(ctx, '#a9583e');
      } else if (st === 'visited') {
        this._setFill(ctx, '#2b6f8f');
      } else {
        this._setFill(ctx, palette.nodeBg);
      }
      ctx.fill();
      if (st === 'normal') {
        this._setStroke(ctx, palette.nodeStroke);
        this._setLineWidth(ctx, 2);
        ctx.stroke();
      }

      this._setFill(ctx, st === 'normal' ? palette.nodeText : '#ffffff');
      this._setFont(ctx, Math.max(10, Math.round(r * 0.7)));
      ctx.fillText(n.id, cx, cy);

      if (n.visitOrder > 0) {
        this._setFill(ctx, palette.visitOrder);
        this._setFont(ctx, 10);
        ctx.fillText(String(n.visitOrder), cx, cy - r - 8);
      }
    }
  },

  /* ========== Common Controls ========== */

  onSpeedChange: function(e) { this.setData({ speed: e.detail.value }); },

  _stopTimer: function() {
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
  },

  onPlay: function() {
    if (!this.data.ready || !this._steps || this._steps.length === 0) return;
    this._stopTimer();
    if (this.data.stepIndex >= this.data.totalSteps - 1) {
      this._resetPlaybackState();
      this.setData({ stepIndex: -1 });
    }
    this.setData({ playing: true, paused: false });
    this._playNext();
  },

  _playNext: function() {
    this._stopTimer();
    if (!this.data.playing || this.data.paused) return;
    const steps = this._steps || [];
    const idx = this.data.stepIndex + 1;
    if (idx >= steps.length) { this.setData({ playing: false }); return; }
    const step = steps[idx];
    const isDone = step.type === 'done';
    const patch = {
      stepIndex: idx,
      stepDesc: step.description || step.desc || '',
      playing: !isDone
    };
    const mode = this.data.currentMode;
    if (mode === 'bst') {
      this._applyBstStep(step);
      patch.hasBstNodes = this._bstNodes.length > 0;
    } else if (mode === 'stack-queue') {
      if (step.elements) patch.sqElements = step.elements;
    } else if (mode === 'hash') {
      Object.assign(patch, this._buildHashPatch(step));
    } else if (mode === 'graph') {
      if (step.graphSnapshot) {
        this._graphNodes = step.graphSnapshot.nodes;
        this._graphEdges = step.graphSnapshot.edges;
        this._drawCanvas();
      }
    }
    this.setData(patch);
    if (!isDone) {
      const delay = Math.max(50, 800 - this.data.speed * 80);
      this._timer = setTimeout(() => {
        this._timer = null;
        this._playNext();
      }, delay);
    }
  },

  onPause: function() {
    this._stopTimer();
    this.setData({ paused: true, playing: false });
  },

  onStepPrev: function() {
    if (!this._steps || this.data.stepIndex <= 0) return;
    this.onPause();
    this._replayToIndex(this.data.stepIndex - 1);
  },

  onStepNext: function() {
    if (!this._steps || this._steps.length === 0) return;
    this.onPause();
    const idx = this.data.stepIndex + 1;
    if (idx >= this.data.totalSteps) return;
    this._replayToIndex(idx);
  },

  _resetPlaybackState: function() {
    const mode = this.data.currentMode;
    if (mode === 'bst') {
      const baseRoot = this._bstPrevRoot !== undefined ? this._bstPrevRoot : this._bstRoot;
      if (baseRoot) {
        const layout = this._bst.layoutTree(baseRoot);
        this._bstNodes = layout.nodes;
        this._bstEdges = layout.edges;
      } else {
        this._bstNodes = [];
        this._bstEdges = [];
      }
    } else if (mode === 'graph' && this._graphData) {
      const clean = this._graph.cloneGraph(this._graphData);
      this._graphNodes = clean.nodes;
      this._graphEdges = clean.edges;
    }
  },

  _replayToIndex: function(targetIdx) {
    const steps = this._steps || [];
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    const mode = this.data.currentMode;
    this._resetPlaybackState();

    const patch = {
      stepIndex: targetIdx,
      stepDesc: steps[targetIdx].description || steps[targetIdx].desc || ''
    };

    if (mode === 'bst') {
      for (let i = 0; i <= targetIdx; i++) {
        this._applyBstStep(steps[i], true);
      }
      patch.hasBstNodes = this._bstNodes.length > 0;
      this._drawCanvas();
    } else if (mode === 'stack-queue') {
      const targetStep = steps[targetIdx];
      if (targetStep.elements) {
        patch.sqElements = targetStep.elements;
      } else if (this._sqPrevElements) {
        patch.sqElements = this._sqPrevElements;
      }
    } else if (mode === 'hash') {
      Object.assign(patch, this._buildHashPatch(steps[targetIdx]));
    } else if (mode === 'graph') {
      const snap = steps[targetIdx].graphSnapshot;
      if (snap) {
        this._graphNodes = snap.nodes;
        this._graphEdges = snap.edges;
      }
      this._drawCanvas();
    }

    this.setData(patch);
  },

  onReset: function() {
    this._stopTimer();
    this._steps = [];
    this._dragX = 0;
    this._dragY = 0;
    const mode = this.data.currentMode;
    const patch = {
      stepIndex: -1,
      totalSteps: 0,
      stepDesc: '',
      playing: false,
      paused: false,
      activeHashBucket: -1,
      activeHashKey: ''
    };
    if (mode === 'bst') {
      this._bstRoot = null;
      this._bstPrevRoot = null;
      this._bstNodes = [];
      this._bstEdges = [];
      patch.ready = false;
      patch.hasBstNodes = false;
      this._drawCanvas();
    } else if (mode === 'stack-queue') {
      this._sqPrevElements = null;
      patch.sqElements = [];
      patch.ready = false;
    } else if (mode === 'hash') {
      const table = this._hashTable.createHashTable(this.data.hashTableSize);
      this._hashTableData = table;
      patch.hashBuckets = table.buckets;
      patch.ready = false;
    } else if (mode === 'graph') {
      this._initGraph();
    }
    this.setData(patch);
  },

  // ℹ︎ 介绍入口
  showIntro: function() {
    this.setData({ showIntro: true });
  },
  onIntroClose: function() {
    this.setData({ showIntro: false }, () => {
      this._drawCanvas();
    });
  },
  onIntroEnter: function() {
    this.setData({ showIntro: false }, () => {
      this._drawCanvas();
    });
  }
});
