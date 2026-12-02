// Color Picker — plain React + inline styles (no UI kit), light/dark aware.
const ICONS = {
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></>,
  pipette: <path d="m14 5 5 5M16.5 2.5l5 5-3 3-5-5zM13.5 8.5 5 17v2h2l8.5-8.5" />,
  shuffle: <path d="M3 7h3.5c4.5 0 6.5 10 11 10H21M3 17h3.5c1.8 0 3-1.6 4-3.5M14.5 8.5C15.3 7.6 16.3 7 17.5 7H21M18 4l3 3-3 3M18 14l3 3-3 3" />,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
  trash: <path d="M4 6.5h16M9.5 6.5V4.5h5v2M6 6.5l1 13a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-13M10 11v6M14 11v6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
}

function Icon({ name, size = 16, fill = 'none' }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={fill} stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

// Same look as the tray panel: no background of our own (the window is transparent / liquid glass),
// text inherits the host color, tints are mixed from currentColor, surfaces are frosted glass.
const THEME = {
  bg: 'transparent',
  ink: 'inherit',
  body: 'color-mix(in srgb, currentColor 75%, transparent)',
  mute: 'color-mix(in srgb, currentColor 55%, transparent)',
  line: 'color-mix(in srgb, currentColor 14%, transparent)',
  soft: 'color-mix(in srgb, currentColor 8%, transparent)',
  accent: '#5a49d6',
}
const GLASS = {
  background: 'rgba(255,255,255,.22)',
  backdropFilter: 'blur(24px) saturate(1.6)',
  WebkitBackdropFilter: 'blur(24px) saturate(1.6)',
  border: 0,
}
const FONT = 'ui-sans-serif, -apple-system, system-ui, sans-serif'
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace'

function useTheme() {
  return THEME
}

// The host paints its canvas color (and a hairline border-top) on the container around the app,
// which hides the window's glass. Clear them while the app is shown, restore on unmount.
function useClearHostBackground(ctx, ref) {
  ctx.useEffect(() => {
    const touched = []
    for (let n = ref.current && ref.current.parentElement; n && n !== document.body; n = n.parentElement) {
      const bg = getComputedStyle(n).backgroundColor
      if (bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg)) {
        touched.push([n, n.style.background, n.style.borderTopColor])
        n.style.background = 'transparent'
        n.style.borderTopColor = 'transparent'
      }
    }
    return () => touched.forEach(([n, bg, bt]) => { n.style.background = bg; n.style.borderTopColor = bt })
  }, [])
}

// Range thumbs and hover states need real CSS; scoped under .cp-root.
const CSS = `
.cp-root button { transition: transform .12s ease, background .15s ease, box-shadow .15s ease, opacity .15s ease; }
.cp-root button:active { transform: scale(.96); }
.cp-root .cp-ghost:hover { background: var(--cp-soft) !important; }
.cp-root .cp-glass:hover { filter: brightness(1.12); }
.cp-root .cp-swatch:hover { transform: translateY(-2px); box-shadow: 0 6px 14px rgba(0,0,0,.15); }
.cp-root .cp-row:hover .cp-copy { opacity: 1; }
.cp-root .cp-hrow .cp-hcopy { opacity: 0; transition: opacity .15s ease; }
.cp-root .cp-hrow:hover .cp-hcopy { opacity: 1; }
.cp-root input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 12px; margin: 0; border-radius: 999px; outline: none; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(0,0,0,.08); }
.cp-root input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; border-radius: 50%; background: #fff; border: 0; box-shadow: 0 0 0 1px rgba(0,0,0,.12), 0 2px 6px rgba(0,0,0,.25); }
.cp-root input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.cp-root input:focus-visible, .cp-root button:focus-visible { outline: 2px solid var(--cp-accent); outline-offset: 2px; }
`

function Card({ t, children, style }) {
  return <section style={{ ...GLASS, borderRadius: 18, padding: 18, ...style }}>{children}</section>
}

