import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { useSeason } from '../../../context/SeasonContext'
import { aftrap } from '../../../hooks/useMvp'
import { Avatar, Chip, Laden, Segment, Stat } from '../../../ui'
import { TabKop, LegeStaat } from '../ui'

// Wie stemde op wie voor MVP, en wat valt daaraan op. Admins mogen alle
// stemmen lezen (policy "Admins beheren MVP-stemmen" in mvp.sql). Enkel voor
// beheer: leden zelf zien nooit wie op wie stemde.

const WEERGAVEN = [
  { waarde: 'inzichten', label: 'Inzichten' },
  { waarde: 'wedstrijden', label: 'Per wedstrijd' },
]

const kortDatum = iso => new Date(`${iso}T00:00:00`)
  .toLocaleDateString('nl-BE', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '')

const procent = (a, b) => (b ? Math.round((a / b) * 100) : 0)

function duurTekst(ms) {
  const min = Math.max(0, Math.round(ms / 60000))
  if (min < 60) return `${min} min`
  const u = Math.floor(min / 60)
  return min % 60 && u < 10 ? `${u} u ${min % 60} min` : `${u} u`
}

function useMvpData(seizoenId) {
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!seizoenId) return
    let levend = true
    Promise.all([
      supabase.from('matches')
        .select('id, date, time, home_score, away_score, mvp_player_id, home_team:home_team_id(name, is_zvk), away_team:away_team_id(name, is_zvk), match_players(player_id)')
        .eq('season_id', seizoenId),
      supabase.from('mvp_stemmen').select('match_id, user_id, player_id, created_at, updated_at'),
      supabase.from('mvp_uitslag').select('match_id, player_id, stemmen, is_mvp'),
      supabase.from('profiles').select('id, display_name, email, avatar_url, player_id, players(name)'),
      supabase.from('players').select('id, name, nickname, photo_url'),
    ]).then(([matches, stemmen, uitslag, profielen, spelers]) => {
      if (!levend) return
      const fout = [matches, stemmen, profielen, spelers].find(r => r.error)?.error?.message ?? null
      setData({
        fout,
        matches: (matches.data ?? []).filter(m => m.home_team?.is_zvk || m.away_team?.is_zvk),
        stemmen: stemmen.data ?? [],
        uitslag: uitslag.data ?? [],
        profielen: profielen.data ?? [],
        spelers: spelers.data ?? [],
      })
    })
    return () => { levend = false }
  }, [seizoenId])

  return data
}

