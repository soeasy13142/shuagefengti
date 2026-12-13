const { parseGrammar } = require('../../utils/ll1-grammar');
const {
  computeFIRST,
  computeFOLLOW,
  buildParseTable,
  parseInput,
  isLL1,
  buildParseTree,
  EPSILON,
  END_MARKER
} = require('../../utils/ll1-core');

function makeExprGrammar() {
  return parseGrammar([
    'E → T E\'',
    'E\' → + T E\' | ε',
    'T → F T\'',
    'T\' → * F T\' | ε',
    'F → ( E ) | id'
  ].join('\n'));
}

describe('computeFIRST', function() {
  test('terminals have FIRST = {themselves}', function() {
    const g = parseGrammar('A → a');
    const result = computeFIRST(g);
    expect(result.FIRST['a']).toBeDefined();
    expect(result.FIRST['a'].has('a')).toBe(true);
  });

  test('computes FIRST for expression grammar', function() {
    const g = makeExprGrammar();
    const result = computeFIRST(g);
    const FIRST = result.FIRST;

    expect(FIRST['E'].has('(')).toBe(true);
    expect(FIRST['E'].has('id')).toBe(true);
    expect(FIRST['E'].has('+')).toBe(false);
    expect(FIRST['E'].has(EPSILON)).toBe(false);

    expect(FIRST["E'"].has('+')).toBe(true);
    expect(FIRST["E'"].has(EPSILON)).toBe(true);

    expect(FIRST['T'].has('(')).toBe(true);
    expect(FIRST['T'].has('id')).toBe(true);

    expect(FIRST["T'"].has('*')).toBe(true);
    expect(FIRST["T'"].has(EPSILON)).toBe(true);

    expect(FIRST['F'].has('(')).toBe(true);
    expect(FIRST['F'].has('id')).toBe(true);
  });

  test('handles epsilon propagation chain', function() {
    const g = parseGrammar([
      'A → B C',
      'B → ε',
      'C → c'
    ].join('\n'));
    const result = computeFIRST(g);
    const FIRST = result.FIRST;

    expect(FIRST['B'].has(EPSILON)).toBe(true);
    expect(FIRST['A'].has('c')).toBe(true);
    expect(FIRST['A'].has(EPSILON)).toBe(false);
  });

  test('multiple nullable non-terminals with epsilon', function() {
    const g = parseGrammar([
      'S → A B',
      'A → a | ε',
      'B → b | ε'
    ].join('\n'));
    const result = computeFIRST(g);
    const FIRST = result.FIRST;

    expect(FIRST['S'].has('a')).toBe(true);
    expect(FIRST['S'].has('b')).toBe(true);
    expect(FIRST['S'].has(EPSILON)).toBe(true);
  });
});

describe('computeFOLLOW', function() {
  test('start symbol has end marker', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const FOLLOW = followResult.FOLLOW;

    expect(FOLLOW['E'].has(END_MARKER)).toBe(true);
    expect(FOLLOW['E'].has(')')).toBe(true);
    expect(FOLLOW["E'"].has(END_MARKER)).toBe(true);
    expect(FOLLOW["E'"].has(')')).toBe(true);
  });

  test('propagates FOLLOW through epsilon productions', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const FOLLOW = followResult.FOLLOW;

    // T appears in E → T E'. Since E' is nullable, FOLLOW[E] ⊆ FOLLOW[T]
    expect(FOLLOW['T'].has('+')).toBe(true);
    expect(FOLLOW['T'].has(END_MARKER)).toBe(true);
    expect(FOLLOW['T'].has(')')).toBe(true);

    // T' is at end of T → F T', and T' is nullable → FOLLOW[T] ⊆ FOLLOW[T']
    expect(FOLLOW["T'"].has('+')).toBe(true);
    expect(FOLLOW["T'"].has(END_MARKER)).toBe(true);
    expect(FOLLOW["T'"].has(')')).toBe(true);
  });

  test('multi-layer epsilon chain', function() {
    const g = parseGrammar([
      'S → A B',
      'A → a | ε',
      'B → b | ε'
    ].join('\n'));
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const FOLLOW = followResult.FOLLOW;

    expect(FOLLOW['S'].has(END_MARKER)).toBe(true);
    // Since A is nullable, FOLLOW[S] ⊆ FOLLOW[A]
    expect(FOLLOW['A'].has(END_MARKER)).toBe(true);
    expect(FOLLOW['A'].has('b')).toBe(true);
    // B is last in S → A B, so FOLLOW[S] ⊆ FOLLOW[B]
    expect(FOLLOW['B'].has(END_MARKER)).toBe(true);
  });
});

describe('buildParseTable', function() {
  test('builds complete table for expression grammar', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const result = buildParseTable(g, firstResult, followResult);
    const table = result.table;

    // Check specific entries
    expect(table['E']['id']).not.toBeNull();
    expect(table['E']['(']).not.toBeNull();
    expect(table['E']['+']).toBeNull();
    expect(table['E'][END_MARKER]).toBeNull();

    // E' has ε in FOLLOW positions
    expect(table["E'"][END_MARKER]).not.toBeNull();
    expect(table["E'"][')']).not.toBeNull();
    expect(table["E'"]['+']).not.toBeNull();
  });

  test('no conflicts for LL(1) expression grammar', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const result = buildParseTable(g, firstResult, followResult);

    expect(isLL1(result.conflicts)).toBe(true);
  });

  test('detects conflicts in ambiguous grammar', function() {
    const g = parseGrammar('A → a | a');
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const result = buildParseTable(g, firstResult, followResult);

    expect(result.conflicts['A']['a']).toBeDefined();
    expect(result.conflicts['A']['a'].length).toBe(2);
    expect(isLL1(result.conflicts)).toBe(false);
  });

  test('table columns include end marker', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const result = buildParseTable(g, firstResult, followResult);
    const table = result.table;

    // Check that the $ column exists for all non-terminals
    expect(table['E'][END_MARKER]).toBeDefined();
    expect(table["E'"][END_MARKER]).toBeDefined();
    expect(table['T'][END_MARKER]).toBeDefined();
    expect(table["T'"][END_MARKER]).toBeDefined();
    expect(table['F'][END_MARKER]).toBeDefined();
  });
});

