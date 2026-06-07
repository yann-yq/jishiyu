const app = getApp()

Component({
  data: {
    role: 'student',
    orders: [],
    statusMap: {},
    activeTab: 'all',
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'pending_review', label: '待审核' },
      { key: 'pending_accept', label: '待接单' },
      { key: 'processing', label: '处理中' },
      { key: 'completed', label: '已完成' },
      { key: 'reviewed', label: '已评价' }
    ]
  },

  lifetimes: {
    attached() {
      const store = app.globalData.store
      this.setData({ statusMap: store.getStatusMap() })
      this.loadOrders()
    }
  },

  pageLifetimes: {
    show() {
      this.loadOrders()
    }
  },

  methods: {
    loadOrders() {
      const store = app.globalData.store
      const user = store.getCurrentUser()
      if (!user) return
      let orders = store.getOrdersByStudent(user.id)

      if (this.data.activeTab !== 'all') {
        orders = orders.filter(o => o.status === this.data.activeTab)
      }

      const problemTypes = store.getProblemTypes()
      const typeLabels = {}
      problemTypes.forEach(t => { typeLabels[t.key] = t })

      this.setData({ orders, statusMap: store.getStatusMap(), typeLabels })
    },

    cancelOrder(e) {
      const orderId = e.currentTarget.dataset.id
      wx.showModal({
        title: '撤回工单',
        content: '确定要撤回该工单吗？撤回后将无法恢复。',
        confirmColor: '#E74C3C',
        success: (res) => {
          if (res.confirm) {
            const store = app.globalData.store
            store.cancelOrder(orderId)
            wx.showToast({ title: '已撤回', icon: 'success' })
            this.loadOrders()
          }
        }
      })
    },

    goReview(e) {
      const orderId = e.currentTarget.dataset.id
      wx.navigateTo({ url: `/pages/shared/review/review?id=${orderId}` })
    },

    onRefresh() {
      this.loadOrders()
      setTimeout(() => this.setData({ refresherTriggered: false }), 500)
    },

    switchTab(e) {
      this.setData({ activeTab: e.currentTarget.dataset.key }, () => this.loadOrders())
    },

    goDetail(e) {
      const orderId = (e.detail && e.detail.order) ? e.detail.order.id : e.currentTarget.dataset.id
      const role = this.data.role || 'student'
      wx.navigateTo({ url: `/pages/shared/order-detail/order-detail?id=${orderId}&role=${role}` })
    }
  }
})
