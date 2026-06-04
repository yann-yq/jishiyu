// pages/feedback/feedback.js
const app = getApp()

Component({
  data: {
    feedbackTypes: [
      { key: 'suggestion', label: '功能建议', icon: '💡' },
      { key: 'bug', label: '问题报告', icon: '🐛' },
      { key: 'other', label: '其他反馈', icon: '💬' }
    ],
    selectedType: '',
    description: '',
    contact: '',
    submitting: false
  },

  lifetimes: {
    attached() {
      const store = app.globalData.store
      const user = store.getCurrentUser()
      this.setData({
        contact: user ? (user.phone || '') : ''
      })
    }
  },

  methods: {
    navigateBack() {
      wx.navigateBack()
    },

    selectType(e) {
      this.setData({ selectedType: e.currentTarget.dataset.type })
    },

    onDescInput(e) {
      this.setData({ description: e.detail.value })
    },

    onContactInput(e) {
      this.setData({ contact: e.detail.value })
    },

    async submit() {
      if (!this.data.selectedType) {
        wx.showToast({ title: '请选择反馈类型', icon: 'none' })
        return
      }

      const desc = this.data.description.trim()
      if (!desc) {
        wx.showToast({ title: '请输入反馈内容', icon: 'none' })
        return
      }
      if (desc.length < 5) {
        wx.showToast({ title: '反馈内容至少5个字哦~', icon: 'none' })
        return
      }

      this.setData({ submitting: true })

      // 提交到 CloudBase
      try {
        const db = wx.cloud.database()
        await db.collection('feedbacks').add({
          data: {
            userName: app.globalData.userInfo ? app.globalData.userInfo.name || app.globalData.userInfo.nickName || '匿名' : '匿名',
            type: this.data.selectedType,
            description: this.data.description.trim(),
            contact: this.data.contact.trim(),
            images: [],
            status: 'pending',
            createdAt: new Date().toISOString()
          }
        })

        wx.showToast({ title: '感谢反馈！', icon: 'success', duration: 2000 })
        setTimeout(() => {
          wx.navigateBack()
        }, 2000)
      } catch (e) {
        console.error('反馈提交失败:', e)
        // CloudBase 不可用时，保存到本地
        try {
          const feedbacks = wx.getStorageSync('local_feedbacks') || []
          feedbacks.unshift({
            type: this.data.selectedType,
            description: this.data.description.trim(),
            contact: this.data.contact.trim(),
            createdAt: new Date().toISOString()
          })
          wx.setStorageSync('local_feedbacks', feedbacks)
          wx.showToast({ title: '感谢反馈！', icon: 'success', duration: 2000 })
          setTimeout(() => {
            wx.navigateBack()
          }, 2000)
        } catch (e2) {
          wx.showToast({ title: '提交失败，请重试', icon: 'none' })
        }
      }

      this.setData({ submitting: false })
    }
  }
})
