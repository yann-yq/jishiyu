const app = getApp()

Page({
  data: {
    user: null,
    stats: { totalOrders: 0, processingOrders: 0, completedOrders: 0 },
    pendingCount: 0,
    loading: true
  },

  onLoad() { this.loadData() },

  onShow() { this.loadData() },

  async loadData() {
    const store = app.globalData.store
    const user = store.getCurrentUser()
    if (!user) return

    const [myStats, pendingCount] = await Promise.all([
      store.getMyOrderStats(user.id),
      Promise.resolve(store.getOrdersByStatus('pending_accept').length)
    ])

    this.setData({
      user,
      stats: {
        totalOrders: myStats.total,       // 云端实际接单数
        processingOrders: myStats.processing,
        completedOrders: myStats.completed
      },
      pendingCount,
      loading: false
    })
  },

  goHall() { wx.navigateTo({ url: '/pages/member/hall/hall' }) },
  goTasks() { wx.navigateTo({ url: '/pages/member/tasks/tasks' }) },
  goProfile() { wx.navigateTo({ url: '/pages/profile/profile' }) },
  switchRole() { app.globalData._switchingRole = true; wx.reLaunch({ url: '/pages/login/login' }) }
})
