/**
 * tests/utils/notify-config.test.js
 * 测试订阅消息通知配置
 */
const { SUBSCRIBE_TEMPLATES, EVENT_TEMPLATE_MAP } = require('../../utils/notify-config')

describe('notify-config 通知配置', () => {

  describe('SUBSCRIBE_TEMPLATES', () => {
    test('orderUpdate 模板 ID 是非空字符串', () => {
      expect(typeof SUBSCRIBE_TEMPLATES.orderUpdate).toBe('string')
      expect(SUBSCRIBE_TEMPLATES.orderUpdate.length).toBeGreaterThan(0)
    })

    test('模板 ID 不是占位值（已替换为真实 ID）', () => {
      expect(SUBSCRIBE_TEMPLATES.orderUpdate).not.toBe('TMPL_ORDER_STATUS_CHANGE')
    })
  })

  describe('EVENT_TEMPLATE_MAP', () => {
    test('映射中每个 templateId 引用 SUBSCRIBE_TEMPLATES 的有效 key', () => {
      Object.values(EVENT_TEMPLATE_MAP).forEach(mapping => {
        const tid = mapping.templateId
        const validIds = Object.values(SUBSCRIBE_TEMPLATES)
        expect(validIds).toContain(tid)
      })
    })

    test('orders:created 事件已映射', () => {
      expect(EVENT_TEMPLATE_MAP).toHaveProperty('orders:created')
      expect(EVENT_TEMPLATE_MAP['orders:created']).toHaveProperty('templateId')
    })

    test('orders:changed 事件已映射', () => {
      expect(EVENT_TEMPLATE_MAP).toHaveProperty('orders:changed')
      expect(EVENT_TEMPLATE_MAP['orders:changed']).toHaveProperty('templateId')
    })
  })
})
