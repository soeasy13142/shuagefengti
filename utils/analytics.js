/**
 * 学习驾驶舱 — 数据分析模块
 * 纯函数，从 records/wrongQuestions/papers 计算统计数据
 */

const TYPE_LABELS = {
  single: '单选',
  multi: '多选',
  judge: '判断',
  fill: '填空',
  essay: '简答'
};

const TYPE_KEYS = ['single', 'multi', 'judge', 'fill', 'essay'];

const TREND_DAY_WINDOW = 7;
const LOW_ACCURACY_THRESHOLD = 60;
const WEAK_SPOT_THRESHOLD = 80;
const HIGH_ACCURACY_THRESHOLD = 85;

function _round(num) {
  return Math.round(num || 0);
}

function _formatDay(date) {
  let m = String(date.getMonth() + 1);
  let d = String(date.getDate());
  if (m.length < 2) m = '0' + m;
  if (d.length < 2) d = '0' + d;
  return m + '-' + d;
}

function _buildSevenDayTrend(records, now) {
  const dates = [];
  for (let i = TREND_DAY_WINDOW - 1; i >= 0; i--) {
    const d = new Date(now.getTime());
    d.setDate(d.getDate() - i);
    dates.push(_formatDay(d));
  }

  const counts = {};
  const correctTotals = {};
  const totalTotals = {};
  dates.forEach(function (date) {
    counts[date] = 0;
    correctTotals[date] = 0;
    totalTotals[date] = 0;
  });

  records.forEach(function (record) {
    const raw = record.endTime || record.startTime || '';
    const dayKey = raw.length >= 10 ? raw.slice(5, 10) : '';
    if (counts[dayKey] !== undefined) {
      counts[dayKey] = counts[dayKey] + 1;
      correctTotals[dayKey] = correctTotals[dayKey] + (record.correctCount || 0);
      totalTotals[dayKey] = totalTotals[dayKey] + (record.totalQuestions || 0);
    }
  });

  const days = dates.map(function (date) {
    const total = totalTotals[date];
    const correct = correctTotals[date];
    const accuracy = total > 0 ? _round((correct / total) * 100) : 0;
    return { date: date, count: counts[date], accuracy: accuracy };
  });

  return days;
}

function _buildSuggestions(overview, typeStats, weakSpot) {
  const suggestions = [];

  if (overview.totalSessions === 0) {
    suggestions.push({
      level: 'info',
      title: '先做一次练习',
      content: '还没有答题记录，先导入示例题或自己的题库练一次吧。',
      actionText: '去刷题',
      actionType: 'quiz'
    });
    return suggestions;
  }

  if (overview.averageAccuracy < LOW_ACCURACY_THRESHOLD) {
    suggestions.push({
      level: 'warning',
      title: '先稳住基础正确率',
      content: '平均正确率不到 60%，先用练习模式做一遍，每题答完直接看解析。',
      actionText: '开始练习',
      actionType: 'quiz'
    });
  }

  if (weakSpot && weakSpot.total > 0 && weakSpot.accuracy < WEAK_SPOT_THRESHOLD) {
    suggestions.push({
      level: 'warning',
      title: weakSpot.label + ' 偏弱',
      content: '这类题正确率只有 ' + weakSpot.accuracy + '%，可以先集中过一遍错题。',
      actionText: '查看错题',
      actionType: 'wrongQuestions'
    });
  }

  const unmastered = overview.wrongCount - overview.masteredWrongCount;
  if (unmastered > 0) {
    suggestions.push({
      level: 'info',
      title: '你还有 ' + unmastered + ' 道未掌握错题',
      content: '先把这些错题重做一轮，省得下次再出错。',
      actionText: '重做错题',
      actionType: 'wrongQuestions'
    });
  }

  if (overview.averageAccuracy >= HIGH_ACCURACY_THRESHOLD && unmastered === 0) {
    suggestions.push({
      level: 'success',
      title: '正确率挺稳了，试试考试模式',
      content: '整体正确率已经很高，可以切到考试模式自测一次，答完统一对答案。',
      actionText: '开始考试',
      actionType: 'quiz'
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      level: 'info',
      title: '保持现在的节奏',
      content: '隔几天回错题本清一轮，偶尔用考试模式自测就行。',
      actionText: '继续刷题',
      actionType: 'quiz'
    });
  }

  return suggestions;
}

