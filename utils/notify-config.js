/**
 * 订阅消息模板配置
 * 在微信公众平台「订阅消息」中申请模板后，替换下方占位 ID
 */
const SUBSCRIBE_TEMPLATES = {
  orderUpdate: 'ikdzK5A_K4Pbh_2qillx7Cy7Klhbb aAwfWp9c8Lere4'  // 工单状态变更通知
}

/**
 * 事件 → 模板映射
 * key: store 触发的自定义事件名
 * templateId: 对应订阅消息模板 ID
 */
const EVENT_TEMPLATE_MAP = {
  'orders:created':  { templateId: SUBSCRIBE_TEMPLATES.orderUpdate },
  'orders:changed':  { templateId: SUBSCRIBE_TEMPLATES.orderUpdate },
}

module.exports = { SUBSCRIBE_TEMPLATES, EVENT_TEMPLATE_MAP }
