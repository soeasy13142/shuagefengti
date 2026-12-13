// 回归测试：styles/tokens.wxss 的 CSS 变量必须与 utils/theme-tokens.js 单一真源同步。
// 若 wxss 与 JS 出现漂移（比如浅/深色某值对不上），本测试失败。

const fs = require('fs');
const path = require('path');
const { LIGHT, DARK } = require('../../utils/theme-tokens');

const WXSS_PATH = path.resolve(__dirname, '../../styles/tokens.wxss');

// WXSS kebab-case 变量名 → JS camelCase 键（cardTint 数组单独处理）
const VAR_TO_KEY = {
  '--bg': 'bg',
  '--surface': 'surface',
  '--surface-2': 'surface2',
  '--hairline': 'hairline',
  '--ink': 'ink',
  '--ink-mute': 'inkMute',
  '--ink-subtle': 'inkSubtle',
  '--accent': 'accent',
  '--accent-press': 'accentPress',
  '--on-accent': 'onAccent',
  '--correct': 'correct',
  '--wrong': 'wrong',
  '--radius-card': 'radiusCard',
  '--radius-btn': 'radiusBtn',
  '--radius-pill': 'radiusPill',
};

const CARD_TINT_COUNT = 6;
const CAT_ACCENT_COUNT = 5;
const CAT_SOFT_COUNT = 5;

// 从一段 CSS 中提取 `--var: value;` 声明，返回 { varName: value }
function extractVars(css) {
  const vars = {};
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let match;
  while ((match = re.exec(css)) !== null) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

describe('styles/tokens.wxss 与 utils/theme-tokens.js 同步', () => {
  const text = fs.readFileSync(WXSS_PATH, 'utf8');

  // 浅色块 = @media 之前的部分
  const lightBlock = text.slice(0, text.indexOf('@media'));
  // 深色块 = @media (prefers-color-scheme: dark) { ... } 花括号内部
  const darkMatch = text.match(
    /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{([\s\S]*?)\}/
  );
  if (!darkMatch) {
    throw new Error('tokens.wxss 缺少 @media (prefers-color-scheme: dark) 块');
  }
  const darkBlock = darkMatch[1];

  const lightVars = extractVars(lightBlock);
  const darkVars = extractVars(darkBlock);

  test('浅色（默认）语义变量与 LIGHT 一致', () => {
    Object.entries(VAR_TO_KEY).forEach(([cssVar, key]) => {
      expect(lightVars[cssVar]).toBe(LIGHT[key]);
    });
  });

  test('深色语义变量与 DARK 一致', () => {
    Object.entries(VAR_TO_KEY).forEach(([cssVar, key]) => {
      expect(darkVars[cssVar]).toBe(DARK[key]);
    });
  });

  test('浅色 card-tint 数组与 LIGHT.cardTint 一致', () => {
    for (let i = 0; i < CARD_TINT_COUNT; i += 1) {
      expect(lightVars[`--card-tint-${i + 1}`]).toBe(LIGHT.cardTint[i]);
    }
  });

  test('深色 card-tint 与 DARK 一致（深色统一回退 --surface 色）', () => {
    for (let i = 0; i < CARD_TINT_COUNT; i += 1) {
      expect(darkVars[`--card-tint-${i + 1}`]).toBe(DARK.cardTint[i]);
    }
  });

  test('浅色 cat-accent 数组与 LIGHT.catAccent 一致', () => {
    for (let i = 0; i < CAT_ACCENT_COUNT; i += 1) {
      expect(lightVars[`--cat-accent-${i + 1}`]).toBe(LIGHT.catAccent[i]);
    }
  });

  test('浅色 cat-soft 数组与 LIGHT.catSoft 一致', () => {
    for (let i = 0; i < CAT_SOFT_COUNT; i += 1) {
      expect(lightVars[`--cat-soft-${i + 1}`]).toBe(LIGHT.catSoft[i]);
    }
  });

  test('深色 cat-accent 数组与 DARK.catAccent 一致', () => {
    for (let i = 0; i < CAT_ACCENT_COUNT; i += 1) {
      expect(darkVars[`--cat-accent-${i + 1}`]).toBe(DARK.catAccent[i]);
    }
  });

  test('深色 cat-soft 数组与 DARK.catSoft 一致', () => {
    for (let i = 0; i < CAT_SOFT_COUNT; i += 1) {
      expect(darkVars[`--cat-soft-${i + 1}`]).toBe(DARK.catSoft[i]);
    }
  });
});
