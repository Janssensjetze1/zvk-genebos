import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { Avatar, Laden, Stat } from '../../../ui'
import { TabKop, LegeStaat } from '../ui'

// Antwoorden op de laatste slide van ZVK-Wrapped (tabel wrapped_feedback,
// zie supabase/migrations/wrapped.sql). Eén antwoord per lid.

const datum = iso => new Date(iso).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function TabWrappedFeedback() {
  const [rijen, setRijen] = useState(null)
  const [fout, setFout] = useState(null)

  useEffect(() => {
    let actief = true
    supabase.from('wrapped_feedback')
      .select('user_id, sterren, favorieten, mist, updated_at, profiel:user_id(display_name, email, avatar_url)')
      .order('updated_at', { ascending: false })
      .then(({ data, error }) => {
        if (!actief) return
        setFout(error?.message ?? null)
        setRijen(data ?? [])
      })
    return () => { actief = false }
  }, [])

  if (!rijen) return <Laden regels={5} />

  const metSterren = rijen.filter(r => r.sterren)
  const gemiddeld = metSterren.length ? metSterren.reduce((s, r) => s + r.sterren, 0) / metSterren.length : null
  const favTel = {}
  for (const r of rijen) for (const f of r.favorieten ?? []) favTel[f] = (favTel[f] ?? 0) + 1
  const favorieten = Object.entries(favTel).sort((a, b) => b[1] - a[1])
  const verdeling = [5, 4, 3, 2, 1].map(n => [n, metSterren.filter(r => r.sterren === n).length])
  const metTekst = rijen.filter(r => r.mist)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <TabKop titel="Wrapped-feedback" subtitel="Wat leden antwoordden op het einde van ZVK-Wrapped." />

      {fout && <div className="z-kaart z-kaart-pad" style={{ color: 'var(--z-verlies)', fontSize: '13px' }}>Laden mislukt: {fout}</div>}

      {rijen.length === 0 ? (
        <LegeStaat emoji="🎬" titel="Nog geen feedback" tekst="Zodra leden ZVK-Wrapped uitkijken en antwoorden, zie je dat hier." />
      ) : (
        <>
          <div className="z-raster" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
            <Stat label="Antwoorden" waarde={rijen.length} voet={`${metTekst.length} met een wens of idee`} />
            <Stat label="Gemiddelde" waarde={gemiddeld ? `${gemiddeld.toFixed(1).replace('.', ',')} ★` : '–'} voet={`${metSterren.length} gaven sterren`} />
            <Stat label="Favoriet" waarde={favorieten[0]?.[0] ?? '–'} voet={favorieten[0] ? `${favorieten[0][1]} keer gekozen` : 'nog niemand'} />
          </div>

          <div className="z-raster z-raster-2" style={{ alignItems: 'start' }}>
            <Blok titel="Sterren">
              <div className="z-kaart z-kaart-pad" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {verdeling.map(([n, aantal]) => (
                  <Balk key={n} label={'★'.repeat(n)} n={aantal} max={Math.max(...verdeling.map(v => v[1]), 1)} />
                ))}
              </div>
            </Blok>
            <Blok titel="Leukste onderdelen">
              <div className="z-kaart z-kaart-pad" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {favorieten.length === 0
                  ? <p style={{ margin: 0, fontSize: '13px', color: 'var(--z-tekst-4)' }}>Nog niets gekozen.</p>
                  : favorieten.map(([f, n]) => <Balk key={f} label={f} n={n} max={favorieten[0][1]} />)}
              </div>
            </Blok>
          </div>

          <Blok titel="Alle antwoorden">
            <div className="z-kaart z-lijst">
              {rijen.map(r => {
                const naam = r.profiel?.display_name || r.profiel?.email || 'Onbekend lid'
                return (
                  <div key={r.user_id} className="z-rij" style={{ padding: '12px 16px', minHeight: 0, gap: '12px', alignItems: 'flex-start' }}>
                    <Avatar naam={naam} foto={r.profiel?.avatar_url} grootte={30} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'baseline', flexWrap: 'wrap' }}>
                        <b style={{ fontSize: '13px', color: 'var(--z-tekst)' }}>{naam}</b>
                        {r.sterren && <span style={{ color: 'var(--z-goud)', fontSize: '13px', letterSpacing: '1px' }}>{'★'.repeat(r.sterren)}<span style={{ color: 'var(--z-lijn-sterk)' }}>{'★'.repeat(5 - r.sterren)}</span></span>}
                        <span style={{ marginLeft: 'auto', fontSize: '12px', color: 'var(--z-tekst-4)' }}>{datum(r.updated_at)}</span>
                      </div>
                      {r.favorieten?.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                          {r.favorieten.map(f => <span key={f} className="z-chip">{f}</span>)}
                        </div>
                      )}
                      {r.mist && <p style={{ margin: '8px 0 0', fontSize: '13px', color: 'var(--z-tekst-2)', whiteSpace: 'pre-wrap' }}>“{r.mist}”</p>}
                    </div>
                  </div>
                )
              })}
            </div>
          </Blok>
        </>
      )}
    </div>
  )
}

function Blok({ titel, children }) {
  return (
    <section>
      <h3 className="z-titel" style={{ fontSize: '15px', margin: '0 0 10px' }}>{titel}</h3>
      {children}
    </section>
  )
}

function Balk({ label, n, max }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <span style={{ width: '96px', fontSize: '13px', fontWeight: 600, color: 'var(--z-tekst-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
      <div className="z-gebruik-balk"><div style={{ width: `${(n / max) * 100}%` }} /></div>
      <span className="z-tab-nums" style={{ width: '24px', textAlign: 'right', fontWeight: 700, color: 'var(--z-tekst)' }}>{n}</span>
    </div>
  )
}
