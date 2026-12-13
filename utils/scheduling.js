/**
 * CPU 调度算法（纯函数）
 *
 * 4 个算法输入 {pid, arrival, burst}[] 输出 GanttStep[]
 * 完全无副作用，便于测试。
 *
 * GanttStep = { pid, start, end }
 */

const DEFAULT_MFQ_QUEUES = [2, 4, 8];

/**
 * 比较函数：先 arrival，再 pid 字典序，再原始顺序
 */
function _byArrivalThenPid(a, b) {
  if (a.arrival !== b.arrival) return a.arrival - b.arrival;
  const cmp = a.pid.localeCompare(b.pid);
  if (cmp !== 0) return cmp;
  return (a._order || 0) - (b._order || 0);
}

/**
 * 过滤非法进程并附带原始索引，防止非法输入或重复 PID 导致死循环或崩溃
 */
function _sanitizeProcesses(processes) {
  if (!Array.isArray(processes) || processes.length === 0) return [];
  const valid = [];
  for (let i = 0; i < processes.length; i++) {
    const p = processes[i];
    if (
      p &&
      typeof p === 'object' &&
      typeof p.pid === 'string' &&
      p.pid.trim() !== '' &&
      typeof p.arrival === 'number' &&
      Number.isFinite(p.arrival) &&
      p.arrival >= 0 &&
      typeof p.burst === 'number' &&
      Number.isFinite(p.burst) &&
      p.burst > 0
    ) {
      valid.push({ pid: p.pid, arrival: p.arrival, burst: p.burst, _order: i });
    }
  }
  return valid;
}

/**
 * FCFS（First-Come First-Served）：按 arrival 排序，串行执行
 * @param {Array<{ pid: string, arrival: number, burst: number }>} processes
 * @returns {Array<{ pid: string, start: number, end: number }>}
 */
function fcfs(processes) {
  const sorted = _sanitizeProcesses(processes).sort(_byArrivalThenPid);
  if (sorted.length === 0) return [];
  const gantt = [];
  let t = 0;
  for (const p of sorted) {
    if (t < p.arrival) t = p.arrival;
    gantt.push({ pid: p.pid, start: t, end: t + p.burst });
    t += p.burst;
  }
  return gantt;
}

/**
 * SJF（非抢占）：每次从 ready 队列里选 burst 最短的；同 burst 时按 pid 字典序
 * 按进程索引跟踪完成状态，防御重复 PID 导致死循环
 * @param {Array<{ pid: string, arrival: number, burst: number }>} processes
 * @returns {Array<{ pid: string, start: number, end: number }>}
 */
function sjf(processes) {
  const items = _sanitizeProcesses(processes);
  if (items.length === 0) return [];
  const completed = new Array(items.length).fill(false);
  let completedCount = 0;
  const gantt = [];
  let t = 0;

  while (completedCount < items.length) {
    const ready = [];
    for (let i = 0; i < items.length; i++) {
      if (!completed[i] && items[i].arrival <= t) {
        ready.push(i);
      }
    }
    if (ready.length === 0) {
      let nextT = Infinity;
      for (let i = 0; i < items.length; i++) {
        if (!completed[i] && items[i].arrival < nextT) {
          nextT = items[i].arrival;
        }
      }
      if (nextT === Infinity) break;
      t = nextT;
      continue;
    }
    ready.sort((ia, ib) => {
      const a = items[ia];
      const b = items[ib];
      if (a.burst !== b.burst) return a.burst - b.burst;
      const cmp = a.pid.localeCompare(b.pid);
      if (cmp !== 0) return cmp;
      return a._order - b._order;
    });
    const idx = ready[0];
    const p = items[idx];
    gantt.push({ pid: p.pid, start: t, end: t + p.burst });
    t += p.burst;
    completed[idx] = true;
    completedCount++;
  }
  return gantt;
}

/**
 * 准入在 [admitIdx 之后, arrival <= currentTime] 内新到达的进程索引
 */
function _admitNew(queue, sorted, admitIdx, currentTime) {
  while (admitIdx < sorted.length && sorted[admitIdx].arrival <= currentTime) {
    queue.push(admitIdx);
    admitIdx++;
  }
  return admitIdx;
}

