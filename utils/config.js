/**
 * 业务配置（非虚拟数据，属于系统配置）
 * 问题类型 / 报修模板 / 状态定义
 */

// 问题类型定义
const problemTypes = [
  { key: 'system', label: '系统故障', icon: 'computer', desc: '系统蓝屏、无法开机、系统卡顿、自动重启等操作系统相关问题' },
  { key: 'hardware', label: '硬件故障', icon: 'wrench', desc: '键盘失灵、屏幕花屏、电池不充电、散热异常等硬件问题' },
  { key: 'network', label: '网络问题', icon: 'wifi', desc: '无法连接校园网、WiFi频繁掉线、IP地址冲突等网络相关问题。请先确认是否已连接校园网WiFi' },
  { key: 'software', label: '软件安装', icon: 'package', desc: 'Office激活、专业软件安装、开发环境配置等软件安装与配置问题' },
  { key: 'virus', label: '病毒查杀', icon: 'shield', desc: '电脑中毒、弹窗广告、浏览器劫持、文件被加密等安全问题' },
  { key: 'other', label: '其他问题', icon: 'list', desc: '数据恢复、电脑清灰、硬件升级咨询等不在以上分类中的问题' }
]

// 快速报修模板
const quickTemplates = [
  { key: 'blue_screen', title: '电脑蓝屏', desc: '电脑频繁蓝屏，错误代码...', type: 'system' },
  { key: 'wifi_fail', title: '连不上WiFi', desc: '校园网连接失败，显示...', type: 'network' },
  { key: 'office_active', title: 'Office激活', desc: 'Office提示需要激活...', type: 'software' },
  { key: 'slow', title: '电脑卡顿', desc: '开机/运行速度很慢...', type: 'system' }
]

// 状态映射
const statusMap = {
  pending_review:  { label: '待审核', color: '#F39C12', bg: '#FFF8E1' },
  pending_accept:  { label: '待接单', color: '#3498DB', bg: '#E3F2FD' },
  processing:      { label: '处理中', color: '#E67E22', bg: '#FFF3E0' },
  completed:       { label: '已完成', color: '#27AE60', bg: '#E8F5E9' },
  reviewed:        { label: '已评价', color: '#2ECC71', bg: '#E8F5E9' },
  rejected:        { label: '已驳回', color: '#E74C3C', bg: '#FFEBEE' },
  cancelled:       { label: '已取消', color: '#BDC3C7', bg: '#F5F5F5' }
}

// 状态流转节点
const statusFlow = [
  { key: 'pending_review', label: '待审核', icon: 'list' },
  { key: 'pending_accept', label: '待接单', icon: 'pin' },
  { key: 'processing',     label: '处理中', icon: 'wrench' },
  { key: 'completed',      label: '已完成', icon: 'check' },
  { key: 'reviewed',       label: '已评价', icon: 'star' }
]

module.exports = { problemTypes, quickTemplates, statusMap, statusFlow }
