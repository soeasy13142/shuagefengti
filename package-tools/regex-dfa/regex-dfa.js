const { regexToNFA, resetStateId } = require('../../utils/regex-nfa');
const { epsilonClosure, move, nfaToDFA } = require('../../utils/nfa-dfa');
const { simulateDFA } = require('../../utils/dfa-simulate');

// 预置示例
const PRESETS = [
  { label: '（自定义输入）', regex: '' },
  { label: 'a*', regex: 'a*' },
  { label: 'a|b', regex: 'a|b' },
  { label: 'ab', regex: 'ab' },
  { label: 'a(b|c)*', regex: 'a(b|c)*' },
  { label: '(a|b)*abb', regex: '(a|b)*abb' },
  { label: 'a+', regex: 'a+' },
  { label: 'a?', regex: 'a?' }
];

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    regex: 'a*',
    presetLabels: PRESETS.map(function(p) { return p.label; }),
    presetIndex: 1,
    errorMessage: '',
    activeStep: 1,

    nfa: null,
    nfaStates: [],
    nfaTransitions: [],
    nfaDiagramStates: [],
    nfaArrows: [],
    nfaCanvasW: 640,
    nfaCanvasH: 360,

    dfa: null,
    dfaStatesList: [],
    dfaAlphabet: [],
    dfaTableRows: [],
    dfaTransitions: [],
    dfaDiagramStates: [],
    dfaArrows: [],
    dfaCanvasW: 640,
    dfaCanvasH: 360,

    subsetSteps: [],

    nfaStepIndex: 0,
    subsetStepIndex: 0,
    dfaStepIndex: 0,
    nfaTotalSteps: 0,
    subsetTotalSteps: 0,
    dfaTotalSteps: 0,

    testInput: '',
    simResult: null,
    simError: '',

    // 引导弹窗
    showRegexIntro: false
  },

  onLoad: function() {
    this._fullDfa = null;
    this.loadPreset(1);
    let showIntro = false;
    try {
      showIntro = !wx.getStorageSync('intro_v2_regex-dfa');
    } catch (e) {
      // ignore storage errors
    }
    this.setData({ showRegexIntro: showIntro });
  },

  // ── 输入事件 ──

  onRegexInput: function(e) {
    this.setData({
      regex: e.detail.value,
      presetIndex: 0,
      errorMessage: ''
    });
  },

  onTestInput: function(e) {
    this.setData({ testInput: e.detail.value });
  },

  onPresetChange: function(e) {
    const idx = parseInt(e.detail.value, 10);
    this.loadPreset(idx);
  },

  loadPreset: function(idx) {
    if (idx < 0 || idx >= PRESETS.length) return;
    const preset = PRESETS[idx];
    this.setData({
      regex: preset.regex,
      presetIndex: idx,
      errorMessage: '',
      simResult: null,
      testInput: ''
    });
    if (preset.regex) {
      this.doConstruct();
    }
  },

  onConstruct: function() {
    this.doConstruct();
  },

  onClear: function() {
    this._fullDfa = null;
    this.setData({
      regex: '',
      presetIndex: 0,
      errorMessage: '',
      nfa: null,
      nfaStates: [],
      nfaTransitions: [],
      nfaDiagramStates: [],
      nfaArrows: [],
      nfaCanvasW: 640,
      nfaCanvasH: 360,
      dfa: null,
      dfaStatesList: [],
      dfaAlphabet: [],
      dfaTableRows: [],
      dfaTransitions: [],
      dfaDiagramStates: [],
      dfaArrows: [],
      dfaCanvasW: 640,
      dfaCanvasH: 360,
      subsetSteps: [],
      simResult: null,
      simError: ''
    });
  },

  onStepChange: function(e) {
    const step = parseInt(e.currentTarget.dataset.step, 10);
    this.setData({ activeStep: step });
  },

  // ── 步进控制 ──

  onStepPrev: function(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === 'nfa') {
      let idx = this.data.nfaStepIndex;
      if (idx > 0) {
        idx--;
        this.setData({ nfaStepIndex: idx });
        this._updateNFAHighlight(idx);
      }
    } else if (tab === 'subset') {
      let idx = this.data.subsetStepIndex;
      if (idx > 0) {
        idx--;
        this.setData({ subsetStepIndex: idx });
        this._updateSubsetHighlight(idx);
      }
    } else if (tab === 'dfa') {
      let idx = this.data.dfaStepIndex;
      if (idx > 0) {
        idx--;
        this.setData({ dfaStepIndex: idx });
        this._updateDFAHighlight(idx);
      }
    }
  },

  onStepNext: function(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === 'nfa') {
      let idx = this.data.nfaStepIndex;
      if (idx < this.data.nfaTotalSteps - 1) {
        idx++;
        this.setData({ nfaStepIndex: idx });
        this._updateNFAHighlight(idx);
      }
    } else if (tab === 'subset') {
      let idx = this.data.subsetStepIndex;
      if (idx < this.data.subsetTotalSteps - 1) {
        idx++;
        this.setData({ subsetStepIndex: idx });
        this._updateSubsetHighlight(idx);
      }
    } else if (tab === 'dfa') {
      let idx = this.data.dfaStepIndex;
      if (idx < this.data.dfaTotalSteps - 1) {
        idx++;
        this.setData({ dfaStepIndex: idx });
        this._updateDFAHighlight(idx);
      }
    }
  },

  _updateNFAHighlight: function(idx) {
    const arrows = this.data.nfaArrows.map(function(a, i) {
      return Object.assign({}, a, { isHighlight: i === idx });
    });
    // Find which states are involved in the current transition
    const highlightedFrom = idx >= 0 && idx < arrows.length ? arrows[idx].from : null;
    const highlightedTo = idx >= 0 && idx < arrows.length ? arrows[idx].to : null;
    const states = this.data.nfaDiagramStates.map(function(s) {
      return Object.assign({}, s, {
        isHighlighted: s.id === highlightedFrom || s.id === highlightedTo
      });
    });
    this.setData({ nfaArrows: arrows, nfaDiagramStates: states });
  },

  _updateSubsetHighlight: function(idx) {
    // Highlight current subset step by updating its visual
    const steps = this.data.subsetSteps.map(function(s, i) {
      return Object.assign({}, s, { isHighlight: i === idx });
    });
    this.setData({ subsetSteps: steps });
  },

  _updateDFAHighlight: function(idx) {
    const arrows = this.data.dfaArrows.map(function(a, i) {
      return Object.assign({}, a, { isHighlight: i === idx });
    });
    const highlightedFrom = idx >= 0 && idx < arrows.length ? arrows[idx].from : null;
    const highlightedTo = idx >= 0 && idx < arrows.length ? arrows[idx].to : null;
    const states = this.data.dfaDiagramStates.map(function(s) {
      return Object.assign({}, s, {
        isHighlighted: s.id === highlightedFrom || s.id === highlightedTo
      });
    });
    this.setData({ dfaArrows: arrows, dfaDiagramStates: states });
  },

  // ── 核心构造 ──

  doConstruct: function() {
    let regex = this.data.regex;
    if (!regex || regex.trim() === '') {
      this.setData({ errorMessage: '请输入正则表达式' });
      return;
    }
    regex = regex.trim();

    try {
      resetStateId();

      // Parse + NFA
      const nfa = regexToNFA(regex);

      // Build DFA
      const dfa = nfaToDFA(nfa);
      this._fullDfa = dfa;

      // Generate visualization data
      const nfaStates = this.buildNFAStateList(nfa);
      const nfaTransitions = this.buildNFATransitions(nfa);

      const subsetSteps = this.buildSubsetSteps(nfa, dfa);
      const dfaStatesList = this.buildDFAStateList(dfa);
      const dfaTableRows = this.buildDFATable(dfa);
      const dfaTransitions = this.buildDFATransitions(dfa);

      // Build diagram data (dynamic width prevents arrow loss on deep graphs)
      const nfaLayout = this._computeLayoutFromStates(nfa.states, nfa.start);
      const nfaLayoutRes = this._layoutToPositions(nfaLayout, nfa.states.length);
      const nfaDiagramStates = this._statesWithPositions(nfaStates, nfaLayoutRes.positions, nfaTransitions);
      const nfaArrows = this._buildArrows(nfaTransitions, nfaLayoutRes.positions);

      const dfaLayout = this._computeLayoutFromStates(dfa.states, dfa.start);
      const dfaLayoutRes = this._layoutToPositions(dfaLayout, dfa.states.length);
      const dfaDiagramStates = this._statesWithPositions(dfaStatesList, dfaLayoutRes.positions, dfaTransitions);
      const dfaArrows = this._buildArrows(dfaTransitions, dfaLayoutRes.positions);

      const arrowCount = nfaArrows.length;
      const dArrowCount = dfaArrows.length;
      const subCount = subsetSteps.length;

      // Apply initial highlights (before setData to avoid async timing)
      const initNfaArrows = arrowCount > 0 ? nfaArrows.map(function(a, i) {
        return Object.assign({}, a, { isHighlight: i === 0 });
      }) : nfaArrows;
      const initDfaArrows = dArrowCount > 0 ? dfaArrows.map(function(a, i) {
        return Object.assign({}, a, { isHighlight: i === 0 });
      }) : dfaArrows;
      const initSubsetSteps = subCount > 0 ? subsetSteps.map(function(s, i) {
        return Object.assign({}, s, { isHighlight: i === 0 });
      }) : subsetSteps;
      const initNfaStates = arrowCount > 0 ? nfaDiagramStates.map(function(s) {
        const involved = s.id === nfaArrows[0].from || s.id === nfaArrows[0].to;
        return Object.assign({}, s, { isHighlighted: involved });
      }) : nfaDiagramStates.map(function(s) {
        return Object.assign({}, s, { isHighlighted: false });
      });
      const initDfaStates = dArrowCount > 0 ? dfaDiagramStates.map(function(s) {
        const involved = s.id === dfaArrows[0].from || s.id === dfaArrows[0].to;
        return Object.assign({}, s, { isHighlighted: involved });
      }) : dfaDiagramStates.map(function(s) {
        return Object.assign({}, s, { isHighlighted: false });
      });

      this.setData({
        errorMessage: '',
        nfa: { start: nfa.start, accept: nfa.accept },
        nfaStates: nfaStates,
        nfaTransitions: nfaTransitions,
        nfaDiagramStates: initNfaStates,
        nfaArrows: initNfaArrows,
        nfaCanvasW: nfaLayoutRes.width,
        nfaCanvasH: nfaLayoutRes.height,
        dfa: { start: dfa.start, alphabet: dfa.alphabet },
        dfaStatesList: dfaStatesList,
        dfaAlphabet: dfa.alphabet,
        dfaTableRows: dfaTableRows,
        dfaTransitions: dfaTransitions,
        dfaDiagramStates: initDfaStates,
        dfaArrows: initDfaArrows,
        dfaCanvasW: dfaLayoutRes.width,
        dfaCanvasH: dfaLayoutRes.height,
        subsetSteps: initSubsetSteps,
        activeStep: 1,
        simResult: null,
        simError: '',
        nfaStepIndex: 0,
        subsetStepIndex: 0,
        dfaStepIndex: 0,
        nfaTotalSteps: arrowCount,
        subsetTotalSteps: subCount,
        dfaTotalSteps: dArrowCount
      });
    } catch (e) {
      this._fullDfa = null;
      this.setData({
        errorMessage: e.message || '构造失败',
        nfa: null,
        dfa: null,
        simResult: null,
        simError: ''
      });
    }
  },

  // ── 模拟运行 ──

  onSimulate: function() {
    const fullDfa = this._fullDfa;
    const testInput = this.data.testInput || '';
    if (!fullDfa) {
      this.setData({ simError: '请先构造 DFA', simResult: null });
      return;
    }
    try {
      const result = simulateDFA(fullDfa, testInput);
      this.setData({
        simError: '',
        simResult: {
          accepted: result.accepted,
          path: result.path
        }
      });
    } catch (e) {
      this.setData({ simError: e.message || '模拟失败', simResult: null });
    }
  },

  // ── 数据转换 ──

  buildNFAStateList: function(nfa) {
    const result = [];
    for (let i = 0; i < nfa.states.length; i++) {
      const s = nfa.states[i];
      result.push({
        id: s.id,
        isAccept: s.isAccept,
        isStart: s.id === nfa.start
      });
    }
    return result;
  },

  buildNFATransitions: function(nfa) {
    const result = [];
    for (let i = 0; i < nfa.states.length; i++) {
      const s = nfa.states[i];
      const keys = Object.keys(s.transitions);
      for (let j = 0; j < keys.length; j++) {
        const input = keys[j];
        const targets = s.transitions[input];
        for (let k = 0; k < targets.length; k++) {
          result.push({
            from: s.id,
            input: input,
            to: targets[k]
          });
        }
      }
    }
    return result;
  },

  buildSubsetSteps: function(nfa, dfa) {
    const steps = [];
    const seenKeys = {};

    // Initial state
    const initClosure = epsilonClosure(nfa, [nfa.start]);
    const initKey = this.closureToKey(initClosure);
    const initStr = this.closureToString(initClosure);
    seenKeys[initKey] = true;
    steps.push({
      label: '初始 DFA 状态 A',
      lines: [
        'ε-闭包({' + nfa.start + '}) = {' + initStr + '}',
        'isAccept = ' + dfa.states[0].isAccept
      ]
    });

    for (let si = 0; si < dfa.states.length; si++) {
      const ds = dfa.states[si];
      for (let ai = 0; ai < dfa.alphabet.length; ai++) {
        const ch = dfa.alphabet[ai];
        const nextId = ds.transitions[ch];
        if (!nextId) continue;

        // Find the NFA state set for this DFA state
        const moveResult = move(nfa, ds.nfaStates, ch);
        const closure = epsilonClosure(nfa, moveResult);
        const key = this.closureToKey(closure);
        if (!seenKeys[key]) {
          seenKeys[key] = true;
          const closureStr = this.closureToString(closure);
          const nextState = dfa.states.find(function(s) { return s.id === nextId; });
          steps.push({
            label: 'DFA 状态 ' + nextId + '（来自 ' + ds.id + ' ─' + ch + '→）',
            lines: [
              'move({' + ds.nfaStates.join(',') + '}, ' + ch + ') = {' + moveResult.join(',') + '}',
              'ε-闭包(...) = {' + closureStr + '}',
              'isAccept = ' + (nextState ? nextState.isAccept : false)
            ]
          });
        }
      }
    }

    return steps;
  },

  closureToKey: function(closureSet) {
    return Array.from(closureSet).sort(function(a, b) { return a - b; }).join(',');
  },

  closureToString: function(closureSet) {
    return Array.from(closureSet).sort(function(a, b) { return a - b; }).join(', ');
  },

  buildDFAStateList: function(dfa) {
    const result = [];
    for (let i = 0; i < dfa.states.length; i++) {
      const ds = dfa.states[i];
      result.push({
        id: ds.id,
        isAccept: ds.isAccept,
        isStart: ds.id === dfa.start,
        nfaSummary: '{' + ds.nfaStates.join(',') + '}'
      });
    }
    return result;
  },

  buildDFATable: function(dfa) {
    const rows = [];
    for (let i = 0; i < dfa.states.length; i++) {
      const ds = dfa.states[i];
      const transitions = [];
      for (let j = 0; j < dfa.alphabet.length; j++) {
        const ch = dfa.alphabet[j];
        const nextId = ds.transitions[ch];
        transitions.push(nextId || '-');
      }
      rows.push({
        state: ds.id,
        isStart: ds.id === dfa.start,
        isAccept: ds.isAccept,
        transitions: transitions
      });
    }
    return rows;
  },

  buildDFATransitions: function(dfa) {
    const result = [];
    for (let i = 0; i < dfa.states.length; i++) {
      const ds = dfa.states[i];
      const keys = Object.keys(ds.transitions);
      for (let j = 0; j < keys.length; j++) {
        result.push({
          from: ds.id,
          input: keys[j],
          to: ds.transitions[keys[j]]
        });
      }
    }
    return result;
  },

  // ── 状态图布局 ──

  _computeLayoutFromStates: function(states, startId) {
    // BFS layering: group states into layers by distance from start
    const adj = {};
    for (let i = 0; i < states.length; i++) {
      const s = states[i];
      adj[s.id] = new Set();
      if (!s.transitions) continue;
      const keys = Object.keys(s.transitions);
      for (let j = 0; j < keys.length; j++) {
        const targets = s.transitions[keys[j]];
        if (Array.isArray(targets)) {
          for (let k = 0; k < targets.length; k++) {
            adj[s.id].add(targets[k]);
          }
        } else {
          // DFA style: single target
          adj[s.id].add(targets);
        }
      }
    }

    // BFS
    const layers = [];
    const visited = new Set();
    let queue = [startId];
    visited.add(startId);

    while (queue.length > 0) {
      layers.push(queue.slice());
      const nextQueue = [];
      for (let qi = 0; qi < queue.length; qi++) {
        const sid = queue[qi];
        const neighbors = adj[sid] || new Set();
        const neighborArr = [];
        neighbors.forEach(function(n) { neighborArr.push(n); });
        for (let ni = 0; ni < neighborArr.length; ni++) {
          if (!visited.has(neighborArr[ni])) {
            visited.add(neighborArr[ni]);
            nextQueue.push(neighborArr[ni]);
          }
        }
      }
      queue = nextQueue;
    }

    // Add any unvisited states
    for (let i = 0; i < states.length; i++) {
      if (!visited.has(states[i].id)) {
        layers.push([states[i].id]);
        visited.add(states[i].id);
      }
    }

    return layers;
  },

  _layoutToPositions: function(layers, _stateCount) {
    const DIAGRAM_W = Math.max(640, (layers.length + 1) * 140);
    let maxLayerSize = 1;
    for (let i = 0; i < layers.length; i++) {
      if (layers[i].length > maxLayerSize) {
        maxLayerSize = layers[i].length;
      }
    }
    const canvasH = Math.max(360, maxLayerSize * 130 + 60);
    const yStep = Math.max(120, Math.floor((canvasH - 80) / maxLayerSize));
    const positions = {};
    const numLayers = layers.length;

    for (let li = 0; li < numLayers; li++) {
      const layer = layers[li];
      const x = DIAGRAM_W * (li + 1) / (numLayers + 1);
      const totalSpan = (layer.length - 1) * yStep;
      const startY = Math.max(80, Math.round((canvasH - totalSpan) / 2));
      for (let si = 0; si < layer.length; si++) {
        const y = startY + si * yStep;
        positions[layer[si]] = { x: Math.round(x), y: Math.round(y) };
      }
    }

    return { positions: positions, width: DIAGRAM_W, height: canvasH };
  },

  _statesWithPositions: function(stateList, positions, transitions) {
    const selfLoops = {};
    if (transitions) {
      for (let i = 0; i < transitions.length; i++) {
        const t = transitions[i];
        if (t.from === t.to) {
          if (!selfLoops[t.from]) selfLoops[t.from] = [];
          selfLoops[t.from].push(t.input);
        }
      }
    }
    return stateList.map(function(s) {
      const pos = positions[s.id] || { x: 0, y: 0 };
      const loops = selfLoops[s.id];
      return Object.assign({}, s, {
        x: pos.x,
        y: pos.y,
        selfLoopLabel: loops ? '↻ ' + loops.join(',') : '',
        isHighlighted: false
      });
    });
  },

  _buildArrows: function(transitions, positions) {
    const STATE_R = 35;
    const HEAD_LEN = 12;
    const BIDIR_OFFSET = 12;
    const LABEL_OFFSET = 18;

    // 1. Group same-direction transitions (from -> to) into a single arrow
    const groupMap = {};
    const groupOrder = [];
    for (let ti = 0; ti < transitions.length; ti++) {
      const t = transitions[ti];
      if (t.from === t.to) continue; // skip self-loops (rendered as badge on state)

      const dirKey = t.from + '->' + t.to;
      if (!groupMap[dirKey]) {
        groupMap[dirKey] = {
          from: t.from,
          to: t.to,
          inputs: []
        };
        groupOrder.push(dirKey);
      }
      if (groupMap[dirKey].inputs.indexOf(t.input) === -1) {
        groupMap[dirKey].inputs.push(t.input);
      }
    }

    const arrows = [];
    for (let gi = 0; gi < groupOrder.length; gi++) {
      const g = groupMap[groupOrder[gi]];
      const src = positions[g.from];
      const dst = positions[g.to];
      if (!src || !dst) continue;

      const dx = dst.x - src.x;
      const dy = dst.y - src.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 1) continue;

      const angle = Math.atan2(dy, dx);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const nx = -sin;
      const ny = cos;

      // 2. Offset bidirectional pairs perpendicular to edge for clean separation
      const isBidir = Boolean(groupMap[g.to + '->' + g.from]);
      const shiftX = isBidir ? nx * BIDIR_OFFSET : 0;
      const shiftY = isBidir ? ny * BIDIR_OFFSET : 0;

      const startX = src.x + STATE_R * cos + shiftX;
      const startY = src.y + STATE_R * sin + shiftY;
      const endX = dst.x - (STATE_R + HEAD_LEN) * cos + shiftX;
      const endY = dst.y - (STATE_R + HEAD_LEN) * sin + shiftY;

      const segDx = endX - startX;
      const segDy = endY - startY;
      const dot = segDx * cos + segDy * sin;
      const lineLen = dot > 0 ? Math.sqrt(segDx * segDx + segDy * segDy) : 0;
      if (lineLen < 2) continue;

      const midX = (startX + endX) / 2;
      const midY = (startY + endY) / 2;

      let labelX;
      let labelY;
      if (isBidir) {
        labelX = midX + nx * LABEL_OFFSET;
        labelY = midY + ny * LABEL_OFFSET;
      } else if (Math.abs(cos) >= Math.abs(sin)) {
        labelX = midX;
        labelY = midY - LABEL_OFFSET;
      } else {
        labelX = midX + nx * LABEL_OFFSET;
        labelY = midY + ny * LABEL_OFFSET;
      }

      const inputLabel = g.inputs.join(', ');
      const isEpsilon = g.inputs.every(function(ch) { return ch === 'ε'; });

      arrows.push({
        key: g.from + '->' + g.to + '-' + inputLabel,
        from: g.from,
        to: g.to,
        input: inputLabel,
        isEpsilon: isEpsilon,
        isHighlight: false,
        x: Math.round(startX),
        y: Math.round(startY - 1.5),
        len: Math.round(lineLen),
        deg: angle * 180 / Math.PI,
        headX: Math.round(endX),
        headY: Math.round(endY - 6),
        labelX: Math.round(labelX),
        labelY: Math.round(labelY)
      });
    }

    return arrows;
  },

  // ── 引导弹窗 ──

  onRegexIntroClose: function() {
    this.setData({ showRegexIntro: false });
    try { wx.setStorageSync('intro_v2_regex-dfa', true); } catch (e) {
      // ignore storage errors
    }
  }
});
