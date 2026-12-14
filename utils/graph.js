/**
 * 图搜索纯函数模块
 *
 * 提供 BFS/DFS 搜索和预设图结构，
 * 每个搜索返回步骤数组用于可视化回放。
 */

// ======================== 预设图结构 ========================

/**
 * 创建预设图结构
 * @param {string} type - 图类型：'simple'|'tree'|'cycle'
 * @returns {object} 图对象 { nodes, edges, adjList }
 */
function createSampleGraph(type) {
  if (type === 'simple') {
    return _buildGraph(
      ['A', 'B', 'C', 'D', 'E'],
      [['A','B'], ['A','C'], ['B','D'], ['C','D'], ['D','E']]
    );
  } else if (type === 'tree') {
    return _buildGraph(
      ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
      [['A','B'], ['A','C'], ['B','D'], ['B','E'], ['C','F'], ['C','G']]
    );
  } else if (type === 'cycle') {
    return _buildGraph(
      ['A', 'B', 'C', 'D', 'E'],
      [['A','B'], ['B','C'], ['C','D'], ['D','E'], ['E','A'], ['A','D']]
    );
  }
  return _buildGraph(['A'], []);
}

/**
 * 从节点 ID 列表和边列表构建完整图对象
 * 节点自动布局为圆形排列
 */
function _buildGraph(nodeIds, edgePairs) {
  const NODE_RADIUS = 150;
  const CENTER_X = 200;
  const CENTER_Y = 180;
  const nodes = [];
  const adjList = {};

  for (let i = 0; i < nodeIds.length; i++) {
    const angle = (2 * Math.PI * i / nodeIds.length) - Math.PI / 2;
    nodes.push({
      id: nodeIds[i],
      x: CENTER_X + NODE_RADIUS * Math.cos(angle),
      y: CENTER_Y + NODE_RADIUS * Math.sin(angle),
      state: 'normal',
      visitOrder: 0
    });
    adjList[nodeIds[i]] = [];
  }

  const edges = [];
  for (let j = 0; j < edgePairs.length; j++) {
    const from = edgePairs[j][0];
    const to = edgePairs[j][1];
    edges.push({ from: from, to: to, state: 'normal' });
    adjList[from].push(to);
    adjList[to].push(from);
  }

  return { nodes: nodes, edges: edges, adjList: adjList };
}

// ======================== 辅助函数 ========================

/**
 * 深拷贝图（用于步骤快照）
 */
function cloneGraph(graph) {
  const nodes = [];
  for (let i = 0; i < graph.nodes.length; i++) {
    const n = graph.nodes[i];
    nodes.push({ id: n.id, x: n.x, y: n.y, state: n.state, visitOrder: n.visitOrder });
  }
  const edges = [];
  for (let j = 0; j < graph.edges.length; j++) {
    const e = graph.edges[j];
    edges.push({ from: e.from, to: e.to, state: e.state });
  }
  const adjList = {};
  for (const key in graph.adjList) {
    adjList[key] = graph.adjList[key].slice();
  }
  return { nodes: nodes, edges: edges, adjList: adjList };
}

/**
 * 将访问状态应用到图快照（每个节点保留各自的访问序号）
 */
function _applyVisitState(graph, visitOrderMap, currentNode) {
  const snapshot = cloneGraph(graph);
  for (let i = 0; i < snapshot.nodes.length; i++) {
    const n = snapshot.nodes[i];
    if (visitOrderMap[n.id]) {
      n.state = 'visited';
      n.visitOrder = visitOrderMap[n.id];
    }
    if (n.id === currentNode) {
      n.state = 'current';
    }
  }
  for (let j = 0; j < snapshot.edges.length; j++) {
    const e = snapshot.edges[j];
    if (visitOrderMap[e.from] && visitOrderMap[e.to]) {
      e.state = 'visited';
    }
  }
  return snapshot;
}

// ======================== BFS ========================

/**
 * 广度优先搜索
 * @param {object} graph - 图对象
 * @param {string} startNode - 起始节点 ID
 * @returns {Array} 操作步骤
 */
