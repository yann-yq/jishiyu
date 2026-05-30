// pages/advisor-home/home.js
const app = getApp()

Page({
  data: {
    user: null,
    mode: 'manage',
    stats: {},
    memberStats: {}
  },

  onLoad() { this.loadData() },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().updateTabs()
    }
    this.loadData()
  },

  loadData() {
    const store = app.globalData.store
    const user = store.getCurrentUser()
    if (!user) return
    const stats = store.getDashboardStats()
    const memberStats = {}
    const orders = store.getOrdersByMember(user.id)
    memberStats.total = orders.length
    memberStats.processing = orders.filter(o => o.status === 'processing').length
    memberStats.completed = orders.filter(o => o.status === 'completed' || o.status === 'reviewed').length
    this.setData({ user, stats, memberStats })
  },

  switchMode(e) {
    this.setData({ mode: e.currentTarget.dataset.mode })
  },

  goManage() { wx.navigateTo({ url: '/pages/advisor/manage/manage' }) },
  goMembers() { wx.navigateTo({ url: '/pages/advisor/members/members' }) },
  goStats() { wx.navigateTo({ url: '/pages/advisor/stats/stats' }) },
  goHall() { wx.navigateTo({ url: '/pages/member/hall/hall' }) },
  goTasks() { wx.navigateTo({ url: '/pages/member/tasks/tasks' }) },
  goProfile() { wx.navigateTo({ url: '/pages/profile/profile' }) },
  switchRole() { app.globalData._switchingRole = true; wx.reLaunch({ url: '/pages/login/login' }) }
})
