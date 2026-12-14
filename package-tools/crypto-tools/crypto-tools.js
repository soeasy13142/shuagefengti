/**
 * 密码工具箱页面
 * 集成凯撒密码、维吉尼亚密码、栅栏密码三种古典密码
 * @module package-tools/crypto-tools/crypto-tools
 */

const {
  caesarEncrypt,
  caesarDecrypt,
  caesarBruteForce
} = require('../../utils/cipher-caesar');
const {
  vigenereEncrypt,
  vigenereDecrypt,
  vigenereWithSteps
} = require('../../utils/cipher-vigenere');
const {
  railFenceEncrypt,
  railFenceDecrypt,
  railFenceBruteForce,
  railFenceStructure
} = require('../../utils/cipher-railfence');
const {
  analyzeFrequency,
  STANDARD_ENGLISH_FREQ_BY_LETTER
} = require('../../utils/cipher-freq');

const MAX_INPUT_LENGTH = 5000;
const MAX_VIZ_LEN = 80;
const MAX_BRUTE_PREVIEW = 120;
const TAB_INPUT_KEY = {
  caesar: 'caesarInput',
  vigenere: 'vigenereInput',
  railfence: 'railFenceInput'
};

function _enrichFreq(rows) {
  return rows.map(function (r) {
    const stdPct = (STANDARD_ENGLISH_FREQ_BY_LETTER[r.letter] && STANDARD_ENGLISH_FREQ_BY_LETTER[r.letter].pct) || 0;
    return Object.assign({}, r, {
      barWidthPct: Math.min(100, Math.round(r.pct * 5 * 10) / 10),
      stdWidthPct: Math.min(100, Math.round(stdPct * 5 * 10) / 10)
    });
  });
}

function _clipBrute(rows) {
  return rows.map(function (r) {
    return Object.assign({}, r, {
      result: r.result.length > MAX_BRUTE_PREVIEW
        ? r.result.slice(0, MAX_BRUTE_PREVIEW) + '…'
        : r.result
    });
  });
}

/**
 * Preset examples for each cipher
 */