// Alles wat de schermen nodig hebben, één keer uitgerekend
function useAnalyse(data) {
  return useMemo(() => {
    if (!data) return null
    const lid = Object.fromEntries(data.profielen.map(p => [p.id, {
      id: p.id,
      naam: p.display_name || p.players?.name || p.email || 'Zonder naam',
      foto: p.avatar_url,
      playerId: p.player_id,
    }]))
    const speler = Object.fromEntries(data.spelers.map(s => [s.id, { id: s.id, naam: s.nickname || s.name, foto: s.photo_url }]))
    const lidVan = id => lid[id] ?? { id, naam: 'Onbekend lid', foto: null }
    const spelerVan = id => speler[id] ?? { id, naam: 'Onbekende speler', foto: null }

    const matchIds = new Set(data.matches.map(m => m.id))
    const stemmen = data.stemmen.filter(s => matchIds.has(s.match_id))

    // Per wedstrijd: stemmen, uitslag, MVP
    const wedstrijden = data.matches
      .map(m => {
        const st = stemmen.filter(s => s.match_id === m.id)
        const telling = {}
        for (const s of st) telling[s.player_id] = (telling[s.player_id] ?? 0) + 1
        const rangschikking = Object.entries(telling).sort((a, b) => b[1] - a[1])
        const uit = data.uitslag.filter(u => u.match_id === m.id && u.is_mvp).map(u => u.player_id)
        const mvp = m.mvp_player_id ? [m.mvp_player_id] : uit
        const tegen = m.home_team?.is_zvk ? m.away_team?.name : m.home_team?.name
        const thuis = !!m.home_team?.is_zvk
        const score = m.home_score != null && m.away_score != null
          ? (thuis ? `${m.home_score}-${m.away_score}` : `${m.away_score}-${m.home_score}`)
          : null
        return {
          ...m, tegen, thuis, score, stemmen: st, rangschikking, mvp,
          aangeduid: !!m.mvp_player_id,
          spelers: m.match_players?.length ?? 0,
        }
      })
      .filter(w => w.stemmen.length > 0)
      .sort((a, b) => b.date.localeCompare(a.date))

    const mvpVan = Object.fromEntries(wedstrijden.map(w => [w.id, new Set(w.mvp.map(String))]))
    const aftrapVan = Object.fromEntries(wedstrijden.map(w => [w.id, aftrap(w).getTime()]))

    // Stemmen ontvangen
    const ontvangen = {}
    for (const s of stemmen) ontvangen[s.player_id] = (ontvangen[s.player_id] ?? 0) + 1
    const ontvangers = Object.entries(ontvangen).map(([id, n]) => ({ ...spelerVan(id), n })).sort((a, b) => b.n - a.n)

    // Per stemmer: hoe vaak, hoe vaak juist, hoe snel
    const perStemmer = {}
    for (const s of stemmen) {
      const p = (perStemmer[s.user_id] ??= { ...lidVan(s.user_id), n: 0, juist: 0, tijden: [] })
      p.n++
      if (mvpVan[s.match_id]?.has(String(s.player_id))) p.juist++
      p.tijden.push(new Date(s.created_at).getTime() - aftrapVan[s.match_id])
    }
    const stemmers = Object.values(perStemmer).map(p => {
      const t = [...p.tijden].sort((a, b) => a - b)
      return { ...p, mediaan: t[Math.floor(t.length / 2)] }
    })

    // Spelers die meespeelden maar nog nooit een stem kregen
    const gespeeld = new Set(data.matches.flatMap(m => (m.match_players ?? []).map(mp => String(mp.player_id))))
    const nooit = [...gespeeld].filter(id => !ontvangen[id]).map(spelerVan).sort((a, b) => a.naam.localeCompare(b.naam))

    return {
      lidVan, spelerVan, wedstrijden, stemmen, ontvangers, nooit,
      stemmers,
      trouw: [...stemmers].sort((a, b) => b.n - a.n || a.naam.localeCompare(b.naam)),
      snelst: stemmers.filter(s => s.mediaan != null).sort((a, b) => a.mediaan - b.mediaan),
    }
  }, [data])
}

// ─── Scherm ──────────────────────────────────────────────────────────────────

export default function TabMvp() {
  const { actief: seizoen } = useSeason()
  const data = useMvpData(seizoen?.id)
  const a = useAnalyse(data)
  const [weergave, setWeergave] = useState('inzichten')

  if (!data || !a) return <Laden regels={6} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <TabKop
        titel="MVP-stemmen"
        subtitel={`Wie op wie stemde${seizoen?.name ? ` in ${seizoen.name}` : ''}. Enkel zichtbaar voor beheerders.`}
      />

      {data.fout && (
        <div className="z-kaart z-kaart-pad" style={{ background: 'var(--z-verlies-bg)', borderColor: 'var(--z-verlies-rand)', color: 'var(--z-verlies)', fontSize: '13px' }}>
          Niet alles kon geladen worden: {data.fout}
        </div>
      )}

      {a.wedstrijden.length === 0 ? (
        <LegeStaat emoji="🏅" titel="Nog geen MVP-stemmen" tekst="Zodra leden stemmen na een wedstrijd, zie je hier wie op wie stemde." />
      ) : (
        <>
          <Segment opties={WEERGAVEN} waarde={weergave} onChange={setWeergave} />
          {weergave === 'inzichten' ? <Inzichten a={a} /> : <PerWedstrijd a={a} />}
        </>
      )}
    </div>
  )
}