/**
 * Round-Robin：用 quantum 切片，先准入新到达进程，再将时间片耗尽的未完成进程放回队尾
 * 按进程索引跟踪剩余时间与队列成员，防御重复 PID 导致死循环
 * @param {Array<{ pid: string, arrival: number, burst: number }>} processes
 * @param {number} quantum ≥ 1
 * @returns {Array<{ pid: string, start: number, end: number }>}
 */
function rr(processes, quantum) {
  if (!Array.isArray(processes) || processes.length === 0) return [];
  if (typeof quantum !== 'number' || quantum < 1 || !Number.isInteger(quantum)) {
    throw new Error('rr: quantum must be a positive integer');
  }
  const sorted = _sanitizeProcesses(processes).sort(_byArrivalThenPid);
  if (sorted.length === 0) return [];
  const remaining = sorted.map((p) => p.burst);

  const queue = [];
  let admitIdx = 0;
  let t = 0;
  const gantt = [];
  let completed = 0;

  while (completed < sorted.length) {
    admitIdx = _admitNew(queue, sorted, admitIdx, t);
    if (queue.length === 0) {
      if (admitIdx >= sorted.length) break;
      t = sorted[admitIdx].arrival;
      continue;
    }
    const idx = queue.shift();
    const p = sorted[idx];
    const remainingBurst = remaining[idx];
    const slice = Math.min(remainingBurst, quantum);
    gantt.push({ pid: p.pid, start: t, end: t + slice });
    t += slice;
    remaining[idx] = remainingBurst - slice;

    // 先准入 [t_start, t] 内到达的新进程，再将时间片耗尽的未完成进程放回队尾
    admitIdx = _admitNew(queue, sorted, admitIdx, t);
    if (remaining[idx] <= 0) {
      completed++;
    } else {
      queue.push(idx);
    }
  }
  return gantt;
}

/**
 * 多级反馈队列：默认 3 层 quantum = [2, 4, 8]
 * - 新进程入 q0
 * - 每层内部 RR（同一 quantum）
 * - 用完本层 quantum 且未完成 → 降级到下一层（最低层保持）
 * - 每刻度先选低层（高优先级）运行
 *
 * @param {Array<{ pid: string, arrival: number, burst: number }>} processes
 * @param {number[]} [queues] 各层 quantum；默认 [2, 4, 8]
 * @returns {Array<{ pid: string, start: number, end: number }>}
 */
function mfq(processes, queues) {
  if (!Array.isArray(processes) || processes.length === 0) return [];
  const q = Array.isArray(queues) && queues.length > 0 ? queues : DEFAULT_MFQ_QUEUES;
  for (const n of q) {
    if (typeof n !== 'number' || n < 1 || !Number.isInteger(n)) {
      throw new Error('mfq: each queue quantum must be a positive integer');
    }
  }
  const sorted = _sanitizeProcesses(processes).sort(_byArrivalThenPid);
  if (sorted.length === 0) return [];
  const remaining = sorted.map((p) => p.burst);

  const queueLayers = q.map(() => []);
  let admitIdx = 0;
  let t = 0;
  const gantt = [];
  let completed = 0;

  const admit = () => {
    while (admitIdx < sorted.length && sorted[admitIdx].arrival <= t) {
      queueLayers[0].push(admitIdx);
      admitIdx++;
    }
  };

  while (completed < sorted.length) {
    admit();
    let layerIdx = -1;
    for (let i = 0; i < queueLayers.length; i++) {
      if (queueLayers[i].length > 0) {
        layerIdx = i;
        break;
      }
    }
    if (layerIdx === -1) {
      if (admitIdx >= sorted.length) break;
      t = sorted[admitIdx].arrival;
      continue;
    }
    const idx = queueLayers[layerIdx].shift();
    const p = sorted[idx];
    const remainingBurst = remaining[idx];
    const slice = Math.min(remainingBurst, q[layerIdx]);
    gantt.push({ pid: p.pid, start: t, end: t + slice });
    t += slice;
    remaining[idx] = remainingBurst - slice;

    admit();
    if (remaining[idx] <= 0) {
      completed++;
    } else if (layerIdx < queueLayers.length - 1) {
      queueLayers[layerIdx + 1].push(idx); // demote
    } else {
      queueLayers[layerIdx].push(idx); // stay at bottom
    }
  }
  return gantt;
}

module.exports = {
  fcfs,
  sjf,
  rr,
  mfq,
  DEFAULT_MFQ_QUEUES
};
