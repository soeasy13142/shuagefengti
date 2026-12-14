const { parseExpression, _resetIdCounter } = require('../../utils/ast-parser');
const {
  evaluateAST, annotateTypes, getSdtRules, applySdtStep
} = require('../../utils/ast-eval');
const { layoutTree, NODE_WIDTH, NODE_HEIGHT, H_GAP, V_GAP } = require('../../utils/ast-draw');

const PRESETS = [
  { label: '简单加法', expr: '3 + 4' },
  { label: '乘法优先', expr: '3 + 4 * 2' },
  { label: '括号优先', expr: '(3 + 4) * 2' },
  { label: '除零测试', expr: '7 / 0' },
  { label: '复杂嵌套', expr: '3 + 4 * (5 - 2)' }
];

const PRESET_LABELS = PRESETS.map(function(p) { return p.label; });

/** Node type to color mapping (WCAG AA >= 4.5:1 against #faf9f5) */
const NODE_COLORS = {
  NUM: '#4f6d2c',
  ID: '#7d4e2d',
  PAREN: '#2e6b7e',
  NEG: '#744c7c',
  ADD: '#a9583e',
  SUB: '#a9583e',
  MUL: '#a9583e',
  DIV: '#a9583e'
};

function getNodeColor(type) {
  return NODE_COLORS[type] || '#5e5a56';
}

function formatNodeVal(val) {
  if (val === undefined) { return undefined; }
  if (typeof val === 'string') {
    if (val.indexOf('division by zero') !== -1) {
      return 'ERR (÷0)';
    }
    if (val.indexOf('Error') === 0) {
      return 'ERR';
    }
  }
  return '= ' + val;
}

