---
name: wechat-miniapp-performance
description: >
  Startup optimization, subpackage strategy, memory management, network layer tuning,
  code splitting, lazy loading, WebP adoption, HTTP/2 multiplexing, request batching,
  storage optimization, GC pressure reduction. Triggers on: performance, startup,
  subpackage, memory, network, loading slow, cold start, code size, optimization,
  lazy loading, HTTP/2, storage, bundle size.
---

# WeChat Mini Program Performance Optimization

## Cold Start — The Critical 3 Seconds

Cold start is the single most impactful performance metric. Users abandon apps
that take > 3 seconds to interactive.

### Startup Timeline
```
Tap icon
  ↓ ~200ms
Mini Program process spawn
  ↓ ~300ms
Main package download + verify
  ↓ ~100-500ms (depends on 4G/5G and package size)
JS injection (AppService)
  ↓ ~200-800ms (larger JS = longer)
app.js execution → onLaunch
  ↓ ~200ms
First page: onLoad → onReady
  ↓ ~100-400ms (depends on setData volume)
First paint → user sees content
  ═══ Total: 1100ms - 2400ms (realistic range)
```

### Main Package Size Budget
| Component | Budget | Notes |
|-----------|--------|-------|
| Total main package | **< 1.5MB** | Hard limit 2MB, but keep under 1.5MB for 4G |
| JS code | < 500KB | After minification |
| WXML/WXSS | < 200KB | Combined |
| Static assets | < 500KB | Images, fonts, etc. |
| Vendor/third-party | < 300KB | Each lib costs ~100ms init |

```javascript
// Measure cold start in app.js
const startTime = Date.now()
App({
  onLaunch() {
    const launchTime = Date.now() - startTime
    console.log(`AppService boot: ${launchTime}ms`)

    // Report to analytics
    wx.reportEvent('cold_start', { duration: launchTime })
  }
})

// Measure first page render
Page({
  onReady() {
    const ttfr = Date.now() - getApp().startTime
    console.log(`Time to first render: ${ttfr}ms`)
  }
})
```

## Subpackage Strategy

### Package Design Principles
1. **Main package**: Only landing page + shared components + essential utils
2. **Independent subpackages**: Feature modules, lazy-load everything else
3. **Preload rules**: Preload subpackages the user is likely to visit next

```json
{
  "pages": [
    "pages/index/index",
    "pages/common/error/error"
  ],
  "subPackages": [
    {
      "root": "package-order/",
      "name": "order",
      "pages": [
        "pages/list/list",
        "pages/detail/detail",
        "pages/payment/payment"
      ],
      "independent": true
    },
    {
      "root": "package-profile/",
      "name": "profile",
      "pages": [
        "pages/settings/settings",
        "pages/history/history"
      ]
    }
  ],
  "preloadRule": {
    "pages/index/index": {
      "network": "all",
      "packages": ["order"]
    }
  },
  "lazyCodeLoading": "requiredComponents"
}
```

### Preload Strategy
```json
{
  "preloadRule": {
    "pages/index/index": {
      "network": "wifi",           // WiFi only (saves mobile data)
      "packages": ["order", "profile"]
    },
    "package-order/pages/list/list": {
      "network": "all",
      "packages": ["__APP__"]       // "__APP__" = main package
    }
  }
}
```

Advanced: manual preload for conditional flows
```javascript
// Preload a subpackage when user hovers over a button
wx.preloadSubpackage({
  name: 'order',
  success() { console.log('Order subpackage cached') }
})
```

### Measuring Subpackage Load
```javascript
// Monitor in real-time
const observer = wx.createLoadSubPackageObserver()
observer.observe({
  name: 'order',
  success(pkg) {
    console.log('Subpackage loaded in', pkg.duration, 'ms, size:', pkg.size)
  }
})
```

## Memory Management

### Memory Allocation by Component
```
Typical memory profile for a medium-complexity app:

AppService (logic layer):  8-15MB
  - JS heap: 3-6MB
  - Native bindings: 2-4MB
  - Module cache: 3-5MB

Per WebView page:           25-40MB each
  - DOM nodes: 5-15MB
  - Image bitmaps: 5-10MB
  - JS context: 5-8MB
  - CSSOM: 2-5MB

Skyline page:               8-15MB each (2-3x smaller)

Total for 5-page stack:     ~100-200MB (WebView) / ~40-70MB (Skyline)
```

### Image Bitmap — The Silent Memory Killer
```javascript
// Each image = uncompressed bitmap in GPU memory
// Formula: width × height × 4 bytes (RGBA)
// 750×1334 image = 4MB GPU memory
// 5 images on screen = 20MB

// Mitigation 1: Load at display size, not full resolution
const displayWidth = 375  // rpx to px at 750 design width
const imageUrl = `${baseUrl}?w=${Math.ceil(displayWidth * dpr)}`

// Mitigation 2: Unload off-screen images
// In virtual list item detached callback:
detached() {
  this.setData({ imageSrc: '' })  // releases bitmap
}
```

