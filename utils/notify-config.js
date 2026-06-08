/**
 * 订阅消息模板配置（已禁用）
 * 在微信公众平台「订阅消息」中申请模板后，替换下方占位 ID
 * 
 * 注意：个人开发者只能使用一次性订阅消息，需要用户每次授权
 * 如需启用，请先申请模板并替换模板 ID
 */

// 订阅消息已禁用 - 个人开发者限制
// const SUBSCRIBE_TEMPLATES = {
//   orderUpdate: 'YOUR_TEMPLATE_ID_HERE'  // 工单状态变更通知
// }
// 
// const EVENT_TEMPLATE_MAP = {
//   'orders:created':  { templateId: SUBSCRIBE_TEMPLATES.orderUpdate },
//   'orders:changed':  { templateId: SUBSCRIBE_TEMPLATES.orderUpdate },
// }

// 导出空对象，避免其他文件引用时报错
const SUBSCRIBE_TEMPLATES = {}
const EVENT_TEMPLATE_MAP = {}

module.exports = { SUBSCRIBE_TEMPLATES, EVENT_TEMPLATE_MAP }
