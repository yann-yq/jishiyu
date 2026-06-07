var DIAGRAMS = {};
DIAGRAMS._projectTitle = '及时雨 — 工作流程';

// ========== 架构总览 ==========
DIAGRAMS.overview = {
  title: '及时雨志愿者服务队 — 架构总览',
  sub: '微信小程序 + CloudBase 云开发',
  navLabel: '📐 架构总览',
  navSub: '模块关系 & 数据流',
  NODES: [
    // 第0列：入口
    { id: 'loginPage', label: '登录/注册页', type: 'entry', x: 30, y: 60, w: 260, sections: [
      { title: '入口流程', attrs: [
        { id: 'loginPage.auth', name: '微信授权', desc: '获取头像昵称', detail: '通过 open-type="chooseAvatar" 和 type="nickname" 获取用户基本信息' },
        { id: 'loginPage.role', name: '选择身份', desc: '学生/队员/顾问', detail: '三种角色对应不同的注册流程和登录校验方式' },
        { id: 'loginPage.student', name: '学生注册', desc: '姓名+手机号', detail: '填写姓名、手机号、院系、年级后注册。已有账号可直接登录。' },
        { id: 'loginPage.member', name: '队员注册', desc: '邀请码验证', detail: '需要顾问提供的8位邀请码，验证通过后填写基本信息' },
        { id: 'loginPage.advisor', name: '顾问登录', desc: '账号+密码', detail: '使用管理员分配的账号密码登录，含5次失败锁定机制' },
      ]},
    ]},
    // 第1列：三种角色首页
    { id: 'studentHome', label: '学生首页', type: 'entry', x: 360, y: 40, w: 260, sections: [
      { title: '核心功能', attrs: [
        { id: 'studentHome.submit', name: '提交报修', desc: '选择问题类型，填写故障描述' },
        { id: 'studentHome.orders', name: '我的工单', desc: '查看全部工单状态' },
        { id: 'studentHome.faq', name: '常见问题', desc: '自助指南 & 公告' },
      ]},
    ]},
    { id: 'memberHome', label: '队员首页', type: 'entry', x: 360, y: 230, w: 260, sections: [
      { title: '核心功能', attrs: [
        { id: 'memberHome.hall', name: '工单大厅', desc: '浏览待接单工单，抢单处理' },
        { id: 'memberHome.tasks', name: '我的接单', desc: '管理已接工单，标记完成' },
      ]},
    ]},
    { id: 'advisorHome', label: '顾问首页', type: 'entry', x: 360, y: 420, w: 260, sections: [
      { title: '核心功能', attrs: [
        { id: 'advisorHome.manage', name: '工单管理', desc: '审核通过/驳回，分配队员' },
        { id: 'advisorHome.members', name: '团队管理', desc: '队员列表，生成邀请码' },
        { id: 'advisorHome.stats', name: '数据统计', desc: '工单分布 & 队员排名' },
      ]},
    ]},
    // 第2列：共享页面
    { id: 'sharedPages', label: '共享页面', type: 'module', x: 690, y: 120, w: 260, sections: [
      { title: '页面列表', attrs: [
        { id: 'shared.detail', name: '工单详情', desc: '状态进度条+时间线+操作按钮' },
        { id: 'shared.review', name: '服务评价', desc: '1-5星评分+文字评价' },
        { id: 'shared.profile', name: '个人中心', desc: '用户信息+切换身份+反馈' },
      ]},
    ]},
    // 第2列下：CloudBase
    { id: 'cloudBase', label: 'CloudBase 云开发', type: 'module', x: 690, y: 400, w: 280, sections: [
      { title: '数据集合', attrs: [
        { id: 'cloud.users', name: 'users 表', desc: '用户信息', detail: 'nickName, avatarUrl, name, phone, role, department, orderCount, rating' },
        { id: 'cloud.orders', name: 'orders 表', desc: '工单数据', detail: 'id, studentName, problemType, status, assignedMember, timeline, rating' },
        { id: 'cloud.invite', name: 'invite_codes 表', desc: '邀请码', detail: 'code, role, expireAt, maxUses, usedCount' },
        { id: 'cloud.feedbacks', name: 'feedbacks 表', desc: '用户反馈', detail: 'userName, type, description, status' },
      ]},
    ]},
    // 第3列：工单状态
    { id: 'orderFlow', label: '工单状态流转', type: 'data', x: 1040, y: 40, w: 280, sections: [
      { title: '状态节点（7个）', attrs: [
        { id: 'flow.pending', name: '① 待审核', desc: '提交后初始状态', val: '🟡' },
        { id: 'flow.accept2', name: '② 待接单 →', desc: '审核通过进大厅', val: '🔵' },
        { id: 'flow.processing', name: '③ 处理中 →', desc: '队员接单后处理', val: '🟠' },
        { id: 'flow.completed', name: '④ 已完成 →', desc: '队员标记完成', val: '🟢' },
        { id: 'flow.reviewed', name: '⑤ 已评价 ✓', desc: '学生打分评价', val: '✅' },
        { id: 'flow.rejected', name: '✗ 已驳回', desc: '顾问驳回（终态）', val: '🔴' },
        { id: 'flow.cancelled', name: '✗ 已取消', desc: '学生撤回（终态）', val: '⬜' },
      ]},
    ]},
    // 工具层
    { id: 'storeLayer', label: 'Store 数据层', type: 'module', x: 1040, y: 380, w: 280, sections: [
      { title: '核心方法', attrs: [
        { id: 'store.init', name: 'init()', desc: '从本地缓存+云端加载数据' },
        { id: 'store.submit', name: 'submitOrder()', desc: '提交工单，同步到云' },
        { id: 'store.accept', name: 'acceptOrder()', desc: '队员接单，更新状态' },
        { id: 'store.review', name: 'reviewOrder()', desc: '顾问审核，通过/驳回' },
        { id: 'store.sync', name: '_syncOrderToCloud()', desc: '异步同步到 CloudBase' },
      ]},
    ]},
    { id: 'cryptoUtil', label: '工具模块', type: 'function', x: 1040, y: 600, w: 260, sections: [
      { title: '工具函数', attrs: [
        { id: 'crypto.hash', name: 'hashPassword()', desc: '密码加盐哈希' },
        { id: 'util.format', name: 'formatTime()', desc: '时间格式化' },
        { id: 'notify.send', name: '发送订阅消息', desc: '状态变更通知' },
      ]},
    ]},
  ],
  CONNECTIONS: [
    // 登录 → 各首页
    ['loginPage.student', 'studentHome.submit', '#a6e3a1', false],
    ['loginPage.member', 'memberHome.hall', '#a6e3a1', false],
    ['loginPage.advisor', 'advisorHome.manage', '#a6e3a1', false],
    // 学生操作 → 共享页
    ['studentHome.orders', 'shared.detail', '#89b4fa', false],
    ['memberHome.tasks', 'shared.detail', '#89b4fa', false],
    ['advisorHome.manage', 'shared.detail', '#89b4fa', false],
    // 评价
    ['shared.detail', 'shared.review', '#f5c2e7', true],
    // Store 操作 CloudBase
    ['storeLayer.init', 'cloudBase', '#fab387', false],
    ['storeLayer.submit', 'cloud.orders', '#a6e3a1', false],
    ['storeLayer.accept', 'orderFlow', '#a6e3a1', false],
    ['storeLayer.review', 'orderFlow', '#a6e3a1', false],
    // 工单状态流
    ['flow.pending', 'flow.accept2', '#a6e3a1', false],
    ['flow.accept2', 'flow.processing', '#a6e3a1', false],
    ['flow.processing', 'flow.completed', '#a6e3a1', false],
    ['flow.completed', 'flow.reviewed', '#a6e3a1', false],
    ['flow.pending', 'flow.rejected', '#f38ba8', true],
    ['flow.pending', 'flow.cancelled', '#f38ba8', true],
    // 咨询
    ['advisorHome.members', 'cloud.invite', '#89b4fa', false],
  ],
  GROUPS: [
    { id: 'g-login', label: '入口层', nodes: ['loginPage'], color: '#f9e2af', bg: 'rgba(249,226,175,0.03)' },
    { id: 'g-roles', label: '三大角色首页', nodes: ['studentHome', 'memberHome', 'advisorHome'], color: '#89b4fa', bg: 'rgba(137,180,250,0.03)' },
    { id: 'g-shared', label: '共享页面 & 云端', nodes: ['sharedPages', 'cloudBase'], color: '#a6e3a1', bg: 'rgba(166,227,161,0.03)' },
    { id: 'g-flow', label: '工单流转 & 数据层', nodes: ['orderFlow', 'storeLayer', 'cryptoUtil'], color: '#cba6f7', bg: 'rgba(203,166,247,0.03)' },
  ],
};