function buildDashboardData(records, wrongQuestions, papers, now) {
  records = records || [];
  wrongQuestions = wrongQuestions || [];
  papers = papers || [];
  now = now || new Date();

  const totalSessions = records.length;
  let totalQuestions = 0;
  let totalCorrect = 0;

  for (let i = 0; i < records.length; i++) {
    totalQuestions += records[i].totalQuestions || 0;
    totalCorrect += records[i].correctCount || 0;
  }

  const averageAccuracy = totalQuestions > 0 ? _round((totalCorrect / totalQuestions) * 100) : 0;
  const wrongCount = wrongQuestions.length;
  let masteredWrongCount = 0;
  for (let i = 0; i < wrongQuestions.length; i++) {
    if (wrongQuestions[i].mastered) masteredWrongCount++;
  }

  // 题型统计 — 使用原始计数器避免对象突变
  const typeCounts = {};
  const typeCorrects = {};
  TYPE_KEYS.forEach(function (key) {
    typeCounts[key] = 0;
    typeCorrects[key] = 0;
  });

  records.forEach(function (record) {
    if (!record.answers) return;
    // 优先使用 record.questionTypes 快照（避免试卷修改后统计丢失）
    const questionTypes = record.questionTypes;
    if (questionTypes && questionTypes.length > 0) {
      questionTypes.forEach(function (qt) {
        if (typeCounts[qt.type] === undefined) return;
        const answer = record.answers[qt.id];
        if (!answer) return;
        typeCounts[qt.type] = typeCounts[qt.type] + 1;
        if (answer.correct) typeCorrects[qt.type] = typeCorrects[qt.type] + 1;
      });
      return;
    }
    // 向后兼容：无 questionTypes 时从 paper.questions 查找
    let paper = null;
    for (let p = 0; p < papers.length; p++) {
      if (papers[p].id === record.paperId) { paper = papers[p]; break; }
    }
    if (!paper || !paper.questions) return;
    paper.questions.forEach(function (q) {
      if (typeCounts[q.type] === undefined) return;
      const answer = record.answers[q.id];
      if (!answer) return;
      typeCounts[q.type] = typeCounts[q.type] + 1;
      if (answer.correct) typeCorrects[q.type] = typeCorrects[q.type] + 1;
    });
  });

  const typeStats = TYPE_KEYS.map(function (key) {
    const total = typeCounts[key];
    const correct = typeCorrects[key];
    const accuracy = total > 0 ? _round((correct / total) * 100) : 0;
    return { type: key, label: TYPE_LABELS[key], total: total, correct: correct, accuracy: accuracy };
  });

  // 最薄弱 / 最强题型
  const activeTypeStats = typeStats.filter(function (s) { return s.total > 0; });
  let weakSpot = null;
  let strength = null;
  if (activeTypeStats.length > 0) {
    const sorted = activeTypeStats.slice().sort(function (a, b) { return a.accuracy - b.accuracy; });
    weakSpot = sorted[0];
    strength = sorted[sorted.length - 1];
  }

  const overview = {
    totalSessions: totalSessions,
    totalQuestions: totalQuestions,
    averageAccuracy: averageAccuracy,
    totalCorrect: totalCorrect,
    wrongCount: wrongCount,
    masteredWrongCount: masteredWrongCount,
    paperCount: papers.length
  };

  return {
    overview: overview,
    typeStats: typeStats,
    sevenDayTrend: _buildSevenDayTrend(records, now),
    weakSpot: weakSpot,
    strength: strength,
    suggestions: _buildSuggestions(overview, typeStats, weakSpot)
  };
}

module.exports = {
  buildDashboardData: buildDashboardData,
  TYPE_LABELS: TYPE_LABELS
};
