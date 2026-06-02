const app = getApp()

Component({
  data: {
    order: null,
    role: 'student',
    statusMap: {},
    statusFlow: [],
    typeLabels: {},
    showProcessModal: false,
    processNote: ''
  },

  lifetimes: {
    attached() {
      const pages = getCurrentPages()
      const currentPage = pages[pages.length - 1]
      const options = currentPage.options || {}
      const orderId = options.id
      const role = options.role || 'student'

      const store = app.globalData.store
      let order = store.getOrderById(orderId)

      if (!order) {
        // 本地没有，延迟重试（等云端加载完）
        setTimeout(() => {
          const retry = store.getOrderById(orderId)
          if (retry) {
            this._initOrder(retry, role)
          } else {
            this._showNotFound()
          }
        }, 800)
        return
      }

      this._initOrder(order, role)
    }
  },

  methods: {
    _initOrder(order, role) {
      const store = app.globalData.store
      const typeLabels = {}
      store.getProblemTypes().forEach(t => { typeLabels[t.key] = t })

      const flowStatuses = ['pending_review', 'pending_accept', 'processing', 'completed', 'reviewed']
      let currentFlowIndex = flowStatuses.indexOf(order.status)
      if (currentFlowIndex === -1) currentFlowIndex = 0

      this.setData({
        order,
        role,
        currentFlowIndex,
        statusMap: store.getStatusMap(),
        statusFlow: store.getStatusFlow(),
        typeLabels
      })
    },

    _showNotFound() {
      this.setData({ order: null, error: true })
    },
    // 学生操作
    cancelOrder() {
      wx.showModal({
        title: '撤回工单',
        content: '确定要撤回吗？',
        confirmColor: '#E74C3C',
        success: (res) => {
          if (res.confirm) {
            const store = app.globalData.store
            store.cancelOrder(this.data.order.id)
            wx.showToast({ title: '已撤回', icon: 'success' })
            this.reload()
          }
        }
      })
    },

    goReview() {
      wx.navigateTo({ url: `/pages/shared/review/review?id=${this.data.order.id}` })
    },

    // 队员操作
    acceptOrder() {
      wx.showModal({
        title: '确认接单',
        content: '接单后请尽快联系报修学生',
        confirmColor: '#5B9BD5',
        success: (res) => {
          if (res.confirm) {
            const store = app.globalData.store
            store.acceptOrder(this.data.order.id)
            wx.showToast({ title: '接单成功', icon: 'success' })
            this.reload()
          }
        }
      })
    },

    markProcessing() {
      const store = app.globalData.store
      store.updateOrderStatus(this.data.order.id, 'processing', this.data.order.processNote)
      wx.showToast({ title: '状态更新', icon: 'success' })
      this.reload()
    },

    openProcessModal() {
      this.setData({ showProcessModal: true })
    },

    onProcessNoteInput(e) {
      this.setData({ processNote: e.detail.value })
    },

    submitComplete() {
      const store = app.globalData.store
      store.updateOrderStatus(this.data.order.id, 'completed', this.data.processNote || '已处理完成')
      wx.showToast({ title: '已完成', icon: 'success' })
      this.setData({ showProcessModal: false })
      this.reload()
    },

    // 顾问操作
    approveOrder() {
      wx.showModal({
        title: '审核通过',
        content: '放入工单大厅？',
        confirmColor: '#27AE60',
        success: (res) => {
          if (res.confirm) {
            const store = app.globalData.store
            store.reviewOrder(this.data.order.id, true, null)
            wx.showToast({ title: '已通过', icon: 'success' })
            this.reload()
          }
        }
      })
    },

    rejectOrder() {
      wx.showModal({
        title: '驳回工单',
        content: '确定驳回吗？',
        confirmColor: '#E74C3C',
        success: (res) => {
          if (res.confirm) {
            const store = app.globalData.store
            store.reviewOrder(this.data.order.id, false, null)
            wx.showToast({ title: '已驳回', icon: 'success' })
            this.reload()
          }
        }
      })
    },

    closeModal() {
      this.setData({ showProcessModal: false })
    },

    // 预览图片
    previewImage(e) {
      const idx = e.currentTarget.dataset.idx
      wx.previewImage({
        current: this.data.order.images[idx],
        urls: this.data.order.images
      })
    },

    goBack() {
      wx.navigateBack()
    },

    copyPhone(e) {
      wx.setClipboardData({ data: e.currentTarget.dataset.phone, success: () => wx.showToast({ title: '已复制', icon: 'none' }) })
    },

    callPhone(e) {
      wx.makePhoneCall({ phoneNumber: e.currentTarget.dataset.phone })
    },

    reload() {
      const store = app.globalData.store
      const order = store.getOrderById(this.data.order.id)
      const flowStatuses = ['pending_review', 'pending_accept', 'processing', 'completed', 'reviewed']
      let currentFlowIndex = flowStatuses.indexOf(order.status)
      if (currentFlowIndex === -1) currentFlowIndex = 0
      this.setData({ order, currentFlowIndex })
    }
  }
})
