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
  test('DARK 深色关键值', () => {
    expect(DARK.bg).toBe('#131313');
    expect(DARK.accent).toBe('#cc785c');      // 珊瑚保留
    expect(DARK.correct).toBe('#3cffd0');     // 薄荷
    expect(DARK.wrong).toBe('#ff7a6e');       // 珊瑚红
    expect(DARK.inkSubtle).toBe('#8f9298');    // 提亮（次要文字）
  });
  test('LIGHT 与 DARK 底/文字视觉对立', () => {
    expect(LIGHT.bg).not.toBe(DARK.bg);
    expect(LIGHT.ink).not.toBe(DARK.ink);
  });
});
