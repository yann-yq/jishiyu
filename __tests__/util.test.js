const util = require('../utils/util')

describe('formatTime', () => {
  test('formats date correctly', () => {
    const d = new Date(2026, 4, 30, 14, 5, 8)
    expect(util.formatTime(d)).toBe('2026/05/30 14:05:08')
  })

  test('pads single-digit values', () => {
    const d = new Date(2026, 0, 5, 9, 3, 7)
    expect(util.formatTime(d)).toBe('2026/01/05 09:03:07')
  })

  test('handles midnight', () => {
    const d = new Date(2026, 11, 31, 0, 0, 0)
    expect(util.formatTime(d)).toBe('2026/12/31 00:00:00')
  })
})

describe('formatNumber', () => {
  test('pads single-digit numbers with leading zero', () => {
    expect(util.formatNumber(5)).toBe('05')
  })

  test('preserves double-digit numbers', () => {
    expect(util.formatNumber(12)).toBe('12')
  })

  test('pads zero', () => {
    expect(util.formatNumber(0)).toBe('00')
  })
})

describe('search history', () => {
  beforeEach(() => {
    wx.getStorageSync.mockReturnValue([])
    wx.setStorageSync.mockClear()
  })

  test('getSearchHistory returns empty array by default', () => {
    expect(util.getSearchHistory()).toEqual([])
  })

  test('saveSearchHistory adds keyword to front', () => {
    wx.getStorageSync.mockReturnValue(['old'])
    util.saveSearchHistory('new')
    expect(wx.setStorageSync).toHaveBeenCalledWith('search_history', ['new', 'old'])
  })

  test('clearSearchHistory removes all', () => {
    util.clearSearchHistory()
    expect(wx.removeStorageSync).toHaveBeenCalledWith('search_history')
  })
})
