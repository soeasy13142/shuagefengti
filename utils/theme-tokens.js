// 设计 token 单一真源：浅色 Bento / 深色 Editorial
// 据此生成 styles/tokens.wxss 的 CSS 变量；新增/修改值只改这里。

const LIGHT = {
  bg: '#faf9f5',      // 暖奶油画布
  surface: '#ffffff', // 白卡
  surface2: '#faf9f5',
  hairline: '#e8e6e1',
  ink: '#141413',
  inkMute: '#6c6a64',
  inkSubtle: '#9a9690',
  accent: '#cc785c',  // 珊瑚 CTA
  accentPress: '#a9583e',
  onAccent: '#ffffff',
  correct: '#07c160',
  wrong: '#e64340',
  cardTint: ['#fdf3ec', '#f4f4f7', '#eef4f0', '#f5f1f8', '#fbf1ec', '#eef6f7'],
  catAccent: ['#077a3e', '#a2402a', '#0a5fc0', '#8f5f00', '#5f3396'], // 浅色加深到可读（保持色相）
  catSoft: ['rgba(7,193,96,.12)', 'rgba(204,120,92,.12)', 'rgba(24,144,255,.12)', 'rgba(230,162,60,.12)', 'rgba(142,107,216,.12)'],
  radiusCard: '16rpx',
  radiusBtn: '12rpx',
  radiusPill: '9999rpx',
};

const DARK = {
  bg: '#131313',
  surface: '#1c1c1c',
  surface2: '#262626',
  hairline: '#2a2a2a',
  ink: '#faf9f5',
  inkMute: '#949494',
  inkSubtle: '#8f9298', // 提亮
  accent: '#cc785c',  // 珊瑚保留为主
  accentPress: '#a9583e',
  onAccent: '#ffffff',
  correct: '#3cffd0', // 薄荷
  wrong: '#ff7a6e',   // 珊瑚红（提升对比度）
  cardTint: ['#1c1c1c', '#1c1c1c', '#1c1c1c', '#1c1c1c', '#1c1c1c', '#1c1c1c'], // 深色统一回退 --surface，不设分类彩
  catAccent: ['#3cffd0', '#cc785c', '#6fb7ff', '#ffd166', '#b39aff'],
  catSoft: ['rgba(60,255,208,.14)', 'rgba(204,120,92,.16)', 'rgba(111,183,255,.14)', 'rgba(255,209,102,.14)', 'rgba(179,154,255,.14)'],
  radiusCard: '8rpx',
  radiusBtn: '4rpx',
  radiusPill: '9999rpx',
};

module.exports = { LIGHT, DARK };
