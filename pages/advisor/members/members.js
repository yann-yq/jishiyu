const app = getApp()

Component({
  data: {
    members: [],
    loading: true
  },

  lifetimes: {
    attached() {
      this._loadMembers()
    }
  },

  pageLifetimes: {
    show() {
      this._loadMembers()
    }
  },

  methods: {
    async _loadMembers() {
      this.setData({ loading: true })
      const store = app.globalData.store
      const members = await store.getMembersFromCloud()
      console.log('[队员管理] 云端队员:', members)
      this.setData({ members, loading: false })
    }
  }
})
