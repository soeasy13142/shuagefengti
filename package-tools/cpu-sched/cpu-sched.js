const { fcfs, sjf, rr, mfq } = require('../../utils/scheduling');
const { calculate } = require('../../utils/scheduling-metrics');
const {
  validateProcess,
  randomProcesses,
  nextProcessPid,
  pidColor,
  MAX_PROCESSES
} = require('../../utils/process');

const SPEED_OPTIONS = [
  { label: '0.5x', delayMs: 800 },
  { label: '1x', delayMs: 400 },
  { label: '2x', delayMs: 200 }
];
const GANTT_PX_PER_UNIT = 28;

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    algorithm: 'FCFS',
    quantum: 2,
    processes: [],
    errorMessage: '',
    gantt: [],
    ganttRows: [],
    ticks: [],
    ganttTrackWidthPx: 240,
    ganttCanvasWidthPx: 320,
    metrics: {},
    fcfsComparison: {},
    playing: false,
    speedIndex: 1,
    maxProcesses: MAX_PROCESSES,
    simTime: 0
  },

  _animTimer: null,
  _rowKeySeq: 0,

  onLoad() {
    this._rowKeySeq = 0;
    this._seedProcesses();
  },

  onUnload() {
    this._stopAnim();
  },

  _makeRow(proc, invalid) {
    this._rowKeySeq += 1;
    return {
      key: 'row_' + this._rowKeySeq,
      pid: proc.pid,
      arrival: proc.arrival,
      burst: proc.burst,
      invalid: Boolean(invalid)
    };
  },

  _emptyGanttPatch() {
    return {
      gantt: [],
      ganttRows: [],
      ticks: [],
      metrics: {},
      fcfsComparison: {},
      simTime: 0
    };
  },

  _revalidateProcesses(ps, focusIdx) {
    let focusError = '';
    let firstError = '';
    const validated = ps.map((proc, i) => {
      const others = ps.filter((_, j) => j !== i);
      const v = validateProcess(proc, others);
      if (!v.valid) {
        if (i === focusIdx && !focusError) focusError = v.errors[0];
        if (!firstError) firstError = v.errors[0];
      }
      return Object.assign({}, proc, { invalid: !v.valid });
    });
    return {
      processes: validated,
      errorMessage: focusError || firstError
    };
  },

  _seedProcesses() {
    const ps = randomProcesses(3);
    this.setData({ processes: ps.map((p) => this._makeRow(p, false)) });
  },

  onAddProcess() {
    this._stopAnim();
    const ps = this.data.processes.slice();
    if (ps.length >= MAX_PROCESSES) {
      this.setData({ errorMessage: '进程数已达上限 ' + MAX_PROCESSES });
      return;
    }
    const nextPid = nextProcessPid(ps);
    const candidate = { pid: nextPid, arrival: 0, burst: 1 };
    const v = validateProcess(candidate, ps);
    ps.push(this._makeRow(candidate, !v.valid));
    const reval = this._revalidateProcesses(ps, ps.length - 1);
    this.setData(
      Object.assign(this._emptyGanttPatch(), {
        processes: reval.processes,
        errorMessage: v.valid ? reval.errorMessage : v.errors[0]
      })
    );
  },

  onDeleteProcess(e) {
    this._stopAnim();
    const idx = Number(e.currentTarget.dataset.index);
    const ps = this.data.processes.slice();
    ps.splice(idx, 1);
    const reval = this._revalidateProcesses(ps, -1);
    this.setData(
      Object.assign(this._emptyGanttPatch(), {
        processes: reval.processes,
        errorMessage: reval.errorMessage
      })
    );
  },

  onRandomGenerate() {
    this._stopAnim();
    const n = Math.max(3, Math.min(MAX_PROCESSES, 5));
    const ps = randomProcesses(n);
    this.setData(
      Object.assign(this._emptyGanttPatch(), {
        processes: ps.map((p) => this._makeRow(p, false)),
        errorMessage: ''
      })
    );
  },

  onProcessInput(e) {
    this._stopAnim();
    const idx = Number(e.currentTarget.dataset.index);
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    const ps = this.data.processes.slice();
    const updated = Object.assign({}, ps[idx]);
    if (field === 'pid') {
      updated.pid = value;
    } else {
      updated[field] = value === '' ? '' : Number(value);
    }
    ps[idx] = updated;
    const reval = this._revalidateProcesses(ps, idx);
    this.setData(
      Object.assign(this._emptyGanttPatch(), {
        processes: reval.processes,
        errorMessage: reval.errorMessage
      })
    );
  },

  onAlgorithmChange(e) {
    const algo = e.currentTarget.dataset.algo;
    if (algo === this.data.algorithm) return;
    this._stopAnim();
    this.setData(
      Object.assign(this._emptyGanttPatch(), {
        algorithm: algo
      })
    );
  },

  onQuantumChange(e) {
    this._stopAnim();
    this.setData(
      Object.assign(this._emptyGanttPatch(), {
        quantum: Number(e.detail.value)
      })
    );
  },

  onSpeedChange(e) {
    this.setData({ speedIndex: Number(e.currentTarget.dataset.index) });
  },

  onTogglePlay() {
    if (this.data.playing) {
      this._stopAnim();
    } else {
      this._startAnim();
    }
  },

  onStepNext() {
    if (!this.data.gantt.length) return;
    this._stopAnim();
    const maxT = this._maxEnd(this.data.gantt);
    const nextT = Math.min(maxT, this.data.simTime + 1);
    const ganttRows = this._buildGanttRows(this.data.gantt, this.data.processes, nextT);
    this.setData({ simTime: nextT, ganttRows });
  },

  onReset() {
    this._stopAnim();
    this.setData(
      Object.assign(this._emptyGanttPatch(), {
        errorMessage: ''
      })
    );
  },

  _startAnim() {
    if (this._animTimer) return;
    const validPs = this.data.processes.filter((p) => !p.invalid);
    if (validPs.length === 0) {
      this.setData({ errorMessage: '请添加有效进程' });
      return;
    }
    let gantt;
    try {
      gantt = this._runAlgorithm(validPs);
    } catch (err) {
      this.setData({
        errorMessage: '算法运行失败：' + (err && err.message ? err.message : String(err))
      });
      return;
    }
    if (!gantt.length) return;

    const metrics = calculate(gantt, validPs);
    const fcfsGantt = fcfs(validPs);
    const fcfsMetrics = calculate(fcfsGantt, validPs);
    const fcfsComparison = this._compareWithFcfs(metrics, fcfsMetrics);

    const metricsWithDisplay = Object.assign({}, metrics, {
      avgTATDisplay: metrics.avgTAT.toFixed(2),
      avgWTDisplay: metrics.avgWT.toFixed(2),
      cpuUtilDisplay: (metrics.cpuUtil * 100).toFixed(1) + '%',
      throughputDisplay: metrics.throughput.toFixed(3)
    });

    const maxT = this._maxEnd(gantt);
    const ticks = [];
    for (let t = 0; t <= maxT; t++) {
      ticks.push({ t, leftPx: t * GANTT_PX_PER_UNIT });
    }
    const ganttTrackWidthPx = Math.max(220, maxT * GANTT_PX_PER_UNIT + 24);
    const ganttCanvasWidthPx = ganttTrackWidthPx + 84;
    const ganttRows = this._buildGanttRows(gantt, this.data.processes, 0);

    this.setData({
      gantt,
      ganttRows,
      ticks,
      ganttTrackWidthPx,
      ganttCanvasWidthPx,
      metrics: metricsWithDisplay,
      fcfsComparison,
      simTime: 0,
      playing: true
    });

    this._tickAnim();
  },

  _tickAnim() {
    if (!this.data.playing) return;
    const delay = SPEED_OPTIONS[this.data.speedIndex].delayMs;
    this._animTimer = setTimeout(() => {
      const maxT = this._maxEnd(this.data.gantt);
      const nextT = this.data.simTime + 1;
      if (nextT > maxT) {
        this._stopAnim();
        return;
      }
      const ganttRows = this._buildGanttRows(this.data.gantt, this.data.processes, nextT);
      this.setData({ simTime: nextT, ganttRows });
      this._tickAnim();
    }, delay);
  },

  _stopAnim() {
    if (this._animTimer) {
      clearTimeout(this._animTimer);
      this._animTimer = null;
    }
    if (this.data.playing) this.setData({ playing: false });
  },

  _runAlgorithm(processes) {
    switch (this.data.algorithm) {
      case 'FCFS':
        return fcfs(processes);
      case 'SJF':
        return sjf(processes);
      case 'RR':
        return rr(processes, this.data.quantum);
      case 'MFQ':
        return mfq(processes);
      default:
        return fcfs(processes);
    }
  },

  _maxEnd(gantt) {
    let m = 0;
    for (const s of gantt) if (s.end > m) m = s.end;
    return m;
  },

  _buildGanttRows(gantt, processes, upToTime) {
    if (!gantt.length) return [];
    const pidSet = new Set(processes.filter((p) => !p.invalid).map((p) => p.pid));
    const ganttRows = [];
    for (const pid of pidSet) {
      const segments = [];
      for (const step of gantt) {
        if (step.pid !== pid) continue;
        const segEnd = Math.min(step.end, upToTime);
        if (segEnd <= step.start) continue;
        segments.push({
          start: step.start,
          end: step.end,
          visibleEnd: segEnd,
          leftPx: step.start * GANTT_PX_PER_UNIT,
          widthPx: (segEnd - step.start) * GANTT_PX_PER_UNIT
        });
      }
      ganttRows.push({
        pid,
        color: pidColor(pid),
        segments
      });
    }
    return ganttRows;
  },

  _compareWithFcfs(metrics, fcfsMetrics) {
    const eps = 1e-6;
    const arrow = (delta) => {
      if (Math.abs(delta) < eps) return '—';
      return delta > 0 ? '↑' : '↓';
    };
    const norm = (delta) => (Math.abs(delta) < eps ? 0 : delta);

    const tatDelta = norm(metrics.avgTAT - fcfsMetrics.avgTAT);
    const wtDelta = norm(metrics.avgWT - fcfsMetrics.avgWT);
    const utilDelta = norm(metrics.cpuUtil - fcfsMetrics.cpuUtil);
    const tpDelta = norm(metrics.throughput - fcfsMetrics.throughput);

    return {
      tatArrow: arrow(tatDelta),
      tatText: (tatDelta > 0 ? '+' : '') + tatDelta.toFixed(2),
      wtArrow: arrow(wtDelta),
      wtText: (wtDelta > 0 ? '+' : '') + wtDelta.toFixed(2),
      utilArrow: arrow(utilDelta),
      utilText: (utilDelta > 0 ? '+' : '') + (utilDelta * 100).toFixed(1) + '%',
      tpArrow: arrow(tpDelta),
      tpText: (tpDelta > 0 ? '+' : '') + tpDelta.toFixed(3)
    };
  }
});
