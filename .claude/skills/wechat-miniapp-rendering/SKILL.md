---
name: wechat-miniapp-rendering
description: >
  Mini Program rendering pipeline deep dive. Skyline native rendering, Worklet animations,
  virtual list (virtual-list / recycle-view), CSS GPU acceleration, WXML node optimization,
  image lazy loading, skeleton screens, initial render caching, reduce setData traffic.
  Triggers on: rendering, virtual list, animation, Worklet, stutter, jank, 60fps,
  lazy loading, skeleton, recycle-view, skyline render, GPU acceleration, WXML nodes.
---

# WeChat Mini Program Rendering Optimization

## Render Pipeline

### WebView Pipeline
```
setData(data)
    ↓
JSON.stringify(data)         ← #1 CPU cost (serialization)
    ↓
JSBridge.send(serialized)    ← #2 IPC overhead
    ↓
Render layer: JSON.parse     ← #3 CPU cost (deserialization)
    ↓
Virtual DOM diff             ← #4 CPU cost (reconciliation)
    ↓
Native layout (Yoga)         ← #5 Layout calculation
    ↓
Paint → Composite → Display  ← #6 GPU pipeline
```

### Skyline Pipeline (optimized)
```
setData(data)
    ↓
Structured clone (no JSON)   ← Faster: binary transfer
    ↓
Shared memory handoff        ← No IPC serialization
    ↓
C++ DOM tree diff            ← Native-speed diffing
    ↓
Independent render thread    ← JS can't block painting
    ↓
Paint/Composite on GPU thread
```

## Reducing WXML Node Count

Node count is the #1 render performance factor. Budget per page:

| Metric | Budget | Critical Threshold |
|--------|--------|-------------------|
| Total WXML nodes | < 1000 | > 2000 → visible lag |
| Node depth | < 10 levels | > 15 → exponential layout cost |
| Nodes inside `wx:for` | < 500 | > 1000 → GC pauses |

```xml
<!-- BAD: Over-nesting -->
<view class="card">
  <view class="card-header">
    <view class="card-title-group">
      <text class="card-title">{{title}}</text>
    </view>
  </view>
</view>

<!-- GOOD: Flatten with single view + CSS -->
<view class="card">
  <text class="card-title">{{title}}</text>
</view>
```

### Conditional Rendering: wx:if vs hidden

```xml
<!-- wx:if: REMOVES from DOM tree — high initial cost, zero memory -->
<view wx:if="{{isVisible}}">...</view>

<!-- hidden: Keeps in DOM with display:none — zero toggle cost, occupies memory -->
<view hidden="{{!isVisible}}">...</view>
```

Rule:
- **Use `wx:if`** for conditions that rarely toggle (tabs, permissions, error states)
- **Use `hidden`** for frequent toggles (popups, tooltips, carousel panels)
- **NEVER nest `wx:if` inside `wx:for` with `wx:if`** — this creates N conditional nodes for every re-render

## Virtual List — The Long List Solution

### Skyline: `<virtual-list>` (preferred)
```xml
<virtual-list
  id="vlist"
  items="{{listData}}"
  item-height="{{80}}"
  buffer-size="{{5}}"
  recycle-view="{{true}}"
  bind:itemupdate="onItemUpdate"
>
  <template>
    <view class="list-item" style="height: 80px;">
      <image src="{{item.avatar}}" mode="aspectFill" />
      <text>{{item.name}}</text>
    </view>
  </template>
</virtual-list>
```

Key parameters:
- `item-height`: Fixed height avoids measuring passes (50% faster)
- `buffer-size`: 3-5 items pre-rendered above/below viewport
- `recycle-view`: Reuses DOM nodes instead of creating/destroying

### WebView Fallback: `recycle-view`
```xml
<recycle-view batch="{{batchSetRecycleData}}" id="recycleId">
  <recycle-item wx:for="{{recycleList}}" wx:key="id">
    <view>{{item.name}}</view>
  </recycle-item>
</recycle-view>
```

The `batchSetRecycleData` pattern avoids per-item setData:
```javascript
// Instead of N individual setData calls, batch in one frame
this.setData({
  [`${dataPath}[${start}].status`]: 'loaded',
  [`${dataPath}[${start + 1}].status`]: 'loaded',
  // ... up to ~50 path updates in one call
})
```

## Animation — No Jank

### CSS Animations (GPU-composited — cheapest)
Properties that trigger only Composite (not Layout or Paint):
- `transform: translateX/Y/Z(…)`
- `transform: scale(…)`
- `transform: rotate(…)`
- `opacity`

