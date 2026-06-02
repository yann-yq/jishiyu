const app = getApp()

Component({
  data: {
    stats: {},
    typeStats: [],
    maxTypeCount: 1,
    memberStats: [],
    statusStats: []
  },

  lifetimes: {
    attached() { this.loadStats() }
  },

  pageLifetimes: {
    show() { this.loadStats() }
  },

  methods: {
    async loadStats() {
      const store = app.globalData.store

      // 使用本地实时数据（所有操作同步更新本地数组）
      const stats = store.getDashboardStats()
      const memberStats = await store.getMembersFromCloud()

      // 工单类型统计
      const typeStats = store.getProblemTypeStats()

      // 状态统计（从本地 orders 直接计算）
      const allOrders = store.getAllOrders()
      const statusStats = Object.entries(store.getStatusMap()).map(([key, val]) => ({
        key, label: val.label, color: val.color,
        count: allOrders.filter(o => o.status === key).length
      }))

      const maxTypeCount = Math.max(...typeStats.map(t => t.count), 1)
      this.setData({ stats, typeStats, maxTypeCount, memberStats, statusStats })
    },

    onRefresh() {
      this.loadStats()
      setTimeout(() => { this.setData({ refresherTriggered: false }) }, 500)
    }
  }
})
