import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../../lib/supabase'
import { Icoon } from '../../ui'
import { slidesVoor } from './slides'

// ZVK-Wrapped, als een verhaal op Instagram: balkjes bovenaan, tik rechts
// voor verder, links voor terug, houd je vinger op het scherm om te pauzeren.
// Op computer werken ook de pijltjes en Escape. Stijlen: .z-wr-* in ui/ui.css.

const TIK_MS = 250

export default function Wrapped({ onSluit }) {
  const [cijfers, setCijfers] = useState(null)
  const [fout, setFout] = useState(null)
  const [index, setIndex] = useState(0)
  const [pauze, setPauze] = useState(false)
  const druk = useRef(null)

  useEffect(() => {
    let actief = true
    supabase.rpc('wrapped_cijfers').then(({ data, error }) => {
      if (!actief) return
      if (error) setFout(error.message)
      else setCijfers(data)
    })
    return () => { actief = false }
  }, [])

  // "Verder" na de feedback; de feedbackslide is nooit de laatste
  const onVerder = useCallback(() => { setPauze(false); setIndex(i => i + 1) }, [])
  const slides = useMemo(
    () => (cijfers ? slidesVoor(cijfers, { onSluit, onVerder }) : []),
    [cijfers, onSluit, onVerder],
  )
  const slide = slides[index]

  // Voor beheer (Gebruik → Wrapped): wie keek, hoe vaak en tot waar
  const gemeld = useRef(false)
  useEffect(() => {
    if (!slides.length) return
    const nieuw = !gemeld.current
    gemeld.current = true
    supabase.rpc('wrapped_gezien', { p_slide: index + 1, p_slides: slides.length, p_nieuw: nieuw }).then(() => {})
  }, [index, slides.length])

  function ga(stap) {
    setPauze(false)
    setIndex(i => Math.min(slides.length - 1, Math.max(0, i + stap)))
  }

  // Niet scrollen achter het verhaal
  useEffect(() => {
    const oud = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = oud }
  }, [])

  useEffect(() => {
    const toets = e => {
      if (e.target.closest?.('textarea, input')) return
      if (e.key === 'Escape') onSluit()
      if (e.key === 'ArrowRight' || e.key === ' ') ga(1)
      if (e.key === 'ArrowLeft') ga(-1)
    }
    window.addEventListener('keydown', toets)
    return () => window.removeEventListener('keydown', toets)
  })

  function neer(e) {
    if (e.target.closest('[data-geen-tik], button, a, textarea')) return
    druk.current = { tijd: Date.now(), x: e.clientX }
    setPauze(true)
  }

  function op(e) {
    const d = druk.current
    druk.current = null
    if (!d) return
    setPauze(false)
    if (Date.now() - d.tijd > TIK_MS) return // lang ingedrukt: enkel pauze
    const r = e.currentTarget.getBoundingClientRect()
    ga(d.x - r.left < r.width * 0.3 ? -1 : 1)
  }

  return createPortal(
    <div className="z-wr" role="dialog" aria-modal="true" aria-label="ZVK-Wrapped">
      <div
        className={`z-wr-kader z-wr-thema-${slide?.thema ?? 'navy'}`}
        onPointerDown={neer}
        onPointerUp={op}
        onPointerCancel={() => { druk.current = null; setPauze(false) }}
        onContextMenu={e => e.preventDefault()}
      >
        <div className="z-wr-gloed" aria-hidden="true" />

        <div className="z-wr-balkjes">
          {(slides.length ? slides : [null]).map((s, i) => (
            <span key={s?.id ?? i} className="z-wr-balkje">
              <i
                key={i === index ? `actief-${index}` : 'rust'}
                className={i < index || (i === index && !s?.duur) ? 'vol' : i === index ? 'loopt' : ''}
                style={i === index && s?.duur ? { animationDuration: `${s.duur}ms`, animationPlayState: pauze ? 'paused' : 'running' } : undefined}
                onAnimationEnd={() => ga(1)}
              />
            </span>
          ))}
        </div>

        <div className="z-wr-kop">
          <img src="/logo.png" alt="" />
          <span>ZVK-Wrapped</span>
          <button type="button" className="z-wr-sluit" onClick={onSluit} aria-label="Sluiten">
            <Icoon naam="sluit" grootte={22} dikte={2.4} />
          </button>
        </div>

        <div className={`z-wr-slide${pauze ? ' gepauzeerd' : ''}`} key={slide?.id ?? 'laden'}>
          {fout ? (
            <div className="z-wr-midden"><p className="z-wr-tekst">Het verhaal kon niet geladen worden.<br />{fout}</p></div>
          ) : slide ? slide.inhoud : (
            <div className="z-wr-midden"><img src="/logo.png" alt="" className="z-wr-logo z-wr-laden" /></div>
          )}
        </div>
      </div>

      {index > 0 && (
        <button type="button" className="z-wr-pijl links" onClick={() => ga(-1)} aria-label="Vorige">
          <Icoon naam="chevron" grootte={22} dikte={2.4} />
        </button>
      )}
      {index < slides.length - 1 && (
        <button type="button" className="z-wr-pijl rechts" onClick={() => ga(1)} aria-label="Volgende">
          <Icoon naam="chevron" grootte={22} dikte={2.4} />
        </button>
      )}
    </div>,
    document.body,
  )
}