// ========== 工单流转详情 ==========
DIAGRAMS.order_lifecycle = {
  title: '工单生命周期 — 完整流转',
  sub: '从提交到评价的完整状态机',
  navLabel: '🔄 工单流转',
  navSub: '状态机 & 操作者',
  NODES: [
    { id: 'student_action', label: '学生操作', type: 'entry', x: 30, y: 60, w: 260, sections: [
      { title: '可执行操作', attrs: [
        { id: 'sa.submit', name: '提交报修', desc: '选择问题类型+填描述+上传图片',
          detail: '1) 选择问题类型(系统/硬件/网络/软件/病毒/其他)\n2) 填写故障描述\n3) 输入电脑型号\n4) 上传故障截图(最多3张)\n5) 填写联系方式\n6) 提交→状态变为 pending_review',
          io: { input: 'problemType, description, images', output: 'order 状态: pending_review' } },
        { id: 'sa.cancel', name: '撤回工单', desc: '只能在待审核/待接单时撤回',
          detail: '学生可在 pending_review 或 pending_accept 状态下取消工单。取消后工单进入 cancelled 终态。' },
        { id: 'sa.review', name: '评价服务', desc: '工单完成后1-5星评价',
          detail: '队员标记完成后，学生可进入评价页打分并填写文字评价。提交后状态变为 reviewed。' },
      ]},
    ]},
    { id: 'advisor_action', label: '顾问操作', type: 'entry', x: 360, y: 60, w: 260, sections: [
      { title: '可执行操作', attrs: [
        { id: 'aa.approve', name: '审核通过', desc: '工单进入大厅或直接分配',
          detail: '顾问审核工单内容，确认无误后点击通过。支持两种模式：\n① 放入工单大厅(pending_accept)\n② 直接指定队员(processing)\n审核通过后发送订阅消息通知学生。' },
        { id: 'aa.reject', name: '驳回工单', desc: '退回工单并附说明',
          detail: '如果工单信息不完整或不符合服务范围，顾问可以驳回。\n驳回后工单状态变为 rejected，流程终止。' },
        { id: 'aa.assign', name: '分配队员', desc: '审核通过时指定队员',
          detail: '顾问在审核通过时可选择将工单直接分配给特定队员，减少等待时间。\n被分配的队员订单计数 +1。' },
        { id: 'aa.invite', name: '生成邀请码', desc: '创建队员/顾问邀请码',
          detail: '在团队管理页设置角色、最大使用次数、有效期。\n邀请码用于新队员注册，用完自动失效。' },
      ]},
    ]},
    { id: 'member_action', label: '队员操作', type: 'entry', x: 690, y: 60, w: 260, sections: [
      { title: '可执行操作', attrs: [
        { id: 'ma.accept', name: '接单', desc: '从大厅抢单，联系学生',
          detail: '队员在工单大厅浏览待接单工单，按问题类型筛选。\n点击接单后确认，状态变为 processing。\n同时队员的 orderCount +1（云端累加）。' },
        { id: 'ma.process', name: '标记完成', desc: '填写处理说明后完成',
          detail: '处理完问题后，填写处理说明(处理过程+结果)。\n点击确认完成后状态变为 completed。\n学生将收到完成通知，可进入评价。' },
      ]},
    ]},
    { id: 'state_machine', label: '工单状态机', type: 'data', x: 30, y: 400, w: 920, sections: [
      { title: '状态定义', attrs: [
        { id: 'st.pending_review', name: 'pending_review   待审核  🟡  初始状态', val: '→ 顾问审核通过/驳回' },
        { id: 'st.pending_accept', name: 'pending_accept   待接单  🔵', val: '→ 队员从大厅接单' },
        { id: 'st.processing', name: 'processing        处理中  🟠', val: '→ 队员标记完成' },
        { id: 'st.completed', name: 'completed         已完成  🟢', val: '→ 学生评价' },
        { id: 'st.reviewed', name: 'reviewed          已评价  ✅  终态', val: '→ 流程结束' },
        { id: 'st.rejected', name: 'rejected          已驳回  🔴  终态', val: '→ 流程结束（顾问驳回）' },
        { id: 'st.cancelled', name: 'cancelled         已取消  ⬜  终态', val: '→ 流程结束（学生撤回）' },
      ]},
      { title: '流转规则', attrs: [
        { id: 'rule.1', name: 'pending_review → pending_accept     顾问审核通过', val: '顾问' },
        { id: 'rule.2', name: 'pending_review → processing         顾问直接分配', val: '顾问' },
        { id: 'rule.3', name: 'pending_review → rejected           顾问驳回', val: '顾问' },
        { id: 'rule.4', name: 'pending_accept → processing         队员抢单', val: '队员' },
        { id: 'rule.5', name: 'processing → completed              队员标记完成', val: '队员' },
        { id: 'rule.6', name: 'completed → reviewed                学生评价', val: '学生' },
        { id: 'rule.7', name: 'pending_review → cancelled          学生撤回', val: '学生' },
        { id: 'rule.8', name: 'pending_accept → cancelled          学生撤回', val: '学生' },
      ]},
    ]},
  ],
  CONNECTIONS: [
    // 角色操作连线
    ['sa.submit', 'st.pending_review', '#a6e3a1', false],
    ['sa.cancel', 'st.cancelled', '#f38ba8', true],
    ['sa.review', 'st.reviewed', '#f5c2e7', true],
    ['aa.approve', 'st.pending_accept', '#a6e3a1', false],
    ['aa.reject', 'st.rejected', '#f38ba8', true],
    ['aa.assign', 'st.processing', '#a6e3a1', false],
    ['ma.accept', 'st.processing', '#a6e3a1', false],
    ['ma.process', 'st.completed', '#a6e3a1', false],
  ],
  GROUPS: [
    { id: 'g-actors', label: '三类角色可执行的操作', nodes: ['student_action', 'advisor_action', 'member_action'], color: '#89b4fa', bg: 'rgba(137,180,250,0.04)' },
    { id: 'g-state', label: '工单状态机 & 流转规则', nodes: ['state_machine'], color: '#fab387', bg: 'rgba(250,179,135,0.04)' },
  ],
};
