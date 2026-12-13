#!/usr/bin/env node
/**
 * L1 MiniProgram Static Audit Gate
 * Deterministic, zero-token checks for WeChat MiniProgram invariants.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
const { TOOLS } = require(path.join(ROOT, 'utils/tool-data.js'));

const errors = [];
const warnings = [];

const err = (rule, file, msg) => errors.push({ rule, file, msg });
const warn = (rule, file, msg) => warnings.push({ rule, file, msg });

function rel(p) {
  return path.relative(ROOT, p);
}

function stripJsComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function walkFiles(dir, filterFn) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, filterFn));
    } else if (!filterFn || filterFn(full)) {
      out.push(full);
    }
  }
  return out;
}

function dirBytes(paths) {
  let total = 0;
  for (const p of paths) {
    const full = path.join(ROOT, p);
    if (!fs.existsSync(full)) continue;
    const stat = fs.statSync(full);
    if (stat.isFile()) {
      total += stat.size;
    } else {
      for (const f of walkFiles(full, (fp) => !/README(_EN)?\.md$|\.DS_Store$/.test(fp))) {
        total += fs.statSync(f).size;
      }
    }
  }
  return total;
}

// 1. Collect all registered pages from app.json
const mainPages = appJson.pages || [];
const subPages = (appJson.subPackages || []).flatMap((sp) =>
  (sp.pages || []).map((p) => `${sp.root}/${p}`)
);
const allRegisteredPages = [...mainPages, ...subPages];
const registeredSet = new Set(allRegisteredPages.map((p) => `/${p}`));

// 1a. Every registered page has 4 files
for (const p of allRegisteredPages) {
  for (const ext of ['.js', '.json', '.wxml', '.wxss']) {
    const full = path.join(ROOT, p + ext);
    if (!fs.existsSync(full)) {
      err('page-files', p + ext, 'app.json 已注册该页面，但缺少文件');
    }
  }
}

// 1b. Every tool in tool-data.js matches app.json and lives in package-tools/
for (const tool of TOOLS) {
  if (!tool.route) {
    err('tool-route', 'utils/tool-data.js', `工具 ${tool.id} 缺少 route`);
    continue;
  }
  if (!registeredSet.has(tool.route)) {
    err('tool-route', 'utils/tool-data.js', `工具 ${tool.id} 路由 ${tool.route} 未在 app.json 注册`);
  }
  if (!tool.route.startsWith('/package-tools/')) {
    err('subpackage-boundary', 'utils/tool-data.js', `教学工具 ${tool.id} 应位于 /package-tools/ 分包，当前为 ${tool.route}`);
  }
}

// 1c. No orphan directories in pages/ or package-tools/
for (const base of ['pages', 'package-tools']) {
  const dir = path.join(ROOT, base);
  if (!fs.existsSync(dir)) continue;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const expectedRoute = `/${base}/${entry.name}/${entry.name}`;
    if (!registeredSet.has(expectedRoute)) {
      err('orphan-page', `${base}/${entry.name}`, `目录存在但未在 app.json 注册 (${expectedRoute})`);
    }
  }
}

// 2. Package size budget (WeChat limit: 2MB per package)
const mainBytes = dirBytes([
  'app.js',
  'app.json',
  'app.wxss',
  'theme.json',
  'sitemap.json',
  'pages',
  'utils',
  'components',
  'styles'
]);
const subBytes = dirBytes(['package-tools']);
const LIMIT_WARN = 1.5 * 1024 * 1024;
const LIMIT_ERR = 1.9 * 1024 * 1024;

if (mainBytes > LIMIT_ERR) {
  err('pkg-size', 'pages/', `主包体积 ${(mainBytes / 1024).toFixed(0)} KB 逼近微信 2MB 上限`);
} else if (mainBytes > LIMIT_WARN) {
  warn('pkg-size', 'pages/', `主包体积 ${(mainBytes / 1024).toFixed(0)} KB 超过 1.5MB 警戒线`);
}
if (subBytes > LIMIT_ERR) {
  err('pkg-size', 'package-tools/', `分包体积 ${(subBytes / 1024).toFixed(0)} KB 逼近微信 2MB 上限`);
} else if (subBytes > LIMIT_WARN) {
  warn('pkg-size', 'package-tools/', `分包体积 ${(subBytes / 1024).toFixed(0)} KB 超过 1.5MB 警戒线`);
}

// 3, 4, 6. Per-page checks: timer cleanup, WXML handlers, navThemeBehavior
const EVENT_RE = /\b(?:bind|catch|mut-bind):?[a-zA-Z0-9_-]+\s*=\s*"([^"]+)"/g;

for (const p of allRegisteredPages) {
  const jsPath = path.join(ROOT, `${p}.js`);
  const wxmlPath = path.join(ROOT, `${p}.wxml`);
  if (!fs.existsSync(jsPath)) continue;

  const rawJs = fs.readFileSync(jsPath, 'utf8');
  const code = stripJsComments(rawJs);

  // 3. Timer cleanup
  if (/\b(?:setInterval|setTimeout)\s*\(/.test(code) && !/\bonUnload\s*(?:\(|:\s*function)/.test(code)) {
    err('timer-leak', rel(jsPath), '使用了 setInterval/setTimeout 但未定义 onUnload 清理定时器');
  }

  // 4. navThemeBehavior check
  if (!code.includes('navThemeBehavior')) {
    err('nav-theme', rel(jsPath), '页面未挂载 navThemeBehavior（深色模式导航栏兜底）');
  }

  // 5. WXML handler existence check
  if (fs.existsSync(wxmlPath)) {
    const wxml = fs.readFileSync(wxmlPath, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const checked = new Set();
    let match;
    while ((match = EVENT_RE.exec(wxml)) !== null) {
      const handler = match[1].trim();
      if (!handler || handler.includes('{{') || checked.has(handler)) continue;
      checked.add(handler);
      const defRe = new RegExp(`\\b${handler}\\s*(?:\\(|:\\s*(?:async\\s+)?function|:\\s*\\()`);
      if (!defRe.test(code)) {
        err('wxml-handler', rel(wxmlPath), `事件绑定 "${handler}" 在 ${path.basename(jsPath)} 中未找到对应方法`);
      }
    }
  }
}

// 3b. Component timer cleanup check
for (const compJs of walkFiles(path.join(ROOT, 'components'), (f) => f.endsWith('.js'))) {
  const code = stripJsComments(fs.readFileSync(compJs, 'utf8'));
  if (/\b(?:setInterval|setTimeout)\s*\(/.test(code) && !/\bdetached\s*(?:\(|:\s*function)/.test(code)) {
    err('timer-leak', rel(compJs), '组件使用了定时器但未定义 detached 清理');
  }
}

// 6. Relative require() path validation across runtime JS
const runtimeJsFiles = [
  path.join(ROOT, 'app.js'),
  ...walkFiles(path.join(ROOT, 'pages'), (f) => f.endsWith('.js')),
  ...walkFiles(path.join(ROOT, 'package-tools'), (f) => f.endsWith('.js')),
  ...walkFiles(path.join(ROOT, 'components'), (f) => f.endsWith('.js')),
  ...walkFiles(path.join(ROOT, 'utils'), (f) => f.endsWith('.js'))
].filter((f) => fs.existsSync(f));

const REQUIRE_RE = /\brequire\(\s*['"](\.[^'"]+)['"]\s*\)/g;
for (const jf of runtimeJsFiles) {
  const code = stripJsComments(fs.readFileSync(jf, 'utf8'));
  let m;
  while ((m = REQUIRE_RE.exec(code)) !== null) {
    const target = m[1];
    const base = path.resolve(path.dirname(jf), target);
    const exists =
      fs.existsSync(base) ||
      fs.existsSync(`${base}.js`) ||
      fs.existsSync(`${base}.json`) ||
      fs.existsSync(path.join(base, 'index.js'));
    if (!exists) {
      err('broken-require', rel(jf), `require('${target}') 目标模块不存在`);
    }
  }
}

// 7. WXSS @import path validation
const wxssFiles = [
  path.join(ROOT, 'app.wxss'),
  ...walkFiles(path.join(ROOT, 'pages'), (f) => f.endsWith('.wxss')),
  ...walkFiles(path.join(ROOT, 'package-tools'), (f) => f.endsWith('.wxss')),
  ...walkFiles(path.join(ROOT, 'components'), (f) => f.endsWith('.wxss')),
  ...walkFiles(path.join(ROOT, 'styles'), (f) => f.endsWith('.wxss'))
].filter((f) => fs.existsSync(f));

const IMPORT_RE = /@import\s+['"]([^'"]+)['"]\s*;/g;
for (const wf of wxssFiles) {
  const css = fs.readFileSync(wf, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  let m;
  while ((m = IMPORT_RE.exec(css)) !== null) {
    const target = m[1];
    const resolved = target.startsWith('/')
      ? path.join(ROOT, target.slice(1))
      : path.resolve(path.dirname(wf), target);
    if (!fs.existsSync(resolved)) {
      err('wxss-import', rel(wf), `@import "${target}" 目标文件不存在`);
    }
  }
}

// 7. Report summary
console.log('=== MiniProgram Static Audit ===');
console.log(
  `Pages: ${mainPages.length} main + ${subPages.length} subpackage (${TOOLS.length} CS tools)`
);
console.log(
  `Size:  main ${(mainBytes / 1024).toFixed(0)} KB / 2048 KB | package-tools ${(subBytes / 1024).toFixed(0)} KB / 2048 KB`
);

if (warnings.length > 0) {
  console.log(`\nWarnings (${warnings.length}):`);
  for (const w of warnings) {
    console.log(`  [WARN][${w.rule}] ${w.file}: ${w.msg}`);
  }
}

if (errors.length > 0) {
  console.log(`\nErrors (${errors.length}):`);
  for (const e of errors) {
    console.log(`  [ERR][${e.rule}] ${e.file}: ${e.msg}`);
  }
  process.exit(1);
}

console.log('\nPASS: 0 errors.');
