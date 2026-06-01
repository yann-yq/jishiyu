/**
 * Store 数据操作层
 * 统一管理所有数据读写，底层从 mock → CloudBase NoSQL
 * 
 * 策略：内存缓存 + CloudBase 持久化
 * - 读取：同步从内存缓存取
 * - 写入：同步更新缓存，异步同步到 CloudBase
 * - 初始化：localStorage → CloudBase（后台加载合并）
 */

const mock = require('./mock.js')
const util = require('./util.js')
const notifyConfig = require('./notify-config.js')

// ========== 内存缓存 ==========
let orders = []
let students = []
let members = []
let advisors = []

// CloudBase 引用（延迟初始化，防止未完成云初始化就调用）
let db = null
let _ = null

// ========== 事件订阅 ==========
const _listeners = {}

const emitter = {
  on(event, fn) {
    (_listeners[event] || (_listeners[event] = [])).push(fn)
  },
  off(event, fn) {
    const arr = _listeners[event]
    if (arr) {
      const idx = arr.indexOf(fn)
      if (idx > -1) arr.splice(idx, 1)
    }
  },
  emit(event, data) {
    (_listeners[event] || []).forEach(fn => {
      try { fn(data) } catch (e) { console.error(`[store.emit] ${event} handler error:`, e) }
    })
  }
}

function deepCopy(obj) {
  return JSON.parse(JSON.stringify(obj))
}

function _getDb() {
  if (!db) {
    try {
      if (wx && wx.cloud) {
        db = wx.cloud.database()
        _ = db.command
      }
    } catch (e) {
      console.warn('CloudBase 未就绪:', e)
    }
  }
  return db
}

