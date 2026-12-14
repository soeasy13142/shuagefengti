const {
  createSimulation: createSimulation,
  producerStep: producerStep,
  consumerStep: consumerStep
} = require('../../utils/producer-consumer');

const { semWait, semSignal } = require('../../utils/semaphore');

const ITEMS = ['🍎', '🍊', '🍇', '🍋', '🍉', '🍓', '🍑', '🍒'];
const SPEED_OPTIONS = [
  { label: '0.5x', delayMs: 2000 },
  { label: '1x',   delayMs: 1000 },
  { label: '2x',   delayMs: 500 }
];
const LOG_ID_OFFSET = 10000;

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    bufferSize: 6,
    producerInterval: 3,
    consumerInterval: 5,
    buffer: [],
    semaphores: { full: 0, empty: 6, mutex: 1 },
    semaphoreBars: {
      full: { value: 0, max: 6, percent: 0, color: '#81b29a' },
      empty: { value: 6, max: 6, percent: 100, color: '#8d99ae' },
      mutex: { value: 1, max: 1, percent: 100, color: '#cc785c' }
    },
    steps: [],
    waiting: { producer: false, consumer: false },
    blockedProducer: false,
    blockedConsumer: false,
    producerIndex: 0,
    consumerIndex: 0,
    producerPointerPct: 8.33,
    consumerPointerPct: 8.33,
    running: false,
    paused: false,
    speedIndex: 1
  },

  _sim: null,
  _producerTimer: null,
  _consumerTimer: null,
  _stepCounter: 0,
  _stepActor: 'producer',
  _prodSubIdx: 0,
  _consSubIdx: 0,
  _stepItem: '',
  _stepLogId: LOG_ID_OFFSET,
  _blockedProducer: false,
  _blockedConsumer: false,

  onLoad: function() {
    this._initSimulation();
  },

  onUnload: function() {
    this._stopAll();
  },

  _initSimulation: function() {
    this._sim = createSimulation(this.data.bufferSize);
    this._stepCounter = 0;
    this._stepActor = 'producer';
    this._prodSubIdx = 0;
    this._consSubIdx = 0;
    this._stepItem = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    this._stepLogId = LOG_ID_OFFSET;
    this._blockedProducer = false;
    this._blockedConsumer = false;
    this._syncState();
  },

  _syncState: function() {
    if (!this._sim) return;
    const buffer = this._sim.buffer.slice();
    const bufferSize = this._sim.bufferSize;
    const sems = this._sim.semaphores;

    const fullPercent = bufferSize > 0 ? Math.min(100, Math.max(0, (sems.full.value / bufferSize) * 100)) : 0;
    const emptyPercent = bufferSize > 0 ? Math.min(100, Math.max(0, (sems.empty.value / bufferSize) * 100)) : 0;
    const mutexPercent = sems.mutex.value >= 0 ? Math.min(100, sems.mutex.value * 100) : 0;
    const producerPointerPct = bufferSize > 0 ? ((this._sim.producerIndex + 0.5) / bufferSize) * 100 : 0;
    const consumerPointerPct = bufferSize > 0 ? ((this._sim.consumerIndex + 0.5) / bufferSize) * 100 : 0;

    this.setData({
      buffer: buffer,
      semaphores: {
        full: sems.full.value,
        empty: sems.empty.value,
        mutex: sems.mutex.value
      },
      semaphoreBars: {
        full: { value: sems.full.value, max: bufferSize, percent: fullPercent, color: '#81b29a' },
        empty: { value: sems.empty.value, max: bufferSize, percent: emptyPercent, color: '#8d99ae' },
        mutex: { value: sems.mutex.value, max: 1, percent: mutexPercent, color: '#cc785c' }
      },
      steps: this._sim.steps,
      producerIndex: this._sim.producerIndex,
      consumerIndex: this._sim.consumerIndex,
      producerPointerPct: producerPointerPct,
      consumerPointerPct: consumerPointerPct,
      blockedProducer: this._blockedProducer,
      blockedConsumer: this._blockedConsumer,
      waiting: {
        producer: this._blockedProducer,
        consumer: this._blockedConsumer
      }
    });
  },

  onBufferSizeChange: function(e) {
    const val = Number(e.detail.value);
    if (val === this.data.bufferSize) return;
    this._stopAll();
    this.setData({ bufferSize: val });
    this._initSimulation();
  },

  onProducerIntervalChange: function(e) {
    this.setData({ producerInterval: Number(e.detail.value) });
    if (this.data.running && !this.data.paused) {
      this._startTimers();
    }
  },

  onConsumerIntervalChange: function(e) {
    this.setData({ consumerInterval: Number(e.detail.value) });
    if (this.data.running && !this.data.paused) {
      this._startTimers();
    }
  },

  onTogglePlay: function() {
    if (this.data.running && !this.data.paused) {
      this._pauseAll();
    } else if (this.data.running && this.data.paused) {
      this._resumeAll();
    } else {
      this._startAuto();
    }
  },

  onStep: function() {
    this._stopAll();
    if (this._stepCounter > 50) {
      this._initSimulation();
    }
    if (this._stepLogId < this._sim.steps.length + LOG_ID_OFFSET) {
      this._stepLogId = this._sim.steps.length + LOG_ID_OFFSET;
    }
    this._doOneStep();
    this.setData({
      running: false,
      paused: false
    });
  },

  onReset: function() {
    this._stopAll();
    this._initSimulation();
    this._stepCounter = 0;
    this.setData({
      running: false,
      paused: false
    });
  },

  onSpeedChange: function(e) {
    this.setData({ speedIndex: Number(e.currentTarget.dataset.index) });
    if (this.data.running && !this.data.paused) {
      this._stopTimers();
      this._startTimers();
    }
  },

  /**
   * 执行一步原子 P/V 操作（步进模式）
   *
   * 每个生产者/消费者周期分为 5 个子步骤：
   *   生产者: 0=P(empty) 1=P(mutex) 2=produce 3=V(mutex) 4=V(full)
   *   消费者: 0=P(full)  1=P(mutex) 2=consume 3=V(mutex) 4=V(empty)
   *
   * 若 P 操作阻塞，立即切换 actor；5 步完成后自然切换。
   */
  _doOneStep: function() {
    if (!this._sim) return;

    // 若当前角色阻塞而另一角色就绪，则切换到就绪角色
    if (this._stepActor === 'producer' && this._blockedProducer) {
      if (this._blockedConsumer) return;
      this._stepActor = 'consumer';
    } else if (this._stepActor === 'consumer' && this._blockedConsumer) {
      if (this._blockedProducer) return;
      this._stepActor = 'producer';
    }

    const isProducer = this._stepActor === 'producer';
    const sub = isProducer ? this._prodSubIdx : this._consSubIdx;
    const sim = this._sim;
    let newSim = null;
    let blocked = false;

    if (isProducer) {
      if (sub === 0) {
        const pEmpty = semWait(sim.semaphores.empty, 'producer');
        newSim = Object.assign({}, sim, {
          semaphores: Object.assign({}, sim.semaphores, { empty: pEmpty.semaphore }),
          steps: sim.steps.concat([this._makeLog('producer', 'P(empty)', sim.stepCount, 'empty', sim.semaphores.empty.value, pEmpty.semaphore.value, pEmpty.blocked, false)]),
          stepCount: sim.stepCount + 1
        });
        blocked = pEmpty.blocked;
        this._prodSubIdx = 1;
        if (blocked) this._blockedProducer = true;
      } else if (sub === 1) {
        const pMutex = semWait(sim.semaphores.mutex, 'producer');
        newSim = Object.assign({}, sim, {
          semaphores: Object.assign({}, sim.semaphores, { mutex: pMutex.semaphore }),
          steps: sim.steps.concat([this._makeLog('producer', 'P(mutex)', sim.stepCount, 'mutex', sim.semaphores.mutex.value, pMutex.semaphore.value, pMutex.blocked, false)]),
          stepCount: sim.stepCount + 1
        });
        blocked = pMutex.blocked;
        this._prodSubIdx = 2;
        if (blocked) this._blockedProducer = true;
      } else if (sub === 2) {
        const newBuffer = sim.buffer.slice();
        newBuffer[sim.producerIndex] = this._stepItem;
        const newProdIdx = (sim.producerIndex + 1) % sim.bufferSize;
        newSim = Object.assign({}, sim, {
          buffer: newBuffer,
          producerIndex: newProdIdx,
          steps: sim.steps.concat([this._makeLog('producer', '生产 ' + this._stepItem, sim.stepCount, null, null, null, false, false)]),
          stepCount: sim.stepCount + 1
        });
        this._prodSubIdx = 3;
      } else if (sub === 3) {
        const vMutex = semSignal(sim.semaphores.mutex);
        newSim = Object.assign({}, sim, {
          semaphores: Object.assign({}, sim.semaphores, { mutex: vMutex.semaphore }),
          steps: sim.steps.concat([this._makeLog('producer', 'V(mutex)', sim.stepCount, 'mutex', sim.semaphores.mutex.value, vMutex.semaphore.value, false, vMutex.woken !== null)]),
          stepCount: sim.stepCount + 1
        });
        this._prodSubIdx = 4;
        if (vMutex.woken === 'consumer') this._blockedConsumer = false;
        if (vMutex.woken === 'producer') this._blockedProducer = false;
      } else if (sub === 4) {
        const vFull = semSignal(sim.semaphores.full);
        newSim = Object.assign({}, sim, {
          semaphores: Object.assign({}, sim.semaphores, { full: vFull.semaphore }),
          steps: sim.steps.concat([this._makeLog('producer', 'V(full)', sim.stepCount, 'full', sim.semaphores.full.value, vFull.semaphore.value, false, vFull.woken !== null)]),
          stepCount: sim.stepCount + 1
        });
        this._prodSubIdx = 0;
        this._stepItem = ITEMS[Math.floor(Math.random() * ITEMS.length)];
        if (vFull.woken === 'consumer') this._blockedConsumer = false;
        if (vFull.woken === 'producer') this._blockedProducer = false;
      }
    } else {
      if (sub === 0) {
        const pFull = semWait(sim.semaphores.full, 'consumer');
        newSim = Object.assign({}, sim, {
          semaphores: Object.assign({}, sim.semaphores, { full: pFull.semaphore }),
          steps: sim.steps.concat([this._makeLog('consumer', 'P(full)', sim.stepCount, 'full', sim.semaphores.full.value, pFull.semaphore.value, pFull.blocked, false)]),
          stepCount: sim.stepCount + 1
        });
        blocked = pFull.blocked;
        this._consSubIdx = 1;
        if (blocked) this._blockedConsumer = true;
      } else if (sub === 1) {
        const pMutexC = semWait(sim.semaphores.mutex, 'consumer');
        newSim = Object.assign({}, sim, {
          semaphores: Object.assign({}, sim.semaphores, { mutex: pMutexC.semaphore }),
          steps: sim.steps.concat([this._makeLog('consumer', 'P(mutex)', sim.stepCount, 'mutex', sim.semaphores.mutex.value, pMutexC.semaphore.value, pMutexC.blocked, false)]),
          stepCount: sim.stepCount + 1
        });
        blocked = pMutexC.blocked;
        this._consSubIdx = 2;
        if (blocked) this._blockedConsumer = true;
      } else if (sub === 2) {
        const newBufferC = sim.buffer.slice();
        const item = newBufferC[sim.consumerIndex] || '';
        newBufferC[sim.consumerIndex] = null;
        const newConsIdx = (sim.consumerIndex + 1) % sim.bufferSize;
        newSim = Object.assign({}, sim, {
          buffer: newBufferC,
          consumerIndex: newConsIdx,
          steps: sim.steps.concat([this._makeLog('consumer', '消费 ' + (item || '?'), sim.stepCount, null, null, null, false, false)]),
          stepCount: sim.stepCount + 1
        });
        this._consSubIdx = 3;
      } else if (sub === 3) {
        const vMutexC = semSignal(sim.semaphores.mutex);
        newSim = Object.assign({}, sim, {
          semaphores: Object.assign({}, sim.semaphores, { mutex: vMutexC.semaphore }),
          steps: sim.steps.concat([this._makeLog('consumer', 'V(mutex)', sim.stepCount, 'mutex', sim.semaphores.mutex.value, vMutexC.semaphore.value, false, vMutexC.woken !== null)]),
          stepCount: sim.stepCount + 1
        });
        this._consSubIdx = 4;
        if (vMutexC.woken === 'producer') this._blockedProducer = false;
        if (vMutexC.woken === 'consumer') this._blockedConsumer = false;
      } else if (sub === 4) {
        const vEmpty = semSignal(sim.semaphores.empty);
        newSim = Object.assign({}, sim, {
          semaphores: Object.assign({}, sim.semaphores, { empty: vEmpty.semaphore }),
          steps: sim.steps.concat([this._makeLog('consumer', 'V(empty)', sim.stepCount, 'empty', sim.semaphores.empty.value, vEmpty.semaphore.value, false, vEmpty.woken !== null)]),
          stepCount: sim.stepCount + 1
        });
        this._consSubIdx = 0;
        if (vEmpty.woken === 'producer') this._blockedProducer = false;
        if (vEmpty.woken === 'consumer') this._blockedConsumer = false;
      }
    }

    if (!newSim) return;
    this._sim = newSim;

    const cycleDone = sub >= 4;
    if (cycleDone || blocked) {
      const nextActor = isProducer ? 'consumer' : 'producer';
      if ((nextActor === 'producer' && !this._blockedProducer) ||
          (nextActor === 'consumer' && !this._blockedConsumer)) {
        this._stepActor = nextActor;
      }
    }
    this._stepCounter++;
    this._syncState();
  },

  /**
   * 在页面层生成日志条目（ID 从 LOG_ID_OFFSET 开始，避免与模块层日志 ID 冲突）
   */
  _makeLog: function(actor, action, timestamp, semName, semBefore, semAfter, blocked, woken) {
    const log = {
      id: this._stepLogId++,
      timestamp: timestamp,
      actor: actor,
      action: action,
      blocked: blocked || false,
      woken: woken || false
    };
    if (semName !== null && semName !== undefined) {
      log.semaphoreName = semName;
      log.semaphoreBefore = semBefore;
      log.semaphoreAfter = semAfter;
    }
    return log;
  },

  _startAuto: function() {
    // 若处于半周期步进状态或超步数阈值，先重置到干净信号量不变式
    if (this._stepCounter > 50 || this._prodSubIdx !== 0 || this._consSubIdx !== 0 ||
        this._blockedProducer || this._blockedConsumer) {
      this._initSimulation();
    }
    this.setData({ running: true, paused: false });
    this._startTimers();
  },

  _startTimers: function() {
    this._stopTimers();
    const speedIdx = this.data.speedIndex;
    const baseMs = SPEED_OPTIONS[speedIdx].delayMs;
    const producerDelay = Math.max(200, Math.round(this.data.producerInterval * baseMs));
    const consumerDelay = Math.max(200, Math.round(this.data.consumerInterval * baseMs));

    this._producerTimer = setInterval(() => {
      if (!this._sim) return;
      const item = ITEMS[Math.floor(Math.random() * ITEMS.length)];
      const result = producerStep(this._sim, item);
      if (result.blocked) {
        if (!this._blockedProducer) {
          this._sim = result.state;
        }
        this._blockedProducer = true;
      } else {
        this._sim = result.state;
        this._stepCounter++;
        this._blockedProducer = false;
        if (this._sim.semaphores.full.value > 0) {
          this._blockedConsumer = false;
        }
      }
      this._syncState();
      if (this._stepCounter > 100) {
        this._stopAll();
      }
    }, producerDelay);

    this._consumerTimer = setInterval(() => {
      if (!this._sim) return;
      const result = consumerStep(this._sim);
      if (result.blocked) {
        if (!this._blockedConsumer) {
          this._sim = result.state;
        }
        this._blockedConsumer = true;
      } else {
        this._sim = result.state;
        this._stepCounter++;
        this._blockedConsumer = false;
        if (this._sim.semaphores.empty.value > 0) {
          this._blockedProducer = false;
        }
      }
      this._syncState();
      if (this._stepCounter > 100) {
        this._stopAll();
      }
    }, consumerDelay);
  },

  _pauseAll: function() {
    this._stopTimers();
    this.setData({ paused: true });
  },

  _resumeAll: function() {
    this.setData({ paused: false });
    this._startTimers();
  },

  _stopTimers: function() {
    if (this._producerTimer) {
      clearInterval(this._producerTimer);
      this._producerTimer = null;
    }
    if (this._consumerTimer) {
      clearInterval(this._consumerTimer);
      this._consumerTimer = null;
    }
  },

  _stopAll: function() {
    this._stopTimers();
    this.setData({ running: false, paused: false });
  }
});