function bfs(graph, startNode) {
  const steps = [];
  const visitOrderMap = {};
  const visitedOrder = [];
  const discovered = {};
  const queue = [];
  let visitOrder = 0;

  discovered[startNode] = true;
  queue.push(startNode);
  steps.push({
    type: 'enqueue',
    node: startNode,
    queue: queue.slice(),
    visited: [],
    description: '将起始节点 ' + startNode + ' 加入队列',
    graphSnapshot: cloneGraph(graph)
  });

  while (queue.length > 0) {
    const current = queue.shift();

    if (visitOrderMap[current]) continue;
    visitOrder++;
    visitOrderMap[current] = visitOrder;
    visitedOrder.push(current);

    steps.push({
      type: 'visit',
      node: current,
      visitOrder: visitOrder,
      queue: queue.slice(),
      visited: visitedOrder.slice(),
      description: '访问节点 ' + current + '（第 ' + visitOrder + ' 个）',
      graphSnapshot: _applyVisitState(graph, visitOrderMap, current)
    });

    const neighbors = graph.adjList[current] || [];
    const newNeighbors = [];
    for (let i = 0; i < neighbors.length; i++) {
      if (!discovered[neighbors[i]]) {
        discovered[neighbors[i]] = true;
        queue.push(neighbors[i]);
        newNeighbors.push(neighbors[i]);
      }
    }

    if (newNeighbors.length > 0) {
      steps.push({
        type: 'enqueue-neighbors',
        node: current,
        neighbors: newNeighbors,
        queue: queue.slice(),
        visited: visitedOrder.slice(),
        description: '将 ' + current + ' 的邻居 ' + newNeighbors.join('、') + ' 加入队列',
        graphSnapshot: _applyVisitState(graph, visitOrderMap, current)
      });
    }
  }

  steps.push({
    type: 'done',
    visited: visitedOrder.slice(),
    description: 'BFS 遍历完成，共访问 ' + visitOrder + ' 个节点',
    graphSnapshot: _applyVisitState(graph, visitOrderMap, null)
  });

  return steps;
}

// ======================== DFS ========================

/**
 * 深度优先搜索
 * @param {object} graph - 图对象
 * @param {string} startNode - 起始节点 ID
 * @returns {Array} 操作步骤
 */
function dfs(graph, startNode) {
  const steps = [];
  const visitOrderMap = {};
  const visitedOrder = [];
  const visitOrder = { val: 0 };
  const stack = [];

  stack.push(startNode);
  steps.push({
    type: 'push',
    node: startNode,
    stack: stack.slice(),
    visited: [],
    description: '将起始节点 ' + startNode + ' 压入栈',
    graphSnapshot: cloneGraph(graph)
  });

  _dfsRecursive(graph, startNode, visitOrderMap, visitedOrder, steps, stack, visitOrder);

  steps.push({
    type: 'done',
    visited: visitedOrder.slice(),
    description: 'DFS 遍历完成，共访问 ' + visitOrder.val + ' 个节点',
    graphSnapshot: _applyVisitState(graph, visitOrderMap, null)
  });

  return steps;
}

function _dfsRecursive(graph, node, visitOrderMap, visitedOrder, steps, stack, visitOrder) {
  if (visitOrderMap[node]) return;

  visitOrder.val++;
  visitOrderMap[node] = visitOrder.val;
  visitedOrder.push(node);

  steps.push({
    type: 'visit',
    node: node,
    visitOrder: visitOrder.val,
    stack: stack.slice(),
    visited: visitedOrder.slice(),
    description: '访问节点 ' + node + '（第 ' + visitOrder.val + ' 个）',
    graphSnapshot: _applyVisitState(graph, visitOrderMap, node)
  });

  const neighbors = graph.adjList[node] || [];
  for (let i = 0; i < neighbors.length; i++) {
    const neighbor = neighbors[i];
    if (!visitOrderMap[neighbor]) {
      stack.push(neighbor);
      steps.push({
        type: 'explore',
        from: node,
        to: neighbor,
        stack: stack.slice(),
        visited: visitedOrder.slice(),
        description: '从 ' + node + ' 探索到 ' + neighbor,
        graphSnapshot: _applyVisitState(graph, visitOrderMap, node)
      });

      _dfsRecursive(graph, neighbor, visitOrderMap, visitedOrder, steps, stack, visitOrder);

      stack.pop();
      steps.push({
        type: 'backtrack',
        from: neighbor,
        to: node,
        stack: stack.slice(),
        visited: visitedOrder.slice(),
        description: '从 ' + neighbor + ' 回溯到 ' + node,
        graphSnapshot: _applyVisitState(graph, visitOrderMap, node)
      });
    }
  }
}

// ======================== 导出 ========================

module.exports = {
  createSampleGraph: createSampleGraph,
  bfs: bfs,
  dfs: dfs,
  cloneGraph: cloneGraph
};
