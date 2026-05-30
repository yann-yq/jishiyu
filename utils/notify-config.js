/**
 * 订阅消息模板配置
 *
 * 模板 ID 通过微信公众平台 mp.weixin.qq.com 获取：
 *   功能 → 订阅消息 → 从公共模板库添加
 *
 * 推荐模板关键词：订单状态通知 / 维修完成通知 / 评价提醒
 *
 * 添加后替换下方的占位 ID
 * See: cloudfunctions/sendSubscribeMessage/index.js
 */
const SUBSCRIBE_TEMPLATES = {
  orderUpdate: 'TMPL_ORDER_STATUS_CHANGE',
  newAssignment: 'TMPL_NEW_ASSIGNMENT',
  pendingReview: 'TMPL_PENDING_REVIEW',
}

const EVENT_TEMPLATE_MAP = {
  'orders:created': {
    templateId: SUBSCRIBE_TEMPLATES.pendingReview,
    role: 'advisor',
  },
  'orders:changed': {
    templateId: SUBSCRIBE_TEMPLATES.orderUpdate,
    role: 'student',
  },
}

module.exports = { SUBSCRIBE_TEMPLATES, EVENT_TEMPLATE_MAP }
