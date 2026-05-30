Component({
  properties: {
    status: {
      type: String,
      value: 'pending_review'
    },
    statusMap: {
      type: Object,
      value: {}
    }
  },
  data: {
    label: '',
    color: '',
    bg: ''
  },
  lifetimes: {
    attached() {
      this._updateBadge(this.properties.status, this.properties.statusMap)
    }
  },
  observers: {
    'status, statusMap'(newVal, newMap) {
      this._updateBadge(newVal, newMap)
    }
  },
  methods: {
    _updateBadge(status, statusMap) {
      if (!statusMap || !status) return
      const info = statusMap[status]
      if (info) {
        this.setData({ label: info.label, color: info.color, bg: info.bg })
      }
    }
  }
})
