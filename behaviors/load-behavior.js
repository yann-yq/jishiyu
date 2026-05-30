/**
 * 列表加载公共 Behavior
 * 封装 onRefresh / switchTab / goDetail 等重复模式
 * 使用此 Behavior 的页面需实现 loadOrders() 方法
 */
module.exports = Behavior({
  methods: {
    /** 下拉刷新 */
    onRefresh() {
      this.loadOrders()
      setTimeout(() => {
        this.setData({ refresherTriggered: false })
      }, 500)
    },

    /** 切换 tab */
    switchTab(e) {
      this.setData({ activeTab: e.currentTarget.dataset.key }, () => {
        this.loadOrders()
      })
    },

    /** 跳转工单详情 — 子类需在 data 中设置 role */
    goDetail(e) {
      const orderId = (e.detail && e.detail.order) ? e.detail.order.id : e.currentTarget.dataset.id
      const role = this.data.role || 'student'
      wx.navigateTo({ url: `/pages/shared/order-detail/order-detail?id=${orderId}&role=${role}` })
    }
  }
})
