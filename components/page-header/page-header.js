Component({
  properties: {
    title: { type: String, value: '' },
    subtitle: { type: String, value: '' },
    // role: student | member | advisor
    role: { type: String, value: 'student' },
    // 透明模式：只留安全区占位，不渲染背景和标题
    transparent: { type: Boolean, value: false }
  },

  data: {
    statusBarHeight: 20,
    headerPaddingTop: 0
  },

  lifetimes: {
    attached() {
      try {
        const sysInfo = wx.getSystemInfoSync()
        const menuBtn = wx.getMenuButtonBoundingClientRect()

        const sbh = sysInfo.statusBarHeight || 20
        // 页眉顶部 padding = 状态栏高度
        // 页眉内容区域与胶囊按钮对齐
        const paddingTop = sbh + 8 // 状态栏下留 8px 间距

        this.setData({
          statusBarHeight: sbh,
          headerPaddingTop: paddingTop,
          menuBtnTop: menuBtn.top,
          menuBtnHeight: menuBtn.height,
          menuBtnRight: sysInfo.windowWidth - menuBtn.right
        })
      } catch (e) {
        this.setData({ statusBarHeight: 20, headerPaddingTop: 28 })
      }
    }
  }
})