// ─── Inzichten ───────────────────────────────────────────────────────────────

function Inzichten({ a }) {
  const totaal = a.stemmen.length
  const gemOpkomst = Math.round(totaal / a.wedstrijden.length * 10) / 10
  const juist = a.stemmers.reduce((s, p) => s + p.juist, 0)
  const snelste = a.snelst[0]

  return (
    <>
      <div className="z-raster" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
        <Stat label="Stemmen" waarde={totaal} voet={`over ${a.wedstrijden.length} wedstrijd${a.wedstrijden.length === 1 ? '' : 'en'}`} />
        <Stat label="Stemmers" waarde={a.stemmers.length} voet={`gemiddeld ${String(gemOpkomst).replace('.', ',')} per match`} />
        <Stat label="Op de MVP" waarde={`${procent(juist, totaal)}%`} voet="van de stemmen ging naar de winnaar" />
        <Stat label="Ooit een stem" waarde={a.ontvangers.length} voet={`${a.nooit.length} speler${a.nooit.length === 1 ? '' : 's'} nog nooit`} />
      </div>

      <div className="z-raster" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', alignItems: 'start' }}>
        {snelste && (
          <Uitschieter
            emoji="⚡" titel="Snelste stemmer"
            persoon={snelste}
            tekst={`Stemt meestal ${duurTekst(snelste.mediaan)} na de aftrap`}
          />
        )}
      </div>

      <div className="z-raster z-raster-2" style={{ alignItems: 'start' }}>
        <Blok titel="Meeste stemmen gekregen">
          <Balken rijen={a.ontvangers.map(o => ({ ...o, rechts: o.n }))} />
        </Blok>

        <Blok titel="Trouwste stemmers" meta={`van ${a.wedstrijden.length} wedstrijd${a.wedstrijden.length === 1 ? '' : 'en'}`}>
          <Balken rijen={a.trouw.map(s => ({ ...s, rechts: s.n }))} max={a.wedstrijden.length} />
        </Blok>
      </div>
    </>
  )
}

// ─── Per wedstrijd ───────────────────────────────────────────────────────────

function PerWedstrijd({ a }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {a.wedstrijden.map(w => {
        // Stemmen gegroepeerd per gekozen speler, meeste stemmen eerst
        const groepen = w.rangschikking.map(([pid, n]) => ({
          speler: a.spelerVan(pid),
          n,
          mvp: w.mvp.map(String).includes(String(pid)),
          stemmers: w.stemmen.filter(s => String(s.player_id) === String(pid))
            .map(s => a.lidVan(s.user_id))
            .sort((x, y) => x.naam.localeCompare(y.naam)),
        }))
        const aangeduidZonderStem = w.aangeduid && !groepen.some(g => g.mvp)
        return (
          <section key={w.id} className="z-kaart">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', borderBottom: '1px solid var(--z-lijn-zacht)', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--z-tekst)' }}>
                  {w.thuis ? 'vs' : '@'} {w.tegen}{w.score && <span style={{ color: 'var(--z-tekst-3)', fontWeight: 600 }}> · {w.score}</span>}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--z-tekst-4)' }}>{kortDatum(w.date)}</div>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {w.aangeduid && <Chip toon="paars">MVP aangeduid</Chip>}
                <Chip>{w.stemmen.length} stem{w.stemmen.length === 1 ? '' : 'men'}</Chip>
              </div>
            </div>
            {aangeduidZonderStem && (
              <div style={{ padding: '10px 16px', fontSize: '12px', color: 'var(--z-tekst-3)', borderBottom: '1px solid var(--z-lijn-zacht)' }}>
                🏅 MVP door beheer aangeduid: <b>{w.mvp.map(id => a.spelerVan(id).naam).join(', ')}</b> (kreeg geen stemmen)
              </div>
            )}
            <div className="z-lijst">
              {groepen.map(g => (
                <div key={g.speler.id} className="z-rij" style={{ padding: '10px 16px', minHeight: 0, alignItems: 'flex-start', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: 'min(42%, 190px)', flexShrink: 0, minWidth: 0 }}>
                    <Avatar naam={g.speler.naam} foto={g.speler.foto} grootte={30} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--z-tekst)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {g.mvp && '🏆 '}{g.speler.naam}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--z-tekst-4)' }}>{g.n} stem{g.n === 1 ? '' : 'men'} · {procent(g.n, w.stemmen.length)}%</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', flex: 1, minWidth: 0, paddingTop: '2px' }}>
                    {g.stemmers.map(s => (
                      <span key={s.id} className="z-mvp-stemmer" title={s.naam}>
                        <Avatar naam={s.naam} foto={s.foto} grootte={20} />
                        {s.naam}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ padding: '8px 16px', fontSize: '12px', color: 'var(--z-tekst-4)', borderTop: '1px solid var(--z-lijn-zacht)' }}>
              {w.spelers > 0 && <>Opkomst: {w.stemmen.length} stemmers voor {w.spelers} spelers op het blad</>}
            </div>
          </section>
        )
      })}
    </div>
  )
}

