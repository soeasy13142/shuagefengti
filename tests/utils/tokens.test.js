const { LIGHT, DARK } = require('../../utils/theme-tokens');

describe('theme tokens', () => {
  test('LIGHT 提供全部语义变量', () => {
    ['bg','surface','hairline','ink','inkMute','inkSubtle','accent','accentPress','onAccent','correct','wrong']
      .forEach(k => expect(LIGHT[k]).toBeDefined());
  });
  test('LIGHT 浅色关键值', () => {
    expect(LIGHT.bg).toBe('#faf9f5');
    expect(LIGHT.accent).toBe('#cc785c');
    expect(LIGHT.accentPress).toBe('#a9583e');
    expect(LIGHT.ink).toBe('#141413');
  });
  test('DARK 深色关键值（暖碳纸墨 Warm Charcoal）', () => {
    expect(DARK.bg).toBe('#161513');
    expect(DARK.surface).toBe('#211f1c');
    expect(DARK.accent).toBe('#dc8668');      // 提亮暖陶珊瑚
    expect(DARK.onAccent).toBe('#161513');    // 深炭字确保 AA 对比度
    expect(DARK.correct).toBe('#6dc294');     // 鼠尾草绿
    expect(DARK.wrong).toBe('#e57f73');       // 柔和陶砖红
    expect(DARK.inkSubtle).toBe('#979186');   // 暖灰三级文字
    expect(DARK.radiusCard).toBe(LIGHT.radiusCard);
    expect(DARK.radiusBtn).toBe(LIGHT.radiusBtn);
  });
  test('LIGHT 与 DARK 底/文字视觉对立', () => {
    expect(LIGHT.bg).not.toBe(DARK.bg);
    expect(LIGHT.ink).not.toBe(DARK.ink);
  });
});
