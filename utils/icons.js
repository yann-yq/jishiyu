/**
 * 集中化图标/Emoji 映射
 *
 * Skyline 渲染器不支持内联 SVG，可行替代方案：
 *   1. Emoji（当前方案）— 跨平台可用但 iOS/Android 渲染风格有差异
 *   2. iconfont 字体图标 — Skyline 支持 @font-face，矢量缩放，单色渲染
 *   3. <image> 标签配合 tint-color — Skyline 支持，但增加网络请求
 *
 * 要迁移至 iconfont，只需替换以下值，并在 WXML 中改用 <text class="iconfont xxx">
 * See: CLAUDE.md#技术栈约定
 */
const ICONS = {
  // 导航
  HOME: '🏠',
  PROFILE: '👤',

  // 问题类型 (对应 mock.js problemTypes)
  SYSTEM: '💻',
  HARDWARE: '🔧',
  NETWORK: '🌐',
  SOFTWARE: '📦',
  VIRUS: '🛡️',
  OTHER: '📋',

  // 工单状态
  SUBMITTED: '📋',
  PENDING_REVIEW: '📋',
  PENDING_ACCEPT: '📌',
  PROCESSING: '🔧',
  COMPLETED: '✅',
  REVIEWED: '⭐',

  // 表单分区
  TYPE_SELECT: '📋',
  DESCRIPTION: '📝',
  PHOTO: '📸',
  COMPUTER: '💻',
  CONTACT: '📞',
  TIME: '⏰',

  // 详情页标签
  MEMBER: '🔧',
  STUDENT: '👤',
  PHONE: '📞',
  CALENDAR: '📜',
  RATING: '⭐',
  REVIEW_TEXT: '💬',

  // 公告 & FAQ
  ANNOUNCEMENT: '📢',
  FAQ: '💡',

  // 按钮 & 操作
  SEARCH: '🔍',
  SWITCH_ROLE: '🔄',
  STAR: '⭐',
  EMPTY: '📭',
  PARTY: '🎉',
  CLOSE: '✕',

  // 登录页角色选择
  STUDENT_ROLE: '🎓',
  MEMBER_ROLE: '🔧',
  ADVISOR_ROLE: '👨‍💼',

  // 数据统计
  CHART: '📊',
  CHART_UP: '📈',
  TROPHY: '🏆',

  // 其他
  CAMERA: '📷',
  FEEDBACK: '💬',
  INFO: 'ℹ️',
  LAPTOP: '🖥️',
  DESKTOP: '💻',
  CALENDAR_DATE: '📅',
}

module.exports = ICONS
