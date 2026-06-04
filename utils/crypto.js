/**
 * 简易密码加盐哈希（校园项目级别安全）
 * 比明文存储强，但远不如服务器端 bcrypt
 */
const SALT_PREFIX = 'jsy@2026_'

function strToHash(str) {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash |= 0
  }
  // 组合多层 hash 防止碰撞
  const h1 = Math.abs(hash).toString(36)
  let h2 = 0
  for (let i = str.length - 1; i >= 0; i--) {
    h2 = ((h2 << 5) - h2) + str.charCodeAt(i)
    h2 |= 0
  }
  return h1 + '_' + Math.abs(h2).toString(36)
}

/** 对密码进行加盐哈希 */
function hashPassword(password) {
  return strToHash(SALT_PREFIX + password + SALT_PREFIX.split('').reverse().join(''))
}

/** 验证密码是否匹配 */
function verifyPassword(password, hash) {
  return hashPassword(password) === hash
}

module.exports = { hashPassword, verifyPassword }
