// __tests__/store.test.js
// 测试 store 工单生命周期、状态机、查询、事件等核心逻辑

describe('Store', () => {
  let store

  beforeEach(() => {
    jest.clearAllMocks()
    wx.getStorageSync.mockReturnValue(null)
    store = require('../utils/store')
    store.init()
  })

  afterEach(() => {
    jest.resetModules()
  })

  function loginAs(role) {
    store.loginMock(role)
  }

  function createOrder(data = {}) {
    loginAs('student')
    return store.submitOrder({
      problemType: data.problemType || 'system',
      description: data.description || '测试工单描述',
      computerModel: data.computerModel || '',
      contact: data.contact || '13800138000',
      expectTime: data.expectTime || '',
      images: data.images || [],
    })
  }

  function advanceToProcessing(orderId) {
    loginAs('advisor')
    store.reviewOrder(orderId, true, null)
    loginAs('member')
    store.currentUser = { id: 'm001', name: '成员A', phone: '18600186000' }
    store.acceptOrder(orderId)
  }

  // ========== 初始化 ==========
  describe('init', () => {
    test('从 mock 加载初始数据', () => {
      expect(store.getProblemTypes().length).toBeGreaterThan(0)
      expect(store.getStatusMap()).toBeTruthy()
    })

    test('currentUser 初始为 null', () => {
      expect(store.getCurrentUser()).toBeNull()
    })

    test('从 localStorage 恢复数据', () => {
      const savedOrders = JSON.stringify([{ id: 'saved1', status: 'pending_review', description: '已保存' }])
      wx.getStorageSync.mockImplementation((key) => {
        if (key === 'app_orders') return savedOrders
        return null
      })
      jest.resetModules()
      const store2 = require('../utils/store')
      store2.init()
      expect(store2.getAllOrders().length).toBe(1)
    })
  })

  // ========== 用户管理 ==========
  describe('用户管理', () => {
    test('loginMock student', () => {
      loginAs('student')
      expect(store.getCurrentUser().role).toBe('student')
    })

    test('loginMock member', () => {
      loginAs('member')
      expect(store.getCurrentUser().role).toBe('member')
    })

    test('setCurrentUser 设置用户并持久化', () => {
      store.setCurrentUser({ id: 's001', name: '新学生' }, 'student')
      expect(store.getCurrentUser().name).toBe('新学生')
      expect(wx.setStorageSync).toHaveBeenCalled()
    })
  })

  // ========== submitOrder ==========
  describe('submitOrder', () => {
    test('创建工单并返回正确初始状态', () => {
      loginAs('student')
      const order = store.submitOrder({
        problemType: 'system',
        description: '电脑蓝屏无法开机',
        computerModel: 'ThinkPad X1',
        contact: '13800138000',
      })
      expect(order).toBeTruthy()
      expect(order.status).toBe('pending_review')
      expect(order.description).toBe('电脑蓝屏无法开机')
      expect(order.timeline).toHaveLength(1)
      expect(order.timeline[0].status).toBe('submitted')
      expect(order.contact).toBe('13800138000')
    })

    test('触发 orders:created 事件', () => {
      loginAs('student')
      const handler = jest.fn()
      store.on('orders:created', handler)
      const order = store.submitOrder({ problemType: 'system', description: 'test', contact: '1' })
      expect(handler).toHaveBeenCalledTimes(1)
      expect(handler.mock.calls[0][0].order).toBeTruthy()
    })

    test('ID 递增', () => {
      loginAs('student')
      const o1 = store.submitOrder({ problemType: 'system', description: 'A', contact: '1' })
      const o2 = store.submitOrder({ problemType: 'system', description: 'B', contact: '2' })
      expect(o1.id).not.toBe(o2.id)
    })

    test('currentUser 为 null 时不崩溃', () => {
      store.currentUser = null
      const order = store.submitOrder({ problemType: 'system', description: 'test', contact: '1' })
      expect(order).toBeNull()
    })
  })

  // ========== 状态机 ==========
  describe('状态机', () => {
    let orderId

    beforeEach(() => {
      orderId = createOrder().id
    })

    // cancelOrder
    test('可取消 pending_review 状态的工单', () => {
      loginAs('student')
      const ok = store.cancelOrder(orderId)
      expect(ok).toBe(true)
      expect(store.getOrderById(orderId).status).toBe('cancelled')
    })

    test('不可取消 processing 状态的工单', () => {
      advanceToProcessing(orderId)
      loginAs('student')
      const ok = store.cancelOrder(orderId)
      expect(ok).toBe(false)
      expect(store.getOrderById(orderId).status).toBe('processing')
    })

    test('取消不存在工单返回 false', () => {
      expect(store.cancelOrder('bad-id')).toBe(false)
    })

    // reviewOrder
    test('顾问审核通过放入大厅', () => {
      loginAs('advisor')
      const ok = store.reviewOrder(orderId, true, null)
      expect(ok).toBe(true)
      const updated = store.getOrderById(orderId)
      expect(updated.status).toBe('pending_accept')
    })

    test('顾问审核通过并分配队员', () => {
      loginAs('advisor')
      const ok = store.reviewOrder(orderId, true, 'm001')
      expect(ok).toBe(true)
      const updated = store.getOrderById(orderId)
      expect(updated.status).toBe('processing')
      expect(updated.assignedMember).toBe('m001')
    })

    test('顾问驳回工单', () => {
      loginAs('advisor')
      const ok = store.reviewOrder(orderId, false, null)
      expect(ok).toBe(true)
      expect(store.getOrderById(orderId).status).toBe('rejected')
    })

    test('审核非 pending_review 工单返回 false', () => {
      // 先审核通过
      loginAs('advisor')
      store.reviewOrder(orderId, true, null)
      // 再审核一次应该失败
      const ok2 = store.reviewOrder(orderId, true, null)
      expect(ok2).toBe(false)
    })

    // acceptOrder
    test('队员接单后状态变为 processing', () => {
      loginAs('advisor')
      store.reviewOrder(orderId, true, null) // -> pending_accept
      loginAs('member')
      store.currentUser = { id: 'm001', name: '成员A', phone: '18600186000' }
      const ok = store.acceptOrder(orderId)
      expect(ok).toBe(true)
      const updated = store.getOrderById(orderId)
      expect(updated.status).toBe('processing')
      expect(updated.assignedMember).toBe('m001')
      expect(updated.memberName).toBe('成员A')
    })

    test('接非 pending_accept 工单返回 false', () => {
      loginAs('member')
      store.currentUser = { id: 'm001', name: '成员A', phone: '186' }
      // 还是 pending_review
      const ok = store.acceptOrder(orderId)
      expect(ok).toBe(false)
    })

    // updateOrderStatus
    test('标记完成并保存处理说明', () => {
      advanceToProcessing(orderId)
      const ok = store.updateOrderStatus(orderId, 'completed', '已更换硬盘，测试通过')
      expect(ok).toBe(true)
      const updated = store.getOrderById(orderId)
      expect(updated.status).toBe('completed')
      expect(updated.processNote).toBe('已更换硬盘，测试通过')
    })

    test('更新不存在工单返回 false', () => {
      expect(store.updateOrderStatus('bad-id', 'completed', '')).toBe(false)
    })

    // submitReview
    test('学生提交评价后状态变为 reviewed', () => {
      advanceToProcessing(orderId)
      store.updateOrderStatus(orderId, 'completed', '修复完成')
      loginAs('student')
      const ok = store.submitReview(orderId, 5, '服务很专业')
      expect(ok).toBe(true)
      const updated = store.getOrderById(orderId)
      expect(updated.status).toBe('reviewed')
      expect(updated.rating).toBe(5)
      expect(updated.review).toBe('服务很专业')
    })
  })

  // ========== 查询 ==========
  describe('查询', () => {
    test('getAllOrders 返回所有工单', () => {
      createOrder({ problemType: 'system', description: 'A' })
      createOrder({ problemType: 'hardware', description: 'B' })
      expect(store.getAllOrders().length).toBe(2)
    })

    test('getOrdersByStatus 按状态过滤', () => {
      const o1 = createOrder()
      advanceToProcessing(o1.id)
      store.updateOrderStatus(o1.id, 'completed', 'done')
      const o2 = createOrder()
      const pending = store.getOrdersByStatus('pending_review')
      expect(pending.length).toBe(1)
      expect(pending[0].id).toBe(o2.id)
    })

    test('searchOrders 关键词过滤', () => {
      createOrder({ problemType: 'network', description: 'wifi连不上' })
      createOrder({ problemType: 'hardware', description: '屏幕碎了' })
      const results = store.searchOrders('wifi')
      expect(results.length).toBe(1)
    })

    test('searchOrders 空关键词返回全部', () => {
      createOrder()
      createOrder()
      expect(store.searchOrders('').length).toBe(2)
    })

    test('searchOrders 按问题类型标签搜索', () => {
      loginAs('student')
      store.submitOrder({ problemType: 'network', description: '上网问题', contact: '1' })
      // 搜索"网络"可以匹配 typeLabel（网络问题）和 problemType（network）
      expect(store.searchOrders('网络').length).toBe(1)
    })
  })

  // ========== 事件订阅 ==========
  describe('事件订阅', () => {
    test('emit 触发已注册处理函数', () => {
      const handler = jest.fn()
      store.on('test:event', handler)
      store.emit('test:event', { key: 'val' })
      expect(handler).toHaveBeenCalledWith({ key: 'val' })
    })

    test('off 取消注册', () => {
      const handler = jest.fn()
      store.on('test:event', handler)
      store.off('test:event', handler)
      store.emit('test:event', {})
      expect(handler).not.toHaveBeenCalled()
    })

    test('emit 处理函数异常不影响其它订阅者', () => {
      const handlerA = jest.fn(() => { throw new Error('boom') })
      const handlerB = jest.fn()
      store.on('test:event', handlerA)
      store.on('test:event', handlerB)
      expect(() => store.emit('test:event', {})).not.toThrow()
      expect(handlerB).toHaveBeenCalled()
    })
  })

  // ========== 数据持久化 ==========
  describe('数据持久化', () => {
    test('submitOrder 后调用 _save', () => {
      createOrder()
      expect(wx.setStorageSync).toHaveBeenCalled()
    })

    test('cancelOrder 后调用 _save', () => {
      const orderId = createOrder().id
      loginAs('student')
      store.cancelOrder(orderId)
      expect(wx.setStorageSync).toHaveBeenCalled()
    })
  })
})
