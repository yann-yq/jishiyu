/**
 * tests/utils/notify-config.test.js
 * 测试订阅消息通知配置
 * 
 * 注意：订阅消息功能已禁用（个人开发者限制）
 * 当前 SUBSCRIBE_TEMPLATES 导出空对象
 */
const { SUBSCRIBE_TEMPLATES, EVENT_TEMPLATE_MAP } = require('../../utils/notify-config')

describe('notify-config 通知配置', () => {

  describe('SUBSCRIBE_TEMPLATES（已禁用）', () => {
    test('导出为空对象（功能已禁用）', () => {
      expect(typeof SUBSCRIBE_TEMPLATES).toBe('object')
      expect(Object.keys(SUBSCRIBE_TEMPLATES).length).toBe(0)
    })

    test('orderUpdate 未定义（已禁用）', () => {
      expect(SUBSCRIBE_TEMPLATES.orderUpdate).toBeUndefined()
    })
  })

  describe('EVENT_TEMPLATE_MAP（已禁用）', () => {
    test('导出为空对象（功能已禁用）', () => {
      expect(typeof EVENT_TEMPLATE_MAP).toBe('object')
      expect(Object.keys(EVENT_TEMPLATE_MAP).length).toBe(0)
    })

    test('orders:created 事件未映射（已禁用）', () => {
      expect(EVENT_TEMPLATE_MAP).not.toHaveProperty('orders:created')
    })

    test('orders:changed 事件未映射（已禁用）', () => {
      expect(EVENT_TEMPLATE_MAP).not.toHaveProperty('orders:changed')
    })
  })

  describe('未来启用指南', () => {
    test('启用订阅消息需要：1) 申请模板 2) 替换模板 ID 3) 取消代码注释', () => {
      // 这是一个文档性测试，提醒开发者如何重新启用订阅消息
      expect(true).toBe(true)
    })
  })
})
