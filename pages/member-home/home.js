// pages/member-home/home.js
const app = getApp()

Page({
  data: {
    user: null,
    stats: { totalOrders: 0, processingOrders: 0, completedOrders: 0 },
    pendingCount: 0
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
    const orders = store.getOrdersByMember(user.id)
    const pendingCount = store.getOrdersByStatus('pending_accept').length
    this.setData({
      user,
      stats: {
        totalOrders: orders.length,
        processingOrders: orders.filter(o => o.status === 'processing').length,
        completedOrders: orders.filter(o => o.status === 'completed' || o.status === 'reviewed').length
      },
      pendingCount
    })
  },

  goHall() { wx.navigateTo({ url: '/pages/member/hall/hall' }) },
  goTasks() { wx.navigateTo({ url: '/pages/member/tasks/tasks' }) },
  goProfile() { wx.navigateTo({ url: '/pages/profile/profile' }) },
  switchRole() { app.globalData._switchingRole = true; wx.reLaunch({ url: '/pages/login/login' }) }
})
