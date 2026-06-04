/**
 * 及时雨 AI 助手 — 对话页 v2
 * 学生专属，不同账户记录隔离，支持一键清空
 */
const app = getApp()

Component({
  data: {
    statusBarHeight: 20,
    navBarHeight: 64,
    messages: [],
    inputValue: '',
    aiThinking: false,
    showQuickQuestions: true,
    scrollToId: '',
    quickQuestions: [
      '电脑蓝屏怎么办？',
      '连不上校园网怎么处理？',
      'Office 怎么激活？',
      '电脑卡顿如何解决？',
      '如何提交报修工单？',
      '服务队值班时间？'
    ]
  },

  lifetimes: {
    attached() {
      this.msgIdCounter = 0
      const sys = wx.getSystemInfoSync()
      this.setData({
        statusBarHeight: sys.statusBarHeight || 20,
        navBarHeight: (sys.statusBarHeight || 20) + 44
      })
      const store = app.globalData.store
      const user = store.getCurrentUser()
      this._userId = (user && (user.id || user._openid)) || 'guest'
      this._loadHistory()
    }
  },

  methods: {
    _getStorageKey() { return 'ai_chat_' + this._userId },

    goBack() { wx.navigateBack({ delta: 1 }) },

    /* ====== 存储 ====== */
    _loadHistory() {
      try {
        const raw = wx.getStorageSync(this._getStorageKey())
        if (raw) {
          const history = JSON.parse(raw)
          if (Array.isArray(history) && history.length > 0) {
            this.msgIdCounter = history.length
            this.setData({ messages: history, showQuickQuestions: false }, () => this._scrollToBottom())
            return
          }
        }
      } catch (e) {}
    },

    _saveHistory() {
      try {
        const toSave = this.data.messages.slice(-50)
        wx.setStorageSync(this._getStorageKey(), JSON.stringify(toSave))
      } catch (e) {}
    },

    onClearHistory() {
      if (this.data.messages.length === 0) return
      wx.showModal({
        title: '清空对话',
        content: '确定要清空所有对话记录吗？',
        confirmText: '清空',
        confirmColor: '#E74C3C',
        success: (res) => {
          if (res.confirm) {
            this.setData({ messages: [], showQuickQuestions: true })
            try { wx.removeStorageSync(this._getStorageKey()) } catch (e) {}
            wx.showToast({ title: '已清空', icon: 'success', duration: 1200 })
          }
        }
      })
    },

    /* ====== 消息 ====== */
    _addMessage(role, content) {
      const now = new Date()
      const id = 'm' + (++this.msgIdCounter)
      const lastMsg = this.data.messages[this.data.messages.length - 1]
      const showTime = !lastMsg || (now - new Date(lastMsg._rawTime)) > 5 * 60 * 1000
      const msg = { id, role, content, time: this._fmtTime(now), timeLabel: this._fmtLabel(now), showTime, _rawTime: now.getTime() }
      this.data.messages.push(msg)
      this.setData({ messages: this.data.messages, showQuickQuestions: false }, () => {
        this._scrollToBottom()
        if (role === 'ai') this._saveHistory()
      })
    },

    /* ====== 发送 ====== */
    onSend() {
      const text = this.data.inputValue.trim()
      if (!text || this.data.aiThinking) return
      this.setData({ inputValue: '' })
      this._addMessage('user', text)
      this._callAI(text)
    },

    onQuickAsk(e) {
      const q = e.currentTarget.dataset.question
      if (!q || this.data.aiThinking) return
      this._addMessage('user', q)
      this._callAI(q)
    },

    onInput(e) { this.setData({ inputValue: e.detail.value }) },

    /* ====== AI ====== */
    async _callAI(msg) {
      this.setData({ aiThinking: true })
      try {
        let reply
        try {
          const res = await wx.cloud.callFunction({ name: 'aiChat', data: { userMessage: msg, history: this._buildCtx() } })
          reply = res.result && res.result.reply ? res.result.reply : null
        } catch (e) {}
        if (!reply) reply = this._localReply(msg)
        this.setData({ aiThinking: false })
        this._addMessage('ai', reply)
      } catch (e) {
        this.setData({ aiThinking: false })
        this._addMessage('ai', '抱歉，暂时无法回复。你可以直接提交报修工单，队员会尽快联系你。')
      }
    },

    _buildCtx() {
      return this.data.messages.slice(-10).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content }))
    },

    _localReply(msg) {
      const kw = msg.toLowerCase()
      if (kw.includes('蓝屏')) return `🔹 驱动不兼容 → 开机按 F8 进入安全模式，卸载最近安装的驱动\n🔹 内存条接触不良 → 重新插拔内存条（擦拭金手指）\n🔹 系统文件损坏 → 管理员运行 cmd，输入 sfc /scannow\n\n无法解决？提交报修工单，队员上门排查。`
      if (kw.includes('网') || kw.includes('wifi') || kw.includes('连不上')) return `1️⃣ 确认连接 SWU-WiFi\n2️⃣ 忘记网络后重新连接\n3️⃣ 检查校园网账号是否欠费\n4️⃣ 用网线直连测试\n\n不行就提交报修工单。`
      if (kw.includes('office') || kw.includes('激活')) return `📌 学校已购买 Office 365\n1. 访问 portal.office.com\n2. 用学校邮箱登录\n3. 下载安装 Office 365\n\n遇到问题可提交报修工单。`
      if (kw.includes('卡') || kw.includes('慢')) return `🧹 磁盘清理（C盘 → 属性 → 磁盘清理）\n⚙️ 禁用启动项（任务管理器 → 启动）\n🔄 关闭后台高占用程序\n💾 换固态硬盘提升最明显\n\n需要帮忙就提交报修工单！`
      if (kw.includes('报修') || kw.includes('工单')) return `报修流程：\n1️⃣ 首页点"快速报修"\n2️⃣ 选择问题类型\n3️⃣ 填写描述和联系方式\n4️⃣ 提交等待审核\n\n审核通过后队员会尽快联系你。`
      if (kw.includes('值班') || kw.includes('时间')) return `📍 周一至周五 18:00-21:00\n南区学生活动中心一楼 108 室\n每月最后一个周末"电脑义诊"\n\n也可随时在线报修。`
      if (kw.includes('病毒') || kw.includes('杀毒')) return `⚠️ 先断网\n🛡 用杀毒软件全盘扫描\n🔧 重启后修复系统\n\n文件被加密就立即断电，联系服务队！`
      return `收到。请详细描述故障现象和电脑型号，我会给出更精准的建议。也可以直接提交报修工单，队员上门帮你解决。`
    },

    /* ====== 滚动 ====== */
    _scrollToBottom() {
      const msgs = this.data.messages
      if (msgs.length) this.setData({ scrollToId: 'msg-' + msgs[msgs.length - 1].id })
    },

    _fmtTime(d) { return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}` },
    _fmtLabel(d) {
      const today = new Date()
      const diff = Math.floor((today.getFullYear()*365+today.getMonth()*30+today.getDate()) - (d.getFullYear()*365+d.getMonth()*30+d.getDate()))
      if (diff === 0) return '今天'
      if (diff === 1) return '昨天'
      if (diff < 7) return `${diff}天前`
      return `${d.getMonth()+1}月${d.getDate()}日`
    }
  }
})
