---
name: wechat-platform-pitfalls
description: >
  Catalog of known WeChat platform bugs, iOS vs Android behavioral differences,
  developer tools vs real device discrepancies, base library version fragmentation,
  API silent failures, and workaround patterns validated by the community.
  Triggers on: bug, crash, not working, iOS only, Android only, devtools works but
  phone fails, base library, compatibility, workaround, silent fail, unexpected,
  debugging, difference, platform, Canvas, TextDecoder, SSE, streaming.
---

# WeChat Mini Program Platform Pitfalls

## Core Debugging Principle

> If it works in DevTools but fails on a real device, it's a platform bug until proven otherwise.
> DevTools uses Chromium. Real devices use V8 (Android) or JavaScriptCore (iOS).
> These are fundamentally different engines with different bugs.

## iOS vs Android — Known Divergences

### JavaScript Engine
| Behavior | V8 (Android) | JavaScriptCore (iOS) |
|----------|-------------|---------------------|
| `Date.parse('2024-01-01')` | Parses correctly | `NaN` in some formats |
| Promise microtask order | FIFO | Slightly different ordering |
| `Array.prototype.sort()` stability | Stable since V8 7.0 | Stable since Safari 14 |
| `JSON.parse` error messages | Different format | Different format |
| `TextDecoder` API | **Available** | **NOT available** (polyfill needed) |
| `atob`/`btoa` | Available with quirks | Different edge cases |

```javascript
// Date parsing workaround — always use numeric format
const date = new Date(2024, 0, 1)          // OK: both platforms
const date = new Date('2024/01/01')         // OK: both platforms (slash format)
const date = new Date('2024-01-01')         // BAD: NaN on some iOS
// Use a normalizer:
function parseDate(str) {
  return new Date(str.replace(/-/g, '/'))
}
```

### TextDecoder — iOS Missing API
```javascript
// iOS JavaScriptCore does NOT implement TextDecoder
// Required for SSE streaming, binary protocols, etc.

// Polyfill (minimal, for UTF-8 only):
if (typeof TextDecoder === 'undefined') {
  class TextDecoder {
    constructor(encoding = 'utf-8') {
      this._encoding = encoding
    }
    decode(buffer) {
      if (buffer instanceof ArrayBuffer) {
        buffer = new Uint8Array(buffer)
      }
      let result = ''
      let i = 0
      while (i < buffer.length) {
        const byte = buffer[i]
        if (byte < 0x80) {
          result += String.fromCharCode(byte)
          i += 1
        } else if (byte < 0xE0) {
          result += String.fromCharCode(((byte & 0x1F) << 6) | (buffer[i + 1] & 0x3F))
          i += 2
        } else if (byte < 0xF0) {
          result += String.fromCharCode(
            ((byte & 0x0F) << 12) |
            ((buffer[i + 1] & 0x3F) << 6) |
            (buffer[i + 2] & 0x3F)
          )
          i += 3
        } else {
          i += 4 // Skip 4-byte sequences for simplicity
        }
      }
      return result
    }
  }
  globalThis.TextDecoder = TextDecoder
}
```

### CSS Rendering Differences
```css
/* iOS Safari: backdrop-filter works */
/* Android WebView: backdrop-filter NOT supported */
.blur-bg {
  background: rgba(255, 255, 255, 0.8); /* Fallback for Android */
}

@supports (backdrop-filter: blur(10px)) {
  .blur-bg {
    background: rgba(255, 255, 255, 0.6);
    backdrop-filter: blur(10px);
  }
}

/* iOS: smooth scrolling on overflow elements */
/* Android: no momentum scroll by default */
.scroll-area {
  -webkit-overflow-scrolling: touch; /* Critical for Android smooth scroll */
}
```

## DevTools vs Real Device

### Known False-Positives from DevTools
1. **CSS gradients render correctly in DevTools, break on devices** — always test complex gradients
2. **`wx.getSystemInfo` returns different values** — pixelRatio, SDKVersion, brand/model differ
3. **`wx.request` timeout handling differs** — DevTools may not enforce timeouts
4. **`console.log` with circular objects** — DevTools handles it, real device may crash
5. **Memory is unlimited in DevTools** — above 200MB, real device kills the process

