// pages/student-home/home.js
const app = getApp()

Page({
  data: {
    user: null,
    announcements: [],
    todayCount: 0,
    waitCount: 0,
    loading: true
  },

  onLoad() { this.loadData() },

  onShow() { this.loadData() },

  loadData() {
    const store = app.globalData.store
    const user = store.getCurrentUser()
    if (!user) return
    const stats = store.getDashboardStats()
    const orders = store.getOrdersByStudent(user.id)
    const announcements = store.getAnnouncements().filter(a => a.pinned)
    this.setData({
      user,
      announcements,
      todayCount: stats.todayNew,
      waitCount: orders.filter(o => o.status !== 'cancelled' && o.status !== 'rejected' && o.status !== 'reviewed').length,
      loading: false
    })
  },

  goSubmit(e) {
    const type = e?.currentTarget?.dataset?.type
    const desc = e?.currentTarget?.dataset?.desc
    let url = '/pages/student/submit/submit'
    if (type) {
      url += `?type=${encodeURIComponent(type)}&desc=${encodeURIComponent(desc || '')}`
    }
    wx.navigateTo({ url })
  },
  goOrders() { wx.navigateTo({ url: '/pages/student/orders/orders' }) },
  goFAQ() { wx.navigateTo({ url: '/pages/student/faq/faq' }) },
  goProfile() { wx.navigateTo({ url: '/pages/profile/profile' }) },
  goAIChat() { wx.navigateTo({ url: '/pages/shared/ai-chat/ai-chat' }) },

  switchRole() {
    app.globalData._switchingRole = true
    wx.reLaunch({ url: '/pages/login/login' })
  }
})
