Component({
  properties: {
    order: {
      type: Object,
      value: {}
    },
    showActions: {
      type: Boolean,
      value: true
    },
    role: {
      type: String,
      value: 'student'
    },
    statusMap: {
      type: Object,
      value: {}
    },
    typeLabels: {
      type: Object,
      value: {}
    },
    index: {
      type: Number,
      value: 0
    }
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { order: this.properties.order })
    },

    onAccept() {
      this.triggerEvent('accept', { order: this.properties.order })
    },

    onCancel() {
      this.triggerEvent('cancel', { order: this.properties.order })
    },

    onReview() {
      this.triggerEvent('review', { order: this.properties.order })
    },

    onProcessBtn() {
      this.triggerEvent('process', { order: this.properties.order })
    }
  }
})
