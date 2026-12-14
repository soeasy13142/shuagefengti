const {
  createLeafNode,
  createInternalNode,
  isLeaf,
  isInternal,
  leafCount,
  buildLayout,
  SIBLING_GAP,
  CANVAS_PAD_X
} = require('../../utils/bplus-node');

describe('createLeafNode', () => {
  test('creates empty leaf with null neighbors', () => {
    const leaf = createLeafNode();
    expect(leaf.type).toBe('leaf');
    expect(leaf.keys).toEqual([]);
    expect(leaf.next).toBeNull();
    expect(leaf.prev).toBeNull();
  });

  test('creates leaf with sorted keys and linked neighbors', () => {
    const a = createLeafNode([1, 3, 5]);
    const b = createLeafNode([7, 9]);
    a.next = b;
    b.prev = a;
    expect(a.keys).toEqual([1, 3, 5]);
    expect(a.next).toBe(b);
    expect(b.prev).toBe(a);
  });
});

describe('createInternalNode', () => {
  test('creates internal with keys and children', () => {
    const left = createLeafNode([1]);
    const right = createLeafNode([5]);
    const node = createInternalNode([3], [left, right]);
    expect(node.type).toBe('internal');
    expect(node.keys).toEqual([3]);
    expect(node.children.length).toBe(2);
  });

  test('throws when children.length !== keys.length + 1', () => {
    const left = createLeafNode([1]);
    const right = createLeafNode([5]);
    expect(() => createInternalNode([3], [left])).toThrow();
    expect(() => createInternalNode([3], [left, right, left])).toThrow();
  });
});

describe('isLeaf / isInternal', () => {
  test('discriminates by type', () => {
    expect(isLeaf(createLeafNode())).toBe(true);
    expect(isInternal(createInternalNode([], [createLeafNode()]))).toBe(true);
    expect(isLeaf(createInternalNode([], [createLeafNode()]))).toBe(false);
  });
});

describe('leafCount', () => {
  test('counts leaves in single-leaf tree', () => {
    expect(leafCount(createLeafNode())).toBe(1);
  });

  test('counts leaves in 2-level tree', () => {
    const l1 = createLeafNode([1, 2]);
    const l2 = createLeafNode([5, 6]);
    const l3 = createLeafNode([9]);
    const root = createInternalNode([4, 7], [l1, l2, l3]);
    expect(leafCount(root)).toBe(3);
  });
});

