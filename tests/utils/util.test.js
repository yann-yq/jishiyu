/**
 * tests/utils/util.test.js
 * 测试通用工具函数
 */
const util = require('../../utils/util')

describe('util 工具函数', () => {

  // ===== formatNumber =====
  describe('formatNumber', () => {
    test('个位数前面补零', () => {
      expect(util.formatNumber(5)).toBe('05')
    })
    test('两位数保持不变', () => {
      expect(util.formatNumber(12)).toBe('12')
    })
    test('边界值 0', () => {
      expect(util.formatNumber(0)).toBe('00')
    })
  })

  // ===== formatTime =====
  describe('formatTime', () => {
    test('返回 yyyy/mm/dd hh:mm:ss 格式', () => {
      const d = new Date(2026, 5, 7, 14, 30, 45) // 6月是索引5
      const result = util.formatTime(d)
      expect(result).toBe('2026/06/07 14:30:45')
    })
  })

  // ===== validatePhone =====
  describe('validatePhone', () => {
    test('有效 11 位手机号 → true', () => {
      expect(util.validatePhone('13800138000')).toBe(true)
    })
    test('有效座机 → true', () => {
      expect(util.validatePhone('010-12345678')).toBe(true)
    })
    test('有效座机（无连字符）→ true', () => {
      expect(util.validatePhone('01012345678')).toBe(true)
    })
    test('空字符串 → false', () => {
      expect(util.validatePhone('')).toBe(false)
    })
    test('undefined → false', () => {
      expect(util.validatePhone(undefined)).toBe(false)
    })
    test('10 位号码 → false', () => {
      expect(util.validatePhone('1234567890')).toBe(false)
    })
    test('含空格手机号 → true（清理后验证）', () => {
      expect(util.validatePhone('138 0013 8000')).toBe(true)
    })
    test('2 开头假手机号 → false', () => {
      expect(util.validatePhone('23800138000')).toBe(false)
    })
    test('12 位过长号码 → false', () => {
      expect(util.validatePhone('138001380001')).toBe(false)
    })
    test('5 开头新号段手机号 → true', () => {
      expect(util.validatePhone('15800138000')).toBe(true)
    })
  })

  // ===== Toast 函数 =====
  describe('showToast', () => {
    beforeEach(() => { wx.showToast.mockClear() })
    test('调用 wx.showToast 并传递所有参数', () => {
      util.showToast('提示信息', 'success', 3000)
      expect(wx.showToast).toHaveBeenCalledWith({ title: '提示信息', icon: 'success', duration: 3000 })
    })
    test('默认使用 none 图标和 2000ms 时长', () => {
      util.showToast('默认提示')
      expect(wx.showToast).toHaveBeenCalledWith({ title: '默认提示', icon: 'none', duration: 2000 })
    })
  })

  describe('showSuccess', () => {
    beforeEach(() => { wx.showToast.mockClear() })
    test('默认标题"操作成功"', () => {
      util.showSuccess()
      expect(wx.showToast).toHaveBeenCalledWith({ title: '操作成功', icon: 'success', duration: 1500 })
    })
    test('自定义标题', () => {
      util.showSuccess('注册完成')
      expect(wx.showToast).toHaveBeenCalledWith({ title: '注册完成', icon: 'success', duration: 1500 })
    })
  })

  describe('showError', () => {
    test('默认标题"操作失败"', () => {
      util.showError()
      expect(wx.showToast).toHaveBeenCalledWith({ title: '操作失败', icon: 'error', duration: 2000 })
    })
    test('自定义标题', () => {
      util.showError('网络异常')
      expect(wx.showToast).toHaveBeenCalledWith({ title: '网络异常', icon: 'error', duration: 2000 })
    })
  })

  describe('showLoading', () => {
    beforeEach(() => { wx.showLoading.mockClear() })
    test('调用 wx.showLoading 并带 mask', () => {
      util.showLoading('数据加载中')
      expect(wx.showLoading).toHaveBeenCalledWith({ title: '数据加载中', mask: true })
    })
    test('默认标题"加载中..."', () => {
      util.showLoading()
      expect(wx.showLoading).toHaveBeenCalledWith({ title: '加载中...', mask: true })
    })
  })

  describe('hideLoading', () => {
    test('调用 wx.hideLoading', () => {
      util.hideLoading()
      expect(wx.hideLoading).toHaveBeenCalled()
    })
  })

  // ===== 搜索历史 =====
  describe('搜索历史', () => {
    beforeEach(() => {
      wx.getStorageSync.mockReturnValue(['历史1', '历史2'])
      wx.setStorageSync.mockClear()
      wx.removeStorageSync.mockClear()
    })

    describe('getSearchHistory', () => {
      test('返回存储的历史记录', () => {
        expect(util.getSearchHistory()).toEqual(['历史1', '历史2'])
      })
      test('无存储时返回空数组', () => {
        wx.getStorageSync.mockReturnValue(undefined)
        expect(util.getSearchHistory()).toEqual([])
      })
      test('异常时返回空数组', () => {
        wx.getStorageSync.mockImplementation(() => { throw new Error('storage error') })
        expect(util.getSearchHistory()).toEqual([])
      })
    })

    describe('saveSearchHistory', () => {
      test('新关键词插入首位', () => {
        util.saveSearchHistory('新关键词')
        expect(wx.setStorageSync).toHaveBeenCalledWith('search_history', ['新关键词', '历史1', '历史2'])
      })
      test('重复关键词去重并移到首位', () => {
        util.saveSearchHistory('历史2')
        expect(wx.setStorageSync).toHaveBeenCalledWith('search_history', ['历史2', '历史1'])
      })
      test('超过10条时移除最旧记录', () => {
        wx.getStorageSync.mockReturnValue(['1','2','3','4','5','6','7','8','9','10'])
        util.saveSearchHistory('11')
        const saved = wx.setStorageSync.mock.calls[0][1]
        expect(saved).toHaveLength(10)
        expect(saved[0]).toBe('11')
        expect(saved[9]).toBe('9')
      })
      test('异常时不崩溃', () => {
        wx.getStorageSync.mockImplementation(() => { throw new Error('storage error') })
        expect(() => util.saveSearchHistory('test')).not.toThrow()
      })
    })

    describe('clearSearchHistory', () => {
      test('移除历史存储', () => {
        util.clearSearchHistory()
        expect(wx.removeStorageSync).toHaveBeenCalledWith('search_history')
      })
      test('异常时不崩溃', () => {
        wx.removeStorageSync.mockImplementation(() => { throw new Error('storage error') })
        expect(() => util.clearSearchHistory()).not.toThrow()
      })
    })
  })
})