```javascript
// ALWAYS test with real device when:
const highRiskFeatures = [
  'wx:if inside wx:for',           // Reconciliation bugs on Android
  'Canvas 2D API drawImage',      // Different clipping behaviors
  'CSS calc() with viewport units', // Different vh/vw on notched devices
  'scroll-view with dynamic height', // Re-measurement bugs
  'nested custom components > 5',  // Constructor stack overflows
  'setData with paths > 5 levels', // Path parsing differences
  'ArrayBuffer / TypedArray',      // Different endianness handling
]
```

## Base Library Version Fragmentation

Users are distributed across many base library versions. APIs silently fail on older versions.

### Version-Sensitive APIs
```javascript
// Pattern: Feature detection before use
function safeCallAPI(apiName, minVersion, fallback) {
  const version = wx.getSystemInfoSync().SDKVersion
  if (compareVersion(version, minVersion) >= 0) {
    return wx[apiName]()
  }
  console.warn(`${apiName} requires SDK ${minVersion}, current: ${version}`)
  return fallback ? fallback() : null
}

function compareVersion(v1, v2) {
  const parts1 = v1.split('.').map(Number)
  const parts2 = v2.split('.').map(Number)
  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const a = parts1[i] || 0
    const b = parts2[i] || 0
    if (a > b) return 1
    if (a < b) return -1
  }
  return 0
}

// High-risk APIs (check before using):
// wx.cloud.*                    — requires base library 1.6.0+
// wx.getFileSystemManager       — behavior changed in 2.10.0
// createIntersectionObserver    — broken on some 2.9.x versions
// wx.chooseMedia                — replaced wx.chooseImage in 2.10.0
// page-container                — requires 2.16.0+
// virtual-list                  — Skyline only, 2.30.0+
```

## Silent Failures — APIs That Don't Reject

These APIs **never call fail/reject** in certain scenarios. The promise just hangs:

```javascript
// DANGER: Promises that may never resolve
const hangingAPIs = [
  'wx.getUserProfile',     // User dismisses → no callback
  'wx.authorize',          // Previously denied permanently → hangs on some versions
  'wx.saveImageToPhotosAlbum', // Permission denied silently → no callback
  'wx.requestSubscribeMessage', // User dismisses without choosing → hangs
]

// Workaround: Always wrap with a timeout
function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    )
  ])
}

// Usage
try {
  const res = await withTimeout(
    wx.requestSubscribeMessage({ tmplIds: ['...'] }),
    15000,
    'subscribeMessage'
  )
} catch(e) {
  // User likely dismissed the dialog
  console.log('Subscribe dialog was dismissed or timed out')
}
```

## Canvas Pitfalls

```javascript
// BUG: Canvas context methods throw instead of setting error state
// This is different from browser Canvas behavior
const ctx = wx.createCanvasContext('myCanvas')

// BAD: Unchecked drawImage with unloaded image → crashes silently on Android
ctx.drawImage('/path/to/image.png', 0, 0)

// GOOD: Preload image, then draw
wx.getImageInfo({
  src: '/path/to/image.png',
  success(res) {
    ctx.drawImage(res.path, 0, 0)
    ctx.draw()
  }
})

// BUG: Canvas draw() is async but has no callback on old versions
ctx.draw(false, () => {
  // Callback only works on base library 1.9.0+
  wx.canvasToTempFilePath({
    canvasId: 'myCanvas',
    success(res) { /* use res.tempFilePath */ }
  })
})
```

## SSE / Streaming API — Real Device Guide

```javascript
// wx.request with enableChunked is the CORRECT way (not fetch)
// BAD: fetch() with ReadableStream — NOT supported in Mini Programs
// BAD: enableChunkTransfer — this is NOT a real API, made up by hallucination

// CORRECT implementation:
const requestTask = wx.request({
  url: 'https://api.example.com/stream',
  enableChunked: true,
  method: 'POST',
  data: { prompt: userInput },
  success() {}, // Won't be called for streaming
  fail(err) { console.error('Stream failed', err) }
})

let buffer = ''
let decoder = new TextDecoder() // May need polyfill on iOS!

requestTask.onChunkReceived((chunk) => {
  buffer += decoder.decode(chunk.data)

  // Process complete SSE lines
  const lines = buffer.split('\n')
  buffer = lines.pop() || '' // Keep incomplete line in buffer

  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const payload = line.slice(6)
      if (payload === '[DONE]') return
      try {
        const json = JSON.parse(payload)
        appendToDisplay(json.content)
      } catch(e) { /* malformed chunk */ }
    }
  }
})

// CRITICAL: Call abort() on page onUnload to prevent leaks
onUnload() {
  if (this._streamTask) {
    this._streamTask.abort()
    this._streamTask = null
  }
}
```

