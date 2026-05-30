---
name: wechat-miniapp-architecture
description: >
  WeChat Mini Program dual-thread architecture, Skyline rendering engine internals,
  setData communication mechanism, component architecture patterns, Glass-Easel framework,
  and AppService/WebView process model. Use when designing architecture, refactoring
  component trees, debugging setData bottlenecks, or evaluating Skyline vs WebView renderer.
  Triggers on: architecture, Skyline, setData, dual-thread, JSBridge, Glass-Easel,
  component communication, AppService, WebView, renderer selection.
---

# WeChat Mini Program Architecture

## Dual-Thread Model (Core)

WeChat Mini Programs run on a **dual-thread architecture** — the rendering layer and logic
layer are physically separated into different JavaScript contexts:

```
┌──────────────────────┐       ┌──────────────────────┐
│  Render Layer        │       │  Logic Layer          │
│  (WebView / Skyline) │       │  (AppService / JSCore)│
│                      │       │                       │
│  WXML → Virtual DOM  │◄──────►  App({}) / Page({})  │
│  WXSS → Styles       │setData│  wx.* API calls       │
│  Touch Events        │ Event │  Network requests     │
│                      │       │  Timer / Storage      │
└──────────────────────┘       └───────────┬───────────┘
                                           │
                                 ┌─────────▼───────────┐
                                 │   Native Bridge      │
                                 │   (WeChat Native)     │
                                 │                      │
                                 │  • File system        │
                                 │  • Camera / Bluetooth │
                                 │  • Payment / Login    │
                                 │  • Push notifications  │
                                 └──────────────────────┘
```

### Critical Implications
- **Logic layer has NO DOM access** — no `document`, `window`, `querySelector`. Any library
  that touches DOM will crash.
- **setData is a cross-process serialization boundary** — data is JSON-stringified, passed
  over JSBridge, and parsed on the render side. This is the #1 performance bottleneck.
- **Render layer runs WXS** (WeiXin Script) which is a stripped-down JS dialect for
  template expressions. WXS has no access to `wx.*` APIs.
- **Android uses V8, iOS uses JavaScriptCore** — subtle differences in GC timing,
  Promise microtask ordering, and `Date` parsing behavior.

### setData Deep Dive

```javascript
// BAD: Full object replacement — serializes entire data tree
this.setData({ list: newList })  // 500 items × 2KB = 1MB transfer

// GOOD: Path-based granular update — only changed nodes
this.setData({
  'list[0].status': 'done',          // 50 bytes
  'list[10].avatar': newAvatarUrl    // 200 bytes
})

// BETTER: Use DataProxy or observer pattern to batch updates
// Collect all changes in one tick, then call setData once per frame
```

#### setData Performance Budget
| Operation | Budget | Notes |
|-----------|--------|-------|
| Single setData payload | < 256KB | Above this, frame drops visible |
| setData calls per second | < 20 | 50ms spacing minimum |
| Data path depth | < 5 levels | Deep paths slow down diffing |
| List item update | < 100 items/setData | For lists > 100, use virtual list |

#### setData Merge Algorithm
setData **shallow-merges** at the top level, **deep-replaces** at nested levels:
```javascript
// Initial
this.data = { user: { name: 'Zhang', age: 25 }, list: [1,2,3] }

// After setData({ 'user.name': 'Li' }) → Works (path-based deep update)
// After setData({ user: { name: 'Li' } }) → Destroys user.age! (top-level merge, nested replace)
// After setData({ 'list[1]': 5 }) → Works (array index path)
// After setData({ list: [1,5,3] }) → Full replace of list array
```

## Skyline Rendering Engine

Skyline is the next-gen renderer that replaces WebView with a native rendering pipeline.

### Architecture Comparison

| Layer | WebView | Skyline |
|-------|---------|---------|
| JS Engine | Per-page V8/JSCore instance | Shared AppService |
| DOM | Full browser DOM + CSSOM | Lightweight C++ DOM (no browser engine) |
| Layout | Browser layout engine (Blink/WebKit) | Custom Yoga layout (Facebook) + native |
| Paint | Skia (Android) / CoreGraphics (iOS) | Direct Skia/Metal on separate thread |
| WXS | Runs in WebView JS context | Replaced by Worklet (more powerful) |
| Memory per page | ~25-40MB | ~8-15MB |

### Skyline Key Differences
1. **Independent render thread** — JS logic can't block rendering
2. **Worklet replaces WXS** — runs on render thread with access to Skia Canvas API
3. **No CSS cascading** — styles are isolated per component (like CSS Modules)
4. **`display: flex` only** — no float, no grid, no block layout
5. **`<scroll-view type="custom">`** — GPU-accelerated scrolling with inertia

