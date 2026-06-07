/**
 * tests/utils/store.test.js
 * 测试核心 Store 业务方法 — 静态数据 / 查询 / 工单操作 / 认证
 */
const config = require('../../utils/config')

// ========== 辅助纯函数测试（沿用原有） ==========
const _getStatusText = (status) => {
  const map = config.statusMap
  return (map[status] && map[status].label) || status
}

const _getProblemTypeText = (problemType) => {
  const types = config.problemTypes
  const found = types.find(t => t.key === problemType)
  return found ? found.label : '未知'
}

describe('store 辅助方法', () => {

  describe('_getStatusText', () => {
    test.each([
      ['pending_review', '待审核'],
      ['pending_accept', '待接单'],
      ['processing', '处理中'],
      ['completed', '已完成'],
      ['reviewed', '已评价'],
      ['rejected', '已驳回'],
      ['cancelled', '已取消'],
    ])('状态 %s → %s', (code, label) => {
      expect(_getStatusText(code)).toBe(label)
    })

    test('未知状态返回原值不崩溃', () => {
      expect(_getStatusText('unknown_status')).toBe('unknown_status')
    })

    test('空字符串返回空', () => {
      expect(_getStatusText('')).toBe('')
    })
  })

  describe('_getProblemTypeText', () => {
    test.each([
      ['system', '系统故障'],
      ['hardware', '硬件故障'],
      ['network', '网络问题'],
      ['software', '软件安装'],
      ['virus', '病毒查杀'],
      ['other', '其他问题'],
    ])('类型 %s → %s', (key, label) => {
      expect(_getProblemTypeText(key)).toBe(label)
    })

    test('不存在类型返回"未知"', () => {
      expect(_getProblemTypeText('nonexistent')).toBe('未知')
    })

    test('undefined 返回"未知"', () => {
      expect(_getProblemTypeText(undefined)).toBe('未知')
    })

    test('空字符串返回"未知"', () => {
      expect(_getProblemTypeText('')).toBe('未知')
    })
  })

  describe('getProblemTypes', () => {
    test('返回 config.problemTypes 的引用', () => {
      const types = config.problemTypes
      expect(Array.isArray(types)).toBe(true)
      expect(types.length).toBe(6)
    })
  })
})

