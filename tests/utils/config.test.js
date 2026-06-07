/**
 * tests/utils/config.test.js
 * 测试业务配置数据结构完整性
 */
const { problemTypes, quickTemplates, statusMap, statusFlow } = require('../../utils/config')

describe('config 业务配置', () => {

  // ===== problemTypes =====
  describe('problemTypes', () => {
    test('每个元素包含 key/label/icon/desc 四个字段', () => {
      problemTypes.forEach(pt => {
        expect(pt).toHaveProperty('key')
        expect(pt).toHaveProperty('label')
        expect(pt).toHaveProperty('icon')
        expect(pt).toHaveProperty('desc')
      })
    })

    test('key 全部唯一', () => {
      const keys = problemTypes.map(p => p.key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    test('共 6 种问题类型', () => {
      expect(problemTypes.length).toBe(6)
    })

    test('所有 label 为有效非空字符串', () => {
      problemTypes.forEach(pt => {
        expect(typeof pt.label).toBe('string')
        expect(pt.label.length).toBeGreaterThan(0)
      })
    })
  })

  // ===== quickTemplates =====
  describe('quickTemplates', () => {
    test('key 全部唯一', () => {
      const keys = quickTemplates.map(t => t.key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    test('每个模板的 type 指向有效的 problemTypes.key', () => {
      const validKeys = new Set(problemTypes.map(p => p.key))
      quickTemplates.forEach(t => {
        expect(validKeys.has(t.type)).toBe(true)
      })
    })

    test('每个模板含 title 和 desc', () => {
      quickTemplates.forEach(t => {
        expect(typeof t.title).toBe('string')
        expect(t.title.length).toBeGreaterThan(0)
        expect(typeof t.desc).toBe('string')
      })
    })
  })

  // ===== statusMap =====
  describe('statusMap', () => {
    test('包含 statusFlow 引用的所有状态', () => {
      statusFlow.forEach(flow => {
        expect(statusMap).toHaveProperty(flow.key)
      })
    })

    test('每个状态包含 label/color/bg 字段且为有效字符串', () => {
      Object.values(statusMap).forEach(s => {
        expect(s).toHaveProperty('label')
        expect(typeof s.label).toBe('string')
        expect(s).toHaveProperty('color')
        expect(/^#[0-9A-Fa-f]{6}$/.test(s.color)).toBe(true)
        expect(s).toHaveProperty('bg')
        expect(/^#[0-9A-Fa-f]{6}$/.test(s.bg)).toBe(true)
      })
    })

    test('共有 7 种状态（含 rejected/cancelled）', () => {
      expect(Object.keys(statusMap).length).toBe(7)
    })
  })

  // ===== statusFlow =====
  describe('statusFlow', () => {
    test('按业务流程正序排列', () => {
      expect(statusFlow[0].key).toBe('pending_review')
      expect(statusFlow[1].key).toBe('pending_accept')
      expect(statusFlow[2].key).toBe('processing')
      expect(statusFlow[3].key).toBe('completed')
      expect(statusFlow[4].key).toBe('reviewed')
    })

    test('每个节点含 key/label/icon', () => {
      statusFlow.forEach(flow => {
        expect(flow).toHaveProperty('key')
        expect(flow).toHaveProperty('label')
        expect(flow).toHaveProperty('icon')
      })
    })
  })
})