function Label({ t, children, right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
      <span style={{ flex: 1, fontSize: 11, fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', color: t.mute }}>{children}</span>
      {right}
    </div>
  )
}

function GlassBtn({ icon, label, onClick, fg, active }) {
  return (
    <button type="button" className="cp-glass" aria-label={label} title={label} onClick={onClick} style={{
      width: 32, height: 32, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 9, cursor: 'pointer',
      color: fg, border: 0, background: 'color-mix(in srgb, ' + fg + ' 14%, transparent)',
    }}>
      <Icon name={icon} size={15} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}

function Range({ label, min, max, value, onChange, track }) {
  return <input type="range" aria-label={label} min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ background: track }} />
}

function FormatRow({ t, label, value, onCopy, onChange }) {
  return (
    <div className="cp-row" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 4px 4px 12px', borderRadius: 12, background: t.soft }}>
      <span style={{ width: 30, fontSize: 11, fontWeight: 600, color: t.mute }}>{label}</span>
      <input value={value} readOnly={!onChange} spellCheck={false} onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        style={{ flex: 1, minWidth: 0, height: 32, border: 0, background: 'transparent', outline: 'none', fontSize: 13, fontFamily: MONO, color: t.ink }} />
      <button type="button" className="cp-ghost cp-copy" aria-label={'Copy ' + label} title={'Copy ' + label} onClick={() => onCopy(value)} style={{
        width: 32, height: 32, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 9, cursor: 'pointer',
        border: 0, background: 'rgba(255,255,255,.35)', color: t.body, opacity: 0.75,
      }}>
        <Icon name="copy" size={14} />
      </button>
    </div>
  )
}

function Channel({ t, label, value, onChange, track }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ width: 12, fontSize: 11, fontWeight: 600, color: t.mute }}>{label}</span>
      <div style={{ flex: 1 }}><Range label={label} min={0} max={255} value={value} onChange={onChange} track={track} /></div>
      <input type="number" min={0} max={255} value={value} aria-label={label + ' value'}
        onChange={(e) => onChange(Math.max(0, Math.min(255, Number(e.target.value) || 0)))}
        style={{ width: 48, height: 28, textAlign: 'center', fontSize: 12, fontFamily: MONO, borderRadius: 8, border: 0, background: t.soft, color: t.ink, outline: 'none' }} />
    </div>
  )
}

function Swatches({ t, colors, current, onPick, empty }) {
  if (!colors.length) return <p style={{ margin: 0, padding: '18px 0', fontSize: 12, color: t.mute, textAlign: 'center' }}>{empty}</p>
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(36px, 1fr))', gap: 8 }}>
      {colors.map((c) => {
        const active = c.toUpperCase() === current.toUpperCase()
        return (
          <button key={c} type="button" className="cp-swatch" title={c} aria-label={c} onClick={() => onPick(c)} style={{
            aspectRatio: '1', width: '100%', borderRadius: 10, cursor: 'pointer', background: c, border: 0,
            boxShadow: active ? '0 0 0 2px rgba(255,255,255,.75), 0 0 0 4px ' + t.accent : 'inset 0 0 0 1px rgba(0,0,0,.08)',
          }} />
        )
      })}
    </div>
  )
}

function Tabs({ t, value, onChange, items }) {
  return (
    <div style={{ display: 'inline-flex', padding: 3, gap: 2, borderRadius: 10, background: t.soft }}>
      {items.map(([key, text, count]) => {
        const on = key === value
        return (
          <button key={key} type="button" onClick={() => onChange(key)} style={{
            height: 26, padding: '0 10px', borderRadius: 8, border: 0, cursor: 'pointer', fontSize: 12, fontFamily: FONT, fontWeight: on ? 600 : 500,
            background: on ? 'rgba(255,255,255,.5)' : 'transparent', color: on ? t.ink : t.body, boxShadow: on ? '0 1px 3px rgba(0,0,0,.1)' : 'none',
          }}>
            {text}{count ? <span style={{ marginLeft: 5, color: t.mute, fontWeight: 500 }}>{count}</span> : null}
          </button>
        )
      })}
    </div>
  )
}

function useToast(ctx) {
  const { useState, useRef, useCallback } = ctx
  const [msg, setMsg] = useState('')
  const timer = useRef(null)
  const show = useCallback((text) => {
    setMsg(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setMsg(''), 1500)
  }, [])
  return [msg, show]
}

function luminance({ r, g, b }) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

