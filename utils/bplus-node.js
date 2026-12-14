/**
 * B+ tree node data structures + layout algorithm.
 *
 * Node types:
 * - LeafNode: { type: 'leaf', keys, next, prev }
 * - InternalNode: { type: 'internal', keys, children }  // children.length = keys.length + 1
 */

const NODE_H_GAP = 90;
const NODE_V_GAP = 120;
const NODE_HEIGHT = 64;
const KEY_CELL_W = 74;
const KEY_GAP = 4;
const NODE_PAD_W = 32;
const SIBLING_GAP = 32;
const CANVAS_PAD_X = 40;

function createLeafNode(keys, next, prev) {
  keys = keys || [];
  next = next === undefined ? null : next;
  prev = prev === undefined ? null : prev;
  return {
    type: 'leaf',
    keys: keys.slice().sort(function(a, b) { return a - b; }),
    next: next,
    prev: prev
  };
}

function createInternalNode(keys, children) {
  keys = keys || [];
  children = children || [];
  if (children.length !== keys.length + 1) {
    throw new Error('InternalNode: children.length must equal keys.length + 1');
  }
  return {
    type: 'internal',
    keys: keys.slice(),
    children: children.slice()
  };
}

function isLeaf(node) {
  return node !== null && node !== undefined && node.type === 'leaf';
}

function isInternal(node) {
  return node !== null && node !== undefined && node.type === 'internal';
}

function leafCount(root) {
  if (!root) return 0;
  if (isLeaf(root)) return 1;
  let count = 0;
  for (let i = 0; i < root.children.length; i++) {
    count += leafCount(root.children[i]);
  }
  return count;
}

function _estimateNodeWidth(node) {
  const keys = (node && Array.isArray(node.keys)) ? node.keys : [];
  if (keys.length === 0) {
    return Math.max(NODE_H_GAP, KEY_CELL_W + NODE_PAD_W);
  }
  let keysW = 0;
  for (let i = 0; i < keys.length; i++) {
    const keyW = Math.max(KEY_CELL_W, String(keys[i]).length * 14 + 28);
    keysW += keyW;
  }
  const gapsW = Math.max(0, keys.length - 1) * KEY_GAP;
  return Math.max(NODE_H_GAP, keysW + gapsW + NODE_PAD_W);
}

/**
 * Compute positions of all nodes for WXML rendering without mutating live tree nodes.
 * @param {object|null} root
 * @returns {{ levels, edges, leaves, width, height }}
 */
