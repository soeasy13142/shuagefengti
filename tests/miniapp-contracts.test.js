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

const DEPRECATED_QUIZ_PAGES = new Set([
  'pages/quiz-list/quiz-list',
  'pages/import-preview/import-preview',
  'pages/quiz/quiz',
  'pages/result/result',
  'pages/records/records',
  'pages/record-detail/record-detail',
  'pages/wrong-questions/wrong-questions',
  'pages/dashboard/dashboard'
]);
const activePages = allPages.filter((p) => !DEPRECATED_QUIZ_PAGES.has(p));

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

  test('active WXML must not call unsupported JS prototype methods inside {{...}}', () => {
    const METHOD_RE = /\.(?:toUpperCase|toLowerCase|join|indexOf|slice|split|repeat|trim|replace|startsWith|endsWith|includes|map|filter)\s*\(/;
    const MUSTACHE_RE = /\{\{([\s\S]*?)\}\}/g;
    const wxmlFiles = [
      ...activePages.map((p) => path.join(ROOT, `${p}.wxml`)),
      ...walkFiles(path.join(ROOT, 'components'), (f) => f.endsWith('.wxml'))
    ];
    const violations = [];
    for (const wf of wxmlFiles) {
      const content = fs.readFileSync(wf, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
      let m;
      while ((m = MUSTACHE_RE.exec(content)) !== null) {
        if (METHOD_RE.test(m[1])) {
          violations.push(`${path.relative(ROOT, wf)}: {{${m[1].trim()}}}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  test('active page JSON files inherit dark-mode theme colors instead of hardcoding static colors', () => {
    const violations = [];
    for (const p of activePages) {
      const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, `${p}.json`), 'utf8'));
      for (const key of ['navigationBarBackgroundColor', 'backgroundColor', 'navigationBarTextStyle']) {
        if (typeof cfg[key] === 'string' && !cfg[key].startsWith('@')) {
          violations.push(`${p}.json -> ${key}: "${cfg[key]}"`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  test('every tool in tool-data.js defines intro metadata for <intro-modal>', () => {
    const missing = TOOLS.filter(
      (t) => !t.intro || !t.intro.valueProp || !Array.isArray(t.intro.features) || t.intro.features.length === 0
    ).map((t) => t.id);
    expect(missing).toEqual([]);
  });

  test('active pages register all used custom components and follow <intro-modal> contract', () => {
    const KNOWN_COMPONENTS = [
      'intro-modal',
      'tool-help-panel',
      'inline-collapse',
      'quick-tip-bubble',
      'loading-skeleton'
    ];
    const validToolIds = new Set(TOOLS.map((t) => t.id));
    const toolsWithIntro = new Set(TOOLS.filter((t) => t.intro && t.intro.valueProp).map((t) => t.id));
    const globalUsing = appJson.usingComponents || {};
    const violations = [];

    for (const [compName, compPath] of Object.entries(globalUsing)) {
      const resolved = compPath.startsWith('/')
        ? path.join(ROOT, compPath.slice(1))
        : path.resolve(ROOT, compPath);
      if (!fs.existsSync(`${resolved}.json`) || !fs.existsSync(`${resolved}.wxml`)) {
        violations.push(`app.json usingComponents["${compName}"] -> missing "${compPath}"`);
      }
    }

    for (const p of activePages) {
      const wxml = fs.readFileSync(path.join(ROOT, `${p}.wxml`), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
      const jsCode = stripJsComments(fs.readFileSync(path.join(ROOT, `${p}.js`), 'utf8'));
      const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, `${p}.json`), 'utf8'));
      const pageUsing = cfg.usingComponents || {};
      const using = { ...globalUsing, ...pageUsing };

      for (const [compName, compPath] of Object.entries(pageUsing)) {
        const resolved = compPath.startsWith('/')
          ? path.join(ROOT, compPath.slice(1))
          : path.resolve(path.dirname(path.join(ROOT, `${p}.json`)), compPath);
        if (!fs.existsSync(`${resolved}.json`) || !fs.existsSync(`${resolved}.wxml`)) {
          violations.push(`${p}.json usingComponents["${compName}"] -> missing "${compPath}"`);
        }
      }

      for (const tag of KNOWN_COMPONENTS) {
        const tagRe = new RegExp(`<${tag}\\b([\\s\\S]*?)>`, 'g');
        let m;
        while ((m = tagRe.exec(wxml)) !== null) {
          if (!using[tag]) {
            violations.push(`${p}.json missing usingComponents["${tag}"]`);
          }
          if (tag === 'intro-modal') {
            const attrs = m[1];
            if (/\bintro(?:Content|-content)\s*=/.test(attrs)) {
              violations.push(`${p}.wxml <intro-modal> uses deprecated introContent`);
            }
            const idMatch = attrs.match(/\b(?:toolId|tool-id)\s*=\s*"([^"]+)"/);
            if (!idMatch) {
              violations.push(`${p}.wxml <intro-modal> missing toolId`);
            } else {
              const tid = idMatch[1].trim();
              if (tid.includes('{{')) {
                const varMatch = tid.match(/^\{\{\s*([a-zA-Z0-9_$]+)\s*\}\}$/);
                if (!varMatch || !new RegExp(`\\b${varMatch[1]}\\b`).test(jsCode)) {
                  violations.push(`${p}.wxml <intro-modal> unbound toolId "${tid}"`);
                }
              } else if (!validToolIds.has(tid)) {
                violations.push(`${p}.wxml <intro-modal> unknown toolId "${tid}"`);
              } else if (!toolsWithIntro.has(tid)) {
                violations.push(`${p}.wxml <intro-modal> toolId "${tid}" missing intro in tool-data.js`);
              }
            }
            if (!/\bbind:?enter\s*=/.test(attrs)) {
              violations.push(`${p}.wxml <intro-modal> missing bind:enter handler`);
            }
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });

  test('active WXSS files do not use box-shadow (flat dual-theme design rule)', () => {
    const wxssFiles = [
      ...activePages.map((p) => path.join(ROOT, `${p}.wxss`)),
      ...walkFiles(path.join(ROOT, 'components'), (f) => f.endsWith('.wxss'))
    ];
    const violations = [];
    for (const wf of wxssFiles) {
      const css = fs.readFileSync(wf, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      if (/\bbox-shadow\s*:/i.test(css)) {
        violations.push(path.relative(ROOT, wf));
      }
    }
    expect(violations).toEqual([]);
  });
});
