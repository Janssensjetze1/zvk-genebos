import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Wrapped from '../components/wrapped/Wrapped'

// Schermvullend verhaal, zonder de gewone layout. Sluiten gaat terug naar
// waar je vandaan kwam, of naar het startscherm als je via een link binnenkwam.
export default function WrappedPagina({ terug }) {
  const navigate = useNavigate()
  const onSluit = useCallback(() => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(terug, { replace: true })
  }, [navigate, terug])
  return <Wrapped onSluit={onSluit} />
}
