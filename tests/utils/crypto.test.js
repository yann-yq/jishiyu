/**
 * tests/utils/crypto.test.js
 * 测试密码哈希与验证
 */
const { hashPassword, verifyPassword } = require('../../utils/crypto')

describe('crypto 密码哈希', () => {

  describe('hashPassword', () => {
    test('相同输入产生相同哈希（确定性）', () => {
      const h1 = hashPassword('Test1234')
      const h2 = hashPassword('Test1234')
      expect(h1).toBe(h2)
    })

    test('不同输入产生不同哈希', () => {
      const h1 = hashPassword('Test1234')
      const h2 = hashPassword('Test5678')
      expect(h1).not.toBe(h2)
    })

    test('空字符串不崩溃且返回哈希值', () => {
      const result = hashPassword('')
      expect(typeof result).toBe('string')
      expect(result.length).toBeGreaterThan(0)
    })

    test('中文密码正常处理', () => {
      const result = hashPassword('我的密码2026')
      expect(typeof result).toBe('string')
      expect(result.length).toBeGreaterThan(0)
    })

    test('哈希值包含下划线分隔符', () => {
      const result = hashPassword('abc123')
      expect(result).toContain('_')
    })
  })

  describe('verifyPassword', () => {
    test('正确密码验证通过', () => {
      const hash = hashPassword('mySecret2026')
      expect(verifyPassword('mySecret2026', hash)).toBe(true)
    })

    test('错误密码验证失败', () => {
      const hash = hashPassword('mySecret2026')
      expect(verifyPassword('wrongPassword', hash)).toBe(false)
    })

    test('空密码对空哈希', () => {
      const hash = hashPassword('')
      expect(verifyPassword('', hash)).toBe(true)
      expect(verifyPassword('x', hash)).toBe(false)
    })
  })
})
