Component({
  data: {
    swiping: false,
    startY: 0
  },

  methods: {
    onTouchStart(e) {
      this.setData({ startY: e.touches[0].clientY })
    },

    onTouchMove(e) {
      const deltaY = this.data.startY - e.touches[0].clientY
      if (deltaY > 0) {
        this.setData({ swiping: true })
      }
    },

    onTouchEnd(e) {
      const deltaY = this.data.startY - e.changedTouches[0].clientY
      if (deltaY > 60) {
        wx.redirectTo({ url: '/pages/login/login' })
      } else {
        this.setData({ swiping: false })
      }
    },

    skipSplash() {
      wx.redirectTo({ url: '/pages/login/login' })
    }
  }
})
