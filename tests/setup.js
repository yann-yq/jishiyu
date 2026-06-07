/**
 * 测试环境 setup — 模拟微信小程序全局 API
 * 让 utils 模块在不依赖真机/开发者工具的情况下可测
 */
global.wx = {
  // Storage
  getStorageSync: jest.fn(() => []),
  setStorageSync: jest.fn(),
  removeStorageSync: jest.fn(),

  // Toast / Loading
  showToast: jest.fn(),
  showLoading: jest.fn(),
  hideLoading: jest.fn(),

  // Cloud
  cloud: {
    callFunction: jest.fn(() => Promise.resolve({ result: {} })),
    database: jest.fn(() => ({
      collection: jest.fn(() => ({
        add: jest.fn(() => Promise.resolve({ _id: 'test_doc_id' })),
        doc: jest.fn(() => ({
          get: jest.fn(() => Promise.resolve({ data: {} })),
          update: jest.fn(() => Promise.resolve({ stats: { updated: 1 } })),
          remove: jest.fn(() => Promise.resolve({ stats: { removed: 1 } })),
          set: jest.fn(() => Promise.resolve({ stats: { updated: 1 } }))
        })),
        where: jest.fn(() => ({
          get: jest.fn(() => Promise.resolve({ data: [] })),
          orderBy: jest.fn(function () { return this }),
          limit: jest.fn(function () { return this }),
          skip: jest.fn(function () { return this }),
          count: jest.fn(() => Promise.resolve({ total: 0 })),
          remove: jest.fn(() => Promise.resolve({ stats: { removed: 0 } }))
        })),
        orderBy: jest.fn(function () { return this }),
        limit: jest.fn(function () { return this }),
        skip: jest.fn(function () { return this }),
        get: jest.fn(() => Promise.resolve({ data: [] })),
        count: jest.fn(() => Promise.resolve({ total: 0 }))
      })),
      command: {
        eq: jest.fn(v => ({ v, op: 'eq' })),
        neq: jest.fn(v => ({ v, op: 'neq' })),
        gt: jest.fn(v => ({ v, op: 'gt' })),
        gte: jest.fn(v => ({ v, op: 'gte' })),
        lt: jest.fn(v => ({ v, op: 'lt' })),
        lte: jest.fn(v => ({ v, op: 'lte' }))
      },
      RegExp: jest.fn(opts => ({ opts }))
    }))
  }
}