describe('parseInput', function() {
  test('accepts valid input string', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['id', '+', 'id']);

    expect(parseResult.accepted).toBe(true);
    expect(parseResult.steps.length).toBeGreaterThan(0);
  });

  test('accepts input with parentheses', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['(', 'id', '+', 'id', ')']);

    expect(parseResult.accepted).toBe(true);
  });

  test('rejects invalid input string', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['id', '+']);

    expect(parseResult.accepted).toBe(false);
  });

  test('steps have correct structure', function() {
    const g = parseGrammar('S → a');
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['a']);

    expect(parseResult.steps.length).toBeGreaterThanOrEqual(3);
    expect(parseResult.steps[0].stack).toBeDefined();
    expect(parseResult.steps[0].input).toBeDefined();
    expect(parseResult.steps[0].output).toBeDefined();

    // First step (initial): no action
    expect(parseResult.steps[0].action).toBeNull();

    // Should end with accept
    const last = parseResult.steps[parseResult.steps.length - 1];
    expect(last.action).toBe('accept');
  });

  test('accepts empty string when start symbol is nullable', function() {
    const g = parseGrammar('S → ε');
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, []);

    expect(parseResult.accepted).toBe(true);
  });

  test('handles multiplication expression', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['id', '*', 'id']);

    expect(parseResult.accepted).toBe(true);
  });

  test('advanced expression: id + id * id', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['id', '+', 'id', '*', 'id']);

    expect(parseResult.accepted).toBe(true);
    expect(parseResult.steps.length).toBeGreaterThan(10);
  });
});

describe('buildParseTree', function() {
  test('creates root node with start symbol', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['id', '+', 'id']);
    const tree = buildParseTree(parseResult.steps, g);

    expect(tree.root).not.toBeNull();
    expect(tree.root.symbol).toBe('E');
    expect(tree.root.isNonTerminal).toBe(true);
    expect(typeof tree.root.depth).toBe('number');
  });

  test('flatNodes contains all tree nodes', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['id']);
    const tree = buildParseTree(parseResult.steps, g);

    expect(tree.flatNodes.length).toBeGreaterThan(0);

    // First node should be root
    expect(tree.flatNodes[0].symbol).toBe('E');
    expect(tree.flatNodes[0].depth).toBe(0);
  });

  test('marks non-terminal and terminal nodes correctly', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['id']);
    const tree = buildParseTree(parseResult.steps, g);

    // Find a terminal node (should have isNonTerminal = false)
    let idNode = null;
    for (let i = 0; i < tree.flatNodes.length; i++) {
      if (tree.flatNodes[i].symbol === 'id') {
        idNode = tree.flatNodes[i];
        break;
      }
    }
    expect(idNode).not.toBeNull();
    expect(idNode.isNonTerminal).toBe(false);
  });

  test('returns empty for no steps', function() {
    const g = makeExprGrammar();
    const tree = buildParseTree([], g);
    expect(tree.root).toBeNull();
    expect(tree.flatNodes).toEqual([]);
  });

  test('builds correct tree for single production grammar', function() {
    const g = parseGrammar('S → a');
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['a']);
    const tree = buildParseTree(parseResult.steps, g);

    expect(tree.root.symbol).toBe('S');
    expect(tree.root.children.length).toBe(1);
    expect(tree.root.children[0].symbol).toBe('a');
    expect(tree.root.children[0].isNonTerminal).toBe(false);
  });

  test('epsilon production creates epsilon child node', function() {
    const g = parseGrammar('S → ε');
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, []);
    const tree = buildParseTree(parseResult.steps, g);

    // Root S has one child: ε
    expect(tree.root.children.length).toBe(1);
    expect(tree.root.children[0].symbol).toBe('ε');
    expect(tree.root.children[0].isNonTerminal).toBe(false);
  });

  test('parse tree never attaches expansions under terminal leaves', function() {
    const g = makeExprGrammar();
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['id', '+', 'id', '*', 'id']);
    const tree = buildParseTree(parseResult.steps, g);

    function assertTerminalsHaveNoChildren(node) {
      if (!node.isNonTerminal) {
        expect(node.children.length).toBe(0);
      }
      node.children.forEach(assertTerminalsHaveNoChildren);
    }
    assertTerminalsHaveNoChildren(tree.root);
  });

  test('parseInput terminates with error on left-recursive grammar instead of infinite loop', function() {
    const g = parseGrammar('E → E + T | T\nT → id');
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);
    const parseResult = parseInput(g, tableResult.table, ['id']);

    expect(parseResult.accepted).toBe(false);
    const last = parseResult.steps[parseResult.steps.length - 1];
    expect(last.action).toBe('error');
    expect(last.error).toContain('上限');
  });

  test('single nullable production does not create false self-conflict', function() {
    const g = parseGrammar('S → A a\nA → B\nB → a | ε');
    const firstResult = computeFIRST(g);
    const followResult = computeFOLLOW(g, firstResult);
    const tableResult = buildParseTable(g, firstResult, followResult);

    expect(tableResult.conflicts['A']['a']).toEqual([]);
  });
});
