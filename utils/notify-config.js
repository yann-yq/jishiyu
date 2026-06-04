/**
 * 订阅消息模板配置
 * 在微信公众平台「订阅消息」中申请模板后，替换下方占位 ID
 */
const SUBSCRIBE_TEMPLATES = {
  orderUpdate: 'TMPL_ORDER_STATUS_CHANGE'  // 工单状态变更通知
}

module.exports = { SUBSCRIBE_TEMPLATES }
