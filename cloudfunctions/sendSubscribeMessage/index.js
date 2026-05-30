const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

/**
 * 发送微信订阅消息
 *
 * 调用方式 (客户端):
 *   wx.cloud.callFunction({ name: 'sendSubscribeMessage', data: {
 *     openid, templateId, page, data
 *   }})
 *
 * 参数:
 *   openid    - 接收消息的用户 openid
 *   templateId - 订阅消息模板 ID
 *   page      - 点击消息跳转的小程序页面 (可选)
 *   data      - 模板内容，格式见微信文档
 */
exports.main = async (event, context) => {
  const { openid, templateId, page, data } = event

  if (!openid || !templateId || !data) {
    return { code: -1, msg: 'Missing required parameters: openid, templateId, data' }
  }

  try {
    const result = await cloud.openapi.subscribeMessage.send({
      touser: openid,
      templateId,
      page: page || '',
      data,
      miniprogramState: 'formal',
    })
    return { code: 0, msg: 'ok' }
  } catch (err) {
    // 用户拒绝订阅或模板 ID 无效是预期行为，不抛异常
    console.error('[sendSubscribeMessage] Failed:', err.errMsg || err.message)
    return { code: -2, msg: err.errMsg || err.message }
  }
}
