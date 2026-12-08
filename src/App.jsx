import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { SeasonProvider } from './context/SeasonContext'
import { TopscorerProvider } from './context/TopscorerContext'
import { ProtectedRoute, AdminRoute, ShopRoute } from './components/ProtectedRoute'
import Layout from './components/Layout'
import PWALayout from './pwa/PWALayout'
import Pintjes from './components/Pintjes'
import { useIsMobile } from './hooks/useIsMobile'
import { useIsPWA } from './hooks/useIsPWA'

// Desktop pagina's
import Login from './pages/Login'
import Register from './pages/Register'
import PendingApproval from './pages/PendingApproval'
import Dashboard from './pages/Dashboard'
import Admin from './pages/admin/Admin'
import Spelers from './pages/Spelers'
import Account from './pages/Account'
import Onboarding from './pages/Onboarding'
import Klassement from './pages/Klassement'
import Wedstrijden from './pages/Wedstrijden'
import GoudenJaar from './pages/GoudenJaar'
import FanshopPagina from './pages/FanshopPagina'
import HallOfFamePagina from './pages/HallOfFamePagina'
import MobileGate from './pages/MobileGate'
import WrappedPagina from './pages/WrappedPagina'

// PWA pagina's
import PWAWedstrijden from './pwa/PWAWedstrijden'
import PWAKlassement from './pwa/PWAKlassement'
import PWAStats from './pwa/PWAStats'
import PWASpelers from './pwa/PWASpelers'
import PWAAccount from './pwa/PWAAccount'
import PWABadges from './pwa/PWABadges'
import PWAInfo from './pwa/PWAInfo'
import PWAFeedback from './pwa/PWAFeedback'
import PWAFanshop from './pwa/PWAFanshop'
import PWAHallOfFame from './pwa/PWAHallOfFame'
import PWAPronostiek from './pwa/PWAPronostiek'
import PWAWedstrijdDetail from './pwa/PWAWedstrijdDetail'
import Invullen from './pages/Invullen'
import PWABeheer, { PWABeheerOnderdeel } from './pwa/PWABeheer'
import Badges from './pages/Badges'
import Stats from './pages/Stats'
import Pronostiek from './pages/Pronostiek'
import WedstrijdDetailPagina from './pages/WedstrijdDetailPagina'

function AppRoutes() {
  const isMobile = useIsMobile()
  const isPWA = useIsPWA()

  // Mobile browser (niet als PWA geïnstalleerd) → blokkeer
  if (isMobile && !isPWA) {
    return (
      <Routes>
        <Route path="*" element={<MobileGate />} />
      </Routes>
    )
  }

  // PWA op mobile → eigen layout met bottom nav
  if (isPWA) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/pending" element={<PendingApproval />} />
        <Route path="/onboarding" element={
          <ProtectedRoute skipOnboarding={true}><Onboarding /></ProtectedRoute>
        } />

        <Route path="/app" element={
          <ProtectedRoute>
            <PWALayout><PWAWedstrijden /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/klassement" element={
          <ProtectedRoute>
            <PWALayout><PWAKlassement /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/stats" element={
          <ProtectedRoute>
            <PWALayout><PWAStats /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/spelers" element={
          <ProtectedRoute>
            <PWALayout><PWASpelers /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/account" element={
          <ProtectedRoute>
            <PWALayout><PWAAccount /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/badges" element={
          <ProtectedRoute>
            <PWALayout><PWABadges /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/wedstrijd/:id" element={
          <ProtectedRoute>
            <PWALayout><PWAWedstrijdDetail /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/pronostiek" element={
          <ProtectedRoute>
            <PWALayout><PWAPronostiek /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/info" element={
          <ProtectedRoute>
            <PWALayout><PWAInfo /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/fanshop" element={
          <ShopRoute>
            <PWALayout><PWAFanshop /></PWALayout>
          </ShopRoute>
        } />
        <Route path="/app/hall-of-fame" element={
          <ProtectedRoute>
            <PWALayout><PWAHallOfFame /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/wrapped" element={
          <ProtectedRoute><WrappedPagina terug="/app" /></ProtectedRoute>
        } />
        <Route path="/app/feedback" element={
          <ProtectedRoute>
            <PWALayout><PWAFeedback /></PWALayout>
          </ProtectedRoute>
        } />
        <Route path="/app/invullen" element={
          <AdminRoute>
            <PWALayout><Invullen /></PWALayout>
          </AdminRoute>
        } />
        <Route path="/app/beheer" element={
          <AdminRoute>
            <PWALayout><PWABeheer /></PWALayout>
          </AdminRoute>
        } />
        <Route path="/app/beheer/:onderdeel" element={
          <AdminRoute>
            <PWALayout><PWABeheerOnderdeel /></PWALayout>
          </AdminRoute>
        } />

        {/* Alles → PWA home */}
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Routes>
    )
  }

  // Desktop → normale layout
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/pending" element={<PendingApproval />} />
      <Route path="/onboarding" element={
        <ProtectedRoute skipOnboarding={true}><Onboarding /></ProtectedRoute>
      } />

      <Route path="/" element={
        <ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>
      } />
      <Route path="/spelers" element={
        <ProtectedRoute><Layout><Spelers /></Layout></ProtectedRoute>
      } />
      <Route path="/wedstrijden" element={
        <ProtectedRoute><Layout><Wedstrijden /></Layout></ProtectedRoute>
      } />
      <Route path="/klassement" element={
        <ProtectedRoute><Layout><Klassement /></Layout></ProtectedRoute>
      } />
      <Route path="/stats" element={
        <ProtectedRoute><Layout><Stats /></Layout></ProtectedRoute>
      } />
      <Route path="/pronostiek" element={
        <ProtectedRoute><Layout><Pronostiek /></Layout></ProtectedRoute>
      } />
      <Route path="/wedstrijd/:id" element={
        <ProtectedRoute><Layout><WedstrijdDetailPagina /></Layout></ProtectedRoute>
      } />
      <Route path="/account" element={
        <ProtectedRoute><Layout><Account /></Layout></ProtectedRoute>
      } />
      <Route path="/gouden-jaar" element={
        <ProtectedRoute><Layout><GoudenJaar /></Layout></ProtectedRoute>
      } />
      <Route path="/badges" element={
        <ProtectedRoute><Layout><Badges /></Layout></ProtectedRoute>
      } />
      <Route path="/wrapped" element={
        <ProtectedRoute><WrappedPagina terug="/" /></ProtectedRoute>
      } />
      <Route path="/hall-of-fame" element={
        <ProtectedRoute><Layout><HallOfFamePagina /></Layout></ProtectedRoute>
      } />
      <Route path="/fanshop" element={
        <ShopRoute><Layout><FanshopPagina /></Layout></ShopRoute>
      } />
      <Route path="/invullen" element={
        <AdminRoute><Invullen /></AdminRoute>
      } />
      <Route path="/admin" element={
        <AdminRoute skipOnboarding={true}><Layout><Admin /></Layout></AdminRoute>
      } />

<Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <SeasonProvider>
        <TopscorerProvider>
          <BrowserRouter>
            <AppRoutes />
            <Pintjes />
          </BrowserRouter>
        </TopscorerProvider>
      </SeasonProvider>
    </AuthProvider>
  )
}
