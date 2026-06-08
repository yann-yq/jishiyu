const app = getApp()

Component({
  data: {
    problemTypes: [],
    selectedType: '',
    description: '',
    computerModel: '',
    contact: '',
    expectTime: '',
    images: [],
    submitting: false,

    // 快速模板传参
    templateType: '',
    templateDesc: ''
  },

  lifetimes: {
    attached() {
      const store = app.globalData.store
      this.setData({ problemTypes: store.getProblemTypes() })

      // 接收快速模板参数
      const pages = getCurrentPages()
      const currentPage = pages[pages.length - 1]
      const options = currentPage.options || {}
      if (options.type) {
        this.setData({
          templateType: options.type,
          templateDesc: options.desc || '',
          selectedType: options.type,
          description: options.desc || ''
        })
      }
    }
  },

  methods: {
    selectType(e) {
      this.setData({ selectedType: e.currentTarget.dataset.type })
    },

    onDescInput(e) {
      this.setData({ description: e.detail.value })
    },

    onModelInput(e) {
      this.setData({ computerModel: e.detail.value })
    },

    onContactInput(e) {
      this.setData({ contact: e.detail.value })
    },

    onTimeSelect(e) {
      this.setData({ expectTime: e.detail.value })
    },

    chooseImage() {
      const len = 3 - this.data.images.length
      if (len <= 0) {
        wx.showToast({ title: '最多上传3张', icon: 'none' })
        return
      }
      wx.chooseImage({
        count: len,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          this.setData({ images: [...this.data.images, ...res.tempFilePaths] })
        }
      })
    },

    removeImage(e) {
      const idx = e.currentTarget.dataset.idx
      const images = this.data.images
      images.splice(idx, 1)
      this.setData({ images })
    },

    previewImage(e) {
      const idx = e.currentTarget.dataset.idx
      wx.previewImage({
        current: this.data.images[idx],
        urls: this.data.images
      })
    },

    async uploadImages(tempFilePaths) {
      if (!tempFilePaths || tempFilePaths.length === 0) return []
      const uploadPromises = tempFilePaths.map((filePath, i) => {
        const ext = (filePath.match(/\.\w+$/) || ['.jpg'])[0]
        return wx.cloud.uploadFile({
          cloudPath: `orders/${Date.now()}-${i}${ext}`,
          filePath
        }).then(res => res.fileID).catch(err => {
          console.error(`图片上传失败 [${i}]:`, err)
          return null
        })
      })
      const results = await Promise.all(uploadPromises)
      return results.filter(id => id !== null)
    },

    async submit() {
      // 防重复提交
      if (this.data.submitting) return

      if (!this.data.selectedType) {
        wx.showToast({ title: '请选择问题类型', icon: 'none' })
        return
      }
      const desc = this.data.description.trim()
      if (!desc) {
        wx.showToast({ title: '请描述故障情况', icon: 'none' })
        return
      }
      if (desc.length < 5) {
        wx.showToast({ title: '故障描述至少5个字哦~', icon: 'none' })
        return
      }
      const contact = this.data.contact.trim()
      if (!contact) {
        wx.showToast({ title: '请填写联系方式', icon: 'none' })
        return
      }
      const isPhone = /^1[3-9]\d{9}$/.test(contact)
      const isLandline = /^\d{3,4}-?\d{7,8}$/.test(contact)
      const isWechat = /^[a-zA-Z][a-zA-Z0-9_-]{5,19}$/.test(contact)
      if (!isPhone && !isLandline && !isWechat && contact.length < 5) {
        wx.showToast({ title: '请填写正确的手机号或微信号', icon: 'none' })
        return
      }

      this.setData({ submitting: true })

      // 订阅消息授权请求（已禁用）
      // 个人开发者限制：只能使用一次性订阅消息
      // 如需启用，请先在微信公众平台申请订阅消息模板
      // try {
      //   const tmplIds = require('../../../utils/notify-config').SUBSCRIBE_TEMPLATES
      //   wx.requestSubscribeMessage({
      //     tmplIds: [tmplIds.orderUpdate],
      //     success(res) { /* res[tmplId] = 'accept' | 'reject' | 'ban' */ },
      //     fail(err) { console.warn('[subscribe] request failed:', err) }
      //   })
      // } catch (e) { /* notify-config 不存在时静默跳过 */ }

      // 上传图片到 CloudBase Storage
      let imageFileIDs = this.data.images
      if (this.data.images.length > 0) {
        wx.showLoading({ title: '正在上传图片...', mask: true })
        try {
          imageFileIDs = await this.uploadImages(this.data.images)
        } catch (e) {
          console.error('图片上传异常:', e)
        } finally {
          wx.hideLoading()
        }
      }

      const store = app.globalData.store
      const order = store.submitOrder({
        problemType: this.data.selectedType,
        description: this.data.description.trim(),
        computerModel: this.data.computerModel.trim(),
        contact: this.data.contact.trim(),
        expectTime: this.data.expectTime,
        images: imageFileIDs
      })

      if (!order) {
        this.setData({ submitting: false })
        wx.showToast({ title: '提交失败，请重试', icon: 'none' })
        return
      }

      wx.showToast({
        title: '提交成功',
        icon: 'success',
        duration: 1500
      })

      setTimeout(() => {
        wx.redirectTo({
          url: `/pages/shared/order-detail/order-detail?id=${order.id}&role=student`
        })
      }, 1500)
    }
  }
})
