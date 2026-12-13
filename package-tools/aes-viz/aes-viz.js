const { hexToBytes, bytesToHex } = require('../../utils/aes-core');
const { AES_ROWS, AES_COLS, bytesToState, stateToBytes, subBytes, shiftRows, mixColumns, addRoundKey } = require('../../utils/aes-state');
const { keyExpansion, getRoundKey, keyExpansionWithSteps } = require('../../utils/aes-key-expansion');

const STEP_NAMES = ['SubBytes', 'ShiftRows', 'MixColumns', 'AddRoundKey'];
const PRESETS = [
  { name: 'FIPS 197 标准向量', pt: '00112233445566778899aabbccddeeff', key: '000102030405060708090a0b0c0d0e0f' },
  { name: '全零', pt: '00000000000000000000000000000000', key: '00000000000000000000000000000000' },
  { name: '全 0xFF', pt: 'ffffffffffffffffffffffffffffffff', key: 'ffffffffffffffffffffffffffffffff' }
];

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    hexPlaintext: '',
    hexKey: '',
    presetIndex: 0,
    presetRange: ['FIPS 197 标准向量', '全零', '全 0xFF'],
    inputError: '',
    hasComputed: false,
    currentRound: 0,
    currentStep: 0,
    totalRounds: 10,
    showKeyExpansion: false,
    currentStepName: '',
    currentTitle: '',
    ciphertextHex: '',
    initialRoundKey: '',

    // Precomputed matrix display data
    matrixCells: [],
    stepSequence: [],
    sboxDisplay: [],
    mixcolDisplay: [],
    shiftRowInfo: [],
    roundKeyDisplay: '',
    keyWordsDisplay: [],

    // AES 侧边帮助面板
    aesHelpVisible: false,
    aesHelpItems: [
      { step: '① 输入明文与密钥', desc: '在输入框中输入 16 字节（32 个十六进制字符）的明文和密钥。内置 FIPS 197 标准测试向量和全零/全 FF 预设。' },
      { step: '② 密钥扩展 (KeyExpansion)', desc: '从初始密钥生成 44 个字 W[0..43] 的轮密钥。支持展开/折叠查看每轮的扩展过程。' },
      { step: '③ 初始轮 AddRoundKey', desc: '第 0 轮将明文状态矩阵与初始轮密钥进行逐字节 XOR 运算。' },
      { step: '④ 主轮操作 (×10)', desc: '每轮依次执行 SubBytes（S 盒替换）、ShiftRows（行移位）、MixColumns（列混合，第 10 轮跳过）、AddRoundKey（轮密钥加）。矩阵展示执行该步骤后的结果状态。' },
      { step: '⑤ 步进控制', desc: '使用「轮次」和「步骤」的 ◀ / ▶ 按钮逐步查看 4×4 状态矩阵与每步变换详情。' }
    ]
  },

  _trace: null,
  _keyTrace: null,

  onLoad: function() {
    this._trace = [];
    this._keyTrace = null;
    this._applyPreset(0);
  },

  // ── 预设 ──

  onPresetChange: function(e) {
    const idx = Number(e.detail.value);
    this._applyPreset(idx);
  },

  _applyPreset: function(idx) {
    const preset = PRESETS[idx] || PRESETS[0];
    this.setData({
      hexPlaintext: preset.pt,
      hexKey: preset.key,
      presetIndex: idx,
      inputError: '',
      hasComputed: false
    });
  },

  // ── 输入 ──

  onPlaintextInput: function(e) {
    this.setData({ hexPlaintext: e.detail.value, inputError: '' });
  },

  onKeyInput: function(e) {
    this.setData({ hexKey: e.detail.value, inputError: '' });
  },

  _validateInput: function(text) {
    const cleaned = text.replace(/\s+/g, '');
    if (cleaned.length === 0) return '请输入十六进制数据';
    if (cleaned.length !== 32) return '需要 32 个十六进制字符（16 字节）';
    if (!/^[0-9a-fA-F]+$/.test(cleaned)) return '包含非法十六进制字符';
    return '';
  },

  // ── 格式化 ──

  _fmtHex: function(b) {
    return (b < 16 ? '0' : '') + b.toString(16);
  },

  _fmtWord: function(w) {
    if (!w) return '';
    return w.map(function(b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(' ');
  },

  _makeMatrixCells: function(stateBytes, modifiedRowCols) {
    if (!stateBytes) return [];
    const modSet = {};
    if (modifiedRowCols) {
      modifiedRowCols.forEach(function(m) {
        modSet[m.row * AES_COLS + m.col] = true;
      });
    }
    const cells = [];
    // Column-major: iterate col then row to build visual grid
    for (let row = 0; row < AES_ROWS; row++) {
      for (let col = 0; col < AES_COLS; col++) {
        const idx = col * AES_COLS + row;
        const hex = this._fmtHex(stateBytes[idx]);
        const isMod = !!modSet[row * AES_COLS + col];
        cells.push({
          hex: hex,
          isModified: isMod,
          row: row,
          col: col
        });
      }
    }
    return cells;
  },

  // ── 加密 ──

  onEncryptTap: function() {
    const ptErr = this._validateInput(this.data.hexPlaintext);
    if (ptErr) {
      this.setData({ inputError: '明文: ' + ptErr });
      return;
    }
    const keyErr = this._validateInput(this.data.hexKey);
    if (keyErr) {
      this.setData({ inputError: '密钥: ' + keyErr });
      return;
    }

    try {
      this._computeAes();
    } catch (e) {
      this.setData({ inputError: '计算失败: ' + e.message });
    }
  },

  onResetTap: function() {
    this._trace = [];
    this._keyTrace = null;
    this._applyPreset(this.data.presetIndex);
    this.setData({
      hasComputed: false,
      currentRound: 0,
      currentStep: 0,
      currentStepName: '',
      currentTitle: '',
      ciphertextHex: '',
      initialRoundKey: '',
      matrixCells: [],
      stepSequence: [],
      sboxDisplay: [],
      mixcolDisplay: [],
      shiftRowInfo: [],
      roundKeyDisplay: '',
      keyWordsDisplay: []
    });
  },

  _computeRound0: function(state, w, trace) {
    const roundKey0 = getRoundKey(w, 0);
    const afterARK0 = addRoundKey(state, roundKey0);
    const arkBytes0 = stateToBytes(afterARK0);
    const beforeBytes0 = stateToBytes(state);

    trace.push({
      round: 0,
      beforeBytes: beforeBytes0,
      arkBytes: arkBytes0,
      roundKey: roundKey0
    });

    return afterARK0;
  },

  _computeMainRounds: function(state, w, trace) {
    for (let round = 1; round <= 10; round++) {
      const roundKey = getRoundKey(w, round);

      // Before round
      const beforeBytes = stateToBytes(state);

      // Step 1: SubBytes
      const afterSB = subBytes(state);
      const sbBytes = stateToBytes(afterSB);

      // Step 2: ShiftRows
      const afterSR = shiftRows(afterSB);
      const srBytes = stateToBytes(afterSR);

      // Step 3: MixColumns (skip for round 10)
      let mcBytes;
      let mixColDetails = null;
      if (round < 10) {
        const afterMC = mixColumns(afterSR);
        mcBytes = stateToBytes(afterMC);
        mixColDetails = this._buildMixColDetail(afterSR, afterMC);
      } else {
        mcBytes = srBytes;
      }

      // Step 4: AddRoundKey
      const afterARK = addRoundKey(bytesToState(mcBytes), roundKey);
      const arkBytes = stateToBytes(afterARK);

      // S-box details for SubBytes
      const sBoxDetails = this._buildSBoxDetail(state, afterSB);

      trace.push({
        round: round,
        beforeBytes: beforeBytes,
        sbBytes: sbBytes,
        srBytes: srBytes,
        mcBytes: mcBytes,
        arkBytes: arkBytes,
        roundKey: roundKey,
        sBoxDetails: sBoxDetails,
        mixColDetails: mixColDetails
      });

      state = afterARK;
    }

    return state;
  },

  _computeAes: function() {
    const plaintext = hexToBytes(this.data.hexPlaintext);
    const key = hexToBytes(this.data.hexKey);
    const w = keyExpansion(key);
    const keyTrace = keyExpansionWithSteps(key);

    const trace = [];
    let state = bytesToState(plaintext);

    state = this._computeRound0(state, w, trace);
    state = this._computeMainRounds(state, w, trace);

    const ciphertext = bytesToHex(stateToBytes(state));
    const initialRoundKeyBytes = this._fmtWord(getRoundKey(w, 0));

    this._trace = trace;
    this._keyTrace = keyTrace;
    const keyWordsDisplay = this._renderKeyWordsDisplay(keyTrace);

    this.setData({
      hasComputed: true,
      currentRound: 0,
      currentStep: 0,
      ciphertextHex: ciphertext,
      initialRoundKey: initialRoundKeyBytes,
      keyWordsDisplay: keyWordsDisplay
    });

    this._renderCurrentStep();
  },

  _buildSBoxDetail: function(before, after) {
    const detail = [];
    for (let row = 0; row < AES_ROWS; row++) {
      for (let col = 0; col < AES_COLS; col++) {
        detail.push({
          row: row,
          col: col,
          before: before[row][col],
          after: after[row][col]
        });
      }
    }
    return detail;
  },

  _buildMixColDetail: function(before, after) {
    const details = [];
    for (let col = 0; col < AES_COLS; col++) {
      details.push({
        col: col,
        inputs: [before[0][col], before[1][col], before[2][col], before[3][col]],
        outputs: [after[0][col], after[1][col], after[2][col], after[3][col]]
      });
    }
    return details;
  },

  // ── 步进控制 ──

  onPrevRound: function() {
    if (this.data.currentRound <= 0) return;
    this.setData({ currentRound: this.data.currentRound - 1, currentStep: 0 });
    this._renderCurrentStep();
  },

  onNextRound: function() {
    if (this.data.currentRound >= 10) return;
    this.setData({ currentRound: this.data.currentRound + 1, currentStep: 0 });
    this._renderCurrentStep();
  },

  onPrevStep: function() {
    const round = this.data.currentRound;
    const step = this.data.currentStep;
    if (round === 0) return; // Round 0 has no sub-steps
    if (step > 0) {
      const prevStep = (round === 10 && step === 3) ? 1 : step - 1;
      this.setData({ currentStep: prevStep });
      this._renderCurrentStep();
    }
  },

  onNextStep: function() {
    const round = this.data.currentRound;
    const step = this.data.currentStep;
    if (round === 0) return; // Round 0 has no sub-steps
    if (step < 3) {
      const nextStep = (round === 10 && step === 1) ? 3 : step + 1;
      this.setData({ currentStep: nextStep });
      this._renderCurrentStep();
    }
  },

  _renderStateMatrix: function(round, step, entry) {
    let stateBytes;
    const modifiedRowCols = [];
    let sboxDisplay = [];
    let mixcolDisplay = [];
    let shiftRowInfo = [];
    let roundKeyDisplay = '';

    if (round === 0) {
      // Round 0: initial AddRoundKey (single operation)
      stateBytes = entry.arkBytes;
      for (let row = 0; row < AES_ROWS; row++) {
        for (let col = 0; col < AES_COLS; col++) {
          modifiedRowCols.push({ row: row, col: col });
        }
      }
      roundKeyDisplay = this._fmtWord(entry.roundKey);
    } else if (step === 0) {
      // SubBytes: show state AFTER SubBytes
      stateBytes = entry.sbBytes;
      for (let row = 0; row < AES_ROWS; row++) {
        for (let col = 0; col < AES_COLS; col++) {
          modifiedRowCols.push({ row: row, col: col });
        }
      }
      if (entry.sBoxDetails) {
        sboxDisplay = entry.sBoxDetails.map(function(d) {
          return {
            beforeHex: (d.before < 16 ? '0' : '') + d.before.toString(16),
            afterHex: (d.after < 16 ? '0' : '') + d.after.toString(16)
          };
        });
      }
    } else if (step === 1) {
      // ShiftRows: show state AFTER ShiftRows
      stateBytes = entry.srBytes;
      for (let col = 0; col < AES_COLS; col++) {
        modifiedRowCols.push({ row: 1, col: col });
        modifiedRowCols.push({ row: 2, col: col });
        modifiedRowCols.push({ row: 3, col: col });
      }
      shiftRowInfo = [
        '第 0 行不移位',
        '第 1 行循环左移 1 字节',
        '第 2 行循环左移 2 字节',
        '第 3 行循环左移 3 字节'
      ];
    } else if (step === 2) {
      // MixColumns: show state AFTER MixColumns
      stateBytes = entry.mcBytes;
      for (let row = 0; row < AES_ROWS; row++) {
        for (let col = 0; col < AES_COLS; col++) {
          modifiedRowCols.push({ row: row, col: col });
        }
      }
      if (entry.mixColDetails) {
        mixcolDisplay = entry.mixColDetails.map(function(mc) {
          return {
            col: mc.col,
            inputHexes: mc.inputs.map(function(b) { return (b < 16 ? '0' : '') + b.toString(16); }),
            outputHexes: mc.outputs.map(function(b) { return (b < 16 ? '0' : '') + b.toString(16); })
          };
        });
      }
    } else {
      // AddRoundKey: show state AFTER AddRoundKey
      stateBytes = entry.arkBytes;
      for (let row = 0; row < AES_ROWS; row++) {
        for (let col = 0; col < AES_COLS; col++) {
          modifiedRowCols.push({ row: row, col: col });
        }
      }
      roundKeyDisplay = this._fmtWord(entry.roundKey);
    }

    return {
      stateBytes: stateBytes,
      modifiedRowCols: modifiedRowCols,
      sboxDisplay: sboxDisplay,
      mixcolDisplay: mixcolDisplay,
      shiftRowInfo: shiftRowInfo,
      roundKeyDisplay: roundKeyDisplay
    };
  },

  _renderStepSequence: function(round, step) {
    if (round === 0) {
      return STEP_NAMES.map(function(name, i) {
        return {
          name: name,
          active: i === 3,
          done: i === 3,
          skipped: i !== 3
        };
      });
    }
    return STEP_NAMES.map(function(name, i) {
      const skipped = round === 10 && i === 2;
      return {
        name: name,
        active: !skipped && i === step,
        done: !skipped && i < step,
        skipped: skipped
      };
    });
  },

  _renderKeyWordsDisplay: function(keyTrace) {
    const keyWordsDisplay = [];
    if (keyTrace) {
      keyTrace.steps.forEach(function(s) {
        keyWordsDisplay.push({
          index: s.index,
          type: s.type === 'initial' ? '初始' : s.type === 'rotSubRcon' ? 'RotWord+SubWord+Rcon' : '直接 XOR',
          hex: s.output.map(function(b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(' '),
          inputHex: s.type !== 'initial' ? s.input.map(function(b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(' ') : '',
          rotatedHex: s.rotatedWord ? s.rotatedWord.map(function(b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(' ') : '',
          subWordHex: s.substitutedWord ? s.substitutedWord.map(function(b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(' ') : '',
          rconHex: s.rcon ? s.rcon.map(function(b) { return (b < 16 ? '0' : '') + b.toString(16); }).join(' ') : '',
          isSpecial: s.type === 'rotSubRcon'
        });
      });
    }
    return keyWordsDisplay;
  },

  _renderCurrentStep: function() {
    const round = this.data.currentRound;
    const step = this.data.currentStep;
    const trace = this._trace;
    if (!trace || trace.length === 0) return;

    const entry = trace[round];
    if (!entry) return;

    const matrixData = this._renderStateMatrix(round, step, entry);
    const stepSequence = this._renderStepSequence(round, step);

    const currentStepName = round === 0 ? 'AddRoundKey（初始密钥）' : STEP_NAMES[step];
    const currentTitle = round === 0
      ? 'Round 0: AddRoundKey（初始密钥）'
      : currentStepName + ' · 第 ' + round + ' 轮';

    this.setData({
      currentStepName: currentStepName,
      currentTitle: currentTitle,
      matrixCells: this._makeMatrixCells(matrixData.stateBytes, matrixData.modifiedRowCols),
      stepSequence: stepSequence,
      sboxDisplay: matrixData.sboxDisplay,
      mixcolDisplay: matrixData.mixcolDisplay,
      shiftRowInfo: matrixData.shiftRowInfo,
      roundKeyDisplay: matrixData.roundKeyDisplay
    });
  },

  // ── 密钥扩展面板 ──

  onToggleKeyExpansion: function() {
    this.setData({ showKeyExpansion: !this.data.showKeyExpansion });
  },

  // ── AES 侧边帮助面板 ──

  onAesHelpToggle: function() {
    this.setData({ aesHelpVisible: !this.data.aesHelpVisible });
  },

  onAesHelpClose: function() {
    this.setData({ aesHelpVisible: false });
  }
});
