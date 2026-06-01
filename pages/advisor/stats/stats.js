const app = getApp()

Component({
  data: {
    stats: {},
    typeStats: [],
    maxTypeCount: 1,
    memberStats: [],
    statusStats: [],
    chartTypeData: [],
    chartStatusData: [],
    maxStatusCount: 1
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

      // 格式化 Canvas 柱状图数据
      const typeColors = ['#5B9BD5', '#F39C12', '#27AE60', '#E67E22', '#E74C3C', '#8E44AD']
      const chartTypeData = typeStats.map((t, i) => ({
        label: t.label,
        value: t.count,
        color: typeColors[i % typeColors.length]
      }))

      const statusColors = ['#F39C12', '#3498DB', '#E67E22', '#27AE60', '#2ECC71', '#E74C3C', '#BDC3C7']
      const chartStatusData = statusList.map((s, i) => ({
        label: s.label,
        value: s.count,
        color: statusColors[i % statusColors.length]
      }))
      const maxStatusCount = Math.max(...statusList.map(s => s.count), 1)

      this.setData({
        stats,
        typeStats,
        maxTypeCount,
        memberStats,
        statusStats: statusList.map(s => ({ ...s, percent: Math.round(s.count / total * 100) })),
        chartTypeData,
        chartStatusData,
        maxStatusCount
      })

      // 数字滚动计数
      this._animateNumbers({ total: 0, pendingReview: 0, processing: 0, completed: 0 }, stats)
    },

    _animateNumbers(from, toObj) {
      const steps = 15
      const interval = 30
      let step = 0
      const keys = Object.keys(from)
      const timer = setInterval(() => {
        step++
        const progress = step / steps
        const eased = 1 - Math.pow(1 - progress, 3)
        const data = {}
        keys.forEach(k => {
          data[`stats.${k}`] = Math.round((from[k] || 0) + ((toObj[k] || 0) - (from[k] || 0)) * eased)
        })
        this.setData(data)
        if (step >= steps) clearInterval(timer)
      }, interval)
    },

    onRefresh() {
      this.loadStats()
      setTimeout(() => {
        this.setData({ refresherTriggered: false })
      }, 500)
    }
  }
})
