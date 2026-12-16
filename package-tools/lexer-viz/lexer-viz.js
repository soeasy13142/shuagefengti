/**
 * 词法分析器页面逻辑
 *
 * 提供代码输入、Token 化、步进动画、符号表展示等功能。
 */

const { tokenize } = require('../../utils/lexer-engine');
const { buildSymbolTable } = require('../../utils/lexer-symbol-table');
const { tokenTypeToClass } = require('../../utils/lexer-highlight');
const { classifyToken } = require('../../utils/lexer-token');

/** 预设示例 */
const SAMPLES = [
  {
    label: '变量声明与赋值',
    code: 'int x = 42;\nfloat pi = 3.14;\nchar c = \'a\';'
  },
  {
    label: '函数调用',
    code: 'int result = add(a, b);\nreturn result;'
  },
  {
    label: '多行注释',
    code: '/* outer\n * inner\n */\nint x = 1;'
  },
  {
    label: '转义字符串',
    code: 'char* msg = "hello\\nworld";\nint len = 42;'
  },
  {
    label: '完整程序',
    code: 'int main() {\n  int x = 42;\n  return x;\n}'
  }
];

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    rawInput: '',
    sampleLabels: [],
    sampleIndex: -1,
    inputTooLong: false,
    hasResult: false,
    hasErrors: false,
    totalTokens: 0,

    errors: [],
    stepIndex: -1, // -1 = not started, >=0 = current step index

    // Source view
    sourceLines: [],

    // Token display
    displayTokens: [],
    currentStepDisplay: '0 / 0',

    // Symbol table
    symbolTable: [],

    // Status
    currentRule: '',

    // Token detail modal
    showTokenDetail: false,
    selectedToken: null
  },

  onLoad() {
    this._result = null;
    this._analyzedSource = '';
    const labels = SAMPLES.map(function(s) { return s.label; });
    this.setData({
      sampleLabels: ['（自定义输入）', ...labels]
    });
  },

  // ── Event Handlers ──

  onSampleChange(e) {
    const idx = parseInt(e.detail.value, 10);
    if (idx === 0) {
      this.setData({ sampleIndex: 0 });
      return;
    }
    const sample = SAMPLES[idx - 1];
    if (sample) {
      this._result = null;
      this._analyzedSource = '';
      this.setData({
        rawInput: sample.code,
        sampleIndex: idx,
        inputTooLong: false,
        hasResult: false,
        hasErrors: false,
        totalTokens: 0,
        errors: [],
        stepIndex: -1,
        sourceLines: [],
        displayTokens: [],
        symbolTable: [],
        currentRule: '',
        currentStepDisplay: '0 / 0'
      });
    }
  },

  onCodeInput(e) {
    const val = e.detail.value;
    if (val.length > 5000) {
      this.setData({ inputTooLong: true });
      return;
    }
    this._result = null;
    this._analyzedSource = '';
    this.setData({
      rawInput: val,
      inputTooLong: false,
      hasResult: false,
      hasErrors: false,
      totalTokens: 0,
      errors: [],
      stepIndex: -1,
      sourceLines: [],
      displayTokens: [],
      symbolTable: [],
      currentRule: '',
      currentStepDisplay: '0 / 0'
    });
  },

  onTokenize() {
    const source = this.data.rawInput;
    if (!source || source.trim().length === 0) {
      wx.showToast({ title: '请输入代码', icon: 'none' });
      return;
    }
    if (this.data.inputTooLong) {
      wx.showToast({ title: '输入过长，请输入 5000 字符以内', icon: 'none' });
      return;
    }

    const result = tokenize(source);
    this._result = result;
    this._analyzedSource = source;

    const symTable = buildSymbolTable(result.tokens);
    const totalSteps = result.steps.length;
    const { cursorPos, charClasses } = this._computeCharHighlighting(-1);
    const sourceLines = this._buildSourceLines(source, cursorPos, charClasses);

    this.setData({
      errors: result.errors,
      totalTokens: result.tokens.length,
      stepIndex: -1,
      hasResult: true,
      hasErrors: result.errors.length > 0,
      sourceLines: sourceLines,
      displayTokens: [],
      symbolTable: this._buildSymbolDisplay(symTable),
      currentStepDisplay: '0 / ' + totalSteps,
      currentRule: ''
    });
  },

  onStep() {
    if (!this._result) return;
    const steps = this._result.steps;
    const nextIdx = this.data.stepIndex + 1;

    if (nextIdx >= steps.length) {
      wx.showToast({ title: '已到末尾', icon: 'none' });
      return;
    }

    this._applyStepView(nextIdx);
  },

  onStepAll() {
    if (!this._result) return;
    const steps = this._result.steps;
    const lastIdx = steps.length - 1;
    if (lastIdx < 0) return;

    this._applyStepView(lastIdx);
  },

  onReset() {
    if (!this._result) {
      this.setData({
        stepIndex: -1,
        sourceLines: [],
        displayTokens: [],
        currentStepDisplay: '0 / 0',
        currentRule: ''
      });
      return;
    }
    const { cursorPos, charClasses } = this._computeCharHighlighting(-1);
    const sourceLines = this._buildSourceLines(this._analyzedSource, cursorPos, charClasses);
    this.setData({
      stepIndex: -1,
      sourceLines: sourceLines,
      displayTokens: [],
      currentStepDisplay: '0 / ' + this._result.steps.length,
      currentRule: ''
    });
  },

  onTokenClick(e) {
    const index = e.currentTarget.dataset.index;
    const token = this.data.displayTokens[index];
    if (!token) return;

    const detail = {
      type: token.type,
      lexeme: token.lexeme,
      line: token.line,
      colStart: token.colStart,
      colEnd: token.colEnd,
      category: token.category || classifyToken(token.type) || 'unknown',
      regexRule: token.regexRule || '-'
    };

    this.setData({
      showTokenDetail: true,
      selectedToken: detail
    });
  },

  onCloseDetail() {
    this.setData({
      showTokenDetail: false,
      selectedToken: null
    });
  },

  noop() {
    // Prevent tap propagation
  },

  // ── Internal ──

  _applyStepView(stepIndex) {
    const source = this._analyzedSource;
    const steps = this._result.steps;
    const { cursorPos, charClasses } = this._computeCharHighlighting(stepIndex);
    const sourceLines = this._buildSourceLines(source, cursorPos, charClasses);
    const visibleTokens = this._collectVisibleTokens(stepIndex);
    const step = steps[stepIndex];

    this.setData({
      stepIndex: stepIndex,
      sourceLines: sourceLines,
      displayTokens: this._buildTokenCards(visibleTokens),
      currentStepDisplay: (stepIndex + 1) + ' / ' + steps.length,
      currentRule: step && step.matchedRule ? step.matchedRule : ''
    });
  },

  _collectVisibleTokens(stepIndex) {
    if (!this._result || stepIndex < 0) return [];
    const steps = this._result.steps;
    const limit = Math.min(stepIndex, steps.length - 1);
    const visible = [];
    for (let i = 0; i <= limit; i++) {
      if (steps[i].token) {
        visible.push(steps[i].token);
      }
    }
    return visible;
  },

  /**
   * 计算字符高亮信息：光标位置、已揭示 Token、字符 CSS 类。
   * @param {number} stepIndex
   * @returns {{ cursorPos: number, charClasses: string[] }}
   */
  _computeCharHighlighting(stepIndex) {
    const source = this._analyzedSource;
    const steps = this._result ? this._result.steps : [];
    let cursorPos;

    if (stepIndex >= 0 && stepIndex < steps.length) {
      const st = steps[stepIndex];
      cursorPos = typeof st.endIndex === 'number' ? st.endIndex : st.sourceIndex;
    } else if (stepIndex === -1) {
      cursorPos = 0;
    } else {
      cursorPos = source.length;
    }

    const revealedTokens = this._collectVisibleTokens(stepIndex);

    const charClasses = new Array(source.length);
    for (let i = 0; i < source.length; i++) {
      charClasses[i] = 'hl-unprocessed';
    }

    for (let i = 0; i < revealedTokens.length; i++) {
      const t = revealedTokens[i];
      const tStart = posToGlobalIndex(source, t.line, t.colStart);
      const tEnd = posToGlobalIndex(source, t.line, t.colEnd);
      if (tStart === -1 || tEnd === -1) continue;
      const cls = tokenTypeToClass(t.type) || 'hl-plain';
      for (let j = tStart; j < tEnd && j < source.length; j++) {
        charClasses[j] = cls;
      }
    }

    return { cursorPos: cursorPos, charClasses: charClasses };
  },

  /**
   * 从字符高亮信息构建源码行数组（含准确字符位置光标，且计入每行末尾 \n）。
   * @param {string} source
   * @param {number} cursorPos
   * @param {string[]} charClasses
   * @returns {object[]}
   */
  _buildSourceLines(source, cursorPos, charClasses) {
    const lines = source.split('\n');
    const sourceLines = [];
    let globalIdx = 0;

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const segments = [];

      for (let ci = 0; ci < line.length; ci++) {
        if (globalIdx === cursorPos) {
          segments.push({ text: '|', className: 'cursor-blink' });
        }

        const cls = charClasses[globalIdx] || 'hl-plain';
        const text = line[ci];
        const lastSeg = segments[segments.length - 1];
        if (lastSeg && lastSeg.className === cls) {
          lastSeg.text += text;
        } else {
          segments.push({ text: text, className: cls });
        }

        globalIdx++;
      }

      // Cursor right at end of this line (on '\n' or EOF)
      if (globalIdx === cursorPos) {
        segments.push({ text: '|', className: 'cursor-blink' });
      }

      sourceLines.push({
        idx: li,
        segments: segments
      });

      // Skip '\n' between lines so globalIdx stays aligned with source
      if (li < lines.length - 1) {
        globalIdx++;
      }
    }

    return sourceLines;
  },

  _buildTokenCards(tokens) {
    return tokens.map(function(t) {
      const cls = tokenTypeToClass(t.type) || 'hl-plain';
      return {
        type: t.type,
        lexeme: t.lexeme,
        line: t.line,
        colStart: t.colStart,
        colEnd: t.colEnd,
        regexRule: t.regexRule || '',
        className: cls
      };
    });
  },

  _buildSymbolDisplay(symTable) {
    return symTable.map(function(entry) {
      const occStr = entry.occurrences
        .map(function(o) { return o.line + ':' + o.col; })
        .join(', ');
      return {
        name: entry.name,
        occDisplay: occStr,
        count: entry.count
      };
    });
  }
});

/**
 * 将 Token 的行/列位置转换为全局字符索引。
 * @param {string} source
 * @param {number} line
 * @param {number} col
 * @returns {number}
 */
function posToGlobalIndex(source, line, col) {
  if (line < 1 || col < 1) return -1;
  let currentLine = 1;
  for (let i = 0; i < source.length; i++) {
    if (currentLine === line) {
      return i + col - 1;
    }
    if (source[i] === '\n') {
      currentLine++;
    }
  }
  if (currentLine === line && col === 1) {
    return source.length;
  }
  return -1;
}
