// pages/profile/profile.js
const app = getApp()

Page({
  data: {
    user: null,
    roleLabel: '',
    stats: {},
    statusBarHeight: 20,
    showAboutModal: false
  },

  onLoad() {
    try {
      const sysInfo = wx.getSystemInfoSync()
      this.setData({ statusBarHeight: sysInfo.statusBarHeight || 20 })
    } catch (e) {}
    this.loadData()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().updateTabs()
    }
    this.loadData()
  },

  loadData() {
    const store = app.globalData.store
    const user = store.getCurrentUser()
    const role = app.globalData.currentRole || store.currentRole
    console.log('profile - user:', user, 'role:', role)

    const roleMap = { student: '学生', member: '队员', advisor: '顾问' }
    const roleLabel = roleMap[role] || ''

    this.setData({ user: user || {}, roleLabel })
  },

  goTickets() {
    wx.navigateTo({ url: '/pages/member/tasks/tasks' })
  },

  goFeedback() {
    wx.navigateTo({ url: '/pages/feedback/feedback' })
  },

  goHome() {
    const role = app.globalData.currentRole
    const homeMap = {
      student: '/pages/student-home/home',
      member: '/pages/member-home/home',
      advisor: '/pages/advisor-home/home'
    }
    wx.reLaunch({ url: homeMap[role] || '/pages/student-home/home' })
  },

  showAbout() {
    this.setData({ showAboutModal: true })
  },

  hideAbout() {
    this.setData({ showAboutModal: false })
  },

  noop() {},

  switchRole() {
    app.globalData._switchingRole = true
    wx.reLaunch({ url: '/pages/login/login' })
  }
})
