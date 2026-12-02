// Color Picker panel — sits on the tray panel's own background (no background of its own).
const ICONS = {
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></>,
  pipette: <path d="m14 5 5 5M16.5 2.5l5 5-3 3-5-5zM13.5 8.5 5 17v2h2l8.5-8.5" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
}

function Icon({ name, size = 16 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

// The tray panel is transparent / liquid glass, so nothing here paints a background or picks
// its own text color: text inherits the host's color and tints are mixed from currentColor.
const t = {
  ink: 'inherit',
  mute: 'color-mix(in srgb, currentColor 55%, transparent)',
  soft: 'color-mix(in srgb, currentColor 9%, transparent)',
  line: 'color-mix(in srgb, currentColor 16%, transparent)',
  thumb: 'color-mix(in srgb, currentColor 28%, transparent)',
  accent: '#5a49d6',
}
const FONT = 'ui-sans-serif, -apple-system, system-ui, sans-serif'
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace'

module.exports = function ColorPickerPanel({ ctx }) {
  const { useState, useEffect, useRef } = ctx
  const [recents, setRecents] = useState([])
  const [copied, setCopied] = useState('')
  const [error, setError] = useState('')
  const timer = useRef(null)
  const rootRef = useRef(null)
  // The card and button get a 65% light or dark fill (by host theme) so the wallpaper behind the tray glass stays quiet.
  const [veil, setVeil] = useState('rgba(244,244,241,.65)')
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

  // The tray paints its canvas color (--color-canvas) on the scroll container around the panel,
  // which hides the window's transparent / liquid-glass backing. Clear it while this panel is shown.
  useEffect(() => {
    const touched = []
    for (let n = rootRef.current && rootRef.current.parentElement; n && n !== document.body; n = n.parentElement) {
      const bg = getComputedStyle(n).backgroundColor
      if (bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg)) {
        // The same container also draws a hairline border-top under the tray header.
        touched.push([n, n.style.background, n.style.borderTopColor])
        n.style.background = 'transparent'
        n.style.borderTopColor = 'transparent'
      }
    }
    return () => touched.forEach(([n, bg, bt]) => { n.style.background = bg; n.style.borderTopColor = bt })
  }, [])

  useEffect(() => {
    const off = ctx.ipc.on('state-loaded', (data) => setRecents(Array.isArray(data?.recents) ? data.recents : []))
    const offCopied = ctx.ipc.on('copied', (d) => {
      setError('')
      setCopied(String(d?.text || '').toUpperCase())
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(''), 1400)
    })
    const offErr = ctx.ipc.on('pick-error', () => setError('Eyedropper failed'))
    ctx.ipc.send('load-state', {})
    return () => { off(); offCopied(); offErr(); clearTimeout(timer.current) }
  }, [])

  const pickEyedropper = () => {
    setError('')
    if (ctx.tray && ctx.tray.hide) ctx.tray.hide()
    ctx.ipc.send('pick-screen', {})
  }

  const css = `
.cpp button { transition: background .15s ease, transform .1s ease, opacity .15s ease, filter .15s ease; }
.cpp button:active { transform: scale(.97); }
.cpp .cpp-pick:hover { filter: brightness(1.04); }
.cpp .cpp-row:hover { background: ${t.soft} !important; }
.cpp .cpp-row .cpp-act { opacity: 0; }
.cpp .cpp-row:hover .cpp-act, .cpp .cpp-row.is-done .cpp-act { opacity: 1; }
.cpp button:focus-visible { outline: 2px solid ${t.accent}; outline-offset: 1px; }
.cpp .cpp-list::-webkit-scrollbar { width: 8px; }
.cpp .cpp-list::-webkit-scrollbar-thumb { background: ${t.thumb}; border-radius: 8px; border: 2px solid transparent; background-clip: padding-box; }
`

  return (
    <div ref={rootRef} className="cpp" style={{
      height: '100%', boxSizing: 'border-box', padding: 12, color: t.ink, fontFamily: FONT,
      display: 'flex', flexDirection: 'column', gap: 10,
    }}>
      <style>{css}</style>

      <button type="button" className="cpp-pick" onClick={pickEyedropper} style={{
        height: 36, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 11, cursor: 'pointer',
        fontSize: 13, fontWeight: 600, fontFamily: FONT, color: t.ink, border: 0,
        background: veil, backdropFilter: 'blur(24px) saturate(1.6)', WebkitBackdropFilter: 'blur(24px) saturate(1.6)',
      }}>
        <span style={{ display: 'flex', color: t.accent }}><Icon name="pipette" size={15} /></span> Pick from screen
      </button>
      {error ? <div style={{ fontSize: 11, color: '#e5484d', textAlign: 'center' }}>{error}</div> : null}

      {/* Liquid-glass card: frosted, translucent layer over the transparent tray */}
      <div className="cpp-glass-card" style={{
        flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 18, padding: '12px 0 0 10px',
        background: veil, border: 0,
        backdropFilter: 'blur(24px) saturate(1.6)', WebkitBackdropFilter: 'blur(24px) saturate(1.6)',
      }}>
        <div style={{ display: 'flex', alignItems: 'baseline', padding: '0 14px 8px 4px' }}>
          <span style={{ flex: 1, fontSize: 10, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: t.mute }}>History</span>
          {recents.length ? <span style={{ fontSize: 11, color: t.mute }}>{recents.length}</span> : null}
        </div>
        {recents.length === 0 ? (
          <div style={{ padding: '18px 0 24px', fontSize: 12, color: t.mute, textAlign: 'center' }}>No picks yet</div>
        ) : (
          <div className="cpp-list" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 1, overflowY: 'auto', padding: '0 4px 10px 0' }}>
            {recents.map((c) => {
              const done = copied === c.toUpperCase()
              return (
                <button key={c} type="button" className={'cpp-row' + (done ? ' is-done' : '')} title={'Copy ' + c} aria-label={'Copy ' + c}
                  onClick={() => { ctx.ipc.send('set-current', { hex: c, noHistory: true }); ctx.ipc.send('copy', { text: c }) }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '6px 8px 6px 6px', borderRadius: 10, cursor: 'pointer',
                    border: 0, textAlign: 'left', fontFamily: FONT, color: t.ink, background: 'transparent',
                  }}>
                  <span style={{ width: 24, height: 24, flexShrink: 0, borderRadius: 7, background: c, boxShadow: 'inset 0 0 0 1px ' + t.line }} />
                  <span style={{ flex: 1, fontSize: 12.5, fontFamily: MONO }}>{c}</span>
                  <span className="cpp-act" style={{ display: 'flex', color: done ? t.accent : t.mute }}>
                    <Icon name={done ? 'check' : 'copy'} size={13} />
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
