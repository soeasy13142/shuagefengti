const { parseExpression, createNode, _resetIdCounter } = require('../../utils/ast-parser');
const {
  astDepth, astNodeCount, walkAST,
  evaluateAST, annotateTypes, getSdtRules, applySdtStep
} = require('../../utils/ast-eval');

beforeEach(function() {
  _resetIdCounter();
});

describe('astDepth', function() {
  test('single node has depth 1', function() {
    const node = createNode('NUM', '42');
    expect(astDepth(node)).toBe(1);
  });

  test('parent with one child has depth 2', function() {
    const leaf = createNode('NUM', '1');
    const parent = createNode('ADD', '+', [leaf]);
    expect(astDepth(parent)).toBe(2);
  });

  test('calculates depth of nested tree', function() {
    const l1 = createNode('NUM', '1');
    const l2 = createNode('NUM', '2');
    const l3 = createNode('NUM', '3');
    const inner = createNode('ADD', '+', [l2, l3]);
    const root = createNode('MUL', '*', [l1, inner]);
    expect(astDepth(root)).toBe(3);
  });
});

describe('astNodeCount', function() {
  test('single node count is 1', function() {
    const node = createNode('NUM', '42');
    expect(astNodeCount(node)).toBe(1);
  });

  test('counts all nodes in tree', function() {
    const l1 = createNode('NUM', '1');
    const l2 = createNode('NUM', '2');
    const root = createNode('ADD', '+', [l1, l2]);
    expect(astNodeCount(root)).toBe(3);
  });

  test('counts nodes in deeper tree', function() {
    const l1 = createNode('NUM', '1');
    const l2 = createNode('NUM', '2');
    const l3 = createNode('NUM', '3');
    const inner = createNode('ADD', '+', [l2, l3]);
    const root = createNode('MUL', '*', [l1, inner]);
    expect(astNodeCount(root)).toBe(5);
  });
});

describe('walkAST', function() {
  test('visits all nodes in preorder', function() {
    const l1 = createNode('NUM', '1');
    const l2 = createNode('NUM', '2');
    const root = createNode('ADD', '+', [l1, l2]);
    const visited = [];
    walkAST(root, function(n) { visited.push(n.type); });
    expect(visited).toEqual(['ADD', 'NUM', 'NUM']);
  });

  test('passes correct depth', function() {
    const l1 = createNode('NUM', '1');
    const l2 = createNode('NUM', '2');
    const l3 = createNode('NUM', '3');
    const inner = createNode('ADD', '+', [l2, l3]);
    const root = createNode('MUL', '*', [l1, inner]);
    const depths = [];
    walkAST(root, function(n, d) { depths.push(d); });
    expect(depths).toEqual([0, 1, 1, 2, 2]);
  });
});

describe('evaluateAST', function() {
  test('evaluates simple number', function() {
    expect(evaluateAST(parseExpression('42').ast)).toBe(42);
  });

  test('evaluates addition', function() {
    expect(evaluateAST(parseExpression('1+2').ast)).toBe(3);
  });

  test('evaluates subtraction', function() {
    expect(evaluateAST(parseExpression('5-3').ast)).toBe(2);
  });

  test('evaluates multiplication', function() {
    expect(evaluateAST(parseExpression('3*4').ast)).toBe(12);
  });

  test('evaluates mixed expression respecting precedence', function() {
    // 3+4*2 should be 3+(4*2) = 11
    expect(evaluateAST(parseExpression('3+4*2').ast)).toBe(11);
  });

  test('evaluates parentheses overriding precedence', function() {
    // (3+4)*2 should be 14
    expect(evaluateAST(parseExpression('(3+4)*2').ast)).toBe(14);
  });

  test('evaluates integer division', function() {
    expect(evaluateAST(parseExpression('7/2').ast)).toBe(3);
  });

  test('evaluates nested expression', function() {
    // 3+4*(5-2) should be 3+4*3 = 15
    expect(evaluateAST(parseExpression('3+4*(5-2)').ast)).toBe(15);
  });

  test('returns zero for identifier (default)', function() {
    expect(evaluateAST(parseExpression('x').ast)).toBe(0);
  });

  test('detects division by zero', function() {
    const result = evaluateAST(parseExpression('5/0').ast);
    expect(result).toBe('Error: division by zero');
  });

  test('evaluates unary minus and truncates negative division toward zero', function() {
    expect(evaluateAST(parseExpression('-5 + 2').ast)).toBe(-3);
    expect(evaluateAST(parseExpression('-(3 + 4)').ast)).toBe(-7);
    expect(evaluateAST(parseExpression('(0 - 7) / 2').ast)).toBe(-3);
  });

  test('annotates PAREN node with value type int', function() {
    const annotated = annotateTypes(parseExpression('(3 + 4)').ast);
    expect(annotated.type).toBe('PAREN');
    expect(annotated.attributes.type).toBe('int');
  });
});

describe('annotateTypes', function() {
  test('annotates NUM as int', function() {
    const parsed = parseExpression('42');
    const annotated = annotateTypes(parsed.ast);
    // Find the NUM leaf node
    const numNodes = [];
    walkAST(annotated, function(n) {
      if (n.type === 'NUM') { numNodes.push(n); }
    });
    expect(numNodes.length).toBeGreaterThan(0);
    expect(numNodes[0].attributes.type).toBe('int');
  });

  test('annotates operator nodes', function() {
    const parsed = parseExpression('3+4');
    const annotated = annotateTypes(parsed.ast);
    const addNodes = [];
    walkAST(annotated, function(n) {
      if (n.type === 'ADD') { addNodes.push(n); }
    });
    expect(addNodes.length).toBeGreaterThan(0);
    expect(addNodes[0].attributes.type).toBe('int → int → int');
  });

  test('returns a new tree without mutating original', function() {
    const parsed = parseExpression('3+4');
    const annotated = annotateTypes(parsed.ast);
    expect(annotated).not.toBe(parsed.ast);
  });
});

describe('getSdtRules', function() {
  test('returns array of SDT rules', function() {
    const rules = getSdtRules();
    expect(Array.isArray(rules)).toBe(true);
    expect(rules.length).toBeGreaterThan(0);
    rules.forEach(function(r) {
      expect(r.lhs).toBeTruthy();
      expect(r.rhs).toBeTruthy();
      expect(r.action).toBeTruthy();
    });
  });
});

describe('applySdtStep', function() {
  test('applies step and returns description', function() {
    const parsed = parseExpression('3+4');
    const result = applySdtStep(parsed.ast, 0);
    expect(result.node).toBeTruthy();
    expect(typeof result.description).toBe('string');
  });

  test('evaluates all nodes in steps when called sequentially', function() {
    const parsed = parseExpression('1+2');
    let current = parsed.ast;
    for (let i = 0; i < 5; i++) { // enough steps to cover all nodes
      const next = applySdtStep(current, i);
      if (next.node) { current = next.node; }
    }
  });
});
