Component({
  properties: {
    icon: {
      type: String,
      value: 'file'
    },
    title: {
      type: String,
      value: '暂无数据'
    },
    desc: {
      type: String,
      value: ''
    },
    showBtn: {
      type: Boolean,
      value: false
    },
    btnText: {
      type: String,
      value: '去添加'
    }
  },
  methods: {
    onBtnTap() {
      this.triggerEvent('btntap')
    }
  }
})