// ========== store 实例业务方法测试 ==========
describe('store 静态数据方法', () => {
  let store
  beforeEach(() => {
    jest.resetModules()
    store = require('../../utils/store')
  })

  describe('getFAQs', () => {
    test('返回 7 条 FAQ', () => {
      const faqs = store.getFAQs()
      expect(faqs).toHaveLength(7)
    })
    test('每条包含 id/q/a', () => {
      store.getFAQs().forEach(f => {
        expect(f).toHaveProperty('id')
        expect(f).toHaveProperty('q')
        expect(f).toHaveProperty('a')
        expect(f.q.length).toBeGreaterThan(0)
        expect(f.a.length).toBeGreaterThan(0)
      })
    })
  })

  describe('getAnnouncements', () => {
    test('返回 3 条公告', () => {
      expect(store.getAnnouncements()).toHaveLength(3)
    })
    test('包含置顶公告', () => {
      const pinned = store.getAnnouncements().filter(a => a.pinned)
      expect(pinned.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('getStatusMap / getStatusFlow', () => {
    test('返回 statusMap（值相等）', () => {
      expect(store.getStatusMap()).toEqual(config.statusMap)
    })
    test('返回 statusFlow（值相等）', () => {
      expect(store.getStatusFlow()).toEqual(config.statusFlow)
    })
  })

  describe('getQuickTemplates', () => {
    test('返回 quickTemplates（值相等）', () => {
      expect(store.getQuickTemplates()).toEqual(config.quickTemplates)
    })
  })

  describe('getCurrentUser（初始态）', () => {
    test('初始无用户返回 null', () => {
      expect(store.getCurrentUser()).toBeNull()
    })
  })
})

// ========== 工单创建与查询（需要 setCurrentUser 初始化上下文） ==========
describe('store 工单创建与查询', () => {
  let store
  beforeEach(() => {
    jest.resetModules()
    jest.clearAllMocks()
    store = require('../../utils/store')
  })

  // 辅助：设置为学生用户
  function setStudent(name = '张三', phone = '13800138000') {
    store.setCurrentUser({
      id: 'student_1',
      _openid: 'openid_001',
      name,
      phone
    }, 'student')
  }

  describe('submitOrder', () => {
    test('创建工单成功并返回工单对象', () => {
      setStudent()
      const order = store.submitOrder({
        problemType: 'system',
        description: '电脑蓝屏',
        computerModel: 'ThinkPad X1',
        expectTime: '2026-06-08 18:00',
        images: ['img1.png'],
        contact: '13800138000'
      })
      expect(order).toBeTruthy()
      expect(order.id).toBeTruthy()
      expect(order.studentName).toBe('张三')
      expect(order.problemType).toBe('system')
      expect(order.description).toBe('电脑蓝屏')
      expect(order.status).toBe('pending_review')
    })

    test('工单 写入 getOrderById 可查', () => {
      setStudent()
      const created = store.submitOrder({ problemType: 'hardware', description: '键盘坏' })
      const found = store.getOrderById(created.id)
      expect(found).toBeTruthy()
      expect(found.id).toBe(created.id)
      expect(found.problemType).toBe('hardware')
    })

    test('未设置 currentUser 返回 null 不崩溃', () => {
      const order = store.submitOrder({ problemType: 'system', description: '无用户' })
      expect(order).toBeNull()
    })

    test('save 被调用（持久化）', () => {
      setStudent()
      store.submitOrder({ problemType: 'network', description: '无WiFi' })
      expect(wx.setStorageSync).toHaveBeenCalledWith('app_orders', expect.any(String))
      expect(wx.setStorageSync).toHaveBeenCalledWith('app_users', expect.any(String))
    })

    test('emit orders:created 事件', () => {
      setStudent()
      const handler = jest.fn()
      store.on('orders:created', handler)
      store.submitOrder({ problemType: 'virus', description: '病毒' })
      expect(handler).toHaveBeenCalledTimes(1)
      expect(handler.mock.calls[0][0]).toHaveProperty('order')
    })
  })

  describe('getAllOrders / getOrdersByStudent / getOrdersByStatus', () => {
    beforeEach(() => {
      setStudent()
      store.submitOrder({ problemType: 'system', description: '系统故障A' })
      store.submitOrder({ problemType: 'hardware', description: '硬件故障B' })
      store.submitOrder({ problemType: 'network', description: '网络问题C' })
    })

    test('getAllOrders 返回已创建工单（3条）', () => {
      expect(store.getAllOrders()).toHaveLength(3)
    })

    test('getOrdersByStudent 返回该学生工单', () => {
      const orders = store.getOrdersByStudent('openid_001')
      expect(orders).toHaveLength(3)
    })

    test('getOrdersByStudent 不存在的学生返回空数组', () => {
      expect(store.getOrdersByStudent('no_one')).toEqual([])
    })

    test('getOrdersByStatus(pending_review) 过滤正确', () => {
      const pending = store.getOrdersByStatus('pending_review')
      expect(pending).toHaveLength(3)
    })

    test('getOrdersByStatus(processing) 无匹配返回空', () => {
      expect(store.getOrdersByStatus('processing')).toEqual([])
    })

    test('getOrdersByStatus(all) 返回全部', () => {
      expect(store.getOrdersByStatus('all')).toHaveLength(3)
    })

    test('getOrderById 不存在返回 null', () => {
      expect(store.getOrderById('not_exist')).toBeNull()
    })
  })

  describe('searchOrders', () => {
    beforeEach(() => {
      setStudent('张三')
      store.submitOrder({ problemType: 'system', description: '电脑频繁蓝屏' })
      store.submitOrder({ problemType: 'network', description: 'WiFi无法连接' })
    })

    test('空关键词返回全部', () => {
      expect(store.searchOrders('')).toHaveLength(2)
    })

    test('按学生姓名搜索', () => {
      const results = store.searchOrders('张三')
      expect(results).toHaveLength(2)
    })

    test('按描述关键词搜索', () => {
      const results = store.searchOrders('蓝屏')
      expect(results).toHaveLength(1)
    })

    test('无匹配返回空数组', () => {
      expect(store.searchOrders('不存在的关键词')).toEqual([])
    })
  })
})

// ========== 工单状态变更（cancelOrder / updateOrderStatus / submitReview） ==========
describe('store 工单状态变更', () => {
  let store
  beforeEach(() => {
    jest.resetModules()
    jest.clearAllMocks()
    store = require('../../utils/store')
    store.setCurrentUser({
      id: 'student_1',
      _openid: 'openid_001',
      name: '张三',
      phone: '13800138000'
    }, 'student')
  })

  describe('cancelOrder', () => {
    test('pending_review 状态可撤回', () => {
      const order = store.submitOrder({ problemType: 'system', description: 'test' })
      const result = store.cancelOrder(order.id)
      expect(result).toBe(true)
      const updated = store.getOrderById(order.id)
      expect(updated.status).toBe('cancelled')
    })

    test('processing 状态不可撤回', () => {
      const order = store.submitOrder({ problemType: 'system', description: 'test' })
      order.status = 'processing' // 模拟状态变更
      const result = store.cancelOrder(order.id)
      expect(result).toBe(false)
      expect(store.getOrderById(order.id).status).toBe('processing')
    })

    test('不存在的工单返回 false', () => {
      expect(store.cancelOrder('no_id')).toBe(false)
    })

    test('撤回后 timeline 追加 cancelled 记录', () => {
      const order = store.submitOrder({ problemType: 'system', description: 'test' })
      store.cancelOrder(order.id)
      const updated = store.getOrderById(order.id)
      const lastEvent = updated.timeline[updated.timeline.length - 1]
      expect(lastEvent.status).toBe('cancelled')
      expect(lastEvent.operator).toBe('张三')
    })
  })

  describe('updateOrderStatus', () => {
    test('更新状态和备注', () => {
      const order = store.submitOrder({ problemType: 'system', description: 'test' })
      const result = store.updateOrderStatus(order.id, 'processing', '正在处理中')
      expect(result).toBe(true)
      const updated = store.getOrderById(order.id)
      expect(updated.status).toBe('processing')
      expect(updated.processNote).toBe('正在处理中')
    })

    test('不存在的工单返回 false', () => {
      expect(store.updateOrderStatus('no_id', 'processing', '')).toBe(false)
    })
  })

  describe('submitReview', () => {
    test('提交评价后状态变为 reviewed', () => {
      const order = store.submitOrder({ problemType: 'system', description: 'test' })
      const result = store.submitReview(order.id, 5, '服务很好')
      expect(result).toBe(true)
      const updated = store.getOrderById(order.id)
      expect(updated.status).toBe('reviewed')
      expect(updated.rating).toBe(5)
      expect(updated.review).toBe('服务很好')
    })

    test('不存在的工单返回 false', () => {
      expect(store.submitReview('no_id', 3, '还行')).toBe(false)
    })
  })
})

// ========== 工单审核与接单（reviewOrder / acceptOrder） ==========
describe('store 审核与接单', () => {
  let store

  beforeEach(() => {
    jest.resetModules()
    jest.clearAllMocks()
    store = require('../../utils/store')
  })

  describe('reviewOrder（顾问审核）', () => {
    beforeEach(() => {
      // 先创建学生用户和工单
      store.setCurrentUser({
        id: 'student_1', _openid: 'openid_001',
        name: '学生张三', phone: '13800138000'
      }, 'student')
      store.submitOrder({ problemType: 'system', description: '电脑蓝屏' })
      // 切换到顾问身份
      store.setCurrentUser({
        id: 'advisor_1', _openid: 'openid_adv',
        name: '顾老师', phone: '13900139000'
      }, 'advisor')
    })

    test('审核通过（不指定队员）→ pending_accept', () => {
      const orders = store.getAllOrders()
      const result = store.reviewOrder(orders[0].id, true, null)
      expect(result).toBe(true)
      const updated = store.getOrderById(orders[0].id)
      expect(updated.status).toBe('pending_accept')
    })

    test('审核通过（指定队员）→ processing', () => {
      // 先创建队员
      store.setCurrentUser({
        id: 'member_1', _openid: 'openid_mem',
        name: '队员李四', phone: '13912345678'
      }, 'member')
      // 切回顾问
      store.setCurrentUser({
        id: 'advisor_1', _openid: 'openid_adv',
        name: '顾老师', phone: '13900139000'
      }, 'advisor')
      const orders = store.getAllOrders()
      const result = store.reviewOrder(orders[0].id, true, 'member_1')
      expect(result).toBe(true)
      const updated = store.getOrderById(orders[0].id)
      expect(updated.status).toBe('processing')
      expect(updated.assignedMember).toBe('member_1')
      expect(updated.memberName).toBe('队员李四')
    })

    test('审核驳回 → rejected', () => {
      const orders = store.getAllOrders()
      const result = store.reviewOrder(orders[0].id, false, null)
      expect(result).toBe(true)
      expect(store.getOrderById(orders[0].id).status).toBe('rejected')
    })

    test('非 pending_review 状态不可审核', () => {
      const orders = store.getAllOrders()
      store.reviewOrder(orders[0].id, false, null) // 先驳回
      const result = store.reviewOrder(orders[0].id, true, null) // 再审核
      expect(result).toBe(false)
    })
  })

  describe('acceptOrder（队员接单）', () => {
    test('pending_accept 状态可接单', () => {
      // 学生创建工单
      store.setCurrentUser({
        id: 'student_1', _openid: 'openid_001',
        name: '学生张三', phone: '13800138000'
      }, 'student')
      const order = store.submitOrder({ problemType: 'system', description: '电脑蓝屏' })
      // 顾问审核通过
      store.setCurrentUser({
        id: 'advisor_1', _openid: 'openid_adv',
        name: '顾老师', phone: '13900139000'
      }, 'advisor')
      store.reviewOrder(order.id, true, null)
      // 队员接单
      store.setCurrentUser({
        id: 'member_1', _openid: 'openid_mem',
        name: '队员李四', phone: '13912345678'
      }, 'member')
      const result = store.acceptOrder(order.id)
      expect(result).toBe(true)
      const updated = store.getOrderById(order.id)
      expect(updated.status).toBe('processing')
      expect(updated.memberName).toBe('队员李四')
    })

    test('非 pending_accept 状态不能接单', () => {
      store.setCurrentUser({
        id: 'member_1', _openid: 'openid_mem',
        name: '队员李四', phone: '13912345678'
      }, 'member')
      const result = store.acceptOrder('no_such_order')
      expect(result).toBe(false)
    })
  })
})

// ========== 统计与列表 ==========
describe('store 统计与列表方法', () => {
  let store
  beforeEach(() => {
    jest.resetModules()
    jest.clearAllMocks()
    store = require('../../utils/store')
    store.setCurrentUser({
      id: 'student_1', _openid: 'openid_001',
      name: '张三', phone: '13800138000'
    }, 'student')
    store.submitOrder({ problemType: 'system', description: '系统故障' })
    store.submitOrder({ problemType: 'hardware', description: '硬件故障' })
    store.submitOrder({ problemType: 'network', description: '网络问题' })
  })

  describe('getDashboardStats', () => {
    test('统计各状态工单数', () => {
      const stats = store.getDashboardStats()
      expect(stats.total).toBeGreaterThanOrEqual(3)
      expect(stats.pendingReview).toBe(3)
      expect(stats.processing).toBe(0)
      expect(stats.completed).toBe(0)
    })
  })

  describe('getProblemTypeStats', () => {
    test('按问题类型统计数量', () => {
      const stats = store.getProblemTypeStats()
      const systemStat = stats.find(s => s.key === 'system')
      expect(systemStat.count).toBe(1)
    })
  })

  describe('getMemberList', () => {
    test('空成员列表返回空数组', () => {
      expect(store.getMemberList()).toEqual([])
    })

    test('有成员时返回含工单统计的列表', () => {
      store.setCurrentUser({
        id: 'member_1', _openid: 'openid_mem',
        name: '李四', phone: '13900139000'
      }, 'member')
      const list = store.getMemberList()
      expect(list).toHaveLength(1)
      expect(list[0].name).toBe('李四')
      expect(list[0]).toHaveProperty('totalOrders')
      expect(list[0]).toHaveProperty('completedOrders')
    })
  })
})

// ========== 事件系统 ==========
describe('store 事件系统', () => {
  let store
  beforeEach(() => {
    jest.resetModules()
    store = require('../../utils/store')
  })

  test('on 注册 + emit 触发', () => {
    const handler = jest.fn()
    store.on('test:event', handler)
    store.emit('test:event', { key: 'value' })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith({ key: 'value' })
  })

  test('off 取消注册后不再触发', () => {
    const handler = jest.fn()
    store.on('test:event', handler)
    store.off('test:event', handler)
    store.emit('test:event', {})
    expect(handler).not.toHaveBeenCalled()
  })

  test('多次 emit 触发多次', () => {
    const handler = jest.fn()
    store.on('multi:event', handler)
    store.emit('multi:event', 1)
    store.emit('multi:event', 2)
    expect(handler).toHaveBeenCalledTimes(2)
  })

  test('handler 异常不影响其他 handler', () => {
    const badHandler = jest.fn(() => { throw new Error('oops') })
    const goodHandler = jest.fn()
    store.on('error:event', badHandler)
    store.on('error:event', goodHandler)
    expect(() => store.emit('error:event', {})).not.toThrow()
    expect(badHandler).toHaveBeenCalled()
    expect(goodHandler).toHaveBeenCalled()
  })
})

// ========== 用户登录与认证（异步方法） ==========
describe('store 认证方法', () => {
  let store
  beforeEach(() => {
    jest.resetModules()
    jest.clearAllMocks()
    store = require('../../utils/store')
  })

  describe('registerUser', () => {
    test('新用户注册成功', async () => {
      const user = await store.registerUser('student',
        { nickName: '新同学', avatarUrl: '' },
        { name: '王五', phone: '13800138888', grade: '2025级' }
      )
      expect(user).toBeTruthy()
      expect(user.nickName).toBe('新同学')
      expect(user.name).toBe('王五')
      expect(user.role).toBe('student')
    })

    test('注册后 currentUser 已设置', async () => {
      const user = await store.registerUser('member',
        { nickName: '队员A', avatarUrl: '' },
        { name: '赵六', phone: '13900139999', department: '技术部' }
      )
      const current = store.getCurrentUser()
      expect(current).toBeTruthy()
      expect(current.name).toBe('赵六')
    })
  })

  describe('loginByAccount', () => {
    test('账号不存在返回 null', async () => {
      const user = await store.loginByAccount('student', 'wrong_account', '123456')
      expect(user).toBeNull()
    })
  })

  describe('loginMock（离线回退）', () => {
    test('登录成功返回用户对象', () => {
      const user = store.loginMock('student', { nickName: '离线用户' }, { name: '测试', phone: '13800000000' })
      expect(user).toBeTruthy()
      expect(user.name).toBe('测试')
      expect(user.role).toBe('student')
    })

    test('无任何数据来源返回 null', () => {
      const user = store.loginMock('student', {}, {})
      expect(user).toBeNull()
    })
  })

  describe('checkUserExists', () => {
    test('CloudBase 不可用返回 null（不崩溃）', async () => {
      // 模拟 database 未初始化
      const oldDb = wx.cloud.database
      wx.cloud.database = jest.fn(() => null)
      jest.resetModules()
      store = require('../../utils/store')
      const result = await store.checkUserExists()
      expect(result).toBeNull()
      wx.cloud.database = oldDb
    })
  })
})

// ========== setCurrentUser 身份切换 ==========
describe('store setCurrentUser', () => {
  let store
  beforeEach(() => {
    jest.resetModules()
    store = require('../../utils/store')
  })

  test('设置学生用户后 getCurrentUser 匹配', () => {
    store.setCurrentUser({
      id: 's1', _openid: 'openid_s1', name: '学生A', phone: '13800000001'
    }, 'student')
    expect(store.getCurrentUser().name).toBe('学生A')
  })

  test('设置队员用户后 getCurrentUser 匹配', () => {
    store.setCurrentUser({
      id: 'm1', _openid: 'openid_m1', name: '队员B', phone: '13800000002'
    }, 'member')
    expect(store.getCurrentUser().name).toBe('队员B')
  })

  test('覆盖同一用户不重复添加', () => {
    store.setCurrentUser({
      id: 's1', _openid: 'openid_s1', name: '学生A', phone: '13800000001'
    }, 'student')
    store.setCurrentUser({
      id: 's1', _openid: 'openid_s1', name: '学生A改', phone: '13800000001'
    }, 'student')
    expect(store.getCurrentUser().name).toBe('学生A改')
  })
})