const PRESETS = {
  caesar: [
    { label: 'The quick brown fox', text: 'The quick brown fox jumps over the lazy dog' },
    { label: 'I came I saw', text: 'I came I saw I conquered' },
    { label: 'Hello World', text: 'Hello, World!' },
    { label: 'ALL UPPERCASE', text: 'THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG' },
    { label: '密码学名言', text: 'Ciphers are the keys to secrets, old and new' }
  ],
  vigenere: [
    { label: 'Attack at dawn', text: 'ATTACK AT DAWN' },
    { label: 'Meet me at', text: 'Meet me at the usual place' },
    { label: 'Hello World', text: 'Hello, World!' },
    { label: 'Secret message', text: 'This is a secret message for you' },
    { label: 'Caesar quote', text: 'Veni vidi vici' }
  ],
  railfence: [
    { label: 'We are discovered', text: 'WE ARE DISCOVERED FLEE AT ONCE' },
    { label: 'Hello World', text: 'Hello, World!' },
    { label: 'Programming', text: 'Programming is fun' },
    { label: 'Secret code', text: 'This is a secret code' },
    { label: 'Long message', text: 'The quick brown fox jumps over the lazy dog' }
  ]
};

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    // Tab
    activeTab: 'caesar',

    // Caesar
    caesarShift: 3,
    caesarInput: '',
    caesarResult: '',
    caesarShowBruteForce: false,
    caesarBruteForceResults: [],
    caesarShowFreq: false,
    caesarFreqResults: [],
    caesarStdFreq: STANDARD_ENGLISH_FREQ_BY_LETTER,

    // Vigenere
    vigenereKey: '',
    vigenereInput: '',
    vigenereResult: '',
    vigenereShowSteps: false,
    vigenereStepData: null,
    vigenereStepsTruncated: false,
    vigenereShowFreq: false,
    vigenereFreqResults: [],
    vigenereStdFreq: STANDARD_ENGLISH_FREQ_BY_LETTER,

    // Rail Fence
    railFenceRails: 3,
    railFenceInput: '',
    railFenceResult: '',
    railFenceShowStructure: false,
    railFenceStructureData: null,
    railFenceStructTruncated: false,
    railFenceShowBruteForce: false,
    railFenceBruteForceResults: [],

    // Preset data arrays for picker range binding
    caesarPresets: PRESETS.caesar,
    vigenerePresets: PRESETS.vigenere,
    railfencePresets: PRESETS.railfence,

    // Common
    maxInputLength: MAX_INPUT_LENGTH
  },

  // ── Tab switching ──

  /** Switch active tab */
  onTabSwitch: function (e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ activeTab: tab });
  },

  // ── Preset selection ──

  /** Select preset text for current tab */
  onPresetSelect: function (e) {
    const { tab } = e.currentTarget.dataset;
    const index = parseInt(e.detail.value, 10);
    const preset = PRESETS[tab] && PRESETS[tab][index];
    const key = TAB_INPUT_KEY[tab];
    if (!preset || !key) return;
    const patch = { [key]: preset.text };
    if (tab === 'caesar') {
      patch.caesarBruteForceResults = this.data.caesarShowBruteForce ? _clipBrute(caesarBruteForce(preset.text)) : [];
      patch.caesarFreqResults = this.data.caesarShowFreq ? _enrichFreq(analyzeFrequency(preset.text)) : [];
    } else if (tab === 'vigenere') {
      patch.vigenereStepData = null;
      patch.vigenereStepsTruncated = false;
      patch.vigenereFreqResults = this.data.vigenereShowFreq ? _enrichFreq(analyzeFrequency(preset.text)) : [];
      if (this.data.vigenereShowSteps && this.data.vigenereKey) {
        this._computeVigenereStepsInto(patch, preset.text, this.data.vigenereKey);
      }
    } else if (tab === 'railfence') {
      const rails = Math.max(2, Math.min(20, this.data.railFenceRails || 2));
      patch.railFenceStructureData = this.data.railFenceShowStructure
        ? railFenceStructure(preset.text.slice(0, MAX_VIZ_LEN), rails)
        : null;
      patch.railFenceStructTruncated = this.data.railFenceShowStructure && preset.text.length > MAX_VIZ_LEN;
      patch.railFenceBruteForceResults = this.data.railFenceShowBruteForce ? _clipBrute(railFenceBruteForce(preset.text)) : [];
    }
    this.setData(patch);
  },

  _computeVigenereStepsInto: function (patch, text, key) {
    if (!text || !key) {
      patch.vigenereStepData = null;
      patch.vigenereStepsTruncated = false;
      return;
    }
    try {
      patch.vigenereStepData = vigenereWithSteps(text.slice(0, MAX_VIZ_LEN), key);
      patch.vigenereStepsTruncated = text.length > MAX_VIZ_LEN;
    } catch (err) {
      patch.vigenereStepData = null;
      patch.vigenereStepsTruncated = false;
    }
  },

  // ── Input field handlers ──

  onCaesarInput: function (e) {
    const val = e.detail.value;
    this.setData({
      caesarInput: val,
      caesarBruteForceResults: this.data.caesarShowBruteForce && val ? _clipBrute(caesarBruteForce(val)) : [],
      caesarFreqResults: this.data.caesarShowFreq && val ? _enrichFreq(analyzeFrequency(val)) : []
    });
  },

  onCaesarShiftInput: function (e) {
    this.setData({ caesarShift: parseInt(e.detail.value, 10) || 0 });
  },

  onVigenereInput: function (e) {
    const val = e.detail.value;
    const patch = {
      vigenereInput: val,
      vigenereStepData: null,
      vigenereStepsTruncated: false,
      vigenereFreqResults: this.data.vigenereShowFreq && val ? _enrichFreq(analyzeFrequency(val)) : []
    };
    if (this.data.vigenereShowSteps && val && this.data.vigenereKey) {
      this._computeVigenereStepsInto(patch, val, this.data.vigenereKey);
    }
    this.setData(patch);
  },

  onVigenereKeyInput: function (e) {
    const key = e.detail.value;
    const patch = {
      vigenereKey: key,
      vigenereStepData: null,
      vigenereStepsTruncated: false
    };
    if (this.data.vigenereShowSteps && this.data.vigenereInput && key) {
      this._computeVigenereStepsInto(patch, this.data.vigenereInput, key);
    }
    this.setData(patch);
  },

  onRailFenceInput: function (e) {
    const val = e.detail.value;
    const rails = Math.max(2, Math.min(20, this.data.railFenceRails || 2));
    this.setData({
      railFenceInput: val,
      railFenceStructureData: this.data.railFenceShowStructure && val
        ? railFenceStructure(val.slice(0, MAX_VIZ_LEN), rails)
        : null,
      railFenceStructTruncated: this.data.railFenceShowStructure && val.length > MAX_VIZ_LEN,
      railFenceBruteForceResults: this.data.railFenceShowBruteForce && val ? _clipBrute(railFenceBruteForce(val)) : []
    });
  },

  onRailFenceRailsInput: function (e) {
    const parsed = parseInt(e.detail.value, 10) || 2;
    const rails = Math.max(2, Math.min(20, parsed));
    const val = this.data.railFenceInput;
    this.setData({
      railFenceRails: parsed,
      railFenceStructureData: this.data.railFenceShowStructure && val
        ? railFenceStructure(val.slice(0, MAX_VIZ_LEN), rails)
        : null,
      railFenceStructTruncated: this.data.railFenceShowStructure && val.length > MAX_VIZ_LEN
    });
  },

  // ── Caesar cipher operations ──

  /** Encrypt with Caesar cipher */
  onCaesarEncrypt: function () {
    const text = this.data.caesarInput;
    if (!text) {
      wx.showToast({ title: '请输入文本', icon: 'none' });
      return;
    }
    if (text.length > MAX_INPUT_LENGTH) {
      wx.showToast({ title: '输入过长，请缩减', icon: 'none' });
      return;
    }
    const shift = Math.max(1, Math.min(25, this.data.caesarShift || 3));
    const result = caesarEncrypt(text, shift);
    this.setData({ caesarResult: result, caesarShift: shift });
  },

  /** Decrypt with Caesar cipher */
  onCaesarDecrypt: function () {
    const text = this.data.caesarInput;
    if (!text) {
      wx.showToast({ title: '请输入文本', icon: 'none' });
      return;
    }
    if (text.length > MAX_INPUT_LENGTH) {
      wx.showToast({ title: '输入过长，请缩减', icon: 'none' });
      return;
    }
    const shift = Math.max(1, Math.min(25, this.data.caesarShift || 3));
    const result = caesarDecrypt(text, shift);
    this.setData({ caesarResult: result, caesarShift: shift });
  },

  /** Toggle brute force panel */
  onCaesarToggleBruteForce: function () {
    const show = !this.data.caesarShowBruteForce;
    let results = this.data.caesarBruteForceResults;
    if (show && this.data.caesarInput) {
      results = _clipBrute(caesarBruteForce(this.data.caesarInput));
    }
    this.setData({
      caesarShowBruteForce: show,
      caesarBruteForceResults: results
    });
  },

  /** Toggle frequency analysis panel */
  onCaesarToggleFreq: function () {
    const show = !this.data.caesarShowFreq;
    let results = this.data.caesarFreqResults;
    if (show && this.data.caesarInput) {
      results = _enrichFreq(analyzeFrequency(this.data.caesarInput));
    }
    this.setData({
      caesarShowFreq: show,
      caesarFreqResults: results
    });
  },

  // ── Vigenere cipher operations ──

  /** Encrypt with Vigenere cipher */
  onVigenereEncrypt: function () {
    const text = this.data.vigenereInput;
    const key = this.data.vigenereKey;
    if (!text) {
      wx.showToast({ title: '请输入文本', icon: 'none' });
      return;
    }
    if (!key || !key.trim()) {
      wx.showToast({ title: '请输入密钥', icon: 'none' });
      return;
    }
    if (text.length > MAX_INPUT_LENGTH) {
      wx.showToast({ title: '输入过长，请缩减', icon: 'none' });
      return;
    }
    try {
      const result = vigenereEncrypt(text, key);
      this.setData({ vigenereResult: result });
    } catch (err) {
      wx.showToast({ title: err.message || '加密失败', icon: 'none' });
    }
  },

  /** Decrypt with Vigenere cipher */
  onVigenereDecrypt: function () {
    const text = this.data.vigenereInput;
    const key = this.data.vigenereKey;
    if (!text) {
      wx.showToast({ title: '请输入文本', icon: 'none' });
      return;
    }
    if (!key || !key.trim()) {
      wx.showToast({ title: '请输入密钥', icon: 'none' });
      return;
    }
    if (text.length > MAX_INPUT_LENGTH) {
      wx.showToast({ title: '输入过长，请缩减', icon: 'none' });
      return;
    }
    try {
      const result = vigenereDecrypt(text, key);
      this.setData({ vigenereResult: result });
    } catch (err) {
      wx.showToast({ title: err.message || '解密失败', icon: 'none' });
    }
  },

  /** Toggle step-by-step panel */
  onVigenereToggleSteps: function () {
    const show = !this.data.vigenereShowSteps;
    let stepData = this.data.vigenereStepData;
    let truncated = this.data.vigenereStepsTruncated;
    if (show && this.data.vigenereInput && this.data.vigenereKey) {
      try {
        stepData = vigenereWithSteps(this.data.vigenereInput.slice(0, MAX_VIZ_LEN), this.data.vigenereKey);
        truncated = this.data.vigenereInput.length > MAX_VIZ_LEN;
      } catch (err) {
        wx.showToast({ title: err.message || '计算失败', icon: 'none' });
        stepData = null;
        truncated = false;
      }
    }
    this.setData({
      vigenereShowSteps: show,
      vigenereStepData: show ? stepData : this.data.vigenereStepData,
      vigenereStepsTruncated: show ? truncated : this.data.vigenereStepsTruncated
    });
  },

  /** Toggle frequency analysis panel for Vigenere */
  onVigenereToggleFreq: function () {
    const show = !this.data.vigenereShowFreq;
    let results = this.data.vigenereFreqResults;
    if (show && this.data.vigenereInput) {
      results = _enrichFreq(analyzeFrequency(this.data.vigenereInput));
    }
    this.setData({
      vigenereShowFreq: show,
      vigenereFreqResults: results
    });
  },

  // ── Rail Fence cipher operations ──

  /** Encrypt with Rail Fence cipher */
  onRailFenceEncrypt: function () {
    const text = this.data.railFenceInput;
    if (!text) {
      wx.showToast({ title: '请输入文本', icon: 'none' });
      return;
    }
    if (text.length > MAX_INPUT_LENGTH) {
      wx.showToast({ title: '输入过长，请缩减', icon: 'none' });
      return;
    }
    const rails = Math.max(2, Math.min(20, this.data.railFenceRails || 2));
    const result = railFenceEncrypt(text, rails);
    this.setData({ railFenceResult: result, railFenceRails: rails });
  },

  /** Decrypt with Rail Fence cipher */
  onRailFenceDecrypt: function () {
    const text = this.data.railFenceInput;
    if (!text) {
      wx.showToast({ title: '请输入文本', icon: 'none' });
      return;
    }
    if (text.length > MAX_INPUT_LENGTH) {
      wx.showToast({ title: '输入过长，请缩减', icon: 'none' });
      return;
    }
    const rails = Math.max(2, Math.min(20, this.data.railFenceRails || 2));
    const result = railFenceDecrypt(text, rails);
    this.setData({ railFenceResult: result, railFenceRails: rails });
  },

  /** Toggle structure panel */
  onRailFenceToggleStructure: function () {
    const show = !this.data.railFenceShowStructure;
    let structData = this.data.railFenceStructureData;
    let truncated = this.data.railFenceStructTruncated;
    if (show && this.data.railFenceInput) {
      const rails = Math.max(2, Math.min(20, this.data.railFenceRails || 2));
      structData = railFenceStructure(this.data.railFenceInput.slice(0, MAX_VIZ_LEN), rails);
      truncated = this.data.railFenceInput.length > MAX_VIZ_LEN;
    }
    this.setData({
      railFenceShowStructure: show,
      railFenceStructureData: show ? structData : this.data.railFenceStructureData,
      railFenceStructTruncated: show ? truncated : this.data.railFenceStructTruncated
    });
  },

  /** Toggle brute force panel */
  onRailFenceToggleBruteForce: function () {
    const show = !this.data.railFenceShowBruteForce;
    let results = this.data.railFenceBruteForceResults;
    if (show && this.data.railFenceInput) {
      results = _clipBrute(railFenceBruteForce(this.data.railFenceInput));
    }
    this.setData({
      railFenceShowBruteForce: show,
      railFenceBruteForceResults: results
    });
  }
});
