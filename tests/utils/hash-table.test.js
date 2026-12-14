const {
  createHashTable,
  hash,
  htInsert,
  htSearch,
  loadFactor,
  collisionCount,
  cloneTable
} = require('../../utils/hash-table');

describe('hash', () => {
  test('同一 key 返回一致结果', () => {
    expect(hash('apple', 7)).toBe(hash('apple', 7));
  });

  test('不同 key 可能返回不同结果', () => {
    const h1 = hash('apple', 7);
    const h2 = hash('banana', 7);
    expect(h1).toBeGreaterThanOrEqual(0);
    expect(h1).toBeLessThan(7);
    expect(h2).toBeGreaterThanOrEqual(0);
    expect(h2).toBeLessThan(7);
  });

  test('返回值在 [0, tableSize) 范围内', () => {
    for (let i = 0; i < 20; i++) {
      const key = 'key' + i;
      const h = hash(key, 7);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(7);
    }
  });
});

describe('createHashTable', () => {
  test('创建空表', () => {
    const table = createHashTable(7);
    expect(table.size).toBe(7);
    expect(table.buckets.length).toBe(7);
    expect(table.count).toBe(0);
  });

  test('每个桶初始为空', () => {
    const table = createHashTable(5);
    for (let i = 0; i < 5; i++) {
      expect(table.buckets[i].entries).toEqual([]);
    }
  });
});

describe('htInsert', () => {
  test('不冲突时直接落入正确桶', () => {
    const table = createHashTable(7);
    const result = htInsert(table, 'apple', 3);
    const bucketIndex = hash('apple', 7);
    expect(result.table.buckets[bucketIndex].entries.length).toBe(1);
    expect(result.table.buckets[bucketIndex].entries[0].key).toBe('apple');
    expect(result.table.buckets[bucketIndex].entries[0].value).toBe(3);
  });

  test('冲突时链表变长', () => {
    const table = createHashTable(7);
    let key1 = null, key2 = null;
    for (let i = 0; i < 100; i++) {
      for (let j = i + 1; j < 100; j++) {
        if (hash('k' + i, 7) === hash('k' + j, 7)) {
          key1 = 'k' + i;
          key2 = 'k' + j;
          break;
        }
      }
      if (key1) break;
    }

    if (key1 && key2) {
      const result1 = htInsert(table, key1, 'v1');
      const result2 = htInsert(result1.table, key2, 'v2');
      const bucketIndex = hash(key1, 7);
      expect(result2.table.buckets[bucketIndex].entries.length).toBe(2);
    }
  });

  test('插入后 count 增加', () => {
    const table = createHashTable(7);
    const result = htInsert(table, 'apple', 3);
    expect(result.table.count).toBe(1);
  });

  test('步骤包含 hash-calc 类型且算式显示真实 ASCII 编码总和', () => {
    const table = createHashTable(7);
    const result = htInsert(table, 'cat', 3);
    const hashCalcStep = result.steps.find(function(s) { return s.type === 'hash-calc'; });
    expect(hashCalcStep).toBeDefined();
    expect(hashCalcStep.key).toBe('cat');
    // 'c'(99) + 'a'(97) + 't'(116) = 312, 312 % 7 = 4
    expect(hashCalcStep.description).toContain('312 % 7 = 4');
  });

  test('步骤包含 insert 类型', () => {
    const table = createHashTable(7);
    const result = htInsert(table, 'apple', 3);
    const insertStep = result.steps.find(function(s) { return s.type === 'insert'; });
    expect(insertStep).toBeDefined();
  });

  test('冲突时步骤包含 collision 类型', () => {
    const table = createHashTable(2);
    const r1 = htInsert(table, 'ab', 1);
    const r2 = htInsert(r1.table, 'ba', 2);
    const collisionStep = r2.steps.find(function(s) { return s.type === 'collision'; });
    expect(collisionStep).toBeDefined();
  });

  test('最后一步为 done', () => {
    const table = createHashTable(7);
    const result = htInsert(table, 'apple', 3);
    expect(result.steps[result.steps.length - 1].type).toBe('done');
  });
});

describe('htSearch', () => {
  test('查找存在的 key 返回 found', () => {
    const table = createHashTable(7);
    const inserted = htInsert(table, 'apple', 3);
    const result = htSearch(inserted.table, 'apple');
    expect(result.found).toBe(true);
    expect(result.value).toBe(3);
  });

  test('查找不存在的 key 返回 not-found', () => {
    const table = createHashTable(7);
    const result = htSearch(table, 'apple');
    expect(result.found).toBe(false);
  });

  test('步骤包含 hash-calc 和结果类型', () => {
    const table = createHashTable(7);
    const inserted = htInsert(table, 'apple', 3);
    const result = htSearch(inserted.table, 'apple');
    const types = result.steps.map(function(s) { return s.type; });
    expect(types).toContain('hash-calc');
    expect(types).toContain('found');
  });

  test('查找不存在的 key 步骤包含 not-found', () => {
    const table = createHashTable(7);
    const result = htSearch(table, 'xyz');
    const notFoundStep = result.steps.find(function(s) { return s.type === 'not-found'; });
    expect(notFoundStep).toBeDefined();
  });
});

describe('loadFactor', () => {
  test('空表负载因子为 0', () => {
    const table = createHashTable(7);
    expect(loadFactor(table)).toBe(0);
  });

  test('插入后负载因子正确', () => {
    const table = createHashTable(7);
    const r1 = htInsert(table, 'a', 1);
    expect(loadFactor(r1.table)).toBeCloseTo(1 / 7);
  });
});

describe('collisionCount', () => {
  test('无冲突时为 0', () => {
    const table = createHashTable(7);
    expect(collisionCount(table)).toBe(0);
  });
});

describe('cloneTable', () => {
  test('深拷贝产生独立副本', () => {
    const table = createHashTable(7);
    const inserted = htInsert(table, 'apple', 3);
    const cloned = cloneTable(inserted.table);
    cloned.buckets[0].entries = [];
    expect(inserted.table.buckets[0].entries.length).toBe(
      hash('apple', 7) === 0 ? 1 : 0
    );
  });
});
