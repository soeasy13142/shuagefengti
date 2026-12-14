/**
 * LL(1) 文法解析模块
 *
 * 解析用户输入的产生式文本 → 内部 Grammar 表示，
 * 并提供左递归检测功能。
 */

const EPSILON = 'ε';

/**
 * @typedef {Object} Production
 * @property {string} lhs - 左部非终结符
 * @property {string[]} rhs - 右部符号序列（空数组 = epsilon）
 * @property {number} index - 产生式编号（0-based）
 */

/**
 * @typedef {Object} Grammar
 * @property {Set<string>} nonTerminals
 * @property {Set<string>} terminals
 * @property {string} startSymbol
 * @property {Production[]} productions
 * @property {Object<string, Production[]>} productionMap
 */

/**
 * Parse grammar text into internal representation.
 * @param {string} text - Grammar text with one production per line
 * @returns {Grammar}
 * @throws {Error} On invalid format or empty grammar
 */
function parseGrammar(text) {
  if (!text || text.trim().length === 0) {
    throw new Error('未输入任何文法');
  }

  const lines = text.split('\n');
  const productions = [];
  const nonTerminals = new Set();
  const allSymbols = new Set();
  let startSymbol = null;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (line.length === 0) {
      continue;
    }

    // Match: A → α | β  or  A -> α | β (supports multi-prime like E'', E′)
    const arrowMatch = line.match(/^([A-Za-z_]\w*['′]*)?\s*(?:→|->)\s*(.*)$/);
    if (!arrowMatch) {
      throw new Error('第 ' + (i + 1) + ' 行格式错误: 缺少 "→" 或产生式格式不正确 ("' + raw + '")');
    }

    const lhs = (arrowMatch[1] || '').trim();
    if (lhs.length === 0) {
      throw new Error('第 ' + (i + 1) + ' 行格式错误: 左部为空');
    }

    const rhsPart = arrowMatch[2].trim();
    nonTerminals.add(lhs);
    if (startSymbol === null) {
      startSymbol = lhs;
    }

    // Split by |
    const alternatives = _splitAlternatives(rhsPart);

    for (const alt of alternatives) {
      const trimmedAlt = alt.trim();
      const symbols = _parseRHS(trimmedAlt);
      const production = {
        lhs: lhs,
        rhs: symbols,
        index: productions.length
      };
      productions.push(production);

      for (let j = 0; j < symbols.length; j++) {
        allSymbols.add(symbols[j]);
      }
    }
  }

  if (productions.length === 0) {
    throw new Error('未解析到任何产生式');
  }

  // Terminals: all symbols not in nonTerminals and not epsilon
  const terminals = new Set();

  allSymbols.forEach(function(sym) {
    if (!nonTerminals.has(sym) && sym !== EPSILON) {
      terminals.add(sym);
    }
  });

  // Build productionMap
  const productionMap = {};
  nonTerminals.forEach(function(nt) {
    productionMap[nt] = [];
  });
  for (let p = 0; p < productions.length; p++) {
    productionMap[productions[p].lhs].push(productions[p]);
  }

  return {
    nonTerminals: nonTerminals,
    terminals: terminals,
    startSymbol: startSymbol,
    productions: productions,
    productionMap: productionMap
  };
}

/**
 * Split RHS by |. Parentheses and brackets are ordinary terminals in CFG productions.
 * @param {string} text
 * @returns {string[]}
 */
function _splitAlternatives(text) {
  return text.split('|').map(function(part) {
    return part.trim();
  });
}

/**
 * Parse RHS text into symbol array.
 * @param {string} text
 * @returns {string[]}
 */
function _parseRHS(text) {
  if (text === 'ε' || text === 'epsilon') {
    return [];
  }
  if (text.length === 0) {
    return [];
  }
  return text.split(/\s+/);
}

/**
 * Compute nullable non-terminals (those that can derive ε in 0+ steps).
 * @param {Grammar} grammar
 * @returns {Set<string>}
 */
function _computeNullable(grammar) {
  const nullable = new Set();
  let changed = true;

  while (changed) {
    changed = false;
    for (let i = 0; i < grammar.productions.length; i++) {
      const prod = grammar.productions[i];
      if (nullable.has(prod.lhs)) continue;

      let allNullable = true;
      for (let j = 0; j < prod.rhs.length; j++) {
        if (!nullable.has(prod.rhs[j])) {
          allNullable = false;
          break;
        }
      }

      if (allNullable) {
        nullable.add(prod.lhs);
        changed = true;
      }
    }
  }

  return nullable;
}

/**
 * Detect immediate and indirect left recursion (including through nullable prefixes).
 * @param {Grammar} grammar
 * @returns {{ hasLeftRecursion: boolean, recursiveSymbols: string[] }}
 */
function detectLeftRecursion(grammar) {
  const nullable = _computeNullable(grammar);
  const edges = {};

  grammar.nonTerminals.forEach(function(nt) {
    edges[nt] = new Set();
  });

  // Build left-corner reachability graph: A -> B if A → α B β and α ⇒* ε
  for (let i = 0; i < grammar.productions.length; i++) {
    const prod = grammar.productions[i];
    for (let j = 0; j < prod.rhs.length; j++) {
      const sym = prod.rhs[j];
      if (grammar.nonTerminals.has(sym)) {
        edges[prod.lhs].add(sym);
      }
      if (!nullable.has(sym)) {
        break;
      }
    }
  }

  const recursiveSymbols = [];
  grammar.nonTerminals.forEach(function(startNt) {
    const visited = new Set();
    const queue = [];

    edges[startNt].forEach(function(next) {
      queue.push(next);
    });

    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur === startNt) {
        recursiveSymbols.push(startNt);
        return;
      }
      if (visited.has(cur)) continue;
      visited.add(cur);

      if (edges[cur]) {
        edges[cur].forEach(function(next) {
          if (!visited.has(next)) {
            queue.push(next);
          }
        });
      }
    }
  });

  return {
    hasLeftRecursion: recursiveSymbols.length > 0,
    recursiveSymbols: recursiveSymbols
  };
}

module.exports = {
  parseGrammar: parseGrammar,
  detectLeftRecursion: detectLeftRecursion,
  EPSILON: EPSILON
};
