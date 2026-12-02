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

  // Screen eyedropper: the webview has no EyeDropper API, so a tiny Swift helper runs macOS
  // NSColorSampler, copies the HEX itself, prints it, and shows a small "Copied" HUD by the cursor
  // (no system notification, so nothing for Focus / notification settings to block).
  const SAMPLER_SRC = `import AppKit
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
app.activate(ignoringOtherApps: true)

// Small "Copied" HUD next to the cursor; it never takes focus or clicks.
func showHUD(_ hex: String, _ color: NSColor) {
  let w: CGFloat = 150, h: CGFloat = 46
  let m = NSEvent.mouseLocation
  var frame = NSRect(x: m.x + 18, y: m.y - h - 18, width: w, height: h)
  if let s = NSScreen.screens.first(where: { NSMouseInRect(m, $0.frame, false) }) {
    let v = s.visibleFrame
    frame.origin.x = min(max(frame.origin.x, v.minX + 8), v.maxX - w - 8)
    frame.origin.y = min(max(frame.origin.y, v.minY + 8), v.maxY - h - 8)
  }
  let panel = NSPanel(contentRect: frame, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
  panel.level = .statusBar
  panel.isOpaque = false
  panel.backgroundColor = .clear
  panel.hasShadow = true
  panel.ignoresMouseEvents = true
  panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
  panel.appearance = NSAppearance(named: .vibrantDark)

  let fx = NSVisualEffectView(frame: NSRect(x: 0, y: 0, width: w, height: h))
  fx.material = .hudWindow
  fx.blendingMode = .behindWindow
  fx.state = .active
  fx.wantsLayer = true
  fx.layer?.cornerRadius = 13
  fx.layer?.masksToBounds = true

  let sw = NSView(frame: NSRect(x: 11, y: 11, width: 24, height: 24))
  sw.wantsLayer = true
  sw.layer?.backgroundColor = color.cgColor
  sw.layer?.cornerRadius = 7
  sw.layer?.borderWidth = 1
  sw.layer?.borderColor = NSColor.white.withAlphaComponent(0.3).cgColor
  fx.addSubview(sw)

  let title = NSTextField(labelWithString: "Copied")
  title.font = .systemFont(ofSize: 10, weight: .semibold)
  title.textColor = NSColor.white.withAlphaComponent(0.6)
  title.frame = NSRect(x: 45, y: 24, width: w - 52, height: 14)
  fx.addSubview(title)

  let value = NSTextField(labelWithString: hex)
  value.font = .monospacedSystemFont(ofSize: 13, weight: .semibold)
  value.textColor = .white
  value.frame = NSRect(x: 45, y: 7, width: w - 52, height: 18)
  fx.addSubview(value)

  panel.contentView = fx
  panel.alphaValue = 0
  panel.orderFrontRegardless()
  NSAnimationContext.runAnimationGroup { c in
    c.duration = 0.15
    panel.animator().alphaValue = 1
  }
  DispatchQueue.main.asyncAfter(deadline: .now() + 1.4) {
    NSAnimationContext.runAnimationGroup({ c in
      c.duration = 0.3
      panel.animator().alphaValue = 0
    }, completionHandler: { exit(0) })
  }
}

NSColorSampler().show { color in
  guard let c = color?.usingColorSpace(.sRGB) else { exit(0) }
  let hex = String(format: "#%02X%02X%02X", Int(round(c.redComponent * 255)), Int(round(c.greenComponent * 255)), Int(round(c.blueComponent * 255)))
  let pb = NSPasteboard.general
  pb.clearContents()
  pb.setString(hex, forType: .string)
  print(hex)
  fflush(stdout)
  showHUD(hex, c)
}
app.run()
`
  let picking = false
  const ensureSampler = async () => {
    const dir = ctx.path.join(ctx.appPath, 'cache', 'color-picker')
    const tag = ctx.crypto.createHash('sha1').update(SAMPLER_SRC).digest('hex').slice(0, 10)
    const bin = ctx.path.join(dir, 'sampler-' + tag)
    if (ctx.fs.existsSync(bin)) return bin
    ctx.fs.mkdirSync(dir, { recursive: true })
    for (const f of ctx.fs.readdirSync(dir)) if (f.startsWith('sampler')) ctx.fs.rmSync(ctx.path.join(dir, f), { force: true })
    const src = ctx.path.join(dir, 'sampler.swift')
    ctx.fs.writeFileSync(src, SAMPLER_SRC)
    await new Promise((resolve, reject) => {
      ctx.childProcess.execFile('swiftc', ['-O', src, '-o', bin], { timeout: 120000 }, (err, _o, stderr) => err ? reject(new Error(String(stderr || err.message).slice(0, 300))) : resolve())
    })
    return bin
  }

  // Resolves with the first line the helper prints; the helper keeps running a moment to show its HUD.
  const runSampler = (bin) => new Promise((resolve, reject) => {
    const child = ctx.childProcess.spawn(bin, [], { stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let done = false
    const finish = (fn, v) => { if (!done) { done = true; clearTimeout(kill); fn(v) } }
    const kill = setTimeout(() => { child.kill(); finish(resolve, '') }, 120000)
    child.stdout.on('data', (d) => {
      out += String(d)
      if (out.includes('\n')) finish(resolve, out.split('\n')[0].trim())
    })
    child.on('error', (err) => finish(reject, err))
    child.on('exit', () => finish(resolve, out.trim()))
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