describe('buildLayout', () => {
  test('empty tree returns empty layout', () => {
    const layout = buildLayout(null);
    expect(layout.levels).toEqual([]);
    expect(layout.edges).toEqual([]);
    expect(layout.leaves).toEqual([]);
    expect(layout.width).toBe(0);
    expect(layout.height).toBe(0);
  });

  test('single leaf returns one level with one node', () => {
    const leaf = createLeafNode([10, 20]);
    const layout = buildLayout(leaf);
    expect(layout.levels.length).toBe(1);
    expect(layout.levels[0].nodes.length).toBe(1);
    expect(layout.levels[0].nodes[0].keys).toEqual([10, 20]);
    expect(layout.leaves.length).toBe(1);
  });

  test('2-level tree has 2 levels with internal above leaves', () => {
    const l1 = createLeafNode([1, 2]);
    const l2 = createLeafNode([5, 6]);
    l1.next = l2;
    l2.prev = l1;
    const root = createInternalNode([3], [l1, l2]);
    const layout = buildLayout(root);
    expect(layout.levels.length).toBe(2);
    expect(layout.levels[0].nodes.length).toBe(1);
    expect(layout.levels[1].nodes.length).toBe(2);
    expect(layout.edges.length).toBe(2);
    expect(layout.leaves.length).toBe(2);
  });

  test('3-level tree has 3 levels and leaf order matches in-order', () => {
    // root -> [a, b, c], each internal has 2 leaves
    const a1 = createLeafNode([1]); const a2 = createLeafNode([3]);
    const b1 = createLeafNode([5]); const b2 = createLeafNode([7]);
    const c1 = createLeafNode([9]); const c2 = createLeafNode([11]);
    const a = createInternalNode([2], [a1, a2]);
    const b = createInternalNode([6], [b1, b2]);
    const c = createInternalNode([10], [c1, c2]);
    const root = createInternalNode([4, 8], [a, b, c]);
    const layout = buildLayout(root);
    expect(layout.levels.length).toBe(3);
    expect(layout.levels[0].nodes.length).toBe(1);
    expect(layout.levels[1].nodes.length).toBe(3);
    expect(layout.levels[2].nodes.length).toBe(6);
    // leaves ordered by x
    const xs = layout.leaves.map(function(l) { return l.x; });
    const sorted = xs.slice().sort(function(a, b) { return a - b; });
    expect(xs).toEqual(sorted);
  });

  test('layout has positive width and height for non-empty tree', () => {
    const l1 = createLeafNode([1]);
    const l2 = createLeafNode([5]);
    const root = createInternalNode([3], [l1, l2]);
    const layout = buildLayout(root);
    expect(layout.width).toBeGreaterThan(0);
    expect(layout.height).toBeGreaterThan(0);
  });

  test('buildLayout dynamically spaces multi-key leaves without mutating tree nodes', () => {
    const l1 = createLeafNode([1, 2, 3]);
    const l2 = createLeafNode([4, 5, 6]);
    const root = createInternalNode([4], [l1, l2]);
    const layout = buildLayout(root);
    const leafNodes = layout.levels[1].nodes;
    // Both nodes have 3 keys (~254rpx wide), so centers must be >= 250rpx apart and left margin > 100
    expect(leafNodes[0].x).toBeGreaterThan(100);
    expect(leafNodes[1].x - leafNodes[0].x).toBeGreaterThan(250);
    // Live tree nodes are not mutated with _layoutX/_layoutY
    expect(l1._layoutX).toBeUndefined();
    expect(root._layoutX).toBeUndefined();
  });

  test('31-key leaf (m=32) fits inside canvas bounds with >= 40rpx left/right padding', () => {
    const keys = [];
    for (let i = 1; i <= 31; i++) keys.push(i);
    const leaf = createLeafNode(keys);
    const layout = buildLayout(leaf);
    const node = layout.levels[0].nodes[0];
    expect(node.w).toBeGreaterThanOrEqual(31 * 74 + 30 * 4 + 32);
    expect(node.x - node.w / 2).toBeGreaterThanOrEqual(CANVAS_PAD_X);
    expect(node.x + node.w / 2).toBeLessThanOrEqual(layout.width - CANVAS_PAD_X);
    expect(node.x + node.w / 2).toBeLessThanOrEqual(layout.width);
  });

  test('adjacent 16-key and 31-key leaves have zero overlap and preserve SIBLING_GAP', () => {
    [16, 31].forEach((count) => {
      const leftKeys = [];
      const rightKeys = [];
      for (let i = 1; i <= count; i++) {
        leftKeys.push(i);
        rightKeys.push(count + i);
      }
      const l1 = createLeafNode(leftKeys);
      const l2 = createLeafNode(rightKeys);
      l1.next = l2;
      l2.prev = l1;
      const root = createInternalNode([rightKeys[0]], [l1, l2]);
      const layout = buildLayout(root);
      const leafNodes = layout.levels[1].nodes;
      const rightEdge1 = leafNodes[0].x + leafNodes[0].w / 2;
      const leftEdge2 = leafNodes[1].x - leafNodes[1].w / 2;
      expect(leafNodes[0].x - leafNodes[0].w / 2).toBeGreaterThanOrEqual(CANVAS_PAD_X);
      expect(rightEdge1 + SIBLING_GAP).toBeLessThanOrEqual(leftEdge2);
      expect(leafNodes[1].x + leafNodes[1].w / 2).toBeLessThanOrEqual(layout.width);
    });
  });

  test('6-digit keys do not overlap or clip at canvas edges', () => {
    const l1 = createLeafNode([100000, 200000, 300000]);
    const l2 = createLeafNode([400000, 500000, 600000]);
    l1.next = l2;
    l2.prev = l1;
    const root = createInternalNode([400000], [l1, l2]);
    const layout = buildLayout(root);
    const leafNodes = layout.levels[1].nodes;
    const singleDigitLeaf = buildLayout(createLeafNode([1, 2, 3])).levels[0].nodes[0];
    // 6-digit leaf must estimate wider than 1-digit leaf of same key count
    expect(leafNodes[0].w).toBeGreaterThan(singleDigitLeaf.w);
    expect(leafNodes[0].x - leafNodes[0].w / 2).toBeGreaterThanOrEqual(CANVAS_PAD_X);
    expect(leafNodes[0].x + leafNodes[0].w / 2 + SIBLING_GAP).toBeLessThanOrEqual(
      leafNodes[1].x - leafNodes[1].w / 2
    );
    expect(leafNodes[1].x + leafNodes[1].w / 2).toBeLessThanOrEqual(layout.width);
  });

  test('wide internal root over narrow children normalizes left edge to >= CANVAS_PAD_X', () => {
    const l1 = createLeafNode([1]);
    const l2 = createLeafNode([2]);
    const root = createInternalNode([9007199254740991], [l1, l2]);
    const layout = buildLayout(root);
    const rootNode = layout.levels[0].nodes[0];
    const leafNodes = layout.levels[1].nodes;
    expect(rootNode.x - rootNode.w / 2).toBeGreaterThanOrEqual(CANVAS_PAD_X);
    expect(rootNode.x + rootNode.w / 2).toBeLessThanOrEqual(layout.width);
    expect(leafNodes[0].x - leafNodes[0].w / 2).toBeGreaterThanOrEqual(CANVAS_PAD_X);
    // Edges stay aligned with normalized node centers
    expect(layout.edges[0].x1).toBe(rootNode.x);
    expect(layout.edges[0].x2).toBe(leafNodes[0].x);
    expect(layout.edges[1].x1).toBe(rootNode.x);
    expect(layout.edges[1].x2).toBe(leafNodes[1].x);
  });
});
