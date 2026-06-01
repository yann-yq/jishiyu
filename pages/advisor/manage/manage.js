const app = getApp()
const util = require('../../../utils/util.js')

Component({
  behaviors: [require('../../../behaviors/load-behavior.js')],

  data: {
    role: 'advisor',
    orders: [],
    members: [],
    activeTab: 'all',
    searchKeyword: '',
    searchHistory: [],
    showAssignModal: false,
    currentOrderId: '',
    showHistory: false,
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'pending_review', label: '待审核' },
      { key: 'pending_accept', label: '待接单' },
      { key: 'processing', label: '处理中' },
      { key: 'completed', label: '已完成' }
    ]
  },

  lifetimes: {
    attached() {
      const store = app.globalData.store
      this.setData({ searchHistory: util.getSearchHistory() })
      this._loadMembers()
    },
    show() {
      this.loadOrders()
      this.setData({ searchHistory: util.getSearchHistory() })
      this._loadMembers()
    }
  },

  methods: {
    loadOrders() {
      const store = app.globalData.store
      let orders

      if (this.data.searchKeyword) {
        orders = store.searchOrders(this.data.searchKeyword)
      } else if (this.data.activeTab === 'all') {
        orders = store.getAllOrders()
      } else {
        orders = store.getOrdersByStatus(this.data.activeTab)
      }

      this.setData({ orders, statusMap: store.getStatusMap() })
    },

    async _loadMembers() {
      const store = app.globalData.store
      const members = await store.getMembersFromCloud()
      this.setData({ members })
    },

    onSearchInput(e) {
      const val = e.detail.value
      this.setData({ searchKeyword: val, showHistory: val === '' && this.data.searchHistory.length > 0 })
      if (val === '') this.loadOrders()
    },

    onSearch() {
      const kw = this.data.searchKeyword.trim()
      if (kw) {
        util.saveSearchHistory(kw)
        this.setData({ searchHistory: util.getSearchHistory(), showHistory: false })
      }
      this.loadOrders()
    },

    selectHistory(e) {
      const kw = e.currentTarget.dataset.keyword
      this.setData({ searchKeyword: kw, showHistory: false })
      this.loadOrders()
    },

    clearHistory() {
      wx.showModal({
        title: '清除历史',
        content: '确定清除所有搜索记录？',
        confirmColor: '#E74C3C',
        success: (res) => {
          if (res.confirm) {
            util.clearSearchHistory()
            this.setData({ searchHistory: [], showHistory: false })
          }
        }
      })
    },

    // 审核通过 → 放入大厅
    approveOrder(e) {
      const orderId = e.currentTarget.dataset.id
      wx.showModal({
        title: '审核通过',
        content: '确认审核通过该工单？',
        confirmColor: '#27AE60',
        success: (res) => {
          if (res.confirm) {
            const store = app.globalData.store
            store.reviewOrder(orderId, true, null)  // 不指定队员，放入大厅
            wx.showToast({ title: '已通过', icon: 'success' })
            this.loadOrders()
          }
        }
      })
    },

    // 审核通过 → 指定队员
    assignOrder(e) {
      const orderId = e.currentTarget.dataset.id
      this.setData({ showAssignModal: true, currentOrderId: orderId })
    },

    assignToMember(e) {
      const memberId = e.currentTarget.dataset.id
      const store = app.globalData.store
      store.reviewOrder(this.data.currentOrderId, true, memberId)
      wx.showToast({ title: '已分配', icon: 'success' })
      this.setData({ showAssignModal: false, currentOrderId: '' })
      this.loadOrders()
    },

    // 驳回
    rejectOrder(e) {
      const orderId = e.currentTarget.dataset.id
      wx.showModal({
        title: '驳回工单',
        content: '确定驳回该工单吗？驳回后学生需重新提交。',
        confirmColor: '#E74C3C',
        success: (res) => {
          if (res.confirm) {
            const store = app.globalData.store
            store.reviewOrder(orderId, false, null)
            wx.showToast({ title: '已驳回', icon: 'success' })
            this.loadOrders()
          }
        }
      })
    },

    closeModal() {
      this.setData({ showAssignModal: false, currentOrderId: '' })
    }
  }
})
