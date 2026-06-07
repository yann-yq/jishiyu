const app = getApp()

Component({
  data: {
    role: 'member',
    orders: [],
    activeTab: 'all',
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'processing', label: '处理中' },
      { key: 'completed', label: '已完成' },
      { key: 'reviewed', label: '已评价' }
    ],
    showProcessModal: false,
    processNote: '',
    currentOrderId: null
  },

  lifetimes: {
    attached() {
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
      let orders = store.getOrdersByMember(user.id)

      if (this.data.activeTab !== 'all') {
        orders = orders.filter(o => o.status === this.data.activeTab)
      }

      const problemTypes = store.getProblemTypes()
      const typeLabels = {}
      problemTypes.forEach(t => { typeLabels[t.key] = t })

      this.setData({ orders, statusMap: store.getStatusMap(), typeLabels })
    },

    openProcessModal(e) {
      const orderId = e.detail.order.id
      this.setData({ showProcessModal: true, currentOrderId: orderId, processNote: '' })
    },

    onProcessNoteInput(e) {
      this.setData({ processNote: e.detail.value })
    },

    submitComplete() {
      const store = app.globalData.store
      store.updateOrderStatus(
        this.data.currentOrderId,
        'completed',
        this.data.processNote || '已处理完成'
      )
      wx.showToast({ title: '已完成', icon: 'success' })
      this.setData({ showProcessModal: false, currentOrderId: null })
      this.loadOrders()
    },

    closeModal() {
      this.setData({ showProcessModal: false })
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
