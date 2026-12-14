const { createNode, _resetIdCounter } = require('../../utils/ast-parser');
const { layoutTree, NODE_WIDTH, NODE_HEIGHT } = require('../../utils/ast-draw');

beforeEach(function() {
  _resetIdCounter();
});

describe('layoutTree', function() {
  test('returns empty result for null root', function() {
    const result = layoutTree(null);
    expect(result.nodePositions).toEqual({});
    expect(result.width).toBe(0);
    expect(result.height).toBe(0);
  });

  test('positions a single node', function() {
    const node = createNode('NUM', '42');
    const result = layoutTree(node);
    const keys = Object.keys(result.nodePositions);
    expect(keys).toHaveLength(1);
    const pos = result.nodePositions[node.id];
    expect(pos).toBeTruthy();
    expect(pos.w).toBe(NODE_WIDTH);
    expect(pos.h).toBe(NODE_HEIGHT);
    expect(pos.y).toBe(0);
    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
  });

  test('positions parent and child vertically', function() {
    const child = createNode('NUM', '1');
    const parent = createNode('ADD', '+', [child]);
    const result = layoutTree(parent);
    expect(result.nodePositions[parent.id]).toBeTruthy();
    expect(result.nodePositions[child.id]).toBeTruthy();
    // Parent should be above child (smaller y value)
    expect(result.nodePositions[parent.id].y).toBeLessThan(result.nodePositions[child.id].y);
  });

  test('positions two children side by side', function() {
    const left = createNode('NUM', '1');
    const right = createNode('NUM', '2');
    const parent = createNode('ADD', '+', [left, right]);
    const result = layoutTree(parent);
    const leftPos = result.nodePositions[left.id];
    const rightPos = result.nodePositions[right.id];
    // Left should be to the left of right
    expect(leftPos.x).toBeLessThan(rightPos.x);
    // Both children at same depth
    expect(leftPos.y).toBe(rightPos.y);
  });

  test('computes positions for deeper tree', function() {
    const l1 = createNode('NUM', '1');
    const l2 = createNode('NUM', '2');
    const l3 = createNode('NUM', '3');
    const inner = createNode('ADD', '+', [l2, l3]);
    const root = createNode('MUL', '*', [l1, inner]);
    const result = layoutTree(root);
    expect(result.nodePositions[root.id]).toBeTruthy();
    expect(result.nodePositions[inner.id]).toBeTruthy();
    expect(result.nodePositions[l1.id]).toBeTruthy();
    expect(result.nodePositions[l2.id]).toBeTruthy();
    expect(result.nodePositions[l3.id]).toBeTruthy();
    expect(Object.keys(result.nodePositions)).toHaveLength(5);
  });

  test('respects custom options', function() {
    const node = createNode('NUM', '42');
    const result = layoutTree(node, { nodeWidth: 200, nodeHeight: 80, hGap: 100, vGap: 150 });
    expect(result.nodePositions[node.id].w).toBe(200);
    expect(result.nodePositions[node.id].h).toBe(80);
  });

  test('returns non-negative dimensions', function() {
    const left = createNode('NUM', '1');
    const right = createNode('NUM', '2');
    const parent = createNode('ADD', '+', [left, right]);
    const result = layoutTree(parent);
    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
  });

  test('resolves overlaps inside single-child PAREN subtrees', function() {
    const { parseExpression } = require('../../utils/ast-parser');
    const ast = parseExpression('(3 + 4) * 2').ast;
    const result = layoutTree(ast);
    const paren = ast.children[0];
    const add = paren.children[0];
    const p3 = result.nodePositions[add.children[0].id];
    const p4 = result.nodePositions[add.children[1].id];
    expect(p4.x - p3.x).toBeGreaterThanOrEqual(NODE_WIDTH);
    expect(result.edges.length).toBeGreaterThan(0);
  });

  test('normalizes left-associative trees without left offset drift', function() {
    const { parseExpression } = require('../../utils/ast-parser');
    const ast = parseExpression('1 + 2 + 3 + 4 + 5').ast;
    const result = layoutTree(ast);
    const positions = Object.values(result.nodePositions);
    expect(positions.length).toBeGreaterThan(0);
    const minLeft = Math.min.apply(null, positions.map(function(p) { return p.x - p.w / 2; }));
    const maxRight = Math.max.apply(null, positions.map(function(p) { return p.x + p.w / 2; }));
    expect(minLeft).toBe(0);
    expect(maxRight).toBeLessThanOrEqual(result.width);
    expect(result.nodePositions[ast.id].y).toBe(0);
  });
});
