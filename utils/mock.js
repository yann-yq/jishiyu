/**
 * Mock 数据源
 * 预设学生/队员/顾问用户、工单数据、公告FAQ
 */

// ========== 预设用户 ==========
const students = [
  { id: 's001', name: '张三', phone: '138****6789', department: '计算机科学与技术', grade: '2023级' },
  { id: 's002', name: '李四', phone: '159****8901', department: '软件工程', grade: '2022级' },
  { id: 's003', name: '王五', phone: '177****2345', department: '网络工程', grade: '2024级' }
]

const members = [
  { id: 'm001', name: '赵六', phone: '186****4567', role: '队员', joinDate: '2023-09', orderCount: 23, rating: 4.8 },
  { id: 'm002', name: '钱七', phone: '135****7890', role: '队员', joinDate: '2023-09', orderCount: 18, rating: 4.6 },
  { id: 'm003', name: '孙八', phone: '152****0123', role: '队员', joinDate: '2024-03', orderCount: 11, rating: 4.9 }
]

const advisors = [
  { id: 'a001', name: '周顾问', phone: '139****3456', role: '顾问', joinDate: '2022-09' },
  { id: 'a002', name: '吴顾问', phone: '158****6789', role: '顾问', joinDate: '2022-09' }
]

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

// ========== 预设工单（已清空，数据来自云端） ==========
const orders = []

// ========== 公告和FAQ ==========
const announcements = [
  {
    id: 'ann_001',
    title: '【通知】期末复习期间服务安排',
    content: '期末考试期间（6月15日-7月5日），服务队将减少线下服务，优先处理线上远程可解决的问题。请同学们提前预约。',
    time: '2026-05-20',
    pinned: true
  },
  {
    id: 'ann_002',
    title: '【新功能】图片上传功能已上线',
    content: '提交报修时现在可以上传截图和照片啦！清晰的错误截图能帮助队员更快定位问题。',
    time: '2026-05-15',
    pinned: false
  }
]

const faqs = [
  {
    id: 'faq_001',
    q: '校园网连接不上怎么办？',
    a: '请先确认：1）是否已连接正确的WiFi（SWU-WiFi）；2）尝试忘记网络后重新连接；3）检查是否欠费。如以上均无效，请提交报修工单。'
  },
  {
    id: 'faq_002',
    q: 'Office如何激活？',
    a: '西南大学已购买Office 365教育版授权。请登录 portal.office.com，使用学号邮箱登录后下载并激活。如遇问题请提交报修。'
  },
  {
    id: 'faq_003',
    q: '电脑蓝屏怎么办？',
    a: '建议先记录蓝屏错误代码，尝试重启电脑。如果频繁蓝屏，请截图错误代码并通过小程序提交报修，队员会尽快处理。'
  },
  {
    id: 'faq_004',
    q: '服务队的服务时间是？',
    a: '线上受理：周一至周日 8:00-22:00；线下服务：周一至周五 12:30-14:00 和 18:00-20:00（需提前预约）。'
  },
  {
    id: 'faq_005',
    q: '报修后多久能处理？',
    a: '一般在提交后2小时内会完成审核，队员接单后会主动联系你。紧急问题可备注"紧急"，顾问将优先处理。'
  }
]

// 状态映射
const statusMap = {
  'pending_review': { label: '待审核', color: '#F39C12', bg: '#FFF8E1' },
  'pending_accept': { label: '待接单', color: '#3498DB', bg: '#E3F2FD' },
  'processing': { label: '处理中', color: '#E67E22', bg: '#FFF3E0' },
  'completed': { label: '已完成', color: '#27AE60', bg: '#E8F5E9' },
  'reviewed': { label: '已评价', color: '#2ECC71', bg: '#E8F5E9' },
  'rejected': { label: '已驳回', color: '#E74C3C', bg: '#FFEBEE' },
  'cancelled': { label: '已取消', color: '#BDC3C7', bg: '#F5F5F5' }
}

// 状态流转节点
const statusFlow = [
  { key: 'pending_review', label: '待审核', icon: 'list' },
  { key: 'pending_accept', label: '待接单', icon: 'pin' },
  { key: 'processing', label: '处理中', icon: 'wrench' },
  { key: 'completed', label: '已完成', icon: 'check' },
  { key: 'reviewed', label: '已评价', icon: 'star' }
]

module.exports = {
  students,
  members,
  advisors,
  problemTypes,
  quickTemplates,
  orders,
  announcements,
  faqs,
  statusMap,
  statusFlow
}
