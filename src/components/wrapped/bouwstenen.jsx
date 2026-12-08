import { useEffect, useState } from 'react'

// Kleine bouwstenen voor de slides van ZVK-Wrapped. Stijlen: .z-wr-* in ui/ui.css.

const rustig = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Een getal dat optelt tot zijn waarde zodra de slide verschijnt
export function Teller({ tot, vertraging = 250, duur = 1300 }) {
  const [waarde, setWaarde] = useState(() => (rustig() ? tot : 0))

  useEffect(() => {
    if (rustig() || !tot) return
    let frame
    let start
    const stap = t => {
      start ??= t + vertraging
      const f = Math.min(1, Math.max(0, (t - start) / duur))
      setWaarde(Math.round(tot * (1 - Math.pow(1 - f, 3))))
      if (f < 1) frame = requestAnimationFrame(stap)
    }
    frame = requestAnimationFrame(stap)
    return () => cancelAnimationFrame(frame)
  }, [tot, vertraging, duur])

  return <span className="z-wr-teller">{waarde.toLocaleString('nl-BE')}</span>
}

// Tekst waarvan de woorden één voor één invliegen
export function Woorden({ tekst, vertraging = 0, stap = 70, className = '' }) {
  return (
    <span className={className}>
      {String(tekst).split(' ').map((w, i) => (
        <span key={i} className="z-wr-woord" style={{ animationDelay: `${vertraging + i * stap}ms` }}>
          {w}{' '}
        </span>
      ))}
    </span>
  )
}

// Verschijnt na een vertraging (in ms)
export function Later({ na = 0, soort = 'op', children, className = '', style, ...rest }) {
  return (
    <div {...rest} className={`z-wr-later z-wr-${soort} ${className}`} style={{ animationDelay: `${na}ms`, ...style }}>
      {children}
    </div>
  )
}

export function Portret({ naam, foto, grootte = 120 }) {
  return (
    <span className="z-wr-portret" style={{ width: grootte, height: grootte }}>
      {foto ? <img src={foto} alt="" /> : <span style={{ fontSize: grootte * 0.42 }}>{(naam ?? '?').charAt(0).toUpperCase()}</span>}
    </span>
  )
}

// Vallende emoji of confetti op de achtergrond
export function Regen({ tekens, aantal = 18 }) {
  const [stukken] = useState(() => Array.from({ length: aantal }, (_, i) => ({
    teken: tekens[i % tekens.length],
    links: Math.random() * 100,
    vertraging: Math.random() * 2.4,
    duur: 3.2 + Math.random() * 2.6,
    grootte: 18 + Math.random() * 22,
    draai: Math.random() * 60 - 30,
  })))
  return (
    <div className="z-wr-regen" aria-hidden="true">
      {stukken.map((s, i) => (
        <span key={i} style={{
          left: `${s.links}%`, fontSize: s.grootte,
          animationDelay: `${s.vertraging}s`, animationDuration: `${s.duur}s`,
          '--draai': `${s.draai}deg`,
        }}>{s.teken}</span>
      ))}
    </div>
  )
}
