import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { Later, Regen, Woorden } from './bouwstenen'

// Laatste slide van ZVK-Wrapped: een paar vragen. Eén antwoord per lid,
// opnieuw invullen overschrijft het vorige. Beheer leest alles onder
// "Wrapped-feedback". Tikken in de vragen bladert niet (data-geen-tik).

const FAVORIETEN = [
  'Wedstrijden', 'Klassement', 'Pronostiek', 'Statistieken', 'MVP-stemmen',
  'Badges', 'Opgave', 'Hall of Fame', 'Fanshop', 'Meldingen',
]

export default function FeedbackSlide({ onVerder }) {
  const { user } = useAuth()
  const [sterren, setSterren] = useState(0)
  const [favorieten, setFavorieten] = useState([])
  const [mist, setMist] = useState('')
  const [status, setStatus] = useState('invullen') // invullen | bezig | klaar | fout

  // Eerder antwoord vooraf invullen
  useEffect(() => {
    if (!user) return
    let actief = true
    supabase.from('wrapped_feedback').select('sterren, favorieten, mist').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        if (!actief || !data) return
        setSterren(data.sterren ?? 0)
        setFavorieten(data.favorieten ?? [])
        setMist(data.mist ?? '')
      })
    return () => { actief = false }
  }, [user])

  const wissel = f => setFavorieten(l => (l.includes(f) ? l.filter(x => x !== f) : [...l, f]))

  async function verstuur() {
    setStatus('bezig')
    const { error } = await supabase.from('wrapped_feedback').upsert({
      user_id: user.id,
      sterren: sterren || null,
      favorieten,
      mist: mist.trim() || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
    setStatus(error ? 'fout' : 'klaar')
  }

  if (status === 'klaar') {
    return (
      <div className="z-wr-midden">
        <Regen tekens={['🎉', '💙', '⚽', '✨']} aantal={26} />
        <Later soort="pop"><div className="z-wr-emoji">🙌</div></Later>
        <h2 className="z-wr-titel z-wr-titel-m"><Woorden tekst="Merci, dat helpt!" vertraging={200} /></h2>
        <Later na={700}><p className="z-wr-tekst">Tot de volgende Wrapped, op het einde van het seizoen. Allez ZVK! 💙</p></Later>
        <Later na={1100}><button type="button" className="z-wr-knop" onClick={onVerder}>Verder →</button></Later>
      </div>
    )
  }

  const kanVersturen = sterren > 0 || favorieten.length > 0 || mist.trim()

  return (
    <div className="z-wr-midden z-wr-feedback">
      <h2 className="z-wr-titel z-wr-titel-m"><Woorden tekst="Wat vind jij ervan?" /></h2>

      <Later na={300} className="z-wr-vraag" data-geen-tik>
        <span className="z-wr-vraag-label">Hoeveel sterren geef je de app?</span>
        <div className="z-wr-sterren" role="radiogroup" aria-label="Sterren">
          {[1, 2, 3, 4, 5].map(n => (
            <button key={n} type="button" role="radio" aria-checked={sterren === n} aria-label={`${n} ster${n === 1 ? '' : 'ren'}`}
              className={n <= sterren ? 'aan' : ''} onClick={() => setSterren(n)}>★</button>
          ))}
        </div>
      </Later>

      <Later na={500} className="z-wr-vraag" data-geen-tik>
        <span className="z-wr-vraag-label">Wat vind je het leukst?</span>
        <div className="z-wr-chips">
          {FAVORIETEN.map(f => (
            <button key={f} type="button" aria-pressed={favorieten.includes(f)} onClick={() => wissel(f)}>{f}</button>
          ))}
        </div>
      </Later>

      <Later na={700} className="z-wr-vraag" data-geen-tik>
        <label className="z-wr-vraag-label" htmlFor="z-wr-mist">Wat mis je nog?</label>
        <textarea id="z-wr-mist" rows={3} maxLength={1000} value={mist} onChange={e => setMist(e.target.value)}
          placeholder="Een idee, een wens, een klacht…" />
      </Later>

      {status === 'fout' && <p className="z-wr-tekst" style={{ fontSize: 14 }}>Versturen lukte niet. Probeer nog eens?</p>}

      <Later na={900}>
        <button type="button" className="z-wr-knop" disabled={!kanVersturen || status === 'bezig'} onClick={verstuur}>
          {status === 'bezig' ? 'Even geduld…' : 'Verstuur'}
        </button>
      </Later>
    </div>
  )
}
