const app = getApp()

Component({
  data: {
    orderId: '',
    order: null,
    rating: 0,
    comment: '',
    submitting: false
  },

  lifetimes: {
    attached() {
      const pages = getCurrentPages()
      const currentPage = pages[pages.length - 1]
      const orderId = currentPage.options.id
      const store = app.globalData.store
      const order = store.getOrderById(orderId)
      this.setData({ orderId, order })
    }
  },

  methods: {
    setRating(e) {
      this.setData({ rating: parseInt(e.currentTarget.dataset.rating) })
    },

    onCommentInput(e) {
      this.setData({ comment: e.detail.value })
    },

    submitReview() {
      if (this.data.rating === 0) {
        wx.showToast({ title: '请选择评分', icon: 'none' })
        return
      }

      this.setData({ submitting: true })

      const store = app.globalData.store
      store.submitReview(this.data.orderId, this.data.rating, this.data.comment)

      wx.showToast({
        title: '评价成功，感谢反馈！',
        icon: 'success',
        duration: 1500
      })

      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  }
})