// ========== Store ==========
const store = {
  currentUser: null,
  currentRole: '',

  // 事件订阅 API
  on: emitter.on,
  off: emitter.off,
  emit: emitter.emit,

  /**
   * 发送订阅消息通知（异步，不影响主流程）
   */
  async _sendNotification(eventName, data) {
    try {
      const mapping = notifyConfig.EVENT_TEMPLATE_MAP[eventName]
      if (!mapping) return

      const order = (data && data.order) || data
      if (!order || !order.id) return

      // 解析目标用户 openid — 当前以 studentId 为 openid（生产环境应查 users 表）
      const openid = order.studentId || null
      if (!openid) return

      const templateId = mapping.templateId
      const now = util.formatTime(new Date())

      await wx.cloud.callFunction({
        name: 'sendSubscribeMessage',
        data: {
          openid,
          templateId,
          page: `pages/shared/order-detail/order-detail?id=${order.id}`,
          data: {
            thing1: { value: order.id },
            phrase2: { value: order.status },
            time3: { value: now },
          },
        },
      })
    } catch (e) {
      // 通知失败不影响业务流程
      console.warn('[store] _sendNotification error:', e.message || e)
    }
  },

  _registerNotificationListeners() {
    this.on('orders:created', (d) => this._sendNotification('orders:created', d))
    this.on('orders:changed', (d) => this._sendNotification('orders:changed', d))
  },

  /**
   * 初始化数据 — 优先从本地存储恢复，异步从 CloudBase 合并
   */
  init() {
    try {
      const savedOrders = wx.getStorageSync('app_orders')
      const savedUsers = wx.getStorageSync('app_users')
      const savedRole = wx.getStorageSync('current_role')
      const savedUserId = wx.getStorageSync('current_user_id')

      orders = savedOrders ? JSON.parse(savedOrders) : deepCopy(mock.orders)
      students = savedUsers ? JSON.parse(savedUsers).students : deepCopy(mock.students)
      members = savedUsers ? JSON.parse(savedUsers).members : deepCopy(mock.members)
      advisors = savedUsers ? JSON.parse(savedUsers).advisors : deepCopy(mock.advisors)

      if (savedRole && savedUserId) {
        this.currentRole = savedRole
        this._restoreUser(savedRole, savedUserId)
      }
    } catch (e) {
      console.error('Store init error:', e)
      orders = deepCopy(mock.orders)
      students = deepCopy(mock.students)
      members = deepCopy(mock.members)
      advisors = deepCopy(mock.advisors)
    }

    // 后台从 CloudBase 加载数据
    this._loadFromCloudBase()

    // 注册通知监听
    this._registerNotificationListeners()
  },

  /**
   * 从 CloudBase 异步加载数据，与本地合并
   */
  async _loadFromCloudBase() {
    const d = _getDb()
    if (!d) return

    try {
      // 获取当前用户信息
      if (this.currentUser && this.currentUser._openid) {
        const userRes = await d.collection('users').where({
          _openid: this.currentUser._openid
        }).get()
        if (userRes.data && userRes.data.length > 0) {
          const cloudUser = userRes.data[0]
          this.currentUser = { ...this.currentUser, ...cloudUser, openid: cloudUser._openid }
        }
      }
    } catch (e) {
      console.warn('CloudBase 用户同步失败:', e)
    }

    try {
      // 加载工单数据
      if (this.currentUser && this.currentUser._openid) {
        const orderRes = await d.collection('orders').where({
          _openid: this.currentUser._openid
        }).get()
        if (orderRes.data && orderRes.data.length > 0) {
          this._mergeOrders(orderRes.data)
        }
      }
    } catch (e) {
      console.warn('CloudBase 工单同步失败:', e)
    }
  },

  /**
   * 将 CloudBase 工单数据合并到本地缓存
   */
  _mergeOrders(cloudOrders) {
    cloudOrders.forEach(co => {
      const idx = orders.findIndex(o => o.id === co.id)
      if (idx >= 0) {
        orders[idx] = { ...orders[idx], ...co }
      } else {
        orders.unshift(co)
      }
    })
    this._save()
  },

  _restoreUser(role, userId) {
    if (role === 'student') {
      this.currentUser = { ...students.find(s => s.id === userId) || students[0], role: 'student' }
    } else if (role === 'member') {
      this.currentUser = { ...members.find(m => m.id === userId) || members[0], role: 'member' }
    } else if (role === 'advisor') {
      this.currentUser = { ...advisors.find(a => a.id === userId) || advisors[0], role: 'advisor' }
    }
  },

  _save() {
    try {
      wx.setStorageSync('app_orders', JSON.stringify(orders))
      wx.setStorageSync('app_users', JSON.stringify({ students, members, advisors }))
      if (this.currentRole) {
        wx.setStorageSync('current_role', this.currentRole)
      }
      if (this.currentUser) {
        wx.setStorageSync('current_user_id', this.currentUser.id)
        wx.setStorageSync('user_info', this.currentUser)
      }
    } catch (e) {
      console.error('Store save error:', e)
    }
  },

  /**
   * 异步同步工单到 CloudBase
   */
  async _syncOrderToCloud(order) {
    const d = _getDb()
    if (!d) return
    try {
      // 检查是否已存在
      const exist = await d.collection('orders').where({ id: order.id }).get()
      if (exist.data && exist.data.length > 0) {
        await d.collection('orders').doc(exist.data[0]._id).update({ data: order })
      } else {
        await d.collection('orders').add({ data: order })
      }
    } catch (e) {
      console.error('CloudBase 工单同步失败:', e)
    }
  },

  /**
   * 异步同步用户到 CloudBase
   */
  async _syncUserToCloud(userData) {
    const d = _getDb()
    if (!d) return
    try {
      await d.collection('users').add({ data: userData })
    } catch (e) {
      console.error('CloudBase 用户同步失败:', e)
    }
  },

  // ========== 用户管理 ==========

  /**
   * 设置当前用户（由 app.js 恢复登录态时调用）
   */
  setCurrentUser(user, role) {
    this.currentUser = user
    this.currentRole = role
    // 同步到对应的列表
    if (role === 'student' && user.id) {
      const idx = students.findIndex(s => s.id === user.id)
      if (idx === -1) students.unshift({ ...user, role: 'student' })
    } else if (role === 'member' && user.id) {
      const idx = members.findIndex(m => m.id === user.id)
      if (idx === -1) members.unshift({ ...user, role: 'member' })
    } else if (role === 'advisor' && user.id) {
      const idx = advisors.findIndex(a => a.id === user.id)
      if (idx === -1) advisors.unshift({ ...user, role: 'advisor' })
    }
    this._save()
  },

  /**
   * 检测用户是否已注册
   * @returns {Promise<Object|null>} 用户对象或 null
   */
  async checkUserExists() {
    const d = _getDb()
    if (!d) return null
    try {
      const res = await d.collection('users').where({
        _openid: '{openid}'
      }).get()
      if (res.data && res.data.length > 0) {
        return res.data[0]
      }
      return null
    } catch (e) {
      console.error('checkUserExists error:', e)
      return null
    }
  },

  /**
   * 注册/登录用户
   * @param {string} role - student | member | advisor
   * @param {object} userInfo - 微信用户信息 { nickName, avatarUrl }
   * @param {object} extra - 额外信息 { name, phone, ... }
   * @returns {Promise<Object>} 创建的用户对象
   */
  async registerUser(role, userInfo, extra) {
    const userData = {
      nickName: userInfo.nickName || '',
      avatarUrl: userInfo.avatarUrl || '',
      name: extra.name || '',
      phone: extra.phone || '',
      role: role,
      department: extra.department || '',
      grade: extra.grade || '',
      account: extra.account || '',
      password: extra.password || '',
      joinDate: extra.joinDate || util.formatTime(new Date()).split(' ')[0],
      orderCount: 0,
      rating: 0,
      createdAt: util.formatTime(new Date()),
      updatedAt: util.formatTime(new Date())
    }

    // 直接调用 CloudBase
    try {
      const db = wx.cloud.database()
      const res = await db.collection('users').add({ data: userData })
      wx.showToast({ title: '云端注册成功', icon: 'success', duration: 1500 })
      console.log('CloudBase写入成功:', res._id)
      const newUser = { ...userData, id: res._id }
      this._addUserToLocalCache(newUser, role)
      return newUser
    } catch (e) {
      wx.showToast({ title: '云端写入失败，使用本地', icon: 'none', duration: 2000 })
      console.error('CloudBase写入失败:', e.errMsg || e.message)
      return this.loginMock(role, userInfo, extra)
    }
  },

  /**
   * 账号密码登录
   * @returns {Promise<Object|null>}
   */
  async loginByAccount(role, account, password) {
    const d = _getDb()
    if (!d) {
      console.log('CloudBase未就绪，使用本地兜底')
      return this.loginMock(role)
    }

    try {
      const res = await d.collection('users').where({
        role: role,
        account: account,
        password: password
      }).get()

      if (res.data && res.data.length > 0) {
        const user = res.data[0]
        user.id = user._id
        this.currentUser = user
        this.currentRole = role
        this._addUserToLocalCache(user, role)
        this._save()
        return user
      }

      // CloudBase 查不到，兜底
      console.log('CloudBase未找到用户，使用本地兜底')
      return this.loginMock(role)
    } catch (e) {
      console.error('loginByAccount error:', e)
      return this.loginMock(role)
    }
  },

  /**
   * 验证邀请码
   * @returns {Promise<boolean>}
   */
  async verifyInviteCode(code, role) {
    const d = _getDb()
    if (!d) {
      console.log('CloudBase未就绪，使用本地兜底')
      return code === '251314' && role === 'member'
    }

    try {
      const res = await d.collection('invite_codes').where({
        code: code,
        role: role,
        isActive: true
      }).get()

      if (res.data && res.data.length > 0) {
        const invite = res.data[0]
        if (invite.expireAt && new Date(invite.expireAt) < new Date()) {
          return false
        }
        if (invite.usedCount >= invite.maxUses) {
          return false
        }
        // 标记使用
        try {
          await d.collection('invite_codes').doc(invite._id).update({
            data: {
              usedCount: invite.usedCount + 1,
              isActive: invite.usedCount + 1 >= invite.maxUses ? false : true
            }
          })
        } catch (e) {
          console.warn('标记使用失败:', e.message)
        }
        return true
      }

      // CloudBase 查不到，本地兜底
      console.log('CloudBase未找到邀请码，使用本地兜底')
      return code === '251314' && role === 'member'
    } catch (e) {
      console.error('verifyInviteCode error:', e)
      return code === '251314' && role === 'member'
    }
  },

  /**
   * 生成邀请码（顾问专用）
   */
  async generateInviteCode(role, maxUses = 1, expireDays = 7) {
    const d = _getDb()
    if (!d) return null

    const code = this._generateCode(8)
    const expireAt = new Date()
    expireAt.setDate(expireAt.getDate() + expireDays)

    try {
      await d.collection('invite_codes').add({
        data: {
          code: code,
          role: role,
          createdBy: this.currentUser ? (this.currentUser._openid || '') : '',
          createdByPhone: this.currentUser ? this.currentUser.phone || '' : '',
          expireAt: util.formatTime(expireAt).split(' ')[0],
          maxUses: maxUses,
          usedCount: 0,
          isActive: true,
          createdAt: util.formatTime(new Date())
        }
      })
      return code
    } catch (e) {
      console.error('generateInviteCode error:', e)
      return null
    }
  },

  /**
   * 获取邀请码列表（顾问专用）
   */
  async getInviteCodes() {
    const d = _getDb()
    if (!d) return []

    try {
      const res = await d.collection('invite_codes').orderBy('createdAt', 'desc').get()
      return res.data || []
    } catch (e) {
      console.error('getInviteCodes error:', e)
      return []
    }
  },

  _generateCode(len) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let code = ''
    for (let i = 0; i < len; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  },

  _addUserToLocalCache(user, role) {
    if (role === 'student') {
      const idx = students.findIndex(s => s.id === user.id)
      if (idx >= 0) students[idx] = { ...students[idx], ...user }
      else students.unshift(user)
    } else if (role === 'member') {
      const idx = members.findIndex(m => m.id === user.id)
      if (idx >= 0) members[idx] = { ...members[idx], ...user }
      else members.unshift(user)
    } else if (role === 'advisor') {
      const idx = advisors.findIndex(a => a.id === user.id)
      if (idx >= 0) advisors[idx] = { ...advisors[idx], ...user }
      else advisors.unshift(user)
    }
    this.currentUser = user

    // 也同步到 localStorage
    this._save()
  },

  /** Mock 回退登录 */
  loginMock(role, userInfo = {}, extra = {}) {
    this.currentRole = role
    let user
    if (role === 'student') {
      user = { ...students[0], role: 'student', nickName: userInfo.nickName || '', avatarUrl: userInfo.avatarUrl || '', ...extra }
    } else if (role === 'member') {
      user = { ...members[0], role: 'member', nickName: userInfo.nickName || '', avatarUrl: userInfo.avatarUrl || '', ...extra }
    } else if (role === 'advisor') {
      user = { ...advisors[0], role: 'advisor', nickName: userInfo.nickName || '', avatarUrl: userInfo.avatarUrl || '', ...extra }
    }
    this.currentUser = user
    this._save()
    return user
  },

  /** 获取当前用户 */
  getCurrentUser() {
    return this.currentUser
  },

  // ========== 工单查询 ==========

  /** 获取学生本人的工单 */
  getOrdersByStudent(studentId) {
    try { return (orders || []).filter(o => o.studentId === studentId).sort((a, b) => b.createTime.localeCompare(a.createTime)) }
    catch (e) { console.error('getOrdersByStudent error:', e); return [] }
  },

  /** 按状态获取工单 */
  getOrdersByStatus(status) {
    try {
      if (status === 'all') return [...(orders || [])].sort((a, b) => b.createTime.localeCompare(a.createTime))
      return (orders || []).filter(o => o.status === status).sort((a, b) => b.createTime.localeCompare(a.createTime))
    } catch (e) { console.error('getOrdersByStatus error:', e); return [] }
  },

  /** 获取队员已接的工单 */
  getOrdersByMember(memberId) {
    try { return (orders || []).filter(o => o.assignedMember === memberId).sort((a, b) => b.createTime.localeCompare(a.createTime)) }
    catch (e) { console.error('getOrdersByMember error:', e); return [] }
  },

  /** 获取所有工单 */
  getAllOrders() {
    try { return [...(orders || [])].sort((a, b) => b.createTime.localeCompare(a.createTime)) }
    catch (e) { console.error('getAllOrders error:', e); return [] }
  },

  /** 搜索工单（关键词匹配：姓名/学号/问题类型/描述） */
  searchOrders(keyword) {
    try {
      if (!keyword || keyword.trim() === '') return this.getAllOrders()
      const kw = keyword.trim().toLowerCase()
      const typeLabels = {}
      ;(mock.problemTypes || []).forEach(t => { typeLabels[t.key] = t.label })
      return (orders || []).filter(o =>
        (o.studentName || '').includes(kw) ||
        (o.studentId || '').toLowerCase().includes(kw) ||
        (typeLabels[o.problemType] || '').includes(kw) ||
        (o.problemType || '').includes(kw) ||
        (o.description || '').includes(kw) ||
        (o.memberName && o.memberName.includes(kw))
      ).sort((a, b) => b.createTime.localeCompare(a.createTime))
    } catch (e) { console.error('searchOrders error:', e); return [] }
  },

  /** 根据ID获取单个工单 */
  getOrderById(orderId) {
    try { return (orders || []).find(o => o.id === orderId) || null }
    catch (e) { console.error('getOrderById error:', e); return null }
  },

  // ========== 工单操作 ==========

  /** 学生提交报修 */
  submitOrder(orderData) {
    try {
    // 生成十六进制递增 ID
    const idx = orders.length + 1
    const prefix = 'o'
    const pad = idx < 16 ? '00' : idx < 256 ? '0' : ''
    const id = prefix + pad + idx.toString(16).toUpperCase()

    const newOrder = {
      id: id,
      studentName: this.currentUser.name,
      studentId: this.currentUser.id || this.currentUser._openid,
      studentPhone: this.currentUser.phone,
      problemType: orderData.problemType,
      description: orderData.description,
      computerModel: orderData.computerModel || '',
      expectTime: orderData.expectTime || '',
      images: orderData.images || [],
      contact: orderData.contact || '',
      status: 'pending_review',
      assignedMember: null,
      memberName: null,
      memberPhone: null,
      processNote: '',
      rating: null,
      review: '',
      timeline: [
        {
          status: 'submitted',
          time: util.formatTime(new Date()),
          operator: this.currentUser.name,
          note: '提交报修工单'
        }
      ],
      createTime: util.formatTime(new Date())
    }
    orders.unshift(newOrder)
    this._save()
    this.emit('orders:created', { order: newOrder })

    // 异步同步到 CloudBase
    this._syncOrderToCloud(newOrder)

    return newOrder
    } catch (e) { console.error('submitOrder error:', e); return null }
  },

  /** 学生撤回工单 */
  cancelOrder(orderId) {
    try {
    const order = orders.find(o => o.id === orderId)
    if (!order) return false
    if (order.status !== 'pending_review' && order.status !== 'pending_accept') return false
    order.status = 'cancelled'
    order.timeline.push({
      status: 'cancelled',
      time: util.formatTime(new Date()),
      operator: this.currentUser.name,
      note: '学生撤回工单'
    })
    this._save()
    this._syncOrderToCloud(order)
    this.emit('orders:changed', { order, action: 'cancel' })
    return true
    } catch (e) { console.error('cancelOrder error:', e); return false }
  },

  /** 顾问审核工单 */
  reviewOrder(orderId, approved, assignTo) {
    try {
    const order = orders.find(o => o.id === orderId)
    if (!order) return false
    if (order.status !== 'pending_review') return false

    if (approved) {
      order.status = 'pending_accept'
      const note = assignTo
        ? `审核通过，已分配给 ${this._getMemberName(assignTo)}`
        : '审核通过，放入工单大厅'
      order.timeline.push({
        status: 'reviewed',
        time: util.formatTime(new Date()),
        operator: this.currentUser.name,
        note
      })
      // 如果指定了队员，直接分配
      if (assignTo) {
        order.assignedMember = assignTo
        order.memberName = this._getMemberName(assignTo)
        order.memberPhone = this._getMemberPhone(assignTo)
        order.status = 'processing'
        order.timeline.push({
          status: 'assigned',
          time: util.formatTime(new Date()),
          operator: this.currentUser.name,
          note: `分配给 ${order.memberName}`
        })
      }
    } else {
      order.status = 'rejected'
      order.timeline.push({
        status: 'rejected',
        time: util.formatTime(new Date()),
        operator: this.currentUser.name,
        note: '审核驳回'
      })
    }
    this._save()
    this._syncOrderToCloud(order)
    this.emit('orders:changed', { order, action: 'review' })
    return true
    } catch (e) { console.error('reviewOrder error:', e); return false }
  },

  /** 队员接单 */
  acceptOrder(orderId) {
    try {
    const order = orders.find(o => o.id === orderId)
    if (!order) return false
    if (order.status !== 'pending_accept') return false

    order.status = 'processing'
    order.assignedMember = this.currentUser.id || this.currentUser._openid
    order.memberName = this.currentUser.name
    order.memberPhone = this.currentUser.phone
    order.timeline.push({
      status: 'accepted',
      time: util.formatTime(new Date()),
      operator: this.currentUser.name,
      note: '接单成功'
    })
    this._save()
    this._syncOrderToCloud(order)
    this.emit('orders:changed', { order, action: 'accept' })
    return true
    } catch (e) { console.error('acceptOrder error:', e); return false }
  },

  /** 更新工单状态 */
  updateOrderStatus(orderId, status, note) {
    try {
    const order = orders.find(o => o.id === orderId)
    if (!order) return false
    order.status = status
    order.processNote = note || order.processNote
    order.timeline.push({
      status,
      time: util.formatTime(new Date()),
      operator: this.currentUser.name,
      note: note || ''
    })
    this._save()
    this._syncOrderToCloud(order)
    this.emit('orders:changed', { order, action: 'status' })
    return true
    } catch (e) { console.error('updateOrderStatus error:', e); return false }
  },

  /** 提交评价 */
  submitReview(orderId, rating, comment) {
    try {
    const order = orders.find(o => o.id === orderId)
    if (!order) return false
    order.rating = rating
    order.review = comment
    order.status = 'reviewed'
    order.timeline.push({
      status: 'reviewed',
      time: util.formatTime(new Date()),
      operator: this.currentUser.name,
      note: `评价：${rating}星`
    })
    this._save()
    this._syncOrderToCloud(order)
    this.emit('orders:changed', { order, action: 'review' })
    return true
    } catch (e) { console.error('submitReview error:', e); return false }
  },

  /** 获取状态信息 */
  getStatusMap() {
    return mock.statusMap
  },

  getStatusFlow() {
    return mock.statusFlow
  },

  // ========== 用户管理 ==========

  getMemberList() {
    try {
    return members.map(m => {
      const memberOrders = orders.filter(o => o.assignedMember === m.id)
      return {
        ...m,
        totalOrders: memberOrders.length,
        completedOrders: memberOrders.filter(o => o.status === 'completed' || o.status === 'reviewed').length,
        processingOrders: memberOrders.filter(o => o.status === 'processing').length
      }
    })
    } catch (e) { console.error('getMemberList error:', e); return [] }
  },

  // ========== 公告/FAQ ==========

  getFAQs() {
    return mock.faqs
  },

  getAnnouncements() {
    return mock.announcements
  },

  // ========== 数据统计 ==========

  getDashboardStats() {
    try {
    const today = util.formatTime(new Date()).split(' ')[0]
    const todayOrders = orders.filter(o => {
      const orderDate = o.createTime.replace(/-/g, '/').split(' ')[0]
      return orderDate === today
    })
    return {
      todayNew: todayOrders.length,
      pendingReview: orders.filter(o => o.status === 'pending_review').length,
      processing: orders.filter(o => o.status === 'processing').length,
      completed: orders.filter(o => o.status === 'completed' || o.status === 'reviewed').length,
      total: orders.length,
      rejected: orders.filter(o => o.status === 'rejected').length,
      cancelled: orders.filter(o => o.status === 'cancelled').length
    }
    } catch (e) { console.error('getDashboardStats error:', e); return { todayNew: 0, pendingReview: 0, processing: 0, completed: 0, total: 0, rejected: 0, cancelled: 0 } }
  },

  getProblemTypeStats() {
    try {
    const stats = {}
    mock.problemTypes.forEach(t => { stats[t.key] = 0 })
    orders.forEach(o => {
      if (stats[o.problemType] !== undefined) stats[o.problemType]++
    })
    return mock.problemTypes.map(t => ({ ...t, count: stats[t.key] || 0 }))
    } catch (e) { console.error('getProblemTypeStats error:', e); return [] }
  },

  getMemberStats() {
    try { return this.getMemberList().sort((a, b) => b.completedOrders - a.completedOrders) }
    catch (e) { console.error('getMemberStats error:', e); return [] }
  },

  /** 从云端加载真实队员列表 */
  async getMembersFromCloud() {
    const d = _getDb()
    if (!d) return this.getMemberStats()
    try {
      const res = await d.collection('users').where({ role: 'member' }).get()
      const cloudMembers = (res.data || []).map(m => ({
        id: m._id,
        name: m.name || m.nickName || '未知',
        phone: m.phone || '',
        department: m.department || '',
        joinDate: m.joinDate || '',
        rating: m.rating || 0,
        orderCount: m.orderCount || 0
      }))
      // 合并本地工单统计
      return cloudMembers.map(m => {
        const memberOrders = orders.filter(o => o.assignedMember === m.id)
        return {
          ...m,
          totalOrders: memberOrders.length,
          completedOrders: memberOrders.filter(o => o.status === 'completed' || o.status === 'reviewed').length,
          processingOrders: memberOrders.filter(o => o.status === 'processing').length
        }
      }).sort((a, b) => b.completedOrders - a.completedOrders)
    } catch (e) {
      console.error('getMembersFromCloud error:', e)
      return this.getMemberStats()
    }
  },

  // ========== 辅助方法 ==========

  _getMemberName(id) {
    try { const m = members.find(x => x.id === id); return m ? m.name : '' }
    catch (e) { return '' }
  },

  _getMemberPhone(id) {
    try { const m = members.find(x => x.id === id); return m ? m.phone : '' }
    catch (e) { return '' }
  },

  getProblemTypes() {
    return mock.problemTypes
  },

  getQuickTemplates() {
    return mock.quickTemplates
  }
}

module.exports = store
