import { Link } from 'react-router-dom'
import { Icoon } from '../ui'

// Kaart op het startscherm (app en desktop) die ZVK-Wrapped opent. Het logo
// krijgt een kleurige ring zoals een nieuw verhaal op Instagram.
// Stijlen: .z-wrkaart-* in ui/ui.css.

export default function WrappedKaart({ pad }) {
  return (
    <Link to={pad} className="z-wrkaart">
      <span className="z-wrkaart-ring"><img src="/logo.png" alt="" /></span>
      <span className="z-wrkaart-tekst">
        <span className="z-wrkaart-label">Nieuw · ZVK-Wrapped</span>
        <b>Ons eerste halfjaar</b>
        <span>Bekijk de cijfers van de club en van jou</span>
      </span>
      <span className="z-wrkaart-pijl" aria-hidden="true"><Icoon naam="chevron" grootte={18} dikte={2.4} /></span>
    </Link>
  )
}
