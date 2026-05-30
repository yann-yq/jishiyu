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
    show() {
      this.loadStats()
    }
  },

  methods: {
    loadStats() {
      const store = app.globalData.store
      const stats = store.getDashboardStats()
      const typeStats = store.getProblemTypeStats()
      const memberStats = store.getMemberStats()
      const allOrders = store.getAllOrders()

      // 计算最大类型数量用于柱状图百分比
      const maxTypeCount = Math.max(...typeStats.map(t => t.count), 1)

      // 状态分布
      const statusCounts = {}
      allOrders.forEach(o => {
        statusCounts[o.status] = (statusCounts[o.status] || 0) + 1
      })
      const statusList = [
        { key: 'pending_review', label: '待审核', count: statusCounts['pending_review'] || 0 },
        { key: 'pending_accept', label: '待接单', count: statusCounts['pending_accept'] || 0 },
        { key: 'processing', label: '处理中', count: statusCounts['processing'] || 0 },
        { key: 'completed', label: '已完成', count: statusCounts['completed'] || 0 },
        { key: 'reviewed', label: '已评价', count: statusCounts['reviewed'] || 0 },
        { key: 'rejected', label: '已驳回', count: statusCounts['rejected'] || 0 },
        { key: 'cancelled', label: '已取消', count: statusCounts['cancelled'] || 0 }
      ]

      const total = allOrders.length || 1

      this.setData({
        stats,
        typeStats,
        maxTypeCount,
        memberStats,
        statusStats: statusList.map(s => ({ ...s, percent: Math.round(s.count / total * 100) }))
      })
    },

    onRefresh() {
      this.loadStats()
      setTimeout(() => {
        this.setData({ refresherTriggered: false })
      }, 500)
    }
  }
})
