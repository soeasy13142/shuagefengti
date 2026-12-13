#!/usr/bin/env node
/**
 * L3 Review Shard Generator
 * Splits the 35-page / 25-tool codebase into 6 cohesive domain shards for
 * parallel AI review, or produces a focused diff-only review packet.
 *
 * Usage:
 *   node scripts/review-shards.mjs               # Human-readable shard summary
 *   node scripts/review-shards.mjs --json        # Full JSON payload for workflows/subagents
 *   node scripts/review-shards.mjs --shard os    # Inspect one shard's files & rubric
 *   node scripts/review-shards.mjs --diff master # Diff-scoped review packet against git ref
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const { TOOLS, TOOL_CATEGORIES } = require(path.join(ROOT, 'utils/tool-registry.js'));
const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));

const RUBRICS = {
  core: '存储级联一致性、Markdown 解析边界、练习/考试状态与交卷保存、首页/驾驶舱聚合逻辑',
  network: 'CIDR/子网边界(/0,/31,/32)、MTU 8字节对齐与分片重组、TCP/TLS/DNS/HTTP/NAT 状态与报文正确性',
  os: 'CPU/磁盘调度指标与边界、分页置换帧状态、银行家安全序列与死锁环检测、信号量 P/V 竞态',
  crypto: '标准测试向量一致(AES/SHA-256/RSA/DH)、模逆/质数/大数边界、经典密码非字母与空密钥处理',
  algo: '步骤回放数据不可变性、B+ 树分裂/合并阶数边界、BST/图遍历防环与高频 setData 性能',
  compiler: 'Thompson/子集构造 ε-闭包收敛、左递归检测与 FIRST/FOLLOW 固定点、词法最长匹配与 AST 求值'
};

function countLines(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return 0;
  return fs.readFileSync(full, 'utf8').split('\n').length;
}

function collectRequiredUtils(jsRelPath) {
  const full = path.join(ROOT, jsRelPath);
  if (!fs.existsSync(full)) return [];
  const src = fs.readFileSync(full, 'utf8');
  const found = [];
  const re = /require\(['"]([^'"]*utils\/([^'"]+))['"]\)/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const utilName = m[2].endsWith('.js') ? m[2] : `${m[2]}.js`;
    const utilRel = `utils/${utilName}`;
    if (fs.existsSync(path.join(ROOT, utilRel))) {
      found.push(utilRel);
    }
  }
  return found;
}

function pageFiles(routeNoSlash) {
  return ['.js', '.wxml', '.wxss', '.json']
    .map((ext) => routeNoSlash + ext)
    .filter((f) => fs.existsSync(path.join(ROOT, f)));
}

function buildShards() {
  const shards = [];

  // Core shard: main package pages + core utils
  const coreFiles = new Set(['app.js', 'app.json', 'app.wxss', 'styles/tokens.wxss', 'styles/tools-shared.wxss']);
  for (const p of appJson.pages || []) {
    for (const f of pageFiles(p)) coreFiles.add(f);
    for (const u of collectRequiredUtils(`${p}.js`)) coreFiles.add(u);
  }
  const coreList = [...coreFiles].sort();
  shards.push({
    id: 'core',
    name: '刷题核心 & 导航',
    tools: (appJson.pages || []).map((p) => path.basename(p)),
    rubric: RUBRICS.core,
    files: coreList,
    loc: coreList.reduce((acc, f) => acc + countLines(f), 0)
  });

  // 5 CS domain shards from tool-registry
  for (const cat of TOOL_CATEGORIES) {
    const catTools = TOOLS.filter((t) => t.category === cat.id);
    const files = new Set();
    for (const t of catTools) {
      const route = t.route.replace(/^\//, '');
      for (const f of pageFiles(route)) files.add(f);
      for (const u of collectRequiredUtils(`${route}.js`)) {
        files.add(u);
        const testRel = `tests/utils/${path.basename(u, '.js')}.test.js`;
        if (fs.existsSync(path.join(ROOT, testRel))) files.add(testRel);
      }
    }
    const fileList = [...files].sort();
    shards.push({
      id: cat.id,
      name: cat.name,
      tools: catTools.map((t) => t.id),
      rubric: RUBRICS[cat.id] || '',
      files: fileList,
      loc: fileList.reduce((acc, f) => acc + countLines(f), 0)
    });
  }

  return shards;
}

function buildDiffPacket(ref, shards) {
  const diffOut = execFileSync('git', ['diff', '--name-only', `${ref}...HEAD`], {
    cwd: ROOT,
    encoding: 'utf8'
  });
  const dirtyOut = execFileSync('git', ['status', '--porcelain'], {
    cwd: ROOT,
    encoding: 'utf8'
  });
  const changed = new Set(
    [
      ...diffOut.split('\n').filter(Boolean),
      ...dirtyOut
        .split('\n')
        .filter(Boolean)
        .map((line) => line.slice(3).trim().split(' -> ').pop())
    ].filter((f) => fs.existsSync(path.join(ROOT, f)))
  );

  const affectedShards = shards
    .filter((s) => s.files.some((f) => changed.has(f)))
    .map((s) => ({ id: s.id, name: s.name, rubric: s.rubric }));

  return {
    baseRef: ref,
    changedFiles: [...changed].sort(),
    affectedShards
  };
}

// CLI
const args = process.argv.slice(2);
const asJson = args.includes('--json');
const shardIdx = args.indexOf('--shard');
const diffIdx = args.indexOf('--diff');
const shards = buildShards();

if (diffIdx !== -1) {
  const ref = args[diffIdx + 1] || 'master';
  const packet = buildDiffPacket(ref, shards);
  if (asJson) {
    console.log(JSON.stringify(packet, null, 2));
  } else {
    console.log(`Diff Review Packet (vs ${packet.baseRef}): ${packet.changedFiles.length} changed files`);
    for (const s of packet.affectedShards) {
      console.log(`  Shard [${s.id}] ${s.name}: ${s.rubric}`);
    }
    for (const f of packet.changedFiles) {
      console.log(`  - ${f}`);
    }
  }
  process.exit(0);
}

if (shardIdx !== -1) {
  const target = shards.find((s) => s.id === args[shardIdx + 1]);
  if (!target) {
    console.error(`Unknown shard "${args[shardIdx + 1]}". Available: ${shards.map((s) => s.id).join(', ')}`);
    process.exit(1);
  }
  if (asJson) {
    console.log(JSON.stringify(target, null, 2));
  } else {
    console.log(`[${target.id}] ${target.name} (${target.tools.length} items, ${target.files.length} files, ${target.loc} LOC)`);
    console.log(`Rubric: ${target.rubric}`);
    for (const f of target.files) console.log(`  - ${f}`);
  }
  process.exit(0);
}

if (asJson) {
  console.log(JSON.stringify(shards, null, 2));
} else {
  console.log('=== Review Shards (6 Domains) ===');
  for (const s of shards) {
    console.log(
      `  ${s.id.padEnd(9)} | ${String(s.tools.length).padStart(2)} 项 | ${String(s.files.length).padStart(2)} 文件 | ${String(s.loc).padStart(5)} 行 | ${s.name}`
    );
  }
  console.log('\nTips: --shard <id> | --diff <ref> | --json');
}
