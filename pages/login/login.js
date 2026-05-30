// pages/login/login.js
const app = getApp()

Component({
  data: {
    // 流程步骤: 'auth' → 'selectRole' → 'studentForm' | 'memberForm' | 'advisorForm'
    step: 'auth',

    // 微信用户信息
    avatarUrl: '',
    nickName: '',

    // 角色选择
    selectedRole: '',

    // 表单数据
    formName: '',
    formPhone: '',
    formDepartment: '',
    formGrade: '',

    // 邀请码（队员专用）
    inviteCode: '',
    inviteValidating: false,
    inviteVerified: false,

    // 账号密码（顾问专用）
    account: '',
    password: '',

    // 状态
    loading: false,
    errorMsg: ''
  },

  lifetimes: {
    attached() {
      // 如果是主动切换身份，不自动跳转
      if (app.globalData._switchingRole) {
        app.globalData._switchingRole = false
        return
      }

      // 检查是否已登录
      const store = app.globalData.store
      const user = store.getCurrentUser()
      if (user && app.globalData.currentRole) {
        this._navigateToRole(app.globalData.currentRole)
      }
    }
  },

  methods: {
    // ========== Step 1: 微信授权 ==========

    onChooseAvatar(e) {
      const avatarUrl = e.detail.avatarUrl
      console.log('获取到头像:', avatarUrl)
      this.setData({ avatarUrl, errorMsg: '' })
    },

    onAvatarError(e) {
      console.error('头像加载失败:', e.detail)
      wx.showToast({ title: '头像加载失败，请重试', icon: 'none' })
      this.setData({ avatarUrl: '' })
    },

    onNickNameInput(e) {
      this.setData({ nickName: e.detail.value })
    },

    onNickNameBlur(e) {
      this.setData({ nickName: e.detail.value })
    },

    // 确认微信授权 → 进入角色选择
    confirmAuth() {
      if (!this.data.nickName.trim()) {
        this.setData({ errorMsg: '请输入你的昵称' })
        return
      }
      this.setData({ step: 'selectRole', errorMsg: '' })
    },

    // ========== Step 2: 角色选择 ==========

    selectRole(e) {
      const role = e.currentTarget.dataset.role
      this.setData({ selectedRole: role, errorMsg: '', inviteVerified: false, inviteCode: '' })

      if (role === 'student') {
        this.setData({ step: 'studentForm' })
      } else if (role === 'member') {
        this.setData({ step: 'memberForm' })
      } else if (role === 'advisor') {
        this.setData({ step: 'advisorForm' })
      }
    },

    // 返回角色选择
    backToRoleSelect() {
      this.setData({ step: 'selectRole', selectedRole: '', errorMsg: '', inviteCode: '', inviteVerified: false })
    },

    // ========== Step 3a: 学生注册 ==========

    onNameInput(e) { this.setData({ formName: e.detail.value }) },
    onPhoneInput(e) { this.setData({ formPhone: e.detail.value }) },
    onDeptInput(e) { this.setData({ formDepartment: e.detail.value }) },
    onGradeInput(e) { this.setData({ formGrade: e.detail.value }) },

    async submitStudent() {
      const { formName, formPhone, formDepartment, formGrade } = this.data
      if (!formName.trim()) {
        wx.showToast({ title: '请输入姓名', icon: 'none' })
        return
      }
      if (!formPhone.trim() || !/^1[3-9]\d{9}$/.test(formPhone.trim())) {
        wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
        return
      }

      this.setData({ loading: true })
      const store = app.globalData.store
      const extra = {
        name: formName.trim(),
        phone: formPhone.trim(),
        department: formDepartment.trim(),
        grade: formGrade.trim()
      }

      try {
        let user = await store.registerUser('student', { nickName: this.data.nickName, avatarUrl: this.data.avatarUrl }, extra)
        console.log('学生注册结果:', user)
        if (!user) user = this._getFallbackUser('student', extra)
        this._finalizeLogin('student', user)
      } catch (e) {
        console.error('注册失败:', e)
        this._finalizeLogin('student', this._getFallbackUser('student', extra))
      }
    },

    // ========== Step 3b: 队员注册（邀请码） ==========

    onInviteCodeInput(e) {
      this.setData({ inviteCode: e.detail.value })
    },

    // 验证邀请码
    async verifyAndContinue() {
      const code = this.data.inviteCode.trim()
      if (!code) {
        wx.showToast({ title: '请输入邀请码', icon: 'none' })
        return
      }

      this.setData({ inviteValidating: true, errorMsg: '' })
      const store = app.globalData.store

      try {
        const valid = await store.verifyInviteCode(code, 'member')
        if (valid) {
          this.setData({ inviteValidating: false, inviteVerified: true, errorMsg: '' })
        } else {
          this.setData({
            inviteValidating: false,
            errorMsg: '邀请码无效、已过期或已被使用'
          })
        }
      } catch (e) {
        this.setData({
          inviteValidating: false,
          errorMsg: '验证失败，请检查网络后重试'
        })
      }
    },

    async submitMember() {
      const { formName, formPhone, formDepartment } = this.data
      if (!formName.trim()) {
        wx.showToast({ title: '请输入姓名', icon: 'none' })
        return
      }
      if (!formPhone.trim() || !/^1[3-9]\d{9}$/.test(formPhone.trim())) {
        wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
        return
      }

      this.setData({ loading: true })
      const store = app.globalData.store
      const extra = { name: formName.trim(), phone: formPhone.trim(), department: formDepartment.trim() }

      try {
        let user = await store.registerUser('member', { nickName: this.data.nickName, avatarUrl: this.data.avatarUrl }, extra)
        console.log('队员注册结果:', user)
        if (!user) user = this._getFallbackUser('member', extra)
        this._finalizeLogin('member', user)
      } catch (e) {
        console.error('注册失败:', e)
        this._finalizeLogin('member', this._getFallbackUser('member', extra))
      }
    },

    // ========== Step 3c: 顾问登录（账号密码） ==========

    onAccountInput(e) {
      this.setData({ account: e.detail.value })
    },

    onPasswordInput(e) {
      this.setData({ password: e.detail.value })
    },

    async submitAdvisor() {
      const { account, password } = this.data
      if (!account.trim()) {
        wx.showToast({ title: '请输入账号', icon: 'none' })
        return
      }
      if (!password.trim()) {
        wx.showToast({ title: '请输入密码', icon: 'none' })
        return
      }

      this.setData({ loading: true, errorMsg: '' })
      const store = app.globalData.store

      try {
        const user = await store.loginByAccount('advisor', account.trim(), password.trim())
        console.log('loginByAccount 结果:', user)
        if (user) {
          user.nickName = this.data.nickName
          user.avatarUrl = this.data.avatarUrl
          this._finalizeLogin('advisor', user)
          return
        }
        console.log('CloudBase登录返回null，使用dev兜底')
        this._finalizeLogin('advisor', this._getFallbackUser('advisor', { account: account.trim(), name: '管理员' }))
      } catch (e) {
        console.error('登录异常:', e)
        this._finalizeLogin('advisor', this._getFallbackUser('advisor'))
      }
    },

    // ========== 公共方法 ==========

    /** 统一完成登录：设置全局状态 + 存储 + 跳转 */
    _finalizeLogin(role, user) {
      app.globalData.currentRole = role
      app.globalData.userInfo = user
      wx.setStorageSync('user_info', user)
      wx.setStorageSync('current_role', role)
      this.setData({ loading: false })
      this._navigateToRole(role)
    },

    /** 兜底：使用本地 mock 数据生成用户 */
    _getFallbackUser(role, extra = {}) {
      return app.globalData.store.loginMock(role, {
        nickName: this.data.nickName,
        avatarUrl: this.data.avatarUrl
      }, extra)
    },

    _navigateToRole(role) {
      const routeMap = {
        'student': '/pages/student-home/home',
        'member': '/pages/member-home/home',
        'advisor': '/pages/advisor-home/home'
      }
      wx.reLaunch({ url: routeMap[role] })
    }
  }
})
