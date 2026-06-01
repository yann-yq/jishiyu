/**
 * simple-chart — 轻量 Canvas 2D 水平柱状图
 *
 * 不依赖 ECharts，直接用 Canvas 2D API 绘制。
 * 支持动画、圆角柱体、标签显示。
 *
 * Props:
 *   data  - Array<{label, value, color?}>
 *   maxVal - Number (可选，默认取 data 中最大值)
 *   barHeight - Number (可选，默认 28)
 *   gap - Number (可选，默认 12)
 *   animate - Boolean (默认 true)
 */

let animTimer = null

Component({
  properties: {
    data: { type: Array, value: [], observer: 'redraw' },
    maxVal: { type: Number, value: 0 },
    barHeight: { type: Number, value: 28 },
    gap: { type: Number, value: 14 },
    animate: { type: Boolean, value: true }
  },

  data: {
    canvasWidth: 300,
    canvasHeight: 200
  },

  lifetimes: {
    ready() {
      this._ctx = null
      this._canvas = null
      this._dpr = 1
      this.initCanvas()
    },
    detached() {
      if (animTimer) clearTimeout(animTimer)
    }
  },

  methods: {
    async initCanvas() {
      const query = this.createSelectorQuery()
      query.select('#chart-canvas').fields({ node: true, size: true }).exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          // fallback: retry
          setTimeout(() => this.initCanvas(), 100)
          return
        }
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        const dpr = wx.getSystemInfoSync().pixelRatio || 2
        this._canvas = canvas
        this._ctx = ctx
        this._dpr = dpr

        this.calcSize()
        this.draw()
      })
    },

    calcSize() {
      const data = this.properties.data || []
      const barH = this.properties.barHeight
      const gap = this.properties.gap
      const count = data.length || 1
      const h = count * (barH + gap) + gap + 40 // 40px bottom padding

      // Get container width
      const query = this.createSelectorQuery()
      query.select('.chart-container').boundingClientRect((rect) => {
        if (rect && rect.width > 0) {
          const w = rect.width
          this.setData({
            canvasWidth: w,
            canvasHeight: Math.max(h, 150)
          })
          const dpr = this._dpr
          if (this._canvas) {
            this._canvas.width = w * dpr
            this._canvas.height = Math.max(h, 150) * dpr
          }
          this.draw()
        }
      }).exec()
    },

    redraw() {
      this.calcSize()
    },

    draw() {
      const ctx = this._ctx
      const canvas = this._canvas
      if (!ctx || !canvas) return

      const dpr = this._dpr
      const data = this.properties.data || []
      if (data.length === 0) return

      const barH = this.properties.barHeight
      const gap = this.properties.gap
      const w = this.data.canvasWidth
      const h = this.data.canvasHeight
      const maxVal = this.properties.maxVal || Math.max(...data.map(d => d.value), 1)

      ctx.clearRect(0, 0, w * dpr, h * dpr)
      ctx.scale(dpr, dpr)

      const leftPadding = 60  // space for labels
      const rightPadding = 50 // space for value text
      const barAreaWidth = w - leftPadding - rightPadding

      data.forEach((item, i) => {
        const y = gap + i * (barH + gap)
        const barW = Math.max((item.value / maxVal) * barAreaWidth, 4)

        // Label text
        ctx.fillStyle = '#6B7280'
        ctx.font = '12px -apple-system, PingFang SC, sans-serif'
        ctx.textAlign = 'right'
        ctx.textBaseline = 'middle'
        ctx.fillText(item.label, leftPadding - 10, y + barH / 2)

        // Bar background track
        const trackY = y
        const trackH = barH
        ctx.fillStyle = '#F0F2F5'
        ctx.beginPath()
        this._roundRect(ctx, leftPadding, trackY, barAreaWidth, trackH, trackH / 2)
        ctx.fill()

        // Bar fill (with animation)
        const color = item.color || '#5B9BD5'
        if (this.properties.animate) {
          this._animateBar(ctx, leftPadding, trackY, 0, barW, trackH, color, 0)
        } else {
          this._drawBar(ctx, leftPadding, trackY, barW, trackH, color)
        }

        // Value text
        ctx.fillStyle = '#1F2937'
        ctx.font = 'bold 11px -apple-system, PingFang SC, sans-serif'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        const valX = leftPadding + barW + 8
        if (valX < w - 30) {
          ctx.fillText(String(item.value) + '单', valX, y + barH / 2)
        }
      })

      ctx.setTransform(1, 0, 0, 1, 0, 0) // reset scale
    },

    _drawBar(ctx, x, y, w, h, color) {
      if (w < 4) return
      const grad = ctx.createLinearGradient(x, 0, x + w, 0)
      grad.addColorStop(0, color)
      grad.addColorStop(1, this._lighten(color, 0.3))
      ctx.fillStyle = grad
      ctx.beginPath()
      this._roundRect(ctx, x, y, Math.max(w, h), h, h / 2)
      ctx.fill()
    },

    _animateBar(ctx, x, y, fromW, toW, h, color, step) {
      const duration = 400
      const steps = 20
      const increment = (toW - fromW) / steps
      const currentW = fromW + increment * step

      if (step <= steps) {
        // Clear just this bar area
        ctx.fillStyle = '#F0F2F5'
        ctx.beginPath()
        this._roundRect(ctx, x, y, toW + 10, h, h / 2)
        ctx.fill()
        // Redraw growing bar
        this._drawBar(ctx, x, y, currentW, h, color)
        step++
        animTimer = setTimeout(() => {
          this._animateBar(ctx, x, y, fromW, toW, h, color, step)
        }, duration / steps)
      } else {
        this._drawBar(ctx, x, y, toW, h, color)
      }
    },

    _roundRect(ctx, x, y, w, h, r) {
      ctx.moveTo(x + r, y)
      ctx.arcTo(x + w, y, x + w, y + h, r)
      ctx.arcTo(x + w, y + h, x, y + h, r)
      ctx.arcTo(x, y + h, x, y, r)
      ctx.arcTo(x, y, x + w, y, r)
      ctx.closePath()
    },

    _lighten(hex, amount) {
      const num = parseInt(hex.replace('#', ''), 16)
      const r = Math.min(255, (num >> 16) + 60)
      const g = Math.min(255, ((num >> 8) & 0x00FF) + 60)
      const b = Math.min(255, (num & 0x0000FF) + 60)
      return `rgb(${r},${g},${b})`
    }
  }
})
