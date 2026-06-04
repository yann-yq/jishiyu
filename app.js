// app.js
App({
  onLaunch() {
    // 初始化 CloudBase
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        env: 'cloud1-d9gb7hbeu91359bd9',
        traceUser: true
      })
    }

    // 初始化 Store 数据层
    const store = require('./utils/store.js')
    this.globalData.store = store
    store.init()

    // 尝试恢复登录状态
    this._restoreSession()

    console.log('及时雨志愿者服务队小程序启动')
  },

  /**
   * 从本地存储恢复登录状态
   */
  _restoreSession() {
    try {
      const savedUser = wx.getStorageSync('user_info')
      const savedRole = wx.getStorageSync('current_role')
      const sessionTime = wx.getStorageSync('session_time')

      // 7天有效期
      if (savedUser && savedRole && sessionTime && (Date.now() - sessionTime < 7 * 24 * 3600 * 1000)) {
        this.globalData.currentRole = savedRole
        this.globalData.userInfo = savedUser
        const store = this.globalData.store
        if (store && typeof store.setCurrentUser === 'function') {
          store.setCurrentUser(savedUser, savedRole)
        }
      } else if (savedUser && sessionTime) {
        // 过期清理
        wx.removeStorageSync('user_info')
        wx.removeStorageSync('current_role')
        wx.removeStorageSync('current_user_id')
        wx.removeStorageSync('session_time')
        console.log('[Session] 登录已过期，请重新登录')
      }
    } catch (e) {
      console.error('Session restore error:', e)
    }
  },

  globalData: {
    currentRole: '',          // 'student' | 'member' | 'advisor'
    userInfo: null,           // 当前用户信息
    store: null,              // 数据操作层实例
    advisorMode: 'manage'     // 顾问模式: 'manage' | 'member'
  }
})
