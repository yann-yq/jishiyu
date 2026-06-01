/**
 * icon — Emoji 图标组件
 *
 * 用法: <icon name="home" size="40" />
 */
const EMOJI_MAP = {
  // 导航
  home: '🏠',
  user: '👤',
  search: '🔍',

  // 箭头
  'chevron-right': '›',
  'chevron-left': '‹',
  'chevron-up': '︿',
  'chevron-down': '﹀',

  // 操作
  plus: '＋',
  close: '✕',
  check: '✅',
  edit: '📝',
  camera: '📷',

  // 物件
  star: '⭐',
  heart: '♥',
  clock: '⏰',
  phone: '📞',
  chat: '💬',
  bell: '📢',
  pin: '📌',
  calendar: '📅',

  // 问题类型
  computer: '💻',
  wrench: '🔧',
  wifi: '🌐',
  package: '📦',
  shield: '🛡️',
  list: '📋',
  file: '📄',

  // 语义
  info: '💡',
  award: '🏆',
  chart: '📊',
  swap: '🔄',
  settings: '⚙️',
  dot: '●',
  circle: '○'
}

Component({
  properties: {
    name: { type: String, value: 'file' },
    size: { type: Number, value: 40 },
    color: { type: String, value: '' }
  },

  externalClasses: ['icon-class'],

  data: { emoji: '' },

  observers: {
    'name'(val) {
      this.setData({ emoji: EMOJI_MAP[val] || '●' })
    }
  },

  lifetimes: {
    attached() {
      this.setData({ emoji: EMOJI_MAP[this.properties.name] || '●' })
    }
  }
})