function buildLayout(root) {
  if (!root) return { levels: [], edges: [], leaves: [], width: 0, height: 0 };

  const levels = [];
  const edges = [];
  const leaves = [];
  const coords = new Map();

  // Pass 1: collect leaves left-to-right via in-order traversal
  function collectLeavesInOrder(node) {
    if (isLeaf(node)) {
      leaves.push(node);
      return;
    }
    if (isInternal(node)) {
      for (let i = 0; i < node.children.length; i++) {
        collectLeavesInOrder(node.children[i]);
      }
    }
  }
  collectLeavesInOrder(root);

  // Assign non-overlapping x centers to leaves using actual estimated widths
  let cursorX = CANVAS_PAD_X;
  leaves.forEach(function(leaf) {
    const w = _estimateNodeWidth(leaf);
    const centerX = cursorX + w / 2;
    const y = depthOf(root, leaf) * NODE_V_GAP;
    coords.set(leaf, { x: centerX, y: y, w: w });
    cursorX += w + SIBLING_GAP;
  });

  // Assign x to internal nodes: center over children, y = child y - NODE_V_GAP
  function assignInternalX(node) {
    if (isLeaf(node)) return;
    for (let i = 0; i < node.children.length; i++) {
      assignInternalX(node.children[i]);
    }
    let sum = 0;
    for (let i = 0; i < node.children.length; i++) {
      sum += coords.get(node.children[i]).x;
    }
    const firstChildCoord = coords.get(node.children[0]);
    const w = _estimateNodeWidth(node);
    coords.set(node, {
      x: Math.round(sum / node.children.length),
      y: firstChildCoord.y - NODE_V_GAP,
      w: w
    });
  }
  assignInternalX(root);

  // Pass 2: cluster by y into levels and prevent sibling overlap on same level
  const byY = new Map();
  function collect(node) {
    if (!node) return;
    const c = coords.get(node);
    if (!byY.has(c.y)) byY.set(c.y, []);
    byY.get(c.y).push(node);
    if (isInternal(node)) {
      for (let i = 0; i < node.children.length; i++) collect(node.children[i]);
    }
  }
  collect(root);

  const sortedYs = Array.from(byY.keys()).sort(function(a, b) { return a - b; });
  const orderedLevels = sortedYs.map(function(y) {
    const nodesAtLevel = byY.get(y).slice().sort(function(a, b) {
      return coords.get(a).x - coords.get(b).x;
    });
    // Ensure sibling nodes on the same level do not overlap
    for (let i = 1; i < nodesAtLevel.length; i++) {
      const prev = coords.get(nodesAtLevel[i - 1]);
      const curr = coords.get(nodesAtLevel[i]);
      const minCenter = Math.ceil(prev.x + prev.w / 2 + SIBLING_GAP + curr.w / 2);
      if (curr.x < minCenter) {
        curr.x = minCenter;
      }
    }
    return { y: y, nodes: nodesAtLevel };
  });

  // Normalize x so leftmost node edge is always >= CANVAS_PAD_X
  let minLeft = Infinity;
  coords.forEach(function(c) {
    const left = c.x - c.w / 2;
    if (left < minLeft) minLeft = left;
  });
  if (minLeft < CANVAS_PAD_X) {
    const shiftX = Math.ceil(CANVAS_PAD_X - minLeft);
    coords.forEach(function(c) {
      c.x += shiftX;
    });
  }

  let nodeIdCounter = 0;
  let maxRight = 0;
  let maxY = 0;

  orderedLevels.forEach(function(entry) {
    const levelNodes = entry.nodes.map(function(n) {
      const c = coords.get(n);
      const x = Math.round(c.x);
      if (x + c.w / 2 > maxRight) maxRight = x + c.w / 2;
      if (c.y > maxY) maxY = c.y;
      return {
        id: 'n' + (nodeIdCounter++),
        keys: n.keys.slice(),
        x: x,
        w: c.w,
        type: n.type,
        ref: n
      };
    });
    levels.push({ y: entry.y, nodes: levelNodes });
  });

  // Pass 3: compute edges from parent bottom center to child top center
  function buildEdges(node) {
    if (!isInternal(node)) return;
    const pCoord = coords.get(node);
    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i];
      const cCoord = coords.get(child);
      if (pCoord && cCoord) {
        edges.push({
          x1: Math.round(pCoord.x),
          y1: Math.round(pCoord.y + NODE_HEIGHT),
          x2: Math.round(cCoord.x),
          y2: Math.round(cCoord.y)
        });
      }
      buildEdges(child);
    }
  }
  buildEdges(root);

  const width = levels.length > 0 ? Math.ceil(maxRight + CANVAS_PAD_X) : 0;
  const height = levels.length > 0 ? Math.round(maxY + NODE_HEIGHT + 40) : 0;

  return { levels: levels, edges: edges, leaves: leaves, width: width, height: height };
}

function depthOf(root, target) {
  return _depthOf(root, target, 0);
}

function _depthOf(node, target, d) {
  if (node === target) return d;
  if (isInternal(node)) {
    for (let i = 0; i < node.children.length; i++) {
      const found = _depthOf(node.children[i], target, d + 1);
      if (found >= 0) return found;
    }
  }
  return -1;
}

module.exports = {
  createLeafNode: createLeafNode,
  createInternalNode: createInternalNode,
  isLeaf: isLeaf,
  isInternal: isInternal,
  leafCount: leafCount,
  buildLayout: buildLayout,
  NODE_H_GAP: NODE_H_GAP,
  NODE_V_GAP: NODE_V_GAP,
  KEY_CELL_W: KEY_CELL_W,
  KEY_GAP: KEY_GAP,
  NODE_PAD_W: NODE_PAD_W,
  SIBLING_GAP: SIBLING_GAP,
  CANVAS_PAD_X: CANVAS_PAD_X
};