```css
/* These trigger ONLY composite — 60fps guaranteed */
.slide-in {
  animation: slideIn 300ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
}
@keyframes slideIn {
  from { transform: translateY(100%); opacity: 0; }
  to   { transform: translateY(0);    opacity: 1; }
}

/* NEVER animate these: width, height, left, top, margin, padding */
/* They trigger Layout → Paint → Composite on every frame */
```

### `wx.createAnimation` (JS-driven — use sparingly)
```javascript
// Triggers setData on every frame — 16ms budget easily broken
// Only use for interactions that CSS can't express
const anim = wx.createAnimation({ duration: 300, timingFunction: 'ease' })
anim.translateY(-100).step()
this.setData({ animData: anim.export() })
```

### Worklet Animations (Skyline only — most performant)
```javascript
// Worklet runs on render thread — never blocked by JS
// .worklet.js file (runs on render thread)
worklet.scheduleOnNextFrame(function animate(timestamp) {
  'worklet'
  const progress = (timestamp - startTime) / duration
  element.transform = `translateY(${easing(progress) * 200}px)`
  element.opacity = 1 - progress
  if (progress < 1) {
    worklet.scheduleOnNextFrame(animate)
  }
})

// Main JS file
this.selectComponent('#anim').animateWorklet('slideOut')
```

## Image Optimization

```xml
<!-- lazy-load: only load when entering viewport -->
<image src="{{url}}" lazy-load="{{true}}" mode="aspectFill" />

<!-- webp: negotiate format (component-level) -->
<!-- The CDN should auto-negotiate Accept header for WebP -->
```

Image loading strategy:
```javascript
// Progressive resolution loading
const imagePipeline = {
  thumbnail: `${baseUrl}?w=50&q=10`,   // 2KB — loads instantly, blurred
  preview:   `${baseUrl}?w=200&q=60`,  // 15KB — replaces thumbnail
  full:      `${baseUrl}?w=750&q=85`   // 80KB — final quality
}

// Implementation with transition
data: {
  imageSrc: imagePipeline.thumbnail,
  imageLoaded: false
}
onImageLoad() {
  this.setData({ imageLoaded: true })
}
```

```css
.image-transition {
  transition: filter 400ms ease;
  filter: blur(15px);
}
.image-transition.loaded {
  filter: blur(0);
}
```

## Skeleton Screen Pattern

```xml
<!-- Skeleton phase (wx:if — removed after load) -->
<view wx:if="{{!loaded}}" class="skeleton">
  <view class="skeleton-line skeleton-title" />
  <view class="skeleton-line skeleton-text" />
  <view class="skeleton-line skeleton-text short" />
</view>

<!-- Content phase (wx:else) -->
<view wx:else>
  <text class="title">{{data.title}}</text>
  <text class="text">{{data.content}}</text>
</view>
```

```css
.skeleton-line {
  height: 14px;
  border-radius: 4px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}
@keyframes shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
```

## Initial Rendering Cache

```json
// page.json — caches the initial render result
{
  "initialRenderingCache": "static"
}
```

Two modes:
- `"static"`: Cache view is stored as-is, no JS interaction. 80%+ faster cold start.
- `"dynamic"`: Cache with placeholder data, replaced on setData. Requires identical
  DOM structure before/after. Any `wx:if` variance breaks the cache.

Cache invalidation triggers:
- Any `addPhoneContact`, `openSetting`, `navigateTo` etc. in `onLoad`
- Dynamic WXML based on system info (use CSS media queries instead)
- Different initial data per user (use `initialRenderingCache: "dynamic"`)

## Performance Diagnostic Commands

```javascript
// Check if Skyline is active
const info = wx.getRendererUserAgent()
console.log(info) // "Skyline/3.0.0" or "WebView/..."

// Profile setData impact
const start = Date.now()
this.setData({ bigList: data }, () => {
  console.log('setData render took', Date.now() - start, 'ms')
})

// Check frame rate
wx.onMemoryWarning((res) => {
  console.log('Memory warning level:', res.level) // 5, 10, 15
})
```

## Rendering Checklist
1. Node count under budget? (<1000 per page)
2. `wx:if` not nested inside `wx:for`?
3. Animations use only `transform` and `opacity`?
4. Images have `lazy-load` and WebP fallback?
5. Long lists use virtual-list / recycle-view?
6. Skeleton screen for async-loaded pages?
7. `initialRenderingCache` configured?
8. Skyline enabled for complex pages?
