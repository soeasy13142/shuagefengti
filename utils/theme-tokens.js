// 设计 token 单一真源：浅色暖奶油 Bento / 深色暖碳纸墨（Warm Charcoal）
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
  bg: '#161513',      // 暖炭墨画布
  surface: '#211f1c', // 暖深卡
  surface2: '#2c2925',
  hairline: '#3b3730',
  ink: '#eeeae2',     // 柔暖宣纸白（去眩光）
  inkMute: '#b8b1a5',
  inkSubtle: '#979186',
  accent: '#dc8668',  // 提亮暖陶珊瑚 CTA
  accentPress: '#c46e50',
  onAccent: '#161513',
  correct: '#6dc294', // 鼠尾草绿（低饱和耐看）
  wrong: '#e57f73',   // 柔和陶砖红
  cardTint: ['#242520', '#28231f', '#242423', '#28241f', '#262323', '#23211e'], // 3.5% 极淡分类暖微染
  catAccent: ['#6dc294', '#dc8668', '#7cb0de', '#deb868', '#b49ad9'],
  catSoft: ['rgba(109,194,148,.14)', 'rgba(220,134,104,.15)', 'rgba(124,176,222,.14)', 'rgba(222,184,104,.14)', 'rgba(180,154,217,.14)'],
  radiusCard: '16rpx',
  radiusBtn: '12rpx',
  radiusPill: '9999rpx',
};

module.exports = { LIGHT, DARK };
