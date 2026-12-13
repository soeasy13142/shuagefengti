/**
 * MiniProgram Structural Contract Tests
 *
 * Deterministic static checks run automatically with `npm test`:
 * - app.json / utils/tool-data.js / filesystem alignment & subpackage boundary
 * - WeChat 2MB package size budget (main package & package-tools)
 * - navThemeBehavior presence on every page
 * - timer cleanup lifecycle (onUnload / detached)
 * - WXML static event handler bindings
 * - relative require() & WXSS @import resolution
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
const { TOOLS } = require('../utils/tool-data');

const mainPages = appJson.pages || [];
const subPages = (appJson.subPackages || []).flatMap((sp) =>
  (sp.pages || []).map((p) => `${sp.root}/${p}`)
);
const allPages = [...mainPages, ...subPages];
const registeredRoutes = new Set(allPages.map((p) => `/${p}`));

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

function dirBytes(relPaths) {
  let total = 0;
  for (const p of relPaths) {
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

describe('MiniProgram structural contracts', () => {
  test('every page registered in app.json has all 4 files (.js/.json/.wxml/.wxss)', () => {
    const missing = [];
    for (const p of allPages) {
      for (const ext of ['.js', '.json', '.wxml', '.wxss']) {
        if (!fs.existsSync(path.join(ROOT, p + ext))) {
          missing.push(p + ext);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  test('every tool in tool-data.js is registered in app.json under /package-tools/', () => {
    const issues = [];
    for (const tool of TOOLS) {
      if (!tool.route || !registeredRoutes.has(tool.route)) {
        issues.push(`${tool.id}: route "${tool.route}" not in app.json`);
      } else if (!tool.route.startsWith('/package-tools/')) {
        issues.push(`${tool.id}: must live in /package-tools/, got "${tool.route}"`);
      }
    }
    expect(issues).toEqual([]);
  });

  test('no orphan page directories exist in pages/ or package-tools/', () => {
    const orphans = [];
    for (const base of ['pages', 'package-tools']) {
      const dir = path.join(ROOT, base);
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const route = `/${base}/${entry.name}/${entry.name}`;
        if (!registeredRoutes.has(route)) orphans.push(route);
      }
    }
    expect(orphans).toEqual([]);
  });

  test('main package and package-tools stay under WeChat 2MB limit (1.9MB hard cap)', () => {
    const HARD_CAP = 1.9 * 1024 * 1024;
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
    expect(mainBytes).toBeLessThan(HARD_CAP);
    expect(subBytes).toBeLessThan(HARD_CAP);
  });

  test('every page mounts navThemeBehavior for dark mode navigation bar fallback', () => {
    const missing = allPages.filter((p) => {
      const code = stripJsComments(fs.readFileSync(path.join(ROOT, `${p}.js`), 'utf8'));
      return !code.includes('navThemeBehavior');
    });
    expect(missing).toEqual([]);
  });

  test('pages and components using timers define onUnload / detached cleanup', () => {
    const leaks = [];
    for (const p of allPages) {
      const code = stripJsComments(fs.readFileSync(path.join(ROOT, `${p}.js`), 'utf8'));
      if (/\b(?:setInterval|setTimeout)\s*\(/.test(code) && !/\bonUnload\s*(?:\(|:\s*function)/.test(code)) {
        leaks.push(`${p}.js (missing onUnload)`);
      }
    }
    for (const compJs of walkFiles(path.join(ROOT, 'components'), (f) => f.endsWith('.js'))) {
      const code = stripJsComments(fs.readFileSync(compJs, 'utf8'));
      if (/\b(?:setInterval|setTimeout)\s*\(/.test(code) && !/\bdetached\s*(?:\(|:\s*function)/.test(code)) {
        leaks.push(`${path.relative(ROOT, compJs)} (missing detached)`);
      }
    }
    expect(leaks).toEqual([]);
  });

  test('WXML static event bindings exist as methods in sibling JS', () => {
    const EVENT_RE = /\b(?:bind|catch|mut-bind):?[a-zA-Z0-9_-]+\s*=\s*"([^"]+)"/g;
    const broken = [];
    for (const p of allPages) {
      const code = stripJsComments(fs.readFileSync(path.join(ROOT, `${p}.js`), 'utf8'));
      const wxml = fs.readFileSync(path.join(ROOT, `${p}.wxml`), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
      const seen = new Set();
      let m;
      while ((m = EVENT_RE.exec(wxml)) !== null) {
        const handler = m[1].trim();
        if (!handler || handler.includes('{{') || seen.has(handler)) continue;
        seen.add(handler);
        const defRe = new RegExp(`\\b${handler}\\s*(?:\\(|:\\s*(?:async\\s+)?function|:\\s*\\()`);
        if (!defRe.test(code)) broken.push(`${p}.wxml -> ${handler}`);
      }
    }
    expect(broken).toEqual([]);
  });

  test('relative require() paths in runtime JS resolve to existing modules', () => {
    const runtimeJs = [
      path.join(ROOT, 'app.js'),
      ...walkFiles(path.join(ROOT, 'pages'), (f) => f.endsWith('.js')),
      ...walkFiles(path.join(ROOT, 'package-tools'), (f) => f.endsWith('.js')),
      ...walkFiles(path.join(ROOT, 'components'), (f) => f.endsWith('.js')),
      ...walkFiles(path.join(ROOT, 'utils'), (f) => f.endsWith('.js'))
    ];
    const REQUIRE_RE = /\brequire\(\s*['"](\.[^'"]+)['"]\s*\)/g;
    const broken = [];
    for (const jf of runtimeJs) {
      const code = stripJsComments(fs.readFileSync(jf, 'utf8'));
      let m;
      while ((m = REQUIRE_RE.exec(code)) !== null) {
        const base = path.resolve(path.dirname(jf), m[1]);
        const ok =
          fs.existsSync(base) ||
          fs.existsSync(`${base}.js`) ||
          fs.existsSync(`${base}.json`) ||
          fs.existsSync(path.join(base, 'index.js'));
        if (!ok) broken.push(`${path.relative(ROOT, jf)} -> ${m[1]}`);
      }
    }
    expect(broken).toEqual([]);
  });

  test('WXSS @import paths resolve to existing files', () => {
    const wxssFiles = [
      path.join(ROOT, 'app.wxss'),
      ...walkFiles(path.join(ROOT, 'pages'), (f) => f.endsWith('.wxss')),
      ...walkFiles(path.join(ROOT, 'package-tools'), (f) => f.endsWith('.wxss')),
      ...walkFiles(path.join(ROOT, 'components'), (f) => f.endsWith('.wxss')),
      ...walkFiles(path.join(ROOT, 'styles'), (f) => f.endsWith('.wxss'))
    ];
    const IMPORT_RE = /@import\s+['"]([^'"]+)['"]\s*;/g;
    const broken = [];
    for (const wf of wxssFiles) {
      const css = fs.readFileSync(wf, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      let m;
      while ((m = IMPORT_RE.exec(css)) !== null) {
        const target = m[1];
        const resolved = target.startsWith('/')
          ? path.join(ROOT, target.slice(1))
          : path.resolve(path.dirname(wf), target);
        if (!fs.existsSync(resolved)) broken.push(`${path.relative(ROOT, wf)} -> ${target}`);
      }
    }
    expect(broken).toEqual([]);
  });
});
