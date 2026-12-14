/**
 * 排序可视化页面
 * 排序算法步骤生成器已抽到 utils/sort-algorithms.js
 */
const sortAlgos = require('../../utils/sort-algorithms.js');

const CHART_INNER_W = 652;
const BAR_GAP_RPX = 12;
const SCROLL_PAD_RPX = 12;

Page({
  behaviors: [require('../../utils/nav-theme').navThemeBehavior],
  data: {
    algorithms: [
      { key: 'selection', name: '选择排序' },
      { key: 'bubble', name: '冒泡排序' },
      { key: 'quick', name: '快速排序' }
    ],
    currentAlgo: 'selection',
    bars: [],
    barCount: 0,
    barWidth: 52,
    chartWidthStyle: '100%',
    inputText: '',
    ready: false,
    playing: false,
    paused: false,
    stepIndex: -1,
    totalSteps: 0,
    stepDesc: '就绪',
    compareCount: 0,
    swapCount: 0,
    speed: 5,
    // ℹ︎ 介绍
    toolId: 'sort-viz',
    showIntro: false
  },

  onUnload: function() {
    this._stopTimer();
  },

  _stopTimer: function() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  },

  /* ========== 排序算法步骤生成器 ========== */

  _getStepGenerator: function(algo) {
    if (algo === 'selection') return sortAlgos.selectionSort;
    if (algo === 'bubble') return sortAlgos.bubbleSort;
    if (algo === 'quick') return sortAlgos.quickSort;
    return sortAlgos.selectionSort;
  },

  /* ========== 可视化辅助 ========== */

  _computeBarMetrics: function(count) {
    if (!count || count <= 0) {
      return { barWidth: 52, step: 64, startOffset: 0, chartWidthStyle: '100%' };
    }
    if (count <= 10) {
      const barWidth = 52;
      const step = barWidth + BAR_GAP_RPX;
      const contentWidth = count * step - BAR_GAP_RPX;
      const startOffset = Math.max(0, Math.floor((CHART_INNER_W - contentWidth) / 2));
      return {
        barWidth: barWidth,
        step: step,
        startOffset: startOffset,
        chartWidthStyle: '100%'
      };
    }
    const barWidth = count <= 15 ? 42 : 34;
    const step = barWidth + BAR_GAP_RPX;
    const rawWidth = count * step - BAR_GAP_RPX;
    const contentWidth = rawWidth + SCROLL_PAD_RPX * 2;
    if (contentWidth <= CHART_INNER_W) {
      return {
        barWidth: barWidth,
        step: step,
        startOffset: Math.max(0, Math.floor((CHART_INNER_W - rawWidth) / 2)),
        chartWidthStyle: '100%'
      };
    }
    return {
      barWidth: barWidth,
      step: step,
      startOffset: SCROLL_PAD_RPX,
      chartWidthStyle: contentWidth + 'rpx'
    };
  },

  _buildBars: function(values) {
    let max = 0;
    for (let i = 0; i < values.length; i++) {
      if (values[i] > max) max = values[i];
    }
    if (max === 0) max = 1;
    const count = values.length;
    const metrics = this._computeBarMetrics(count);
    const bars = [];
    for (let j = 0; j < count; j++) {
      const pct = values[j] / max;
      const height = Math.round(60 + pct * 320);
      bars.push({
        id: 'bar-' + j,
        value: values[j],
        left: metrics.startOffset + j * metrics.step,
        height: height,
        color: 'bar-default'
      });
    }
    return bars;
  },

  _computeStepState: function(step, currentBars, compareCount, swapCount) {
    const metrics = this._computeBarMetrics(currentBars.length);
    const resetBars = currentBars.map(function(b) {
      const newColor = b.color !== 'bar-sorted' ? 'bar-default' : 'bar-sorted';
      return Object.assign({}, b, { color: newColor });
    });

    let bars = resetBars;
    if (step.type === 'compare') {
      compareCount++;
      bars = resetBars.map(function(b, i) {
        if (step.indices.indexOf(i) !== -1 && b.color !== 'bar-sorted') {
          return Object.assign({}, b, { color: 'bar-compare' });
        }
        return b;
      });
    } else if (step.type === 'swap') {
      swapCount++;
      const idx1 = step.indices[0];
      const idx2 = step.indices[1];
      bars = resetBars.map(function(b, i) {
        if (i === idx1) {
          return Object.assign({}, resetBars[idx2], {
            left: metrics.startOffset + idx1 * metrics.step,
            color: 'bar-swap'
          });
        }
        if (i === idx2) {
          return Object.assign({}, resetBars[idx1], {
            left: metrics.startOffset + idx2 * metrics.step,
            color: 'bar-swap'
          });
        }
        return b;
      });
    } else if (step.type === 'sorted') {
      bars = resetBars.map(function(b, i) {
        if (step.indices.indexOf(i) !== -1) {
          return Object.assign({}, b, { color: 'bar-sorted' });
        }
        return b;
      });
    } else if (step.type === 'pivot') {
      bars = resetBars.map(function(b, i) {
        if (step.indices.indexOf(i) !== -1) {
          return Object.assign({}, b, { color: 'bar-pivot' });
        }
        return b;
      });
    } else if (step.type === 'done') {
      bars = resetBars.map(function(b) {
        return Object.assign({}, b, { color: 'bar-sorted' });
      });
    }

    return { bars: bars, compareCount: compareCount, swapCount: swapCount };
  },

  /* ========== 动画控制 ========== */

  selectAlgo: function(e) {
    if (this.data.playing) return;
    const algo = e.currentTarget.dataset.algo;
    this.setData({ currentAlgo: algo });
    if (this.data.ready) {
      this._initSteps();
    }
  },

  _initSteps: function() {
    this._stopTimer();
    const values = this._getOriginalValues();
    if (values.length === 0) {
      this._steps = [];
      this.setData({
        totalSteps: 0,
        stepIndex: -1,
        stepDesc: '就绪',
        compareCount: 0,
        swapCount: 0,
        playing: false,
        paused: false
      });
      return;
    }
    const generator = this._getStepGenerator(this.data.currentAlgo);
    const steps = generator(values);
    this._steps = steps;
    const metrics = this._computeBarMetrics(values.length);
    const bars = this._buildBars(values);
    this.setData({
      bars: bars,
      barWidth: metrics.barWidth,
      chartWidthStyle: metrics.chartWidthStyle,
      totalSteps: steps.length,
      stepIndex: -1,
      stepDesc: '就绪，点击 ▶ 开始',
      compareCount: 0,
      swapCount: 0,
      playing: false,
      paused: false
    });
  },

  onPlay: function() {
    if (!this.data.ready) {
      wx.showToast({ title: '请先输入数字', icon: 'none' });
      return;
    }
    this._stopTimer();
    if (!this._steps || this._steps.length === 0 || this.data.stepIndex >= this.data.totalSteps - 1) {
      this._initSteps();
    }
    this.setData({ playing: true, paused: false });
    this._playNext();
  },

  _playNext: function() {
    this._stopTimer();
    if (!this.data.playing || this.data.paused) return;
    const steps = this._steps || [];
    const nextIdx = this.data.stepIndex + 1;
    if (nextIdx >= steps.length) {
      this.setData({ playing: false });
      return;
    }
    const step = steps[nextIdx];
    const result = this._computeStepState(
      step,
      this.data.bars,
      this.data.compareCount,
      this.data.swapCount
    );
    const isDone = step.type === 'done';
    this.setData({
      bars: result.bars,
      compareCount: result.compareCount,
      swapCount: result.swapCount,
      stepIndex: nextIdx,
      stepDesc: step.desc,
      playing: !isDone
    });
    if (!isDone) {
      const speed = this.data.speed;
      const delay = Math.max(50, 800 - speed * 80);
      this._timer = setTimeout(() => {
        this._timer = null;
        this._playNext();
      }, delay);
    }
  },

  onPause: function() {
    this._stopTimer();
    this.setData({ paused: true, playing: false });
  },

  onStepPrev: function() {
    if (!this.data.ready || !this._steps || this._steps.length === 0) return;
    const idx = this.data.stepIndex - 1;
    if (idx < 0) return;
    this.onPause();
    this._replayToIndex(idx);
  },

  onStepNext: function() {
    if (!this.data.ready) return;
    if (!this._steps || this._steps.length === 0) {
      this._initSteps();
    }
    this.onPause();
    const idx = this.data.stepIndex + 1;
    if (idx >= this.data.totalSteps) return;
    this._replayToIndex(idx);
  },

  _replayToIndex: function(targetIdx) {
    const steps = this._steps || [];
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    let bars = this._buildBars(this._getOriginalValues());
    let compareCount = 0;
    let swapCount = 0;

    for (let i = 0; i <= targetIdx; i++) {
      const result = this._computeStepState(steps[i], bars, compareCount, swapCount);
      bars = result.bars;
      compareCount = result.compareCount;
      swapCount = result.swapCount;
    }

    this.setData({
      bars: bars,
      compareCount: compareCount,
      swapCount: swapCount,
      stepIndex: targetIdx,
      stepDesc: steps[targetIdx].desc
    });
  },

  _getOriginalValues: function() {
    return this._originalValues ? this._originalValues.slice() : [];
  },

  onReset: function() {
    this._stopTimer();
    const orig = this._getOriginalValues();
    if (orig.length > 0) {
      const metrics = this._computeBarMetrics(orig.length);
      const bars = this._buildBars(orig);
      this._steps = null;
      this.setData({
        bars: bars,
        barWidth: metrics.barWidth,
        chartWidthStyle: metrics.chartWidthStyle,
        stepIndex: -1,
        stepDesc: '就绪',
        compareCount: 0,
        swapCount: 0,
        playing: false,
        paused: false,
        totalSteps: 0
      });
    }
  },

  onSpeedChange: function(e) {
    this.setData({ speed: e.detail.value });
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

  /* ========== 用户输入 ========== */

  onInputChange: function(e) {
    this.setData({ inputText: e.detail.value });
  },

  onConfirmInput: function() {
    this._stopTimer();
    const text = this.data.inputText.trim();
    if (!text) {
      wx.showToast({ title: '请输入数字', icon: 'none' });
      return;
    }
    const parts = text.split(/[,，、\s]+/);
    const values = [];
    for (let i = 0; i < parts.length; i++) {
      if (parts[i] === '') continue;
      if (!/^\d+$/.test(parts[i])) {
        wx.showToast({ title: '请输入有效数字', icon: 'none' });
        return;
      }
      const num = parseInt(parts[i], 10);
      if (num < 1 || num > 99) {
        wx.showToast({ title: '数字范围 1-99', icon: 'none' });
        return;
      }
      values.push(num);
    }
    if (values.length < 2) {
      wx.showToast({ title: '至少需要 2 个数字', icon: 'none' });
      return;
    }
    if (values.length > 20) {
      wx.showToast({ title: '最多 20 个数字', icon: 'none' });
      return;
    }
    this._originalValues = values.slice();
    this._steps = null;
    const metrics = this._computeBarMetrics(values.length);
    const bars = this._buildBars(values);
    this.setData({
      bars: bars,
      barCount: values.length,
      barWidth: metrics.barWidth,
      chartWidthStyle: metrics.chartWidthStyle,
      ready: true,
      stepIndex: -1,
      stepDesc: '就绪，点击 ▶ 开始',
      compareCount: 0,
      swapCount: 0,
      playing: false,
      paused: false,
      totalSteps: 0
    });
    this._initSteps();
  },

  onRandom: function(e) {
    this._stopTimer();
    const count = parseInt(e.currentTarget.dataset.count, 10);
    const values = [];
    for (let i = 0; i < count; i++) {
      values.push(Math.floor(Math.random() * 95) + 5);
    }
    this._originalValues = values.slice();
    this._steps = null;
    const metrics = this._computeBarMetrics(count);
    const bars = this._buildBars(values);
    this.setData({
      bars: bars,
      barCount: count,
      barWidth: metrics.barWidth,
      chartWidthStyle: metrics.chartWidthStyle,
      inputText: values.join(','),
      ready: true,
      stepIndex: -1,
      stepDesc: '就绪，点击 ▶ 开始',
      compareCount: 0,
      swapCount: 0,
      playing: false,
      paused: false,
      totalSteps: 0
    });
    this._initSteps();
  }
});
