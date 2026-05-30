const app = getApp()

Component({
  data: {
    faqs: [],
    announcements: [],
    activePanel: ''
  },

  lifetimes: {
    attached() {
      const store = app.globalData.store
      this.setData({
        faqs: store.getFAQs(),
        announcements: store.getAnnouncements()
      })
    }
  },

  methods: {
    togglePanel(e) {
      const id = e.currentTarget.dataset.id
      this.setData({
        activePanel: this.data.activePanel === id ? '' : id
      })
    },

    goSubmit() {
      wx.navigateTo({ url: '/pages/student/submit/submit' })
    }
  }
})