const LAYOUT_OPTS = {
  nodeWidth: NODE_WIDTH,
  nodeHeight: NODE_HEIGHT,
  hGap: H_GAP,
  vGap: V_GAP
};

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    // 输入
    exprInput: '',
    presetLabels: PRESET_LABELS,
    presetIndex: -1,

    // 解析结果
    tokens: [],
    highlightedToken: -1,
    astData: null,   // flat list for wxml rendering
    astEdges: [],
    evalResult: null,
    isEvalError: false,
    errorMessage: '',

    // 步骤
    steps: [],
    currentStep: -1,
    totalSteps: 0,
    sdtStepIndex: -1,
    sdtDescription: '',
    parsePhase: 'input', // 'input' | 'tokens' | 'ast' | 'sdt'
    sdtRules: [],

    // 树渲染
    canvasWidth: 700,
    treeWidth: 0,
    treeHeight: 0,

    // UI 状态
    showAttributes: true,
    showTypes: true,

    // 语法错误
    showError: false,
    errorText: ''
  },

  onLoad: function() {
    this._ast = null;
    const rules = getSdtRules();
    this.setData({
      sdtRules: rules,
      canvasWidth: this._getCanvasWidth()
    });
  },

  _getCanvasWidth: function() {
    try {
      const sysInfo = wx.getSystemInfoSync();
      return sysInfo.windowWidth || 375;
    } catch (e) {
      return 375;
    }
  },

  // ── 输入事件 ──

  onExprInput: function(e) {
    this.setData({
      exprInput: e.detail.value,
      showError: false,
      errorText: ''
    });
  },

  onPresetChange: function(e) {
    const idx = parseInt(e.detail.value, 10);
    if (idx >= 0 && idx < PRESETS.length) {
      this.setData({
        exprInput: PRESETS[idx].expr,
        presetIndex: idx,
        showError: false,
        errorText: ''
      });
    }
  },

  // ── 构建 AST ──

  onBuild: function() {
    const expr = this.data.exprInput.trim();
    if (!expr) {
      this.setData({ showError: true, errorText: '请输入表达式' });
      return;
    }

    _resetIdCounter();

    let result;
    try {
      result = parseExpression(expr);
    } catch (e) {
      this.setData({ showError: true, errorText: e.message || '解析错误' });
      return;
    }

    const ast = result.ast;
    const annotatedAst = annotateTypes(ast);
    const evalVal = evaluateAST(ast);
    const layout = layoutTree(annotatedAst, LAYOUT_OPTS);
    const flatTree = this._flattenTree(annotatedAst, layout.nodePositions);

    this._ast = annotatedAst;

    this.setData({
      tokens: result.tokens,
      highlightedToken: -1,
      astData: flatTree,
      astEdges: layout.edges,
      evalResult: evalVal,
      isEvalError: typeof evalVal === 'string',
      steps: result.steps,
      currentStep: -1,
      totalSteps: result.steps.length,
      sdtStepIndex: -1,
      sdtDescription: '',
      parsePhase: 'tokens',
      errorMessage: '',
      showError: false,
      errorText: '',
      treeWidth: layout.width,
      treeHeight: layout.height,
      showAttributes: true,
      showTypes: true
    });
  },

  onReset: function() {
    this._ast = null;
    this.setData({
      tokens: [],
      highlightedToken: -1,
      astData: null,
      astEdges: [],
      evalResult: null,
      isEvalError: false,
      steps: [],
      currentStep: -1,
      totalSteps: 0,
      sdtStepIndex: -1,
      sdtDescription: '',
      parsePhase: 'input',
      treeWidth: 0,
      treeHeight: 0,
      showError: false,
      errorText: '',
      exprInput: ''
    });
  },

  // ── 步进 ──

  onStepForward: function() {
    if (this.data.parsePhase === 'input') {
      this.onBuild();
      if (this.data.errorText) { return; }
      this.setData({ parsePhase: 'tokens' });
      return;
    }

    if (this.data.parsePhase === 'tokens') {
      const nextTok = this.data.highlightedToken + 1;
      if (nextTok < this.data.tokens.length) {
        const patch = { highlightedToken: nextTok };
        if (nextTok === this.data.tokens.length - 1) {
          patch.parsePhase = 'ast';
        }
        this.setData(patch);
      }
      return;
    }

    if (this.data.parsePhase === 'ast') {
      const nextStep = this.data.currentStep + 1;
      if (nextStep < this.data.totalSteps) {
        const patch = { currentStep: nextStep, parsePhase: 'ast' };
        if (nextStep === this.data.totalSteps - 1) {
          patch.parsePhase = 'sdt';
          patch.sdtStepIndex = -1;
          patch.sdtDescription = '进入 SDT 步进求值，继续点「单步」逐节点计算属性';
        }
        this.setData(patch);
      }
      return;
    }

    if (this.data.parsePhase === 'sdt') {
      if (!this._ast) { return; }
      const nextSdt = this.data.sdtStepIndex + 1;
      const sdtResult = applySdtStep(this._ast, nextSdt);
      if (sdtResult.node) {
        const annotated = annotateTypes(sdtResult.node);
        const layout = layoutTree(annotated, LAYOUT_OPTS);
        const flatTree = this._flattenTree(annotated, layout.nodePositions);
        const evalVal = evaluateAST(annotated);
        this._ast = annotated;
        this.setData({
          astData: flatTree,
          astEdges: layout.edges,
          sdtStepIndex: nextSdt,
          sdtDescription: sdtResult.description || '',
          treeWidth: layout.width,
          treeHeight: layout.height,
          evalResult: evalVal,
          isEvalError: typeof evalVal === 'string'
        });
      }
    }
  },

  onStepBackward: function() {
    if (this.data.parsePhase === 'input') { return; }

    if (this.data.parsePhase === 'tokens') {
      const prevTok = this.data.highlightedToken - 1;
      if (prevTok < 0) {
        this.setData({ parsePhase: 'input', highlightedToken: -1 });
      } else {
        this.setData({ highlightedToken: prevTok });
      }
      return;
    }

    if (this.data.parsePhase === 'ast') {
      const prevStep = this.data.currentStep - 1;
      if (prevStep < 0) {
        this.setData({
          parsePhase: 'tokens',
          currentStep: -1,
          highlightedToken: this.data.tokens.length - 1
        });
      } else {
        this.setData({ currentStep: prevStep });
      }
      return;
    }

    if (this.data.parsePhase === 'sdt') {
      const prevSdt = this.data.sdtStepIndex - 1;
      if (prevSdt < 0) {
        this._rebuildToSdtStep(-1);
        this.setData({
          parsePhase: 'ast',
          currentStep: this.data.totalSteps - 1,
          sdtStepIndex: -1,
          sdtDescription: ''
        });
      } else {
        this._rebuildToSdtStep(prevSdt);
      }
    }
  },

  _rebuildToSdtStep: function(targetStep) {
    const expr = this.data.exprInput.trim();
    if (!expr) { return; }
    _resetIdCounter();
    let result;
    try {
      result = parseExpression(expr);
    } catch (_e) {
      this._ast = null;
      this.setData({ showError: true, errorText: _e.message || '解析错误', parsePhase: 'input', currentStep: -1 });
      return;
    }
    let current = annotateTypes(result.ast);
    let lastDesc = '';
    for (let i = 0; i <= targetStep; i++) {
      const stepResult = applySdtStep(current, i);
      if (stepResult.node) {
        current = annotateTypes(stepResult.node);
        lastDesc = stepResult.description || '';
      }
    }
    const layout = layoutTree(current, LAYOUT_OPTS);
    const flatTree = this._flattenTree(current, layout.nodePositions);
    const evalVal = evaluateAST(current);
    this._ast = current;
    this.setData({
      astData: flatTree,
      astEdges: layout.edges,
      sdtStepIndex: targetStep,
      sdtDescription: lastDesc,
      treeWidth: layout.width,
      treeHeight: layout.height,
      evalResult: evalVal,
      isEvalError: typeof evalVal === 'string'
    });
  },

  onToggleAttributes: function() {
    this.setData({ showAttributes: !this.data.showAttributes });
  },

  // ── 内部方法 ──

  _flattenTree: function(node, positions) {
    const flat = [];
    function flatten(n, depth) {
      if (!n) { return; }
      const pos = positions[n.id] || { x: 0, y: 0, w: NODE_WIDTH, h: NODE_HEIGHT };
      const rawVal = n.attributes ? n.attributes.val : undefined;
      flat.push({
        id: n.id,
        type: n.type,
        lexeme: n.lexeme,
        depth: depth,
        x: pos.x,
        y: pos.y,
        w: pos.w,
        h: pos.h,
        val: rawVal,
        valDisplay: formatNodeVal(rawVal),
        typeAttr: n.attributes ? n.attributes.type : undefined,
        isLeaf: n.children.length === 0,
        color: getNodeColor(n.type)
      });
      for (let i = 0; i < n.children.length; i++) {
        flatten(n.children[i], depth + 1);
      }
    }
    flatten(node, 0);
    return flat;
  }
});