// ─── Bouwstenen ──────────────────────────────────────────────────────────────

function Blok({ titel, meta, children }) {
  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '10px' }}>
        <h3 className="z-titel" style={{ fontSize: '15px', margin: 0 }}>{titel}</h3>
        {meta && <span style={{ marginLeft: 'auto', fontSize: '12px', color: 'var(--z-tekst-4)' }}>{meta}</span>}
      </div>
      {children}
    </section>
  )
}

function Lijst({ leeg, children }) {
  const kinderen = [children].flat(2).filter(Boolean)
  return (
    <div className="z-kaart z-lijst">
      {kinderen.length ? kinderen : <p style={{ fontSize: '13px', color: 'var(--z-tekst-4)', margin: 0, padding: '16px 20px' }}>{leeg}</p>}
    </div>
  )
}

const Rij = ({ children }) => (
  <div className="z-rij" style={{ padding: '10px 16px', minHeight: 0, gap: '10px' }}>{children}</div>
)

function Persoon({ p, grootte = 26 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
      <Avatar naam={p.naam} foto={p.foto} grootte={grootte} />
      <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--z-tekst)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.naam}</span>
    </div>
  )
}

function Balken({ rijen, max }) {
  const top = max ?? Math.max(...rijen.map(r => r.rechts), 1)
  return (
    <Lijst leeg="Nog niets.">
      {rijen.map(r => (
        <Rij key={r.id}>
          <div style={{ width: '42%', minWidth: 0 }}><Persoon p={r} grootte={24} /></div>
          <div className="z-gebruik-balk"><div style={{ width: `${(r.rechts / top) * 100}%` }} /></div>
          <span className="z-tab-nums" style={{ width: '24px', textAlign: 'right', fontWeight: 700, color: 'var(--z-tekst)' }}>{r.rechts}</span>
        </Rij>
      ))}
    </Lijst>
  )
}

function Uitschieter({ emoji, titel, persoon, tekst }) {
  return (
    <div className="z-kaart z-kaart-pad" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <Avatar naam={persoon.naam} foto={persoon.foto} grootte={44} />
        <span style={{ position: 'absolute', right: '-6px', bottom: '-4px', fontSize: '18px' }}>{emoji}</span>
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--z-tekst-4)' }}>{titel}</div>
        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--z-tekst)' }}>{persoon.naam}</div>
        <div style={{ fontSize: '12px', color: 'var(--z-tekst-3)' }}>{tekst}</div>
      </div>
    </div>
  )
}
