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
    attached() {
      this.loadStats()
    }
  },

  pageLifetimes: {
    show() {
      this.loadStats()
    }
  },

  methods: {
    async loadStats() {
      const store = app.globalData.store
      const stats = store.getDashboardStats()
      const typeStats = store.getProblemTypeStats()
      const memberStats = await store.getMembersFromCloud()
      const allOrders = store.getAllOrders()

      const maxTypeCount = Math.max(...typeStats.map(t => t.count), 1)

      // 状态分布
      const statusCounts = {}
      allOrders.forEach(o => {
        statusCounts[o.status] = (statusCounts[o.status] || 0) + 1
      })
      const statusDefs = [
        { key: 'pending_review', label: '待审核', color: '#F39C12' },
        { key: 'pending_accept', label: '待接单', color: '#3498DB' },
        { key: 'processing', label: '处理中', color: '#E67E22' },
        { key: 'completed', label: '已完成', color: '#27AE60' },
        { key: 'reviewed', label: '已评价', color: '#2ECC71' },
        { key: 'rejected', label: '已驳回', color: '#E74C3C' },
        { key: 'cancelled', label: '已取消', color: '#BDC3C7' }
      ]
      const total = allOrders.length || 1
      const statusStats = statusDefs.map(s => ({
        ...s,
        count: statusCounts[s.key] || 0,
        percent: Math.round((statusCounts[s.key] || 0) / total * 100)
      }))

      this.setData({ stats, typeStats, maxTypeCount, memberStats, statusStats })
    },

    onRefresh() {
      this.loadStats()
      setTimeout(() => {
        this.setData({ refresherTriggered: false })
      }, 500)
    }
  }
})