module.exports = function ColorPicker({ ctx }) {
  const { useState, useEffect, useCallback, useRef, useMemo } = ctx
  const t = useTheme()
  const rootRef = useRef(null)
  useClearHostBackground(ctx, rootRef)
  // A see-through window lets the wallpaper dominate; lay a mostly opaque tint over it that
  // matches the host theme (read from the inherited text color: dark text = light theme).
  const [veil, setVeil] = useState('transparent')
  useEffect(() => {
    const pick = () => {
      const m = rootRef.current && getComputedStyle(rootRef.current).color.match(/[\d.]+/g)
      const darkText = !m || (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) < 128
      setVeil(darkText ? 'rgba(244,244,241,.65)' : 'rgba(28,28,30,.65)')
    }
    pick()
    const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)')
    if (mq) mq.addEventListener('change', pick)
    return () => { if (mq) mq.removeEventListener('change', pick) }
  }, [])
  const [toast, showToast] = useToast(ctx)

  const [hex, setHex] = useState('#EB9D29')
  const [favorites, setFavorites] = useState([])
  const [recents, setRecents] = useState([])
  const [hexDraft, setHexDraft] = useState(null)
  const [tab, setTab] = useState('saved')
  const svRef = useRef(null)

  const hsv = useMemo(() => hexToHsv(hex), [hex])
  const rgb = useMemo(() => hexToRgb(hex), [hex])
  const hsl = useMemo(() => rgbToHsl(rgb.r, rgb.g, rgb.b), [rgb])
  const fg = luminance(rgb) > 0.45 ? '#18181b' : '#ffffff'

  useEffect(() => {
    const offLoaded = ctx.ipc.on('state-loaded', (data) => {
      if (data?.hex) setHex(normalizeHex(data.hex) || '#EB9D29')
      setFavorites(Array.isArray(data?.favorites) ? data.favorites : [])
      setRecents(Array.isArray(data?.recents) ? data.recents : [])
    })
    const offCopied = ctx.ipc.on('copied', (d) => showToast('Copied' + (d?.text ? ' ' + d.text : '')))
    const offErr = ctx.ipc.on('pick-error', (d) => showToast('Eyedropper failed: ' + (d?.message || 'unknown')))
    ctx.ipc.send('load-state', {})
    return () => { offLoaded(); offCopied(); offErr() }
  }, [])

  const commit = useCallback((next, persist) => {
    const clean = normalizeHex(next)
    if (!clean) return
    setHex(clean)
    setHexDraft(null)
    if (persist) ctx.ipc.send('set-current', { hex: clean })
  }, [])

  const copyValue = useCallback((value) => ctx.ipc.send('copy', { text: value }), [])
  const applyHsv = useCallback((h, s, v, persist) => commit(hsvToHex(h, s, v), persist), [commit])

  const onSvPointer = useCallback((e, persist) => {
    const el = svRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    applyHsv(hsv.h, Math.round(x * 100), Math.round((1 - y) * 100), persist)
  }, [hsv.h, applyHsv])

  const startDrag = useCallback((e) => {
    onSvPointer(e, false)
    const move = (ev) => onSvPointer(ev, false)
    const up = (ev) => {
      onSvPointer(ev, true)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }, [onSvPointer])

  const pickEyedropper = useCallback(() => {
    if (ctx.tray && ctx.tray.hide) ctx.tray.hide()
    ctx.ipc.send('pick-screen', {})
  }, [])

  const randomColor = useCallback(() => {
    commit(hsvToHex(Math.floor(Math.random() * 360), 55 + Math.floor(Math.random() * 40), 70 + Math.floor(Math.random() * 25)), true)
  }, [commit])

  const isFav = favorites.some((c) => c.toUpperCase() === hex.toUpperCase())
  const presets = ['#EB9D29', '#F25C54', '#E84393', '#8E6CEF', '#3D7CF2', '#14B8A6', '#22C55E', '#FACC15', '#18181B', '#71717A', '#D4D4D8', '#FAFAF9']
  const pick = (c) => commit(c, true)
  const lists = { saved: favorites, presets }
  const rgbStr = 'rgb(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ')'
  const hslStr = 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)'

  return (
    <div ref={rootRef} className="cp-root" style={{
      height: '100%', overflowY: 'auto', padding: 24, boxSizing: 'border-box', background: veil, color: t.ink, fontFamily: FONT,
      '--cp-soft': t.soft, '--cp-accent': t.accent,
    }}>
      <style>{CSS}</style>
      <div style={{ maxWidth: 560, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* Hero: the current color */}
        <div style={{
          position: 'relative', borderRadius: 22, padding: 22, minHeight: 150, background: hex, color: fg,
          boxShadow: '0 12px 32px -10px ' + hex + '66', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', transition: 'background .2s ease, box-shadow .2s ease',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ flex: 1, fontSize: 12, fontWeight: 600, opacity: 0.75 }}>Color Picker</span>
            <GlassBtn icon="shuffle" label="Random color" onClick={randomColor} fg={fg} />
            <GlassBtn icon="heart" label={isFav ? 'Remove from saved' : 'Save color'} active={isFav} onClick={() => ctx.ipc.send('toggle-favorite', { hex })} fg={fg} />
            <GlassBtn icon="pipette" label="Pick from screen" onClick={pickEyedropper} fg={fg} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, marginTop: 28 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: '-.02em', fontFamily: MONO, lineHeight: 1 }}>{hex}</div>
              <div style={{ marginTop: 8, fontSize: 12, opacity: 0.7, fontFamily: MONO }}>{rgbStr} · {hslStr}</div>
            </div>
            <button type="button" className="cp-glass" onClick={() => copyValue(hex)} style={{
              height: 32, padding: '0 12px', display: 'inline-flex', alignItems: 'center', gap: 6, borderRadius: 9, cursor: 'pointer',
              fontSize: 12.5, fontWeight: 600, fontFamily: FONT, color: fg, border: 0, background: 'color-mix(in srgb, ' + fg + ' 14%, transparent)',
            }}>
              <Icon name="copy" size={14} /> Copy
            </button>
          </div>
        </div>

        {/* Picker */}
        <Card t={t}>
          <div ref={svRef} onPointerDown={startDrag} style={{
            position: 'relative', width: '100%', height: 190, borderRadius: 14, cursor: 'crosshair', touchAction: 'none',
            background: 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(' + hsv.h + ', 100%, 50%))',
          }}>
            <div style={{
              position: 'absolute', left: hsv.s + '%', top: (100 - hsv.v) + '%', width: 20, height: 20, marginLeft: -10, marginTop: -10,
              borderRadius: 999, background: hex, border: '3px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,.15), 0 3px 8px rgba(0,0,0,.3)', pointerEvents: 'none',
            }} />
          </div>
          <div style={{ marginTop: 16 }}>
            <Range label="Hue" min={0} max={360} value={hsv.h} onChange={(v) => applyHsv(v, hsv.s, hsv.v, true)}
              track="linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" />
          </div>
        </Card>

        {/* Formats + channels */}
        <Card t={t}>
          <Label t={t}>Formats</Label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <FormatRow t={t} label="HEX" value={hexDraft ?? hex} onCopy={() => copyValue(hex)}
              onChange={(v) => { setHexDraft(v); const c = normalizeHex(v); if (c && v.replace('#', '').length >= 3) commit(c, true) }} />
            <FormatRow t={t} label="RGB" value={rgbStr} onCopy={copyValue} />
            <FormatRow t={t} label="HSL" value={hslStr} onCopy={copyValue} />
          </div>
          <div style={{ height: 18 }} />
          <Label t={t}>Channels</Label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Channel t={t} label="R" value={rgb.r} onChange={(v) => commit(rgbToHex(v, rgb.g, rgb.b), true)}
              track={'linear-gradient(to right, rgb(0,' + rgb.g + ',' + rgb.b + '), rgb(255,' + rgb.g + ',' + rgb.b + '))'} />
            <Channel t={t} label="G" value={rgb.g} onChange={(v) => commit(rgbToHex(rgb.r, v, rgb.b), true)}
              track={'linear-gradient(to right, rgb(' + rgb.r + ',0,' + rgb.b + '), rgb(' + rgb.r + ',255,' + rgb.b + '))'} />
            <Channel t={t} label="B" value={rgb.b} onChange={(v) => commit(rgbToHex(rgb.r, rgb.g, v), true)}
              track={'linear-gradient(to right, rgb(' + rgb.r + ',' + rgb.g + ',0), rgb(' + rgb.r + ',' + rgb.g + ',255))'} />
          </div>
        </Card>

        {/* Libraries */}
        <Card t={t}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
            <div style={{ flex: 1 }}>
              <Tabs t={t} value={tab} onChange={setTab} items={[['saved', 'Saved', favorites.length], ['presets', 'Presets']]} />
            </div>
            {tab === 'saved' && favorites.length ? (
              <button type="button" className="cp-ghost" onClick={() => ctx.ipc.send('clear-favorites', {})} style={{
                height: 28, padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: 5, borderRadius: 8, border: 0, cursor: 'pointer',
                fontSize: 12, fontFamily: FONT, background: 'transparent', color: t.body,
              }}>
                <Icon name="trash" size={13} /> Clear
              </button>
            ) : null}
          </div>
          <Swatches t={t} colors={lists[tab]} current={hex} onPick={pick}
            empty="No saved colors yet. Tap the heart to save one." />
        </Card>

        {/* History: same list as the tray panel; clicking a row copies it without reordering */}
        <Card t={t} style={{ padding: '16px 10px 10px' }}>
          <div style={{ padding: '0 8px' }}><Label t={t} right={recents.length ? <span style={{ fontSize: 11, color: t.mute }}>{recents.length}</span> : null}>History</Label></div>
          {recents.length === 0 ? (
            <p style={{ margin: 0, padding: '14px 0 18px', fontSize: 12, color: t.mute, textAlign: 'center' }}>No picks yet</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {recents.map((c) => (
                <button key={c} type="button" className="cp-ghost cp-hrow" title={'Copy ' + c} aria-label={'Copy ' + c}
                  onClick={() => { commit(c, false); ctx.ipc.send('set-current', { hex: c, noHistory: true }); copyValue(c) }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, width: '100%', padding: '7px 10px 7px 8px', borderRadius: 10, cursor: 'pointer',
                    border: 0, textAlign: 'left', fontFamily: FONT, color: t.ink, background: 'transparent',
                  }}>
                  <span style={{ width: 26, height: 26, flexShrink: 0, borderRadius: 8, background: c, boxShadow: 'inset 0 0 0 1px ' + t.line }} />
                  <span style={{ flex: 1, fontSize: 13, fontFamily: MONO }}>{c}</span>
                  <span className="cp-hcopy" style={{ display: 'flex', color: t.mute }}><Icon name="copy" size={14} /></span>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {toast ? (
        <div role="status" style={{
          position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 6,
          padding: '8px 14px', fontSize: 12, fontWeight: 500, borderRadius: 999, background: 'rgba(24,24,30,.72)', color: '#fff', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', boxShadow: '0 8px 24px rgba(0,0,0,.25)',
        }}>
          {toast.startsWith('Copied') ? <Icon name="check" size={13} /> : null} {toast}
        </div>
      ) : null}
    </div>
  )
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

function hexToRgb(hex) {
  const v = normalizeHex(hex) || '#000000'
  return {
    r: parseInt(v.slice(1, 3), 16),
    g: parseInt(v.slice(3, 5), 16),
    b: parseInt(v.slice(5, 7), 16)
  }
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(Number(n) || 0)))
  return '#' + [clamp(r), clamp(g), clamp(b)].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()
}

function rgbToHsl(r, g, b) {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
}

function hexToHsv(hex) {
  const { r, g, b } = hexToRgb(hex)
  const rr = r / 255
  const gg = g / 255
  const bb = b / 255
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const d = max - min
  let h = 0
  const s = max === 0 ? 0 : d / max
  const v = max
  if (d !== 0) {
    if (max === rr) h = ((gg - bb) / d + (gg < bb ? 6 : 0)) / 6
    else if (max === gg) h = ((bb - rr) / d + 2) / 6
    else h = ((rr - gg) / d + 4) / 6
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), v: Math.round(v * 100) }
}

function hsvToHex(h, s, v) {
  s /= 100
  v /= 100
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) { r = c; g = x }
  else if (h < 120) { r = x; g = c }
  else if (h < 180) { g = c; b = x }
  else if (h < 240) { g = x; b = c }
  else if (h < 300) { r = x; b = c }
  else { r = c; b = x }
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255)
}
