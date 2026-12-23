// Onderhoudsscherm voor app en desktop, zie src/onderhoud.js. Gebruikt bewust
// niets uit de database of de rest van de app.
export default function Onderhoud() {
  return (
    <main style={{
      minHeight: '100dvh', boxSizing: 'border-box',
      background: 'radial-gradient(120% 80% at 50% 0%, #1b3a8f 0%, #13234d 45%, #0c1a3d 100%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: 'calc(32px + env(safe-area-inset-top)) 24px calc(32px + env(safe-area-inset-bottom))',
      textAlign: 'center', color: 'white',
    }}>
      <img src="/logo.png" alt="ZVK Genebos" style={{ width: '112px', height: '112px', objectFit: 'contain', marginBottom: '28px' }} />
      <h1 style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '-0.5px', margin: '0 0 12px', color: 'white' }}>
        Op onderhoud
      </h1>
      <p style={{ fontSize: '16px', lineHeight: 1.6, margin: 0, maxWidth: '320px', color: 'rgba(255, 255, 255, 0.75)' }}>
        De ZVK-app is even niet beschikbaar. We zijn er binnenkort weer!
      </p>
    </main>
  )
}
