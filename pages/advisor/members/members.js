const app = getApp()

Component({
  data: {
    members: [],
    loading: true,

    // 邀请码
    showInviteList: false,
    inviteCodes: [],
    showCreateModal: false,
    createRole: 'member',
    createMaxUses: 1,
    createExpireDays: 7,
    generatedCode: '',
    creating: false
  },

  lifetimes: {
    attached() { this._loadMembers() }
  },

  pageLifetimes: {
    show() { this._loadMembers() }
  },

  methods: {
    async _loadMembers() {
      this.setData({ loading: true })
      const store = app.globalData.store
      const [members, inviteCodes] = await Promise.all([
        store.getMembersFromCloud(),
        store.getInviteCodes()
      ])
      this.setData({ members, inviteCodes, loading: false })
    },

    // ===== 邀请码 =====
    toggleInviteList() {
      this.setData({ showInviteList: !this.data.showInviteList })
    },

    showCreateInvite() {
      this.setData({
        showCreateModal: true,
        createRole: 'member',
        createMaxUses: 1,
        createExpireDays: 7,
        generatedCode: ''
      })
    },

    closeCreateModal() {
      this.setData({ showCreateModal: false, generatedCode: '' })
    },

    selectRole(e) {
      this.setData({ createRole: e.currentTarget.dataset.role })
    },

    onMaxUsesInput(e) {
      this.setData({ createMaxUses: parseInt(e.detail.value) || 1 })
    },

    onExpireInput(e) {
      this.setData({ createExpireDays: parseInt(e.detail.value) || 7 })
    },

    async doCreateInvite() {
      this.setData({ creating: true })
      const store = app.globalData.store
      const code = await store.generateInviteCode(
        this.data.createRole,
        this.data.createMaxUses,
        this.data.createExpireDays
      )
      this.setData({ creating: false })

      if (code) {
        this.setData({ generatedCode: code })
        wx.showToast({ title: '邀请码已生成', icon: 'success' })
        // 刷新列表
        const inviteCodes = await store.getInviteCodes()
        this.setData({ inviteCodes, showInviteList: true })
      } else {
        wx.showToast({ title: '生成失败，请重试', icon: 'none' })
      }
    },

    noop() {}
  }
})
