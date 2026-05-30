const app = getApp()

Component({
  data: {
    members: []
  },

  lifetimes: {
    show() {
      const store = app.globalData.store
      this.setData({ members: store.getMemberStats() })
    }
  },

  methods: {
    // 保留用于后续扩展（添加/移除队员）
  }
})
