const { resolveSteps, validateDomain } = require('../../utils/dns-resolver');
const { LRUCache } = require('../../utils/dns-cache');
const { DNS_TLD_SERVERS, DNS_AUTHORITATIVE_SERVERS } = require('../../utils/dns-data');

const SCENARIOS = ['首次查询', '再次查询命中缓存', 'CNAME 链'];

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    domain: 'example.com',
    scenarios: SCENARIOS,
    scenarioIndex: 0,
    steps: [],
    currentStep: 0,
    isPlaying: false,
    currentStepObj: null,
    payloadText: '',
    progressPercent: 0,
    tldLabel: '.com',
    tldServerText: 'a.gtld-servers.net · 192.5.6.30',
    authServerText: '',
    errorMessage: '',
    activeLane: '',
    // ℹ︎ 介绍
    toolId: 'dns-viz',
    showIntro: false
  },

  _cache: null,
  _playTimer: null,

  onLoad() {
    this._cache = new LRUCache(50);
    this._refreshAuthServer();
  },

  onUnload() {
    this._stopPlay();
  },

  onDomainInput(e) {
    this.setData({ domain: e.detail.value });
  },

  onScenarioChange(e) {
    this.setData({ scenarioIndex: Number(e.detail.value) });
  },

  onStartTap() {
    this._stopPlay();
    const { domain, scenarioIndex } = this.data;
    if (!validateDomain(domain)) {
      this.setData({
        errorMessage: `域名格式非法：${domain}`,
        steps: [],
        currentStep: 0,
        currentStepObj: null,
        payloadText: '',
        progressPercent: 0,
        activeLane: ''
      });
      return;
    }
    this.setData({ errorMessage: '' });

    this._refreshAuthServer();

    const scenario = ['first', 'cached', 'cname'][scenarioIndex];
    const steps = resolveSteps({
      domain,
      scenario,
      cache: this._cache,
      now: Math.floor(Date.now() / 1000)
    });

    if (steps.length === 1 && steps[0].type === 'error') {
      this.setData({
        errorMessage: steps[0].payload.error,
        steps: [],
        currentStep: 0,
        currentStepObj: null,
        payloadText: '',
        progressPercent: 0,
        activeLane: ''
      });
      return;
    }

    this.setData({ steps, currentStep: 0, isPlaying: false });
    this._renderStep(0);
    this._startPlay();
  },

  onResetTap() {
    this._stopPlay();
    this._cache.clear();
    this.setData({
      steps: [],
      currentStep: 0,
      currentStepObj: null,
      payloadText: '',
      progressPercent: 0,
      errorMessage: '',
      activeLane: ''
    });
    this._refreshAuthServer();
  },

  onPrevStep() {
    this._stopPlay();
    const { currentStep } = this.data;
    if (currentStep > 0) {
      this._renderStep(currentStep - 1);
    }
  },

  onNextStep() {
    this._stopPlay();
    const { currentStep, steps } = this.data;
    if (currentStep < steps.length - 1) {
      this._renderStep(currentStep + 1);
    }
  },

  onTogglePlay() {
    if (this.data.isPlaying) {
      this._stopPlay();
    } else {
      if (this.data.steps.length > 0 && this.data.currentStep >= this.data.steps.length - 1) {
        this._renderStep(0);
      }
      this._startPlay();
    }
  },

  _refreshAuthServer() {
    const raw = (this.data.domain || '').trim().toLowerCase();
    const baseDomain = raw.startsWith('www.') ? raw.slice(4) : raw;
    const parts = raw.split('.');
    const tld = parts.length > 1 ? parts[parts.length - 1] : 'com';
    const tldList = DNS_TLD_SERVERS[tld];
    const tldInfo = tldList ? tldList[0] : DNS_TLD_SERVERS.com[0];
    const tldLabel = tldList ? `.${tld}` : `.${tld} → .com`;
    const auth = DNS_AUTHORITATIVE_SERVERS[raw] ||
      DNS_AUTHORITATIVE_SERVERS[baseDomain] ||
      DNS_AUTHORITATIVE_SERVERS['example.com'];
    this.setData({
      tldLabel,
      tldServerText: `${tldInfo.name} · ${tldInfo.ipv4}`,
      authServerText: `${auth.name} · ${auth.ipv4}`
    });
  },

  _renderStep(idx) {
    const step = this.data.steps[idx];
    if (!step) return;
    const payloadText = this._formatPayload(step);
    const progressPercent = Math.round(((idx + 1) / this.data.steps.length) * 100);
    this.setData({
      currentStep: idx,
      currentStepObj: step,
      payloadText,
      progressPercent,
      activeLane: step.from
    });
  },

  _formatPayload(step) {
    if (!step.payload) return '';
    const lines = [];
    if (step.payload.header) {
      const h = step.payload.header;
      lines.push(`Header: ID=${h.id} RD=${h.rd} RA=${h.ra} QD=${h.qdcount} AN=${h.ancount}`);
    }
    if (step.payload.question) {
      const q = step.payload.question;
      lines.push(`Question: ${q.qname} ${q.qtype} ${q.qclass}`);
    }
    if (step.payload.answer) {
      const a = step.payload.answer;
      lines.push(`Answer: ${a.name} ${a.type} ${a.class} TTL=${a.ttl} RDATA=${a.rdata}`);
    }
    if (step.payload.error) {
      lines.push(`Error: ${step.payload.error}`);
    }
    return lines.join('\n');
  },

  _startPlay() {
    if (this._playTimer) return;
    this.setData({ isPlaying: true });
    this._playTimer = setInterval(() => {
      const { currentStep, steps } = this.data;
      if (currentStep >= steps.length - 1) {
        this._stopPlay();
        return;
      }
      this._renderStep(currentStep + 1);
    }, 800);
  },

  _stopPlay() {
    if (this._playTimer) {
      clearInterval(this._playTimer);
      this._playTimer = null;
    }
    this.setData({ isPlaying: false });
  },

  // ℹ︎ 介绍入口
  showIntro() {
    this.setData({ showIntro: true });
  },
  onIntroClose() {
    this.setData({ showIntro: false });
  },
  onIntroEnter() {
    this.setData({ showIntro: false });
  }
});
