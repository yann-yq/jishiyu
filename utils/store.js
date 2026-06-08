/**
 * Store 数据操作层
 * 统一管理所有数据读写，底层从 mock → CloudBase NoSQL
 * 
 * 策略：内存缓存 + CloudBase 持久化
 * - 读取：同步从内存缓存取
 * - 写入：同步更新缓存，异步同步到 CloudBase
 * - 初始化：localStorage → CloudBase（后台加载合并）
 */

const config = require('./config.js')
const util = require('./util.js')
const crypto = require('./crypto.js')
const notifyConfig = require('./notify-config.js')

// ========== 内存缓存 ==========
let orders = []
let students = []
let members = []
let advisors = []
let cachedHistoryTotal = 0  // 历史工单总量（从 users 表 orderCount 汇总）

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

  // ===== 订阅消息通知（已禁用）=====
  // 个人开发者限制：只能使用一次性订阅消息，需要用户每次授权
  // 如需启用，请先在微信公众平台申请订阅消息模板
  
  // /**
  //  * 发送订阅消息通知（异步，不影响主流程）
  //  */
  // async _sendNotification(eventName, data) {
  //   try {
  //     const mapping = notifyConfig.EVENT_TEMPLATE_MAP[eventName]
  //     if (!mapping) return
  //
  //     const order = (data && data.order) || data
  //     if (!order || !order.id) return
  //
  //     // 解析目标用户 openid — 当前以 studentId 为 openid（生产环境应查 users 表）
  //     const openid = order.studentId || null
  //     if (!openid) return
  //
  //     const templateId = mapping.templateId
  //
  //     await wx.cloud.callFunction({
  //       name: 'sendSubscribeMessage',
  //       data: {
  //         openid,
  //         templateId,
  //         page: `pages/shared/order-detail/order-detail?id=${order.id}`,
  //         data: {
  //           character_string6: { value: order.id },           // 订单编号
  //           phrase2: { value: this._getStatusText(order.status) },  // 订单状态
  //           thing1: { value: this._getProblemTypeText(order.problemType) },  // 订单内容
  //           thing5: { value: order.processNote || '暂无备注' },  // 备注
  //         },
  //       },
  //     })
  //   } catch (e) {
  //     // 通知失败不影响业务流程
  //     console.warn('[store] _sendNotification error:', e.message || e)
  //   }
  // },
  //
  // _registerNotificationListeners() {
  //   this.on('orders:created', (d) => this._sendNotification('orders:created', d))
  //   this.on('orders:changed', (d) => this._sendNotification('orders:changed', d))
  // },

  // ===== 临时替代：空函数 =====
  _sendNotification() { return Promise.resolve() },
  _registerNotificationListeners() { /* 订阅消息已禁用 */ },

  /**
   * 初始化数据 — 优先从本地存储恢复，异步从 CloudBase 合并
   */
  init() {
    try {
      // 清除旧的 mock 缓存数据
      let savedOrders = wx.getStorageSync('app_orders')
      let savedUsers = wx.getStorageSync('app_users')
      if (savedOrders) {
        const parsed = JSON.parse(savedOrders)
        // 检测旧 mock 数据（ID 以 'o00' 开头）
        if (parsed.some && parsed.some(o => o.id && o.id.startsWith('o00'))) {
          console.log('[Store] 清除旧的 mock 缓存数据')
          wx.removeStorageSync('app_orders')
          wx.removeStorageSync('app_users')
          wx.removeStorageSync('current_role')
          wx.removeStorageSync('current_user_id')
          savedOrders = null
          savedUsers = null
        }
      }

      const savedRole = wx.getStorageSync('current_role')
      const savedUserId = wx.getStorageSync('current_user_id')

      orders = savedOrders ? JSON.parse(savedOrders) : []
      students = savedUsers ? JSON.parse(savedUsers).students : []
      members = savedUsers ? JSON.parse(savedUsers).members : []
      advisors = savedUsers ? JSON.parse(savedUsers).advisors : []

      if (savedRole && savedUserId) {
        this.currentRole = savedRole
        this._restoreUser(savedRole, savedUserId)
      }
    } catch (e) {
      console.error('Store init error:', e)
      orders = []
      students = []
      members = []
      advisors = []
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

    // 更新当前用户信息
    try {
      if (this.currentUser && this.currentUser._openid) {
        const userRes = await d.collection('users').where({ _openid: this.currentUser._openid }).get()
        if (userRes.data && userRes.data.length > 0) {
          const cloudUser = userRes.data[0]
          this.currentUser = { ...this.currentUser, ...cloudUser, openid: cloudUser._openid }
        }
      }
    } catch (e) {
      console.warn('CloudBase 用户同步失败:', e)
    }

    // 加载全部工单（不限于当前用户，所有角色的工单都需要）
    try {
      const orderRes = await d.collection('orders').get()
      if (orderRes.data && orderRes.data.length > 0) {
        this._mergeOrders(orderRes.data)
      }
    } catch (e) {
      console.warn('CloudBase 工单同步失败:', e)
    }

    // 汇总历史工单总量（users 表中所有 orderCount 之和）
    try {
      const userRes = await d.collection('users').get()
      cachedHistoryTotal = (userRes.data || []).reduce((sum, u) => sum + (u.orderCount || 0), 0)
    } catch (e) {
      cachedHistoryTotal = 0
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
    let found
    if (role === 'student') {
      found = students.find(s => s.id === userId) || students[0]
    } else if (role === 'member') {
      found = members.find(m => m.id === userId) || members[0]
    } else if (role === 'advisor') {
      found = advisors.find(a => a.id === userId) || advisors[0]
    }
    this.currentUser = found ? { ...found, role } : null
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
      // 先检查是否已存在
      const exist = await d.collection('users').where({
        _openid: userData._openid || ''
      }).get()
      if (exist.data && exist.data.length > 0) {
        await d.collection('users').doc(exist.data[0]._id).update({ data: userData })
      } else {
        await d.collection('users').add({ data: userData })
      }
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
      password: extra.password ? crypto.hashPassword(extra.password) : '',
      joinDate: extra.joinDate || util.formatTime(new Date()).split(' ')[0],
      orderCount: 0,
      rating: 0,
      createdAt: util.formatTime(new Date()),
      updatedAt: util.formatTime(new Date())
    }

    // 直接调用 CloudBase
    try {
      const db = wx.cloud.database()

      // 检查是否已存在同名同角色的用户（导入的历史数据）
      const exist = await db.collection('users').where({
        name: extra.name,
        role: role
      }).get()

      if (exist.data.length > 0) {
        // 已存在 → 只更新用户提供的信息，保留历史数据（orderCount、joinDate 等）
        const docId = exist.data[0]._id
        const updateData = {
          nickName: userData.nickName,
          avatarUrl: userData.avatarUrl,
          name: userData.name,
          phone: userData.phone,
          department: userData.department,
          grade: userData.grade,
          updatedAt: util.formatTime(new Date())
        }
        await db.collection('users').doc(docId).update({ data: updateData })
        wx.showToast({ title: '登录成功', icon: 'success', duration: 1500 })
        // 以云端历史数据为底，只覆写用户本次输入的信息
        const mergedUser = {
          ...exist.data[0],
          nickName: userData.nickName,
          avatarUrl: userData.avatarUrl,
          name: userData.name,
          phone: userData.phone,
          department: userData.department,
          grade: userData.grade,
          id: docId
        }
        this._addUserToLocalCache(mergedUser, role)
        return mergedUser
      }

      // 新用户 → 创建
      const res = await db.collection('users').add({ data: userData })
      // 回查获取 CloudBase 自动添加的 _openid
      const created = await db.collection('users').doc(res._id).get()
      const _openid = (created.data && created.data._openid) || ''
      wx.showToast({ title: '云端注册成功', icon: 'success', duration: 1500 })
      const newUser = { ...userData, id: res._id, _openid }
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
    if (!d) return null

    try {
      // 用 account 查，密码哈希比对
      const res = await d.collection('users').where({
        role: role,
        account: account
      }).get()

      if (res.data && res.data.length > 0) {
        const user = res.data[0]
        // 密码验证：哈希优先，向后兼容明文
        const isValid = crypto.verifyPassword(password, user.password) || password === user.password
        if (!user.password || !isValid) {
          return null
        }
        // 如果是明文密码，自动升级为哈希
        if (password === user.password && user.password.length < 20) {
          try {
            await d.collection('users').doc(user._id).update({
              data: { password: crypto.hashPassword(password) }
            })
          } catch (e) { /* 静默升级 */ }
        }
        user.id = user._id
        this.currentUser = user
        this.currentRole = role
        this._addUserToLocalCache(user, role)
        this._save()
        return user
      }

      return null
    } catch (e) {
      console.error('loginByAccount error:', e)
      return null
    }
  },

  /** 学生通过姓名登录（已有账号） */
  async loginStudent(name, phone) {
    const d = _getDb()
    if (!d) return null
    try {
      const res = await d.collection('users').where({ name, role: 'student' }).get()
      if (res.data && res.data.length > 0) {
        const user = res.data[0]
        user.id = user._id
        // 更新最后登录信息
        d.collection('users').doc(user._id).update({
          data: { phone: phone || user.phone, updatedAt: util.formatTime(new Date()) }
        }).catch(() => {})
        return user
      }
      return null
    } catch (e) {
      console.error('loginStudent error:', e)
      return null
    }
  },

  /**
   * 验证邀请码
   * @returns {Promise<boolean>}
   */
  async verifyInviteCode(code, role) {
    const d = _getDb()
    if (!d) {
      wx.showToast({ title: '网络异常，请稍后重试', icon: 'none' })
      return false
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

      return false
    } catch (e) {
      console.error('verifyInviteCode error:', e)
      return false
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
  /** 仅用于离线调试，生产环境不应调用 */
  loginMock(role, userInfo = {}, extra = {}) {
    const preset = role === 'student' ? students[0] : role === 'member' ? members[0] : advisors[0]
    if (!preset && !extra.name) return null  // 无任何数据来源，拒绝创建空用户
    const user = {
      id: (preset && preset.id) || extra.id || 'local_' + Date.now().toString(36),
      name: (preset && preset.name) || extra.name || '用户',
      phone: (preset && preset.phone) || extra.phone || '',
      department: (preset && preset.department) || extra.department || '',
      grade: (preset && preset.grade) || extra.grade || '',
      joinDate: (preset && preset.joinDate) || extra.joinDate || '',
      orderCount: (preset && preset.orderCount) || 0,
      rating: (preset && preset.rating) || 0,
      role: role,
      nickName: userInfo.nickName || '',
      avatarUrl: userInfo.avatarUrl || '',
      account: extra.account || '',
      password: extra.password || ''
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

  /** 从云端查询队员/顾问自己的工单统计 */
  async getMyOrderStats(userId) {
    const d = _getDb()
    if (!d) {
      const local = this.getOrdersByMember(userId)
      return { total: local.length, processing: local.filter(o => o.status === 'processing').length, completed: local.filter(o => o.status === 'completed' || o.status === 'reviewed').length }
    }
    try {
      // 并行查询：云端工单 + 当前用户的历史 orderCount（用姓名+角色匹配更稳）
      const userName = this.currentUser ? this.currentUser.name : ''
      const userRole = this.currentRole || ''
      const [orderRes, userRes] = await Promise.all([
        d.collection('orders').where({ assignedMember: userId }).get(),
        (userName && userRole) 
          ? d.collection('users').where({ name: userName, role: userRole }).get()
          : Promise.resolve({ data: [] })
      ])
      const cloudOrders = orderRes.data || []
      const userData = (userRes.data && userRes.data.length > 0) ? userRes.data[0] : {}
      const historyCount = userData.orderCount || 0
      return {
        total: historyCount + cloudOrders.length,
        processing: cloudOrders.filter(o => o.status === 'processing').length,
        completed: cloudOrders.filter(o => o.status === 'completed' || o.status === 'reviewed').length
      }
    } catch (e) {
      console.error('getMyOrderStats error:', e)
      const local = this.getOrdersByMember(userId)
      return { total: local.length, processing: local.filter(o => o.status === 'processing').length, completed: local.filter(o => o.status === 'completed' || o.status === 'reviewed').length }
    }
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
      ;(config.problemTypes || []).forEach(t => { typeLabels[t.key] = t.label })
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
      studentId: this.currentUser._openid || this.currentUser.id,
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

    // 若指定队员分配，云端累加该队员接单数
    if (approved && assignTo) {
      this._incrementMemberOrderCount(assignTo)
    }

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

    const memberId = this.currentUser.id || this.currentUser._openid
    order.status = 'processing'
    order.assignedMember = memberId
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

    // 云端累加队员接单数
    this._incrementMemberOrderCount(memberId)

    this.emit('orders:changed', { order, action: 'accept' })
    return true
    } catch (e) { console.error('acceptOrder error:', e); return false }
  },

  /** 云端累加队员 orderCount */
  async _incrementMemberOrderCount(memberId) {
    try {
      const d = _getDb()
      if (!d) return
      await d.collection('users').doc(memberId).update({
        data: { orderCount: _.inc(1) }
      })
    } catch (e) {
      console.warn('orderCount 累加失败:', e.message || e)
    }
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
    return config.statusMap
  },

  getStatusFlow() {
    return config.statusFlow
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
    return [
      { id: 'f1', q: '如何提交电脑报修？', a: '在首页点击"快速报修"，选择问题类型（系统故障/硬件/网络等），填写故障描述、电脑型号和联系方式，提交后等待审核即可。队员审核通过后会尽快联系你。' },
      { id: 'f2', q: '报修后多久有人联系？', a: '审核通过后，队员一般会在当天或次日联系你。值班时间为周一至周五 18:00-21:00，提交后请保持手机畅通。紧急情况可在描述中注明。' },
      { id: 'f3', q: '服务队可以处理哪些问题？', a: '我们主要处理：系统故障（蓝屏/无法开机/卡顿）、网络问题、软件安装（Office/开发工具）、病毒查杀、硬件故障排查等。如需更换硬件配件，请自行购买，我们免费帮忙安装。' },
      { id: 'f4', q: '维修需要收费吗？', a: '完全免费！及时雨志愿者服务队是西南大学计信院团委下属的志愿服务组织，所有服务均为免费提供。如需更换硬件配件（如内存条、硬盘等），请自行购买。' },
      { id: 'f5', q: '如何加入志愿者服务队？', a: '欢迎加入！请在小程序中选择"我是队员"身份注册，需要顾问提供的邀请码。你也可以直接到南区学生活动中心一楼 108 室咨询，值班时间周一至周五 18:00-21:00。' },
      { id: 'f6', q: '维修过程大概需要多久？', a: '简单问题（如软件安装、系统优化）通常 30 分钟到 1 小时；复杂问题（如系统重装、硬件排查）可能需要 1-2 小时。具体时间取决于故障复杂程度，队员会在接单后与你沟通预估时间。' },
      { id: 'f7', q: '不在值班时间怎么办？', a: '你可以随时提交报修工单，队员会在值班时间或次日尽快处理。如果是紧急问题（如论文截止前电脑故障），请在工单描述中注明"紧急"，我们会优先安排。' }
    ]
  },

  getAnnouncements() {
    return [
      { id: 'a1', title: '🚀 「及时雨」小程序正式上线', content: '全新改版的小程序已上线，支持在线报修、工单跟踪、服务评价等功能。欢迎大家使用并提出宝贵建议！', time: '2026-05-20', pinned: true },
      { id: 'a2', title: '📢 每月电脑义诊活动通知', content: '每月最后一个周末，我们会在各园区广场举办"电脑义诊"活动，届时可现场咨询和维修，无需预约。具体时间和地点请关注后续通知。', time: '2026-05-15', pinned: true },
      { id: 'a3', title: '🔧 期末维修高峰提醒', content: '临近期末，报修量较大，请大家耐心等待。建议提前备份重要数据，避免临时故障影响复习和考试。', time: '2026-06-01', pinned: false }
    ]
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
      total: cachedHistoryTotal + orders.length,
      rejected: orders.filter(o => o.status === 'rejected').length,
      cancelled: orders.filter(o => o.status === 'cancelled').length
    }
    } catch (e) { console.error('getDashboardStats error:', e); return { todayNew: 0, pendingReview: 0, processing: 0, completed: 0, total: 0, rejected: 0, cancelled: 0 } }
  },

  /** 从云端获取仪表盘统计数据 */
  async getDashboardStatsFromCloud() {
    const d = _getDb()
    if (!d) return this.getDashboardStats()
    try {
      const [orderRes, userRes] = await Promise.all([
        d.collection('orders').get(),
        d.collection('users').get()
      ])
      const cloudOrders = orderRes.data || []
      const cloudUsers = userRes.data || []

      // 历史总工单 = 所有用户 orderCount 之和
      const historyTotal = cloudUsers.reduce((sum, u) => sum + (u.orderCount || 0), 0)

      const today = util.formatTime(new Date()).split(' ')[0]
      const todayOrders = cloudOrders.filter(o => {
        const orderDate = (o.createTime || '').replace(/-/g, '/').split(' ')[0]
        return orderDate === today
      })
      return {
        todayNew: todayOrders.length,
        pendingReview: cloudOrders.filter(o => o.status === 'pending_review').length,
        processing: cloudOrders.filter(o => o.status === 'processing').length,
        completed: cloudOrders.filter(o => o.status === 'completed' || o.status === 'reviewed').length,
        total: historyTotal + cloudOrders.length,  // 历史70 + 云端实时
        rejected: cloudOrders.filter(o => o.status === 'rejected').length,
        cancelled: cloudOrders.filter(o => o.status === 'cancelled').length
      }
    } catch (e) {
      console.error('getDashboardStatsFromCloud error:', e)
      return this.getDashboardStats()
    }
  },

  getProblemTypeStats() {
    try {
    const stats = {}
    config.problemTypes.forEach(t => { stats[t.key] = 0 })
    orders.forEach(o => {
      if (stats[o.problemType] !== undefined) stats[o.problemType]++
    })
    return config.problemTypes.map(t => ({ ...t, count: stats[t.key] || 0 }))
    } catch (e) { console.error('getProblemTypeStats error:', e); return [] }
  },

  getMemberStats() {
    try { return this.getMemberList().sort((a, b) => b.completedOrders - a.completedOrders) }
    catch (e) { console.error('getMemberStats error:', e); return [] }
  },

  /** 从云端加载真实队员和顾问列表 */
  async getMembersFromCloud() {
    const d = _getDb()
    if (!d) return this.getMemberStats()
    try {
      const res = await d.collection('users').where(_.or([
        { role: 'member' },
        { role: 'advisor' }
      ])).get()
      const cloudMembers = (res.data || []).map(m => ({
        id: m._id,
        name: m.name || m.nickName || '未知',
        phone: m.phone || '',
        department: m.department || '',
        joinDate: m.joinDate || '',
        rating: m.rating || 0,
        historyCount: m.orderCount || 0   // 历史累计工单数
      }))
      // 合并本地实时工单统计
      return cloudMembers.map(m => {
        const memberOrders = orders.filter(o => o.assignedMember === m.id)
        return {
          ...m,
          totalOrders: m.historyCount + memberOrders.length,  // 历史累计 + 线上实时
          completedOrders: memberOrders.filter(o => o.status === 'completed' || o.status === 'reviewed').length,
          processingOrders: memberOrders.filter(o => o.status === 'processing').length
        }
      }).sort((a, b) => b.totalOrders - a.totalOrders)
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

  /** 状态码转中文 */
  _getStatusText(status) {
    const map = config.statusMap
    return (map[status] && map[status].label) || status
  },

  /** 问题类型 key 转中文 */
  _getProblemTypeText(problemType) {
    const types = config.problemTypes
    const found = types.find(t => t.key === problemType)
    return found ? found.label : '未知'
  },

  getProblemTypes() {
    return config.problemTypes
  },

  getQuickTemplates() {
    return config.quickTemplates
  }
}

module.exports = store
