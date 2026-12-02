// Strook helemaal bovenaan elk scherm (app en desktop), boven de balk: stem op
// de GenebosFM Top 50. Blijft staan als je scrollt. De knop opent het
// Google-formulier in een nieuw venster. Stijlen: .z-fm-* in ui/ui.css.

const STEMLINK = 'https://docs.google.com/forms/d/e/1FAIpQLScm3Q3QZfheI0qGzuCFKaTKjlr7JhQajRUJBCT5qTwyF8gbjQ/viewform'

export default function GenebosFmBanner() {
  return (
    <aside className="z-fm" aria-label="GenebosFM Top 50">
      <img src="/genebosfm.png" alt="GenebosFM" className="z-fm-logo" width="320" height="158" />
      <p className="z-fm-tekst">Stem nu op de GenebosFM! <strong>TOP 50!!</strong></p>
      <a href={STEMLINK} target="_blank" rel="noopener noreferrer" className="z-fm-knop">Stem nu</a>
    </aside>
  )
}