### Memory Warning Response
```javascript
App({
  onLaunch() {
    wx.onMemoryWarning(({ level }) => {
      // level 5: mild — clear non-visible caches
      // level 10: moderate — release image caches, pause prefetch
      // level 15: critical — kill non-essential data, expect process restart
      switch(level) {
        case 5:
          this.clearImageCache()
          break
        case 10:
          this.clearImageCache()
          this.clearDataCache()
          this.pausePrefetch()
          break
        case 15:
          this.persistCriticalState()  // save before possible kill
          break
      }
    })
  }
})
```

## Network Layer

### Request Batching
```javascript
// BAD: N sequential requests
for (const id of ids) {
  const data = await wx.request({ url: `/api/item/${id}` })
  results.push(data)
}
// N round trips = N × 200ms = disaster

// GOOD: Batch endpoint
const data = await wx.request({
  url: '/api/items',
  data: { ids: ids.join(',') }
})
// 1 round trip = 200ms

// ALTERNATIVE: Parallel with Promise.all (max 10 concurrent)
const chunks = chunk(ids, 10)
for (const batch of chunks) {
  const results = await Promise.all(
    batch.map(id => wx.request({ url: `/api/item/${id}` }))
  )
}
```

### HTTP/2 and Connection Reuse
```javascript
// Enable HTTP/2 multiplexing (default on TLS)
// wx.request reuses connections to same host automatically
// Best practice: consolidate to ONE API domain

// NEVER: Multiple domains forcing separate connections
// api1.example.com, api2.example.com, cdn.example.com

// INSTEAD: Single origin
// api.example.com (all API calls)
// CDN can be separate (static assets benefit from HTTP/2 multiplexing too)
```

### Request Deduplication
```javascript
// utils/dedup-request.js
const inflight = new Map()

export function request(config) {
  const key = `${config.url}_${JSON.stringify(config.data || {})}`
  if (inflight.has(key)) {
    return inflight.get(key)  // Return pending promise
  }

  const promise = wx.request(config).finally(() => {
    inflight.delete(key)
  })
  inflight.set(key, promise)
  return promise
}

// Usage: Two components request same data simultaneously
// → Only 1 network call, both get the same result
```

### Smart Caching with SWR Pattern
```javascript
// stale-while-revalidate pattern
const cache = {
  _store: new Map(),
  _ttl: 5 * 60 * 1000, // 5 minutes

  async get(key, fetcher) {
    const cached = this._store.get(key)
    if (cached && Date.now() - cached.ts < this._ttl) {
      // Return cached immediately, refresh in background
      if (Date.now() - cached.ts > this._ttl * 0.5) {
        this._refresh(key, fetcher)  // no await — fire & forget
      }
      return cached.data
    }

    // Cache miss or expired — fetch fresh
    const data = await fetcher()
    this._store.set(key, { data, ts: Date.now() })
    return data
  },

  async _refresh(key, fetcher) {
    try {
      const data = await fetcher()
      this._store.set(key, { data, ts: Date.now() })
    } catch(e) { /* keep stale data on error */ }
  }
}
```

## Storage Optimization

```javascript
// BAD: Frequent synchronous writes on hot path
onScroll(e) {
  wx.setStorageSync('scrollPos', e.detail.scrollTop) // BLOCKS UI thread
}

// GOOD: Debounced async write
let pendingSave = null
onScroll(e) {
  clearTimeout(pendingSave)
  pendingSave = setTimeout(() => {
    wx.setStorage({
      key: 'scrollPos',
      data: e.detail.scrollTop
    })
  }, 500)
}
```

Storage size limits:
| API | Limit | Notes |
|-----|-------|-------|
| `wx.setStorage` | 10MB total | Per-mini-program quota |
| Individual key | 1MB | Single value |
| All keys combined | 10MB | Hard limit, older entries auto-evicted |

## Code Size Reduction

```javascript
// Tree-shakeable imports — only import what you use
// BAD
import _ from 'lodash'  // ~70KB

// GOOD
import debounce from 'lodash/debounce'  // ~2KB

// Better: Use native where possible
// lodash debounce → custom 20-line implementation
function debounce(fn, delay) {
  let timer = null
  return function(...args) {
    clearTimeout(timer)
    timer = setTimeout(() => fn.apply(this, args), delay)
  }
}
```

## Performance Monitoring Dashboard
```javascript
// Centralized perf logger
const perf = {
  marks: {},

  mark(name) {
    this.marks[name] = Date.now()
  },

  measure(name, startMark, endMark = Date.now()) {
    const duration = endMark - (this.marks[startMark] || 0)
    const threshold = this.thresholds[name] || Infinity
    if (duration > threshold) {
      console.warn(`[PERF] ${name}: ${duration}ms (threshold: ${threshold}ms)`)
      wx.reportEvent('perf_regression', { metric: name, value: duration })
    }
    return duration
  },

  thresholds: {
    'app_launch': 2000,
    'first_page_render': 1500,
    'setdata_frame': 50,
    'network_request': 3000
  }
}
```

## Performance Checklist
1. Main package < 1.5MB?
2. Subpackages configured with `preloadRule`?
3. `lazyCodeLoading: "requiredComponents"` in app.json?
4. Images loaded at display resolution (not full-size)?
5. Hot-path setData debounced and path-based?
6. Network requests batched/deduplicated?
7. `wx.onMemoryWarning` handler registered?
8. All imports tree-shaken (no full lodash/moment)?
9. Storage writes debounced?
10. Skyline enabled for memory-heavy pages?
