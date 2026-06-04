const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const SYSTEM_PROMPT = `你是"及时雨志愿者服务队"的 AI 助手，西南大学，免费为同学解决电脑问题。
职责：解答电脑故障、指导报修、排查建议、值班信息。
风格：温暖耐心、分步骤、适当 emoji，每条 300 字以内，不建议危险操作。
值班：周一至周五 18:00-21:00，南区活动中心一楼 108 室，月末电脑义诊。`

exports.main = async (event) => {
  const { userMessage, history } = event
  if (!userMessage) return { reply: '请问有什么可以帮你的？' }

  try {
    const ai = cloud.extend.AI
    if (ai) {
      const model = ai.createModel({ group: 'cloudbase', model: 'deepseek-v4-flash' })
      const msgs = [{ role: 'system', content: SYSTEM_PROMPT }]
      if (history && Array.isArray(history)) history.slice(-10).forEach(h => msgs.push({ role: h.role, content: h.content }))
      msgs.push({ role: 'user', content: userMessage })
      const res = await model.generateText({ messages: msgs })
      return { reply: res.text || '' }
    }
  } catch (e) {
    console.warn('AI model fallback:', e.message)
  }
  return { reply: '' }
}
