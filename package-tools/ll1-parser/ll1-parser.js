const { parseGrammar, detectLeftRecursion } = require('../../utils/ll1-grammar');
const {
  computeFIRST,
  computeFOLLOW,
  buildParseTable,
  parseInput,
  isLL1,
  buildParseTree
} = require('../../utils/ll1-core');

const PRESETS = [
  {
    label: '表达式文法',
    defaultInput: 'id + id * id',
    text: [
      'E → T E\'',
      'E\' → + T E\' | ε',
      'T → F T\'',
      'T\' → * F T\' | ε',
      'F → ( E ) | id'
    ].join('\n')
  },
  {
    label: '括号匹配',
    defaultInput: '( ) ( )',
    text: [
      'S → ( S ) S | ε'
    ].join('\n')
  },
  {
    label: 'if-else 文法',
    defaultInput: 'i b t a e a',
    text: [
      'S → i E t S S\' | a',
      'S\' → e S | ε',
      'E → b'
    ].join('\n')
  }
];

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    // Input
    grammarText: PRESETS[0].text,
    parseInputText: 'id + id * id',

    // Presets
    presets: PRESETS,

    // Error / status
    errorMessage: '',

    // Parsing results
    parsed: null,
    nonTerminalList: [],
    terminalList: [],
    productionList: [],
    hasLeftRecursion: false,
    leftRecursiveSymbols: [],
    leftRecursiveSymbolsStr: '',

    // FIRST/FOLLOW display
    firstFollowData: [],

    // Parse table display
    tableColumns: [],
    tableRows: [],

    // Parse animation
    steps: [],
    currentStepIndex: -1,
    currentStep: null,
    parseAccepted: false,
    totalSteps: 0,
    parseErrorMessage: '',

    // Tab
    activeTab: 1,
    tabs: ['文法总览', 'FIRST/FOLLOW', '分析表', '串分析', '分析树'],

    // Parse tree
    treeNodes: [],
    treeBuilt: false,
    hasConflicts: false
  },

  onLoad: function() {
    // Auto-compute on load
    this.onComputeTap();
  },

  // ── Input handlers ──

  onGrammarInput: function(e) {
    this.setData({ grammarText: e.detail.value });
  },

  onParseInputChange: function(e) {
    this.setData({ parseInputText: e.detail.value });
  },

  onPresetTap: function(e) {
    const idx = parseInt(e.currentTarget.dataset.index, 10);
    const preset = PRESETS[idx];
    if (preset) {
      this.setData({
        grammarText: preset.text,
        parseInputText: preset.defaultInput || '',
        errorMessage: '',
        parseErrorMessage: '',
        activeTab: 1
      });
      this.onComputeTap();
    }
  },

  // ── Computation ──

  onComputeTap: function() {
    const text = this.data.grammarText;
    if (!text || text.trim().length === 0) {
      this._grammar = null;
      this._firstResult = null;
      this._followResult = null;
      this._tableResult = null;
      this.setData({
        errorMessage: '请输入文法',
        parsed: null
      });
      return;
    }

    try {
      const grammar = parseGrammar(text);
      const leftRec = detectLeftRecursion(grammar);

      const nonTerminalList = [];
      grammar.nonTerminals.forEach(function(nt) {
        nonTerminalList.push(nt);
      });
      const terminalList = [];
      grammar.terminals.forEach(function(t) {
        terminalList.push(t);
      });
      const productionList = grammar.productions.map(function(p) {
        return {
          index: p.index,
          lhs: p.lhs,
          rhsDisplay: p.rhs.length > 0 ? p.rhs.join(' ') : 'ε'
        };
      });

      const firstResult = computeFIRST(grammar);
      const followResult = computeFOLLOW(grammar, firstResult);
      const tableResult = buildParseTable(grammar, firstResult, followResult);

      // Build FIRST/FOLLOW display data
      const firstFollowData = [];
      nonTerminalList.forEach(function(nt) {
        const firstArr = [];
        firstResult.FIRST[nt].forEach(function(s) { firstArr.push(s); });
        const followArr = [];
        followResult.FOLLOW[nt].forEach(function(s) { followArr.push(s); });
        firstFollowData.push({
          nonTerminal: nt,
          firstArray: firstArr,
          followArray: followArr,
          firstStr: firstArr.join(', '),
          followStr: followArr.join(', ')
        });
      });

      // Build parse table display data
      const tableColumns = [];
      grammar.terminals.forEach(function(t) { tableColumns.push(t); });
      tableColumns.push('$');

      const tableRows = nonTerminalList.map(function(nt) {
        const cells = tableColumns.map(function(col) {
          const prod = tableResult.table[nt] && tableResult.table[nt][col];
          const conflictList = tableResult.conflicts[nt] && tableResult.conflicts[nt][col];
          const hasConflict = conflictList && conflictList.length > 0;
          let prodStr = null;
          if (hasConflict) {
            prodStr = conflictList.map(function(p) {
              return p.lhs + ' → ' + (p.rhs.length > 0 ? p.rhs.join(' ') : 'ε');
            }).join(' / ');
          } else if (prod) {
            prodStr = prod.lhs + ' → ' + (prod.rhs.length > 0 ? prod.rhs.join(' ') : 'ε');
          }
          return {
            terminal: col,
            prodStr: prodStr,
            hasConflict: hasConflict,
            cellClass: hasConflict ? 'cell-conflict' : (prod ? 'cell-prod' : 'cell-error')
          };
        });
        return { nonTerminal: nt, cells: cells };
      });

      // Store Set-containing structures on instance rather than setData
      this._grammar = grammar;
      this._firstResult = firstResult;
      this._followResult = followResult;
      this._tableResult = tableResult;
      const hasConflicts = !isLL1(tableResult.conflicts);

      // Reset parse animation state
      this.setData({
        parsed: { startSymbol: grammar.startSymbol },
        nonTerminalList: nonTerminalList,
        terminalList: terminalList,
        productionList: productionList,
        hasLeftRecursion: leftRec.hasLeftRecursion,
        leftRecursiveSymbols: leftRec.recursiveSymbols,
        leftRecursiveSymbolsStr: leftRec.recursiveSymbols.join(', '),
        hasConflicts: hasConflicts,
        firstFollowData: firstFollowData,
        tableColumns: tableColumns,
        tableRows: tableRows,
        steps: [],
        currentStepIndex: -1,
        currentStep: null,
        parseAccepted: false,
        totalSteps: 0,
        errorMessage: '',
        parseErrorMessage: '',
        treeNodes: [],
        treeBuilt: false
      });
    } catch (e) {
      this._grammar = null;
      this._firstResult = null;
      this._followResult = null;
      this._tableResult = null;
      this.setData({
        errorMessage: '解析失败: ' + e.message,
        parsed: null,
        hasConflicts: false,
        firstFollowData: [],
        tableColumns: [],
        tableRows: []
      });
    }
  },

  onClearTap: function() {
    this._grammar = null;
    this._firstResult = null;
    this._followResult = null;
    this._tableResult = null;
    this.setData({
      grammarText: '',
      parseInputText: '',
      errorMessage: '',
      parseErrorMessage: '',
      parsed: null,
      nonTerminalList: [],
      terminalList: [],
      productionList: [],
      hasLeftRecursion: false,
      leftRecursiveSymbols: [],
      leftRecursiveSymbolsStr: '',
      hasConflicts: false,
      firstFollowData: [],
      tableColumns: [],
      tableRows: [],
      steps: [],
      currentStepIndex: -1,
      currentStep: null,
      parseAccepted: false,
      totalSteps: 0,
      treeNodes: [],
      treeBuilt: false
    });
  },

  // ── Tab ──

  onTabTap: function(e) {
    const idx = parseInt(e.currentTarget.dataset.index, 10);
    this.setData({ activeTab: idx });
  },

  // ── Parse ──

  onParseStringTap: function() {
    const grammar = this._grammar;
    const tableResult = this._tableResult;

    if (!grammar || !tableResult) {
      this.setData({ parseErrorMessage: '请先输入并计算文法' });
      return;
    }

    if (this.data.hasLeftRecursion) {
      this.setData({ parseErrorMessage: '该文法存在左递归（' + this.data.leftRecursiveSymbolsStr + '），无法进行 LL(1) 串分析，请先消除左递归' });
      return;
    }

    const inputText = this.data.parseInputText.trim();
    // Allow empty string for nullable grammars (ε derivation)
    const tokens = inputText.length === 0 ? [] : inputText.split(/\s+/);

    // Validate tokens against grammar terminals
    const validTerminals = {};
    grammar.terminals.forEach(function(t) { validTerminals[t] = true; });

    const invalidTokens = [];
    for (let i = 0; i < tokens.length; i++) {
      if (!validTerminals[tokens[i]]) {
        invalidTokens.push(tokens[i]);
      }
    }

    if (invalidTokens.length > 0) {
      this.setData({
        parseErrorMessage: '未识别的符号: ' + invalidTokens.join(', ')
      });
      return;
    }

    try {
      const parseResult = parseInput(grammar, tableResult.table, tokens);

      // Build parse tree for visualization
      const treeResult = buildParseTree(parseResult.steps, grammar);

      this.setData({
        steps: parseResult.steps,
        currentStepIndex: 0,
        currentStep: parseResult.steps[0],
        parseAccepted: parseResult.accepted,
        totalSteps: parseResult.steps.length,
        parseErrorMessage: '',
        activeTab: 3,
        treeNodes: treeResult.flatNodes,
        treeBuilt: treeResult.root !== null
      });
    } catch (e) {
      this.setData({ parseErrorMessage: '分析出错: ' + e.message });
    }
  },

  // ── Step control ──

  onStepBackward: function() {
    const idx = this.data.currentStepIndex;
    if (idx > 0) {
      this.setData({
        currentStepIndex: idx - 1,
        currentStep: this.data.steps[idx - 1]
      });
    }
  },

  onStepForward: function() {
    const idx = this.data.currentStepIndex;
    if (idx < this.data.steps.length - 1) {
      this.setData({
        currentStepIndex: idx + 1,
        currentStep: this.data.steps[idx + 1]
      });
    }
  },

  onJumpEnd: function() {
    const len = this.data.steps.length;
    if (len > 0) {
      this.setData({
        currentStepIndex: len - 1,
        currentStep: this.data.steps[len - 1]
      });
    }
  }
});
