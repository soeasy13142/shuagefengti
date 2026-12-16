// 回归测试：深色模式关键语义色的对比度，防回归。
// 现有 tokens.test.js 只校验"值相等"，不校验"可读"；本测试保证深色文字色在
// --bg/--surface/--surface-2 上均达 WCAG AA（小字 ≥ 4.5:1）。
// 浅色语义色沿用微信标准调色板，另行覆盖；此处聚焦本分支修复的深色对比度。

const { DARK } = require('../../utils/theme-tokens');

// ── WCAG 2.x 感知亮度 / 对比度 ──
function srgb2lin(c) {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function luminance(hex) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * srgb2lin(r) + 0.7152 * srgb2lin(g) + 0.0722 * srgb2lin(b);
}
function contrast(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

describe('深色语义色 WCAG 对比度', () => {
  const backgrounds = {
    '--bg': DARK.bg,             // #161513
    '--surface': DARK.surface,   // #211f1c
    '--surface-2': DARK.surface2 // #2c2925
  };

  // 深色下作为"前景文字/图形"的语义色
  const foregrounds = {
    '--ink': DARK.ink,
    '--ink-mute': DARK.inkMute,
    '--ink-subtle': DARK.inkSubtle,
    '--accent': DARK.accent,
    '--correct': DARK.correct,
    '--wrong': DARK.wrong
  };

  Object.entries(foregrounds).forEach(([name, fg]) => {
    Object.entries(backgrounds).forEach(([bgName, bg]) => {
      test(`${name}/${bgName} 小字对比度 ≥ 4.5`, () => {
        const r = contrast(fg, bg);
        expect(r).toBeGreaterThanOrEqual(4.5);
      });
    });
  });

  test('--on-accent 在 --accent 与 --accent-press 上小字对比度 ≥ 4.5', () => {
    expect(contrast(DARK.onAccent, DARK.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(DARK.onAccent, DARK.accentPress)).toBeGreaterThanOrEqual(4.5);
  });

  test('深色分类色与文字在对应 --card-tint 上小字对比度 ≥ 4.5', () => {
    DARK.cardTint.forEach((tintBg, i) => {
      expect(contrast(DARK.ink, tintBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(DARK.inkMute, tintBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(DARK.inkSubtle, tintBg)).toBeGreaterThanOrEqual(4.5);
      const catColor = DARK.catAccent[i] || DARK.accent;
      expect(contrast(catColor, tintBg)).toBeGreaterThanOrEqual(4.5);
    });
  });

  test('深色文字层级（ink-mute / ink-subtle）与边框（hairline / surface）可区分', () => {
    expect(contrast(DARK.inkMute, DARK.inkSubtle)).toBeGreaterThanOrEqual(1.3);
    expect(contrast(DARK.hairline, DARK.surface)).toBeGreaterThanOrEqual(1.3);
  });

  // 主题语义正确性：深色模式应为"亮字暗底"
  test('深色模式 --ink 亮于 --bg（亮字暗底）', () => {
    expect(luminance(DARK.ink)).toBeGreaterThan(luminance(DARK.bg));
  });
});
