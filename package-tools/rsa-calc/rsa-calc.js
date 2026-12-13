const { generateKeypair, encrypt, decrypt, modPowWithSteps, isPrime, detectWeakKey } = require('../../utils/rsa-core');
const { PRIMES_2_997 } = require('../../utils/rsa-primes');

const VALID_PRIMES = PRIMES_2_997.filter(function(p) { return p >= 3; });
const PRIME_INDICES = VALID_PRIMES.map(function(p, i) {
  return { id: i, val: p, label: '' + p };
});
const TEXT_MODE_OPTIONS = ['加密', '解密'];

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    // 素数选择
    primeList: PRIME_INDICES,
    primeIndexP: -1,
    primeIndexQ: -1,
    inputP: '17',
    inputQ: '19',
    pError: '',
    qError: '',

    // 密钥对
    keypair: null,

    // 加密/解密
    plaintext: '42',
    ciphertext: '',
    computedPlaintext: '',
    computedCiphertext: '',
    encrypted: null,
    decrypted: null,
    modPowSteps: null,
    modPowLabel: '',

    // 独立折叠状态
    showModPowDetails: false,
    showPhiDetails: false,
    showEeDetails: false,

    // 弱密钥提示
    wienerWarning: '',
    weakKeyWarnings: [],

    // 文字模式
    textModePlain: '',
    textModeResult: null,
    textModeOptions: TEXT_MODE_OPTIONS,
    textModeIndex: 0,
    textModeType: 'encrypt', // 'encrypt' | 'decrypt'
    textModeOutput: '',

    // 引导弹窗
    showRsaIntro: false
  },

  _knownKeys: null,

  onLoad: function() {
    this._knownKeys = [];
    this._updateFromInputs();
    let showIntro = false;
    try {
      showIntro = !wx.getStorageSync('intro_v2_rsa-calc');
    } catch (e) { /* 静默降级 */ }
    this.setData({ showRsaIntro: showIntro });
  },

  // ── 素数输入 ──

  _updateFromInputs: function() {
    const pStr = this.data.inputP.trim();
    const qStr = this.data.inputQ.trim();
    const p = /^\d+$/.test(pStr) ? parseInt(pStr, 10) : NaN;
    const q = /^\d+$/.test(qStr) ? parseInt(qStr, 10) : NaN;
    let pError = '';
    let qError = '';

    if (pStr === '' || isNaN(p)) {
      pError = '请输入整数';
    } else if (p <= 2 || p > 997) {
      pError = 'p 应在 3~997 之间（演示限制，p=2 会导致 n 可被轻易分解）';
    } else if (!isPrime(p)) {
      pError = 'p 不是素数';
    }

    if (qStr === '' || isNaN(q)) {
      qError = '请输入整数';
    } else if (q <= 2 || q > 997) {
      qError = 'q 应在 3~997 之间（演示限制，q=2 会导致 n 可被轻易分解）';
    } else if (!isPrime(q)) {
      qError = 'q 不是素数';
    }

    if (!pError && !qError && p === q) {
      qError = 'p 和 q 必须不同';
    }

    this.setData({ pError: pError, qError: qError });
    return { p: p, q: q, valid: !pError && !qError };
  },

  onPInput: function(e) {
    this.setData({ inputP: e.detail.value, primeIndexP: -1 });
    this._updateFromInputs();
  },

  onQInput: function(e) {
    this.setData({ inputQ: e.detail.value, primeIndexQ: -1 });
    this._updateFromInputs();
  },

  onPSelect: function(e) {
    const idx = parseInt(e.detail.value, 10);
    const val = VALID_PRIMES[idx];
    if (val === undefined) return;
    this.setData({ primeIndexP: idx, inputP: '' + val });
    this._updateFromInputs();
  },

  onQSelect: function(e) {
    const idx = parseInt(e.detail.value, 10);
    const val = VALID_PRIMES[idx];
    if (val === undefined) return;
    this.setData({ primeIndexQ: idx, inputQ: '' + val });
    this._updateFromInputs();
  },

  // ── 随机选择 ──

  onRandomP: function() {
    const other = parseInt(this.data.inputQ, 10);
    let idx = Math.floor(Math.random() * VALID_PRIMES.length);
    if (VALID_PRIMES[idx] === other) {
      idx = (idx + 1) % VALID_PRIMES.length;
    }
    const val = VALID_PRIMES[idx];
    this.setData({ primeIndexP: idx, inputP: '' + val });
    this._updateFromInputs();
  },

  onRandomQ: function() {
    const other = parseInt(this.data.inputP, 10);
    let idx = Math.floor(Math.random() * VALID_PRIMES.length);
    if (VALID_PRIMES[idx] === other) {
      idx = (idx + 1) % VALID_PRIMES.length;
    }
    const val = VALID_PRIMES[idx];
    this.setData({ primeIndexQ: idx, inputQ: '' + val });
    this._updateFromInputs();
  },

  // ── 密钥生成 ──

  onGenerateKeypair: function() {
    const result = this._updateFromInputs();
    if (!result.valid) {
      wx.showToast({ title: '请检查素数输入', icon: 'none' });
      return;
    }

    try {
      const key = generateKeypair(result.p, result.q);
      // 添加展示用计算字段
      const edProduct = key.e * key.d;
      const edQuotient = Math.floor(edProduct / key.phi);
      const edRemainder = edProduct % key.phi;
      const verifyDetail = key.e + '×' + key.d + ' = ' + edProduct + ' = ' + edQuotient + '×' + key.phi + ' + ' + edRemainder;
      key._verifyDetail = verifyDetail;

      // 弱密钥检测（含 Wiener + 共模）
      if (!this._knownKeys) this._knownKeys = [];
      const warnings = detectWeakKey(key, { knownKeys: this._knownKeys });
      let wienerWarning = '';
      const weakKeyWarnings = [];
      for (let i = 0; i < warnings.length; i++) {
        const w = warnings[i];
        if (w.indexOf('Wiener') !== -1) {
          wienerWarning = w;
        } else {
          weakKeyWarnings.push(w);
        }
      }

      // 记录已知密钥（用于共模检测），上限 50 条
      this._knownKeys.push({ n: key.n, e: key.e });
      if (this._knownKeys.length > 50) this._knownKeys.shift();

      this.setData({
        keypair: key,
        wienerWarning: wienerWarning,
        weakKeyWarnings: weakKeyWarnings,
        encrypted: null,
        decrypted: null,
        computedPlaintext: '',
        computedCiphertext: '',
        modPowSteps: null,
        showModPowDetails: false,
        showEeDetails: false
      });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  // ── 加密/解密 ──

  onEncrypt: function() {
    if (!this.data.keypair) {
      wx.showToast({ title: '请先生成密钥对', icon: 'none' });
      return;
    }
    const mStr = this.data.plaintext.trim();
    if (!/^\d+$/.test(mStr)) {
      wx.showToast({ title: '请输入非负整数明文', icon: 'none' });
      return;
    }
    const m = parseInt(mStr, 10);
    if (m < 0 || m >= this.data.keypair.n) {
      wx.showToast({ title: '明文需满足 0 ≤ m < ' + this.data.keypair.n, icon: 'none' });
      return;
    }

    const c = encrypt(m, this.data.keypair.e, this.data.keypair.n);
    const steps = modPowWithSteps(m, this.data.keypair.e, this.data.keypair.n);
    this.setData({
      encrypted: c,
      computedPlaintext: String(m),
      decrypted: null,
      computedCiphertext: '',
      modPowSteps: steps,
      modPowLabel: m + '^' + this.data.keypair.e + ' mod ' + this.data.keypair.n
    });
  },

  onDecrypt: function() {
    if (!this.data.keypair) {
      wx.showToast({ title: '请先生成密钥对', icon: 'none' });
      return;
    }
    const cStr = this.data.ciphertext.trim();
    if (!/^\d+$/.test(cStr)) {
      wx.showToast({ title: '请输入非负整数密文', icon: 'none' });
      return;
    }
    const c = parseInt(cStr, 10);
    if (c < 0 || c >= this.data.keypair.n) {
      wx.showToast({ title: '密文需满足 0 ≤ c < ' + this.data.keypair.n, icon: 'none' });
      return;
    }

    const m = decrypt(c, this.data.keypair.d, this.data.keypair.n);
    const steps = modPowWithSteps(c, this.data.keypair.d, this.data.keypair.n);
    this.setData({
      decrypted: m,
      computedCiphertext: String(c),
      encrypted: null,
      computedPlaintext: '',
      modPowSteps: steps,
      modPowLabel: c + '^' + this.data.keypair.d + ' mod ' + this.data.keypair.n
    });
  },

  onPlaintextInput: function(e) {
    this.setData({ plaintext: e.detail.value });
  },

  onCiphertextInput: function(e) {
    this.setData({ ciphertext: e.detail.value });
  },

  // ── 折叠展开 ──

  onToggleModPowDetails: function() {
    this.setData({ showModPowDetails: !this.data.showModPowDetails });
  },

  onTogglePhiDetails: function() {
    this.setData({ showPhiDetails: !this.data.showPhiDetails });
  },

  onToggleEeDetails: function() {
    this.setData({ showEeDetails: !this.data.showEeDetails });
  },

  // ── 文字模式 ──

  onTextModePlainInput: function(e) {
    this.setData({ textModePlain: e.detail.value });
  },

  onTextModeTypeChange: function(e) {
    const idx = parseInt(e.detail.value, 10);
    const type = idx === 1 ? 'decrypt' : 'encrypt';
    this.setData({
      textModeIndex: idx,
      textModeType: type,
      textModeResult: null,
      textModeOutput: ''
    });
  },

  onTextModeRun: function() {
    if (!this.data.keypair) {
      wx.showToast({ title: '请先生成密钥对', icon: 'none' });
      return;
    }
    const text = this.data.textModePlain;
    if (!text || !text.trim()) {
      wx.showToast({ title: '请输入内容', icon: 'none' });
      return;
    }

    const key = this.data.keypair;
    const isEncrypt = this.data.textModeType === 'encrypt';
    const results = [];

    if (isEncrypt) {
      for (let i = 0; i < text.length; i++) {
        if (text.charCodeAt(i) > 127) {
          wx.showToast({ title: '暂只支持 ASCII 字符', icon: 'none' });
          return;
        }
      }
      const cipherTokens = [];
      for (let j = 0; j < text.length; j++) {
        const code = text.charCodeAt(j);
        if (code >= key.n) {
          wx.showToast({ title: '字符码值 (' + code + ') 超出 n=' + key.n + '，请换更大 p/q', icon: 'none' });
          return;
        }
        const out = encrypt(code, key.e, key.n);
        cipherTokens.push(String(out));
        results.push({ col1: text[j], col2: code, col3: out });
      }
      this.setData({
        textModeResult: results,
        textModeOutput: cipherTokens.join(' ')
      });
    } else {
      const tokens = text.trim().split(/[\s,，]+/).filter(Boolean);
      let decodedStr = '';
      for (let k = 0; k < tokens.length; k++) {
        if (!/^\d+$/.test(tokens[k])) {
          wx.showToast({ title: '密文须为空格分隔的非负整数', icon: 'none' });
          return;
        }
        const c = parseInt(tokens[k], 10);
        if (c < 0 || c >= key.n) {
          wx.showToast({ title: '密文 ' + c + ' 超出范围 [0, ' + (key.n - 1) + ']', icon: 'none' });
          return;
        }
        const m = decrypt(c, key.d, key.n);
        const ch = (m >= 32 && m <= 126) ? String.fromCharCode(m) : '·';
        decodedStr += ch;
        results.push({ col1: c, col2: m, col3: ch });
      }
      this.setData({
        textModeResult: results,
        textModeOutput: decodedStr
      });
    }
  },

  onTextModeClear: function() {
    this.setData({ textModePlain: '', textModeResult: null, textModeOutput: '' });
  },

  // ── 引导弹窗 ──

  onRsaIntroClose: function() {
    this.setData({ showRsaIntro: false });
    try { wx.setStorageSync('intro_v2_rsa-calc', true); } catch (e) { /* 静默降级 */ }
  }
});
