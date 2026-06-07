const formatTime = date => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()

  return `${[year, month, day].map(formatNumber).join('/')} ${[hour, minute, second].map(formatNumber).join(':')}`
}

const formatNumber = n => {
  n = n.toString()
  return n[1] ? n : `0${n}`
}

// ========== 统一 Toast 封装 ==========
const showToast = (title, icon = 'none', duration = 2000) => {
  wx.showToast({ title, icon, duration })
}

const showSuccess = (title = '操作成功') => {
  wx.showToast({ title, icon: 'success', duration: 1500 })
}

const showError = (title = '操作失败') => {
  wx.showToast({ title, icon: 'error', duration: 2000 })
}

const showLoading = (title = '加载中...') => {
  wx.showLoading({ title, mask: true })
}

const hideLoading = () => {
  wx.hideLoading()
}

// ========== 校验工具 ==========
/**
 * 校验中国大陆手机号
 * @param {string} phone - 手机号
 * @returns {boolean}
 */
const validatePhone = (phone) => {
  if (!phone) return false
  const cleaned = phone.replace(/\s+/g, '')
  // 11位手机号 或 带区号座机（区号以0开头）
  return /^1[3-9]\d{9}$/.test(cleaned) ||
         /^0\d{2,3}-?\d{7,8}$/.test(cleaned)
}

/**
 * 获取搜索历史
 * @returns {string[]}
 */
const getSearchHistory = () => {
  try {
    return wx.getStorageSync('search_history') || []
  } catch (e) {
    return []
  }
}

/**
 * 保存搜索关键词
 * @param {string} keyword
 */
const saveSearchHistory = (keyword) => {
  try {
    let history = getSearchHistory()
    history = history.filter(h => h !== keyword)
    history.unshift(keyword)
    if (history.length > 10) history.pop()
    wx.setStorageSync('search_history', history)
  } catch (e) {
    // 静默失败
  }
}

/**
 * 清除搜索历史
 */
const clearSearchHistory = () => {
  try {
    wx.removeStorageSync('search_history')
  } catch (e) {
    // 静默失败
  }
}

module.exports = {
  formatTime,
  formatNumber,
  showToast,
  showSuccess,
  showError,
  showLoading,
  hideLoading,
  validatePhone,
  getSearchHistory,
  saveSearchHistory,
  clearSearchHistory
}
