/**
 * 词法分析引擎 — 核心循环
 *
 * 接受源码字符串和 Token 规则集，执行词法分析，返回 Token 列表、
 * 错误列表和分析步骤记录（用于步进动画）。
 *
 * 所有函数为纯函数，无副作用。
 */

const { TOKEN_RULES: DEFAULT_RULES } = require('./lexer-token');

/**
 * @typedef {Object} Token
 * @property {string} type     — Token 类型名，如 'KW_INT', 'ID', 'NUMBER'
 * @property {string} lexeme   — 原始词素
 * @property {number} line     — 行号（从 1 开始）
 * @property {number} colStart — 起始列号（从 1 开始）
 * @property {number} colEnd   — 结束列号（从 1 开始，exclusive）
 * @property {string} [regexRule] — 匹配的正则规则名称
 */

/**
 * @typedef {Object} LexError
 * @property {number} line    — 行号
 * @property {number} col     — 列号
 * @property {string} char    — 非法字符
 * @property {string} message — 错误描述
 */

/**
 * @typedef {Object} Step
 * @property {number} sourceIndex  — 当前字符位置（光标）
 * @property {Token}  [token]      — 刚识别的 Token
 * @property {string} buffer       — 当前积累的字符
 * @property {string} [matchedRule] — 当前匹配到的规则名
 * @property {LexError} [error]    — 当前错误
 */

/**
 * 对源码执行词法分析。
 *
 * @param {string} source — 源码字符串
 * @param {Array}  [rules] — 规则数组，默认使用 lexer-token 的 TOKEN_RULES
 * @returns {{ tokens: Token[], errors: LexError[], steps: Step[] }}
 */
function tokenize(source, rules) {
  if (source === null || source === undefined) {
    return { tokens: [], errors: [], steps: [] };
  }
  const activeRules = rules || DEFAULT_RULES;
  const tokens = [];
  const errors = [];
  const steps = [];

  let pos = 0;
  let line = 1;
  let col = 1;

  while (pos < source.length) {
    // 记录当前步骤
    const step = {
      sourceIndex: pos,
      buffer: source.slice(Math.max(0, pos - 5), pos + 5)
    };

    // 跳过空白字符（空格、制表符、换行符、回车）
    const ch = source[pos];

    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      if (ch === '\n') {
        line++;
        col = 1;
      } else if (ch === '\r') {
        if (pos + 1 < source.length && source[pos + 1] === '\n') {
          pos++;
        }
        line++;
        col = 1;
      } else {
        col++;
      }
      pos++;
      step.endIndex = pos;
      steps.push(step);
      continue;
    }

    // 检测未闭合的块注释：当前位置是 /* 但后方没有 */
    if (ch === '/' && pos + 1 < source.length && source[pos + 1] === '*') {
      const closingIdx = source.indexOf('*/', pos + 2);
      if (closingIdx === -1) {
        // 未闭合的块注释 — 报错并跳过
        const lexeme = source.slice(pos);
        let lineEndIdx = lexeme.indexOf('\n');
        if (lineEndIdx === -1) {
          lineEndIdx = lexeme.length;
        }
        const errLexeme = lexeme.slice(0, lineEndIdx);
        const err = {
          line: line,
          col: col,
          char: source[pos],
          message: '未闭合的多行注释'
        };
        errors.push(err);
        step.error = err;
        step.matchedRule = 'COMMENT_BLOCK';

        pos += errLexeme.length;
        col += errLexeme.length;
        step.endIndex = pos;
        steps.push(step);
        continue;
      }
    }

    // 切片移出规则内层循环，避免每条规则重复 slice
    const remaining = source.slice(pos);

    // 尝试匹配所有规则，使用最长匹配原则
    let bestMatch = null;
    let bestRule = null;
    let bestLen = -1;

    for (let i = 0; i < activeRules.length; i++) {
      const rule = activeRules[i];
      const m = rule.pattern.exec(remaining);
      if (m) {
        const matchLen = m[0].length;
        if (matchLen > bestLen || (matchLen === bestLen && rule.priority > (bestRule ? bestRule.priority : -1))) {
          bestMatch = m;
          bestRule = rule;
          bestLen = matchLen;
        }
      }
    }

    if (bestMatch && bestRule) {
      const lexeme = bestMatch[0];

      // 注释不产生 Token，直接跳过
      if (bestRule.category === 'comment') {
        const newlines = countNewlines(lexeme);
        if (newlines > 0) {
          line += newlines;
          col = lexeme.length - lexeme.lastIndexOf('\n');
        } else {
          col += lexeme.length;
        }
        pos += lexeme.length;
        step.matchedRule = bestRule.name;
        step.endIndex = pos;
        steps.push(step);
        continue;
      }

      const token = {
        type: bestRule.name,
        lexeme: lexeme,
        line: line,
        colStart: col,
        colEnd: col + lexeme.length,
        regexRule: bestRule.name
      };

      tokens.push(token);
      step.token = token;
      step.matchedRule = bestRule.name;

      const newlinesInToken = countNewlines(lexeme);
      if (newlinesInToken > 0) {
        line += newlinesInToken;
        col = lexeme.length - lexeme.lastIndexOf('\n');
      } else {
        col += lexeme.length;
      }
      pos += lexeme.length;
      step.endIndex = pos;
    } else if (ch === '"') {
      // 未闭合的字符串常量
      let lineEndIdx = remaining.indexOf('\n');
      if (lineEndIdx === -1) lineEndIdx = remaining.length;
      const err = {
        line: line,
        col: col,
        char: ch,
        message: '未闭合的字符串常量'
      };
      errors.push(err);
      step.error = err;
      step.matchedRule = 'STRING';
      pos += lineEndIdx;
      col += lineEndIdx;
      step.endIndex = pos;
    } else {
      // 非法字符
      const err = {
        line: line,
        col: col,
        char: source[pos],
        message: '非法字符: \'' + source[pos] + '\''
      };
      errors.push(err);
      step.error = err;

      if (source[pos] === '\n') {
        line++;
        col = 1;
      } else {
        col++;
      }
      pos++;
      step.endIndex = pos;
    }

    steps.push(step);
  }

  // 添加终态步骤（光标在末尾）
  if (source.length > 0) {
    const finalStep = {
      sourceIndex: source.length,
      endIndex: source.length,
      buffer: source.slice(-5)
    };
    steps.push(finalStep);
  }

  return {
    tokens: tokens,
    errors: errors,
    steps: steps
  };
}

/**
 * 计算字符串中的换行符数量。
 * @param {string} str
 * @returns {number}
 */
function countNewlines(str) {
  let count = 0;
  for (let i = 0; i < str.length; i++) {
    if (str[i] === '\n') {
      count++;
    }
  }
  return count;
}

module.exports = {
  tokenize
};
