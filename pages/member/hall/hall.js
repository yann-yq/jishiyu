const app = getApp()

Component({
  data: {
    role: 'member',
    orders: [],
    problemTypes: [],
    selectedType: 'all',
    statusMap: {},
    typeLabels: {}
  },

  lifetimes: {
    attached() {
      const store = app.globalData.store
      const problemTypes = store.getProblemTypes()
      const typeLabels = {}
      problemTypes.forEach(t => { typeLabels[t.key] = t })
      this.setData({
        problemTypes,
        statusMap: store.getStatusMap(),
        typeLabels
      })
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
      let orders = store.getOrdersByStatus('pending_accept')

      if (this.data.selectedType !== 'all') {
        orders = orders.filter(o => o.problemType === this.data.selectedType)
      }

      this.setData({ orders, statusMap: store.getStatusMap() })
    },

    filterType(e) {
      this.setData({ selectedType: e.currentTarget.dataset.type }, () => {
        this.loadOrders()
      })
    },

    acceptOrder(e) {
      const order = e.detail.order
      wx.showModal({
        title: '确认接单',
        content: `确定要接「${order.description.slice(0, 30)}...」这单吗？`,
        confirmColor: '#5B9BD5',
        success: (res) => {
          if (res.confirm) {
            const store = app.globalData.store
            const success = store.acceptOrder(order.id)
            if (success) {
              wx.showToast({ title: '接单成功', icon: 'success' })
              this.loadOrders()
            } else {
              wx.showToast({ title: '接单失败，工单状态已变更', icon: 'none' })
            }
          }
        }
      })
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
      const role = this.data.role || 'member'
      wx.navigateTo({ url: `/pages/shared/order-detail/order-detail?id=${orderId}&role=${role}` })
    }
  }
})
