module.exports = async function setup(ctx) {
  ctx.log('Color Picker backend loaded')

  const load = async () => {
    const hex = (await ctx.storage.get('current')) || '#EB9D29'
    const favorites = parseList(await ctx.storage.get('favorites'))
    const recents = parseList(await ctx.storage.get('recents'))
    return { hex, favorites, recents }
  }

  const saveList = async (key, list) => {
    await ctx.storage.set(key, JSON.stringify(list))
  }

  const pushRecent = async (hex) => {
    const recents = parseList(await ctx.storage.get('recents')).filter((c) => c.toUpperCase() !== hex.toUpperCase())
    recents.unshift(hex)
    await saveList('recents', recents.slice(0, 12))
    return recents.slice(0, 12)
  }

  const emit = async () => ctx.ipc.send('state-loaded', await load())

  // Screen eyedropper: the webview has no EyeDropper API, so run macOS NSColorSampler from a small
  // JavaScript-for-Automation script (osascript ships with macOS; nothing to install or compile).
  // It copies the HEX itself, prints it, then shows a small "Copied #HEX" HUD by the cursor
  // (no system notification, so nothing for Focus / notification settings to block).
  const SAMPLER_JXA = String.raw`ObjC.import('AppKit')
ObjC.import('stdlib')

function run(argv) {
  var app = $.NSApplication.sharedApplication
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory)
  app.finishLaunching
  app.activateIgnoringOtherApps(true)

  var pump = function (seconds) {
    var until = $.NSDate.dateWithTimeIntervalSinceNow(seconds)
    var ev = app.nextEventMatchingMaskUntilDateInModeDequeue($.NSEventMaskAny, until, $.NSDefaultRunLoopMode, true)
    if (ev && !ev.isNil()) app.sendEvent(ev)
  }

  var hex = argv[0] === 'hud' ? argv[1] : null
  var picked = hex ? $.NSColor.colorWithSRGBRedGreenBlueAlpha(parseInt(hex.substr(1, 2), 16) / 255, parseInt(hex.substr(3, 2), 16) / 255, parseInt(hex.substr(5, 2), 16) / 255, 1) : null
  if (!hex) {
    var done = false
    $.NSColorSampler.alloc.init.showSamplerWithSelectionHandler(function (color) {
      if (color && !color.isNil()) {
        var c = color.colorUsingColorSpace($.NSColorSpace.sRGBColorSpace)
        var to = function (v) { var s = Math.round(v * 255).toString(16).toUpperCase(); return s.length < 2 ? '0' + s : s }
        hex = '#' + to(c.redComponent) + to(c.greenComponent) + to(c.blueComponent)
        picked = c
      }
      done = true
    })
    while (!done) pump(0.1)
    if (!hex) $.exit(0)
    var pb = $.NSPasteboard.generalPasteboard
    pb.clearContents
    pb.setStringForType($(hex), $.NSPasteboardTypeString)
    $.NSFileHandle.fileHandleWithStandardOutput.writeData($(hex + '\n').dataUsingEncoding($.NSUTF8StringEncoding))
  }

  // "Copied #HEX" HUD next to the cursor; never takes focus or clicks.
  var w = 150, h = 46
  var m = $.NSEvent.mouseLocation
  var x = m.x + 18, y = m.y - h - 18
  var screens = ObjC.unwrap($.NSScreen.screens)
  for (var i = 0; i < screens.length; i++) {
    var f = screens[i].frame
    if (m.x >= f.origin.x && m.x <= f.origin.x + f.size.width && m.y >= f.origin.y && m.y <= f.origin.y + f.size.height) {
      var v = screens[i].visibleFrame
      x = Math.min(Math.max(x, v.origin.x + 8), v.origin.x + v.size.width - w - 8)
      y = Math.min(Math.max(y, v.origin.y + 8), v.origin.y + v.size.height - h - 8)
    }
  }
  var panel = $.NSPanel.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(x, y, w, h), $.NSWindowStyleMaskBorderless | $.NSWindowStyleMaskNonactivatingPanel, $.NSBackingStoreBuffered, false)
  panel.level = $.NSStatusWindowLevel
  panel.opaque = false
  panel.backgroundColor = $.NSColor.clearColor
  panel.hasShadow = true
  panel.ignoresMouseEvents = true
  panel.collectionBehavior = 1 | 256
  panel.appearance = $.NSAppearance.appearanceNamed($.NSAppearanceNameVibrantDark)

  var fx = $.NSVisualEffectView.alloc.initWithFrame($.NSMakeRect(0, 0, w, h))
  fx.material = $.NSVisualEffectMaterialHUDWindow
  fx.blendingMode = $.NSVisualEffectBlendingModeBehindWindow
  fx.state = $.NSVisualEffectStateActive
  fx.wantsLayer = true
  fx.layer.cornerRadius = 13
  fx.layer.masksToBounds = true

  var sw = $.NSBox.alloc.initWithFrame($.NSMakeRect(11, 11, 24, 24))
  sw.boxType = $.NSBoxCustom
  sw.fillColor = picked
  sw.borderColor = $.NSColor.colorWithWhiteAlpha(1, 0.3)
  sw.borderWidth = 1
  sw.cornerRadius = 7
  fx.addSubview(sw)

  var title = $.NSTextField.labelWithString($('Copied'))
  title.font = $.NSFont.systemFontOfSizeWeight(10, 0.3)
  title.textColor = $.NSColor.colorWithWhiteAlpha(1, 0.6)
  title.frame = $.NSMakeRect(45, 24, w - 52, 14)
  fx.addSubview(title)

  var value = $.NSTextField.labelWithString($(hex))
  value.font = $.NSFont.monospacedSystemFontOfSizeWeight(13, 0.3)
  value.textColor = $.NSColor.whiteColor
  value.frame = $.NSMakeRect(45, 7, w - 52, 18)
  fx.addSubview(value)

  panel.contentView = fx
  panel.alphaValue = 0
  panel.orderFrontRegardless
  for (var a = 1; a <= 6; a++) { panel.alphaValue = a / 6; pump(0.025) }
  var hold = $.NSDate.dateWithTimeIntervalSinceNow(1.3)
  while ($.NSDate.date.compare(hold) < 0) pump(0.05)
  for (var b = 9; b >= 0; b--) { panel.alphaValue = b / 10; pump(0.03) }
  $.exit(0)
}
`
  let picking = false
  const ensureSampler = async () => {
    const dir = ctx.path.join(ctx.appPath, 'cache', 'color-picker')
    const file = ctx.path.join(dir, 'sampler.js')
    ctx.fs.mkdirSync(dir, { recursive: true })
    if (!ctx.fs.existsSync(file) || ctx.fs.readFileSync(file, 'utf8') !== SAMPLER_JXA) ctx.fs.writeFileSync(file, SAMPLER_JXA)
    return file
  }

  // Resolves with the first line the helper prints; the helper keeps running a moment to show its HUD.
  const runSampler = (bin) => new Promise((resolve, reject) => {
    const child = ctx.childProcess.spawn('/usr/bin/osascript', ['-l', 'JavaScript', bin], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let done = false
    const finish = (fn, v) => { if (!done) { done = true; clearTimeout(kill); fn(v) } }
    const kill = setTimeout(() => { child.kill(); finish(resolve, '') }, 120000)
    child.stdout.on('data', (d) => {
      out += String(d)
      if (out.includes('\n')) finish(resolve, out.split('\n')[0].trim())
    })
    child.on('error', (err) => finish(reject, err))
    let err = ''
    child.stderr.on('data', (d) => { err += String(d) })
    child.on('exit', (code) => (code && !out.trim() ? finish(reject, new Error(err.trim().slice(0, 300) || 'sampler exited with ' + code)) : finish(resolve, out.trim())))
  })

  ctx.ipc.on('pick-screen', async () => {
    if (picking) return
    picking = true
    try {
      const hex = normalizeHex(await runSampler(await ensureSampler()))
      if (!hex) return
      await ctx.clipboard.writeText(hex)
      await ctx.storage.set('current', hex)
      await pushRecent(hex)
      await emit()
      ctx.ipc.send('copied', { text: hex, picked: true })
    } catch (e) {
      ctx.log('pick-screen failed:', e && e.message)
      ctx.ipc.send('pick-error', { message: String((e && e.message) || e) })
    } finally {
      picking = false
    }
  })

  ctx.ipc.on('load-state', async () => emit())

  ctx.ipc.on('set-current', async (data) => {
    const hex = normalizeHex(data && data.hex)
    if (!hex) return
    await ctx.storage.set('current', hex)
    if (!data.noHistory) await pushRecent(hex)
    await emit()
  })

  ctx.ipc.on('toggle-favorite', async (data) => {
    const hex = normalizeHex(data && data.hex)
    if (!hex) return
    let favorites = parseList(await ctx.storage.get('favorites'))
    const exists = favorites.some((c) => c.toUpperCase() === hex)
    favorites = exists ? favorites.filter((c) => c.toUpperCase() !== hex) : [hex, ...favorites].slice(0, 24)
    await saveList('favorites', favorites)
    await emit()
  })

  ctx.ipc.on('clear-favorites', async () => {
    await saveList('favorites', [])
    await emit()
  })

  ctx.ipc.on('copy', async (data) => {
    const text = data && data.text
    if (!text) return
    await ctx.clipboard.writeText(String(text))
    ctx.ipc.send('copied', { text })
  })

  return () => ctx.log('Color Picker cleanup')
}

function parseList(raw) {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch (e) {
    return []
  }
}

function normalizeHex(value) {
  if (!value) return null
  let v = String(value).trim()
  if (!v.startsWith('#')) v = '#' + v
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(v)) return null
  return v.toUpperCase()
}
