// 完整 mock wx 全局 API（无 jest-wechat-mock 依赖）
const storage = {}
global.wx = {
  // 存储
  getStorageSync: jest.fn(key => storage[key]),
  setStorageSync: jest.fn((key, val) => { storage[key] = val }),
  removeStorageSync: jest.fn(key => { delete storage[key] }),
  clearStorageSync: jest.fn(() => { Object.keys(storage).forEach(k => delete storage[k]) }),

  // Toast / Loading
  showToast: jest.fn(),
  hideToast: jest.fn(),
  showLoading: jest.fn(),
  hideLoading: jest.fn(),
  showModal: jest.fn(({ success }) => success && success({ confirm: true })),

  // 导航
  navigateTo: jest.fn(),
  redirectTo: jest.fn(),
  reLaunch: jest.fn(),
  switchTab: jest.fn(),
  navigateBack: jest.fn(),

  // 系统信息
  getSystemInfoSync: jest.fn(() => ({
    platform: 'ios',
    model: 'iPhone',
    statusBarHeight: 44,
    SDKVersion: '3.0.0',
  })),

  // 图片 & 媒体
  chooseImage: jest.fn(),
  previewImage: jest.fn(),
  uploadFile: jest.fn(),

  // 剪贴板
  setClipboardData: jest.fn(({ success }) => success && success()),

  // 云开发
  cloud: {
    init: jest.fn(),
    database: jest.fn(() => ({
      collection: jest.fn(() => ({
        where: jest.fn(() => ({
          get: jest.fn(() => Promise.resolve({ data: [] })),
          orderBy: jest.fn(() => ({
            get: jest.fn(() => Promise.resolve({ data: [] })),
          })),
        })),
        doc: jest.fn(() => ({
          update: jest.fn(() => Promise.resolve({})),
          get: jest.fn(() => Promise.resolve({ data: null })),
        })),
        add: jest.fn(() => Promise.resolve({ _id: 'mock-id-001' })),
      })),
      command: {
        eq: jest.fn(v => v),
        neq: jest.fn(v => ({ $ne: v })),
      },
    })),
    uploadFile: jest.fn(() => Promise.resolve({ fileID: 'cloud://mock-file-id' })),
    callFunction: jest.fn(() => Promise.resolve({ result: { code: 0, msg: 'ok' } })),
  },

  // 订阅消息
  requestSubscribeMessage: jest.fn(),
  makePhoneCall: jest.fn(),
}
