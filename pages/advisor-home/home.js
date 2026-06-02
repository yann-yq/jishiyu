const app = getApp()

Page({
  data: {
    user: null,
    mode: 'manage',
    stats: {},
    memberStats: {},
    loading: true
  },

  onLoad() { this.loadData() },

  onShow() { this.loadData() },

  async loadData() {
    const store = app.globalData.store
    const user = store.getCurrentUser()
    if (!user) return

    const stats = store.getDashboardStats()

    // 顾问自己的工单（队员模式下显示）
    const myStats = await store.getMyOrderStats(user.id)
    const memberStats = {
      total: myStats.total,
      processing: myStats.processing,
      completed: myStats.completed
    }

    this.setData({ user, stats, memberStats, loading: false })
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
