import { Later, Portret, Regen, Teller, Woorden } from './bouwstenen'
import FeedbackSlide from './FeedbackSlide'

// De slides van ZVK-Wrapped, opgebouwd uit wrapped_cijfers() (zie
// supabase/migrations/wrapped.sql). Een slide zonder gegevens valt weg.
// Elke slide: { id, thema, duur (ms, null = geen timer), inhoud }

const DUUR = 6500

const EMOJI_ZIN = {
  '😭': 'Er werd duidelijk wat afgezien.',
  '💪': 'Opgeven staat niet in ons woordenboek.',
  '❤️': 'Liefde voor de club, altijd.',
  '🔥': 'Het stond in vuur en vlam.',
  '😂': 'Lachen is gezond, ook na een nederlaag.',
}

function maanden(start) {
  if (!start) return 6
  const s = new Date(start)
  const nu = new Date()
  return Math.max(1, (nu.getFullYear() - s.getFullYear()) * 12 + nu.getMonth() - s.getMonth())
}

const dagTekst = iso => {
  const t = new Date(`${iso}T00:00:00`).toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const voornaam = naam => (naam ?? '').split(' ')[0]

export function slidesVoor(c, { onSluit, onVerder }) {
  const ik = c.ik ?? {}
  const m = maanden(c.start)
  const slides = []

  // 1. Intro
  slides.push({
    id: 'intro', thema: 'navy', duur: 5200,
    inhoud: (
      <div className="z-wr-midden">
        <Regen tekens={['✦', '•', '★', '✦']} aantal={22} />
        <Later na={100} soort="pop"><img src="/logo.png" alt="" className="z-wr-logo" /></Later>
        <Later na={500}><div className="z-wr-bovenlabel">ZVK-Wrapped</div></Later>
        <h1 className="z-wr-titel"><Woorden tekst={`${m} maanden`} vertraging={750} /><br /><Woorden tekst="ZVK-app" vertraging={950} className="z-wr-accent" /></h1>
        <Later na={1500}><p className="z-wr-tekst">Tijd om terug te blikken op het eerste halfjaar. Wat hebben we samen afgetikt?</p></Later>
        <Later na={2400} className="z-wr-hint">Tik om verder te gaan →</Later>
      </div>
    ),
  })

  // 2. Bezoeken
  if (c.bezoeken > 0) slides.push({
    id: 'bezoeken', thema: 'blauw', duur: DUUR,
    inhoud: (
      <div className="z-wr-midden">
        <p className="z-wr-klein"><Woorden tekst="Samen openden we de app" /></p>
        <div className="z-wr-groot"><Teller tot={c.bezoeken} /></div>
        <Later na={900}><p className="z-wr-tekst">keer, door <b>{c.leden}</b> leden, verspreid over {c.actieve_dagen} dagen.</p></Later>
        {c.drukste_dag && (
          <Later na={1900} className="z-wr-kaartje">
            <span className="z-wr-kaartje-label">Drukste dag</span>
            <b>{dagTekst(c.drukste_dag.dag)}</b>
            <span>{c.drukste_dag.n} leden keken tegelijk mee 👀</span>
          </Later>
        )}
      </div>
    ),
  })

  // 3. Emoji
  if (c.emoji) slides.push({
    id: 'emoji', thema: 'roze', duur: DUUR,
    inhoud: (
      <div className="z-wr-midden">
        <Regen tekens={[c.emoji.emoji]} aantal={16} />
        <p className="z-wr-klein"><Woorden tekst="De emoji van het halfjaar" /></p>
        <Later na={500} soort="pop"><div className="z-wr-emoji">{c.emoji.emoji}</div></Later>
        <Later na={1200}><p className="z-wr-tekst"><b>{c.emoji.n} keer</b> gebruikt, op {c.reacties} reacties in totaal.</p></Later>
        <Later na={2000}><p className="z-wr-tekst z-wr-zacht">{EMOJI_ZIN[c.emoji.emoji] ?? 'Dat zegt genoeg.'}</p></Later>
      </div>
    ),
  })

  // 4. Wedstrijden en topschutter
  if (c.zvk_matchen > 0) slides.push({
    id: 'goals', thema: 'groen', duur: DUUR + 500,
    inhoud: (
      <div className="z-wr-midden">
        <div className="z-wr-duo">
          <div><div className="z-wr-middel"><Teller tot={c.zvk_matchen} /></div><span>wedstrijden</span></div>
          <div><div className="z-wr-middel"><Teller tot={c.goals} vertraging={450} /></div><span>goals ⚽</span></div>
        </div>
        {c.topschutter && (
          <>
            <Later na={1300}><p className="z-wr-klein">De meeste ballen in het net</p></Later>
            <Later na={1700} soort="pop"><Portret naam={c.topschutter.naam} foto={c.topschutter.foto} grootte={128} /></Later>
            <Later na={2100}><h2 className="z-wr-naam">{c.topschutter.naam}</h2></Later>
            <Later na={2400}>
              <p className="z-wr-tekst">
                <b>{c.topschutter.n} goals</b>
                {c.assistkoning && <> · {c.assistkoning.naam === c.topschutter.naam ? `en ook nog ${c.assistkoning.n} assists 🤯` : `assistkoning: ${c.assistkoning.naam} (${c.assistkoning.n})`}</>}
              </p>
            </Later>
          </>
        )}
      </div>
    ),
  })

  // 5. MVP
  if (c.mvp_koning) slides.push({
    id: 'mvp', thema: 'goud', duur: DUUR,
    inhoud: (
      <div className="z-wr-midden">
        <Regen tekens={['🏆', '⭐', '✨']} aantal={14} />
        <p className="z-wr-klein"><Woorden tekst="Jullie brachten" /></p>
        <div className="z-wr-groot"><Teller tot={c.mvp_stemmen} /></div>
        <Later na={700}><p className="z-wr-tekst">MVP-stemmen uit. De meeste gingen naar…</p></Later>
        <Later na={1700} soort="pop"><Portret naam={c.mvp_koning.naam} foto={c.mvp_koning.foto} grootte={128} /></Later>
        <Later na={2100}><h2 className="z-wr-naam">{c.mvp_koning.naam} 👑</h2></Later>
        <Later na={2400}><p className="z-wr-tekst">{c.mvp_koning.n} stemmen</p></Later>
      </div>
    ),
  })

  // 6. Supporters: wie kwam kijken, en een dikke merci
  const sup = c.supporters ?? {}
  if (sup.keer > 0) slides.push({
    id: 'supporters', thema: 'oranje', duur: DUUR + 1000,
    inhoud: (
      <div className="z-wr-midden">
        <Regen tekens={['📣', '💙', '🧣', '👏']} aantal={16} />
        <p className="z-wr-klein"><Woorden tekst="Op de tribune" /></p>
        <div className="z-wr-groot"><Teller tot={sup.keer} /></div>
        <Later na={800}><p className="z-wr-tekst">keer kwam er iemand supporteren, door <b>{sup.mensen}</b> verschillende supporters 📣</p></Later>
        {ik.kijken > 0 && (
          <Later na={1700} soort="pop" className="z-wr-kaartje">
            <span className="z-wr-kaartje-label">Jij op de tribune</span>
            <b>{ik.kijken} {ik.kijken === 1 ? 'wedstrijd' : 'wedstrijden'}</b>
            <span>kwam je ons aanmoedigen 👏</span>
          </Later>
        )}
        <Later na={ik.kijken > 0 ? 2600 : 1800}>
          <p className="z-wr-tekst"><b>Merci voor jullie support!</b> Met jullie langs de lijn spelen we net dat tikje beter 💙</p>
        </Later>
      </div>
    ),
  })

  // 7. Pronostiek
  if (c.voorspellingen > 0) slides.push({
    id: 'prono', thema: 'paars', duur: DUUR + 1000,
    inhoud: (
      <div className="z-wr-midden">
        <p className="z-wr-klein"><Woorden tekst="Er werden" /></p>
        <div className="z-wr-groot"><Teller tot={c.voorspellingen} /></div>
        <Later na={700}><p className="z-wr-tekst">voorspellingen gedaan in de pronostiek 🔮</p></Later>
        {c.beste_voorspeller && (
          <Later na={1500} className="z-wr-kaartje">
            <span className="z-wr-kaartje-label">Beste voorspeller</span>
            <b>{c.beste_voorspeller.naam}</b>
            <span>{c.beste_voorspeller.punten} punten</span>
          </Later>
        )}
        {c.gekste && (
          <Later na={2600} className="z-wr-kaartje z-wr-kaartje-scheef">
            <span className="z-wr-kaartje-label">Gekste voorspelling 🤡</span>
            <b>{c.gekste.home}-{c.gekste.away}</b>
            <span>{voornaam(c.gekste.naam)} bij {c.gekste.thuis} – {c.gekste.uit}</span>
          </Later>
        )}
      </div>
    ),
  })

  // 8. Jij
  const tegels = [
    { label: 'keer de app geopend', n: ik.bezoeken, rang: ik.bezoeken ? `#${ik.rang_bezoeken} van ${ik.leden_met_bezoek}` : null },
    { label: 'pronostiekpunten', n: ik.punten, rang: ik.voorspellingen ? `#${ik.rang_punten} van ${ik.spelers_prono}` : null },
    ik.speler && ik.matchen > 0 && { label: 'wedstrijden gespeeld', n: ik.matchen },
    ik.speler && (ik.goals > 0 || ik.assists > 0) && { label: `${ik.goals === 1 ? 'goal' : 'goals'} · ${ik.assists} ${ik.assists === 1 ? 'assist' : 'assists'}`, n: ik.goals },
    ik.speler && ik.mvp_gekregen > 0 && { label: 'MVP-stemmen gekregen', n: ik.mvp_gekregen },
    { label: 'keer opgegeven', n: ik.opgaves },
    { label: 'emoji-reacties', n: ik.reacties },
    { label: 'MVP-stemmen gegeven', n: ik.mvp_gestemd },
  ].filter(Boolean).slice(0, 4)
  const topProcent = ik.bezoeken && ik.leden_met_bezoek ? Math.max(1, Math.ceil((ik.rang_bezoeken / ik.leden_met_bezoek) * 100)) : null
  slides.push({
    id: 'jij', thema: 'regenboog', duur: DUUR + 1500,
    inhoud: (
      <div className="z-wr-midden">
        <Later na={0} soort="pop"><Portret naam={ik.naam} foto={ik.foto} grootte={88} /></Later>
        <h2 className="z-wr-titel z-wr-titel-m"><Woorden tekst={`En jij, ${voornaam(ik.naam) || 'kampioen'}?`} vertraging={300} /></h2>
        <div className="z-wr-tegels">
          {tegels.map((t, i) => (
            <Later key={t.label} na={800 + i * 300} soort="pop" className="z-wr-tegel">
              <div className="z-wr-middel"><Teller tot={t.n ?? 0} vertraging={900 + i * 300} duur={900} /></div>
              <span>{t.label}</span>
              {t.rang && <em>{t.rang}</em>}
            </Later>
          ))}
        </div>
        {ik.reeks > 1 && (
          <Later na={2100} soort="pop" className="z-wr-kaartje z-wr-reeks">
            <span className="z-wr-kaartje-label">Je langste reeks</span>
            <b>🔥 {ik.reeks} dagen na elkaar</b>
            <span>{ik.reeks >= c.reeks_record ? 'Dat is het clubrecord! 🏆' : `Het clubrecord staat op ${c.reeks_record} dagen`}</span>
          </Later>
        )}
        {topProcent != null && topProcent <= 50 && (
          <Later na={2700}><p className="z-wr-tekst">Je hoort bij de <b>trouwste {topProcent}%</b> van de app 🫶</p></Later>
        )}
      </div>
    ),
  })

  // 9. Quote
  if (c.quote) slides.push({
    id: 'quote', thema: 'navy', duur: DUUR + 1500,
    inhoud: (
      <div className="z-wr-midden">
        <p className="z-wr-klein"><Woorden tekst="Uit de Hall of Fame" /></p>
        <Later na={300} soort="pop"><div className="z-wr-aanhaling">“</div></Later>
        <blockquote className="z-wr-quote"><Woorden tekst={c.quote.tekst} vertraging={600} stap={90} /></blockquote>
        {c.quote.auteur && <Later na={900 + c.quote.tekst.split(' ').length * 90}><p className="z-wr-tekst">— {c.quote.auteur}</p></Later>}
      </div>
    ),
  })

  // 10. Wordt vervolgd: aan het einde van het seizoen komt er een nieuwe
  slides.push({
    id: 'vervolg', thema: 'regenboog', duur: DUUR + 500,
    inhoud: (
      <div className="z-wr-midden">
        <Regen tekens={['🎬', '🍿', '✨', '⚽']} aantal={16} />
        <Later soort="pop"><div className="z-wr-emoji">🎬</div></Later>
        <p className="z-wr-klein"><Woorden tekst="Dit was nog maar de trailer…" vertraging={300} /></p>
        <h2 className="z-wr-titel z-wr-titel-m"><Woorden tekst="Wordt vervolgd!" vertraging={900} /></h2>
        <Later na={1500}><p className="z-wr-tekst">Op het einde van het seizoen komt er een <b>nieuwe ZVK-Wrapped</b>, met het hele seizoen erin.</p></Later>
        <Later na={2400}><p className="z-wr-tekst z-wr-zacht">Blijf voorspellen, stemmen en supporteren. Misschien sta jij er dan in de spotlight 🌟</p></Later>
      </div>
    ),
  })

  // 11. Feedback
  slides.push({
    id: 'feedback', thema: 'blauw', duur: null,
    inhoud: <FeedbackSlide onVerder={onVerder} />,
  })

  // 12. Afsluiter: fijne feestdagen
  slides.push({
    id: 'feestdagen', thema: 'kerst', duur: DUUR + 2000,
    inhoud: (
      <div className="z-wr-midden">
        <Regen tekens={['❄️', '❄', '✦', '❄️']} aantal={30} />
        <Later soort="pop"><div className="z-wr-emoji z-wr-boom">🎄</div></Later>
        <h1 className="z-wr-titel"><Woorden tekst="Fijne" vertraging={500} /><br /><Woorden tekst="feestdagen!" vertraging={700} className="z-wr-accent" /></h1>
        <Later na={1500}><p className="z-wr-tekst">En een gezond, sportief en vooral <b>doelpuntrijk 2027</b> ⚽🥂</p></Later>
        <Later na={2400}><p className="z-wr-tekst z-wr-zacht">Van iedereen bij ZVK Genebos 💙</p></Later>
        <Later na={3200}><button type="button" className="z-wr-knop" onClick={onSluit}>Sluiten</button></Later>
      </div>
    ),
  })

  return slides
}
