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

    // 学生模式：'register' | 'login'
    studentMode: 'register',

    // 登录安全：5次失败锁30秒
    loginAttempts: 0,
    loginLockUntil: 0,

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

    toggleStudentMode() {
      const mode = this.data.studentMode === 'login' ? 'register' : 'login'
      this.setData({ studentMode: mode, errorMsg: '' })
    },

    async submitStudent() {
      const { formName, formPhone, formDepartment, formGrade, studentMode } = this.data
      if (!formName.trim()) {
        wx.showToast({ title: '请输入姓名', icon: 'none' })
        return
      }

      this.setData({ loading: true })
      const store = app.globalData.store

      // 登录模式：直接用姓名查找已有账号
      if (studentMode === 'login') {
        try {
          const user = await store.loginStudent(formName.trim(), formPhone.trim())
          if (user) {
            user.nickName = this.data.nickName
            user.avatarUrl = this.data.avatarUrl
            this._finalizeLogin('student', user)
            return
          }
          wx.showToast({ title: '未找到账号，请先注册', icon: 'none' })
          this.setData({ loading: false })
          return
        } catch (e) {
          console.error('学生登录失败:', e)
          wx.showToast({ title: '登录失败，请重试', icon: 'none' })
          this.setData({ loading: false })
          return
        }
      }

      // 注册模式
      if (!formPhone.trim() || !/^1[3-9]\d{9}$/.test(formPhone.trim())) {
        wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
        this.setData({ loading: false })
        return
      }
      const extra = {
        name: formName.trim(),
        phone: formPhone.trim(),
        department: formDepartment.trim(),
        grade: formGrade.trim()
      }
      try {
        let user = await store.registerUser('student', { nickName: this.data.nickName, avatarUrl: this.data.avatarUrl }, extra)
        if (!user) {
          wx.showToast({ title: '注册失败，请重试', icon: 'none' })
          this.setData({ loading: false })
          return
        }
        this._finalizeLogin('student', user)
      } catch (e) {
        console.error('注册失败:', e)
        wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
        this.setData({ loading: false })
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
        if (!user) {
          wx.showToast({ title: '注册失败，请重试', icon: 'none' })
          this.setData({ loading: false })
          return
        }
        this._finalizeLogin('member', user)
      } catch (e) {
        console.error('注册失败:', e)
        wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
        this.setData({ loading: false })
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

      // 防暴力破解锁定检查
      if (Date.now() < this.data.loginLockUntil) {
        const sec = Math.ceil((this.data.loginLockUntil - Date.now()) / 1000)
        wx.showToast({ title: `请${sec}秒后再试`, icon: 'none' })
        return
      }

      this.setData({ loading: true, errorMsg: '' })
      const store = app.globalData.store

      try {
        const user = await store.loginByAccount('advisor', account.trim(), password.trim())
        if (user) {
          user.nickName = this.data.nickName
          user.avatarUrl = this.data.avatarUrl
          this.setData({ loginAttempts: 0, loginLockUntil: 0 })
          this._finalizeLogin('advisor', user)
          return
        }
        // 登录失败
        const attempts = this.data.loginAttempts + 1
        const lockUntil = attempts >= 5 ? Date.now() + 30000 : 0
        this.setData({ loading: false, loginAttempts: attempts, loginLockUntil: lockUntil })
        const remain = 5 - attempts
        wx.showToast({ title: remain > 0 ? `账号或密码错误，还剩${remain}次` : '已锁定30秒', icon: 'none' })
      } catch (e) {
        console.error('登录异常:', e)
        this.setData({ loading: false })
        wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
      }
    },

    // ========== 公共方法 ==========

    /** 统一完成登录：设置全局状态 + 存储 + 跳转 */
    _finalizeLogin(role, user) {
      app.globalData.currentRole = role
      app.globalData.userInfo = user
      wx.setStorageSync('user_info', user)
      wx.setStorageSync('current_role', role)
      wx.setStorageSync('session_time', Date.now())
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
