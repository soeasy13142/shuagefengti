const tcpStates = require('../../utils/tcp-states');
const TCP_STATES = tcpStates.TCP_STATES;
const getHandshakeSteps = tcpStates.getHandshakeSteps;
const getTeardownSteps = tcpStates.getTeardownSteps;
const getDataTransferSteps = tcpStates.getDataTransferSteps;
const generateDataScenario = tcpStates.generateDataScenario;

const KNOWLEDGE_ITEMS = [
  {
    title: '为什么是三次握手？',
    content: '两次握手防不住旧连接：网络里延迟到达的旧 SYN 会让服务端白白建起一条死连接。第三次握手双方都已经确认了彼此的收发能力，多一次反而是多余的。'
  },
  {
    title: '为什么是四次挥手？',
    content: 'TCP 是全双工的，收和发两个方向要各自关闭。服务端收到 FIN 时手里可能还有没发完的数据，只能先回 ACK，等发完再单独发 FIN，所以拆成了四步。'
  },
  {
    title: 'TIME_WAIT 为什么要等 2MSL？',
    content: '一是防最后一个 ACK 丢了：服务端收不到会重发 FIN，客户端得留着重回一次 ACK。二是等旧连接的残余报文在网里失效，免得串到新连接里。2MSL 常见是 60 秒。'
  },
  {
    title: '滑动窗口干什么用？',
    content: '主要做流量控制：接收方把剩余缓存大小写进窗口字段告诉发送方，免得发太快把缓存塞爆。每收到新的 ACK，发送窗口就往前移一格，继续发后面的数据。'
  },
  {
    title: 'GBN 和 SR 的区别',
    content: 'GBN（回退 N 帧）：接收方只收按序到达的包，乱序的全丢，超时后发送方要把丢失包及之后的都重发。SR（选择重传）：接收方把乱序包先存起来，发送方只补发丢的那几个，更省带宽但实现麻烦。'
  }
];

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    mode: 'handshake',
    steps: [],
    stepIndex: -1,
    totalSteps: 0,
    playing: false,
    speed: 5,
    currentStep: null,
    visibleArrows: [],
    clientStateLabel: 'CLOSED',
    clientStateColor: TCP_STATES.CLOSED.color,
    serverStateLabel: 'LISTEN',
    serverStateColor: TCP_STATES.LISTEN.color,
    flagItems: [],
    showKnowledge: false,
    knowledgeItems: KNOWLEDGE_ITEMS,
    dataScenarioDesc: '',
    // ℹ︎ 介绍
    toolId: 'tcp-viz',
    showIntro: false
  },

  onLoad: function() {
    this._loadSteps('handshake');
  },

  onUnload: function() {
    this._stopTimer();
  },

  _loadSteps: function(mode) {
    let steps;
    let clientInit, serverInit;
    let scenarioDesc = '';

    if (mode === 'handshake') {
      steps = getHandshakeSteps();
      clientInit = 'CLOSED';
      serverInit = 'LISTEN';
    } else if (mode === 'teardown') {
      steps = getTeardownSteps();
      clientInit = 'ESTABLISHED';
      serverInit = 'ESTABLISHED';
    } else if (mode === 'data') {
      const scenario = generateDataScenario('normal');
      steps = getDataTransferSteps(scenario);
      clientInit = 'ESTABLISHED';
      serverInit = 'ESTABLISHED';
      scenarioDesc = scenario.description;
    } else if (mode === 'data-loss') {
      const lossScenario = generateDataScenario('loss');
      steps = getDataTransferSteps(lossScenario);
      clientInit = 'ESTABLISHED';
      serverInit = 'ESTABLISHED';
      scenarioDesc = lossScenario.description;
    }

    this._stopTimer();
    this.setData({
      mode: mode,
      steps: steps,
      totalSteps: steps.length,
      stepIndex: -1,
      playing: false,
      currentStep: null,
      visibleArrows: [],
      clientStateLabel: clientInit,
      clientStateColor: TCP_STATES[clientInit].color,
      serverStateLabel: serverInit,
      serverStateColor: TCP_STATES[serverInit].color,
      flagItems: [],
      dataScenarioDesc: scenarioDesc
    });
  },

  onModeChange: function(e) {
    const mode = e.currentTarget.dataset.mode;
    if (mode === this.data.mode) return;
    this._loadSteps(mode);
  },

  onPlay: function() {
    this._stopTimer();
    if (this.data.stepIndex >= this.data.totalSteps - 1) {
      this._loadSteps(this.data.mode);
    }
    this.setData({ playing: true });
    this._playNext();
  },

  onPause: function() {
    this._stopTimer();
    this.setData({ playing: false });
  },

  onStepNext: function() {
    this.onPause();
    this._applyStep(this.data.stepIndex + 1);
  },

  onStepPrev: function() {
    this.onPause();
    this._replayToIndex(this.data.stepIndex - 1);
  },

  onReset: function() {
    this._loadSteps(this.data.mode);
  },

  onSpeedChange: function(e) {
    this.setData({ speed: e.detail.value });
  },

  onToggleKnowledge: function() {
    this.setData({ showKnowledge: !this.data.showKnowledge });
  },

  // ℹ︎ 介绍入口
  showIntro: function() {
    this.setData({ showIntro: true });
  },
  onIntroClose: function() {
    this.setData({ showIntro: false });
  },
  onIntroEnter: function() {
    this.setData({ showIntro: false });
  },

  _stopTimer: function() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  },

  _playNext: function() {
    if (!this.data.playing) return;
    if (this.data.stepIndex >= this.data.totalSteps - 1) {
      this.onPause();
      return;
    }
    this._applyStep(this.data.stepIndex + 1);
    const delay = Math.max(200, 1500 - this.data.speed * 150);
    this._timer = setTimeout(() => {
      this._playNext();
    }, delay);
  },

  _applyStep: function(index) {
    if (index < 0 || index >= this.data.totalSteps) return;
    const step = this.data.steps[index];
    const arrows = this._buildArrows(index);
    const flagItems = this._buildFlagItems(step);
    const clientState = this._getStateAt(index, 'client');
    const serverState = this._getStateAt(index, 'server');

    this.setData({
      stepIndex: index,
      currentStep: step,
      visibleArrows: arrows,
      flagItems: flagItems,
      clientStateLabel: clientState.label,
      clientStateColor: clientState.color,
      serverStateLabel: serverState.label,
      serverStateColor: serverState.color
    });
  },

  _replayToIndex: function(targetIndex) {
    if (targetIndex < 0) {
      this._loadSteps(this.data.mode);
      return;
    }
    this._applyStep(targetIndex);
  },

  _buildArrows: function(upToIndex) {
    const arrows = [];
    for (let i = 0; i <= upToIndex; i++) {
      const step = this.data.steps[i];
      arrows.push({
        step: step.step,
        direction: step.direction === 'client→server' ? 'left-to-right' : 'right-to-left',
        label: this._buildArrowLabel(step),
        arrowType: this._getArrowType(step),
        isCurrent: i === upToIndex
      });
    }
    return arrows;
  },

  _buildArrowLabel: function(step) {
    const parts = [];
    if (step.flags.SYN) parts.push('SYN');
    if (step.flags.FIN) parts.push('FIN');
    if (step.flags.PSH) parts.push('PSH');
    if (step.flags.ACK) parts.push('ACK');
    if (step.seq !== null && step.seq !== undefined) parts.push('seq=' + step.seq);
    if (step.ack !== null && step.ack !== undefined) parts.push('ack=' + step.ack);
    if (step.dataLen) parts.push('len=' + step.dataLen);
    return parts.join(' ');
  },

  _getArrowType: function(step) {
    if (step.flags.SYN && step.flags.ACK) return 'syn-ack';
    if (step.flags.SYN) return 'syn';
    if (step.flags.FIN) return 'fin';
    if (step.flags.PSH) return 'data';
    return 'ack';
  },

  _buildFlagItems: function(step) {
    const flagNames = ['SYN', 'ACK', 'FIN', 'RST', 'PSH', 'URG'];
    const items = [];
    for (let i = 0; i < flagNames.length; i++) {
      items.push({ name: flagNames[i], active: step.flags[flagNames[i]] });
    }
    return items;
  },

  _getStateAt: function(upToIndex, side) {
    let initState;
    if (this.data.mode === 'handshake') {
      initState = side === 'client' ? 'CLOSED' : 'LISTEN';
    } else {
      initState = 'ESTABLISHED';
    }
    let state = initState;
    for (let i = 0; i <= upToIndex; i++) {
      const step = this.data.steps[i];
      const stateChange = side === 'client' ? step.clientState : step.serverState;
      if (stateChange) {
        state = stateChange.to;
      }
    }
    return TCP_STATES[state] || { label: state, color: TCP_STATES.CLOSED.color };
  }
});