## Scroll-View Traps

```xml
<!-- BUG: scroll-view with dynamically sized content may not update scrollHeight -->
<!-- Workaround: Force recalculation with a dummy setData -->
<!-- Trigger after content changes: -->
this.setData({ _scrollVersion: this.data._scrollVersion + 1 })

<!-- In WXML: -->
<scroll-view scroll-y key="{{_scrollVersion}}">
  <!-- key change forces full remount of scroll-view -->
</scroll-view>
```

```css
/* BUG: scroll-view sometimes ignores height: 100% on Android */
/* Workaround: Use calc() with explicit viewport height */
.scroll-container {
  height: calc(100vh - 200px); /* Subtract header + tab bar */
}

/* Alternative: Measure with IntersectionObserver, then set exact px */
```

## Input / Textarea Focus Issues

```xml
<!-- BUG: Native keyboard pushes page up incorrectly on iOS -->
<!-- Workaround: Set adjust-position to false and handle manually -->
<input
  value="{{inputValue}}"
  adjust-position="{{false}}"
  bindfocus="onInputFocus"
  bindblur="onInputBlur"
/>
```

```javascript
onInputFocus(e) {
  // Manually scroll input into view
  const { height } = e.detail
  this.setData({ bottomPadding: height })
  wx.pageScrollTo({ scrollTop: e.detail.scrollTop, duration: 300 })
}
```

## Component Lifecycle Execution Order

The actual order on real devices (not documented):

```
Page A → navigateTo → Page B → navigateBack → Page A

Actual order observed:
1. Page B: onLoad
2. Page B: onShow
3. Page A: onHide     ← SURPRISE: A's onHide runs AFTER B's onShow
4. Page B: onReady

This means:
- DON'T assume onHide runs before the next page's onLoad
- DON'T clean up global state in onHide that next page needs
- Use onShow/onHide only for visibility-related state (pause/resume)
```

```javascript
// SAFE pattern: Lifecycle-agnostic state management
const pageState = {
  _isActive: false,

  onShow() {
    this._isActive = true
    // Resume: re-fetch stale data, restart animations
    if (this._needsRefresh) {
      this.fetchData()
      this._needsRefresh = false
    }
  },

  onHide() {
    this._isActive = false
    // Only pause, never destroy
    // Other pages may rely on data set by this page
  },

  // Use flag pattern instead of timing assumptions
  async fetchData() {
    const data = await api.getData()
    if (!this._isActive) {
      // Page already hidden, don't setData (avoids render on wrong page)
      this._needsRefresh = true
      return
    }
    this.setData({ data })
  }
}
```

## Workaround Library

```javascript
// utils/wechat-fixes.js — consolidated platform workarounds

// 1. Safe setData with size check (debug mode)
export function safeSetData(ctx, data, maxSize = 256 * 1024) {
  const size = JSON.stringify(data).length
  if (size > maxSize) {
    console.warn(`[setData] Large payload: ${(size / 1024).toFixed(1)}KB`, Object.keys(data))
  }
  return new Promise(resolve => ctx.setData(data, resolve))
}

// 2. Safe navigate with duplicate prevention
let _navigating = false
export function safeNavigateTo(url) {
  if (_navigating) return
  _navigating = true
  wx.navigateTo({
    url,
    complete() { _navigating = false }
  })
}

// 3. Retry wrapper for flaky APIs
export async function retryRequest(fn, maxRetries = 2, delay = 1000) {
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await fn()
    } catch (e) {
      if (i === maxRetries) throw e
      console.warn(`Retry ${i + 1}/${maxRetries} after error:`, e.message)
      await new Promise(r => setTimeout(r, delay * (i + 1)))
    }
  }
}

// 4. Detect if running in DevTools
export function isDevTools() {
  const system = wx.getSystemInfoSync()
  return system.platform === 'devtools'
}

// 5. Detect real iOS/Android
export function getPlatform() {
  const system = wx.getSystemInfoSync()
  if (system.platform === 'devtools') {
    // Guess from system.model for debugging
    if (system.model.includes('iPhone')) return 'ios'
    return 'android'
  }
  return system.platform
}
```