### When to Use Skyline
- **Yes**: New pages, complex animations, long lists, high interactivity
- **No**: Pages relying on rich HTML rendering (web-view), complex CSS selectors,
  third-party WebView-dependent components

### Enabling Skyline
```json
// app.json — global
{
  "renderer": "skyline",
  "componentFramework": "glass-easel",
  "lazyCodeLoading": "requiredComponents"
}

// page.json — per-page override
{
  "renderer": "webview"  // fallback for incompatible pages
}
```

## Glass-Easel Component Framework

Glass-Easel is Skyline's component framework, replacing the old WebView-based component
system. Key differences from traditional custom components:

```javascript
// Glass-Easel component definition
Component({
  // NEW: Property observers with type checking
  properties: {
    userId: {
      type: String,
      value: '',
      observer: '_onUserIdChange'  // called on init AND every change
    }
  },

  // NEW: Lifecycle — more granular than old system
  lifetimes: {
    created() {},       // Component instance created (no data, no DOM)
    attached() {},      // Added to page node tree
    ready() {},         // Layout complete, dimensions available
    moved() {},         // Moved to new parent (virtual list recycling)
    detached() {}       // Removed from tree
  },

  // NEW: Page-level lifecycle awareness
  pageLifetimes: {
    show() {},
    hide() {}
  },

  // Methods
  methods: {
    _onUserIdChange(newVal, oldVal) {
      if (newVal !== oldVal) {
        this.triggerEvent('userchange', { id: newVal })
      }
    }
  }
})
```

### Component Communication Patterns (ordered by preference)

```javascript
// 1. PROPERTIES (parent → child) — preferred for simple data
<child-comp userId="{{userId}}" />

// 2. EVENTS (child → parent) — preferred for child-initiated changes
this.triggerEvent('change', { value: newVal }, {
  bubbles: true,        // Bubble up component tree
  composed: true,       // Cross shadow-DOM boundary
  capturePhase: false
})

// 3. SELECT COMPONENT + METHOD CALL — for imperative operations
const child = this.selectComponent('#childId')
child.publicMethod(args)

// 4. GLOBAL EVENT BUS — cross-page/module communication
// utils/event-bus.js
const bus = {
  _handlers: {},
  on(event, handler) {
    (this._handlers[event] || (this._handlers[event] = [])).push(handler)
  },
  emit(event, data) {
    (this._handlers[event] || []).forEach(h => h(data))
  },
  off(event, handler) {
    const arr = this._handlers[event]
    if (arr) {
      const idx = arr.indexOf(handler)
      if (idx > -1) arr.splice(idx, 1)
    }
  }
}

// 5. getApp().globalData — last resort, tight coupling
```

## Custom Component Construction

### maxDepth Optimization
The component construction pipeline is recursive and CPU-intensive during page init.
Set `maxDepth` explicitly on components that don't need the full traversal depth:

```json
// component.json
{
  "component": true,
  "styleIsolation": "apply-shared",
  "pureDataPattern": "^_",     // Fields starting with _ skip setData serialization
  "maxDepth": 2                // Limit recursive construction depth
}
```

### pureDataPattern — Zero-Cost Internal State
```javascript
Component({
  options: {
    pureDataPattern: /^_/  // Fields matching this regex are NEVER sent to render layer
  },
  data: {
    _cache: {},           // Internal cache, no setData overhead
    _pending: false,      // Throttle flag, invisible to WXML
    visibleItems: []      // Normal field, goes to render layer
  }
})
```

### styleIsolation Options
| Value | Behavior | Use Case |
|-------|----------|---------|
| `isolated` | Full shadow-DOM isolation | Self-contained component |
| `apply-shared` | Page styles leak in, component styles stay isolated | Applies app.wxss |
| `shared` | Component styles leak out to page | Rarely intentional |

## Code Loading Strategies

```json
// app.json
{
  "lazyCodeLoading": "requiredComponents"
}
```

With `requiredComponents`, only components declared in each page's JSON `usingComponents`
are loaded. Other components in the same directory are skipped. This is the **single most
impactful config change** for reducing initial load time.

## Key Decisions Checklist
When designing architecture:
1. Skyline or WebView per page? (new pages → Skyline)
2. setData granularity — paths or full objects?
3. Component boundary — what warrants a separate component?
4. Event bus or selectComponent for cross-component communication?
5. Which fields can use `pureDataPattern` to skip serialization?
